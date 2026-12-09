import { RGBA, TextAttributes } from "@opentui/core"
import { For, type JSX } from "solid-js"
import { useTerminalDimensions } from "@opentui/solid"
import { logo } from "../logo"

const primary = RGBA.fromHex(logo.primary)
const secondary = RGBA.fromHex(logo.secondary)
const shading = new Set(["░", "▒"])

export function Logo() {
  const dimensions = useTerminalDimensions()

  const renderLine = (line: string): JSX.Element[] =>
    Array.from(line).map((char) => (
      <text fg={shading.has(char) ? secondary : primary} attributes={TextAttributes.BOLD} selectable={false}>
        {char}
      </text>
    ))

  return (
    <box>
      {dimensions().height < 17 || dimensions().width < logo.width + 2 ? (
        <text fg={primary} attributes={TextAttributes.BOLD} selectable={false}>
          volt
        </text>
      ) : (
        <For each={logo.lines}>{(line) => <box flexDirection="row">{renderLine(line)}</box>}</For>
      )}
    </box>
  )
}
