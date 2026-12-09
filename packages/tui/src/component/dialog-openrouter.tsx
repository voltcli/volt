import type { LocationRef } from "@opencode/client"
import { openUrl } from "@opencode/util/open"
import { createMemo, createSignal, Show } from "solid-js"
import { useClient } from "../context/client"
import { useData } from "../context/data"
import { useLocation } from "../context/location"
import { useTheme } from "../context/theme"
import { useDialog } from "../ui/dialog"
import { DialogPrompt } from "../ui/dialog-prompt"
import { DialogSelect } from "../ui/dialog-select"
import { Link } from "../ui/link"
import { useToast } from "../ui/toast"
import { errorMessage } from "../util/error"
import { credentialConnections } from "./dialog-integration"

const KEYS_URL = "https://openrouter.ai/settings/keys"
const KEY_CHECK_URL = "https://openrouter.ai/api/v1/key"

/** Blocks a fresh launch until a real OpenRouter key is saved as Volt's OpenRouter credential. */
export function DialogOpenRouter(props: {
  location: LocationRef
  onConnected: () => void
  onCancel?: () => void
  required?: boolean
  /** Credentials replaced by a successful save; the previous keys are removed after the new one is active. */
  replaceCredentialIDs?: readonly string[]
}) {
  const client = useClient()
  const data = useData()
  const toast = useToast()
  const theme = useTheme().surface("dialog")
  const [busy, setBusy] = createSignal(false)
  const [error, setError] = createSignal<string>()
  const replacing = () => (props.replaceCredentialIDs?.length ?? 0) > 0

  async function save(input: string) {
    const key = input.trim()
    if (!key) {
      setError("Paste your OpenRouter API key first.")
      return
    }
    setError(undefined)
    setBusy(true)
    let verified = false
    try {
      const response = await fetch(KEY_CHECK_URL, {
        headers: { Authorization: `Bearer ${key}`, Accept: "application/json" },
        signal: AbortSignal.timeout(15_000),
      })
      if (!response.ok) {
        setError(
          response.status === 401 || response.status === 403
            ? "OpenRouter rejected this API key. Check it and try again."
            : `OpenRouter could not verify this key (HTTP ${response.status}).`,
        )
        return
      }
      const body: unknown = await response.json().catch(() => undefined)
      if (typeof body !== "object" || body === null || !("data" in body)) {
        setError("OpenRouter returned an unexpected response. Try again.")
        return
      }
      verified = true
      await client.api.integration.connect.key({
        integrationID: "openrouter",
        location: { directory: props.location.directory },
        key,
      })
      const removals = await Promise.allSettled(
        (props.replaceCredentialIDs ?? []).map((credentialID) =>
          client.api.credential.remove({ credentialID }),
        ),
      )
      const staleRemovalFailed = removals.some((result) => result.status === "rejected")
      data.location.integration.invalidate(props.location)
      data.location.model.invalidate(props.location)
      data.location.provider.invalidate(props.location)
      await Promise.allSettled([
        data.location.integration.sync(props.location),
        data.location.model.sync(props.location),
        data.location.provider.sync(props.location),
      ])
      toast.show({
        variant: "success",
        message: replacing() ? "OpenRouter key updated" : "OpenRouter connected",
      })
      if (staleRemovalFailed)
        toast.show({ variant: "warning", message: "The new key is saved, but the old key could not be removed." })
      props.onConnected()
    } catch (cause) {
      setError(
        verified
          ? errorMessage(cause)
          : cause instanceof Error && cause.name === "TimeoutError"
            ? "OpenRouter timed out. Check your connection and try again."
            : "Could not reach OpenRouter. Check your connection and try again.",
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <DialogPrompt
      title={replacing() ? "Replace OpenRouter API key" : "OpenRouter API key"}
      placeholder="Paste your OpenRouter API key"
      mask
      busy={busy()}
      busyText="Checking key with OpenRouter…"
      onCancel={() => {
        if (props.onCancel) return props.onCancel()
        if (props.required !== false) setError("An OpenRouter API key is required to use Volt.")
      }}
      onConfirm={(value) => void save(value)}
      description={() => (
        <box gap={1}>
          <text>
            {props.required === false
              ? "Paste your OpenRouter API key. Volt checks it before saving."
              : "You need an OpenRouter API key before you can use Volt."}
          </text>
          <text fg={theme.text.muted}>
            Your key is hidden while you type. Volt keeps it on this computer and won't ask again.
          </text>
          <box flexDirection="row" gap={1}>
            <text fg={theme.text.muted}>No key yet?</text>
            <Link href={KEYS_URL} fg={theme.markdown.link}>
              Open link
            </Link>
          </box>
          <Show when={error()}>{(value) => <text fg={theme.text.feedback.error.base}>{value()}</text>}</Show>
        </box>
      )}
    />
  )
}

/** Settings action for replacing or removing the key saved above. */
export function DialogOpenRouterSettings(props: { onClose: () => void }) {
  const data = useData()
  const currentLocation = useLocation()
  const dialog = useDialog()
  const client = useClient()
  const toast = useToast()
  const theme = useTheme().surface("dialog")
  const location = () => currentLocation.ref ?? data.location.default()
  const integration = createMemo(() =>
    data.location.integration.list(location())?.find((item) => item.id === "openrouter"),
  )
  const credentials = createMemo(() => {
    const current = integration()
    return current ? credentialConnections(current) : []
  })
  const hasEnvironment = createMemo(
    () => integration()?.connections.some((connection) => connection.type === "env") ?? false,
  )
  const [busy, setBusy] = createSignal(false)
  const [confirming, setConfirming] = createSignal(false)
  const back = () => dialog.replace(() => <DialogOpenRouterSettings onClose={props.onClose} />)

  async function sync() {
    const target = location()
    data.location.integration.invalidate(target)
    data.location.model.invalidate(target)
    data.location.provider.invalidate(target)
    await Promise.allSettled([
      data.location.integration.sync(target),
      data.location.model.sync(target),
      data.location.provider.sync(target),
    ])
  }

  async function remove() {
    if (busy()) return
    if (!confirming()) return setConfirming(true)
    const saved = credentials()
    if (saved.length === 0) return
    setBusy(true)
    setConfirming(false)
    try {
      const removals = await Promise.allSettled(
        saved.map((credential) => client.api.credential.remove({ credentialID: credential.id })),
      )
      await sync()
      const failure = removals.find((result) => result.status === "rejected")
      if (failure) toast.error(failure.reason)
      else toast.show({ variant: "success", message: "OpenRouter key removed" })
    } finally {
      setBusy(false)
    }
  }

  if (!integration())
    return (
      <DialogSelect
        title="OpenRouter API key"
        options={[]}
        emptyView={<text fg={theme.text.muted}>OpenRouter is not available yet. Try again in a moment.</text>}
        onCancel={props.onClose}
      />
    )

  const active = credentials()[0]
  return (
    <DialogSelect
      title="OpenRouter API key"
      description={
        active
          ? `Saved on this computer as ${active.label}.`
          : hasEnvironment()
            ? "Using OPENROUTER_API_KEY from the environment."
            : "No OpenRouter key is saved yet."
      }
      options={[
        {
          title: active ? "Replace API key" : "Add API key",
          description: "OpenRouter checks the key before Volt saves it.",
          value: "edit",
          onSelect: () => {
            const previous = credentials().map((credential) => credential.id)
            dialog.replace(() => (
              <DialogOpenRouter
                location={location()}
                required={false}
                replaceCredentialIDs={previous}
                onCancel={back}
                onConnected={back}
              />
            ))
          },
        },
        ...(credentials().length > 0
          ? [
              {
                title: busy()
                  ? "Removing…"
                  : confirming()
                    ? "Press Enter again to remove"
                    : credentials().length > 1
                      ? "Remove saved keys"
                      : "Remove API key",
                description: "Delete the saved key from this computer.",
                value: "remove",
                fg: confirming() ? theme.text.action.destructive.focused : undefined,
                bg: confirming() ? theme.background.action.destructive.focused : undefined,
                onSelect: () => void remove(),
              },
            ]
          : []),
        {
          title: "Open OpenRouter key page",
          description: "Create or manage API keys on OpenRouter.",
          value: "open",
          onSelect: () => void openUrl(KEYS_URL).catch(toast.error),
        },
      ]}
      locked={busy()}
      onMove={() => setConfirming(false)}
      onCancel={props.onClose}
    />
  )
}
