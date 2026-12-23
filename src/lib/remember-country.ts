import { COUNTRY_COOKIE } from "./country"

/**
 * Saved only when someone actively picks a country, so that opening a shared
 * link to another country doesn't change theirs.
 */
export function rememberCountry(code: string) {
  document.cookie = `${COUNTRY_COOKIE}=${code}; path=/; max-age=31536000; samesite=lax`
}
