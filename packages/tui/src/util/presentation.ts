import { logo } from "../logo"

const reset = "\x1b[0m"
const bold = "\x1b[1m"
const dim = "\x1b[90m"
const primary = "\x1b[38;5;196m"
const secondary = "\x1b[38;5;88m"
const shading = new Set(["░", "▒"])

function wordmark(pad = "") {
  const draw = (line: string) =>
    [...line]
      .map((char) => {
        if (char === " ") return " "
        return `${shading.has(char) ? secondary : primary}${char}${reset}`
      })
      .join("")

  return logo.lines.map((line) => `${pad}${draw(line).trimEnd()}`)
}

export type SessionEpilogue = { readonly title: string; readonly sessionID?: string }

// Printed after the TUI closes.
export function epilogue(input: { readonly session?: SessionEpilogue; readonly updatedVersion?: string }) {
  if (!input.session && !input.updatedVersion) return
  const row = (label: string, value: string) => `  ${dim}${label.padEnd(10, " ")}${reset}${bold}${value}${reset}`
  return [
    ...wordmark("  "),
    "",
    ...(input.updatedVersion
      ? [`  ${dim}Run ${reset}${bold}volt${reset}${dim} to use ${reset}${bold}${input.updatedVersion}${reset}`, ""]
      : []),
    ...(input.session
      ? [row("Session", input.session.title), row("Continue", `volt -s ${input.session.sessionID}`), ""]
      : []),
  ].join("\n")
}
