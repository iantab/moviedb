import { describe, expect, it } from "vitest"
import { flagEmoji, parseCountry, pickCountry } from "@/lib/country"
import { countryName, REGIONS, regionFor } from "@/lib/regions"
import { serviceById, SERVICES } from "@/lib/services"

describe("pickCountry", () => {
  it("takes the first usable value", () => {
    expect(pickCountry("jp", "CA", "US")).toBe("JP")
    expect(pickCountry(null, "CA", "US")).toBe("CA")
    expect(pickCountry("<script>", undefined, "GB")).toBe("GB")
  })
  it("ignores Cloudflare's unknown and Tor codes", () => {
    expect(parseCountry("XX")).toBeUndefined()
    expect(parseCountry("T1")).toBeUndefined()
    expect(pickCountry("XX", "T1")).toBe("US")
  })
})

describe("flagEmoji", () => {
  it("turns a country code into its flag", () => {
    expect(flagEmoji("CA")).toBe("🇨🇦")
    expect(flagEmoji("JP")).toBe("🇯🇵")
    expect(flagEmoji("GB")).toBe("🇬🇧")
    expect(flagEmoji("XK")).toBe("🇽🇰")
    expect(flagEmoji("ca")).toBe("🇨🇦")
  })
  it("is empty for Northern Ireland, which has no emoji", () => {
    expect(flagEmoji("XI")).toBe("")
  })
  it("is empty for anything that isn't a country code", () => {
    for (const code of ["", "C", "CAN", "C1", "12", "C-", "カナ", "🇨🇦", "XX"])
      expect(flagEmoji(code), code).toBe("")
  })
})

describe("regions", () => {
  it("puts every country in exactly one region", () => {
    const codes = Object.values(REGIONS).flatMap((list) => list.split(" "))
    expect(new Set(codes).size).toBe(codes.length)
  })
  it("names countries, and never throws on odd codes", () => {
    expect(countryName("CA", "en")).toBe("Canada")
    expect(countryName("US", "en")).toBe("United States")
    expect(countryName("GB", "en")).toBe("United Kingdom")
    expect(countryName("1", "en")).toBe("1")
    expect(regionFor("ZZ")).toBe("elsewhere")
  })
  it("names them in Japanese", () => {
    expect(countryName("CA", "ja")).toBe("カナダ")
    expect(countryName("US", "ja")).toBe("アメリカ")
    expect(countryName("GB", "ja")).toBe("イギリス")
  })
})

describe("services", () => {
  it("never assigns one provider ID to two services", () => {
    const ids = SERVICES.flatMap((s) => s.ids)
    expect(new Set(ids).size).toBe(ids.length)
    expect(serviceById(119)?.key).toBe("prime")
  })
})
