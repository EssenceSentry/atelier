// Matching path commands let the browser interpolate the actual outline.
// Keep both endpoints valid for engines without SVG path transitions.
export function iconPaths(kind: MotionKind, on: boolean) {
  switch (kind) {
    case "theme":
      return [
        on
          ? "M14 3C8 1.7 3 6.5 3 12C3 17 7 21 12 21C16.6 21 20 18 21 14C14.8 16.5 10.6 9.4 14 3Z"
          : "M12 7C9.2 7 7 9.2 7 12C7 14.8 9.2 17 12 17C14.8 17 17 14.8 17 12C17 9.2 14.8 7 12 7Z",
        "M12 1.5V4M12 20V22.5M1.5 12H4M20 12H22.5M4.6 4.6L6.35 6.35M17.65 17.65L19.4 19.4M4.6 19.4L6.35 17.65M17.65 6.35L19.4 4.6",
        "M19 2V8M16 5H22",
      ]
    case "menu":
      return [
        on ? "M5 5L19 19" : "M3 5L21 5",
        on ? "M12 12L12 12" : "M3 12L18 12",
        on ? "M5 19L19 5" : "M3 19L21 19",
      ]
    case "play":
      return [
        on ? "M5 4L9 4L9 20L5 20Z" : "M6 4L12 7.4L12 16.6L6 20Z",
        on ? "M15 4L19 4L19 20L15 20Z" : "M12 7.4L20 12L20 12L12 16.6Z",
      ]
    case "copy":
      return [
        "M10 8H18Q21 8 21 11V18Q21 21 18 21H10Q7 21 7 18V11Q7 8 10 8ZM3 15V6Q3 3 6 3H15",
        "M4 12L10 18L20 6",
      ]
    case "bookmark":
      return [
        on
          ? "M5 5Q5 3 7 3H17Q19 3 19 5V21L12 17L5 21Z"
          : "M5 5Q5 3 7 3H17Q19 3 19 5V21L12 16L5 21Z",
      ]
    case "expand":
      return [
        on
          ? "M3 9L9 9L9 3M15 3L15 9L21 9M3 15L9 15L9 21M15 21L15 15L21 15"
          : "M3 9L3 3L9 3M15 3L21 3L21 9M3 15L3 21L9 21M15 21L21 21L21 15",
      ]
  }
}
export type MotionKind = "theme" | "menu" | "play" | "copy" | "bookmark" | "expand"

export function motionIcon(kind: MotionKind, on = false) {
  const ns = "http://www.w3.org/2000/svg"
  const svg = document.createElementNS(ns, "svg")
  svg.setAttribute("aria-hidden", "true")
  svg.setAttribute("viewBox", "0 0 24 24")
  svg.classList.add("at-motion-icon")
  svg.dataset.icon = kind
  const set = (next: boolean) => {
    svg.dataset.on = String(next)
    iconPaths(kind, next).forEach((d, i) => {
      const path = svg.children[i] ?? svg.appendChild(document.createElementNS(ns, "path"))
      path.setAttribute("d", d)
    })
  }
  set(on)
  return { svg, set }
}

export function isDark() {
  const mode = document.documentElement.dataset.theme
  return mode ? mode === "dark" : matchMedia("(prefers-color-scheme: dark)").matches
}

