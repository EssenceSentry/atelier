function append(parent, tag, cls, text) {
  const node = document.createElement(tag)
  if (cls) node.className = cls
  if (text !== undefined) node.textContent = text
  parent.append(node)
  return node
}
export function pair(parent) {
  const root = append(parent, "div", "at-pair")
  return { root, left: append(root, "div", "at-stack"), right: append(root, "div", "at-stack") }
}
export function steps(parent, items) {
  const root = append(parent, "ol", "at-steps")
  for (const { title, text } of items) {
    const li = append(root, "li")
    append(li, "strong", "", title)
    append(li, "p", "", text)
  }
  return root
}
export function terms(parent, items) {
  const root = append(parent, "dl", "at-terms")
  for (const { term, text } of items) {
    const row = append(root, "div")
    append(row, "dt", "", term)
    append(row, "dd", "", text)
  }
  return root
}
export function detail(parent, { title, text, open = false }) {
  const root = append(parent, "details", "at-detail")
  root.open = open
  append(root, "summary", "", title)
  return { root, view: append(root, "div", "at-stack", text) }
}
let figures = 0
/** A chart with its words. A title states the finding above it, and the caption goes
 * below, or beside it on a wide card when `side` is set or the caption runs long. */
export function figure(parent, { title, label, caption, side = (caption?.length ?? 0) > 130 }) {
  const root = append(parent, "figure", "at-figure")
  if (side) root.dataset.side = ""
  if (title) {
    const heading = append(root, "p", "at-figure-title", title)
    heading.id = `at-figure-${++figures}`
    root.setAttribute("aria-labelledby", heading.id)
  }
  const view = append(root, "div", "at-figure-body")
  const note = append(root, "figcaption")
  if (label) append(note, "strong", "", label)
  const text = append(note, "span", "", caption)
  return { root, view, text }
}
export function references(parent, items) {
  const root = append(parent, "div", "at-references")
  items.forEach(({ id, title, text, href }, index) => {
    const row = append(root, "div", "at-citation")
    if (id) row.id = id
    append(row, "span", "", `[${index + 1}]`)
    const body = append(row, "div")
    const link = href && /^(https?:\/\/|#)/i.test(href)
    const name = append(body, link ? "a" : "strong", "", title)
    if (link) name.href = href
    if (text) append(body, "p", "", text)
  })
  return root
}
const circle = "M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20"
const signs = {
  info: `${circle} M12 11V16M12 7.8V8`,
  warning: "M12 3 22 21H2Z M12 9V14M12 17V17.1",
  success: `${circle} M7 12L10.5 15.5 17 9`,
  error: `${circle} M9 9L15 15M9 15L15 9`,
}
/** A finding that deserves its own surface. `text` is a string, or strings and nodes.
 * The result is the element, with an `update` for a note that answers a control. */
export function insight(parent, options) {
  const root = append(parent, "aside", "at-insight")
  const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg")
  icon.setAttribute("aria-hidden", "true")
  icon.setAttribute("viewBox", "0 0 24 24")
  const path = document.createElementNS(icon.namespaceURI, "path")
  for (const [key, value] of Object.entries({
    fill: "none",
    stroke: "currentColor",
    "stroke-width": "1.9",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
  }))
    path.setAttribute(key, value)
  icon.append(path)
  root.append(icon)
  const body = append(root, "div")
  const heading = append(body, "strong")
  const words = document.createElement("p")
  let config = { tone: "info" }
  const show = (next) => {
    config = { ...config, ...next }
    root.dataset.tone = config.tone
    path.setAttribute("d", signs[config.tone] ?? signs.info)
    heading.textContent = config.title
    words.replaceChildren(...[config.text ?? []].flat())
    if (words.hasChildNodes()) body.append(words)
    else words.remove()
  }
  show(options)
  let width = 0
  let tallest = 0
  root.update = (next) => {
    // It keeps its tallest height, so the page below holds still as a slider moves.
    if (width !== root.clientWidth) tallest = 0
    width = root.clientWidth
    tallest = Math.max(tallest, root.offsetHeight)
    root.setAttribute("aria-live", "polite")
    root.style.minHeight = ""
    show(next)
    tallest = Math.max(tallest, root.offsetHeight)
    root.style.minHeight = `${tallest}px`
  }
  return root
}

// A linear process reflows into a vertical sequence on small screens.
export function processDiagram(parent, steps) {
  const root = append(parent, "ol", "at-process")
  const views = steps.map(({ title, text }) => {
    const item = append(root, "li")
    append(item, "strong", "", title)
    const view = append(item, "div", "at-process-view")
    if (text) append(item, "p", "", text)
    return view
  })
  return { root, views }
}
