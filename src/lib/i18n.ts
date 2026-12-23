/**
 * Every piece of text on the site, in every language, plus the few helpers
 * that decide which language a page is in.
 *
 * To add a language: add its code to LOCALES and TMDB_LANGUAGE, copy `en`, and
 * translate it. The type check fails until nothing is missing.
 */
export const LOCALES = ["en", "ja"] as const
export type Locale = (typeof LOCALES)[number]

export const DEFAULT_LOCALE: Locale = "en"
export const LANGUAGE_COOKIE = "lang"

/** What each language calls itself, for the switch in the header. */
export const LANGUAGE_NAMES: Record<Locale, string> = {
  en: "English",
  ja: "日本語",
}

export const TMDB_LANGUAGE: Record<Locale, string> = {
  en: "en-US",
  ja: "ja-JP",
}

export const isLocale = (value: unknown): value is Locale =>
  LOCALES.includes(value as Locale)

/** English lives at the root and other languages under a prefix: /ja/search */
export function localePath(locale: Locale, path: string) {
  if (locale === DEFAULT_LOCALE) return path
  const isRoot = /^\/(?=$|[?#])/.test(path)
  return `/${locale}${isRoot ? path.slice(1) : path}`
}

/** The reverse of localePath: "/ja/search" is Japanese, at "/search". */
export function splitLocale(pathname: string): {
  locale: Locale
  path: string
} {
  const [, first] = pathname.split("/")
  const prefixed = isLocale(first) && first !== DEFAULT_LOCALE
  const path = prefixed ? pathname.slice(first.length + 1) : pathname
  return {
    locale: prefixed ? first : DEFAULT_LOCALE,
    // A path starting with "//" would send redirects to another website.
    path: `/${path.replace(/^\/+/, "")}`,
  }
}

/** The first language in an Accept-Language header that the site has. */
export function preferredLocale(header: string | null): Locale {
  const wanted = (header ?? "")
    .split(",")
    .map((entry) => {
      const [tag, ...params] = entry.trim().split(";")
      const q = params.find((p) => p.trim().startsWith("q="))
      return {
        language: tag.toLowerCase().split("-")[0],
        weight: q ? Number(q.trim().slice(2)) || 0 : 1,
      }
    })
    .filter(({ weight }) => weight > 0)
    .sort((a, b) => b.weight - a.weight)
  return wanted.map((w) => w.language).find(isLocale) ?? DEFAULT_LOCALE
}

interface Place {
  code: string
  name: string
}

interface Answer {
  place: Place
  /** Does the chosen service (or any service) have it there? */
  available: boolean
  /** The chosen service, or undefined for "any service". */
  service?: string
  /** Every service that has it there. */
  services: string[]
}

const TAKES_THE =
  "AE BS CD CF CZ DO GB GM KM KY MH MV NL PH TC US VA VG VI".split(" ")

/** "in the United States", but "in Canada". */
const the = ({ code, name }: Place) =>
  TAKES_THE.includes(code) ? `the ${name}` : name

const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`

function listEnglish(names: string[]) {
  const shown = names.slice(0, 3)
  if (names.length > 3) shown.push(`${names.length - 3} more`)
  return shown.length < 2
    ? shown.join("")
    : `${shown.slice(0, -1).join(", ")} and ${shown.at(-1)}`
}

const listJapanese = (names: string[]) =>
  names.length > 3
    ? `${names.slice(0, 3).join("、")}など${names.length}サービス`
    : names.join("、")

const en = {
  site: {
    description:
      "Search any movie or TV show and see which countries stream it, on Netflix and everywhere else.",
    home: "StreamScout home",
    skip: "Skip to content",
    // Trusted HTML: the links sit in different places in each language.
    sources:
      'Streaming availability comes from <a href="https://www.justwatch.com">JustWatch</a>, and titles and images from <a href="https://www.themoviedb.org">TMDB</a>.',
    disclaimer:
      "This product uses the TMDB API but is not endorsed or certified by TMDB.",
  },
  type: { movie: "Movie", tv: "TV show" },
  home: {
    heading: "Which countries have it streaming?",
    intro:
      "Look up a movie or show to see everywhere it's on Netflix, or any other service.",
  },
  search: {
    placeholder: "Movie or show",
    label: "Search for a movie or show",
    submit: "Search",
    suggestions: "Suggestions",
    count: (n: number) => plural(n, "suggestion", "suggestions"),
    pageTitle: (query: string) => `Search: ${query}`,
    results: (query: string) => `Results for "${query}"`,
    pages: "Result pages",
    previous: "Previous results",
    next: "More results",
    none: (query: string) => `No titles match "${query}"`,
    noneHelp:
      "Check the spelling, or try fewer words. The original-language title works too.",
    down: "Search isn't responding",
  },
  recent: { heading: "Recently viewed", clear: "Clear" },
  top: {
    /** The three names in braces become dropdowns, in this order. */
    heading: "Top {type} on {service} in {country}",
    types: { movie: "movies", tv: "shows" },
    typeLabel: "Movies or shows",
    serviceLabel: "Streaming service",
    countryLabel: "Country",
    submit: "Show titles",
    down: "The list didn't load because TMDB isn't responding. Reload the page to try again.",
    none: (type: "movie" | "tv", service: string, place: Place) =>
      `No ${type === "movie" ? "movies" : "shows"} listed for ${service} in ${the(place)}. The service may not be available there.`,
  },
  title: {
    withYear: (title: string, year: string) => `${title} (${year})`,
    description: (title: string) =>
      `See which countries stream ${title}, on Netflix and every other service.`,
    runtime(minutes: number) {
      const hours = Math.floor(minutes / 60)
      const rest = minutes % 60
      return [hours && `${hours} h`, rest && `${rest} min`]
        .filter(Boolean)
        .join(" ")
    },
    seasons: (n: number) => plural(n, "season", "seasons"),
    genres: (names: string[]) => names.join(", "),
    similar: (title: string) => `If you like ${title}`,
  },
  availability: {
    section: "Where it's streaming",
    services: "Streaming service",
    any: "Any service",
    showMore: (n: number) => `Show ${n} more`,
    heading: (service: string | undefined, n: number) =>
      `${service ? `On ${service}` : "Streaming"} in ${plural(n, "country", "countries")}`,
    answer({ place, available, service, services }: Answer) {
      const name = the(place)
      if (available)
        return service
          ? `${name[0].toUpperCase()}${name.slice(1)} is one of them.`
          : `In ${name}, it's on ${listEnglish(services)}.`
      return services.length > 0
        ? `Not in ${name}, but it's on ${listEnglish(services)} there.`
        : `Not in ${name}, on this or any other service.`
    },
    availableIn: "What's available in",
    noneHere: "No service streams it here.",
    subscription: "With a subscription",
    free: "Free to watch",
    links: "Watch links, rent and buy on TMDB",
    findCountry: "Find a country",
    noMatch: (service: string | undefined, query: string) =>
      `${service ? `${service} doesn't have it` : "It isn't streaming"} in any country matching "${query}".`,
    nowhere: "Not streaming anywhere right now",
    nowhereHelp:
      "No streaming service in any country lists it. It may still be in cinemas, or available to rent or buy.",
    nowhereLink: "Check rent and buy options on TMDB",
  },
  regions: {
    northAmerica: "North America",
    europe: "Europe",
    asia: "Asia and the Middle East",
    southAmerica: "South America",
    centralAmerica: "Central America and the Caribbean",
    africa: "Africa",
    oceania: "Oceania",
    elsewhere: "Elsewhere",
  },
  errors: {
    retry: "Try again",
    searchTitles: "Search titles",
    tmdbDown:
      "TMDB, where the title data comes from, didn't answer. It usually recovers within a minute.",
    titlePage: "Not loading",
    title: "This title isn't loading",
    notFoundPage: "Page not found",
    notFound: "There's nothing at this address",
    notFoundHelp:
      "The link may be mistyped, or TMDB may have removed the title.",
  },
}

