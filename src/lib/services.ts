/**
 * TMDB gives the same service different provider IDs depending on country and
 * plan. Prime Video, for example, is 9 in a handful of countries and 119 in
 * well over 100. Everything that filters by service must use the whole list.
 *
 * Add-on channels ("HBO Max Amazon Channel") are deliberately left out: they
 * need a different subscription, so they show up as services of their own.
 */
export interface Service {
  key: string
  name: string
  ids: readonly number[]
  /** Fill for the answer band, with a text colour that is readable on it. */
  color: string
  ink: string
}

const LIGHT = "#ffffff"
const DARK = "#0b222a"

export const SERVICES: readonly Service[] = [
  {
    key: "netflix",
    name: "Netflix",
    ids: [8, 1796, 175],
    color: "#c11119",
    ink: LIGHT,
  },
  {
    key: "prime",
    name: "Prime Video",
    ids: [9, 119, 2100],
    color: "#1460b8",
    ink: LIGHT,
  },
  {
    key: "disney",
    name: "Disney+",
    ids: [337],
    color: "#1238b4",
    ink: LIGHT,
  },
  {
    key: "hbomax",
    name: "HBO Max",
    ids: [1899],
    color: "#d5d8e2",
    ink: DARK,
  },
  {
    key: "appletv",
    name: "Apple TV",
    ids: [350],
    color: "#f4f4f2",
    ink: DARK,
  },
  {
    key: "paramount",
    name: "Paramount+",
    ids: [531, 2303, 2304, 2616],
    color: "#0058e0",
    ink: LIGHT,
  },
  { key: "hulu", name: "Hulu", ids: [15], color: "#1ce783", ink: DARK },
  {
    key: "peacock",
    name: "Peacock",
    ids: [386, 387],
    color: "#f7c600",
    ink: DARK,
  },
]

/** Band colours when no single known service is selected. */
export const DEFAULT_COLORS = { color: "#ffe9a8", ink: DARK }

const byId = new Map(SERVICES.flatMap((s) => s.ids.map((id) => [id, s])))
const byKey = new Map(SERVICES.map((s) => [s.key, s]))

export const serviceById = (id: number) => byId.get(id)
export const serviceByKey = (key: string | null | undefined) =>
  key ? byKey.get(key) : undefined
