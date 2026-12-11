import { DialogSelect } from "../ui/dialog-select"
import { useDialog } from "../ui/dialog"
import { useNewDesigns } from "../config"
import type { BrowserAccess } from "./prompt/browser-access"

export function DialogBrowserAccess(props: {
  access: BrowserAccess
  onSelect: (access: BrowserAccess) => void
}) {
  const dialog = useDialog()
  const newDesigns = useNewDesigns()

  return (
    <DialogSelect<BrowserAccess>
      options={[
        {
          value: "full",
          title: "Full access",
          description: "Search and open pages without asking.",
        },
        {
          value: "ask_open",
          title: "Ask before opening a page",
          description: "Search freely; approve every site before it opens.",
        },
        {
          value: "ask_all",
          title: "Ask for everything",
          description: "Approve every search and every page.",
        },
      ]}
      title="Browser access"
      current={props.access}
      flat={true}
      renderFilter={!newDesigns()}
      onSelect={(option) => {
        dialog.clear()
        props.onSelect(option.value)
      }}
    />
  )
}
