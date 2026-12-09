# Releasing Volt

GitHub Releases is the primary download. Users can download `Volt.exe` from the latest release without npm, a Node.js install, or an account. The npm package is an optional second channel and contains only:

- `bin/Volt.exe`
- `package.json`
- `README.md`
- `LICENSE`

## One-time npm setup

npm only lets you add a Trusted Publisher to a package that already exists. Publish a placeholder
`voltcli@0.0.0` once by hand, then configure the Trusted Publisher. Do not create an npm token for this.

```sh
npm login
PACKAGE_DIR="$(mktemp -d)"
printf '{"name":"voltcli","version":"0.0.0","description":"placeholder"}\n' > "$PACKAGE_DIR/package.json"
npm publish "$PACKAGE_DIR" --access public
```

Then add a Trusted Publisher on npmjs.com under the `voltcli` package settings:

- Provider: GitHub Actions
- Organization or user: `voltcli`
- Repository: `volt`
- Workflow filename: `publish.yml`
- Environment: leave blank (the workflow does not use a GitHub environment)
- Allowed actions: enable **npm publish** as well as the default **npm stage publish**, because the workflow uses
  `npm publish`

No `NPM_TOKEN` secret is needed. The workflow requests an OIDC token with `id-token: write` and npm exchanges it for a short-lived publish credential. A new Trusted Publisher must complete its first successful publish within two days or it expires; create it immediately before the first release.

After the Trusted Publisher is configured, add a repository variable named `PUBLISH_NPM` with the value `true`. Until that variable exists, the release workflow publishes the GitHub Release asset and skips the npm steps, so a release never fails because npm is not set up yet.

The repository's `packages/cli/package.json` version must match the release tag (with or without a leading `v`).

## Release steps

1. Update the version in `packages/cli/package.json`.
2. Commit and push the change to this repository.
3. Create and publish a GitHub Release with that version as the tag, for example `v2.4.6`.
4. The `publish` workflow builds `opencode.exe`, verifies it, attaches it to the release as `Volt.exe`, then packs and publishes the optional npm tarball. The release download does not depend on npm publishing succeeding.

The workflow runs only after the GitHub Release is published. A draft release does not publish anything.

## Source archives

GitHub automatically exposes source archives for a public repository and for public releases. A public repository cannot hide those archives while it remains public. The release workflow does not upload source or development files; it uploads only `Volt.exe`.

## Users' API keys

The executable contains no API keys. Users connect their own OpenRouter key on first run, and the key is stored locally. Do not add `.env` files, credentials, or local configuration to the npm package, the repository, or a release.
