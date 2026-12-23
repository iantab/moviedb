/** The commit this was built from. See astro.config.mjs. */
declare const __VERSION__: string

declare namespace App {
  /** Set for every request in src/middleware.ts. */
  interface Locals {
    locale: import("@/lib/i18n").Locale
    /** The address without its language prefix. */
    path: string
    /** Two-letter code from Cloudflare, when it knows. */
    visitorCountry?: string
  }
}
