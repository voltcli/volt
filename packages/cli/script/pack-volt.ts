#!/usr/bin/env bun
import { copyFile, mkdir, rm, stat, writeFile } from "node:fs/promises"
import path from "node:path"
import pkg from "../package.json"

const dir = path.resolve(import.meta.dir, "..")
const dist = path.join(dir, "dist")
const source = path.join(dist, "cli-windows-x64", "bin", "opencode.exe")
const packageRoot = path.join(dist, "npm", "voltcli")
const destination = path.join(dist, "npm")
const tarball = path.join(destination, `voltcli-${pkg.version}.tgz`)

if (!(await Bun.file(source).exists())) throw new Error(`Missing built executable: ${source}`)

await rm(packageRoot, { recursive: true, force: true })
await mkdir(path.join(packageRoot, "bin"), { recursive: true })
await copyFile(source, path.join(packageRoot, "bin", "Volt.exe"))
await copyFile(path.join(dir, "../../LICENSE"), path.join(packageRoot, "LICENSE"))
await writeFile(
  path.join(packageRoot, "README.md"),
  `# Volt CLI

Volt CLI is a terminal coding agent. This package contains the Windows x64 build.

## Install

\`\`\`sh
npm install -g voltcli
volt
\`\`\`

## First run

Volt asks you to connect a provider before you can use it. Choose OpenRouter, Anthropic (Claude), OpenAI (ChatGPT),
Google (Gemini), GitHub Copilot, or another integration, then paste an API key or sign in. Credentials are stored on
your computer, and Volt won't ask again.

## Add or remove providers

Open **Settings** → **Providers & API keys**, or type `/connect`. You can connect more than one provider, switch
accounts, and remove keys there.

This package is for Windows x64 only. It does not include an API key, source code, source maps, debug symbols or
development files.
`,
)
await writeFile(
  path.join(packageRoot, "package.json"),
  JSON.stringify(
    {
      name: "voltcli",
      version: pkg.version,
      description: "Volt CLI: a terminal coding agent for Windows",
      license: pkg.license,
      bin: { volt: "./bin/Volt.exe" },
      files: ["bin/Volt.exe", "README.md", "LICENSE"],
      os: ["win32"],
      cpu: ["x64"],
      keywords: ["volt", "voltcli", "coding", "agent", "openrouter", "cli"],
      repository: {
        type: "git",
        url: "git+https://github.com/voltcli/volt.git",
      },
      homepage: "https://github.com/voltcli/volt#readme",
      bugs: { url: "https://github.com/voltcli/volt/issues" },
      author: "Volt contributors",
      publishConfig: { access: "public" },
    },
    null,
    2,
  ),
)

const packed = Bun.spawnSync({
  cmd: ["npm", "pack", "--pack-destination", destination],
  cwd: packageRoot,
  stdout: "inherit",
  stderr: "inherit",
})
if (packed.exitCode !== 0) throw new Error(`npm pack failed with exit code ${packed.exitCode}`)

const info = await stat(tarball)
console.log(`tarball: ${tarball}`)
console.log(`bytes: ${info.size}`)
