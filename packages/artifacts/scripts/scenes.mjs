// Renders the still a live scene shows to viewers without WebGL.
// Usage: node scripts/scenes.mjs [name…]   (writes scenes/<name>.webp)
import { mkdir, readFile, writeFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { chromium } from "playwright"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const out = path.join(root, "scenes")
const asModule = async (file) =>
  `data:text/javascript;base64,${(await readFile(path.resolve(root, file))).toString("base64")}`
const browser = await chromium.launch({
  args: process.platform === "darwin" ? ["--use-angle=metal"] : [],
})
try {
  const page = await browser.newPage({ colorScheme: "light" })
  const stills = await page.evaluate(
    async ([art, list, only]) => {
      const { sculpture } = await import(art)
      const { scenes } = await import(list)
      const unknown = only.filter((name) => !scenes[name])
      if (unknown.length) throw new Error(`Unknown scene: ${unknown.join(", ")}`)
      const stills = {}
      for (const name of only.length ? only : Object.keys(scenes)) {
        const canvas = document.body.appendChild(document.createElement("canvas"))
        canvas.style.width = "420px"
        const scene = sculpture(canvas, scenes[name])
        if (!scene) throw new Error(`Couldn't draw "${name}": is WebGL available?`)
        scene.draw(0, 0, 0)
        stills[name] = canvas.toDataURL("image/webp", 0.9).split(",")[1]
        scene.destroy()
        canvas.remove()
      }
      return stills
    },
    [
      await asModule("../../skills/atelier-artifacts/assets/page-art.js"),
      await asModule("src/scenes.js"),
      process.argv.slice(2),
    ]
  )
  await mkdir(out, { recursive: true })
  for (const [name, still] of Object.entries(stills)) {
    const bytes = Buffer.from(still, "base64")
    await writeFile(path.join(out, `${name}.webp`), bytes)
    console.log(`${name}: ${Math.round(bytes.length / 1024)} KB`)
  }
} finally {
  await browser.close()
}
