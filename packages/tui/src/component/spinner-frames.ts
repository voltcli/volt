// Windows consoles and their default fonts do not reliably contain the Braille patterns, which
// renders them as question marks. ASCII frames are safe in every Windows terminal.
const WINDOWS_FRAMES = ["|", "/", "-", "\\"]

export const SPINNER_FRAMES =
  process.platform === "win32" ? WINDOWS_FRAMES : ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"]

export const SPINNER_IDLE = process.platform === "win32" ? "..." : "⋯"
