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

test.describe("recently viewed", () => {
  const recentLink = (page: Page) =>
    page.locator("#recently-viewed").getByRole("link")

  test("follows the language switch, fetching each language once", async ({
    page,
  }) => {
    const requests: string[] = []
    page.on("request", (request) => {
      if (request.url().includes("/api/cards")) requests.push(request.url())
    })

    await page.goto("/movie/27205")
    await page.goto("/")
    await expect(recentLink(page)).toContainText("Inception")
    const englishPoster = await recentLink(page)
      .locator("img")
      .getAttribute("src")

    await page.getByRole("link", { name: "日本語" }).click()
    await expect(recentLink(page)).toContainText("インセプション")
    await expect(recentLink(page)).not.toContainText("Inception")
    await expect(recentLink(page)).toHaveAttribute("href", "/ja/movie/27205")
    await expect(recentLink(page).locator("img")).not.toHaveAttribute(
      "src",
      englishPoster!
    )

    await page.getByRole("link", { name: "English" }).click()
    await expect(recentLink(page)).toContainText("Inception")
    await expect(recentLink(page)).toHaveAttribute("href", "/movie/27205")

    await page.getByRole("link", { name: "日本語" }).click()
    await expect(recentLink(page)).toContainText("インセプション")
    expect(requests).toHaveLength(1)
  })

  test("translates history saved before languages existed", async ({
    page,
  }) => {
    await page.goto("/ja")
    await page.evaluate(() =>
      localStorage.setItem(
        "streamscout:recent",
        JSON.stringify([
          { type: "tv", id: 1396, title: "Breaking Bad", year: "2008" },
          { type: "movie", id: 27205, title: "Inception", year: "2010" },
        ])
      )
    )
    await page.reload()
    await expect(recentLink(page)).toContainText([
      "ブレイキング・バッド",
      "インセプション",
    ])
  })

  test("still shows when translations can't be fetched", async ({ page }) => {
    await page.goto("/movie/27205")
    await page.route("**/api/cards*", (route) => route.abort())
    await page.goto("/ja")
    await expect(recentLink(page)).toContainText("Inception")
  })

  test("stays cleared if cleared while translations load", async ({ page }) => {
    await page.goto("/movie/27205")
    let release = () => {}
    const held = new Promise<void>((resolve) => (release = resolve))
    await page.route("**/api/cards*", async (route) => {
      await held
      await route.continue()
    })
    await page.goto("/ja")
    const answered = page.waitForResponse("**/api/cards*")
    await page.getByRole("button", { name: ja.recent.clear }).click()
    release()
    await (await answered).finished()
    await page.waitForTimeout(200)
    await expect(page.locator("#recently-viewed")).toBeHidden()
  })

  test("the endpoint skips bad IDs and stops at 20", async ({ request }) => {
    const get = async (ids: string) =>
      (await request.get(`/ja/api/cards?ids=${ids}`)).json()
    expect(await get("movie-27205,person-1,movie-abc,../x,")).toMatchObject([
      { type: "movie", id: 27205, title: "インセプション" },
    ])
    expect(await get("")).toEqual([])
    const many = Array.from({ length: 30 }, (_, i) => `movie-${i + 600}`)
    expect((await get(many.join(","))).length).toBeLessThanOrEqual(20)
  })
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
