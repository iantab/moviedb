import { useState } from "preact/hooks"
import type { Availability as Data, TitleService } from "@/lib/availability"
import { imageUrl, type MediaType } from "@/lib/cards"
import { flagEmoji } from "@/lib/country"
import { type Locale, localePath, messages, TMDB_LANGUAGE } from "@/lib/i18n"
import { rememberCountry } from "@/lib/remember-country"
import { fold } from "@/lib/text"

interface Props {
  locale: Locale
  type: MediaType
  id: number
  availability: Data
  initialService: string
  /** [code, name] of the visitor's country. */
  initialCountry: [string, string]
  /** Whether the address names the country, so links should keep it. */
  countryInUrl: boolean
}

const ANY = "any"
const VISIBLE_SERVICES = 6
const ANY_COLORS = { color: "#ffe9a8", ink: "#0b222a" }

export default function Availability({
  locale,
  type,
  id,
  availability: { services, regions },
  initialService,
  initialCountry,
  countryInUrl,
}: Props) {
  const t = messages[locale].availability
  const [serviceKey, setServiceKey] = useState(initialService)
  const [country, setCountry] = useState(initialCountry[0])
  const [keepCountry, setKeepCountry] = useState(countryInUrl)
  const [showAll, setShowAll] = useState(false)
  const [filter, setFilter] = useState("")

  const tmdbUrl = `https://www.themoviedb.org/${type}/${id}/watch?${new URLSearchParams(
    {
      locale: country,
      language: TMDB_LANGUAGE[locale],
    }
  )}`

  if (services.length === 0) {
    return (
      <section class="mt-10 bg-slate py-10">
        <div class="shell">
          <h2 class="text-3xl type-wide sm:text-5xl">{t.nowhere}</h2>
          <p class="mt-4 max-w-prose text-lg">
            {t.nowhereHelp}{" "}
            <a class="underline" href={tmdbUrl}>
              {t.nowhereLink}
            </a>
          </p>
        </div>
      </section>
    )
  }

  const names = new Map([
    initialCountry,
    ...regions.flatMap((r) => r.countries),
  ])
  const allCountries = [...names].sort((a, b) =>
    a[1].localeCompare(b[1], locale)
  )
  const total = regions.reduce((sum, r) => sum + r.countries.length, 0)

  const service = services.find((s) => s.key === serviceKey)
  const { color, ink } = service ?? ANY_COLORS
  const included = service && new Set(service.countries)
  const count = service ? service.countries.length : total

  const here = services.filter((s) => s.countries.includes(country))
  const place = { code: country, name: names.get(country) ?? country }
  const hasIt = included ? included.has(country) : here.length > 0

  const visibleServices = services.filter(
    (s, index) => showAll || index < VISIBLE_SERVICES || s.key === serviceKey
  )
  const hiddenCount = services.length - visibleServices.length

  const needle = fold(filter.trim())
  const shownRegions = regions
    .map((region) => ({
      name: region.name,
      countries: region.countries.filter(
        ([code, name]) =>
          (!included || included.has(code)) &&
          (!needle || fold(name).includes(needle))
      ),
    }))
    .filter((region) => region.countries.length > 0)

  // Real links, so every view can be shared, opened in a tab, or used before
  // the script loads. Plain clicks update in place.
  const href = (nextService: string, nextCountry?: string) =>
    localePath(
      locale,
      `/${type}/${id}?${new URLSearchParams({
        service: nextService,
        ...(nextCountry && { country: nextCountry }),
      })}`
    )

  const inPlace = (update: () => void) => (event: MouseEvent) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button) return
    event.preventDefault()
    update()
  }

  const serviceHref = (key: string) =>
    href(key, keepCountry ? country : undefined)

  const chooseService = (key: string) => {
    setServiceKey(key)
    history.replaceState(null, "", serviceHref(key))
  }

  const chooseCountry = (code: string) => {
    setCountry(code)
    setKeepCountry(true)
    rememberCountry(code)
    history.replaceState(null, "", href(serviceKey, code))
  }

  const chip = (
    key: string,
    label: string,
    n: number,
    logo: string | null | undefined
  ) => (
    <li key={key}>
      <a
        href={serviceHref(key)}
        rel="nofollow"
        aria-current={key === serviceKey ? "true" : undefined}
        onClick={inPlace(() => chooseService(key))}
        class={`flex h-12 items-center gap-2.5 rounded-sm pr-3.5 font-semibold ${
          logo ? "pl-1.5" : "pl-3.5"
        } ${
          key === serviceKey
            ? "bg-mist text-ink"
            : "bg-slate text-mist hover:bg-line"
        }`}
      >
        {logo && (
          <img
            src={imageUrl(logo, "w92")}
            alt=""
            width="36"
            height="36"
            class="size-9 rounded-sm"
          />
        )}
        {label}
        <span class="font-normal tabular-nums opacity-75">{n}</span>
      </a>
    </li>
  )

  const offers = (heading: string, list: TitleService[]) =>
    list.length > 0 && (
      <div class="mt-5">
        <h3 class="text-sm text-haze">{heading}</h3>
        <ul class="mt-2.5 flex flex-col gap-2.5">
          {list.map((s) => (
            <li key={s.key} class="flex items-center gap-3 font-semibold">
              {s.logo && (
                <img
                  src={imageUrl(s.logo, "w92")}
                  alt=""
                  width="36"
                  height="36"
                  class="size-9 rounded-sm"
                />
              )}
              {s.name}
            </li>
          ))}
        </ul>
      </div>
    )

  return (
    <section class="mt-10" aria-label={t.section}>
      <ul
        class="shell flex scrollbar-none gap-2 overflow-x-auto py-1 *:shrink-0 sm:flex-wrap"
        aria-label={t.services}
      >
        {chip(ANY, t.any, total, null)}
        {visibleServices.map((s) =>
          chip(s.key, s.name, s.countries.length, s.logo)
        )}
        {hiddenCount > 0 && (
          <li>
            <button
              type="button"
              onClick={() => setShowAll(true)}
              class="h-12 cursor-pointer px-3 text-haze underline hover:text-mist"
            >
              {t.showMore(hiddenCount)}
            </button>
          </li>
        )}
      </ul>

      <div
        class="mt-5 py-9 transition-colors duration-300 sm:py-12"
        style={{ backgroundColor: color, color: ink }}
        data-answer
      >
        <div class="shell" role="status">
          <h2 class="text-4xl type-wide sm:text-6xl">
            {t.heading(service?.name, count)}
          </h2>
          <p class="mt-4 max-w-prose text-lg sm:text-xl">
            {t.answer({
              place,
              available: hasIt,
              service: service?.name,
              services: here.map((s) => s.name),
            })}
          </p>
        </div>
      </div>

      <div class="shell mt-10 grid gap-10 lg:grid-cols-[1fr_18rem] lg:gap-14">
        <aside class="lg:order-last">
          <div class="rounded-sm bg-night p-5 lg:sticky lg:top-6">
            <label class="block">
              <span class="text-sm text-haze">{t.availableIn}</span>
              <select
                value={country}
                onChange={(event) => chooseCountry(event.currentTarget.value)}
                class="mt-1 block w-full cursor-pointer border-b-4 border-bulb bg-night py-1 text-xl font-bold text-bulb"
              >
                {allCountries.map(([code, name]) => (
                  <option key={code} value={code} selected={code === country}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            {here.length === 0 && <p class="mt-5">{t.noneHere}</p>}
            {offers(
              t.subscription,
              here.filter((s) => !s.free.includes(country))
            )}
            {offers(
              t.free,
              here.filter((s) => s.free.includes(country))
            )}
            <p class="mt-6 text-sm">
              <a class="text-haze underline hover:text-mist" href={tmdbUrl}>
                {t.links}
              </a>
            </p>
          </div>
        </aside>

        <div>
          {count > 20 && (
            <input
              type="search"
              value={filter}
              onInput={(event) => setFilter(event.currentTarget.value)}
              placeholder={t.findCountry}
              aria-label={t.findCountry}
              class="mb-8 h-11 w-full max-w-xs rounded-sm bg-slate px-3.5 placeholder:text-haze"
            />
          )}
          {shownRegions.length === 0 && (
            <p class="text-haze">{t.noMatch(service?.name, filter.trim())}</p>
          )}
          {shownRegions.map((region) => (
            <div key={region.name} class="mb-9">
              <h3 class="mb-3 flex items-baseline gap-3 text-lg font-bold">
                {region.name}
                <span class="font-normal text-haze tabular-nums">
                  {region.countries.length}
                </span>
              </h3>
              <ul class="columns-2 gap-x-6 text-[1.0625rem] type-narrow sm:columns-3 md:columns-4 lg:columns-3 xl:columns-4">
                {region.countries.map(([code, name]) => (
                  <li key={code} class="break-inside-avoid">
                    <a
                      href={href(serviceKey, code)}
                      rel="nofollow"
                      aria-current={code === country ? "true" : undefined}
                      onClick={inPlace(() => chooseCountry(code))}
                      class={`-mx-2 block rounded-sm px-2 py-1.5 ${
                        code === country
                          ? "bg-bulb font-bold text-ink"
                          : "hover:bg-slate"
                      }`}
                    >
                      {/* Two columns, so long names wrap beside the flag. */}
                      <span class="flex gap-1.5">
                        <span
                          class="w-[1.3em] shrink-0 flag"
                          aria-hidden="true"
                          data-flag
                        >
                          {flagEmoji(code)}
                        </span>
                        {name}
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
