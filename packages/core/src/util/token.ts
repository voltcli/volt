export * as Token from "./token.js"

const CHARS_PER_TOKEN = 4
// CJK, emoji and most other non-ASCII text run near one token per character, not four. Counting each
// non-ASCII code point as one token keeps estimates from running far low on those conversations.
const NON_ASCII_CHARS_PER_TOKEN = 1
const nonAscii = /[^\x00-\x7F]/

/**
 * Approximate tokens in `text`, used only where the provider reported no count (see `SessionUsage`).
 *
 * ASCII averages about four characters per token. Non-ASCII text is denser, so each non-ASCII code
 * point counts as its own token; the previous flat four-characters-per-token rule underestimated CJK
 * conversations by a factor of three or more, which let them fill the window before compaction fired.
 */
export const estimate = (input: string) => {
  if (!nonAscii.test(input)) return Math.max(0, Math.round(input.length / CHARS_PER_TOKEN))
  let ascii = 0
  let dense = 0
  for (const char of input) {
    if (char.charCodeAt(0) < 0x80) ascii++
    else dense++
  }
  return Math.max(0, Math.round(ascii / CHARS_PER_TOKEN + dense / NON_ASCII_CHARS_PER_TOKEN))
}
