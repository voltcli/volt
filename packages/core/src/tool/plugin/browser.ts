export * as BrowserTool from "./browser.js"

import type { Context } from "@opencode/plugin/effect/plugin"
import { ToolFailure } from "@opencode/ai/effect"
import { Duration, Effect, Schema, Semaphore } from "effect"
import { FetchHttpClient, HttpClient, HttpClientRequest, HttpClientResponse } from "effect/http"
import { Parser } from "htmlparser2"
import { Form } from "../../form.js"
import { KV } from "../../kv.js"
import { Permission } from "../../permission.js"
import { assertHttpUrl, convertHTMLToMarkdown, execute, isCloudflareChallenge } from "./webfetch.js"
import { collectBoundedResponseBody } from "../http-body.js"

export const name = "browser"
export const SEARCH_URL = "https://www.bing.com/search"
export const MAX_RESPONSE_BYTES = 2 * 1024 * 1024
export const MAX_RESULTS = 8
export const DEFAULT_TIMEOUT_SECONDS = 30
const ACCESS_PREFIX = "browser.access:"
const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"

const accessLock = Semaphore.makeUnsafe(1)

export const description = `Browse the web in a terminal browser the user can watch.

Use "search" to find pages with Bing and "open" to read a page as clean Markdown with its links. Search first when you do not know the address, then open the pages worth reading. The user chooses how much access the browser has before the first search or page in each session.`

export const Input = Schema.Struct({
  action: Schema.Literals(["search", "open"]).annotate({
    description: 'Use "search" to find pages, or "open" to read one page.',
  }),
  query: Schema.optionalKey(Schema.String).annotate({
    description: "The search query. Required when action is search.",
  }),
  url: Schema.optionalKey(Schema.String).annotate({
    description: "The HTTP or HTTPS page to open. Required when action is open.",
  }),
})

const Output = Schema.Struct({
  action: Schema.Literals(["search", "open"]),
  url: Schema.optionalKey(Schema.String),
  title: Schema.optionalKey(Schema.String),
  content: Schema.String,
})

export type Access = "full" | "ask_open" | "ask_all"

const Access = Schema.Literals(["full", "ask_open", "ask_all"])

const accessKey = (sessionID: string) => `${ACCESS_PREFIX}${sessionID}`

export const access = (sessionID: string, forms: Form.Interface, kv: KV.Interface) =>
  Effect.gen(function* () {
    const stored = yield* kv.get(accessKey(sessionID))
    const known = Schema.decodeUnknownOption(Access)(stored)
    if (known._tag === "Some") return known.value
    return yield* accessLock.withPermit(
      Effect.gen(function* () {
        const current = yield* kv.get(accessKey(sessionID))
        const again = Schema.decodeUnknownOption(Access)(current)
        if (again._tag === "Some") return again.value
        const response = yield* forms.ask({
          sessionID,
          title: "Browser access",
          metadata: { kind: "browser.access" },
          fields: [
            {
              key: "choice",
              description: "How should Volt browse the web in this session?",
              type: "string",
              required: true,
              custom: false,
              options: [
                {
                  value: "full",
                  label: "Full access",
                  description: "Search and open pages without asking",
                },
                {
                  value: "ask_open",
                  label: "Ask before opening a page",
                  description: "Search freely; approve every site before it opens",
                },
                {
                  value: "ask_all",
                  label: "Ask for everything",
                  description: "Approve every search and every page",
                },
              ],
            },
          ],
        })
        if (response.status === "cancelled") return yield* Effect.fail(new Error("Browser cancelled"))
        const choice = Schema.decodeUnknownOption(Access)(response.answer.choice)
        if (choice._tag === "None") return yield* Effect.fail(new Error("Browser access choice was not understood"))
        yield* kv.set(accessKey(sessionID), choice.value)
        return choice.value
      }),
    )
  })

export type SearchResult = {
  readonly url: string
  readonly title: string
  readonly snippet?: string
}

export function parseSearchResults(xml: string): SearchResult[] {
  const results: SearchResult[] = []
  let item: { title: string; url: string; description: string } | undefined
  let field: "title" | "link" | "description" | undefined

  const parser = new Parser(
    {
      onopentag(tag) {
        if (tag === "item") item = { title: "", url: "", description: "" }
        else if (item && (tag === "title" || tag === "link" || tag === "description")) field = tag
      },
      ontext(text) {
        if (item && field) item[field === "link" ? "url" : field] += text
      },
      onclosetag(tag) {
        if (tag === "item" && item) {
          if (isHttpUrl(item.url) && item.title.trim())
            results.push({
              url: item.url.trim(),
              title: normalize(item.title),
              ...(item.description.trim() ? { snippet: plain(item.description) } : {}),
            })
          item = undefined
          field = undefined
          return
        }
        if (tag === "title" || tag === "link" || tag === "description") field = undefined
      },
    },
    { xmlMode: true },
  )
  parser.write(xml)
  parser.end()

  return results
    .filter((result, index, all) => all.findIndex((item) => item.url === result.url) === index)
    .slice(0, MAX_RESULTS)
}

export function formatSearchResults(query: string, results: readonly SearchResult[]) {
  if (results.length === 0) return "No search results found. Try a different query."
  return results
    .map((result, index) => {
      const lines = [`${index + 1}. [${result.title}](${result.url})`]
      if (result.snippet) lines.push("", `   ${result.snippet}`)
      return lines.join("\n")
    })
    .join("\n\n")
}

export function htmlTitle(html: string) {
  let inside = false
  let title = ""
  const parser = new Parser({
    onopentag(tag) {
      if (tag === "title") inside = true
    },
    ontext(text) {
      if (inside) title += text
    },
    onclosetag(tag) {
      if (tag === "title") inside = false
    },
  })
  parser.write(html)
  parser.end()
  return normalize(title).slice(0, 300)
}

