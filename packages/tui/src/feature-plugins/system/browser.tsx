/** @jsxImportSource @opentui/solid */
import type { SessionMessageAssistantTool, SessionMessageInfo } from "@opencode/client/promise"
import { Plugin } from "@opencode/plugin/tui"
import type { PanelInput } from "@opencode/plugin/tui/context"
import { TextAttributes, type ScrollBoxRenderable } from "@opentui/core"
import { createEffect, createMemo, createSignal, on, onCleanup, Show } from "solid-js"
import type { Store } from "solid-js/store"
import { useTheme, useThemes } from "../../context/theme"

const ROUTE = "browse"
const HELP = "esc close · f fullscreen · p follow · ↑↓ scroll"

type Preferences = { fullscreen?: boolean; follow?: boolean }
type PreferenceStore = readonly [Store<Preferences>, (mutation: (draft: Preferences) => void) => void]

type BrowserPage = {
  readonly status: SessionMessageAssistantTool["state"]["status"]
  readonly action: "search" | "open"
  readonly query?: string
  readonly url?: string
  readonly title?: string
  readonly access?: string
  readonly content: string
  readonly error?: string
}

export function latestBrowserPart(messages: readonly SessionMessageInfo[]) {
  for (let messageIndex = messages.length - 1; messageIndex >= 0; messageIndex--) {
    const message = messages[messageIndex]
    if (message?.type !== "assistant") continue
    for (let partIndex = message.content.length - 1; partIndex >= 0; partIndex--) {
      const part = message.content[partIndex]
      if (part?.type === "tool" && part.name === "browser") return part
    }
  }
  return undefined
}

export function browserPage(part: SessionMessageAssistantTool | undefined): BrowserPage | undefined {
  if (!part) return undefined
  const state = part.state
  const input: Record<string, unknown> = typeof state.input === "string" ? {} : state.input
  const metadata = "metadata" in state ? (state.metadata ?? {}) : {}
  const content =
    state.status === "completed" || state.status === "error"
      ? (state.content ?? []).flatMap((item) => (item.type === "text" ? [item.text] : [])).join("\n")
      : ""
  return {
    status: state.status,
    action: text(input.action) === "search" ? "search" : "open",
    query: text(input.query) || text(metadata.query) || undefined,
    url: text(input.url) || text(metadata.url) || undefined,
    title: text(metadata.title) || undefined,
    access: text(metadata.access) || undefined,
    content,
    error: state.status === "error" ? state.error.message : undefined,
  }
}

function text(value: unknown) {
  return typeof value === "string" ? value : ""
}

function accessLabel(access: string | undefined) {
  if (access === "full") return "full access"
  if (access === "ask_open") return "asks before opening pages"
  if (access === "ask_all") return "asks for everything"
  return "access chosen in chat"
}

function statusLabel(page: BrowserPage | undefined) {
  if (!page) return "watching"
  if (page.status === "streaming") return "starting…"
  if (page.status === "running") return page.action === "search" ? "searching…" : "opening…"
  if (page.status === "error") return "failed"
  return page.action === "search" ? "search results" : "page"
}

