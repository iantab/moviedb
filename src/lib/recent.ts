import { type Card, isMediaType } from "./cards"
import type { Locale } from "./i18n"

const KEY = "streamscout:recent"
export const RECENT_LIMIT = 20

/**
 * A viewed title. Its own `title` and `poster` are in whichever language it was
 * last viewed in, and stand in until there's a translation.
 */
export interface RecentCard extends Card {
  translations?: Partial<Record<Locale, Pick<Card, "title" | "poster">>>
}

export const cardKey = ({ type, id }: Pick<Card, "type" | "id">) =>
  `${type}-${id}`

const isCard = (value: unknown): value is RecentCard => {
  const card = value as RecentCard | null
  return (
    typeof card === "object" &&
    card !== null &&
    isMediaType(card.type) &&
    Number.isInteger(card.id) &&
    typeof card.title === "string"
  )
}

const withTranslation = (
  saved: RecentCard,
  { title, poster }: Card,
  locale: Locale
): RecentCard => ({
  ...saved,
  translations: { ...saved.translations, [locale]: { title, poster } },
})

// Storage can be blocked or full. Losing history shouldn't break the page.
export function readRecent(): RecentCard[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]")
    return Array.isArray(stored) ? stored.filter(isCard) : []
  } catch {
    return []
  }
}

function writeRecent(cards: RecentCard[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(cards.slice(0, RECENT_LIMIT)))
  } catch {
    // See above.
  }
}

/** Puts a title first, keeping the languages it was already known in. */
export function addRecent(card: Card, locale: Locale) {
  const cards = readRecent()
  const isSame = (other: Card) => cardKey(other) === cardKey(card)
  const { translations } = cards.find(isSame) ?? {}
  writeRecent([
    withTranslation({ ...card, translations }, card, locale),
    ...cards.filter((other) => !isSame(other)),
  ])
}

export function clearRecent() {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // See above.
  }
}

/** The card as it should appear in a language, or the closest there is. */
export const inLanguage = (card: RecentCard, locale: Locale): Card => ({
  ...card,
  ...card.translations?.[locale],
})

export const missingLanguage = (cards: RecentCard[], locale: Locale) =>
  cards.filter((card) => !card.translations?.[locale])

/**
 * Saves fetched translations and returns the updated list. Reads the list
 * again first, since it may have been cleared while they were loading.
 */
export function saveTranslations(fetched: Card[], locale: Locale) {
  const byKey = new Map(fetched.map((card) => [cardKey(card), card]))
  const cards = readRecent().map((saved) => {
    const translated = byKey.get(cardKey(saved))
    return translated ? withTranslation(saved, translated, locale) : saved
  })
  if (cards.length > 0) writeRecent(cards)
  return cards
}
