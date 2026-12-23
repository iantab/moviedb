import { expect, type Page, test } from "@playwright/test"
import { messages } from "../../src/lib/i18n"

const { en, ja } = messages
const answer = (page: Page) => page.locator("[data-answer] h2")
const searchBox = (page: Page) =>
  page.getByRole("combobox", { name: ja.search.label })

test("switching language keeps the title, service and country", async ({
  page,
}) => {
  await page.goto("/movie/27205?country=JP")
  await page.getByRole("link", { name: /^Any service/ }).click()
  await page.getByRole("link", { name: "日本語" }).click()

  await expect(page).toHaveURL("/ja/movie/27205?service=any&country=JP")
  await expect(page.locator("html")).toHaveAttribute("lang", "ja")
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "インセプション"
  )
  await expect(answer(page)).toHaveText(/^\d+か国で配信中$/)

  await page.getByRole("link", { name: "English" }).click()
  await expect(page).toHaveURL("/movie/27205?service=any&country=JP")
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Inception")
})

test("the choice is remembered on the home page only", async ({ page }) => {
  await page.goto("/")
  await page.getByRole("link", { name: "日本語" }).click()
  await expect(page).toHaveURL("/ja")
  await page.goto("/")
  await expect(page).toHaveURL("/ja")

  // A link shared in English still opens in English.
  await page.goto("/movie/27205")
  await expect(page).toHaveURL("/movie/27205")
})

test("the service toggle and country filter work in Japanese", async ({
  page,
}) => {
  await page.goto("/ja/movie/27205?country=JP")
  await expect(answer(page)).toHaveText(/^Netflixでは\d+か国で配信中$/)
  await page.getByRole("link", { name: /^すべてのサービス/ }).click()
  await expect(page).toHaveURL(/^[^?]+\/ja\/movie\/27205\?service=any/)

  // Typed in hiragana, before converting to katakana.
  await page.getByLabel(ja.availability.findCountry).fill("かなだ")
  await page.getByRole("link", { name: "カナダ", exact: true }).click()
  await expect(page).toHaveURL("/ja/movie/27205?service=any&country=CA")
  await expect(page.locator("[data-answer] p")).toHaveText(
    /^カナダでは.+見られます。$/
  )
})

test("search in Japanese, without Enter interrupting typing", async ({
  page,
}) => {
  await page.goto("/ja")
  await searchBox(page).pressSequentially("君の名は", { delay: 30 })
  await expect(page.getByRole("option").first()).toContainText("君の名は")
  await searchBox(page).press("ArrowDown")

  // Enter while composing confirms the word being typed. It isn't a choice.
  await searchBox(page).dispatchEvent("keydown", {
    key: "Enter",
    isComposing: true,
  })
  await page.waitForTimeout(300)
  await expect(page).toHaveURL("/ja")

  await searchBox(page).press("Enter")
  await expect(page).toHaveURL(/\/ja\/(movie|tv)\/\d+$/)
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "君の名は"
  )

  // The home page links to it in Japanese.
  await page.goto("/ja")
  await page.locator("#recently-viewed").getByRole("link").first().click()
  await expect(page).toHaveURL(/\/ja\/(movie|tv)\/\d+$/)
})

test("one kanji is enough to search", async ({ request }) => {
  expect(await (await request.get("/ja/api/search?q=嵐")).json()).not.toEqual(
    []
  )
  expect(await (await request.get("/ja/api/search?q=a")).json()).toEqual([])
})

test("top titles update in place and stay in Japanese", async ({ page }) => {
  await page.goto("/ja?country=JP")
  await page.getByLabel(ja.top.typeLabel).selectOption("tv")
  await expect(page).toHaveURL(/\/ja\?.*type=tv/)
  const results = page.locator("[data-top-results]")
  await expect(results).not.toHaveAttribute("aria-busy", "true")
  await expect(results.locator("[data-card]").first()).toHaveAttribute(
    "href",
    /^\/ja\/tv\/\d+$/
  )
})

test("the visitor's country is detected in both languages", async ({
  page,
}) => {
  await page.goto("/movie/27205")
  const inEnglish = await page
    .getByLabel(en.availability.availableIn)
    .inputValue()
  await page.goto("/ja/movie/27205")
  await expect(page.getByLabel(ja.availability.availableIn)).toHaveValue(
    inEnglish
  )
})

test("missing pages are 404s in Japanese", async ({ page }) => {
  for (const path of ["/ja/nope", "/ja/movie/999999999", "/ja/movie/abc"]) {
    expect((await page.goto(path))!.status(), path).toBe(404)
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      ja.errors.notFound
    )
  }
})

test("no English interface text, sideways scrolling or errors", async ({
  page,
}) => {
  const strings = (value: unknown): string[] =>
    typeof value === "string"
      ? [value]
      : value && typeof value === "object"
        ? Object.values(value).flatMap(strings)
        : []
  const translated = new Set(strings(ja))
  const english = strings(en).filter((s) => !translated.has(s))

  const errors: string[] = []
  page.on("pageerror", (error) => errors.push(String(error)))

  for (const path of [
    "/ja",
    "/ja/search?q=star",
    "/ja/movie/27205",
    "/ja/tv/76479?service=any",
  ]) {
    await page.goto(path)
    const { labels, overflow } = await page.evaluate(() => {
      const walker = document.createTreeWalker(
        document.body,
        NodeFilter.SHOW_TEXT
      )
      const labels: string[] = []
      while (walker.nextNode()) {
        const parent = walker.currentNode.parentElement!
        if (!parent.closest("script, style, noscript"))
          labels.push(walker.currentNode.textContent!.trim())
      }
      for (const element of document.querySelectorAll("*"))
        for (const name of ["aria-label", "placeholder", "title"])
          if (element.hasAttribute(name))
            labels.push(element.getAttribute(name)!)
      return {
        labels,
        overflow: document.documentElement.scrollWidth - innerWidth,
      }
    })
    expect(
      labels.filter((label) => english.includes(label)),
      path
    ).toEqual([])
    expect(overflow, path).toBeLessThanOrEqual(0)
  }
  expect(errors).toEqual([])
})

test.describe("with a Japanese browser", () => {
  test.use({ locale: "ja-JP" })

  test("the home page opens in Japanese, until switched back", async ({
    page,
  }) => {
    await page.goto("/?service=hulu")
    await expect(page).toHaveURL("/ja?service=hulu")

    await page.getByRole("link", { name: "English" }).click()
    await expect(page).toHaveURL("/?service=hulu")
    await page.goto("/")
    await expect(page).toHaveURL("/")
    await expect(page.locator("html")).toHaveAttribute("lang", "en")
  })

  test("shared English links stay in English", async ({ page }) => {
    await page.goto("/movie/27205")
    await expect(page).toHaveURL("/movie/27205")
  })
})

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false })

  test("switching language still works", async ({ page }) => {
    await page.goto("/movie/27205?service=any")
    await page.getByRole("link", { name: "日本語" }).click()
    await expect(page).toHaveURL("/ja/movie/27205?service=any")
  })
})
