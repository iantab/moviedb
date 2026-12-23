import type { Locale, Messages } from "./i18n"

export type RegionKey = keyof Messages["regions"]

/** Regions in display order. Countries not listed fall under "elsewhere". */
export const REGIONS = {
  northAmerica: "CA MX US",
  europe:
    "AD AL AT AX BA BE BG BY CH CZ DE DK EE ES FI FO FR GB GG GI GL GR HR HU IE IM IS IT JE LI LT LU LV MC MD ME MK MT NL NO PL PT RO RS RU SE SI SJ SK SM UA VA XI XK",
  asia: "AE AF AM AZ BD BH BN BT CN CY GE HK ID IL IN IQ IR JO JP KG KH KP KR KW KZ LA LB LK MM MN MO MV MY NP OM PH PK PS QA SA SG SY TH TJ TL TM TR TW UZ VN YE",
  southAmerica: "AR BO BR CL CO EC FK GF GY PE PY SR UY VE",
  centralAmerica:
    "AG AI AW BB BL BM BQ BS BZ CR CU CW DM DO GD GP GT HN HT JM KN KY LC MF MQ MS NI PA PM PR SV SX TC TT VC VG VI",
  africa:
    "AO BF BI BJ BW CD CF CG CI CM CV DJ DZ EG EH ER ET GA GH GM GN GQ GW KE KM LR LS LY MA MG ML MR MU MW MZ NA NE NG RE RW SC SD SL SN SO SS ST SZ TD TG TN TZ UG YT ZA ZM ZW",
  oceania:
    "AS AU CK FJ FM GU KI MH MP NC NF NR NU NZ PF PG PW SB TK TO TV VU WF WS",
} as const satisfies Partial<Record<RegionKey, string>>

const listedRegions = Object.keys(REGIONS) as (keyof typeof REGIONS)[]

const regionOf = new Map<string, RegionKey>(
  listedRegions.flatMap((region) =>
    REGIONS[region].split(" ").map((code) => [code, region] as const)
  )
)

export const regionFor = (code: string): RegionKey =>
  regionOf.get(code) ?? "elsewhere"

export const REGION_ORDER: RegionKey[] = [...listedRegions, "elsewhere"]

const displayNames = (locale: Locale) =>
  new Intl.DisplayNames([locale], { type: "region", style: "short" })

const names: Record<Locale, Intl.DisplayNames> = {
  en: displayNames("en"),
  ja: displayNames("ja"),
}

/**
 * The short style is right for "Hong Kong", but shortens these too far for a
 * list of full names, or picks the less common one.
 */
const OVERRIDES: Record<Locale, Record<string, string>> = {
  en: { US: "United States", GB: "United Kingdom" },
  ja: { GB: "イギリス" },
}

export function countryName(code: string, locale: Locale): string {
  try {
    return OVERRIDES[locale][code] ?? names[locale].of(code) ?? code
  } catch {
    return code
  }
}