let stopReveal: (() => void) | undefined
export function revealTheme(anchor: Element, change: () => void) {
  stopReveal?.()
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    change()
    return
  }
  const root = document.documentElement
  const box = (anchor.querySelector('[data-icon="theme"]') ?? anchor).getBoundingClientRect()
  const x = box.left + box.width / 2
  const y = box.top + box.height / 2
  const r = Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)))
  root.style.setProperty("--at-origin", `${x}px ${y}px`)
  root.style.setProperty("--at-reach", `${r}px`)
  let native: ViewTransition | undefined
  let wave: HTMLElement | undefined
  let timer: number | undefined
  const cleanup = () => {
    if (stopReveal !== cancel) return
    stopReveal = undefined
    clearTimeout(timer)
    wave?.remove()
    delete root.dataset.atReveal
    root.style.removeProperty("--at-origin")
    root.style.removeProperty("--at-reach")
  }
  const cancel = () => {
    native?.skipTransition()
    cleanup()
  }
  stopReveal = cancel
  const apply = () => {
    change()
    if (stopReveal !== cancel) return
    const icon = anchor.querySelector('[data-icon="theme"]')
    const turn = isDark() ? -1 : 1
    icon?.animate(
      [
        { transform: `rotate(${turn * 115}deg) scale(.65)` },
        { transform: `rotate(${turn * -12}deg) scale(1.26)`, offset: 0.55 },
        { transform: "rotate(0) scale(1)" },
      ],
      { duration: 650, easing: "cubic-bezier(.28,.1,.2,1)" }
    )
  }
  // Some embedded browsers expose the API but skip the snapshot.
  const ripple = () => {
    if (stopReveal !== cancel || wave) return
    root.dataset.atReveal = "ripple"
    wave = document.createElement("div")
    wave.className = "at-reveal-wave"
    wave.style.left = `${x}px`
    wave.style.top = `${y}px`
    wave.setAttribute("aria-hidden", "true")
    wave.addEventListener("animationend", cleanup, { once: true })
    document.body.append(wave)
    timer = window.setTimeout(cleanup, 1000)
  }
  if (document.startViewTransition) {
    root.dataset.atReveal = "native"
    try {
      native = document.startViewTransition(apply)
    } catch {
      // The host may disallow snapshot creation.
    }
    if (native) {
      const start = performance.now()
      native.ready.catch(ripple)
      native.finished.then(() => {
        if (performance.now() - start < 120) ripple()
        if (!wave) cleanup()
      }, cleanup)
      return native.updateCallbackDone
    }
  }
  ripple()
  apply()
}

// Only decorative layers move. The containing block and its hit targets stay put.
export function parallax(
  host: HTMLElement,
  layers: { node: HTMLElement | SVGElement; depth: number }[]
) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)")
  let px = 0,
    py = 0,
    frame = 0
  const reset = () => {
    for (const { node } of layers) node.style.removeProperty("translate")
  }
  function paint() {
    frame = 0
    if (reduced.matches) return reset()
    const rect = host.getBoundingClientRect()
    if (rect.bottom < 0 || rect.top > innerHeight) return
    const scroll = Math.max(
      -1,
      Math.min(1, ((innerHeight / 2 - rect.top - rect.height / 2) / innerHeight) * 2)
    )
    for (const { node, depth } of layers) {
      node.style.translate = `${px * depth}px ${(py * 0.55 + scroll) * depth}px`
    }
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(paint)
  }
  function pointer(e: PointerEvent) {
    if (reduced.matches || e.pointerType === "touch") return
    const rect = host.getBoundingClientRect()
    px = ((e.clientX - rect.left) / rect.width - 0.5) * 2
    py = ((e.clientY - rect.top) / rect.height - 0.5) * 2
    schedule()
  }
  function leave() {
    px = py = 0
    schedule()
  }
  const controller = new AbortController()
  const options = { signal: controller.signal, passive: true }
  host.addEventListener("pointermove", pointer, options)
  host.addEventListener("pointerleave", leave, options)
  host.addEventListener("pointercancel", leave, options)
  window.addEventListener("scroll", schedule, { ...options, capture: true })
  window.addEventListener("resize", schedule, options)
  reduced.addEventListener("change", leave, options)
  schedule()
  return () => {
    controller.abort()
    cancelAnimationFrame(frame)
    reset()
  }
}

// Use the nearest scrollport, including nested panels. Content is fully rendered
// before observation. Only the detail that enters is animated, never the page.
function arrivals() {
  if (
    typeof IntersectionObserver === "undefined" ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return
  return new IntersectionObserver((entries, observer) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue
      observer.unobserve(target)
      target.setAttribute("data-at-seen", "")
    }
  })
}

/** React 19 callback ref for an individual reading block. */
export function enterOnce(node: Element | null) {
  if (!node || node.hasAttribute("data-at-seen")) return
  const observer = arrivals()
  observer?.observe(node)
  return () => observer?.disconnect()
}

/* Notebooks also contain asynchronously mounted prose, figures and editors, so
   follow the blocks a selector names as they come and go. */
function follow(root: Element, selector: string, observer: IntersectionObserver) {
  const scan = (node: Node, adding: boolean) => {
    if (!(node instanceof HTMLElement)) return
    const visit = (target: Element) => {
      if (!adding) observer.unobserve(target)
      else if (!target.hasAttribute("data-at-seen")) observer.observe(target)
    }
    if (node.matches(selector)) visit(node)
    if (node.childElementCount) node.querySelectorAll(selector).forEach(visit)
  }
  scan(root, true)
  const updates = new MutationObserver((records) => {
    for (const record of records) {
      for (const node of record.removedNodes) scan(node, false)
      for (const node of record.addedNodes) scan(node, true)
    }
  })
  updates.observe(root, { childList: true, subtree: true })
  return () => {
    updates.disconnect()
    observer.disconnect()
  }
}

