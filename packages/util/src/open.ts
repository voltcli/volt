import { spawn } from "node:child_process"
import path from "node:path"
import open from "open"

export function openUrl(input: string) {
  const url = URL.canParse(input) ? new URL(input) : undefined
  if (!url || (url.protocol !== "http:" && url.protocol !== "https:"))
    return Promise.reject(new Error(`Only http and https links can be opened in the browser: ${input}`))
  return open(url.href)
}

export function openPath(target: string) {
  // `open` goes through Windows PowerShell. A console child sharing the TUI's console can reset its
  // font or code page, turning every glyph into `?`. Explorer is a GUI process, so it cannot.
  if (process.platform === "win32")
    return new Promise<void>((resolve, reject) => {
      const child = spawn(path.join(process.env.SystemRoot ?? "C:\\Windows", "explorer.exe"), [target], {
        detached: true,
        stdio: "ignore",
        windowsHide: true,
      })
      child.unref()
      child.once("error", reject)
      child.once("spawn", () => resolve())
    })
  return open(target)
}
