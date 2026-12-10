export * as ConfigCompaction from "./compaction.js"

import { Schema } from "effect"
import { NonNegativeInt, optional } from "../schema.js"

export class Keep extends Schema.Class<Keep>("Config.Compaction.Keep")({
  tokens: NonNegativeInt.pipe(optional),
}) {}

/** A share of the model's window such as "20%" or "12.5%", from 1% up to but not including 100%. */
export const Percent = Schema.String.check(Schema.isPattern(/^([1-9]\d?(\.\d+)?)%$/u)).annotate({
  identifier: "Config.Compaction.Percent",
})
export type Percent = typeof Percent.Type

/**
 * Replaces the conversation with a continuation summary and continues in a fresh context once usage
 * reaches the threshold. Automatic resets only run at step boundaries, never while a tool call is
 * still running, so pending calls and their results always settle first.
 */
export class Reset extends Schema.Class<Reset>("Config.Compaction.Reset")({
  enabled: Schema.Boolean.pipe(optional).annotate({
    description:
      "Replace the conversation with a continuation summary at the threshold and continue in a fresh context (default: false).",
  }),
  threshold: Schema.Union([Percent, NonNegativeInt]).pipe(optional).annotate({
    description:
      'Context usage that triggers an automatic reset, such as "90%" or a token count. Unset resets at the compaction threshold.',
  }),
}) {}

/** How much detail a summary keeps. */
export const Summary = Schema.Literals(["brief", "standard", "detailed"]).annotate({
  identifier: "Config.Compaction.Summary",
})
export type Summary = typeof Summary.Type

export class Info extends Schema.Class<Info>("Config.Compaction")({
  auto: Schema.Boolean.pipe(optional),
  background: Schema.Boolean.pipe(optional).annotate({
    description:
      "Write the summary in the background as the session nears automatic compaction, so it does not wait for one (default: true). A summary that is never used still costs tokens.",
  }),
  keep: Keep.pipe(optional),
  buffer: Schema.Union([Percent, NonNegativeInt]).pipe(optional).annotate({
    description:
      'Room kept free below the model\'s context window before automatic compaction, as a share of the window from "1%" to "99%", such as "20%" to compact at 80% full. A token count is also accepted.',
  }),
  threshold: Schema.Union([Percent, NonNegativeInt]).pipe(optional).annotate({
    description:
      'Context usage that starts automatic compaction, such as "80%" of the window or a token count. Takes precedence over `buffer`.',
  }),
  target: Schema.Union([Percent, NonNegativeInt]).pipe(optional).annotate({
    description:
      'Recent conversation kept verbatim after compaction, such as "20%" of the window or a token count; the summary is added on top. Unset keeps `keep` (default: 15000 tokens).',
  }),
  reset: Reset.pipe(optional),
  summary: Summary.pipe(optional).annotate({
    description: "How much detail compaction summaries keep (default: standard).",
  }),
  local: Schema.Boolean.pipe(optional).annotate({
    description:
      "Shorten older conversation text, tool output, reasoning, and media locally before each model request, without a summary call (default: false). The newest `keep` tokens stay verbatim.",
  }),
}) {}
