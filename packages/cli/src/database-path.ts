import fs from "node:fs"
import path from "node:path"
import { OPENCODE_CHANNEL } from "./version"

const channel = ["latest", "dev", "beta", "next", "prod"].includes(OPENCODE_CHANNEL)
const disabled =
  process.env.VOLT_DISABLE_CHANNEL_DB === "1" ||
  process.env.VOLT_DISABLE_CHANNEL_DB === "true" ||
  process.env.OPENCODE_DISABLE_CHANNEL_DB === "1" ||
  process.env.OPENCODE_DISABLE_CHANNEL_DB === "true"

const suffix = channel || disabled ? "" : `-${OPENCODE_CHANNEL.replace(/[^a-zA-Z0-9._-]/g, "-")}`

export function databasePath(data: string) {
  const configured = process.env.VOLT_DB ?? process.env.OPENCODE_DB
  if (configured) return configured === ":memory:" ? configured : path.resolve(data, configured)

  const filename = `volt${suffix}.db`
  const legacy = `opencode${suffix}.db`
  // Opening an existing database in place keeps sessions and settings available
  // after the rename. New installations create volt.db; nothing is moved.
  const existing = [filename, legacy].find((name) => fs.existsSync(path.resolve(data, name)))
  return path.resolve(data, existing ?? filename)
}
