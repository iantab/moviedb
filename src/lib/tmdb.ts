import { env } from "cloudflare:workers"
import { buildAvailability, type RawProviders } from "./availability"
import type { Card, MediaType } from "./cards"
import { DEFAULT_LOCALE, type Locale, TMDB_LANGUAGE } from "./i18n"
import type { Service } from "./services"

const BASE_URL = "https://api.themoviedb.org/3"
const MINUTE = 60
const HOUR = 60 * MINUTE

export class TmdbError extends Error {
  constructor(
    readonly status: number,
    path: string
  ) {
    super(`TMDB responded ${status} for ${path}`)
  }
}

async function tmdb<T>(
  path: string,
  params: Record<string, string>,
  ttl: number,
  locale: Locale
): Promise<T> {
  const url = new URL(BASE_URL + path)
  url.search = new URLSearchParams({
    language: TMDB_LANGUAGE[locale],
    ...params,
  }).toString()

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${env.TMDB_API_KEY}`,
      Accept: "application/json",
    },
    signal: AbortSignal.timeout(8000),
    cf: {
      cacheEverything: true,
      cacheTtlByStatus: { "200-299": ttl, "404": MINUTE, "500-599": 0 },
    },
  })
  if (!response.ok) throw new TmdbError(response.status, path)
  return response.json<T>()
}

interface RawTitle {
  id: number
  media_type?: string
  title?: string
  name?: string
  release_date?: string
  first_air_date?: string
  poster_path?: string | null
}

interface RawPage {
  results: RawTitle[]
  page: number
  total_pages: number
}

const toCard = (raw: RawTitle, type: MediaType): Card => ({
  type,
  id: raw.id,
  title: raw.title ?? raw.name ?? "Untitled",
  year: (raw.release_date ?? raw.first_air_date ?? "").slice(0, 4),
  poster: raw.poster_path ?? null,
})

/** Movies and TV shows together, in TMDB's relevance order. */
export async function searchTitles(query: string, locale: Locale, page = 1) {
  const data = await tmdb<RawPage>(
    "/search/multi",
    { query, page: String(page), include_adult: "false" },
    10 * MINUTE,
    locale
  )
  const cards = data.results.flatMap((raw) =>
    raw.media_type === "movie" || raw.media_type === "tv"
      ? [toCard(raw, raw.media_type)]
      : []
  )
  return { cards, hasMore: data.page < data.total_pages }
}

export async function topTitles(
  type: MediaType,
  service: Service,
  country: string,
  locale: Locale
): Promise<Card[]> {
  const data = await tmdb<RawPage>(
    `/discover/${type}`,
    {
      watch_region: country,
      with_watch_providers: service.ids.join("|"),
      with_watch_monetization_types: "flatrate|free|ads",
      sort_by: "popularity.desc",
      include_adult: "false",
    },
    HOUR,
    locale
  )
  return data.results.map((raw) => toCard(raw, type))
}

/** Country codes TMDB has streaming data for. */
export async function streamingCountries(): Promise<string[]> {
  const data = await tmdb<{ results: { iso_3166_1: string }[] }>(
    "/watch/providers/regions",
    {},
    24 * HOUR,
    DEFAULT_LOCALE
  )
  return data.results.map((region) => region.iso_3166_1)
}

interface RawDetails extends RawTitle {
  overview?: string
  backdrop_path?: string | null
  runtime?: number | null
  number_of_seasons?: number
  genres?: { name: string }[]
  "watch/providers"?: { results: RawProviders }
  recommendations?: RawPage
}

/** Just enough for a poster card. Far smaller than the full details below. */
export const getCard = async (type: MediaType, id: string, locale: Locale) =>
  toCard(await tmdb<RawTitle>(`/${type}/${id}`, {}, HOUR, locale), type)

const fetchDetails = (type: MediaType, id: string, locale: Locale) =>
  tmdb<RawDetails>(
    `/${type}/${id}`,
    { append_to_response: "watch/providers,recommendations" },
    HOUR,
    locale
  )

export async function getTitle(type: MediaType, id: string, locale: Locale) {
  const raw = await fetchDetails(type, id, locale)

  // Many titles have no translated description. English beats a blank space.
  let overview = { text: raw.overview ?? "", locale }
  if (!overview.text && locale !== DEFAULT_LOCALE) {
    const text = await fetchDetails(type, id, DEFAULT_LOCALE).then(
      (english) => english.overview ?? "",
      () => ""
    )
    overview = { text, locale: DEFAULT_LOCALE }
  }

  return {
    card: toCard(raw, type),
    overview,
    backdrop: raw.backdrop_path ?? null,
    runtime: raw.runtime || null,
    seasons: raw.number_of_seasons ?? null,
    genres: (raw.genres ?? []).map((genre) => genre.name),
    availability: buildAvailability(
      raw["watch/providers"]?.results ?? {},
      locale
    ),
    recommendations: (raw.recommendations?.results ?? [])
      .slice(0, 12)
      .map((rec) => toCard(rec, rec.media_type === "tv" ? "tv" : type)),
  }
}
