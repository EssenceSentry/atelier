// Small figures for the portable core.
import { countOnce, roll } from "@atelier/theme/motion"

function svg(tag, attributes) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag)
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value)
  return node
}

export function metricFigure({ type, values, fraction, label }) {
  const dial = type === "ring"
  const root = svg("svg", {
    class: "at-mini",
    viewBox: dial ? "0 0 64 64" : "0 0 104 52",
    ...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true }),
  })
  if (dial) {
    if (!Number.isFinite(fraction) || fraction < 0 || fraction > 1)
      throw new Error("A ring needs a fraction from 0 to 1")
    const circle = { cx: 32, cy: 32, r: 26, fill: "none", "stroke-width": 7, pathLength: 1 }
    root.append(
      svg("circle", { ...circle, stroke: "var(--track)" }),
      svg("circle", {
        ...circle,
        stroke: "currentColor",
        transform: "rotate(-90 32 32)",
        "stroke-dasharray": 1,
        "stroke-dashoffset": 1 - fraction,
        class: "at-trace",
      })
    )
    for (let i = 0; i < 40; i++)
      root.append(
        svg("path", {
          d: "M32 12v3",
          transform: `rotate(${9 * i} 32 32)`,
          stroke: "currentColor",
          opacity: i % 5 ? 0.35 : 1,
        })
      )
    return root
  }
  if (
    !["line", "columns"].includes(type) ||
    !Array.isArray(values) ||
    values.length < 2 ||
    values.length > 100 ||
    !values.every(Number.isFinite)
  )
    throw new Error("Mini lines and columns need 2–100 finite values")
  const max = Math.max(...values)
  const min = Math.min(...values)
  if (type === "columns") {
    if (min < 0) throw new Error("Mini columns require nonnegative values")
    const step = 104 / values.length
    values.forEach((value, i) => {
      const height = 46 * (value / (max || 1))
      root.append(
        svg("rect", {
          x: step * (i + 0.14),
          y: 49 - height,
          width: step * 0.72,
          height,
          rx: Math.min(step * 0.3, 2),
          fill: "currentColor",
          opacity: value === max ? 1 : 0.6,
          class: "at-grow",
        })
      )
    })
  } else {
    const points = values.map((value, i) => [
      5 + (94 * i) / (values.length - 1),
      max === min ? 26 : 44 - (36 * (value - min)) / (max - min),
    ])
    const id = `fade-${crypto.randomUUID()}`
    const fade = svg("linearGradient", { id, x1: 0, x2: 0, y1: 0, y2: 1 })
    fade.append(
      svg("stop", { offset: 0, "stop-color": "currentColor", "stop-opacity": 0.24 }),
      svg("stop", { offset: 1, "stop-color": "currentColor", "stop-opacity": 0 })
    )
    const path = `M${points.join(" L")}`
    root.append(
      fade,
      svg("path", { d: `${path} V52 H5Z`, fill: `url(#${id})` }),
      svg("path", {
        d: path,
        fill: "none",
        stroke: "currentColor",
        "stroke-width": 2.4,
        "stroke-linejoin": "round",
        pathLength: 1,
        "stroke-dasharray": 1,
        class: "at-trace",
      }),
      svg("circle", {
        cx: 99,
        cy: points.at(-1)[1],
        r: 4,
        fill: "currentColor",
        stroke: "var(--raised)",
        "stroke-width": 1.5,
      })
    )
  }
  return root
}

