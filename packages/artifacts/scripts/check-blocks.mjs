// Run after the portable release is built. Both engines render the same offline file.
import assert from "node:assert/strict"
import { mkdir } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { chromium, webkit } from "playwright"
import { pack } from "./pack.mjs"

const out = path.resolve(process.argv[2] ?? "/private/tmp/atelier-blocks")
await mkdir(out, { recursive: true })
const file = path.join(out, "composition.html")
await pack(fileURLToPath(new URL("../recipes/composition/artifact.json", import.meta.url)), file)
for (const engine of [chromium, webkit]) {
  const browser = await engine.launch()
  try {
    for (const reducedMotion of ["no-preference", "reduce"]) {
      const page = await browser.newPage({ viewport: { width: 1340, height: 920 }, reducedMotion })
      page.setDefaultTimeout(4500)
      const errors = []
      page.on("pageerror", (e) => errors.push(e.message))
      await page.addInitScript(() => {
        window.events = []
        for (const type of ["animationstart", "transitionrun"])
          document.addEventListener(type, (e) =>
            window.events.push(e.animationName ?? e.propertyName)
          )
      })
      await page.goto(pathToFileURL(file).href)
      await page.waitForSelector("html[data-artifact-ready=true]")
      const find = (s) => page.locator(s)
      const button = (s, name) => find(s).getByRole("button", { name, exact: true })
      const note = find(".studio-input")
      await note.fill("A preserved note")
      await button("#tiles", "Recording setup").click()
      await page.waitForFunction(
        () => document.querySelector(".ac-accordion .ac-fold").getBoundingClientRect().height < 1
      )
      await button("#tiles", "Listening notes").click()
      await note.waitFor({ state: "visible" })
      assert.equal(await note.inputValue(), "A preserved note")
      await find("#tiles").getByRole("tab", { name: "Glass lake" }).click()
      await find(".studio-value").filter({ hasText: "12:06" }).waitFor()
      if (reducedMotion !== "reduce") await find(".studio-replay").click()
      assert.equal(await note.inputValue(), "A preserved note")
      await button("#desk", "West pass").click()
      await find(".ac-inspector").getByText("07:10").waitFor()
      await find(".ac-segment input").last().check()
      await find(".ac-primary .studio-wave").waitFor()
      await find(".ac-split input").press("ArrowLeft")
      assert.equal(await find(".ac-split input").inputValue(), "61")
      for (const component of ["stepper", "carousel"]) {
        await button(`.ac-${component}`, "Next").click()
        await find(`.ac-${component} .ac-pager`).getByText("2 / 3").waitFor()
      }
      for (const kind of ["Dialog", "Drawer", "Lightbox", "Popover", "HoverCard"]) {
        const target = button("#overlays", kind)
        if (kind === "HoverCard") await target.hover()
        else await target.click()
        const panel = find(
          kind.startsWith("P") || kind.startsWith("H") ? ".ac-popup:popover-open" : "dialog[open]"
        )
        await panel.waitFor()
        if (kind === "Drawer" && reducedMotion !== "reduce")
          await page.waitForFunction(() => window.events.includes("ac-sheet"))
        await page.keyboard.press("Escape")
        await panel.waitFor({ state: "detached" })
      }
      await find(".ac-compare input").press("ArrowRight")
      assert.equal(await find(".ac-compare input").inputValue(), "51")
      await find(".ac-scenes article").last().scrollIntoViewIfNeeded()
      await page.waitForSelector(".ac-stage>div:last-child[data-current=true]")
      const events = await page.evaluate(() => [...new Set(window.events)])
      if (reducedMotion === "reduce")
        assert.deepEqual(
          events.filter((x) => x.startsWith("ac-") || x === "grid-template-rows"),
          []
        )
      else
        for (const name of [
          "ac-flip",
          "grid-template-rows",
          "ac-sheet",
          "ac-lift",
          "ac-unveil",
          "ac-focus",
        ])
          assert.ok(events.includes(name), `${name} missing from ${events.join(", ")}`)
      await page.evaluate(async () => {
        const host = document.createElement("div")
        document.body.append(host)
        let released = 0
        const mounted = Atelier.mount("composition", host, {
          render: (block, slot) =>
            block(
              "Panel",
              {},
              slot(() => () => released++)
            ),
        })
        await mounted.ready
        await mounted.update({ render: (block) => block("Inset", {}, "Replacement") })
        await mounted.destroy()
        if (released !== 1 || host.childElementCount) throw new Error("Slot lifecycle failed")
      })
      for (const width of [930, 680, 390, 320]) {
        await page.setViewportSize({ width, height: 790 })
        assert.ok(
          await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
          `overflow at ${width}`
        )
      }
      assert.deepEqual(errors, [])
      console.log(engine.name(), reducedMotion, "passed")
      await page.close()
    }
  } finally {
    await browser.close()
  }
}
