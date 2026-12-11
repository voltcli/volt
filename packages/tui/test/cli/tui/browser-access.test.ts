import { describe, expect, test } from "bun:test"
import {
  browserAccessLabel,
  parseBrowserAccess,
} from "../../../src/component/prompt/browser-access"

describe("browser access", () => {
  test("labels each access mode", () => {
    expect(browserAccessLabel("full")).toBe("web: full")
    expect(browserAccessLabel("ask_open")).toBe("web: ask pages")
    expect(browserAccessLabel("ask_all")).toBe("web: ask all")
  })

  test("falls back to asking before opening a page", () => {
    expect(parseBrowserAccess("full")).toBe("full")
    expect(parseBrowserAccess("ask_all")).toBe("ask_all")
    expect(parseBrowserAccess("ask_open")).toBe("ask_open")
    expect(parseBrowserAccess("unknown")).toBe("ask_open")
    expect(parseBrowserAccess(undefined)).toBe("ask_open")
  })
})
