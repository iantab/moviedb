import { type Card, isMediaType } from "./cards"

const KEY = "streamscout:recent"
const LIMIT = 20

const isCard = (value: unknown): value is Card => {
  const card = value as Card | null
  return (
    typeof card === "object" &&
    card !== null &&
    isMediaType(card.type) &&
    Number.isInteger(card.id) &&
    typeof card.title === "string"
  )
}

// Storage can be blocked or full. Losing history shouldn't break the page.
export function readRecent(): Card[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]")
    return Array.isArray(stored) ? stored.filter(isCard) : []
  } catch {
    return []
  }
}

export function addRecent(card: Card) {
  const rest = readRecent().filter(
    (c) => !(c.id === card.id && c.type === card.type)
  )
  try {
    localStorage.setItem(KEY, JSON.stringify([card, ...rest].slice(0, LIMIT)))
  } catch {
    // See above.
  }
}

export function clearRecent() {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // See above.
  }
}