// Equally spaced observations. The readout stays visible at rest and on touch.
export function bars(parent, { label, data, format = String, index = data.length - 1 }) {
  if (
    !label ||
    !data.length ||
    data.length > 60 ||
    data.some((d) => !d.label || !Number.isFinite(d.value) || d.value < 0)
  )
    throw new Error("Bars need a label and 1–60 labeled, nonnegative values")
  if (!Number.isInteger(index) || !data[index]) throw new Error("Invalid bar index")
  const root = document.createElement("div")
  root.className = "at-bars"
  if (!parent.hasAttribute("data-bars-drawn")) root.classList.add("at-draw")
  parent.setAttribute("data-bars-drawn", "")
  const readout = document.createElement("div")
  readout.className = "at-readout"
  const date = document.createElement("span")
  const amount = document.createElement("strong")
  readout.append(date, amount)
  const plot = document.createElement("div")
  plot.className = "at-bars-plot"
  plot.setAttribute("role", "slider")
  plot.setAttribute("aria-label", label)
  plot.setAttribute("aria-valuemin", "1")
  plot.setAttribute("aria-valuemax", data.length)
  plot.tabIndex = 0
  const max = Math.max(...data.map((d) => d.value)) || 1
  const marks = data.map(({ value }, i) => {
    const mark = document.createElement("span")
    mark.style.setProperty("--height", `${(value / max) * 100}%`)
    mark.style.setProperty("--order", i / data.length)
    block(mark, "at-lit", undefined, "i")
    plot.append(mark)
    return mark
  })
  const endpoints = document.createElement("div")
  endpoints.className = "at-endpoints"
  for (const item of data.length === 1 ? data : [data[0], data.at(-1)]) {
    const span = document.createElement("span")
    span.textContent = item.label
    endpoints.append(span)
  }
  root.append(readout, plot, endpoints)
  function select(next) {
    marks[index].removeAttribute("data-current")
    index = Math.max(0, Math.min(data.length - 1, next))
    marks[index].dataset.current = ""
    const item = data[index]
    date.textContent = item.label
    amount.textContent = format(item.value)
    plot.setAttribute("aria-valuenow", index + 1)
    plot.setAttribute("aria-valuetext", `${item.label}, ${amount.textContent}`)
    root.style.setProperty("--position", `${((index + 0.5) * 100) / data.length}%`)
  }
  const inspect = (event) => {
    const rect = plot.getBoundingClientRect()
    if (!rect.width) return
    const next = Math.floor(((event.clientX - rect.left) * data.length) / rect.width)
    if (next !== index) select(next)
  }
  plot.addEventListener("pointerdown", inspect)
  plot.addEventListener("pointermove", inspect)
  plot.addEventListener("keydown", (event) => {
    const next = {
      Home: 0,
      End: data.length - 1,
      ArrowLeft: index - 1,
      ArrowRight: index + 1,
      ArrowUp: index + 1,
      ArrowDown: index - 1,
    }[event.key]
    if (typeof next !== "number") return
    event.preventDefault()
    select(next)
  })
  select(index)
  parent.append(root)
  return { root, destroy: () => root.remove() }
}

function block(parent, name, text, tag = "div") {
  const node = document.createElement(tag)
  node.className = name
  if (text !== undefined) node.textContent = text
  parent.append(node)
  return node
}
function polar(cx, cy, r, deg) {
  const angle = (deg * Math.PI) / 180
  return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)]
}
function percent(x) {
  return x.toLocaleString("en", { style: "percent", maximumFractionDigits: 1 })
}

// The outer and inner marks use the same 0–100 scale.
export function gauge(parent, items) {
  if (!items.length || items.length > 2)
    throw new Error("Gauge needs one or two labeled fractions between 0 and 1")
  const root = document.createElement("div")
  root.className = "at-gauge"
  const face = svg("svg", { viewBox: "0 0 440 228", "aria-hidden": true })
  root.append(face)
  for (let i = 0; i <= 64; i++) {
    const deg = 180 + (i * 180) / 64
    const [x, y] = polar(220, 216, 201, deg)
    if (i % 16 === 0) {
      const label = svg("text", { x, y, dy: 5, fill: "currentColor", "text-anchor": "middle" })
      label.textContent = (i * 100) / 64
      face.append(label)
    } else if (i % 16 !== 1 && i % 16 !== 15) {
      face.append(
        i % 8 === 0
          ? svg("path", {
              d: `M${polar(220, 216, 197, deg)} L${polar(220, 216, 205, deg)}`,
              stroke: "currentColor",
            })
          : svg("circle", { cx: x, cy: y, r: 1.15, fill: "currentColor", opacity: 0.56 })
      )
    }
  }
  const legend = block(root, "at-gauge-key")
  const arcs = []
  items.forEach((_, i) => {
    const r = 178 - 20 * i
    const arc = {
      d: `M${220 - r} 216 a${r} ${r} 0 0 1 ${2 * r} 0`,
      fill: "none",
      "stroke-linecap": "round",
      "stroke-width": i ? 10 : 13,
      pathLength: 1,
    }
    face.append(svg("path", { ...arc, stroke: "var(--at-rail)" }))
    const progress = svg("path", {
      ...arc,
      stroke: i ? "var(--series-2)" : "var(--primary)",
      "stroke-dasharray": 1,
      class: "at-progress",
    })
    face.append(progress)
    const item = block(legend, "at-reading")
    const amount = block(item, "", undefined, "strong")
    const caption = block(item, "", undefined, "span")
    arcs.push({ progress, amount, caption })
  })
  function update(next) {
    if (
      next.length !== arcs.length ||
      next.some((d) => !d.label || !Number.isFinite(d.fraction) || d.fraction < 0 || d.fraction > 1)
    )
      throw new Error("Supply a labeled fraction between 0 and 1 for each gauge arc")
    next.forEach(({ label, fraction }, i) => {
      const { progress, amount, caption } = arcs[i]
      progress.style.strokeDashoffset = 1 - fraction
      progress.style.visibility = fraction ? "visible" : "hidden"
      roll(amount, percent(fraction))
      caption.textContent = label
    })
  }
  update(items)
  parent.append(root)
  const stop = countOnce(root, ".at-reading strong")
  return {
    root,
    update,
    destroy() {
      stop()
      root.remove()
    },
  }
}

