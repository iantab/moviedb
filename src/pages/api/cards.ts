import type { APIRoute } from "astro"
import type { MediaType } from "@/lib/cards"
import { RECENT_LIMIT } from "@/lib/recent"
import { getCard } from "@/lib/tmdb"

/**
 * Titles and posters in the page's language, for the recently viewed row:
 * /ja/api/cards?ids=movie-27205,tv-1396
 */
export const GET: APIRoute = async ({ locals, url }) => {
  const ids = new Set(url.searchParams.get("ids")?.split(","))
  const wanted = [...ids]
    .flatMap((id) => {
      const match = /^(movie|tv)-(\d{1,9})$/.exec(id)
      return match ? [{ type: match[1] as MediaType, id: match[2] }] : []
    })
    .slice(0, RECENT_LIMIT)

  const results = await Promise.allSettled(
    wanted.map(({ type, id }) => getCard(type, id, locals.locale))
  )
  const cards = results.flatMap((result) =>
    result.status === "fulfilled" ? [result.value] : []
  )

  // Don't hold on to an incomplete answer, so the rest can be tried again.
  const complete = cards.length === wanted.length
  return Response.json(cards, {
    headers: {
      "Cache-Control": complete ? "public, max-age=3600" : "no-store",
    },
  })
}
