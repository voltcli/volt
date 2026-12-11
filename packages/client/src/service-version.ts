import type { DiscoverOptions } from "./service.js"

const maximumLength = 256
const release =
  /^v?([0-9]+)\.([0-9]+)\.([0-9]+)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/

export function matchesVersion(version: string | undefined, options: DiscoverOptions) {
  if (options.version === undefined) return true
  if (version === undefined) return false
  if (typeof options.version === "function") return options.version(version)
  return version === options.version
}

/**
 * Orders two release versions by semver precedence, ignoring build metadata.
 * Returns undefined when either value is not a version this guard can compare.
 */
export function compareVersions(left: string, right: string) {
  const a = parse(left)
  const b = parse(right)
  if (!a || !b) return undefined
  for (let index = 0; index < 3; index++) {
    const difference = a.core[index]! - b.core[index]!
    if (difference !== 0n) return difference > 0n ? 1 : -1
  }
  if (a.prerelease.length === 0 || b.prerelease.length === 0)
    return a.prerelease.length === b.prerelease.length ? 0 : a.prerelease.length === 0 ? 1 : -1
  for (let index = 0; index < Math.max(a.prerelease.length, b.prerelease.length); index++) {
    const x = a.prerelease[index]
    const y = b.prerelease[index]
    if (x === undefined) return -1
    if (y === undefined) return 1
    if (x === y) continue
    const xNumeric = /^[0-9]+$/.test(x)
    const yNumeric = /^[0-9]+$/.test(y)
    if (xNumeric && yNumeric) {
      const difference = BigInt(x) - BigInt(y)
      if (difference !== 0n) return difference > 0n ? 1 : -1
      continue
    }
    if (xNumeric !== yNumeric) return xNumeric ? -1 : 1
    return x < y ? -1 : 1
  }
  return 0
}

function parse(input: string) {
  if (input.length > maximumLength) return
  const match = input.trim().match(release)
  if (!match) return
  return {
    core: [BigInt(match[1]!), BigInt(match[2]!), BigInt(match[3]!)],
    prerelease: match[4]?.split(".") ?? [],
  }
}
