import { useState } from "preact/hooks"
import type { Availability as Data, TitleService } from "@/lib/availability"
import { imageUrl, type MediaType } from "@/lib/cards"
import { inSentence } from "@/lib/country"
import { rememberCountry } from "@/lib/remember-country"

interface Props {
  type: MediaType
  id: number
  availability: Data
  initialService: string
  /** [code, name] of the visitor's country. */
  initialCountry: [string, string]
}

const ANY = "any"
const VISIBLE_SERVICES = 6
const ANY_COLORS = { color: "#ffe9a8", ink: "#0b222a" }

const countries = (n: number) => `${n} ${n === 1 ? "country" : "countries"}`

function listNames(services: TitleService[]) {
  const names = services.slice(0, 3).map((s) => s.name)
  if (services.length > 3) names.push(`${services.length - 3} more`)
  return names.length < 2
    ? names.join("")
    : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`
}

export default function Availability({
  type,
  id,
  availability: { services, regions },
  initialService,
  initialCountry,
}: Props) {
  const [serviceKey, setServiceKey] = useState(initialService)
  const [country, setCountry] = useState(initialCountry[0])
  const [showAll, setShowAll] = useState(false)
  const [filter, setFilter] = useState("")

  const tmdbUrl = `https://www.themoviedb.org/${type}/${id}/watch?locale=${country}`

  if (services.length === 0) {
    return (
      <section class="mt-10 bg-slate py-10">
        <div class="shell">
          <h2 class="text-3xl type-wide sm:text-5xl">
            Not streaming anywhere right now
          </h2>
          <p class="mt-4 max-w-prose text-lg">
            No streaming service in any country lists it. It may still be in
            cinemas, or available to rent or buy.{" "}
            <a class="underline" href={tmdbUrl}>
              Check rent and buy options on TMDB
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
  const allCountries = [...names].sort((a, b) => a[1].localeCompare(b[1]))
  const total = regions.reduce((sum, r) => sum + r.countries.length, 0)

  const service = services.find((s) => s.key === serviceKey)
  const { color, ink } = service ?? ANY_COLORS
  const included = service && new Set(service.countries)
  const count = service ? service.countries.length : total

  const here = services.filter((s) => s.countries.includes(country))
  const place = inSentence(country, names.get(country) ?? country)
  const placeStart = place[0].toUpperCase() + place.slice(1)
  const hasIt = included ? included.has(country) : here.length > 0

  const visibleServices = services.filter(
    (s, index) => showAll || index < VISIBLE_SERVICES || s.key === serviceKey
  )
  const hiddenCount = services.length - visibleServices.length

  const needle = filter.trim().toLowerCase()
  const shownRegions = regions
    .map((region) => ({
      name: region.name,
      countries: region.countries.filter(
        ([code, name]) =>
          (!included || included.has(code)) &&
          (!needle || name.toLowerCase().includes(needle))
      ),
    }))
    .filter((region) => region.countries.length > 0)

  // Real links, so every view can be shared, opened in a tab, or used before
  // the script loads. Plain clicks update in place.
  const href = (nextService: string, nextCountry?: string) =>
    `/${type}/${id}?${new URLSearchParams({
      service: nextService,
      ...(nextCountry && { country: nextCountry }),
    })}`

  const inPlace = (update: () => void) => (event: MouseEvent) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button) return
    event.preventDefault()
    update()
  }

  const chooseService = (key: string) => {
    setServiceKey(key)
    const inUrl = new URLSearchParams(location.search).get("country")
    history.replaceState(null, "", href(key, inUrl ? country : undefined))
  }

  const chooseCountry = (code: string) => {
    setCountry(code)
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
        href={href(key)}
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
    <section class="mt-10" aria-label="Where it's streaming">
      <ul
        class="shell flex scrollbar-none gap-2 overflow-x-auto py-1 *:shrink-0 sm:flex-wrap"
        aria-label="Streaming service"
      >
        {chip(ANY, "Any service", total, null)}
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
              Show {hiddenCount} more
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
            {service ? `On ${service.name}` : "Streaming"} in {countries(count)}
          </h2>
          <p class="mt-4 max-w-prose text-lg sm:text-xl">
            {hasIt
              ? service
                ? `${placeStart} is one of them.`
                : `In ${place}, it's on ${listNames(here)}.`
              : here.length > 0
                ? `Not in ${place}, but it's on ${listNames(here)} there.`
                : `Not in ${place}, on this or any other service.`}
          </p>
        </div>
      </div>

      <div class="shell mt-10 grid gap-10 lg:grid-cols-[1fr_18rem] lg:gap-14">
        <aside class="lg:order-last">
          <div class="rounded-sm bg-night p-5 lg:sticky lg:top-6">
            <label class="block">
              <span class="text-sm text-haze">What's available in</span>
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
            {here.length === 0 && (
              <p class="mt-5">No service streams it here.</p>
            )}
            {offers(
              "With a subscription",
              here.filter((s) => !s.free.includes(country))
            )}
            {offers(
              "Free to watch",
              here.filter((s) => s.free.includes(country))
            )}
            <p class="mt-6 text-sm">
              <a class="text-haze underline hover:text-mist" href={tmdbUrl}>
                Watch links, rent and buy on TMDB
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
              placeholder="Find a country"
              aria-label="Find a country"
              class="mb-8 h-11 w-full max-w-xs rounded-sm bg-slate px-3.5 placeholder:text-haze"
            />
          )}
          {shownRegions.length === 0 && (
            <p class="text-haze">
              {service
                ? `${service.name} doesn't have it`
                : "It isn't streaming"}{" "}
              in any country matching "{filter.trim()}".
            </p>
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
                      {name}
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
