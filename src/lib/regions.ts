/** Regions in display order. Countries not listed fall under "Elsewhere". */
export const REGIONS = {
  "North America": "CA MX US",
  Europe:
    "AD AL AT AX BA BE BG BY CH CZ DE DK EE ES FI FO FR GB GG GI GL GR HR HU IE IM IS IT JE LI LT LU LV MC MD ME MK MT NL NO PL PT RO RS RU SE SI SJ SK SM UA VA XI XK",
  "Asia and the Middle East":
    "AE AF AM AZ BD BH BN BT CN CY GE HK ID IL IN IQ IR JO JP KG KH KP KR KW KZ LA LB LK MM MN MO MV MY NP OM PH PK PS QA SA SG SY TH TJ TL TM TR TW UZ VN YE",
  "South America": "AR BO BR CL CO EC FK GF GY PE PY SR UY VE",
  "Central America and the Caribbean":
    "AG AI AW BB BL BM BQ BS BZ CR CU CW DM DO GD GP GT HN HT JM KN KY LC MF MQ MS NI PA PM PR SV SX TC TT VC VG VI",
  Africa:
    "AO BF BI BJ BW CD CF CG CI CM CV DJ DZ EG EH ER ET GA GH GM GN GQ GW KE KM LR LS LY MA MG ML MR MU MW MZ NA NE NG RE RW SC SD SL SN SO SS ST SZ TD TG TN TZ UG YT ZA ZM ZW",
  Oceania:
    "AS AU CK FJ FM GU KI MH MP NC NF NR NU NZ PF PG PW SB TK TO TV VU WF WS",
} as const

const regionOf = new Map<string, string>(
  Object.entries(REGIONS).flatMap(([region, codes]) =>
    codes.split(" ").map((code) => [code, region] as const)
  )
)

export const regionFor = (code: string) => regionOf.get(code) ?? "Elsewhere"

export const REGION_ORDER = [...Object.keys(REGIONS), "Elsewhere"]

const names = new Intl.DisplayNames(["en"], { type: "region", style: "short" })

/**
 * "US" and "UK" are how the short style names those two, which reads oddly in
 * a list of full country names.
 */
const OVERRIDES: Record<string, string> = {
  US: "United States",
  GB: "United Kingdom",
}

export function countryName(code: string): string {
  if (OVERRIDES[code]) return OVERRIDES[code]
  try {
    return names.of(code) ?? code
  } catch {
    return code
  }
}
