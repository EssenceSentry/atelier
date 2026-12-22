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

/** Notebooks also contain asynchronously mounted prose, figures and editors.
 * Watch semantic blocks, not individual chart marks, table rows or tokens. */
export function observeDetails(root: Element, selector: string) {
  const observer = arrivals()
  if (!observer) return () => {}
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
