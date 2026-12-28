#!/usr/bin/env node
/* Checks the moving objects against a built release:

     node scripts/check-ornaments.mjs [name,name] [--out=<dir>]
       [--scene=<file> [--stills=<dir>]]

   Each object is drawn through its loop, upright and leaning as far as the pointer can
   turn it. It has to stay inside its picture and its bound, start as its still, move
   without a jump, end where it began and keep its light when small. A packed page then
   shows that objects come alive in view, and that the stills stay when they can't.
   `--out` keeps a strip of each loop to look at. `--scene` checks the objects of one
   page, which render.mjs takes too, and compares them with their stills once there are
   some. Uses the graphics chip on a Mac and software elsewhere. */
import assert from "node:assert/strict"
import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { chromium } from "playwright"
import { settings, shapes } from "../src/ornaments.glsl.js"
import { pack } from "./pack.mjs"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const release = path.resolve(process.env.ATELIER_RELEASE || path.join(root, "dist/0.1.0"))
const args = process.argv.slice(2)
const option = (name) => args.find((arg) => arg.startsWith(`--${name}=`))?.slice(name.length + 3)
const own = option("scene")
const { scenes } = await import(
  pathToFileURL(own ? path.resolve(own) : path.join(root, "scripts/ornaments/scenes.js")).href
)
const stills = option("stills") ?? (own ? undefined : path.join(root, "ornaments"))
const names = args.find((arg) => !arg.startsWith("--"))?.split(",") ?? Object.keys(scenes)
const out = option("out")
if (out) await mkdir(out, { recursive: true })
const gpu =
  process.platform === "darwin"
    ? ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"]
    : ["--enable-unsafe-swiftshader"]
const browser = await chromium.launch({ args: gpu })
const failures = []
try {
  // Four pages share the work. One would leave the graphics chip idle most of the time.
  const queue = [...names]
  const work = async () => {
    const page = await browser.newPage()
    await page.addScriptTag({ content: await readFile(path.join(release, "core.js"), "utf8") })
    for (let name = queue.shift(); name; name = queue.shift()) {
      const { about, moves, ...live } = scenes[name]
      if (!moves) failures.push(`${name}: say how it moves in \`moves\``)
      const still = async (suffix) =>
        stills &&
        `data:image/webp;base64,${(await readFile(path.join(stills, `${name}${suffix}.webp`))).toString("base64")}`
      const found = await page.evaluate(measure, {
        name,
        live,
        cut: await page.evaluate(beyond, { ...live, ...settings(live), shapes }),
        day: await still(""),
        night: await still("-night"),
        shade: await still("-shade"),
        strip: Boolean(out),
      })
      const { strip, ...numbers } = found
      if (strip) await writeFile(path.join(out, `${name}.png`), Buffer.from(strip, "base64"))
      // Differences run from 0 to 255 and are averaged over the picture. `cut` is how far
      // something reaches past the bound. `small` was at most 13 for sound objects and at
      // least 16 for faulty ones on a Mac's graphics chip. Software may draw it otherwise.
      for (const [problem, wrong] of [
        ["touches its picture's border. Shrink it or its motion", numbers.border > 3],
        ["reaches outside `bound`, which cuts it open. Raise it", numbers.cut > 0],
        [
          "doesn't start as its still. Render it again",
          numbers.start > 0.9 || numbers.day > 10 || numbers.night > 10,
        ],
        [
          "casts another shadow than its still. `LIMIT` is what shortens a step",
          numbers.shadow > 6,
        ],
        ["hardly moves", numbers.moves < 1.5],
        ["jumps. move(t) has to be continuous", numbers.jump > 0.8],
        ["doesn't end where it began", numbers.seam > 0.8],
        ["changes its light when it is small. Look at its thin parts", numbers.small > 15],
      ])
        if (wrong) failures.push(`${name}: ${problem}`)
      console.log(
        name.padEnd(9),
        Object.entries(numbers)
          .map(
            ([key, value]) => `${key} ${value.toFixed(value < 10 ? (key === "cut" ? 2 : 1) : 0)}`
          )
          .join("  ")
      )
    }
    await page.close()
  }
  await Promise.all([work(), work(), work(), work()])
  assert.deepEqual(failures, [])
  if (!own) await onThePage()
  console.log("Objects pass")
} finally {
  await browser.close()
}

