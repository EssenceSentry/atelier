// Writes the picture sheets and the reference agents choose an object or a scene from.
// Run it after adding or changing one: node scripts/sheets.mjs
import { readFile, writeFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { chromium } from "playwright"
import { scenes } from "../src/scenes.js"
import { families } from "./ornaments/scenes.js"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const skill = path.resolve(root, "../../skills/atelier-artifacts")
const subjects = Object.entries(families).map(([subject, family]) => ({
  file: `objects-${subject}`,
  folder: "ornaments",
  title: family.title,
  entries: family.scenes,
}))
const sheets = [{ file: "scenes", folder: "scenes", entries: scenes }, ...subjects]
const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1300, height: 200 } })
  for (const { file, folder, entries } of sheets) {
    const cards = await Promise.all(
      Object.keys(entries).map(async (name) => {
        const image = (await readFile(path.join(root, folder, `${name}.webp`))).toString("base64")
        return `<figure><img src="data:image/webp;base64,${image}"><figcaption>${name}</figcaption></figure>`
      })
    )
    await page.setContent(`<!doctype html><style>
      body { margin: 0; padding: 24px; display: grid; gap: 14px; background: white;
        grid-template-columns: repeat(5, 1fr); font: 600 21px system-ui; }
      figure { margin: 0; padding: 14px 14px 18px; text-align: center; border-radius: 18px;
        background: whitesmoke; }
      img { width: 100%; display: block; margin-bottom: 8px; }
    </style>${cards.join("")}`)
    await page.waitForFunction(() => [...document.images].every((image) => image.complete))
    const shot = (await page.screenshot({ fullPage: true })).toString("base64")
    // Playwright writes PNG and JPEG. The page itself can write WebP.
    const webp = await page.evaluate(async (source) => {
      const image = new Image()
      image.src = `data:image/png;base64,${source}`
      await image.decode()
      const canvas = document.createElement("canvas")
      canvas.width = image.width
      canvas.height = image.height
      canvas.getContext("2d").drawImage(image, 0, 0)
      return canvas.toDataURL("image/webp", 0.86).split(",")[1]
    }, shot)
    await writeFile(path.join(skill, `assets/${file}.webp`), Buffer.from(webp, "base64"))
  }
} finally {
  await browser.close()
}
const list = (entries) =>
  Object.entries(entries)
    .map(
      ([name, { about, moves }]) =>
        `| ${[`\`${name}\``, about, moves].filter(Boolean).join(" | ")} |`
    )
    .join("\n")
await writeFile(
  path.join(skill, "references/objects.md"),
  `<!-- Written by packages/artifacts/scripts/sheets.mjs. Edit the \`about\` and \`moves\` lines it reads. -->

# Ready-made 3D scenes and objects

Name one and it works: the packer embeds only what a page names. They share one
light and one set of colours, so any of them sit well together. Choose by what the
section says, and don't use one twice on a page. To find one, search this page for a
word from the section, such as \`forecast\` or \`approval\`, and look at the candidates
on their picture sheet.

## Live scenes for a cover

[Picture sheet](../assets/scenes.webp). Each one moves slowly and leans toward the
pointer. Use \`cell({cover: true, artwork: "layers", …})\`, or \`Atelier.artwork(host, "layers")\`
anywhere else.

| Scene | What it shows, and what it suits |
|---|---|
${list(scenes)}

## Objects for a section, a figure or a cover

There are ${subjects.reduce((sum, { entries }) => sum + Object.keys(entries).length, 0)}, by subject. Each one moves in its own way, leans toward the pointer,
floats over its shadow and is lit again for dark surfaces. Where it can't be drawn live, a
still takes its place. Use \`cell({ornament: "coil", …})\` for a section's corner, an
\`ornament\` on a featured metric, or a group such as \`["gyro", "beads", "pebbles"]\`, whose
first name is the largest.

${subjects
  .map(
    ({ file, title, entries }) => `### ${title}

[Picture sheet](../assets/${file}.webp).

| Object | What it shows, and what it suits | How it moves |
|---|---|---|
${list(entries)}
`
  )
  .join("\n")}`
)
console.log(`Wrote ${sheets.length} sheets and references/objects.md`)
