// Small 3D objects in the cover's material. Each starts as a path-traced still. A live
// drawing takes over when it can, and then the object moves and leans to the pointer.
// The packer embeds the ones a recipe names. scripts/ornaments/ holds and renders them.
import { isNight } from "../../../skills/atelier-artifacts/assets/page-art.js"
import { easel } from "./ornament-live.js"
import { LIVE_FRAME } from "./ornaments.glsl.js"

const library = new Map()

/** Called by the packed page with {name: {day, night, shade, live}}: three data URLs and
 * the object's own shader. Without `live` an object stays a still. */
export function addOrnaments(entries) {
  for (const [name, entry] of Object.entries(entries)) library.set(name, entry)
}

const find = (name) => {
  const entry = library.get(name)
  if (!entry)
    throw new Error(`Ornament "${name}" isn't packed. Name it with a string literal and repack.`)
  return entry
}

/** One object, or a small group whose first name is the largest. Decorative. */
export function ornament(names, { size } = {}) {
  const group = [names].flat()
  const root = document.createElement("span")
  root.className = "at-ornament"
  root.setAttribute("aria-hidden", "true")
  if (group.length > 1) root.dataset.count = group.length
  if (size) root.style.setProperty("--at-ornament", size)
  for (const name of group) {
    const entry = find(name)
    const piece = root.appendChild(document.createElement("span"))
    piece.className = "at-ornament-piece"
    // The object and its shadow are separate layers, so one can lift off the other.
    // The two lightings share a layer, since only one of them ever shows.
    for (const [part, stills] of [
      ["shade", ["shade"]],
      ["object", ["day", "night"]],
    ]) {
      const layer = piece.appendChild(document.createElement("span"))
      layer.dataset.part = part
      for (const still of stills) {
        const image = layer.appendChild(document.createElement("img"))
        image.dataset.light = still
        image.alt = ""
        image.draggable = false
        image.decoding = "async"
        image.src = entry[still]
      }
    }
    if (entry.live) watch(piece, name, entry.live)
  }
  return root
}

/** Layers for parallax(): nearer pieces travel further, shadows go the other way. */
export function ornamentLayers(root) {
  return [...root.children].flatMap((piece, i) =>
    [...piece.children].map((node) => ({
      node,
      depth: node.dataset.part === "shade" ? -5 - 3 * i : 9 + 7 * i,
    }))
  )
}

/* What drawing may cost the graphics chip. A frame of one object takes FULL milliseconds
   at most: above that it is drawn smaller, and above MOST the still stays. All of them
   together get SHARE of the chip's time. A page full of them draws each one smaller, then
   less often, and at last only moves the ones nearest the pointer. */
const FULL = 5
const MOST = 12
const SHARE = 0.36
const SMALL = 0.56
const PACE = 31
const SLOW = 64

let stage

/** Hands an object to the stage, which draws the ones near the screen. */
function watch(node, name, scene) {
  stage ??= createStage()
  stage?.add(node, { node, name, scene, turn: 0, speed: 0, lean: [0, 0], last: 0, tries: 0 })
}

