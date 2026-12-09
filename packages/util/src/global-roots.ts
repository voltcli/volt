import os from "os"
import path from "path"

const home = os.homedir()
const platform = process.platform
const win = platform === "win32"
const mac = platform === "darwin"

const env = (name: string) => process.env[name] || undefined
const local = win ? env("LOCALAPPDATA") || (home ? path.join(home, "AppData", "Local") : undefined) : undefined
const roaming = win ? env("APPDATA") || (home ? path.join(home, "AppData", "Roaming") : undefined) : undefined
const support = mac && home ? path.join(home, "Library", "Application Support") : undefined
const caches = mac && home ? path.join(home, "Library", "Caches") : undefined

const data = env("XDG_DATA_HOME") || local || support || (home ? path.join(home, ".local", "share") : undefined)
const cache = env("XDG_CACHE_HOME") || local || caches || (home ? path.join(home, ".cache") : undefined)
const config = env("XDG_CONFIG_HOME") || roaming || support || (home ? path.join(home, ".config") : undefined)
const state = env("XDG_STATE_HOME") || local || support || (home ? path.join(home, ".local", "state") : undefined)

/** The platform data directories that root Volt's global paths. */
export function roots(app: string) {
  return {
    data: path.join(data!, app),
    cache: path.join(cache!, app),
    config: path.join(config!, app),
    state: path.join(state!, app),
    tmp: path.join(os.tmpdir(), app),
  }
}
