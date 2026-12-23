import { describe, expect, it } from "vitest"
import {
  buildAvailability,
  pickService,
  type RawProviders,
} from "@/lib/availability"
import inceptionJson from "../fixtures/inception.json"
import theBoysJson from "../fixtures/the-boys.json"

const inception = inceptionJson.results as RawProviders
const theBoys = theBoysJson.results as RawProviders

const countriesWith = (raw: RawProviders, ids: number[]) =>
  Object.keys(raw)
    .filter((code) =>
      [raw[code].flatrate, raw[code].free, raw[code].ads].some((offers) =>
        offers?.some((p) => ids.includes(p.provider_id))
      )
    )
    .sort()

describe("buildAvailability", () => {
  it("finds every Netflix country for Inception, with Netflix first", () => {
    const { services } = buildAvailability(inception, "en")
    expect(services[0].key).toBe("netflix")
    expect(services[0].countries).toEqual(countriesWith(inception, [8]))
    expect(services[0].countries).toHaveLength(29)
  })

  it("merges the different Prime Video IDs into one service", () => {
    const { services } = buildAvailability(theBoys, "en")
    const prime = services.filter((s) => s.name.includes("Prime Video"))
    // 613 is the free tier. It needs no membership, so it stays separate.
    expect(prime.map((s) => s.key)).toEqual(["prime", "613"])
    expect(prime[0].countries).toEqual(countriesWith(theBoys, [9, 119, 2100]))
    expect(prime[0].countries.length).toBeGreaterThan(120)
  })

  it("puts major services ahead of add-on channels", () => {
    const names = buildAvailability(inception, "en").services.map((s) => s.name)
    expect(names.indexOf("Apple TV")).toBeLessThan(
      names.indexOf("HBO Max Amazon Channel")
    )
  })

  it("lists each streaming country once, under a region", () => {
    const { services, regions } = buildAvailability(inception, "en")
    const listed = regions.flatMap((r) => r.countries.map(([code]) => code))
    expect(new Set(listed).size).toBe(listed.length)
    expect(new Set(listed)).toEqual(
      new Set(services.flatMap((s) => s.countries))
    )
  })

  it("translates regions and countries, and changes nothing else", () => {
    const en = buildAvailability(inception, "en")
    const ja = buildAvailability(inception, "ja")
    expect(ja.services).toEqual(en.services)
    expect(ja.regions.map((r) => r.countries.length)).toEqual(
      en.regions.map((r) => r.countries.length)
    )
    expect(ja.regions[0].name).toBe("北アメリカ")
    expect(ja.regions[0].countries).toContainEqual(["CA", "カナダ"])
  })

  it("ignores countries where it can only be rented or bought", () => {
    const provider = { provider_id: 2, provider_name: "Store", logo_path: null }
    const raw = { CA: { rent: [provider], buy: [provider] } } as RawProviders
    expect(buildAvailability(raw, "en")).toEqual({ services: [], regions: [] })
  })

  it("marks a service as free only where no subscription is involved", () => {
    const tubi = { provider_id: 73, provider_name: "Tubi", logo_path: null }
    const netflix = { provider_id: 8, provider_name: "N", logo_path: null }
    const { services } = buildAvailability(
      {
        US: { flatrate: [netflix], ads: [tubi, netflix] },
        CA: { free: [tubi] },
      },
      "en"
    )
    expect(services.find((s) => s.key === "73")?.free).toEqual(["CA", "US"])
    expect(services.find((s) => s.key === "netflix")?.free).toEqual([])
  })

  it("is far smaller than what TMDB sends", () => {
    const compact = JSON.stringify(buildAvailability(inception, "en")).length
    expect(compact).toBeLessThan(JSON.stringify(inception).length / 4)
  })
})

describe("pickService", () => {
  const onNetflix = buildAvailability(inception, "en")
  const notOnNetflix = buildAvailability(theBoys, "en")

  it("defaults to Netflix when the title is on it", () => {
    expect(pickService(onNetflix, null)).toBe("netflix")
  })
  it("falls back to any service when it isn't", () => {
    expect(pickService(notOnNetflix, null)).toBe("any")
    expect(pickService(notOnNetflix, "netflix")).toBe("any")
  })
  it("respects the URL", () => {
    expect(pickService(onNetflix, "any")).toBe("any")
    expect(pickService(notOnNetflix, "prime")).toBe("prime")
  })
})
