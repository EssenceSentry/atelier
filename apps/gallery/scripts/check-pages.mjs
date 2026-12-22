import assert from "node:assert/strict"
import { chromium } from "playwright"

import recipes from "../../../packages/artifacts/recipes/index.json" with { type: "json" }

const home = new URL(process.argv[2] ?? "http://127.0.0.1:4173/atelier/")
const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  const errors = []
  page.on("pageerror", (error) => errors.push(error.message))

  await page.goto(home.href)
  const galleryTitle = page.getByRole("heading", { name: "Interface gallery" })
  await galleryTitle.waitFor()
  assert.equal(await page.locator("html").getAttribute("data-direction"), "lumen")
  assert.match(await galleryTitle.evaluate((el) => getComputedStyle(el).fontFamily), /DM Sans/)
  const urls = await page
    .locator("#artifacts li a")
    .evaluateAll((links) => links.map((a) => a.href))
  assert.deepEqual(
    urls.sort(),
    recipes.map(({ id }) => new URL(`recipes/${id}.html`, home).href).sort()
  )
  for (const url of urls) {
    const response = await page.request.head(url)
    assert.equal(response.status(), 200, url)
  }
  await page.locator(".page-art").waitFor()
  assert.equal(await page.locator(".page-art button").count(), 0)
  await page.setViewportSize({ width: 390, height: 844 })
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390)
  await page.setViewportSize({ width: 1280, height: 720 })
  const featured = await page
    .locator(".featured a")
    .evaluateAll((links) => links.map((a) => a.href))
  assert.equal(featured.length, 3)
  for (const url of featured) {
    await page.goto(url)
    await page.locator("html[data-artifact-ready=true]").waitFor()
  }
  await page.goto(home.href)
  await page.getByRole("link", { name: "Motion playground" }).click()
  await page.locator("#tabs").waitFor()
  assert.equal(await page.locator(".motionStyle select").count(), 3)
  await page.locator(".motionStyle select").nth(1).selectOption({ index: 1 })
  await page.locator("#tabs button").last().click()
  assert.equal(await page.locator("#tabs button").last().getAttribute("aria-selected"), "true")
  await page.locator("#graphics").scrollIntoViewIfNeeded()
  await page.locator("#out canvas").waitFor()
  await page.getByRole("button", { name: "Distribution", exact: true }).click()
  await page.waitForFunction(() => document.querySelector("#scrub").value === "300")
  await page.goto(home.href)
  await page.getByRole("link", { name: /Research report/ }).click()
  await page.getByRole("button", { name: "Screen: report" }).waitFor()

  await page.getByRole("link", { name: "Gallery", exact: true }).click()
  await page.getByRole("link", { name: "Open notebook" }).click()
  await page.getByTestId("long-notebook").waitFor()
  await page.getByRole("button", { name: /^Theme: / }).waitFor()
  await page
    .getByRole("combobox", { name: "Jump to notebook section" })
    .selectOption("cell-notebook-query")
  await page.locator("#cell-notebook-query .connection-status.ready").waitFor({ timeout: 60000 })

  await page.goto(home.href)
  await page.getByRole("link", { name: /Component showcase/ }).click()
  await page.getByRole("button", { name: "Screen: examples" }).waitFor()
  await page.getByRole("button", { name: "Reading components", exact: true }).click()
  await page.locator(".at-process > li[data-at-seen]").first().waitFor()
  await page.getByRole("button", { name: "Replay motion" }).click()
  await page.goto(new URL("index.html?s=examples", home).href)
  await page.getByRole("heading", { name: "Component showcase" }).waitFor()
  assert.deepEqual(errors, [])
  console.log(
    "Gallery, motion, standalone recipes, screen preview, notebook SQL worker and existing example link passed."
  )
} finally {
  await browser.close()
}
