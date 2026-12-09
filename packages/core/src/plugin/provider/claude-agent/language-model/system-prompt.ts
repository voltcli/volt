export * as ClaudeSystemPrompt from "./system-prompt.js"

import type { Options } from "@anthropic-ai/claude-agent-sdk"
import type { LanguageModelV3Prompt } from "@ai-sdk/provider"
import { SessionSystemPrompt } from "../../../../session/system-prompt.js"

export const AGENT_OPTION = "claudeCodeAgent"
export const INSTRUCTIONS_OPTION = "claudeCodeInstructions"
export const TECHNICAL_WORK_OPTION = "claudeCodeTechnicalWork"

const runtime = "<runtime_info>You are running in Volt through the Claude Code harness. Mention this only when asked.</runtime_info>"
const technical = `<technical_scope>\n${SessionSystemPrompt.TECHNICAL_WORK}\n</technical_scope>`

const primary = {
  type: "preset",
  preset: "claude_code",
  // Agent changes must take effect when a process resumes the same native session.
  snapshot: false,
  append: runtime,
} satisfies Options["systemPrompt"]

export function make(role?: string, instructions?: string, technicalWork = false) {
  // A custom role is the agent's explicit system prompt. The shared policy is opt-in there so the custom prompt stays
  // authoritative; a session without a custom role already relies on the default prompt.
  const blocks = [runtime]
  if (!role || technicalWork) blocks.push(technical)
  if (role) blocks.push("# Agent role (from Volt)\n" + role)
  if (instructions) blocks.push(instructions)
  return { ...primary, append: blocks.join("\n\n") }
}

export function utility(prompt: LanguageModelV3Prompt) {
  const blocks = prompt.filter((message) => message.role === "system").map((message) => message.content)
  return blocks.join("\n\n") || "You are a text generation helper. Return only the requested output."
}
