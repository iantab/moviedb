export const COUNTRY_COOKIE = "country"
export const FALLBACK_COUNTRY = "US"

/** Returns an uppercase two-letter code, or undefined if it isn't one. */
export function parseCountry(value: string | null | undefined) {
  const code = value?.trim().toUpperCase()
  // Cloudflare reports XX for unknown locations and T1 for Tor.
  return code && /^[A-Z]{2}$/.test(code) && code !== "XX" ? code : undefined
}

/** First usable value wins: URL, then last choice, then location. */
export function pickCountry(
  ...candidates: (string | null | undefined)[]
): string {
  for (const candidate of candidates) {
    const code = parseCountry(candidate)
    if (code) return code
  }
  return FALLBACK_COUNTRY
}

/** The country's flag, or "" for codes that don't have one. */
export function flagEmoji(code: string): string {
  const country = parseCountry(code)
  // Northern Ireland has a code but no emoji.
  if (!country || country === "XI") return ""
  // A flag is its two letters written as "regional indicators", from U+1F1E6.
  return String.fromCodePoint(
    ...[...country].map((letter) => 0x1f1e6 + letter.charCodeAt(0) - 65)
  )
}