/** Watch semantic blocks, not individual chart marks, table rows or tokens. */
export function observeDetails(root: Element, selector: string) {
  const observer = arrivals()
  return observer ? follow(root, selector, observer) : () => {}
}

/** Marks decoration with data-at-live while it is on screen, so its slow loops
 * rest the moment nobody can see them. */
export function observeLive(root: Element, selector: string) {
  if (typeof IntersectionObserver === "undefined") return () => {}
  return follow(
    root,
    selector,
    new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries)
        target.toggleAttribute("data-at-live", isIntersecting)
    })
  )
}

/** Keeps a row of links or tabs on one line. Where the row holds more than fits, its
 * ends fade and resting the pointer near one slides the rest into view. The current
 * item stays in sight. Also a React 19 callback ref, since it returns its cleanup. */
export function slideRow(row: HTMLElement | null) {
  if (!row || row.dataset.orientation === "vertical") return
  const reduced = matchMedia("(prefers-reduced-motion: reduce)")
  const controller = new AbortController()
  const options = { signal: controller.signal, passive: true }
  let frame = 0,
    then = 0,
    pull = 0,
    speed = 0,
    at = 0,
    inside = false
  const beyond = () => row.scrollWidth - row.clientWidth
  function measure() {
    if (!row) return
    const hidden = beyond()
    row.dataset.atRow = hidden > 1 ? "more" : ""
    row.style.setProperty("--at-before", `${Math.max(0, row.scrollLeft)}px`)
    row.style.setProperty("--at-after", `${Math.max(0, hidden - row.scrollLeft)}px`)
  }
  function reveal() {
    const item = row?.querySelector("[aria-current], [aria-selected=true]")
    if (!row || !item || inside || row.dataset.atRow !== "more") return
    const view = row.getBoundingClientRect()
    const box = item.getBoundingClientRect()
    const before = box.left - view.left - 72
    const after = box.right - view.right + 72
    const left = before < 0 ? before : Math.max(0, after)
    cancelAnimationFrame(frame)
    frame = speed = 0
    if (left) row.scrollBy({ left, behavior: reduced.matches ? "instant" : "smooth" })
  }
  function slide(now: number) {
    if (!row) return
    const step = Math.min(48, now - then) / 1000
    then = now
    // The row's own offset is rounded, so the exact one is kept here.
    if (Math.abs(row.scrollLeft - at) > 2) at = row.scrollLeft
    speed += (pull * 800 - speed) * (1 - Math.exp(-9 * step))
    at = Math.min(beyond(), Math.max(0, at + speed * step))
    row.scrollLeft = at
    const stuck = speed > 0 ? at >= beyond() : at <= 0
    frame = stuck || (!pull && Math.abs(speed) < 8) ? 0 : requestAnimationFrame(slide)
    if (!frame) speed = 0
  }
  function point(event: PointerEvent) {
    if (!row || event.pointerType === "touch") return
    inside = true
    const view = row.getBoundingClientRect()
    const zone = Math.min(120, view.width / 5)
    const near = (gap: number) => Math.max(0, 1 - Math.max(0, gap) / zone)
    const side = near(view.right - event.clientX) - near(event.clientX - view.left)
    pull = side ? Math.sign(side) * (0.25 + 0.75 * side * side) : 0
    if (!pull || frame || beyond() <= 1) return
    if (reduced.matches) row.scrollLeft = pull > 0 ? beyond() : 0
    else {
      then = performance.now()
      frame = requestAnimationFrame(slide)
    }
  }
  function leave() {
    pull = 0
    inside = false
  }
  const update = () => {
    measure()
    reveal()
  }
  row.addEventListener("pointermove", point, options)
  row.addEventListener("pointerleave", leave, options)
  row.addEventListener("pointercancel", leave, options)
  row.addEventListener("scroll", measure, options)
  const size = new ResizeObserver(update)
  size.observe(row)
  const items = new MutationObserver(update)
  items.observe(row, {
    attributeFilter: ["aria-current", "aria-selected"],
    childList: true,
    subtree: true,
  })
  document.fonts?.ready.then(() => controller.signal.aborted || update())
  measure()
  return () => {
    controller.abort()
    size.disconnect()
    items.disconnect()
    cancelAnimationFrame(frame)
  }
}

