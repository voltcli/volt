import { describe, expect, test } from "bun:test"
import { Effect, Layer } from "effect"
import { HttpClient, HttpClientResponse } from "effect/http"
import { AppNodeBuilder } from "@opencode/core/effect/app-node-builder"
import { Permission } from "@opencode/core/permission"
import { Session } from "@opencode/core/session"
import { SessionSchema } from "@opencode/core/session/schema"
import { Tool } from "@opencode/core/tool"
import { BrowserTool } from "@opencode/core/tool/plugin/browser"
import { LayerNode } from "@opencode/util/effect/layer-node"
import { LayerNodePlatform } from "@opencode/util/effect/app-node-platform"
import { makeLocationNode } from "@opencode/util/effect/app-node"
import { testEffect } from "./lib/effect"
import { permissionLayer } from "./lib/permission"
import { executeTool, registerToolPlugin, toolIdentity, toolNodeReplacements } from "./lib/tool"

const sessionID = Session.ID.make("ses_browser_test")
const searchXML = `<?xml version="1.0"?><rss><channel><item><title>Example <b>Docs</b></title><link>https://example.com/docs</link><description>Read the &lt;b&gt;docs&lt;/b&gt;.</description></item></channel></rss>`
const pageHTML = `<html><head><title>Example Domain</title></head><body><h1>Example</h1><p>Hello <strong>world</strong>.</p></body></html>`

function setup(access?: BrowserTool.Access) {
  const requests: string[] = []
  const assertions: Permission.AssertInput[] = []
  const checks: Permission.AssertInput[] = []

  const http = Layer.succeed(
    HttpClient.HttpClient,
    HttpClient.make((request) =>
      Effect.sync(() => requests.push(request.url)).pipe(
        Effect.map(
          () =>
            new Response(request.url.startsWith(BrowserTool.SEARCH_URL) ? searchXML : pageHTML, {
              headers: { "content-type": "text/html; charset=utf-8" },
            }),
        ),
        Effect.map((response) => HttpClientResponse.fromWeb(request, response)),
      ),
    ),
  )
  const permission = permissionLayer({
    assert: (input) => Effect.sync(() => void assertions.push(input)),
    assertNotDenied: (input) => Effect.sync(() => void checks.push(input)),
  })
  const toolNode = makeLocationNode({
    name: "test/browser-tool-plugin",
    layer: Layer.effectDiscard(
      registerToolPlugin(BrowserTool.Plugin, {
        session: {
          get: ({ sessionID }) =>
            Effect.succeed({
              id: sessionID,
              metadata: access ? { browser_access: access } : undefined,
            } as unknown as SessionSchema.Info),
        },
      }),
    ),
    deps: [Tool.node, Permission.node, LayerNodePlatform.httpClient],
  })
  const layer = AppNodeBuilder.build(LayerNode.group([Tool.node, toolNode]), [
    ...toolNodeReplacements(permission),
    LayerNodePlatform.httpClient.replace(http),
  ])
  return {
    it: testEffect(layer),
    requests,
    assertions,
    checks,
  }
}

const call = (input: typeof BrowserTool.Input.Type, id = "call-browser", session = sessionID) => ({
  sessionID: session,
  ...toolIdentity,
  call: { type: "tool-call" as const, id, name: "browser", input },
})

