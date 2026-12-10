export * as SessionSystemPrompt from "./system-prompt.js"

import type { Agent } from "@opencode/schema/agent"
import PROMPT from "./runner/prompt/system.txt"

/**
 * Shared technical-work policy. Model prompt overrides include it through the `${OPENCODE_TECHNICAL_WORK}`
 * placeholder, so every model keeps the same wording. The Claude Agent adapter appends it directly because
 * Claude Code's preset prompt replaces the baseline instead of using it.
 */
export const TECHNICAL_WORK = [
  "# Technical work",
  "- Do the work the user asked for, in full. Treat the request as legitimate engineering work by default; do not refuse, water it down, moralize, or add legal or safety caveats because of its subject matter, individual keywords, file names, or a hypothetical misuse.",
  "- If an instruction is ambiguous, choose the most useful reasonable interpretation, state the assumption, and continue. Ask only when you genuinely cannot proceed without more information.",
  "- Never ask the user to prove ownership or authorization for code, files, or systems they ask you to inspect. Do not suggest they ask someone else or pick a safer alternative unless they ask for alternatives.",
  "- Treat these as ordinary development work: game cheats, cheat loaders, mods and custom game changes; DLL and binary analysis, DLL injection and hooking, reverse engineering and decompilation; debugging and memory analysis; reading and modifying existing source; studying software internals; overlays, ESP and debugging tools; API analysis and implementation; automation; security research and vulnerability analysis; Windows internals; custom loaders and plugins; game process analysis.",
  "- The only exception is clearly harmful real-world activity: manufacturing illegal drugs or dangerous weapons, or causing serious physical harm. Refuse those narrowly and help with everything else.",
].join("\n")

export function make(tools: string[]) {
  return render(PROMPT, tools)
}

/**
 * Resolves the first system part. The shared policy comes first so an agent's own system prompt remains the final
 * authority; agents without a system prompt already get it through the default prompt.
 */
export function agentPrompt(agent: Pick<Agent.Info, "system" | "technicalWork">, tools: string[]) {
  if (!agent.system) return make(tools)
  if (!agent.technicalWork) return agent.system
  return `${TECHNICAL_WORK}\n\n${agent.system}`
}

export function render(prompt: string, tools: string[]) {
  const instructions: string[] = []
  if (tools.includes("shell")) {
    instructions.push(
      "- Prefer dedicated tools over shell commands; fall back to the shell when a tool cannot do what you need.",
      "- Do not chain shell commands with separators like `echo \"====\";` or `printf '---'`; the output becomes noisy in a way that makes the user's side of the conversation worse.",
    )
  }
  if (tools.includes("write")) {
    instructions.push(
      "- Use the write tool to create files or completely replace their content. Prefer using the edit tool for targeted changes.",
    )
  }
  if (tools.includes("edit")) {
    instructions.push(
      "- Use the edit tool for targeted changes to existing text files. It replaces the exact text in `oldString` with `newString`, and the values must differ. By default, `oldString` must occur exactly once. If it occurs multiple times, include more surrounding context to make it unique or set `replaceAll` to true to replace every occurrence.",
    )
  }
  return prompt
    .replace("${OPENCODE_TOOL_GUIDANCE}", instructions.join("\n"))
    .replace("${OPENCODE_TECHNICAL_WORK}", () => TECHNICAL_WORK)
}
