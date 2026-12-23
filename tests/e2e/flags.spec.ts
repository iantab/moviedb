import { expect, test } from "@playwright/test"

const FILTERS = "?service=any&country=CA"
const CANADA = "🇨🇦"

for (const { path, name } of [
  { path: "/movie/27205", name: "Canada" },
  { path: "/ja/movie/27205", name: "カナダ" },
]) {
  test(`${name} has a flag, which isn't part of the link's name`, async ({
    page,
  }) => {
    await page.goto(path + FILTERS)
    const link = page.getByRole("link", { name, exact: true })
    await expect(link).toContainText(CANADA)
    await expect(link).toHaveAccessibleName(name)

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth
    )
    expect(overflow).toBeLessThanOrEqual(0)
  })
}

test("flags are drawn on devices without their own", async ({
  page,
}, testInfo) => {
  await page.goto(`/movie/27205${FILTERS}`)
  // The machine running this may have flags, so leave only our font, as on
  // Windows.
  await page.addStyleTag({
    content: `[data-flag] { font-family: "Twemoji Country Flags" !important }`,
  })
  const font = await page.evaluate(async (flag) => {
    const name = '16px "Twemoji Country Flags"'
    // If this fails, the status below says so.
    await document.fonts.load(name, flag).catch(() => {})
    return {
      statuses: [...document.fonts]
        .filter((face) => face.family.includes("Twemoji Country Flags"))
        .map((face) => face.status),
      usable: document.fonts.check(name, flag),
    }
  }, CANADA)

  // Saved before checking anything, so a failure leaves a picture too.
  await page
    .locator("aside + div", { has: page.locator("[data-flag]") })
    .screenshot({ path: `test-results/flags/${testInfo.project.name}.png` })

  // No statuses would mean the page has no such font, which check() allows.
  expect(font).toEqual({ statuses: ["loaded"], usable: true })

  // Chrome quietly falls back to another font, so ask which one it drew with.
  // One glyph is a flag. Two would be letters.
  const devtools = await page.context().newCDPSession(page)
  await devtools.send("DOM.enable")
  await devtools.send("CSS.enable")
  await expect
    .poll(async () => {
      const { root } = await devtools.send("DOM.getDocument")
      const { nodeId } = await devtools.send("DOM.querySelector", {
        nodeId: root.nodeId,
        selector: 'a[href$="country=CA"] [data-flag]',
      })
      const { fonts } = await devtools.send("CSS.getPlatformFontsForNode", {
        nodeId,
      })
      return fonts.map(({ isCustomFont, glyphCount }) => ({
        isCustomFont,
        glyphCount,
      }))
    })
    .toEqual([{ isCustomFont: true, glyphCount: 1 }])
})