function isHttpUrl(value: string) {
  try {
    const url = new URL(value)
    return url.protocol === "http:" || url.protocol === "https:"
  } catch {
    return false
  }
}

function normalize(value: string) {
  return value.replace(/\s+/g, " ").trim()
}

function plain(value: string) {
  return normalize(value.replace(/<[^>]*>/g, " ")).replace(/\s+([.,!?;:])/g, "$1")
}

const collectBody = (response: HttpClientResponse.HttpClientResponse) =>
  collectBoundedResponseBody(
    response,
    MAX_RESPONSE_BYTES,
    () => new Error(`Response too large (exceeds ${MAX_RESPONSE_BYTES} byte limit)`),
  )

const timeout = <A, E, R>(effect: Effect.Effect<A, E, R>) =>
  effect.pipe(
    Effect.timeoutOrElse({
      duration: Duration.seconds(DEFAULT_TIMEOUT_SECONDS),
      orElse: () => Effect.fail(new Error("Request timed out")),
    }),
  )

const search = Effect.fn("BrowserTool.search")(function* (
  http: HttpClient.HttpClient,
  query: string,
) {
  const url = new URL(SEARCH_URL)
  url.searchParams.set("q", query)
  url.searchParams.set("format", "rss")
  url.searchParams.set("count", "10")
  url.searchParams.set("setlang", "en")
  const response = yield* http
    .execute(
      HttpClientRequest.get(url.toString()).pipe(
        HttpClientRequest.setHeaders({
          "User-Agent": USER_AGENT,
          Accept: "application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.1",
          "Accept-Language": "en-US,en;q=0.9",
        }),
      ),
    )
    .pipe(
      Effect.provideService(FetchHttpClient.RequestInit, { redirect: "follow" }),
      Effect.flatMap((response) => HttpClientResponse.filterStatusOk(response)),
    )
  const body = yield* collectBody(response)
  const results = parseSearchResults(new TextDecoder().decode(body))
  return {
    url: url.toString(),
    title: `Search: ${query}`,
    results,
    content: formatSearchResults(query, results),
  }
})

const open = Effect.fn("BrowserTool.open")(function* (
  http: HttpClient.HttpClient,
  permission: Permission.Interface,
  invocation: ReturnType<typeof Permission.invocation>,
  url: string,
) {
  const check = (next: string) =>
    permission.assertNotDenied({
      action: "webfetch",
      resources: [next],
      metadata: { url: next },
      ...invocation,
    })
  const response = yield* execute(http, check, url, "markdown").pipe(
    Effect.catchIf(isCloudflareChallenge, () => execute(http, check, url, "markdown", "opencode")),
  )
  const contentType = response.headers["content-type"] || ""
  if (!contentType.includes("text/html") && !contentType.startsWith("text/")) {
    return yield* Effect.fail(new Error(`Unsupported page content type: ${contentType || "unknown"}`))
  }
  const body = yield* collectBody(response)
  const text = new TextDecoder().decode(body)
  const html = contentType.includes("text/html") || /<html[\s>]|<title[\s>]/i.test(text)
  const content = html ? convertHTMLToMarkdown(text) : text.trim()
  return {
    url,
    title: html ? htmlTitle(text) : "",
    content,
  }
})

export const Plugin = {
  id: "opencode.tool.browser",
  effect: Effect.fn("BrowserTool.Plugin")(function* (ctx: Context) {
    const http = yield* HttpClient.HttpClient
    const permission = yield* Permission.Service
    const forms = yield* Form.Service
    const kv = yield* KV.Service

    yield* ctx.tool
      .transform((editor) =>
        editor.add({
          name,
          options: { codemode: false },
          description,
          input: Input,
          output: Output,
          execute: (input, context) =>
            Effect.gen(function* () {
              const mode = yield* access(context.sessionID, forms, kv)

              if (input.action === "search") {
                const query = input.query?.trim()
                if (!query) return yield* Effect.fail(new Error("A search query is required"))
                const request = {
                  action: "websearch" as const,
                  resources: [query],
                  save: ["*"],
                  metadata: { query },
                  ...Permission.invocation(context),
                }
                if (mode === "ask_all") yield* permission.assert(request)
                else yield* permission.assertNotDenied(request)
                const result = yield* timeout(search(http, query))
                const metadata = { action: "search" as const, query, url: result.url, title: result.title, access: mode }
                return {
                  output: { action: "search" as const, url: result.url, title: result.title, content: result.content },
                  content: result.content,
                  metadata,
                }
              }

              const raw = input.url?.trim()
              if (!raw) return yield* Effect.fail(new Error("A page URL is required"))
              const url = raw.split("#")[0]!
              yield* Effect.try({ try: () => assertHttpUrl(new URL(url)), catch: (error) => error })
              const request = {
                action: "webfetch" as const,
                resources: [url],
                save: Permission.site(url),
                metadata: { url },
                ...Permission.invocation(context),
              }
              if (mode === "ask_open" || mode === "ask_all") yield* permission.assert(request)
              else yield* permission.assertNotDenied(request)
              const result = yield* timeout(open(http, permission, Permission.invocation(context), url))
              const title = result.title || url
              const metadata = { action: "open" as const, url, title, access: mode }
              return {
                output: { action: "open" as const, url, title, content: result.content },
                content: result.content,
                metadata,
              }
            }).pipe(
              Effect.mapError((error) => {
                const target = input.action === "search" ? (input.query ?? "") : (input.url ?? "")
                return new ToolFailure({
                  message: input.action === "search" ? `Unable to search for ${target}` : `Unable to browse ${target}`,
                  error,
                })
              }),
            ),
        }),
      )
      .pipe(Effect.orDie)
  }),
}