describe("BrowserTool helpers", () => {
  test("parses Bing RSS titles, links, and snippets", () => {
    const results = BrowserTool.parseSearchResults(
      `<rss><channel><item><title>Example <b>Docs</b></title><link>https://example.com/docs</link><description>Read the &lt;b&gt;docs&lt;/b&gt;.</description></item><item><title>A</title><link>https://a.test</link></item><item><title>Mail</title><link>mailto:x@y.z</link></item></channel></rss>`,
    )
    expect(results).toEqual([
      { url: "https://example.com/docs", title: "Example Docs", snippet: "Read the docs." },
      { url: "https://a.test", title: "A" },
    ])
  })

  test("deduplicates results, drops non-web links, and formats the page", () => {
    const results = BrowserTool.parseSearchResults(
      `<rss><channel><item><title>A</title><link>https://a.test</link></item><item><title>Again</title><link>https://a.test</link></item></channel></rss>`,
    )
    expect(results).toEqual([{ url: "https://a.test", title: "A" }])
    expect(BrowserTool.formatSearchResults("q", results)).toBe("1. [A](https://a.test)")
    expect(BrowserTool.formatSearchResults("q", [])).toContain("No search results")
  })

  test("reads the page title", () => {
    expect(BrowserTool.htmlTitle("<html><head><title>  Example   Domain </title></head></html>")).toBe("Example Domain")
  })

  test("reads and validates the access mode from session metadata", () => {
    expect(BrowserTool.access({ metadata: { browser_access: "full" } })).toBe("full")
    expect(BrowserTool.access({ metadata: { browser_access: "ask_open" } })).toBe("ask_open")
    expect(BrowserTool.access({ metadata: { browser_access: "ask_all" } })).toBe("ask_all")
    expect(BrowserTool.access({ metadata: { browser_access: "unknown" } })).toBe("ask_open")
    expect(BrowserTool.access({})).toBe("ask_open")
  })
})

describe("BrowserTool registration", () => {
  const run = setup("full")
  run.it.effect("searches and opens with full access", () =>
    Effect.gen(function* () {
      const registry = yield* Tool.Service
      const first = yield* executeTool(registry, call({ action: "search", query: "effect" }))
      expect(first).toMatchObject({
        status: "completed",
        output: {
          action: "search",
          title: "Search: effect",
          content: "1. [Example Docs](https://example.com/docs)\n\n   Read the docs.",
        },
        metadata: { action: "search", query: "effect", access: "full" },
      })
      expect(first.output?.url).toContain("https://www.bing.com/search?q=effect")
      expect(run.checks).toMatchObject([{ action: "websearch", resources: ["effect"], save: ["*"] }])
      expect(run.assertions).toEqual([])

      const second = yield* executeTool(registry, call({ action: "open", url: "https://example.com" }, "call-open"))
      expect(second).toMatchObject({
        status: "completed",
        output: {
          action: "open",
          url: "https://example.com",
          title: "Example Domain",
          content: "# Example\n\nHello **world**.",
        },
        metadata: { action: "open", url: "https://example.com", title: "Example Domain", access: "full" },
      })
      expect(run.checks).toMatchObject([
        { action: "websearch", resources: ["effect"] },
        { action: "webfetch", resources: ["https://example.com"], save: ["https://example.com", "https://example.com/*"] },
      ])
      expect(run.requests[0]).toContain("https://www.bing.com/search?q=effect")
      expect(run.requests[1]).toBe("https://example.com")
    }),
  )
})

describe("BrowserTool access modes", () => {
  const askOpen = setup("ask_open")
  askOpen.it.effect("keeps search free but asks before opening a page", () =>
    Effect.gen(function* () {
      const registry = yield* Tool.Service
      yield* executeTool(registry, call({ action: "search", query: "schema" }, "call-search"))
      yield* executeTool(registry, call({ action: "open", url: "https://example.com/a" }, "call-page"))
      expect(askOpen.assertions).toMatchObject([{ action: "webfetch", resources: ["https://example.com/a"] }])
      expect(askOpen.checks.map((input) => input.action)).toEqual(["websearch"])
    }),
  )

  const askAll = setup("ask_all")
  askAll.it.effect("asks for searches too", () =>
    Effect.gen(function* () {
      const registry = yield* Tool.Service
      yield* executeTool(registry, call({ action: "search", query: "schema" }, "call-all"))
      expect(askAll.assertions).toMatchObject([{ action: "websearch", resources: ["schema"] }])
      expect(askAll.checks).toEqual([])
    }),
  )

  const fallback = setup()
  fallback.it.effect("defaults to asking before opening a page", () =>
    Effect.gen(function* () {
      const registry = yield* Tool.Service
      const result = yield* executeTool(registry, call({ action: "search", query: "schema" }))
      expect(result.metadata).toMatchObject({ access: "ask_open" })
      expect(fallback.checks.map((input) => input.action)).toEqual(["websearch"])
      expect(fallback.assertions).toEqual([])
    }),
  )
})