/** Runs in the page. Rays start on a sphere of radius `bound`, so what is solid there is
 * drawn cut open. Looks in every direction, through the loop, and tells how far it reaches. */
function beyond({ glsl, bound, shapes }) {
  const [width, height, steps] = [384, 192, 60]
  const canvas = Object.assign(document.createElement("canvas"), { width, height })
  const gl = canvas.getContext("webgl2")
  const program = gl.createProgram()
  for (const [type, source] of [
    [
      gl.VERTEX_SHADER,
      `void main() {
  gl_Position = vec4(vec2(gl_VertexID % 2, gl_VertexID / 2)*4. - 1., 0, 1);
}`,
    ],
    [
      gl.FRAGMENT_SHADER,
      `precision highp float;
precision highp int;
uniform float phase, bound;
uniform int zero;
out vec4 pixel;
${shapes}
${glsl}
void main() {
  move(phase);
  vec2 a = gl_FragCoord.xy/vec2(${width}, ${height})*vec2(TAU, PI);
  vec3 d = vec3(sin(a.y)*cos(a.x), cos(a.y), sin(a.y)*sin(a.x));
  int far = 0;
  for (int i = zero; i < 60; i++) if (scene(d*(bound + float(i)*.01)).x < 0.) far = i + 1;
  pixel = vec4(float(far)/255.);
}`,
    ],
  ]) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, `#version 300 es\n${source}`)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw new Error(gl.getProgramInfoLog(program))
  // biome-ignore lint/correctness/useHookAtTopLevel: a WebGL call, not a React hook.
  gl.useProgram(program)
  gl.viewport(0, 0, width, height)
  gl.uniform1f(gl.getUniformLocation(program, "bound"), bound)
  const data = new Uint8Array(width * height * 4)
  let far = 0
  for (let i = 0; i < steps; i++) {
    gl.uniform1f(gl.getUniformLocation(program, "phase"), i / steps)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, data)
    far = data.reduce((most, value) => Math.max(most, value), far)
  }
  gl.getExtension("WEBGL_lose_context")?.loseContext()
  return far / 100
}

