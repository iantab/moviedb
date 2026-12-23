import { beforeEach, describe, expect, it, vi } from "vitest"
import type { Card } from "@/lib/cards"
import {
  addRecent,
  clearRecent,
  inLanguage,
  missingLanguage,
  readRecent,
  RECENT_LIMIT,
  saveTranslations,
} from "@/lib/recent"

const KEY = "streamscout:recent"
const inception: Card = {
  type: "movie",
  id: 27205,
  title: "Inception",
  year: "2010",
  poster: "/en.jpg",
}
const inJapanese = { ...inception, title: "インセプション", poster: "/ja.jpg" }

beforeEach(() => {
  const store = new Map<string, string>()
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => store.set(key, value),
    removeItem: (key: string) => store.delete(key),
  })
})

describe("recently viewed", () => {
  it("remembers each language a title was viewed in", () => {
    addRecent(inception, "en")
    addRecent(inJapanese, "ja")
    const [card, ...rest] = readRecent()
    expect(rest).toEqual([])
    expect(inLanguage(card, "en")).toMatchObject({
      title: "Inception",
      poster: "/en.jpg",
    })
    expect(inLanguage(card, "ja")).toMatchObject({
      title: "インセプション",
      poster: "/ja.jpg",
    })
    expect(missingLanguage([card], "en")).toEqual([])
  })

  it("still reads history saved without languages", () => {
    localStorage.setItem(KEY, JSON.stringify([inception, { type: "x" }, null]))
    const cards = readRecent()
    expect(cards).toEqual([inception])
    expect(inLanguage(cards[0], "ja").title).toBe("Inception")
    expect(missingLanguage(cards, "en")).toEqual(cards)
  })

  it("adds fetched translations without losing others", () => {
    addRecent({ ...inception, id: 1 }, "en")
    addRecent(inception, "en")
    const cards = saveTranslations([inJapanese], "ja")
    expect(cards).toEqual(readRecent())
    expect(cards.map((card) => inLanguage(card, "ja").title)).toEqual([
      "インセプション",
      "Inception",
    ])
    expect(inLanguage(cards[0], "en").title).toBe("Inception")
    expect(missingLanguage(cards, "ja").map((card) => card.id)).toEqual([1])
  })

  it("doesn't bring back a list cleared in the meantime", () => {
    addRecent(inception, "en")
    clearRecent()
    expect(saveTranslations([inJapanese], "ja")).toEqual([])
    expect(readRecent()).toEqual([])
  })

  it("keeps the newest titles, up to the limit", () => {
    for (let id = 1; id <= RECENT_LIMIT + 5; id++)
      addRecent({ ...inception, id }, "en")
    const cards = readRecent()
    expect(cards).toHaveLength(RECENT_LIMIT)
    expect(cards[0].id).toBe(RECENT_LIMIT + 5)
  })
})
