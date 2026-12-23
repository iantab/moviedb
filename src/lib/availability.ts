import { type Locale, messages } from "./i18n"
import { countryName, REGION_ORDER, regionFor, type RegionKey } from "./regions"
import { DEFAULT_COLORS, serviceById, serviceByKey } from "./services"

/** The parts of TMDB's watch/providers response we read. */
export interface RawProvider {
  provider_id: number
  provider_name: string
  logo_path: string | null
}
export interface RawCountry {
  flatrate?: RawProvider[]
  free?: RawProvider[]
  ads?: RawProvider[]
}
export type RawProviders = Record<string, RawCountry>

/** One service that streams the title, and everywhere it does so. */
export interface TitleService {
  key: string
  name: string
  logo: string | null
  color: string
  ink: string
  countries: string[]
  /** Countries where it's free to watch rather than part of a subscription. */
  free: string[]
}

export interface Region {
  name: string
  /** [code, name] pairs, sorted by name. */
  countries: [string, string][]
}

export interface Availability {
  /**
   * Netflix first when it has the title, then the other major services, then
   * everything else (mostly add-on channels). Most countries first in each.
   */
  services: TitleService[]
  /** Every country where the title streams on anything. */
  regions: Region[]
}

const rank = ({ key }: TitleService) =>
  key === "netflix" ? 0 : serviceByKey(key) ? 1 : 2

/**
 * Turns TMDB's country -> offers -> providers tree, which repeats every
 * provider's name and logo for each country, into a service -> countries list
 * around a tenth of the size. Rent and buy offers are ignored.
 */
export function buildAvailability(
  raw: RawProviders,
  locale: Locale
): Availability {
  const services = new Map<string, TitleService>()
  const codes = Object.keys(raw).sort()
  const streaming = new Set<string>()

  for (const code of codes) {
    for (const kind of ["flatrate", "free", "ads"] as const) {
      for (const provider of raw[code][kind] ?? []) {
        const known = serviceById(provider.provider_id)
        const key = known?.key ?? String(provider.provider_id)
        let service = services.get(key)
        if (!service) {
          service = {
            key,
            name: known?.name ?? provider.provider_name.trim(),
            logo: provider.logo_path,
            color: known?.color ?? DEFAULT_COLORS.color,
            ink: known?.ink ?? DEFAULT_COLORS.ink,
            countries: [],
            free: [],
          }
          services.set(key, service)
        }
        streaming.add(code)
        if (!service.countries.includes(code)) {
          service.countries.push(code)
          if (kind !== "flatrate") service.free.push(code)
        }
      }
    }
  }

  const byRegion = new Map<RegionKey, [string, string][]>()
  for (const code of streaming) {
    const region = regionFor(code)
    if (!byRegion.has(region)) byRegion.set(region, [])
    byRegion.get(region)!.push([code, countryName(code, locale)])
  }

  return {
    services: [...services.values()].sort(
      (a, b) =>
        rank(a) - rank(b) ||
        b.countries.length - a.countries.length ||
        a.name.localeCompare(b.name)
    ),
    regions: REGION_ORDER.flatMap((region) => {
      const countries = byRegion.get(region)
      if (!countries) return []
      return {
        name: messages[locale].regions[region],
        countries: countries.sort((a, b) => a[1].localeCompare(b[1], locale)),
      }
    }),
  }
}

export const ANY_SERVICE = "any"

/**
 * Which service to show first: the one in the URL if the title is on it,
 * otherwise Netflix if the title is on Netflix, otherwise all of them.
 */
export function pickService(
  { services }: Availability,
  requested: string | null | undefined
): string {
  if (requested === ANY_SERVICE) return ANY_SERVICE
  if (services.some((s) => s.key === requested)) return requested!
  return services.some((s) => s.key === "netflix") ? "netflix" : ANY_SERVICE
}