/** Runs in the page. Draws an object at many moments and compares the pictures. */
async function measure({ name, live, cut, day, night, shade, strip }) {
  const A = window.Atelier
  A.addOrnaments({ [name]: { live } })
  const scratch = document.createElement("canvas")
  const context = scratch.getContext("2d", { willReadFrequently: true })
  const read = (picture, size) => {
    scratch.width = scratch.height = size
    context.imageSmoothingQuality = "high"
    context.drawImage(picture, 0, 0, size, size)
    return context.getImageData(0, 0, size, size).data
  }
  const shot = async (at, size = 160, options = {}) =>
    read(await A.ornamentFrame(name, { at, size, ...options }), size)
  // Colours are compared as they land on a card, so clear pixels don't count.
  const differ = (a, b, card = 255) => {
    let sum = 0
    for (let i = 0; i < a.length; i += 4)
      for (let k = 0; k < 3; k++)
        sum += Math.abs(
          (a[i + k] * a[i + 3] + card * (255 - a[i + 3])) / 255 -
            (b[i + k] * b[i + 3] + card * (255 - b[i + 3])) / 255
        )
    return sum / (a.length / 4) / 3
  }
  const result = { border: 0, cut }
  const leans = [0, [0.34, 0.3], [-0.34, 0.3], [0.34, -0.3], [-0.34, -0.3]]
  for (let i = 0; i < 20; i++)
    for (const lean of leans) {
      const size = 160
      const picture = await shot(i / 20, size, lean ? { lean } : {})
      for (let y = 0; y < size; y++)
        for (let x = 0; x < size; x++)
          if (!x || !y || x === size - 1 || y === size - 1)
            result.border = Math.max(result.border, picture[(y * size + x) * 4 + 3])
    }
  const load = async (source, size = 320) => {
    const image = new Image()
    image.src = source
    await image.decode()
    return read(image, size)
  }
  if (day) {
    const still = await load(day)
    result.day = differ(still, await shot(0, 320, { frame: 1 }))
    result.night = differ(await load(night), await shot(0, 320, { frame: 1, night: true }), 30)
    // It has to look like the start of the loop, more than like the rest of it.
    const others = []
    for (let i = 1; i < 10; i++) others.push(differ(still, await shot(i / 10, 320, { frame: 1 })))
    result.start = result.day / others.sort((a, b) => a - b)[4]
    result.shadow = differ(await load(shade, 160), await shot(0, 160, { shadow: true }))
  }
  const rest = await shot(0)
  result.moves = 0
  let widest = 0
  let from = 0
  let before = rest
  const steps = 200
  for (let i = 1; i <= steps; i++) {
    const now = await shot(Math.min(i / steps, 0.99999))
    result.moves = Math.max(result.moves, differ(rest, now))
    const step = differ(before, now)
    if (step > widest) [widest, from] = [step, (i - 1) / steps]
    before = now
  }
  result.seam = differ(rest, before)
  // Halve the busiest step again and again. A real jump stays as large, a move doesn't.
  let length = 1 / steps
  for (let i = 0; i < 11; i++) {
    length /= 2
    const [a, b, c] = [
      await shot(from),
      await shot(from + length),
      await shot(Math.min(from + 2 * length, 0.99999)),
    ]
    const [first, second] = [differ(a, b), differ(b, c)]
    if (second > first) from += length
    result.jump = Math.max(first, second)
  }
  // A small picture is a large one with fewer rays. One that ends inside a thin wall
  // instead of on its face lights the wrong side.
  const change = (a, b, card) => {
    let [sum, solid] = [0, 0]
    const light = (data, i) =>
      (((data[i] + data[i + 1] + data[i + 2]) / 3 - card) * data[i + 3]) / 255
    for (let i = 0; i < a.length; i += 4) {
      if (Math.max(a[i + 3], b[i + 3]) > 20) solid++
      sum += light(a, i) - light(b, i)
    }
    return Math.abs(sum) / solid
  }
  result.small = 0
  for (const at of [0, 0.3, 0.6, 0.85])
    for (const night of [false, true]) {
      const large = read(await A.ornamentFrame(name, { at, size: 384, night }), 48)
      const small = await shot(at, 48, { night })
      result.small = Math.max(result.small, change(small, large, night ? 30 : 255))
    }
  if (strip) {
    scratch.width = 8 * 220
    scratch.height = 440
    for (const [row, dark] of [false, true].entries()) {
      context.fillStyle = dark ? "rgb(38 33 40)" : "white"
      context.fillRect(0, row * 220, scratch.width, 220)
      for (let i = 0; i < 8; i++)
        context.drawImage(
          await A.ornamentFrame(name, { at: i / 8, size: 440, night: dark }),
          i * 220,
          row * 220,
          220,
          220
        )
    }
    result.strip = scratch.toDataURL("image/png").split(",")[1]
  }
  return result
}

