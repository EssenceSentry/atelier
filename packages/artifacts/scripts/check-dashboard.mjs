import assert from "node:assert/strict"
import { mkdir } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { chromium } from "playwright"
import { pack } from "./pack.mjs"

const out = path.resolve(process.argv[2] ?? "/private/tmp/atelier-dashboard-check")
await mkdir(out, { recursive: true })
const root = fileURLToPath(new URL("../recipes/", import.meta.url))
for (const name of ["listening-report", "ui-patterns"])
  await pack(path.join(root, name, "artifact.json"), path.join(out, `${name}.html`))

const browser = await chromium.launch()
try {
  for (const reducedMotion of ["no-preference", "reduce"]) {
    // West of Greenwich, where a date read in local time would slip to the day before.
    const page = await browser.newPage({
      reducedMotion,
      viewport: { width: 1360, height: 960 },
      timezoneId: "America/Los_Angeles",
    })
    const errors = []
    page.on("pageerror", (error) => errors.push(error.message))
    const open = async (name) => {
      await page.goto(pathToFileURL(path.join(out, `${name}.html`)).href)
      await page.waitForFunction(() => document.documentElement.dataset.artifactReady === "true")
      await page.evaluate(() => document.fonts.ready)
    }
    await open("listening-report")
    const paused = reducedMotion === "reduce"
    if (paused) assert.equal(await page.evaluate(() => document.getAnimations().length), 0)
    // Entrances end. The light in the bars and behind the featured figure never does.
    await page.evaluate(() =>
      Promise.allSettled(
        document
          .getAnimations()
          .filter((motion) => Number.isFinite(motion.effect.getComputedTiming().endTime))
          .map((motion) => motion.finished)
      )
    )
    await page.screenshot({ path: path.join(out, `report-${reducedMotion}.png`), fullPage: true })
    const volume = page.locator(".at-feature .at-metric-value")
    assert.equal(await volume.textContent(), "102,150")
    const desktop = page.getByRole("button", { name: /Desktop/ })
    await desktop.hover()
    assert.match(await page.locator(".at-donut-value").innerText(), /Desktop/)
    await desktop.press("Enter")
    for (const days of [14, 28, 7]) await page.getByRole("button", { name: `${days} days` }).click()
    assert.equal(await desktop.getAttribute("aria-pressed"), "true")
    assert.equal(await page.locator(".at-bars-plot span").count(), 7)
    assert.equal(await page.locator(".at-table tbody tr").count(), 1)
    assert.equal(await volume.textContent(), "34,720")
    assert.equal(
      await page.locator(".at-table tbody td").nth(1).innerText(),
      await volume.textContent()
    )
    assert.equal(
      await page.locator(".at-reading strong").first().textContent(),
      await page.locator(".at-table tbody td").last().innerText()
    )
    // The calendar follows the period, and what ended before it leaves the axis.
    const calendar = page.locator(".at-spans")
    assert.deepEqual(
      await calendar.locator(".at-amounts-axis span").allTextContents(),
      [22, 23, 24, 25, 26, 27, 28].map((day) => `Jun ${day}`)
    )
    assert.equal(await calendar.locator(".at-span").count(), 5)
    const running = calendar.locator(".at-span:not([data-out])")
    assert.equal(await running.count(), 1)
    await running.hover()
    assert.equal(
      await calendar.locator(".at-tip").innerText(),
      ["The sound of cities", "June 22 to 28", "7 days"].join("\n")
    )
    const slider = page.getByRole("slider", { name: "Daily plays" })
    await slider.press("Home")
    assert.equal(await slider.getAttribute("aria-valuetext"), "Day 22, 3,750")
    await slider.press("ArrowRight")
    assert.equal(await slider.getAttribute("aria-valuetext"), "Day 23, 4,670")
    await page.getByRole("button", { name: "28 days" }).click()
    await page.getByRole("button", { name: "Week", exact: true }).click()
    assert.ok(await page.locator("th[aria-sort]").count())
    for (const width of [1280, 1024, 901, 800, 390, 320]) {
      await page.setViewportSize({ width, height: 900 })
      assert.ok(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        `overflow at ${width}`
      )
      if (width === 390 && paused)
        await page.screenshot({ path: path.join(out, "phone.png"), fullPage: true })
    }
    await open("ui-patterns")
    await page.getByRole("tab", { name: "Records" }).press("ArrowRight")
    assert.equal(await page.locator(".at-tab[aria-selected=true] .at-marker").count(), 1)
    await page.evaluate(() => {
      const host = document.querySelector(".at-main")
      Atelier.metrics(host, [
        { label: "Trend", value: 2, figure: { type: "line", values: [2, 2] } },
        { label: "Share", value: "0%", figure: { type: "ring", fraction: 0 } },
      ])
      for (const fraction of [-1, 2, Number.NaN]) {
        let rejected = false
        try {
          Atelier.gauge(host, [{ label: "Invalid", fraction }])
        } catch {
          rejected = true
        }
        if (!rejected) throw new Error("Invalid fraction accepted")
      }
    })
    assert.equal(await page.locator(".at-mini").count(), 2)
    assert.deepEqual(errors, [])
    await page.close()
  }
  console.log("Dashboard interactions and reduced motion passed")
} finally {
  await browser.close()
}
