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
    const art = page.locator(".at-cover .page-art")
    await art.locator("canvas").waitFor({ state: "visible" })
    assert.equal(await art.locator("img, button").count(), 0)
    // Under reduced motion the live scene and the drifting light both hold still.
    const still = () =>
      art.locator("canvas").evaluate(
        (canvas) =>
          new Promise((resolve) => {
            const seen = new Set()
            const look = () => {
              seen.add(canvas.toDataURL("image/webp", 0.4))
              if (seen.size > 1 || performance.now() > end) resolve(seen.size === 1)
              else requestAnimationFrame(look)
            }
            const end = performance.now() + 700
            requestAnimationFrame(look)
          })
      )
    assert.equal(await still(), reducedMotion === "reduce")
    assert.equal(
      await page
        .locator("#overview > .at-light")
        .evaluate((node) =>
          node.getAnimations({ subtree: true }).some((motion) => motion.playState === "running")
        ),
      reducedMotion !== "reduce"
    )
    // Long text is set in columns that keep a readable line.
    const measure = await page.locator("#reading .at-run p").first().boundingBox()
    assert.ok(measure.width < 620, `Text is ${measure.width}px wide`)
    // Objects named in the recipe are packed, and a night section keeps its own colours.
    for (const id of ["process", "assumptions", "evidence"])
      assert.ok(
        await page
          .locator(`#${id} .at-ornament img`)
          .evaluateAll((images) => images.length === 3 && images.every((i) => i.naturalWidth > 0))
      )
    assert.equal(
      await page.locator("#assumptions").evaluate((node) => getComputedStyle(node).colorScheme),
      "dark"
    )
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
    assert.equal(await range.evaluate((el) => getComputedStyle(el).outlineStyle), "none")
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
    // The icon shows the mode a press leads to, like its label.
    assert.equal(await page.locator(".at-mode-toggle svg").getAttribute("data-on"), "false")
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
    // The longest figure keeps to one line and sets the size of its row, and a numbered list
    // whose items open with a bold phrase is ruled like a bulleted one.
    const words = await page.evaluate(async () => {
      const host = document.createElement("div")
      document.querySelector("#signal .at-view").append(host)
      const figures = Atelier.metrics(
        host,
        [
          { label: "Kept", value: "12 days" },
          { label: "Starts", value: "January 26", featured: true },
          { label: "Size", value: "9 MB" },
        ],
        { size: "large" }
      )
      const lines = []
      for (const width of ["900px", "320px"]) {
        host.style.width = width
        for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame)
        const values = [...figures.root.querySelectorAll(".at-metric-value")]
        lines.push(
          values.every((value) => {
            const line = document.createRange()
            line.selectNodeContents(value)
            return line.getClientRects().length === 1
          }),
          new Set(values.map((value) => getComputedStyle(value).fontSize)).size
        )
      }
      figures.destroy()
      const use = "Fields that together identify one record of the table"
      const table = (name) =>
        `| Table | Key | Use |\n|---|---|---|\n| \`${name}\` | \`a\` + \`b\` | ${use} |`
      Atelier.mount("markdown", host, {
        source: [
          "3. **Who** asks\n4. **What** they need",
          table("orders"),
          table("a_name_of_more_than_fifty_characters_that_never_breaks"),
        ].join("\n\n"),
      })
      while (!host.querySelector("table")) await new Promise(requestAnimationFrame)
      const stacks = () =>
        [...host.querySelectorAll("tbody tr")].map(
          (row) => getComputedStyle(row).display === "block"
        )
      // On a phone the rows of a wordy table stack, and a cell of two parts stays one line.
      const [first, second] = [...host.querySelectorAll("td + td code")].map((node) =>
        node.getBoundingClientRect()
      )
      const phone = stacks()
      host.style.width = "640px"
      const result = {
        lines,
        start: host.querySelector("ol[data-findings]")?.start,
        phone,
        tablet: stacks(),
        together: first.top === second.top && first.right < second.left && first.height < 30,
      }
      host.remove()
      return result
    })
    assert.deepEqual(words, {
      lines: [true, 1, true, 1],
      start: 3,
      phone: [true, true],
      tablet: [false, true],
      together: true,
    })
    // A marked x stays on the chart where the line has no value or leaves the axis.
    const charts = await page.evaluate(() => {
      const host = document.createElement("div")
      host.id = "check"
      document.querySelector("#signal .at-view").append(host)
      const points = [0, 4, 5, 6].map((x) => [x, x < 6 ? x / 10 : 1.4])
      const chart = Atelier.trend(host, {
        label: "Marked point",
        series: [{ label: "Share", points }],
        x: { min: 0, max: 10 },
        y: { min: 0, max: 1, format: (v) => v.toFixed(1) },
      })
      const marked = [5, 6, 9].map((at) => {
        chart.update({ at })
        const marks = chart.root.querySelector(".at-trend-marks")
        return [
          marks.querySelectorAll("circle").length,
          marks.querySelectorAll('[stroke-dasharray="3 4"]').length,
          marks.textContent,
        ]
      })
      // A fixed axis draws no level past its end.
      chart.update({ y: { min: 0, max: 0.5, ticks: [0, 0.2, 0.4, 0.6], format: (v) => `${v}!` } })
      const past = chart.root.textContent.includes("0.6!")
      // Rows with the same heading sit under it, one after another.
      const rows = ["CPM", "CPM", "CPV"].map((heading, i) => ({
        heading,
        label: `Row ${i}`,
        from: 0.2,
        value: 0.3,
      }))
      const { root } = Atelier.amounts(host, { label: "Rows", rows })
      const order = [...root.querySelectorAll(".at-amounts-heading, .at-amounts-row")]
      const boxes = order.map((node) => node.getBoundingClientRect())
      // On a narrow chart the grid shows beside the marks and never through a name.
      host.style.width = "300px"
      const line = getComputedStyle(root.querySelector(".at-amounts-axis i")).borderLeftColor
      const piece = getComputedStyle(root.querySelector(".at-amounts-track"), "::before")
      const grid = [/[,/] ?0\)$/.test(line), piece.backgroundImage.startsWith("linear-gradient")]
      host.style.width = ""
      // A stretch includes its last day, so it meets one that starts the day after. Without a
      // start it runs past the axis. Names that would meet above the rows take a line each.
      const kept = Atelier.spans(host, {
        label: "Kept",
        x: { min: "2026-10-01", max: "2026-10-10" },
        rows: [{ label: "Log", spans: [{ to: "2026-10-04" }, { from: "2026-10-05" }] }],
        zones: [{ from: "2026-10-05", to: "2026-10-06", label: "Moved" }],
        rules: [{ x: "2026-10-07", label: "Second copy" }],
      })
      const places = [...kept.root.querySelectorAll(".at-span, .at-spans-zone")].map((node) =>
        ["--x", "--w"].map((name) => Number.parseFloat(node.style.getPropertyValue(name)))
      )
      const ends = [...kept.root.querySelectorAll(".at-span")].map(
        ({ dataset }) => `${dataset.open}|${dataset.joined}`
      )
      const spoken = kept.root.querySelector('[role="img"]').getAttribute("aria-label")
      let refused = ""
      try {
        kept.update({ rows: [{ label: "Log", spans: [{ from: "2026-10-05", to: "2026-10-04" }] }] })
      } catch (error) {
        refused = error.message
      }
      return {
        marked,
        past,
        grid,
        places,
        ends,
        spoken,
        refused: /in order$/.test(refused),
        order: order.map((node) => node.classList[0].split("-").at(-1)),
        apart: boxes.every((box, i) => !i || box.top >= boxes[i - 1].bottom - 0.5),
      }
    })
    assert.deepEqual(charts, {
      marked: [
        [1, 0, ""],
        [0, 1, "1.4"],
        [0, 1, ""],
      ],
      past: false,
      grid: [true, true],
      places: [
        [40, 20],
        [0, 40],
        [40, 60],
      ],
      ends: ["start|end", "end|start"],
      spoken: "Log: Until October 4; Since October 5",
      refused: true,
      order: ["heading", "row", "row", "heading", "row"],
      apart: true,
    })
    // The caption beside a tall figure stays in view as the figure scrolls past.
    const caption = await page.evaluate(async () => {
      const { root, view } = Atelier.figure(document.querySelector("#check"), {
        title: "Tall",
        caption: "A caption long enough to stand beside its figure. ".repeat(4),
      })
      view.style.height = "2000px"
      const note = root.querySelector("figcaption")
      const beside = note.getBoundingClientRect().left >= view.getBoundingClientRect().right
      scrollTo({ top: scrollY + root.getBoundingClientRect().top + 800, behavior: "instant" })
      await new Promise(requestAnimationFrame)
      const { top } = note.getBoundingClientRect()
      const nav = document.querySelector(".at-nav").getBoundingClientRect().bottom
      document.querySelector("#check").remove()
      return { beside, clear: top >= nav && top < nav + 80 }
    })
    assert.deepEqual(caption, { beside: true, clear: true })
    for (const width of [1024, 801, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 900 })
      assert.ok(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        `Overflow at ${width}`
      )
    }
    // The section links stay on one line. Resting the pointer near an end slides the
    // rest into view, and reading on brings the current link back in sight.
    await page.setViewportSize({ width: 820, height: 900 })
    await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }))
    const row = page.locator(".at-nav-row")
    const inSight = (link, wanted = true) =>
      page.waitForFunction(
        ([selector, expected]) => {
          const box = document.querySelector(selector)?.getBoundingClientRect()
          return box && (box.left >= 0 && box.right <= innerWidth) === expected
        },
        [`.at-nav a${link}`, wanted]
      )
    await inSight(":last-child", false)
    assert.ok((await row.boundingBox()).height < 60)
    await row.hover({ position: { x: 805, y: 20 } })
    await inSight(":last-child")
    await row.hover({ position: { x: 15, y: 20 } })
    await inSight(":first-child")
    await page.mouse.move(450, 600)
    await page.evaluate(() => scrollTo({ top: 1e6, behavior: "instant" }))
    await inSight(":last-child[aria-current]")
    // On a phone the same links are a list that scrolls.
    await page.setViewportSize({ width: 390, height: 420 })
    await button("Sections").click()
    assert.equal(await page.locator(".at-menu svg").getAttribute("data-on"), "true")
    assert.ok(
      await page.locator(".at-nav").evaluate((nav) => {
        nav.scrollTop = 1e6
        return nav.scrollTop > 0
      })
    )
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
