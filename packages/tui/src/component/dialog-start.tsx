import path from "path"
import { createSignal } from "solid-js"
import { useData } from "../context/data"
import { useLocal } from "../context/local"
import { useLocation } from "../context/location"
import { useRoute } from "../context/route"
import { useTuiPaths } from "../context/runtime"
import { useDialog } from "../ui/dialog"
import { DialogSelect } from "../ui/dialog-select"
import { useToast } from "../ui/toast"
import { useDirectoryRecents } from "../prompt/directory-recents"
import { abbreviateHome } from "../util/path-format"
import { hasConnectedProvider } from "../util/connected-provider"
import { DialogFolder } from "./dialog-folder"
import { DialogIntegration } from "./dialog-integration"

function folderName(directory: string) {
  return path.basename(directory.replace(/[\\/]+$/, "")) || directory
}

/** Shown once when Volt opens without a session, before the home screen. */
export function DialogStart() {
  const dialog = useDialog()
  const local = useLocal()
  const location = useLocation()
  const route = useRoute()
  const paths = useTuiPaths()
  const toast = useToast()
  const data = useData()
  const recents = useDirectoryRecents()
  const [providerReady, setProviderReady] = createSignal(false)
  const mainDrive = () => path.parse(paths.home).root
  const currentLocation = () => location.ref ?? data.location.default()
  const hasProvider = () =>
    hasConnectedProvider({
      integrations: data.location.integration.list(currentLocation()) ?? [],
      providers: data.location.provider.list(currentLocation()) ?? [],
      models: data.location.model.list(currentLocation()) ?? [],
    })

  function work(target: { directory: string }) {
    recents.touchFolder(target.directory)
    local.agent.set("build")
    dialog.clear()
    route.navigate({ type: "home", location: target })
    location.set(target)
  }

  function chooseFolder() {
    dialog.replace(() => (
      <DialogFolder
        title="Choose a work folder"
        initial={mainDrive()}
        onBack={() => dialog.replace(() => <DialogStart />)}
        onChoose={(directory) => work({ directory })}
      />
    ))
  }

  if (!providerReady() && !hasProvider()) {
    return <DialogIntegration title="Connect a provider" onConnected={() => setProviderReady(true)} />
  }

  function chat() {
    if (!local.agent.list().some((agent) => agent.id === "chat")) {
      toast.show({
        variant: "warning",
        message: "Chat mode is not available yet. Try again in a moment.",
        duration: 3000,
      })
      return
    }
    local.agent.set("chat")
    dialog.clear()
  }

  const chatOption = {
    title: "Chat",
    description: "Just conversation. No files, no commands, no changes.",
    footer: "no folder",
    value: "chat",
  }

  function startOptions() {
    return (
      <DialogSelect
        title="Volt"
        description="Choose a folder to work in, or just talk."
        placeholder="Work or Chat"
        options={[
          {
            title: `Work in ${mainDrive()}`,
            description: "Start on the main drive, then pick a folder when you need one.",
            footer: abbreviateHome(mainDrive(), paths.home),
            value: "work",
          },
          {
            title: "Choose a folder…",
            description: "Pick a folder with Windows Explorer.",
            footer: "Explorer",
            value: "folder",
          },
          chatOption,
        ]}
        onSelect={(option) => {
          if (option.value === "work") return work({ directory: mainDrive() })
          if (option.value === "folder") return chooseFolder()
          chat()
        }}
      />
    )
  }

  const directory = recents.listFolders()[0]?.directory
  if (directory) {
    return (
      <DialogSelect
        title={`Continue with ${folderName(directory)}?`}
        description="Work here again, or choose another folder."
        placeholder="Yes or No"
        options={[
          {
            title: "Yes",
            description: "Work in this folder",
            footer: abbreviateHome(directory, paths.home),
            value: "continue",
          },
          {
            title: "No",
            description: "Choose another folder",
            footer: "Explorer",
            value: "folder",
          },
          chatOption,
        ]}
        onSelect={(option) => {
          if (option.value === "continue") return work({ directory })
          if (option.value === "folder") return chooseFolder()
          chat()
        }}
      />
    )
  }

  return startOptions()
}