export type Messages = typeof en

const ja: Messages = {
  site: {
    description:
      "映画や番組を検索して、Netflixなどの配信サービスで見られる国を調べられます。",
    home: "StreamScout ホーム",
    skip: "本文へ移動",
    sources:
      '配信情報は<a href="https://www.justwatch.com">JustWatch</a>、作品情報と画像は<a href="https://www.themoviedb.org">TMDB</a>の提供です。',
    disclaimer:
      "本サービスはTMDB APIを使用していますが、TMDBによる推奨や認定を受けたものではありません。",
  },
  type: { movie: "映画", tv: "TV番組" },
  home: {
    heading: "どの国で配信されてる？",
    intro:
      "映画や番組を検索すると、Netflixなどの配信サービスで見られる国がわかります。",
  },
  search: {
    placeholder: "映画・番組名",
    label: "映画や番組を検索",
    submit: "検索",
    suggestions: "候補",
    count: (n) => `候補${n}件`,
    pageTitle: (query) => `「${query}」の検索`,
    results: (query) => `「${query}」の検索結果`,
    pages: "検索結果のページ",
    previous: "前の検索結果",
    next: "次の検索結果",
    none: (query) => `「${query}」に一致する作品はありません`,
    noneHelp:
      "表記を確認するか、短い言葉で試してください。原題でも検索できます。",
    down: "検索できませんでした",
  },
  recent: { heading: "最近見た作品", clear: "履歴を消去" },
  top: {
    heading: "{country}の{service}で人気の{type}",
    types: { movie: "映画", tv: "番組" },
    typeLabel: "映画または番組",
    serviceLabel: "配信サービス",
    countryLabel: "国",
    submit: "作品を表示",
    down: "TMDBから応答がないため、一覧を読み込めませんでした。ページを再読み込みしてください。",
    none: (type, service, { name }) =>
      `${name}の${service}で配信中の${type === "movie" ? "映画" : "番組"}は見つかりませんでした。この国ではサービスが提供されていない可能性があります。`,
  },
  title: {
    withYear: (title, year) => `${title}（${year}）`,
    description: (title) =>
      `「${title}」をNetflixなどの配信サービスで見られる国を調べられます。`,
    runtime(minutes) {
      const hours = Math.floor(minutes / 60)
      const rest = minutes % 60
      return `${hours ? `${hours}時間` : ""}${rest ? `${rest}分` : ""}`
    },
    seasons: (n) => `${n}シーズン`,
    genres: (names) => names.join("、"),
    similar: (title) => `「${title}」が好きな人に`,
  },
  availability: {
    section: "配信状況",
    services: "配信サービス",
    any: "すべてのサービス",
    showMore: (n) => `ほか${n}件を表示`,
    heading: (service, n) =>
      `${service ? `${service}では` : ""}${n}か国で配信中`,
    answer({ place: { name }, available, service, services }) {
      if (available)
        return service
          ? `${name}でも見られます。`
          : `${name}では${listJapanese(services)}で見られます。`
      return services.length > 0
        ? `${name}では未配信ですが、${listJapanese(services)}で見られます。`
        : `${name}では、どのサービスでも配信されていません。`
    },
    availableIn: "この国で見られるサービス",
    noneHere: "この国で配信しているサービスはありません。",
    subscription: "定額見放題",
    free: "無料",
    links: "視聴・購入リンク（TMDB）",
    findCountry: "国を検索",
    noMatch: (service, query) =>
      `「${query}」に一致する国では${service ? `${service}で` : ""}配信されていません。`,
    nowhere: "現在、配信している国はありません",
    nowhereHelp:
      "どの国の配信サービスにも見つかりませんでした。劇場で公開中か、レンタルや購入で見られる可能性があります。",
    nowhereLink: "レンタル・購入をTMDBで確認",
  },
  regions: {
    northAmerica: "北アメリカ",
    europe: "ヨーロッパ",
    asia: "アジア・中東",
    southAmerica: "南アメリカ",
    centralAmerica: "中央アメリカ・カリブ海",
    africa: "アフリカ",
    oceania: "オセアニア",
    elsewhere: "その他",
  },
  errors: {
    retry: "もう一度試す",
    searchTitles: "作品を検索",
    tmdbDown:
      "作品データの提供元であるTMDBから応答がありません。通常は1分ほどで復旧します。",
    titlePage: "読み込みエラー",
    title: "作品を読み込めませんでした",
    notFoundPage: "ページが見つかりません",
    notFound: "このページは見つかりません",
    notFoundHelp:
      "リンクが間違っているか、作品がTMDBから削除された可能性があります。",
  },
}

export const messages: Record<Locale, Messages> = { en, ja }
