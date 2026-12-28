// Refreshes the gallery's static previews from a running gallery. A name or a group, such as
// `recipes`, narrows the run. Recipes are pages of their own, so they need the built site.
import { mkdir, writeFile } from "node:fs/promises"
import { fileURLToPath } from "node:url"
import { chromium } from "playwright"

const base = new URL(process.argv[2] || "http://localhost:5188")
const only = new Set(process.argv.slice(3))
const wanted = (...names) => !only.size || names.some((name) => only.has(name))
const out = new URL("../src/previews/", import.meta.url)
const regions = {
  carousel: ".embla-viewport",
  chat: ".chat-thread",
  explore: ".explore-chart",
  geometry: ".geometry-canvas[data-ready=true]",
  grid: ".data-grid-host",
  icons: ".icon-catalog",
  inputs: ".input-form",
  json: ".jsoncrack-canvas",
  media: ".image-compare-host",
  myst: ".myst-document",
  neural: ".nn-network-canvas[data-ready=true]",
  plots: '.catalog-plot.small[data-recipe="bar"]',
  program: ".program-canvas[data-ready=true]",
  query: ".sql-editor .cm-content",
  recommend: ".recommend-chart[data-ready=true]",
  "rich-table": ".rich-table",
  sanddance: ".sanddance-canvas[data-ready=true]",
  science: ".science-surface[data-ready=true]",
  spatial: ".spatial-canvas",
  writing: ".mermaid-host svg",
  // A whole diagram at card size; the main canvas is too wide to crop well.
  diagrams: ".diagram-card:nth-child(8) .mermaid-thumb:has([data-ready])",
}
const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
})

/** Downsamples inside Chromium, so refreshing the previews needs only Playwright. */
const save = async (page, name, shot, size) => {
  const data = await page.evaluate(
    async ({ source, width, height, alignStart, contain, background }) => {
      const image = new Image()
      image.src = `data:image/png;base64,${source}`
      await image.decode()
      const canvas = document.createElement("canvas")
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext("2d")
      ctx.imageSmoothingQuality = "high"
      if (contain) {
        const scale = Math.min(width / image.width, height / image.height)
        const w = image.width * scale
        const h = image.height * scale
        ctx.fillStyle = background
        ctx.fillRect(0, 0, width, height)
        ctx.drawImage(image, (width - w) / 2, (height - h) / 2, w, h)
        return canvas.toDataURL("image/webp", 0.86).split(",")[1]
      }
      const cropWidth = Math.min(image.width, (image.height * width) / height)
      const cropHeight = (cropWidth * height) / width
      ctx.drawImage(
        image,
        alignStart ? 0 : (image.width - cropWidth) / 2,
        0,
        cropWidth,
        cropHeight,
        0,
        0,
        width,
        height
      )
      return canvas.toDataURL("image/webp", 0.86).split(",")[1]
    },
    { source: shot.toString("base64"), ...size }
  )
  await writeFile(fileURLToPath(new URL(`${name}.webp`, out)), Buffer.from(data, "base64"))
  console.log(name)
}

/** A recipe at rest. One with a layout of its own starts at its first tile, others at the title. */
const recipe = async ({ href, name }) => {
  const [{ width, height }, size] = name.startsWith("feature")
    ? [
        { width: 1180, height: 639 },
        { width: 850, height: 460 },
      ]
    : [
        { width: 832, height: 520 },
        { width: 320, height: 200 },
      ]
  const page = await browser.newPage({
    viewport: { width, height: height + 160 },
    reducedMotion: "reduce",
  })
  await page.goto(href)
  await page.locator("html[data-artifact-ready=true]").waitFor({ timeout: 45000 })
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(500)
  const y = await page.evaluate(() => {
    const tile = document.querySelector(":is(.at-dashboard, .at-explainer) .at-cell, .ac-tile")
    return tile ? tile.getBoundingClientRect().top - 20 : 0
  })
  await save(page, name, await page.screenshot({ clip: { x: 0, y, width, height } }), size)
  await page.close()
}

try {
  await mkdir(out, { recursive: true })
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  })
  await page.goto(new URL("gallery.html", base).href)
  await page.locator(".catalog-families li").first().waitFor()
  const recipes = (
    await page.locator("#artifacts li a, .featured a").evaluateAll((links) =>
      links.map(({ href, parentElement }) => ({
        href,
        name: `${parentElement.matches(".featured") ? "feature" : "recipe"}-${href.match(/([\w-]+)\.html$/)[1]}`,
      }))
    )
  ).filter(({ href, name }) => new URL(href).origin === base.origin && wanted(name, "recipes"))
  const work = async () => {
    for (let next = recipes.shift(); next; next = recipes.shift()) await recipe(next)
  }
  await Promise.all([work(), work(), work(), work()])
  const urls = await page
    .locator("#screens li a, #components li a")
    .evaluateAll((links) => links.map((a) => a.href))
  for (const href of urls) {
    const url = new URL(href)
    const family = url.searchParams.get("view")
    const id = family || url.searchParams.get("s")
    if (!wanted(id, family ? "components" : "screens")) continue
    if (!family) url.searchParams.set("chrome", "0")
    await page.goto(url.href, { waitUntil: "domcontentloaded" })
    if (!family) {
      await page.getByRole("heading").first().waitFor()
      await page.waitForFunction(() =>
        Array.from(document.querySelectorAll(".plot-figure")).every(
          (figure) => !figure.clientWidth || figure.querySelector("svg")
        )
      )
    }
    const content = family ? page.locator(regions[family]).first() : page.locator("body")
    await content.waitFor({ timeout: 20000 })
    await page.evaluate(() => document.fonts.ready)
    if (family) await content.scrollIntoViewIfNeeded()
    if (family === "plots") {
      await page.locator(`${regions.plots}[data-ready=true]`).waitFor()
    }
    const shot = family
      ? await content.screenshot({
          animations: "disabled",
          style: ".workbench-topbar,.notebook-toolbar{visibility:hidden!important}",
        })
      : await page.screenshot({
          // Screens arrive with an entrance; the preview shows them at rest.
          animations: "disabled",
          clip: { x: 0, y: 0, width: 1440, height: 810 },
        })
    const variant = url.searchParams.get("v")
    await save(page, variant ? `screen-${id}-${variant}` : id, shot, {
      width: family ? 320 : 800,
      height: family ? 200 : 450,
      alignStart: family === "query",
      contain: family === "plots",
      background:
        family === "plots"
          ? await content.evaluate(
              (el) => getComputedStyle(el.closest(".catalog-card")).backgroundColor
            )
          : "white",
    })
  }
} finally {
  await browser.close()
}
