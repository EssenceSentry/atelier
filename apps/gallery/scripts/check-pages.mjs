import assert from "node:assert/strict"
import { chromium } from "playwright"

import recipes from "../../../packages/artifacts/recipes/index.json" with { type: "json" }
import { scenes as objects } from "../../../packages/artifacts/scripts/ornaments/scenes.js"
import { scenes as covers } from "../../../packages/artifacts/src/scenes.js"

const home = new URL(process.argv[2] ?? "http://127.0.0.1:4173/atelier/")

/** Runs in the page. Names the links and buttons that something else lies over at any of
 * five moments of the endless animations: a light that drifts over a link takes its clicks. */
function covered() {
  const loops = document
    .getAnimations()
    .filter((loop) => loop.effect.getTiming().iterations === Number.POSITIVE_INFINITY)
  const controls = [...document.querySelectorAll("a[href], button, input")]
  const found = new Set()
  for (const moment of [0, 0.25, 0.5, 0.75, 1]) {
    for (const loop of loops) loop.currentTime = loop.effect.getTiming().duration * moment
    for (const control of controls.filter((node) => node.checkVisibility())) {
      control.scrollIntoView({ block: "center", behavior: "instant" })
      const { left, top, width, height } = control.getBoundingClientRect()
      const over = document.elementFromPoint(left + width / 2, top + height / 2)
      if (!control.contains(over))
        found.add(`${control.textContent.trim() || control.type} is under ${over?.className}`)
    }
  }
  return [...found]
}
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
  assert.deepEqual(await page.evaluate(covered), [])
  await page.setViewportSize({ width: 1280, height: 720 })
  assert.deepEqual(await page.evaluate(covered), [])
  const featured = await page
    .locator(".featured a")
    .evaluateAll((links) => links.map((a) => a.href))
  assert.equal(featured.length, 3)
  for (const url of featured) {
    await page.goto(url)
    await page.locator("html[data-artifact-ready=true]").waitFor()
  }

  // Runners have no graphics card, so this reads the pictures under the live pieces.
  await page.goto(home.href)
  const drawn = (images) => images.every((image) => image.complete && image.naturalWidth > 0)
  const linked = page.locator("#pieces li a")
  assert.equal(await linked.count(), 6)
  await linked.last().scrollIntoViewIfNeeded()
  await page.waitForFunction(() => document.querySelectorAll("#pieces .at-ornament").length === 6)
  const target = new URL(await linked.last().getAttribute("href"), home).hash
  await linked.last().click()
  await page.getByRole("heading", { name: "3D pieces", level: 1 }).waitFor()
  await page.locator(`${target} .at-ornament`).waitFor()
  assert.ok(await page.locator(target).evaluate((el) => el.matches(":target")))
  assert.equal(await page.locator(".piece-shelf li").count(), Object.keys(objects).length)
  assert.equal(await page.locator(".cover-row li").count(), Object.keys(covers).length)
  assert.equal(await page.locator(".pieces .page-art").count(), 1)
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 800 })
    for (const shelf of await page.locator(".piece-shelf").all()) {
      await shelf.scrollIntoViewIfNeeded()
      await shelf.locator(".at-ornament").first().waitFor()
    }
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
    assert.deepEqual(await page.evaluate(covered), [])
  }
  assert.equal(await page.locator(".piece-shelf .at-ornament").count(), Object.keys(objects).length)
  await page.waitForFunction(
    `(${drawn})([...document.querySelectorAll(".pieces img")].filter((i) => i.checkVisibility()))`
  )
  await page.locator(".cover-row button").last().click()
  await page.locator(".cover-now", { hasText: Object.keys(covers).at(-1) }).waitFor()
  const search = page.getByRole("searchbox")
  await search.fill("forecast")
  const left = await page.locator(".piece-shelf li:visible").count()
  assert.ok(left > 0 && left < Object.keys(objects).length)
  await search.fill("zzz")
  await page.getByText("No objects match").waitFor()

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
    "Gallery, 3D pieces, motion, standalone recipes, screen preview, notebook SQL worker and existing example link passed."
  )
} finally {
  await browser.close()
}