/** Objects on a packed page: alive in view, and stills whenever they can't be. */
async function onThePage() {
  const file = path.join(await mkdtemp(path.join(tmpdir(), "ornaments-")), "page.html")
  await pack(path.join(root, "recipes/explainer/artifact.json"), file)
  const visit = async (options, prepare) => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, ...options })
    page.setDefaultTimeout(8000)
    const errors = []
    page.on("pageerror", (error) => errors.push(error.message))
    if (prepare) await page.addInitScript(prepare)
    await page.goto(pathToFileURL(file).href)
    await page.waitForFunction(() => document.documentElement.dataset.artifactReady === "true")
    const show = (id) =>
      page.evaluate(
        (id) =>
          document.getElementById(id).scrollIntoView({ block: "center", behavior: "instant" }),
        id
      )
    await show("evidence")
    return { page, errors, show }
  }
  const piece = "#evidence .at-ornament-piece"
  const stills = async (page) => {
    await page.waitForTimeout(600)
    assert.equal(await page.locator(`${piece}[data-live]`).count(), 0)
    assert.equal(
      await page
        .locator(`${piece} img[data-light="day"]`)
        .evaluate((n) => getComputedStyle(n).opacity),
      "1"
    )
  }
  const picture = (page) =>
    page.locator(`${piece} [data-part="object"] > canvas`).evaluate((n) => n.toDataURL())

  if (process.platform === "darwin") {
    // A phone draws the smallest pictures. Each has to reach as high as its still.
    const phone = await visit({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 })
    await phone.page.locator(`${piece}[data-live]`).waitFor()
    const [still, live] = await phone.page.locator(piece).evaluate((node) =>
      ['img[data-light="day"]', '[data-part="object"] > canvas'].map((part) => {
        const canvas = document.createElement("canvas")
        const picture = node.querySelector(part)
        const { top } = node.getBoundingClientRect()
        const box = picture.getBoundingClientRect()
        canvas.width = canvas.height = 100
        const context = canvas.getContext("2d")
        context.drawImage(picture, 0, 0, 100, 100)
        const { data } = context.getImageData(0, 0, 100, 100)
        const row = Math.floor(data.findIndex((value, i) => i % 4 === 3 && value > 128) / 400)
        return (box.top - top + (row / 100) * box.height) / node.offsetHeight
      })
    )
    assert.ok(live - still < 0.12, `On a phone an object starts at ${live}, its still at ${still}`)
    assert.deepEqual(phone.errors, [])
    await phone.page.close()

    const { page, errors, show } = await visit({}, () => {
      const original = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
        const context = original.call(this, kind, ...rest)
        if (kind === "webgl2") window.drawing = context
        return context
      }
    })
    const alive = page.locator(`${piece}[data-live]`)
    await alive.waitFor()
    // It moves by itself, though a loop may open with a rest.
    const first = await picture(page)
    let moved = false
    for (let i = 0; i < 20 && !moved; i++) {
      await page.waitForTimeout(200)
      moved = (await picture(page)) !== first
    }
    assert.ok(moved, "The object doesn't move")
    // A new theme relights it before the next frame, so nothing flashes.
    const relit = await page.evaluate(async (piece) => {
      const canvas = document.querySelector(`${piece} [data-part="object"] > canvas`)
      const light = () => {
        const { data } = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height)
        return data.reduce((sum, value, i) => sum + (i % 4 < 3 ? value : 0), 0)
      }
      const day = light()
      document.documentElement.dataset.theme = "dark"
      await Promise.resolve()
      return light() / day
    }, piece)
    assert.ok(relit < 0.99, `Dark mode left the object's light at ${relit}`)
    // Off screen nothing is drawn.
    await show("overview")
    await page.waitForTimeout(200)
    const away = await picture(page)
    await page.waitForTimeout(400)
    assert.ok((await picture(page)) === away, "The object is still drawn off screen")
    // Losing the graphics chip brings the still back, and then a new start.
    await show("evidence")
    await page.evaluate(() => window.drawing.getExtension("WEBGL_lose_context").loseContext())
    await page.waitForFunction((piece) => !("live" in document.querySelector(piece).dataset), piece)
    await alive.waitFor()
    assert.deepEqual(errors, [])
    await page.close()
  }
  for (const [options, prepare] of [
    [{ reducedMotion: "reduce" }],
    [
      {},
      () => {
        const original = HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
          return kind === "webgl2" ? null : original.call(this, kind, ...rest)
        }
      },
    ],
  ]) {
    const { page, errors } = await visit(options, prepare)
    await stills(page)
    assert.deepEqual(errors, [])
    await page.close()
  }
}
