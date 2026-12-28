#!/usr/bin/env node
/* Renders the ornaments on a GPU. Each becomes three pictures: `<name>.webp`
   for a light card, `<name>-night.webp` for a dark one and the shadow,
   `<name>-shade.webp`:

     node packages/artifacts/scripts/ornaments/render.mjs [--only coil,stack]
       [--part day|night|shade] [--size 480] [--samples 800] [--out <dir>]
       [--scene my-scene.js]

   A page shows them until the live drawing takes over, so 480 pixels are enough.
   A `--scene` file exports `scenes` like scenes.js, for an object that belongs
   to one page. Needs Playwright's Chromium. */
import { mkdir, writeFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { chromium } from "playwright"
import { pose, SHADE_FRAME, settings } from "../../src/ornaments.glsl.js"
import { develop, prelude, tracer } from "./tracer.glsl.js"

const arg = (name, fallback) => {
  const at = process.argv.indexOf(`--${name}`)
  return at < 0 ? fallback : process.argv[at + 1]
}
const here = path.dirname(fileURLToPath(import.meta.url))
const { scenes } = await import(
  pathToFileURL(path.resolve(arg("scene", path.join(here, "scenes.js")))).href
)
const out = path.resolve(arg("out", path.join(here, "../../ornaments")))
const size = Number(arg("size", 480))
const samples = Number(arg("samples", 800))
const part = arg("part")
const names = arg("only", Object.keys(scenes).join(",")).split(",")
await mkdir(out, { recursive: true })

const browser = await chromium.launch({
  args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"],
})
const page = await browser.newPage()
page.on("console", (message) => console.log(message.text()))
for (const name of names) {
  const scene = scenes[name]
  if (!scene) throw new Error(`Unknown ornament: ${name}. Choose from ${Object.keys(scenes)}`)
  const start = performance.now()
  const shared = {
    fragment: `${prelude}\n${scene.glsl}\n${tracer}`,
    develop,
    pose: pose(scene.tilt),
    ...settings(scene),
  }
  const sizes = []
  const object = {
    size,
    samples,
    shadowOnly: 0,
    soften: 0,
    quality: 0.88,
  }
  for (const [kind, file, options] of [
    ["day", name, { ...object, night: 0 }],
    ["night", `${name}-night`, { ...object, night: 1 }],
    [
      "shade",
      `${name}-shade`,
      {
        size: Math.round(size / 3),
        samples: Math.round(samples / 2),
        zoom: shared.zoom * SHADE_FRAME,
        shadowOnly: 1,
        night: 0,
        soften: 1,
        quality: 0.8,
      },
    ],
  ]) {
    if (part && part !== kind) continue
    const url = await page.evaluate(render, { ...shared, ...options })
    const bytes = Buffer.from(url.split(",")[1], "base64")
    await writeFile(path.join(out, `${file}.webp`), bytes)
    sizes.push(`${(bytes.length / 1024).toFixed(0)} KB`)
  }
  console.log(`${name}: ${sizes.join(" + ")}, ${((performance.now() - start) / 1000).toFixed(1)} s`)
}
await browser.close()

/** Runs in the page: accumulates samples in float textures, then encodes. */
async function render(o) {
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = o.size
  const gl = canvas.getContext("webgl2", { premultipliedAlpha: true, preserveDrawingBuffer: true })
  for (const extension of ["EXT_color_buffer_float", "EXT_float_blend"])
    if (!gl.getExtension(extension)) throw new Error(`This GPU lacks ${extension}`)
  const program = (fragment) => {
    const p = gl.createProgram()
    for (const [type, source] of [
      [
        gl.VERTEX_SHADER,
        "#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID%2,gl_VertexID/2)*4.-1.;gl_Position=vec4(p,0,1);}",
      ],
      [gl.FRAGMENT_SHADER, fragment],
    ]) {
      const shader = gl.createShader(type)
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
        throw new Error(gl.getShaderInfoLog(shader))
      gl.attachShader(p, shader)
    }
    gl.linkProgram(p)
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p))
    return p
  }
  const wide = o.size * 2
  gl.bindFramebuffer(gl.FRAMEBUFFER, gl.createFramebuffer())
  const layers = ["light", "through", "gloss"]
  const textures = layers.map((_, i) => {
    const texture = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, wide, wide)
    // Float textures can't be filtered, so both filters have to be nearest.
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, texture, 0)
    return texture
  })
  gl.drawBuffers(layers.map((_, i) => gl.COLOR_ATTACHMENT0 + i))
  gl.viewport(0, 0, wide, wide)
  gl.clearColor(0, 0, 0, 0)
  gl.clear(gl.COLOR_BUFFER_BIT)
  const trace = program(o.fragment)
  // biome-ignore lint/correctness/useHookAtTopLevel: a WebGL call, not a React hook.
  gl.useProgram(trace)
  const at = (name) => gl.getUniformLocation(trace, name)
  gl.uniformMatrix3fv(at("pose"), false, o.pose)
  gl.uniform2f(at("size"), wide, wide)
  gl.uniform3fv(at("shift"), o.shift)
  gl.uniform1i(at("shadowOnly"), o.shadowOnly)
  for (const key of ["bound", "wall", "zoom", "night"]) gl.uniform1f(at(key), o[key])
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE)
  const pixel = new Float32Array(4)
  for (let i = 0; i < o.samples; i++) {
    gl.uniform1i(at("frame"), i)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    // Wait for the GPU now and then, so it never holds a long queue.
    if (i % 8 === 7) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, pixel)
  }
  gl.disable(gl.BLEND)
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  gl.viewport(0, 0, o.size, o.size)
  const finish = program(o.develop)
  // biome-ignore lint/correctness/useHookAtTopLevel: a WebGL call, not a React hook.
  gl.useProgram(finish)
  for (const [i, name] of layers.entries()) {
    gl.activeTexture(gl.TEXTURE0 + i)
    gl.bindTexture(gl.TEXTURE_2D, textures[i])
    gl.uniform1i(gl.getUniformLocation(finish, name), i)
  }
  for (const key of ["samples", "exposure", "shade", "soften", "size", "night"])
    gl.uniform1f(gl.getUniformLocation(finish, key), o[key])
  gl.drawArrays(gl.TRIANGLES, 0, 3)
  const url = canvas.toDataURL("image/webp", o.quality)
  gl.getExtension("WEBGL_lose_context")?.loseContext()
  return url
}
