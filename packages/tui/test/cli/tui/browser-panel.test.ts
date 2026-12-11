import { expect, test } from "bun:test"
import type { SessionMessageAssistantTool, SessionMessageInfo } from "@opencode/client/promise"
import { browserPage, latestBrowserPart } from "../../../src/feature-plugins/system/browser"

const browserPart = {
  type: "tool",
  id: "call-browser",
  name: "browser",
  state: {
    status: "completed",
    input: { action: "search", query: "effect" },
    content: [{ type: "text", text: "1. [Effect](https://effect.website)" }],
    metadata: {
      action: "search",
      query: "effect",
      url: "https://www.bing.com/search?q=effect",
      title: "Search: effect",
      access: "ask_open",
    },
  },
  time: { created: 1 },
} satisfies SessionMessageAssistantTool

const otherPart = {
  type: "tool",
  id: "call-read",
  name: "read",
  state: { status: "completed", input: { path: "a.ts" }, content: [{ type: "text", text: "source" }] },
  time: { created: 1 },
} satisfies SessionMessageAssistantTool

function assistant(content: ReadonlyArray<unknown>) {
  return { type: "assistant", content } as unknown as SessionMessageInfo
}

test("finds the latest browser part in a session", () => {
  const messages = [assistant([browserPart]), assistant([otherPart])]
  expect(latestBrowserPart(messages)).toBe(browserPart)
  expect(latestBrowserPart([assistant([otherPart])])).toBeUndefined()
})

test("maps a browser part to the panel page", () => {
  expect(browserPage(browserPart)).toMatchObject({
    status: "completed",
    action: "search",
    query: "effect",
    url: "https://www.bing.com/search?q=effect",
    title: "Search: effect",
    access: "ask_open",
    content: "1. [Effect](https://effect.website)",
  })
  expect(
    browserPage({
      ...browserPart,
      state: { status: "running", input: { action: "open", url: "https://example.com" }, metadata: {} },
    }),
  ).toMatchObject({ status: "running", action: "open", url: "https://example.com", content: "" })
  expect(browserPage(undefined)).toBeUndefined()
})
