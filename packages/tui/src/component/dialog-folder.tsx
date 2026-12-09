import path from "path"
import { createMemo, createResource, createSignal, onCleanup, onMount, Show } from "solid-js"
import { useClient } from "../context/client"
import { useTuiPaths, useTuiTerminalEnvironment } from "../context/runtime"
import { useTheme } from "../context/theme"
import { useDialog } from "../ui/dialog"
import { DialogSelect, type DialogSelectOption } from "../ui/dialog-select"
import { abbreviateHome } from "../util/path-format"
import { errorMessage } from "../util/error"
import { pickFolder } from "../util/folder-picker"
import { useDirectoryRecents } from "../prompt/directory-recents"
import { Spinner } from "./spinner"

type FolderTarget =
  | { type: "use" }
  | { type: "browse" }
  | { type: "up" }
  | { type: "folder"; directory: string }

const useTarget: FolderTarget = { type: "use" }

/**
 * Picks a work folder: Windows Explorer on Windows, a browsable list everywhere else.
 * The caller clears or replaces the dialog in `onChoose`; cancelling closes it or calls `onBack`.
 */
export function DialogFolder(props: {
  initial: string
  title?: string
  onBack?: () => void
  onChoose: (directory: string) => void
}) {
  const client = useClient()
  const dialog = useDialog()
  const theme = useTheme().surface("dialog")
  const paths = useTuiPaths()
  const terminal = useTuiTerminalEnvironment()
  const recents = useDirectoryRecents()
  const native = terminal.platform === "win32" && terminal.localServer !== false
  const [directory, setDirectory] = createSignal(props.initial)
  const [browsing, setBrowsing] = createSignal(false)
  let disposed = false

  const [listing] = createResource(directory, async (current) => {
    return client.api.file.list({ path: current })
  })

  const entries = createMemo(() => listing()?.data ?? [])

  function absolute(entryPath: string) {
    const root = listing()?.location.directory
    return root ? path.resolve(root, entryPath) : entryPath
  }

  function cancel() {
    if (props.onBack) props.onBack()
    else dialog.clear()
  }

  function choose(directory: string) {
    recents.touchFolder(directory)
    props.onChoose(directory)
  }

  function browse() {
    if (browsing()) return
    setBrowsing(true)
    void pickFolder(directory())
      .then((picked) => {
        if (picked && !disposed) choose(picked)
      })
      .finally(() => setBrowsing(false))
  }

  onMount(() => {
    if (!native) return
    const timer = setTimeout(browse, 150)
    onCleanup(() => {
      disposed = true
      clearTimeout(timer)
    })
  })

  const options = createMemo<DialogSelectOption<FolderTarget>[]>(() => {
    const current = directory()
    const parent = path.dirname(current)
    const recent = recents
      .listFolders()
      .map((item) => item.directory)
      .filter((item) => item !== current)
      .slice(0, 5)
      .map((item) => ({
        title: path.basename(item.replace(/[\\/]+$/, "")) || item,
        footer: abbreviateHome(item, paths.home),
        value: { type: "folder", directory: item } as FolderTarget,
        category: "Recent folders",
      }))
    const folders = entries()
      .filter((entry) => entry.type === "directory")
      .map((entry) => ({
        title: path.basename(entry.path.replace(/[\\/]+$/, "")),
        footer: abbreviateHome(absolute(entry.path), paths.home),
        value: { type: "folder", directory: absolute(entry.path) } as FolderTarget,
        category: "Folders",
      }))
    return [
      {
        title: "Use this folder",
        footer: abbreviateHome(current, paths.home),
        value: useTarget,
        category: "This folder",
      },
      ...(native
        ? [
            {
              title: "Browse with Explorer…",
              footer: "Windows folder picker",
              value: { type: "browse" } as FolderTarget,
              category: "This folder",
            },
          ]
        : []),
      ...recent,
      ...(parent !== current
        ? [
            {
              title: "..",
              footer: abbreviateHome(parent, paths.home),
              value: { type: "up" } as FolderTarget,
              category: "Folders",
            },
          ]
        : []),
      ...folders,
    ]
  })

  return (
    <DialogSelect
      title={props.title ?? "Choose a work folder"}
      description={abbreviateHome(directory(), paths.home)}
      placeholder="Search folders"
      options={options()}
      focusTarget={useTarget}
      onCancel={cancel}
      footer={
        <Show
          when={!browsing()}
          fallback={<Spinner color={theme.text.muted}>Waiting for Explorer…</Spinner>}
        >
          <Show when={listing.loading || listing.error} fallback={<box flexShrink={0} />}>
            <Show
              when={listing.error}
              fallback={<Spinner color={theme.text.muted}>Loading folders…</Spinner>}
            >
              <text fg={theme.text.feedback.error.base}>
                Could not open this folder: {errorMessage(listing.error)}
              </text>
            </Show>
          </Show>
        </Show>
      }
      onSelect={(option) => {
        if (option.value.type === "use") {
          choose(directory())
          return
        }
        if (option.value.type === "browse") {
          browse()
          return
        }
        if (option.value.type === "up") {
          setDirectory(path.dirname(directory()))
          return
        }
        setDirectory(option.value.directory)
      }}
    />
  )
}
