// The wordmark is fixed brand artwork, so its bloody palette does not follow themes.
// Copied from ASCII.txt; the trailing flourish row is dropped so the splash stays compact.
const art = [
  " ██▒   █▓ ▒█████   ██▓  ▄▄▄█████▓",
  "▓██░   █▒▒██▒  ██▒▓██▒  ▓  ██▒ ▓▒",
  " ▓██  █▒░▒██░  ██▒▒██░  ▒ ▓██░ ▒░",
  "  ▒██ █░░▒██   ██░▒██░  ░ ▓██▓ ░ ",
  "   ▒▀█░  ░ ████▓▒░░██████▒▒██▒ ░ ",
  "   ░ ▐░  ░ ▒░▒░▒░ ░ ▒░▓  ░▒ ░░   ",
  "   ░ ░░    ░ ▒ ▒░ ░ ░ ▒  ░  ░    ",
  "     ░░  ░ ░ ░ ▒    ░ ░   ░      ",
  "      ░      ░ ░      ░  ░       ",
]

export const logo = {
  lines: art,
  width: Math.max(...art.map((line) => [...line].length)),
  primary: "#ff2f2f",
  secondary: "#7a0a10",
}

export const go = {
  left: ["     ", "█   █", " █ █ ", "  █  "],
  right: ["     ", "█   █", " █ █ ", "  █  "],
}
