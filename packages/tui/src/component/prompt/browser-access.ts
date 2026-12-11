export type BrowserAccess = "full" | "ask_open" | "ask_all"

export const DEFAULT_BROWSER_ACCESS: BrowserAccess = "ask_open"

export function parseBrowserAccess(value: unknown): BrowserAccess {
  return value === "full" || value === "ask_all" ? value : DEFAULT_BROWSER_ACCESS
}

export function browserAccessLabel(value: BrowserAccess) {
  if (value === "full") return "web: full"
  if (value === "ask_all") return "web: ask all"
  return "web: ask pages"
}
