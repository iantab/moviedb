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

export const cardHref = ({ type, id }: Pick<Card, "type" | "id">) =>
  `/${type}/${id}`

export const typeLabel = (type: MediaType) =>
  type === "movie" ? "Movie" : "TV show"

const IMAGES = "https://image.tmdb.org/t/p"
export const imageUrl = (
  path: string,
  size: "w92" | "w185" | "w342" | "w500" | "w780"
) => `${IMAGES}/${size}${path}`
