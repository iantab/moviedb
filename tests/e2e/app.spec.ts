import { expect, test } from "@playwright/test"

const INCEPTION = "/movie/27205"
const THE_BOYS = "/tv/76479"

test("search by keyboard, open a title, find it in recently viewed", async ({
  page,
}) => {
  await page.goto("/")
  const search = page.getByRole("combobox", { name: "Search for a movie" })
  await search.pressSequentially("inception", { delay: 30 })
  await expect(page.getByRole("option").first()).toContainText("Inception")
  await search.press("ArrowDown")
  await expect(page.getByRole("option").first()).toHaveAttribute(
    "aria-selected",
    "true"
  )
  await search.press("Enter")
  await expect(page).toHaveURL(INCEPTION)
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Inception")

  await page.goto("/")
  const recent = page.locator("#recently-viewed")
  await expect(recent.getByRole("link", { name: "Inception" })).toBeVisible()
  await recent.getByRole("button", { name: "Clear" }).click()
  await expect(recent).toBeHidden()
})

test("pressing Enter without a suggestion shows full results", async ({
  page,
}) => {
  await page.goto("/")
  await page.getByRole("combobox", { name: "Search for a movie" }).fill("dune")
  await page
    .getByRole("combobox", { name: "Search for a movie" })
    .press("Enter")
  await expect(page).toHaveURL(/\/search\?q=dune/)
  await expect(page.locator("[data-card]").first()).toBeVisible()
})

test("the Netflix toggle updates the list and survives a reload", async ({
  page,
}) => {
  await page.goto(INCEPTION)
  const answer = page.locator("[data-answer] h2")
  await expect(answer).toHaveText(/^On Netflix in \d+ countries$/)
  const onNetflix = await answer.textContent()

  await page.getByRole("link", { name: /^Any service/ }).click()
  await expect(answer).toHaveText(/^Streaming in \d+ countries$/)
  await expect(page).toHaveURL(/service=any/)
  await page.reload()
  await expect(answer).toHaveText(/^Streaming in \d+ countries$/)

  await page.getByRole("link", { name: /^Netflix/ }).click()
  await expect(answer).toHaveText(onNetflix!)
})

test("choosing a country is shareable and remembered", async ({ page }) => {
  await page.goto(`${THE_BOYS}?service=prime`)
  // Before its script loads, a country is a plain link and isn't remembered.
  await expect(page.locator("astro-island[ssr]")).toHaveCount(0)
  await page.getByLabel("Find a country").fill("japan")
  await page.getByRole("link", { name: "Japan" }).click()
  await expect(page).toHaveURL(/service=prime&country=JP/)
  await expect(page.locator("[data-answer] p")).toHaveText(
    "Japan is one of them."
  )

  await page.goto(INCEPTION)
  await expect(page.getByLabel("What's available in")).toHaveValue("JP")
})

test("a shared link doesn't change the visitor's own country", async ({
  page,
}) => {
  await page.goto(`${INCEPTION}?country=JP`)
  await expect(page.getByLabel("What's available in")).toHaveValue("JP")
  await page.goto(INCEPTION)
  await expect(page.getByLabel("What's available in")).not.toHaveValue("JP")
})

test("every service has top titles in the US", async ({ page }) => {
  await page.goto("/?country=US")
  const service = page.getByLabel("Streaming service")
  const results = page.locator("[data-top-results]")
  const options = await service.locator("option").all()
  expect(options).toHaveLength(8)
  for (const option of options) {
    const value = (await option.getAttribute("value"))!
    if (value !== "netflix") await service.selectOption(value)
    await expect(page).toHaveURL(
      value === "netflix" ? /country=US/ : new RegExp(`service=${value}`)
    )
    await expect(results).not.toHaveAttribute("aria-busy", "true")
    expect(await results.locator("[data-card]").count()).toBeGreaterThan(9)
  }
})

test("missing pages are real 404s", async ({ request }) => {
  for (const path of ["/movie/999999999", "/movie/abc", "/person/1", "/nope"]) {
    expect((await request.get(path)).status(), path).toBe(404)
  }
})

test("no page scrolls sideways or logs errors", async ({ page }) => {
  const errors: string[] = []
  page.on("pageerror", (error) => errors.push(String(error)))
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()))
  for (const path of [
    "/",
    "/search?q=star",
    INCEPTION,
    `${THE_BOYS}?service=any`,
  ]) {
    expect((await page.goto(path))!.status(), path).toBe(200)
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth
    )
    expect(overflow, path).toBeLessThanOrEqual(0)
  }
  expect(errors).toEqual([])
})

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false })

  test("changing service keeps the country in the address", async ({
    page,
  }) => {
    await page.goto(`${INCEPTION}?country=JP`)
    await page.getByRole("link", { name: /^Any service/ }).click()
    await expect(page).toHaveURL(`${INCEPTION}?service=any&country=JP`)
  })

  test("search and the service toggle still work", async ({ page }) => {
    await page.goto("/")
    await page
      .getByRole("combobox", { name: "Search for a movie" })
      .fill("inception")
    await page.getByRole("button", { name: "Search" }).click()
    await page.locator(`a[href="${INCEPTION}"]`).click()
    await page.getByRole("link", { name: /^Any service/ }).click()
    await expect(page.locator("[data-answer] h2")).toHaveText(
      /^Streaming in \d+ countries$/
    )
  })
})