/* Figures roll like a mechanical counter. The real text never leaves the node:
   the wheels are a layer above it, drawn with generated content so they can't be
   read or copied, and the layer goes away once they settle. Its tags are its own, so
   a rule such as ".at-reading span" never restyles the digits. */
type Wheel = { at: number; to: number; speed: number; pull: number; view?: HTMLElement }
const counters = new WeakMap<HTMLElement, { wheels: Wheel[]; stop: () => void }>()
const isDigit = (char: string) => char >= "0" && char <= "9"

/** Sets a figure's text and rolls the digits that changed. */
export function roll(
  node: HTMLElement,
  text: string,
  { from = node.textContent ?? "", turns = 0, delay = 0 } = {}
) {
  const last = counters.get(node)
  if (!last && from === text) return
  // Places count from the right: going from 9 to 10 adds a wheel on the left.
  const before: { at: number; speed: number }[] =
    last?.wheels ??
    [...from]
      .filter(isDigit)
      .reverse()
      .map((char) => ({ at: Number(char), speed: 0 }))
  last?.stop()
  node.textContent = text
  const source = node.firstChild
  const box = node.getBoundingClientRect()
  if (!source || !box.width || matchMedia("(prefers-reduced-motion: reduce)").matches) return

  const layer = document.createElement("at-counter")
  layer.setAttribute("aria-hidden", "true")
  const range = document.createRange()
  const places = [...text].filter(isDigit).length
  const wheels: Wheel[] = []
  let place = places
  for (let i = 0; i < text.length; i++) {
    const char = text[i]
    if (!char.trim()) continue
    range.setStart(source, i)
    range.setEnd(source, i + 1)
    const { left, top, width, height } = range.getBoundingClientRect()
    const view = document.createElement("at-digit")
    view.style.cssText = `left:${left - box.left}px;top:${top - box.top}px;width:${width}px;height:${height}px;line-height:${height}px`
    if (isDigit(char)) {
      place--
      const { at, speed } = before[place] ?? { at: 0, speed: 0 }
      const digit = Number(char)
      const step = ((((digit - at) % 10) + 15) % 10) - 5
      const order = places - 1 - place
      wheels[place] = {
        at,
        speed,
        // A first look rolls up from zero, the later places by a turn or more.
        to: turns ? digit + (order ? 10 * turns : 0) : at + step,
        pull: turns ? Math.max(4.6, 7.4 - order * 0.7) : 17,
        view,
      }
      view.dataset.wheel = ""
      view.style.setProperty("--at-place", String(at))
    } else view.dataset.char = char
    layer.append(view)
  }
  node.classList.add("at-counting")
  node.append(layer)

  let frame = 0
  let then = performance.now() + delay
  const stop = () => {
    cancelAnimationFrame(frame)
    counters.delete(node)
    node.classList.remove("at-counting")
    layer.remove()
  }
  const turn = (now: number) => {
    const t = Math.min(0.05, Math.max(0, (now - then) / 1000))
    if (now > then) then = now
    let moving = false
    for (const wheel of wheels) {
      // A critically damped spring, solved exactly so any frame rate agrees.
      const gap = wheel.at - wheel.to
      const drive = (wheel.speed + wheel.pull * gap) * t
      const decay = Math.exp(-wheel.pull * t)
      wheel.at = wheel.to + (gap + drive) * decay
      wheel.speed = (wheel.speed - wheel.pull * drive) * decay
      moving ||= Math.abs(wheel.at - wheel.to) > 0.004
      wheel.view?.style.setProperty("--at-place", (((wheel.at % 10) + 10) % 10).toFixed(4))
    }
    if (moving) frame = requestAnimationFrame(turn)
    else stop()
  }
  counters.set(node, { wheels, stop })
  frame = requestAnimationFrame(turn)
}

/** Rolls a block's figures up from zero the first time it comes into view. */
export function countOnce(root: Element, selector: string) {
  if (
    typeof IntersectionObserver === "undefined" ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return () => {}
  const observer = new IntersectionObserver((entries) => {
    if (!entries.at(-1)?.isIntersecting) return
    observer.disconnect()
    for (const node of root.querySelectorAll<HTMLElement>(selector)) {
      const text = node.textContent ?? ""
      roll(node, text, { from: text.replace(/\d/g, "0"), turns: 1, delay: 180 })
    }
  })
  observer.observe(root)
  return () => observer.disconnect()
}
