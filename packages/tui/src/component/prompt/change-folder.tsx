import path from "path"
import { useClient } from "../../context/client"
import { useData } from "../../context/data"
import { useLocal } from "../../context/local"
import { useLocation } from "../../context/location"
import { useRoute } from "../../context/route"
import { useTuiPaths } from "../../context/runtime"
import { useDialog } from "../../ui/dialog"
import { useToast } from "../../ui/toast"
import { errorMessage } from "../../util/error"
import { DialogFolder } from "../dialog-folder"

/**
 * Opens the same folder chooser the startup gate uses. At home it retargets the next session; from a session it
 * moves that session, so the current conversation keeps going in the chosen folder.
 */
export function useChangeFolder(input: { sessionID?: () => string | undefined }) {
  const client = useClient()
  const data = useData()
  const dialog = useDialog()
  const local = useLocal()
  const location = useLocation()
  const route = useRoute()
  const paths = useTuiPaths()
  const toast = useToast()

  function open() {
    const session = input.sessionID?.()
    const initial =
      (session ? data.session.get(session)?.location.directory : undefined) ??
      location.ref?.directory ??
      path.parse(paths.home).root
    dialog.replace(() => (
      <DialogFolder title="Change work folder" initial={initial} onChoose={(directory) => void choose(directory)} />
    ))
  }

  async function choose(directory: string) {
    const sessionID = input.sessionID?.()
    if (!sessionID) {
      dialog.clear()
      local.agent.set("build")
      route.navigate({ type: "home", location: { directory } })
      location.set({ directory })
      return
    }
    const error = await client.api.session.move({ sessionID, directory }).then(
      () => undefined,
      (error) => error,
    )
    if (error) {
      toast.show({ title: "Could not change folder", message: errorMessage(error), variant: "error" })
      return
    }
    dialog.clear()
  }

  return { open }
}