function createStage() {
  if (typeof IntersectionObserver === "undefined") return null
  const reduced = matchMedia("(prefers-reduced-motion: reduce)")
  const pieces = new WeakMap()
  const near = new Set()
  const costs = new Map()
  let studio
  let losses = 0
  let frame = 0
  let pointer = null
  // The object whose first picture is on its way, and until when the next one waits.
  let first = null
  let quiet = 0

  const observer = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (isIntersecting) near.add(pieces.get(target))
        else near.delete(pieces.get(target))
      }
      wake()
    },
    { rootMargin: "40% 0px" }
  )
  /** Brings every still back. */
  function rest() {
    first = null
    for (const node of document.querySelectorAll(".at-ornament-piece[data-live]")) {
      const piece = pieces.get(node)
      delete node.dataset.live
      piece.turn = piece.speed = 0
      piece.lean = [0, 0]
    }
  }
  function wake() {
    if (!frame && near.size && !reduced.matches) frame = requestAnimationFrame(tick)
  }
  function open() {
    if (studio || studio === null) return
    studio = losses < 3 ? easel() : null
    studio?.canvas.addEventListener("webglcontextlost", () => {
      losses++
      studio = undefined
      costs.clear()
      rest()
    })
  }
  // A shadow is soft, so a few pixels do.
  const shadow = (size) => Math.max(48, Math.min(112, Math.round(size / 4)))
  const pixels = (piece) =>
    Math.round(Math.min(640, piece.node.offsetWidth * Math.min(devicePixelRatio, 2)) * LIVE_FRAME)

  /** The time a frame of this size takes, or Infinity on a chip too slow to find out. */
  function measure(name, size) {
    for (const smaller of [96, 192])
      if (smaller < size && studio.time(name, { size: smaller }) > 24) return Infinity
    const twice = (options) => Math.min(studio.time(name, options), studio.time(name, options))
    return twice({ size }) + twice({ size: shadow(size), shadow: true }) / 2
  }
  /** Gets objects ready one at a time while their stills show, the nearest first. Their
   * first picture makes the driver compile for a tenth of a second, and nothing on the
   * page moves meanwhile. So that waits until nobody is scrolling. */
  function prepare(waiting, now) {
    if (first) {
      if (!studio.drawn(first)) return
      first = null
      quiet = Math.max(quiet, now + 50)
    }
    const next = waiting.slice(0, 3).filter(({ piece }) => studio.ready(piece.name, piece.scene))
    if (!next.length || now < quiet) return
    const { piece } = next[0]
    if (costs.has(piece.name)) return start(piece, now)
    costs.set(piece.name, Infinity)
    first = studio.begin(piece.name)
  }
  /** Finds out what this machine can afford, and lets the object move. */
  function start(piece, now) {
    const { node, name } = piece
    const size = pixels(piece)
    if (!size) return
    let cost = costs.get(name)
    if (cost * size ** 2 * SMALL ** 2 > MOST) {
      // Other work can only slow a drawing down, so the quickest try is the true one.
      cost = Math.min(cost, measure(name, size) / size ** 2)
      costs.set(name, cost)
    }
    piece.full = cost * size ** 2
    piece.best = Math.min(1, Math.max(SMALL, Math.sqrt(FULL / piece.full)))
    if (piece.full * piece.best ** 2 > MOST) {
      piece.last = now + 1500
      piece.tries++
      if (piece.tries < 4) return
      near.delete(piece)
      observer.unobserve(node)
      return
    }
    piece.last = now
    piece.studio = studio
  }
  /** Divides the chip's time between the objects on screen, the nearest first. */
  function divide(moving) {
    const least = ({ piece }) => piece.full * Math.min(piece.best, SMALL) ** 2
    let spent = 0
    const kept = moving.filter((item, i) => {
      spent += least(item) / SLOW
      return !i || spent < SHARE
    })
    let load = 0
    for (const { piece } of kept) load += (piece.full * piece.best ** 2) / PACE
    const smaller = Math.sqrt(Math.min(1, SHARE / load))
    load = 0
    for (const { piece, over } of kept) {
      // The one under the pointer keeps its full size.
      piece.scale = over ? piece.best : Math.max(piece.best * smaller, Math.min(piece.best, SMALL))
      piece.spent = piece.full * piece.scale ** 2
      load += piece.spent / PACE
    }
    // With plenty to spare they run at 60 frames a second.
    const pace = load < SHARE / 4 ? PACE / 2 : PACE * Math.max(1, load / SHARE)
    return kept.map(({ piece, box }) => ({ piece, box, pace: pace - 1 }))
  }
  /** Turns an object towards the pointer while that is over its section. */
  function follow(piece, box, step) {
    piece.host ??=
      piece.node.closest(".at-cell, .at-opening") ?? piece.node.parentElement.parentElement
    const aim = [0, 0]
    if (pointer) {
      const host = piece.host.getBoundingClientRect()
      const [x, y] = pointer
      if (x >= host.left && x <= host.right && y >= host.top && y <= host.bottom) {
        aim[0] = 0.34 * Math.tanh((1.6 * (x - box.left)) / box.width - 0.8)
        aim[1] = 0.3 * Math.tanh((1.6 * (y - box.top)) / box.height - 0.8)
      }
    }
    const near = 1 - 0.91 ** (step / 32)
    piece.lean = piece.lean.map((value, i) => value + (aim[i] - value) * near)
  }
  function paint(piece) {
    const { node, name, turn: at, lean } = piece
    const night = isNight(node)
    const size = Math.round(pixels(piece) * piece.scale)
    if (!size) return
    const copy = (layer, options) => {
      const canvas =
        layer.querySelector("canvas") ?? layer.appendChild(document.createElement("canvas"))
      if (canvas.width !== options.size) canvas.width = canvas.height = options.size
      const context = canvas.getContext("2d")
      context.globalCompositeOperation = "copy"
      context.drawImage(...studio.draw(name, options), 0, 0, options.size, options.size)
    }
    const [shade, object] = node.children
    copy(object, { size, at, lean, night })
    // Half the frames are enough for it, too.
    piece.odd = !piece.odd
    if (piece.odd) copy(shade, { size: shadow(size), at, lean, shadow: true })
    node.dataset.live = ""
  }
  /** The objects near the screen, the one under the pointer first and then the nearest
   * to it, or to the middle of the screen. */
  function survey() {
    const [x, y] = pointer ?? [innerWidth / 2, innerHeight / 2]
    return [...near]
      .map((piece) => {
        const box = piece.node.getBoundingClientRect()
        const [across, down] = [
          Math.max(box.left - x, 0, x - box.right),
          Math.max(box.top - y, 0, y - box.bottom),
        ]
        const away = Math.max(-box.bottom, 0, box.top - innerHeight)
        const far = Math.hypot(across, down) + (away && 1e4 + away)
        return { piece, box, far, away, over: Boolean(pointer) && !far }
      })
      .filter(({ box }) => box.width)
      .sort((a, b) => a.far - b.far)
  }
  function tick(now) {
    frame = 0
    if (reduced.matches) return
    open()
    if (!studio) {
      if (studio === null) near.clear()
      return
    }
    const all = survey()
    const isReady = ({ piece }) => piece.studio === studio
    prepare(
      all.filter((item) => !isReady(item) && now >= item.piece.last),
      now
    )
    const due = divide(all.filter((item) => isReady(item) && !item.away))
      .filter(({ piece, pace }) => now - piece.last >= pace)
      .sort((a, b) => a.piece.last - b.piece.last)
    // One frame doesn't draw them all. The ones left over go first in the next.
    let left = FULL
    for (const { piece, box } of due) {
      if (left <= 0) break
      left -= piece.spent
      const step = Math.min(now - piece.last, 100)
      piece.last = now
      piece.speed = Math.min(1, piece.speed + step / 1200)
      piece.turn = (piece.turn + (step / 1000 / piece.scene.every) * piece.speed) % 1
      follow(piece, box, step)
      paint(piece)
    }
    wake()
  }
  const relight = () => {
    for (const piece of near) if ("live" in piece.node.dataset) paint(piece)
  }
  const point = (event) => {
    pointer = event.pointerType === "touch" ? null : [event.clientX, event.clientY]
  }
  addEventListener("pointermove", point, { passive: true, capture: true })
  const still = () => {
    quiet = performance.now() + 180
  }
  addEventListener("scroll", still, { passive: true, capture: true })
  document.documentElement.addEventListener("pointerleave", () => {
    pointer = null
  })
  new MutationObserver(relight).observe(document.documentElement, {
    attributeFilter: ["data-theme"],
  })
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", relight)
  reduced.addEventListener("change", () => (reduced.matches ? rest() : wake()))
  return {
    add(node, piece) {
      pieces.set(node, piece)
      observer.observe(node)
    },
  }
}

let frames

/** One moment of an object's loop on a new canvas, for a check or a catalogue. `at` runs
 * from 0 to 1, `lean` turns it by [across, down] radians, and a `frame` of 1 shows as much
 * as the still. */
export async function ornamentFrame(name, { size = 480, ...options } = {}) {
  const { live } = find(name)
  if (!live) throw new Error(`Ornament "${name}" is a still`)
  frames ??= easel(true)
  if (!frames) throw new Error("This browser has no WebGL 2")
  while (!frames.ready(name, live)) await new Promise((resolve) => setTimeout(resolve, 8))
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = size
  canvas.getContext("2d").drawImage(...frames.draw(name, { size, ...options }), 0, 0, size, size)
  return canvas
}
