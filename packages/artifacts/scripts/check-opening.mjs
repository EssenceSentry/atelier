/* Checks notebooks that open with an object. The title and the page's own tools share the
   opening, the bar only carries the button for the sections, and on a phone no word runs
   under the object. */
import assert from "node:assert/strict"
import { mkdir, writeFile } from "node:fs/promises"
import path from "node:path"
import { pathToFileURL } from "node:url"
import { chromium } from "playwright"
import { pack } from "./pack.mjs"

const out = path.resolve(process.argv[2] ?? "/private/tmp/atelier-opening-check")
await mkdir(out, { recursive: true })
for (const [name, options, sections] of [
  ["opening", 'ornament:"silo"', ["first", "second", "third"]],
  ["single", 'ornament:["gyro","beads"]', ["first"]],
  ["plain", "", ["first", "second"]],
]) {
  await writeFile(
    path.join(out, `${name}.js`),
    `const book = Atelier.notebook({title:"Visual methods lab",description:"Illustrative figures for four teams, with their open requests.",${options}});
Atelier.button("Export",()=>{},Atelier.toolbar(book.header,{label:"Page tools"}));
for (const id of ${JSON.stringify(sections)}) book.cell({id,title:id}).view.style.minHeight="700px";`
  )
  const config = path.join(out, `${name}.json`)
  await writeFile(
    config,
    JSON.stringify({ title: name, families: ["markdown"], source: `${name}.js` })
  )
  await pack(config, path.join(out, `${name}.html`))
}

const browser = await chromium.launch()
const open = async (name, options) => {
  const page = await browser.newPage(options)
  page.setDefaultTimeout(5000)
  const errors = []
  page.on("pageerror", (error) => errors.push(error.message))
  await page.goto(pathToFileURL(path.join(out, `${name}.html`)).href)
  await page.waitForFunction(() => document.documentElement.dataset.artifactReady === "true")
  await page.evaluate(() => document.fonts.ready)
  const box = (selector) => page.locator(selector).first().boundingBox()
  const lights = (state) =>
    page.waitForFunction(
      (state) => {
        const lights = document
          .querySelector(".at-opening")
          .getAnimations({ subtree: true })
          .filter((motion) => motion.animationName === "at-wander")
        return lights.length === 2 && lights.every((light) => light.playState === state)
      },
      state,
      { polling: 100 }
    )
  const close = async () => {
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0)
    assert.deepEqual(errors, [])
    await page.close()
  }
  return { page, box, lights, close }
}
const desktop = { viewport: { width: 1360, height: 900 } }
const phone = (width) => ({ viewport: { width, height: 800 }, isMobile: true, hasTouch: true })
try {
  await Promise.all([
    (async () => {
      const { page, box, lights, close } = await open("opening", desktop)
      assert.equal(await page.locator(".at-opening h1").count(), 1)
      assert.equal(await page.locator(".at-top").isVisible(), false)
      assert.ok(
        await page
          .locator(".at-opening .at-ornament img")
          .evaluateAll((images) => images.length === 3 && images.every((i) => i.naturalWidth > 0))
      )
      const [words, tools, object, section] = await Promise.all(
        [".at-opening-words", ".at-opening .at-toolbar", ".at-opening .at-ornament", "#first"].map(
          box
        )
      )
      // The words, the tools and the object stand in a row, and the object hangs over the card.
      assert.ok(words.x + words.width <= tools.x && tools.x + tools.width <= object.x)
      assert.ok(object.y >= 0 && object.y + object.height > section.y)
      assert.ok(section.y < 180, `The first section starts at ${section.y}`)
      // The object leans toward the pointer. The words stay where they are.
      const places = () =>
        page.evaluate(() =>
          [".at-opening h1", ".at-opening .at-intro", ".at-opening [data-part=object]"].map(
            (part) => {
              const { x, y } = document.querySelector(part).getBoundingClientRect()
              return `${x} ${y}`
            }
          )
        )
      const rest = await places()
      await page.mouse.move(words.x + 40, words.y + 10)
      await page.waitForTimeout(300)
      const [title, intro, piece] = await places()
      assert.deepEqual([title, intro], rest.slice(0, 2))
      assert.notEqual(piece, rest[2])
      // Its light moves on screen only.
      await lights("running")
      await page.locator("#third").evaluate((node) => node.scrollIntoView({ behavior: "instant" }))
      await lights("paused")
      for (const layout of ["dashboard", "explainer"])
        assert.match(
          await page.evaluate((layout) => {
            try {
              Atelier.notebook({ title: "Other", layout, ornament: "silo" })
            } catch (error) {
              return error.message
            }
          }, layout),
          /opens the default layout/
        )
      assert.equal(await page.locator("h1").count(), 1)
      await close()
    })(),
    (async () => {
      const { page, close } = await open("opening", { ...desktop, reducedMotion: "reduce" })
      assert.equal(await page.evaluate(() => document.getAnimations().length), 0)
      await close()
    })(),
    ...[320, 390, 700].map(async (width) => {
      const { page, box, close } = await open("opening", phone(width))
      // How near a line of text comes to the object's centre, in radii of the object.
      const near = await page.evaluate(() => {
        const object = document.querySelector(".at-opening .at-ornament").getBoundingClientRect()
        const [x, y] = [object.x + object.width / 2, object.y + object.height / 2]
        const range = document.createRange()
        const lines = [...document.querySelectorAll(".at-opening-words > *")].flatMap((node) => {
          range.selectNodeContents(node.firstChild)
          return [...range.getClientRects()]
        })
        const gap = ({ left, right, top, bottom }) =>
          Math.hypot(Math.max(left - x, x - right, 0), Math.max(top - y, y - bottom, 0))
        return Math.min(...lines.map(gap)) / (object.width / 2)
      })
      assert.ok(near > 1.15, `At ${width}px a word comes ${near} radii from the object`)
      const [words, tools, section] = await Promise.all(
        [".at-opening-words", ".at-opening .at-toolbar", "#first"].map(box)
      )
      assert.ok(words.y + words.height <= tools.y && tools.y + tools.height <= section.y)
      // The list of sections reaches the top of the screen, and a tap in it moves the page.
      const sections = page.getByRole("button", { name: "Sections", exact: true })
      await sections.tap()
      await page.waitForFunction(
        () => document.querySelector(".at-nav").getBoundingClientRect().top === 0
      )
      const [button, link] = await Promise.all([sections.boundingBox(), box(".at-nav a")])
      assert.ok(button.y + button.height <= link.y)
      await page.locator('.at-nav a[href="#second"]').tap()
      assert.equal(await page.locator(".at-nav").isVisible(), false)
      await page.waitForFunction(() => {
        const { top } = document.getElementById("second").getBoundingClientRect()
        return top >= 0 && top < 200
      })
      await close()
    }),
    (async () => {
      const { page, close } = await open("single", phone(390))
      assert.equal(await page.getByRole("button", { name: "Sections" }).count(), 0)
      assert.equal(await page.locator(".at-opening .at-ornament-piece").count(), 2)
      await close()
    })(),
    (async () => {
      const { page, close } = await open("plain", desktop)
      assert.equal(await page.locator(".at-top h1").count(), 1)
      assert.equal(await page.locator(".at-top .at-toolbar").count(), 1)
      assert.equal(await page.locator(".at-opening").count(), 0)
      await close()
    })(),
  ])
  console.log("Openings pass")
} finally {
  await browser.close()
}
