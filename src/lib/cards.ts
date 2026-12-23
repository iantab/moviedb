import { type Locale, localePath } from "./i18n"

export type MediaType = "movie" | "tv"

export const isMediaType = (value: unknown): value is MediaType =>
  value === "movie" || value === "tv"

/** Everything a poster card needs. Also what "recently viewed" stores. */
export interface Card {
  type: MediaType
  id: number
  title: string
  year: string
  poster: string | null
}

/** Movie and show IDs overlap, so an ID alone doesn't identify a title. */
export const cardKey = ({ type, id }: Pick<Card, "type" | "id">) =>
  `${type}-${id}`

export const cardHref = (
  { type, id }: Pick<Card, "type" | "id">,
  locale: Locale
) => localePath(locale, `/${type}/${id}`)

const IMAGES = "https://image.tmdb.org/t/p"
export const imageUrl = (
  path: string,
  size: "w92" | "w185" | "w342" | "w500" | "w780"
) => `${IMAGES}/${size}${path}`
