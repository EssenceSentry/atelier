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
export function figure(parent, { label, caption }) {
  const root = append(parent, "figure", "at-figure")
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
export function insight(parent, { title, text, tone = "info" }) {
  const root = append(parent, "aside", "at-insight")
  root.dataset.tone = tone
  const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg")
  icon.setAttribute("aria-hidden", "true")
  icon.setAttribute("viewBox", "0 0 24 24")
  const path = document.createElementNS(icon.namespaceURI, "path")
  const circle = "M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20"
  path.setAttribute(
    "d",
    {
      warning: "M12 3 22 21H2Z M12 9V14M12 17V17.1",
      success: `${circle} M7 12L10.5 15.5 17 9`,
      error: `${circle} M9 9L15 15M9 15L15 9`,
    }[tone] ?? `${circle} M12 11V16M12 7.8V8`
  )
  path.setAttribute("fill", "none")
  path.setAttribute("stroke", "currentColor")
  path.setAttribute("stroke-width", "1.9")
  path.setAttribute("stroke-linecap", "round")
  path.setAttribute("stroke-linejoin", "round")
  icon.append(path)
  root.append(icon)
  const body = append(root, "div")
  append(body, "strong", "", title)
  if (text) append(body, "p", "", text)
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