function BrowserPanel(props: {
  context: Plugin.Context
  sessionID: string
  panel: PanelInput
  prefs: PreferenceStore
  dismissed: Set<string>
  onClose: () => void
}) {
  const theme = useTheme()
  const themes = useThemes()
  const [prefs, setPrefs] = props.prefs
  const [scroll, setScroll] = createSignal<ScrollBoxRenderable>()
  const page = createMemo(() => browserPage(latestBrowserPart(props.context.data.session.message.list(props.sessionID))))
  const surface = () =>
    props.panel.presentation === "fullscreen" ? theme.background.base : theme.background.raised.base
  const title = () => page()?.title || "Browser"

  const close = () => {
    props.dismissed.add(props.sessionID)
    props.onClose()
  }
  const toggleFullscreen = () => {
    const before = props.panel.presentation
    props.panel.toggleFullscreen()
    if (props.panel.presentation !== before)
      setPrefs((draft) => {
        draft.fullscreen = props.panel.presentation === "fullscreen"
      })
  }
  const toggleFollow = () =>
    setPrefs((draft) => {
      draft.follow = draft.follow === false
    })
  const scrollBy = (rows: number) => {
    const view = scroll()
    if (view) view.scrollBy(rows)
  }

  // A new page opens at its top; the previous page's offset would be meaningless.
  const pageKey = () => {
    const current = page()
    return current ? `${current.status}:${current.url ?? ""}:${current.content.length}` : ""
  }
  createEffect(
    on(
      pageKey,
      () => scroll()?.scrollTo(0),
      { defer: true },
    ),
  )

  props.context.keymap.layer(() => ({
    commands: [
      { bind: "escape", title: "Close browser", run: close },
      { bind: "f", title: "Toggle browser fullscreen", run: toggleFullscreen },
      { bind: "p", title: "Toggle following agent browsing", run: toggleFollow },
      { bind: "up", title: "Scroll browser up", run: () => scrollBy(-1) },
      { bind: "down", title: "Scroll browser down", run: () => scrollBy(1) },
      { bind: "pageup", title: "Scroll browser up a page", run: () => scrollBy(-pageRows()) },
      { bind: "pagedown", title: "Scroll browser down a page", run: () => scrollBy(pageRows()) },
      { bind: "home", title: "Go to the top", run: () => scroll()?.scrollTo(0) },
      { bind: "end", title: "Go to the bottom", run: () => scroll()?.scrollTo(scroll()?.scrollHeight ?? 0) },
    ],
  }))

  const pageRows = () => Math.max(1, Math.floor(scroll()?.viewport.height ?? 10))

  return (
    <box width="100%" height="100%" flexDirection="column" backgroundColor={surface()}>
      <box paddingX={2} paddingTop={1} flexShrink={0} flexDirection="row" gap={1}>
        <text fg={theme.text.base} attributes={TextAttributes.BOLD} wrapMode="none" truncate flexGrow={1} minWidth={0}>
          {title()}
        </text>
        <text fg={page()?.status === "error" ? theme.text.feedback.error.base : theme.text.muted} wrapMode="none" flexShrink={0}>
          {statusLabel(page())}
        </text>
      </box>
      <text paddingX={2} fg={theme.text.muted} wrapMode="none" truncate flexShrink={0}>
        {page()?.url ?? (page()?.query ? `Search: ${page()!.query}` : "The agent's page appears here as it reads.")}
      </text>
      <scrollbox
        ref={(value: ScrollBoxRenderable) => setScroll(value)}
        flexGrow={1}
        minHeight={0}
        paddingX={2}
        paddingTop={1}
        paddingBottom={1}
        verticalScrollbarOptions={{ visible: false }}
        horizontalScrollbarOptions={{ visible: false }}
      >
        <Show when={page()}>
          {(current) => (
            <Show
              when={!current().error}
              fallback={
                <text fg={theme.text.feedback.error.base} wrapMode="word">
                  {current().error}
                </text>
              }
            >
              <Show
                when={current().content}
                fallback={
                  <text fg={theme.text.muted} wrapMode="word">
                    {current().status === "running" || current().status === "streaming"
                      ? current().action === "search"
                        ? "Searching the web…"
                        : `Opening ${current().url ?? "the page"}…`
                      : "This page returned no readable text."}
                  </text>
                }
              >
                <markdown
                  syntaxStyle={themes.currentSyntax()}
                  content={current().content}
                  conceal
                  fg={theme.markdown.text}
                  bg={surface()}
                  tableOptions={{ style: "grid", cellPaddingX: 1, borderColor: theme.border.base }}
                />
              </Show>
            </Show>
          )}
        </Show>
        <Show when={!page()}>
          <box flexDirection="column" gap={1}>
            <text fg={theme.text.base} wrapMode="word">
              The browser is ready.
            </text>
            <text fg={theme.text.muted} wrapMode="word">
              Ask the agent to search the web or open a page. This panel follows what it reads, and pages stay readable
              while the agent keeps working.
            </text>
            <text fg={theme.text.muted} wrapMode="word">
              The first search or page asks how much access to give for this session.
            </text>
          </box>
        </Show>
      </scrollbox>
      <box paddingX={2} paddingBottom={1} flexShrink={0} flexDirection="row" gap={2} justifyContent="space-between">
        <text fg={theme.text.muted} wrapMode="none" truncate>
          {`${accessLabel(page()?.access)} · ${prefs.follow === false ? "not following" : "following"}`}
        </text>
        <text fg={theme.text.muted} wrapMode="none" truncate>
          {HELP}
        </text>
      </box>
    </box>
  )
}

function BrowserCommands(props: {
  context: Plugin.Context
  prefs: PreferenceStore
  dismissed: Set<string>
}) {
  const [prefs] = props.prefs
  let previous: { name: string; sessionID: string } | undefined

  // Closing the panel by any route means the next page should not reopen it until the user asks again.
  createEffect(() => {
    const current = props.context.ui.panel.current()
    if (previous?.name === ROUTE && (!current || current.name !== ROUTE || current.sessionID !== previous.sessionID)) {
      props.dismissed.add(previous.sessionID)
    }
    previous = current
  })

  onCleanup(
    props.context.data.on("session.tool.input.started", (event) => {
      if (prefs.follow === false || event.data.name !== "browser") return
      const route = props.context.ui.router.current()
      if (route.type !== "session" || route.sessionID !== event.data.sessionID) return
      if (props.dismissed.has(event.data.sessionID)) return
      const current = props.context.ui.panel.current()
      if (current?.sessionID === event.data.sessionID) return
      props.context.ui.panel.open(ROUTE, { presentation: prefs.fullscreen === true ? "fullscreen" : "panel" })
    }),
  )

  props.context.keymap.layer(() => ({
    mode: "global",
    commands: [
      {
        id: "browser.open",
        title: "Open browser",
        description: "Watch and read the pages the agent browses",
        slash: { name: ROUTE, aliases: ["browser"] },
        palette: true,
        group: "Browser",
        run() {
          props.context.ui.dialog.clear()
          const route = props.context.ui.router.current()
          if (route.type !== "session") {
            props.context.ui.toast.show({ message: "Open a session to browse", variant: "info" })
            return
          }
          const current = props.context.ui.panel.current()
          if (current?.name === ROUTE && current.sessionID === route.sessionID) {
            props.context.ui.panel.close()
            return
          }
          props.dismissed.delete(route.sessionID)
          if (!props.context.ui.panel.open(ROUTE, { presentation: prefs.fullscreen === true ? "fullscreen" : "panel" }))
            props.context.ui.toast.show({ message: "The browser panel is unavailable here", variant: "warning" })
        },
      },
    ],
  }))

  return null
}

export default Plugin.define({
  id: "opencode.browse",
  setup(context) {
    const prefs = context.storage.memory<Preferences>("browser", { initial: { follow: true } })
    const dismissed = new Set<string>()
    context.ui.slot({
      append: "session.panel",
      render: (panel) => (
        <Show when={panel.name === ROUTE}>
          <BrowserPanel
            context={context}
            sessionID={panel.sessionID}
            panel={panel}
            prefs={prefs}
            dismissed={dismissed}
            onClose={panel.close}
          />
        </Show>
      ),
    })
    context.ui.slot({
      append: "app",
      render: () => <BrowserCommands context={context} prefs={prefs} dismissed={dismissed} />,
    })
  },
})
