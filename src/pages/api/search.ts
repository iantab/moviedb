import type { APIRoute } from "astro"
import { isSearchable } from "@/lib/text"
import { searchTitles } from "@/lib/tmdb"

/** Suggestions for the search box. */
export const GET: APIRoute = async ({ locals, url }) => {
  const query = url.searchParams.get("q")?.trim().slice(0, 100) ?? ""
  if (!isSearchable(query)) return Response.json([])

  try {
    const { cards } = await searchTitles(query, locals.locale)
    return Response.json(cards.slice(0, 7), {
      headers: { "Cache-Control": "public, max-age=300" },
    })
  } catch (error) {
    console.error(error)
    return Response.json({ error: "Search is unavailable" }, { status: 502 })
  }
}
