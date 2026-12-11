import { decodePasteBytes, stripAnsiSequences, TextareaRenderable } from "@opentui/core"
import { Keymap } from "../context/keymap"
import { useClipboard } from "../context/clipboard"
import { useTheme } from "../context/theme"
import { DialogButtons, DialogFooter, DialogHeader, DialogLayout, useDialog, type DialogSize } from "./dialog"
import { Show, createEffect, createSignal, onMount, type JSX } from "solid-js"
import { Spinner } from "../component/spinner"
import { useCursorStyle, useNewDesigns } from "../config"
import { usePaste, useRenderer } from "@opentui/solid"

export type DialogPromptAction = {
  title: string
  /** Keymap command id, bound while the prompt input is focused and shown in the footer. */
  command: string
  /** Keymap command title, e.g. for help listings. Defaults to `title`. */
  commandTitle?: string
  onTrigger: (prompt: { setValue: (value: string) => void }) => void
}

export type DialogPromptProps = {
  title: string
  size?: DialogSize
  /** Muted line below the title, under the "new-designs" experiment. */
  subtitle?: string
  description?: () => JSX.Element
  placeholder?: string
  value?: string
  /** Hide the value while typing and keep it out of terminal selection. */
  mask?: boolean
  busy?: boolean
  busyText?: string
  actions?: DialogPromptAction[]
  onConfirm?: (value: string) => void
  onCancel?: () => void
}

export function DialogPrompt(props: DialogPromptProps) {
  const dialog = useDialog()
  const renderer = useRenderer()
  const clipboard = useClipboard()
  const theme = useTheme().surface("dialog")
  const cursorStyle = useCursorStyle()
  const newDesigns = useNewDesigns()
  const [textareaTarget, setTextareaTarget] = createSignal<TextareaRenderable>()
  const [maskedLength, setMaskedLength] = createSignal(props.value?.length ?? 0)
  let textarea: TextareaRenderable

  function confirm() {
    if (props.busy) return
    props.onConfirm?.(textarea.plainText)
  }

  function insert(value: string) {
    if (props.busy || !textarea || textarea.isDestroyed) return
    if (renderer.currentFocusedEditor !== textarea) return
    textarea.insertText(stripAnsiSequences(value).replace(/\r\n?/g, "\n"))
  }

  usePaste((event) => {
    if (!textarea || textarea.isDestroyed || renderer.currentFocusedEditor !== textarea) return
    insert(decodePasteBytes(event.bytes))
    event.preventDefault()
  })

  const handle = {
    setValue(value: string) {
      textarea.setText(value)
      textarea.gotoLineEnd()
      setMaskedLength(textarea.plainText.length)
    },
  }

  const extraActions = () =>
    (props.actions ?? []).map((action) => ({
      title: action.title,
      command: action.command,
      disabled: props.busy,
      onTrigger: () => action.onTrigger(handle),
    }))

  Keymap.createLayer(() => ({
    mode: "modal",
    target: textareaTarget,
    enabled: textareaTarget() !== undefined && !props.busy,
    // Dialog form semantics must win over the global managed textarea input layer.
    priority: 1,
    commands: [
      {
        id: "dialog.prompt.submit",
        title: "Submit dialog prompt",
        group: "Dialog",
        run: confirm,
      },
      {
        bind: "ctrl+v",
        title: "Paste dialog prompt",
        group: "Dialog",
        run: () => {
          void clipboard.read().then((content) => {
            if (content?.mime === "text/plain") insert(content.data)
          })
        },
      },
      ...(props.actions ?? []).map((action) => ({
        id: action.command,
        title: action.commandTitle ?? action.title,
        group: "Dialog",
        run: () => action.onTrigger(handle),
      })),
    ],
  }))

  Keymap.createLayer(() => ({
    mode: "modal",
    enabled: props.onCancel !== undefined,
    priority: 1,
    commands: [
      {
        bind: "escape",
        title: "Back",
        group: "Dialog",
        run: () => {
          if (renderer.getSelection()) {
            renderer.clearSelection()
            return
          }
          if (!props.busy) props.onCancel?.()
        },
      },
    ],
  }))

  onMount(() => {
    dialog.setSize(props.size ?? "medium")
    setTimeout(() => {
      if (!textarea || textarea.isDestroyed) return
      if (props.busy) return
      textarea.focus()
    }, 1)
    textarea.gotoLineEnd()
    setMaskedLength(textarea.plainText.length)
  })

  createEffect(() => {
    if (!textarea || textarea.isDestroyed) return
    const traits = props.busy
      ? {
          suspend: true,
          status: "BUSY",
        }
      : {}
    textarea.traits = traits
    if (props.busy) {
      textarea.blur()
      return
    }
    textarea.focus()
  })

  const input = (masked: boolean) => (
    <textarea
      height={1}
      wrapMode="none"
      opacity={masked ? 0 : 1}
      selectable={!masked}
      ref={(val: TextareaRenderable) => {
        textarea = val
        setTextareaTarget(val)
      }}
      initialValue={props.value}
      placeholder={props.placeholder ?? "Enter text"}
      placeholderColor={theme.text.muted}
      textColor={props.busy ? theme.text.formfield.disabled : theme.text.formfield.base}
      focusedTextColor={props.busy ? theme.text.formfield.disabled : theme.text.formfield.base}
      cursorColor={props.busy ? theme.background.formfield.disabled : theme.text.base}
      cursorStyle={cursorStyle()}
      onContentChange={() => {
        if (!textarea || textarea.isDestroyed) return
        setMaskedLength(textarea.plainText.length)
      }}
    />
  )

  return (
    <DialogLayout
      header={
        <DialogHeader
          title={props.title}
          description={props.subtitle}
          onClose={() => {
            if (!props.busy) (props.onCancel ?? dialog.clear)()
          }}
        />
      }
      buttons={
        newDesigns() ? (
          <DialogButtons buttons={[{ label: "Submit", run: confirm }]} active={0} hints={extraActions()} />
        ) : undefined
      }
      legacyFooter={
        <Show when={!props.busy} fallback={<text fg={theme.text.muted}>processing…</text>}>
          <DialogFooter
            actions={{
              secondary: [{ title: "submit", command: "dialog.prompt.submit", onTrigger: confirm }, ...extraActions()],
            }}
          />
        </Show>
      }
    >
      <box gap={1}>
        {props.description?.()}
        <Show when={props.mask} fallback={input(false)}>
          <box height={1} position="relative">
            <box position="absolute" left={0} top={0} width="100%" height={1}>
              {input(true)}
            </box>
            <text
              wrapMode="none"
              selectable={false}
              fg={
                maskedLength() > 0
                  ? props.busy
                    ? theme.text.formfield.disabled
                    : theme.text.formfield.base
                  : theme.text.muted
              }
            >
              {maskedLength() > 0
                ? "•".repeat(Math.min(maskedLength(), 32))
                : (props.placeholder ?? "Enter text")}
            </text>
          </box>
        </Show>
        <Show when={props.busy}>
          <Spinner color={theme.text.muted}>{props.busyText ?? "Working…"}</Spinner>
        </Show>
      </box>
    </DialogLayout>
  )
}
