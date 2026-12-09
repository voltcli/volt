<p align="center">
  <a href="https://opencode.ai">
    <picture>
      <source srcset=".github/assets/logo-ornate-dark.svg" media="(prefers-color-scheme: dark)">
      <source srcset=".github/assets/logo-ornate-light.svg" media="(prefers-color-scheme: light)">
      <img src=".github/assets/logo-ornate-light.svg" alt="Volt logo">
    </picture>
  </a>
</p>
<p align="center">The open source AI coding agent.</p>
<p align="center">
  <a href="https://opencode.ai/discord"><img alt="Discord" src="https://img.shields.io/discord/1391832426048651334?style=flat-square&label=discord" /></a>
  <a href="https://www.npmjs.com/package/@opencode/cli"><img alt="npm" src="https://img.shields.io/npm/v/@opencode/cli?style=flat-square" /></a>
  <a href="https://github.com/anomalyco/opencode/actions/workflows/release.yml"><img alt="Upstream build status" src="https://img.shields.io/github/actions/workflow/status/anomalyco/opencode/release.yml?style=flat-square&branch=dev" /></a>
</p>

<p align="center">
  <a href="README.md">English</a> |
  <a href="README.zh.md">简体中文</a> |
  <a href="README.zht.md">繁體中文</a> |
  <a href="README.ko.md">한국어</a> |
  <a href="README.de.md">Deutsch</a> |
  <a href="README.es.md">Español</a> |
  <a href="README.fr.md">Français</a> |
  <a href="README.it.md">Italiano</a> |
  <a href="README.da.md">Dansk</a> |
  <a href="README.ja.md">日本語</a> |
  <a href="README.pl.md">Polski</a> |
  <a href="README.ru.md">Русский</a> |
  <a href="README.bs.md">Bosanski</a> |
  <a href="README.ar.md">العربية</a> |
  <a href="README.no.md">Norsk</a> |
  <a href="README.br.md">Português (Brasil)</a> |
  <a href="README.th.md">ไทย</a> |
  <a href="README.tr.md">Türkçe</a> |
  <a href="README.uk.md">Українська</a> |
  <a href="README.bn.md">বাংলা</a> |
  <a href="README.gr.md">Ελληνικά</a> |
  <a href="README.vi.md">Tiếng Việt</a>
</p>

---

### About

Volt is a community fork of [OpenCode](https://opencode.ai), the open source AI coding agent. It keeps the same session engine, providers, tools, plugins, and configuration format, with the Volt terminal UI and CLI branding.

### Download for Windows

Download the latest portable `Volt.exe` directly from GitHub Releases:

[Download Volt for Windows](https://github.com/voltcli/volt/releases/latest/download/Volt.exe)

No npm account, Node.js installation, or installer is required. The release download works independently of npm.

Or install it from PowerShell without administrator access:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -Command "irm https://raw.githubusercontent.com/voltcli/volt/main/install.ps1 | iex"
```

This installs `Volt.exe` under `%LOCALAPPDATA%\Volt` and adds that folder to your user `PATH`.

### Run from source

```bash
bun install
bun run dev
```

The TUI can also be opened in a specific directory:

```bash
bun run dev /path/to/project
```

### CLI

The installed command is `volt`:

```bash
volt
volt --help
volt /path/to/project
```

The package still includes an `opencode` bin alias for compatibility with existing scripts and integrations.

### Desktop App

Volt's desktop application is built from `packages/desktop`:

```bash
bun run dev:desktop
```

### Data and configuration

New installations use platform-native Volt directories:

- **Windows** - config in `%APPDATA%\volt`; data, cache, state and logs in `%LOCALAPPDATA%\volt`. The database is `%LOCALAPPDATA%\volt\volt.db`.
- **macOS** - config, data and state in `~/Library/Application Support/volt`; cache in `~/Library/Caches/volt`. The database is `~/Library/Application Support/volt/volt.db`.
- **Linux** - config in `~/.config/volt`, data in `~/.local/share/volt`, cache in `~/.cache/volt` and state in `~/.local/state/volt`. The database is `~/.local/share/volt/volt.db`.

Explicit `XDG_CONFIG_HOME`, `XDG_DATA_HOME`, `XDG_CACHE_HOME` and `XDG_STATE_HOME` values take precedence on every platform. `VOLT_CONFIG_DIR`, `VOLT_DATA_DIR`, `VOLT_CACHE_DIR`, `VOLT_STATE_DIR`, `VOLT_TMP_DIR` and `VOLT_DB` override individual paths. For compatibility, `OPENCODE_CONFIG_DIR`, `OPENCODE_TEST_HOME` and `OPENCODE_DB` are still read when the matching Volt variable is unset.

Volt checks each root separately. If a Volt root does not exist and the matching OpenCode root does, Volt keeps using the OpenCode directory in place, so existing sessions, settings, credentials, logs and databases are not moved, copied or deleted. An existing `opencode.db` is opened in place; a fresh installation creates `volt.db`.

### Agents

Volt includes two built-in agents you can switch between with the `Tab` key.

- **build** - Default, full-access agent for development work
- **plan** - Read-only agent for analysis and code exploration
  - Denies file edits by default
  - Asks permission before running bash commands
  - Ideal for exploring unfamiliar codebases or planning changes

A **general** subagent is included for complex searches and multistep tasks. Invoke it with `@general` in messages.

### Documentation

Configuration, providers, tools, plugins and the HTTP API follow the upstream protocol. See the [OpenCode documentation](https://opencode.ai/docs) and the [`specs/`](./specs) directory for the fork's current behavior.

### Contributing

Read [CONTRIBUTING.md](./CONTRIBUTING.md) before submitting a pull request. Development checks run from the repository root:

```bash
bun run check
```

### Upstream

Volt is not built by the OpenCode team and is not affiliated with it. The OpenCode name, links, provider identifiers and package names remain in this repository where they are required for compatibility or to credit the upstream project.

---

**Upstream community** [Discord](https://discord.gg/opencode) | [X.com](https://x.com/opencode)
