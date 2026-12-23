import { describe, expect, it } from "vitest"
import {
  localePath,
  LOCALES,
  messages,
  preferredLocale,
  splitLocale,
} from "@/lib/i18n"
import { fold, isSearchable } from "@/lib/text"

describe("addresses", () => {
  it("prefixes every language but English", () => {
    expect(localePath("en", "/movie/1")).toBe("/movie/1")
    expect(localePath("ja", "/movie/1?service=any")).toBe(
      "/ja/movie/1?service=any"
    )
    expect(localePath("ja", "/")).toBe("/ja")
    expect(localePath("ja", "/#top")).toBe("/ja#top")
  })
  it("reads the language back out", () => {
    expect(splitLocale("/ja")).toEqual({ locale: "ja", path: "/" })
    expect(splitLocale("/ja/tv/2")).toEqual({ locale: "ja", path: "/tv/2" })
    expect(splitLocale("/tv/2")).toEqual({ locale: "en", path: "/tv/2" })
    expect(splitLocale("/japan")).toEqual({ locale: "en", path: "/japan" })
  })
  it("never yields a path that leads to another website", () => {
    expect(splitLocale("//evil.example").path).toBe("/evil.example")
    expect(splitLocale("/ja//evil.example").path).toBe("/evil.example")
  })
})

describe("preferredLocale", () => {
  it("follows the order the browser asks for", () => {
    expect(preferredLocale("ja-JP,ja;q=0.9,en;q=0.8")).toBe("ja")
    expect(preferredLocale("en-CA,en;q=0.9,ja;q=0.8")).toBe("en")
    expect(preferredLocale("en;q=0.5, ja;q=0.7")).toBe("ja")
    expect(preferredLocale("fr-CA,ja;q=0.5")).toBe("ja")
  })
  it("falls back to English", () => {
    expect(preferredLocale(null)).toBe("en")
    expect(preferredLocale("fr,de;q=0.5")).toBe("en")
    expect(preferredLocale("ja;q=0")).toBe("en")
  })
})

describe("phrases", () => {
  const canada = { code: "CA", name: "Canada" }
  const kanada = { code: "CA", name: "カナダ" }
  const en = messages.en.availability
  const ja = messages.ja.availability

  it("counts countries", () => {
    expect(en.heading("Netflix", 29)).toBe("On Netflix in 29 countries")
    expect(en.heading(undefined, 1)).toBe("Streaming in 1 country")
    expect(ja.heading("Netflix", 29)).toBe("Netflixでは29か国で配信中")
    expect(ja.heading(undefined, 91)).toBe("91か国で配信中")
  })

  it("says whether it's available, in English", () => {
    const us = { code: "US", name: "United States" }
    expect(
      en.answer({ place: us, available: true, service: "Hulu", services: [] })
    ).toBe("The United States is one of them.")
    expect(
      en.answer({ place: canada, available: true, services: ["A", "B"] })
    ).toBe("In Canada, it's on A and B.")
    expect(
      en.answer({
        place: canada,
        available: false,
        service: "Hulu",
        services: ["A", "B", "C", "D", "E"],
      })
    ).toBe("Not in Canada, but it's on A, B, C and 2 more there.")
  })

  it("says whether it's available, in Japanese", () => {
    expect(
      ja.answer({ place: kanada, available: true, service: "A", services: [] })
    ).toBe("カナダでも見られます。")
    expect(
      ja.answer({
        place: kanada,
        available: false,
        service: "Hulu",
        services: ["Crave"],
      })
    ).toBe("カナダでは未配信ですが、Craveで見られます。")
    expect(ja.answer({ place: kanada, available: false, services: [] })).toBe(
      "カナダでは、どのサービスでも配信されていません。"
    )
  })

  it("places all three dropdowns in every language", () => {
    for (const locale of LOCALES) {
      const slots = messages[locale].top.heading.match(/\{\w+\}/g)
      expect(slots?.sort()).toEqual(["{country}", "{service}", "{type}"])
    }
  })

  it("formats running time", () => {
    expect(messages.en.title.runtime(148)).toBe("2 h 28 min")
    expect(messages.ja.title.runtime(148)).toBe("2時間28分")
    expect(messages.ja.title.runtime(60)).toBe("1時間")
  })
})

describe("typing in Japanese", () => {
  it("matches hiragana to katakana, and ignores case and width", () => {
    expect(fold("カナダ")).toContain(fold("かな"))
    expect(fold("United States")).toContain(fold("ｕｎｉｔｅｄ"))
  })
  it("allows one-character searches only where they mean something", () => {
    expect(isSearchable("嵐")).toBe(true)
    expect(isSearchable("a")).toBe(false)
    expect(isSearchable("up")).toBe(true)
  })
})
