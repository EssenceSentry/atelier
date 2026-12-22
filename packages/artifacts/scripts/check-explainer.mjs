import assert from "node:assert/strict"
import { mkdir } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { chromium } from "playwright"
import { pack } from "./pack.mjs"

const out = path.resolve(process.argv[2] ?? "/private/tmp/atelier-explainer-check")
await mkdir(out, { recursive: true })
const file = path.join(out, "explainer.html")
await pack(fileURLToPath(new URL("../recipes/explainer/artifact.json", import.meta.url)), file)
const browser = await chromium.launch()
try {
  for (const reducedMotion of ["no-preference", "reduce"]) {
    const page = await browser.newPage({ reducedMotion, viewport: { width: 1360, height: 900 } })
    page.setDefaultTimeout(5000)
    const errors = []
    page.on("pageerror", (e) => errors.push(e.message))
    await page.addInitScript(() => {
      window.effects = []
      document.addEventListener("animationstart", (event) => {
        window.effects.push(event.animationName)
      })
      Object.defineProperty(navigator, "clipboard", {
        value: {
          writeText(text) {
            window.copied = text
          },
        },
      })
    })
    await page.goto(pathToFileURL(file).href)
    await page.waitForFunction(() => document.documentElement.dataset.artifactReady === "true")
    await page.evaluate(() => document.fonts.ready)
    const button = (name) => page.getByRole("button", { name, exact: true })
    assert.equal(await page.locator(".at-nav a").count(), 9)
    const cover = page.locator(".at-cover .at-view > svg")
    assert.equal(await page.getByRole("button", { name: /(?:play|pause) wave/i }).count(), 0)
    await page.mouse.move(1100, 260)
    if (reducedMotion === "reduce") {
      assert.equal(await cover.evaluate((el) => el.style.translate), "")
    } else {
      await page.waitForFunction(
        () => document.querySelector(".at-cover .at-view > svg").style.translate
      )
      await page.locator(".at-ribbon.at-playing").waitFor({ state: "attached" })
      await page.waitForFunction(() => window.effects.includes("at-wave"))
    }
    await button("64 recordings").click()
    assert.deepEqual(
      (await page.locator("#signal .at-metric-value").allTextContents()).slice(0, 2),
      ["64", (0.42 / 8).toFixed(3)]
    )
    assert.match(await page.locator("figcaption").first().innerText(), /64 recordings/)
    if (reducedMotion === "reduce")
      assert.equal(await page.evaluate(() => document.getAnimations().length), 0)
    assert.equal(await page.locator(".at-process [data-at-seen]").count(), 0)
    const sequence = page.locator(".at-process")
    await sequence.evaluate((node) => node.scrollIntoView({ block: "center", behavior: "instant" }))
    if (reducedMotion === "no-preference") {
      await page.waitForFunction(() => window.effects.includes("at-pass"))
      assert.equal(await page.locator(".at-process > li[data-at-seen]").count(), 3)
      await page.locator(".at-steps").scrollIntoViewIfNeeded()
      await page.waitForFunction(() => window.effects.includes("at-connect"))
    } else {
      assert.deepEqual(await page.evaluate(() => window.effects), [])
    }
    assert.deepEqual(
      await page
        .locator(".at-table-meter > span > span")
        .evaluateAll((bars) => bars.map((bar) => bar.style.width)),
      ["0%", "50%", "75%", "87.5%"]
    )
    await page.locator("#derivation summary").click()
    await page.locator("#derivation details .katex-display").waitFor({ state: "visible" })
    assert.equal(await page.locator("#derivation .katex-display:visible").count(), 2)
    const range = page.locator("#assumptions input")
    assert.equal(await range.evaluate((el) => getComputedStyle(el).borderTopWidth), "0px")
    await range.press("ArrowRight")
    assert.equal(await range.inputValue(), "0.3")
    assert.equal(await range.evaluate((el) => getComputedStyle(el).outlineStyle), "solid")
    await range.fill("1")
    assert.deepEqual(
      await page.locator("#assumptions .at-rank > .at-rank-value").allTextContents(),
      Array(4).fill("0.420")
    )
    await button("Reset correlation").click()
    assert.equal(await range.inputValue(), "0.25")
    await page.getByRole("tab", { name: "SQL" }).click()
    await button("Copy code").click()
    assert.match(await page.evaluate(() => window.copied), /SELECT time_ms, AVG/)
    assert.equal(await page.locator(".at-copy:visible svg").getAttribute("data-on"), "true")
    await button("Dark mode").click()
    await button("Light mode").waitFor()
    assert.equal(await page.locator(".at-mode-toggle svg").getAttribute("data-on"), "true")
    const idle = () =>
      page.waitForFunction(() => !document.documentElement.hasAttribute("data-at-reveal"))
    if (reducedMotion === "reduce") {
      assert.equal(await page.locator("[data-at-reveal]").count(), 0)
    } else {
      await page.waitForFunction(() =>
        document.getAnimations().some((a) => a.animationName === "at-eclipse")
      )
    }
    await idle()
    // The same switch must still animate when an embedded browser lacks snapshots.
    await page.evaluate(() =>
      Object.defineProperty(document, "startViewTransition", {
        value: undefined,
        configurable: true,
      })
    )
    await button("Light mode").click()
    if (reducedMotion === "reduce") {
      assert.equal(await page.locator(".at-reveal-wave").count(), 0)
    } else {
      await page.waitForFunction(() =>
        document.getAnimations().some((a) => a.animationName === "at-ripple")
      )
    }
    await idle()
    assert.equal(await page.locator(".at-reveal-wave").count(), 0)
    await button("Dark mode").click()
    await idle()
    for (const width of [1024, 801, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 900 })
      assert.ok(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        `Overflow at ${width}`
      )
    }
    await button("Sections").click()
    assert.equal(await page.locator(".at-menu svg").getAttribute("data-on"), "true")
    await page.locator('.at-nav a[href="#signal"]').click()
    assert.equal(new URL(page.url()).hash, "#signal")
    assert.equal(await button("Sections").getAttribute("aria-expanded"), "false")
    assert.deepEqual(errors, [])
    await page.close()
    console.log("Explainer passed", reducedMotion)
  }
} finally {
  await browser.close()
}
