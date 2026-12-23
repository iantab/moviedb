import { defineMiddleware } from "astro:middleware"
import {
  DEFAULT_LOCALE,
  isLocale,
  LANGUAGE_COOKIE,
  localePath,
  preferredLocale,
  splitLocale,
} from "@/lib/i18n"

const YEAR = 60 * 60 * 24 * 365

/**
 * Works out the language, then serves /ja/anything from the same page as
 * /anything.
 */
export const onRequest = defineMiddleware((context, next) => {
  const { cookies, locals, request, url } = context

  // Pages that hand over to /404 come through here a second time.
  if (locals.locale) return next()

  const { locale, path } = splitLocale(url.pathname)

  // The language switch links to ?lang=. Save the choice, then tidy the URL.
  const chosen = url.searchParams.get("lang")
  if (isLocale(chosen)) {
    cookies.set(LANGUAGE_COOKIE, chosen, {
      path: "/",
      maxAge: YEAR,
      sameSite: "lax",
    })
    const params = new URLSearchParams(url.searchParams)
    params.delete("lang")
    const search = params.size > 0 ? `?${params}` : ""
    return context.redirect(localePath(chosen, path) + search)
  }

  // Only the home page follows the visitor's language. Any other link opens in
  // the language it was shared in.
  if (locale === DEFAULT_LOCALE && path === "/") {
    const saved = cookies.get(LANGUAGE_COOKIE)?.value
    const wanted = isLocale(saved)
      ? saved
      : preferredLocale(request.headers.get("accept-language"))
    if (wanted !== DEFAULT_LOCALE)
      return context.redirect(localePath(wanted, "/") + url.search)
  }

  locals.locale = locale
  locals.path = path
  // Read now, because the rewrite below replaces the request and drops `cf`.
  locals.visitorCountry = request.cf?.country as string | undefined

  return locale === DEFAULT_LOCALE ? next() : next(path + url.search)
})