// Each value is a part of the supplied total. The text is never clipped to the fill.
export function ranking(parent, { data, total, format = String }) {
  const root = document.createElement("div")
  root.className = "at-ranking"
  function update({ data, total, format = String }) {
    if (
      !Number.isFinite(total) ||
      total <= 0 ||
      data.some((d) => !d.label || !Number.isFinite(d.value) || d.value < 0 || d.value > total)
    )
      throw new Error("Ranking requires a positive total and labeled values from zero to total")
    while (root.children.length > data.length) root.lastChild.remove()
    data.forEach(({ label, value }, i) => {
      const row = root.children[i] ?? block(root, "at-rank")
      row.style.setProperty("--share", `${(100 * value) / total}%`)
      if (!row.firstChild) {
        block(row, "at-rank-label")
        block(row, "at-rank-value")
        const fill = block(row, "at-rank-fill at-lit")
        fill.setAttribute("aria-hidden", "true")
        block(fill, "at-rank-label")
        block(fill, "at-rank-value")
      }
      for (const node of row.querySelectorAll(".at-rank-label")) node.textContent = label
      const formatted = format(value)
      for (const node of row.querySelectorAll(".at-rank-value")) node.textContent = formatted
    })
  }
  update({ data, total, format })
  parent.append(root)
  return { root, update, destroy: () => root.remove() }
}

export function donut(parent, { data, index = 0 }) {
  const total = data.reduce((sum, d) => sum + d.value, 0)
  if (
    !Number.isInteger(index) ||
    !data[index] ||
    data.length > 6 ||
    !Number.isFinite(total) ||
    total <= 0 ||
    data.some((d) => !d.label || !Number.isFinite(d.value) || d.value < 0)
  )
    throw new Error(
      "Donut needs 1–6 nonnegative labeled values with a positive sum and a valid selection"
    )
  const root = block(parent, "at-donut")
  const chart = block(root, "at-donut-chart")
  const face = svg("svg", { viewBox: "0 0 240 240", "aria-hidden": true })
  chart.append(face)
  const reading = block(chart, "at-donut-value")
  const amount = block(reading, "", undefined, "strong")
  const label = block(reading, "", undefined, "span")
  const key = block(root, "at-donut-key")
  let offset = 0
  const entries = data.map((item, i) => {
    const part = item.value / total
    const color = `var(--series-${i + 1})`
    const arc = svg("circle", {
      cx: 120,
      cy: 120,
      r: 90,
      fill: "none",
      stroke: color,
      transform: `rotate(${offset * 360 - 90} 120 120)`,
      pathLength: 1,
      "stroke-dasharray": `${part} 1`,
    })
    offset += part
    face.append(arc)
    const button = block(key, "", undefined, "button")
    button.type = "button"
    button.style.setProperty("--swatch", color)
    block(button, "", item.label, "span")
    block(button, "", percent(part), "strong")
    for (const node of [arc, button]) {
      node.addEventListener("click", () => {
        index = i
        show(i)
      })
      node.addEventListener("pointerenter", (e) => {
        if (e.pointerType === "mouse") show(i)
      })
    }
    return { button, arc, part }
  })
  function show(active) {
    roll(amount, percent(entries[active].part))
    label.textContent = data[active].label
    entries.forEach(({ button, arc }, i) => {
      button.setAttribute("aria-pressed", String(i === index))
      button.toggleAttribute("data-current", i === active)
      arc.toggleAttribute("data-current", i === active)
    })
  }
  root.addEventListener("pointerleave", () => show(index))
  show(index)
  return {
    root,
    get index() {
      return index
    },
    destroy: () => root.remove(),
  }
}
