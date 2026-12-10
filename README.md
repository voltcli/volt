<p align="center">
  <a href="https://github.com/voltcli/volt">
    <picture>
      <source srcset=".github/assets/logo-ornate-dark.svg" media="(prefers-color-scheme: dark)">
      <source srcset=".github/assets/logo-ornate-light.svg" media="(prefers-color-scheme: light)">
      <img src=".github/assets/logo-ornate-light.svg" alt="Volt logo">
    </picture>
  </a>
</p>
<p align="center">The open source AI coding agent for Windows.</p>

---

### About

Volt is a standalone AI coding agent that runs in your terminal and works directly in your project. It uses your own API key from [OpenRouter](https://openrouter.ai), Anthropic (Claude), OpenAI (ChatGPT), Google (Gemini), GitHub Copilot, or another supported provider. There is nothing else to install and no Volt account.

### Download for Windows

Download the latest portable `Volt.exe` directly from GitHub Releases:

[Download Volt for Windows](https://github.com/voltcli/volt/releases/latest/download/Volt.exe)

No installer, Node.js, or administrator access is required.

Or install it from PowerShell:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -Command "irm https://raw.githubusercontent.com/voltcli/volt/main/install.ps1 | iex"
```

The installer puts `Volt.exe` in `%LOCALAPPDATA%\Volt` and adds that folder to your user `PATH`. Open a new terminal afterwards and check it:

```powershell
volt --version
```

### Update

Run the same PowerShell command again. It stops a running Volt if needed, removes the previous `Volt.exe`, and replaces it with the latest release. Your sessions, settings, and API key are kept. There is no separate updater.

To install or reinstall a specific version:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -Command "& ([scriptblock]::Create((irm https://raw.githubusercontent.com/voltcli/volt/main/install.ps1))) -Version 2.4.11"
```

### First run

The first time it starts, Volt asks you to connect a provider. Choose OpenRouter, Anthropic (Claude), OpenAI (ChatGPT), Google (Gemini), GitHub Copilot, or another integration, then paste an API key or sign in. Credentials are stored on your computer.

To add another provider, switch accounts, or remove a key later, open **Settings** → **Providers & API keys**, or type `/connect`. You can connect more than one provider and switch models at any time.

### Usage

```powershell
volt                          # start in the current folder
volt C:\path\to\project       # start in a specific project
volt --help                   # list command-line options
```

- Type a request and press Enter.
- Press `Tab` to switch between the **Build** and **Plan** agents.
- Type `/help` to see the available commands, and `/exit` to quit.

**Build** is the default full-access agent. **Plan** is read-only: it denies file edits, asks before running shell commands, and is useful for exploring a codebase before changing it. A **General** subagent is available with `@general` for larger searches and multi-step work.

### Data and configuration

Volt keeps its files in platform-native directories:

- **Windows** - config in `%APPDATA%\volt`; data, cache, state, and logs in `%LOCALAPPDATA%\volt`. The database is `%LOCALAPPDATA%\volt\volt.db`.
- **macOS** - config, data, and state in `~/Library/Application Support/volt`; cache in `~/Library/Caches/volt`. The database is `~/Library/Application Support/volt/volt.db`.
- **Linux** - config in `~/.config/volt`, data in `~/.local/share/volt`, cache in `~/.cache/volt`, and state in `~/.local/state/volt`. The database is `~/.local/share/volt/volt.db`.

Explicit `XDG_CONFIG_HOME`, `XDG_DATA_HOME`, `XDG_CACHE_HOME`, and `XDG_STATE_HOME` values take precedence. `VOLT_CONFIG_DIR`, `VOLT_DATA_DIR`, `VOLT_CACHE_DIR`, `VOLT_STATE_DIR`, `VOLT_TMP_DIR`, and `VOLT_DB` override individual paths.

Volt checks each root separately. If a Volt root does not exist and the matching OpenCode root does, Volt keeps using the OpenCode directory, so existing sessions, settings, credentials, logs, and databases are not moved, copied, or deleted. An existing `opencode.db` is opened in place; a fresh installation creates `volt.db`.

### Local compression

Local compression reduces the size of each model request without calling another model. It keeps the newest 15,000 tokens of the conversation verbatim, then shortens older tool output, long text, reasoning, and images before sending. Your session history is not changed.

It is off by default. Turn it on in `opencode.json` (or `opencode.jsonc`) in the config directory:

```json
{
  "compaction": {
    "local": true
  }
}
```

The protected tail follows `compaction.keep.tokens`. For example, `{ "compaction": { "local": true, "keep": { "tokens": 30000 } } }` keeps the newest 30,000 tokens untouched. Local compression uses no summary model and costs no extra tokens.

### Development

```bash
bun install
bun run dev            # run the TUI from source
bun run check          # lint and type-check
```

### Upstream

Volt is a community fork of [OpenCode](https://opencode.ai) and is not built by or affiliated with the OpenCode team. It keeps the same session engine, providers, tools, plugins, and configuration format.

### License

MIT. See [LICENSE](./LICENSE).
