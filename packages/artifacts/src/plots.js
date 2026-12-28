// Charts for simple pages: lines with bands, items on a shared scale, and the
// frame for anything drawn by hand. Larger work belongs to the vega family.
const NS = "http://www.w3.org/2000/svg"
export function shape(tag, attributes = {}, text) {
  const node = document.createElementNS(NS, tag)
  for (const [key, value] of Object.entries(attributes))
    if (value !== undefined) node.setAttribute(key, value)
  if (text !== undefined) node.textContent = text
  return node
}
function block(parent, tag, name, text) {
  const node = document.createElement(tag)
  if (name) node.className = name
  if (text !== undefined) node.textContent = text
  parent.append(node)
  return node
}
/** A series slot from 1 to 6, "muted" or "ink". */
export function ink(color = 1) {
  if (color === "muted") return "var(--muted-foreground)"
  if (color === "ink") return "var(--foreground)"
  if (![1, 2, 3, 4, 5, 6].includes(color))
    throw new Error('A chart colour is a series slot from 1 to 6, "muted" or "ink"')
  return `var(--series-${color})`
}
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches

/** Names the marks. Each swatch is drawn like the mark it stands for: "square", "line", "dash",
 * "dot", "ring", "band", "range" or "faint". */
export function legend(parent, items) {
  const root = block(parent, "div", "at-legend")
  for (const { label, color, mark = "square" } of items) {
    const item = block(root, "span", "")
    const swatch = block(item, "i", "at-swatch")
    swatch.dataset.mark = mark
    swatch.style.setProperty("--swatch", ink(color))
    item.append(label)
  }
  return root
}

/** A drawing that keeps its text at one size: paint runs again when the width changes. */
export function draw(parent, { label, paint }) {
  const root = shape("svg", { role: "img", class: "at-drawing" })
  parent.append(root)
  const update = () => {
    const width = Math.max(260, parent.clientWidth)
    root.replaceChildren()
    root.setAttribute("aria-label", typeof label === "function" ? label() : label)
    const add = (tag, attributes, text) => root.appendChild(shape(tag, attributes, text))
    const height = paint({
      width,
      small: width < 560,
      add,
      text: (x, y, value, attributes) =>
        add("text", { x, y, "font-size": 14, fill: "var(--foreground)", ...attributes }, value),
    })
    root.setAttribute("viewBox", `0 0 ${width} ${height}`)
    root.setAttribute("width", width)
    root.setAttribute("height", height)
  }
  let width = parent.clientWidth
  const observer = new ResizeObserver(() => {
    if (parent.clientWidth === width) return
    width = parent.clientWidth
    update()
  })
  observer.observe(parent)
  update()
  return {
    root,
    update,
    destroy() {
      observer.disconnect()
      root.remove()
    },
  }
}

function niceTicks(low, high, count) {
  const rough = (high - low) / count || 1
  const power = 10 ** Math.floor(Math.log10(rough))
  const step = [1, 2, 2.5, 5, 10].map((n) => n * power).find((n) => n >= rough * 0.999)
  const ticks = []
  for (let i = Math.floor(low / step + 1e-9); i <= Math.ceil(high / step - 1e-9); i++)
    ticks.push(Number((i * step).toPrecision(12)))
  return ticks
}
const pen = document.createElement("canvas").getContext("2d")
/** The width of a text in pixels. */
export const measure = (text, font) => {
  pen.font = font
  return pen.measureText(text).width
}
let charts = 0

/** Lines over a continuous axis, with optional bands, zones, reference lines and a marked
 * point. The nearest values follow the pointer, a finger or the arrow keys. */
export function trend(parent, options) {
  const root = block(parent, "div", "at-trend")
  const key = block(root, "div", "")
  const plot = block(root, "div", "at-trend-plot")
  plot.setAttribute("role", "slider")
  plot.tabIndex = 0
  const graph = plot.appendChild(shape("svg", { "aria-hidden": "true" }))
  const guides = graph.appendChild(shape("g"))
  // This group stays while its marks change, so the first reveal never replays.
  const marks = graph.appendChild(shape("g", { class: "at-trend-marks" }))
  const cursor = graph.appendChild(shape("g", { class: "at-trend-cursor" }))
  const tip = block(plot, "div", "at-tip")
  tip.hidden = true
  const id = `at-trend-${++charts}`
  let config
  let shown
  let scale
  let active = null
  let frame = 0

  const formatOf = (axis) => axis?.format ?? ((value) => value.toLocaleString("en"))
  // "Days kept: 14" rather than a bare 14, in the tip and to a screen reader.
  const place = (x) => `${config.x?.label ? `${config.x.label}: ` : ""}${formatOf(config.x)(x)}`
  const nearest = (points, x) => {
    let best = 0
    points.forEach(([value], i) => {
      if (Math.abs(value - x) < Math.abs(points[best][0] - x)) best = i
    })
    return best
  }
  const near = (series, x) => {
    const point = series.points[nearest(series.points, x)]
    const reach = (scale.right - scale.left) * 0.02
    return point && Math.abs(scale.X(point[0]) - scale.X(x)) <= reach ? point : undefined
  }

  function paint() {
    const width = Math.max(260, plot.clientWidth)
    const small = width < 560
    const { x: across = {}, y: up = {}, rules = [], zones = [], at } = config
    const height = config.height ?? (small ? 250 : 320)
    const xs = shown.flatMap((s) => [...s.points, ...(s.band ?? [])].map((p) => p[0]))
    const ys = [
      ...shown.flatMap((s) => [
        ...s.points.map((p) => p[1]),
        ...(s.band ?? []).flatMap((p) => [p[1], p[2]]),
      ]),
      ...rules.filter((r) => r.y !== undefined).map((r) => r.y),
    ]
    const low = across.min ?? Math.min(...xs)
    const high = across.max ?? Math.max(...xs)
    let bottomValue = up.min ?? Math.min(...ys)
    let topValue = up.max ?? Math.max(...ys)
    // An axis that nearly reaches zero should reach it.
    if (up.min === undefined && bottomValue >= 0 && bottomValue < 0.45 * topValue) bottomValue = 0
    if (topValue === bottomValue) topValue = bottomValue + 1
    // A fixed end keeps out the round number just past it.
    const levels = (up.ticks ?? niceTicks(bottomValue, topValue, small ? 4 : 5)).filter(
      (level) => level >= (up.min ?? level) && level <= (up.max ?? level)
    )
    if (up.min === undefined) bottomValue = Math.min(bottomValue, levels[0])
    if (up.max === undefined) topValue = Math.max(topValue, levels.at(-1))
    const font = `13px ${getComputedStyle(plot).fontFamily}`
    const labels = levels.map((level) => formatOf(up)(level))
    const left = Math.ceil(Math.max(...labels.map((text) => measure(text, font)))) + 14
    const right = width - 12
    const top = rules.some((r) => r.x !== undefined) ? 26 : 12
    const bottom = height - (across.label ? 50 : 28)
    const project = across.scale === "log" ? Math.log : (value) => value
    const X = (value) =>
      left +
      ((right - left) * (project(value) - project(low))) / (project(high) - project(low) || 1)
    const Y = (value) =>
      bottom - ((bottom - top) * (value - bottomValue)) / (topValue - bottomValue)
    scale = { X, Y, left, right, top, bottom, width }

    graph.setAttribute("viewBox", `0 0 ${width} ${height}`)
    graph.setAttribute("width", width)
    graph.setAttribute("height", height)
    guides.replaceChildren()
    marks.replaceChildren()
    const guide = (tag, attributes, text) => guides.appendChild(shape(tag, attributes, text))
    const mark = (tag, attributes, text) => marks.appendChild(shape(tag, attributes, text))
    const quiet = { fill: "var(--muted-foreground)", "font-size": 13 }
    for (const { from = low, to = high, color = 2 } of zones) {
      const [start, end] = [from, to].map((x) => Math.min(Math.max(X(x), left), right))
      guide("rect", {
        x: start,
        y: top,
        width: Math.max(0, end - start),
        height: bottom - top,
        fill: ink(color),
        opacity: 0.1,
      })
    }
    levels.forEach((level, i) => {
      const y = Y(level)
      guide("path", {
        d: `M${left} ${y}H${right}`,
        stroke: level === 0 ? "var(--border-strong)" : "var(--border)",
      })
      guide("text", { x: left - 10, y: y + 4.5, "text-anchor": "end", ...quiet }, labels[i])
    })
    const stops =
      across.ticks ??
      niceTicks(low, high, small ? 4 : 7).filter((value) => value >= low && value <= high)
    let edge = -Infinity
    for (const stop of stops) {
      const text = formatOf(across)(stop)
      const half = measure(text, font) / 2
      const x = Math.min(Math.max(X(stop), left + half - 6), right - half + 6)
      if (x - half < edge + 10) continue
      edge = x + half
      guide("text", { x, y: bottom + 21, "text-anchor": "middle", ...quiet }, text)
    }
    if (across.label)
      guide(
        "text",
        { x: (left + right) / 2, y: bottom + 43, "text-anchor": "middle", ...quiet },
        across.label
      )

    const alone = shown.length === 1
    const defs = mark("defs")
    // A fixed axis cuts a line that leaves it.
    const cut = up.min !== undefined || up.max !== undefined ? `url(#${id}-cut)` : undefined
    if (cut)
      defs.appendChild(shape("clipPath", { id: `${id}-cut` })).append(
        shape("rect", {
          x: left - 3,
          y: top - 3,
          width: right - left + 6,
          height: bottom - top + 6,
        })
      )
    const lines = mark("g", { "clip-path": cut })
    const path = (points) =>
      points.map(([x, y], i) => `${i ? "L" : "M"}${X(x).toFixed(2)} ${Y(y).toFixed(2)}`).join("")
    const line = (tag, attributes) => lines.appendChild(shape(tag, attributes))
    shown.forEach((series, i) => {
      const color = ink(series.color ?? i + 1)
      const { points, band } = series
      if (band)
        line("path", {
          d: `${path(band.map((p) => [p[0], p[2]]))}${path(
            [...band].reverse().map((p) => [p[0], p[1]])
          ).replace("M", "L")}Z`,
          fill: color,
          opacity: 0.15,
        })
      if (series.area) {
        const fade = defs.appendChild(
          shape("linearGradient", { id: `${id}-${i}`, x1: 0, x2: 0, y1: 0, y2: 1 })
        )
        fade.append(
          shape("stop", { "stop-color": color, "stop-opacity": 0.26 }),
          shape("stop", { offset: 1, "stop-color": color, "stop-opacity": 0 })
        )
        const floor = Y(Math.max(bottomValue, Math.min(0, topValue)))
        line("path", {
          d: `${path(points)}L${X(points.at(-1)[0])} ${floor}H${X(points[0][0])}Z`,
          fill: `url(#${id}-${i})`,
        })
      }
      line("path", {
        d: path(points),
        fill: "none",
        stroke: color,
        "stroke-width": series.dash ? 2 : 2.6,
        "stroke-dasharray": series.dash ? "6 5" : undefined,
        "stroke-linejoin": "round",
        "stroke-linecap": series.dash ? undefined : "round",
      })
    })
    for (const rule of rules) {
      const level = rule.y !== undefined
      const color = rule.color ? ink(rule.color) : "var(--ink-2)"
      mark("path", {
        d: level ? `M${left} ${Y(rule.y)}H${right}` : `M${X(rule.x)} ${top - 4}V${bottom}`,
        stroke: color,
        "stroke-width": 1.5,
        "stroke-dasharray": "5 4",
      })
      if (!rule.label) continue
      const end = !level && X(rule.x) > (left + right) / 2
      mark(
        "text",
        {
          x: level ? left + 8 : X(rule.x) + (end ? 4 : -4),
          y: level ? Y(rule.y) - 8 : top - 11,
          "text-anchor": end ? "end" : "start",
          "font-size": 13,
          "font-weight": 600,
          fill: "var(--foreground)",
          class: "at-halo",
        },
        rule.label
      )
    }
    if (at !== undefined) point(marks, at, true)
    else if (alone && !shown[0].dash) {
      const [x, y] = shown[0].points.at(-1)
      mark("circle", { cx: X(x), cy: Y(y), r: 5, fill: ink(shown[0].color), class: "at-ring" })
    }
    if (active !== null) inspect(active)
    describe()
  }

  // A dot on every line at one x, with the band's reach on the marked one. A marked x
  // that no line reaches, or whose value is off the axis, stands as a dashed rule.
  function point(host, x, whiskers) {
    const off = []
    const drawn = shown.filter((series, i) => {
      const found = near(series, x)
      if (!found) return false
      const cx = scale.X(found[0])
      const cy = scale.Y(found[1])
      if (cy < scale.top - 1 || cy > scale.bottom + 1) {
        off.push(formatOf(config.y)(found[1]))
        return false
      }
      const span = series.band?.[nearest(series.band, found[0])]
      if (whiskers && span)
        host.append(
          shape("path", {
            d: `M${cx} ${scale.Y(span[1])}V${scale.Y(span[2])}`,
            stroke: "var(--foreground)",
            "stroke-width": 2,
            "stroke-linecap": "round",
          })
        )
      host.append(
        shape("circle", {
          cx,
          cy,
          r: whiskers ? 7 : 5,
          fill: ink(series.color ?? i + 1),
          class: "at-ring",
        })
      )
      return true
    })
    const px = scale.X(x)
    if (!whiskers || drawn.length || px < scale.left - 1 || px > scale.right + 1) return
    host.append(
      shape("path", {
        d: `M${px} ${scale.top}V${scale.bottom}`,
        stroke: "var(--foreground)",
        "stroke-width": 2,
        "stroke-dasharray": "3 4",
      })
    )
    const end = px > (scale.left + scale.right) / 2
    if (off.length)
      host.append(
        shape(
          "text",
          {
            x: px + (end ? -9 : 9),
            y: scale.top + 18,
            "text-anchor": end ? "end" : "start",
            "font-size": 13,
            "font-weight": 600,
            fill: "var(--foreground)",
            class: "at-halo",
          },
          off.join(", ")
        )
      )
  }
  const reading = (x) =>
    shown.flatMap((series, i) => {
      const found = near(series, x)
      if (!found) return []
      const span = series.band?.[nearest(series.band, found[0])]
      const format = formatOf(config.y)
      return [
        {
          color: ink(series.color ?? i + 1),
          label: series.label,
          value: format(found[1]),
          note: span ? `${format(span[1])} to ${format(span[2])}` : "",
        },
      ]
    })
  const wording = (x) =>
    [
      place(x),
      ...reading(x).map((r) => `${r.label ?? ""} ${r.value}${r.note ? `, ${r.note}` : ""}`.trim()),
    ].join(". ")
  function describe() {
    const points = shown[0].points
    const index =
      active ?? (config.at === undefined ? points.length - 1 : nearest(points, config.at))
    plot.setAttribute("aria-label", config.label)
    plot.setAttribute("aria-valuemin", 1)
    plot.setAttribute("aria-valuemax", points.length)
    plot.setAttribute("aria-valuenow", index + 1)
    plot.setAttribute("aria-valuetext", wording(points[index][0]))
  }
  function inspect(index) {
    active = index
    const x = shown[0].points[index][0]
    const px = scale.X(x)
    cursor.replaceChildren(
      shape("path", {
        d: `M${px} ${scale.top}V${scale.bottom}`,
        stroke: "var(--border-strong)",
      })
    )
    point(cursor, x, false)
    tip.replaceChildren()
    block(tip, "strong", "", place(x))
    for (const { color, label, value, note } of reading(x)) {
      const row = block(tip, "span", "")
      block(row, "i", "").style.setProperty("--swatch", color)
      if (label && shown.length > 1) block(row, "span", "", label)
      block(row, "b", "", value)
      if (note) block(row, "small", "", note)
    }
    tip.hidden = false
    const after = px + 16 + tip.offsetWidth <= scale.width
    tip.style.translate = `${after ? px + 16 : Math.max(0, px - 16 - tip.offsetWidth)}px ${scale.top}px`
    describe()
  }
  function rest() {
    active = null
    cursor.replaceChildren()
    tip.hidden = true
    describe()
  }
  const follow = (event) => {
    const box = plot.getBoundingClientRect()
    const px = event.clientX - box.left
    const points = shown[0].points
    let best = 0
    points.forEach(([x], i) => {
      if (Math.abs(scale.X(x) - px) < Math.abs(scale.X(points[best][0]) - px)) best = i
    })
    if (best !== active) inspect(best)
  }
  plot.addEventListener("pointermove", follow)
  plot.addEventListener("pointerdown", follow)
  plot.addEventListener("pointerleave", rest)
  plot.addEventListener("blur", rest)
  plot.addEventListener("keydown", (event) => {
    const last = shown[0].points.length - 1
    const index = active ?? (config.at === undefined ? last : nearest(shown[0].points, config.at))
    const next = {
      Home: 0,
      End: last,
      ArrowLeft: index - 1,
      ArrowDown: index - 1,
      ArrowRight: index + 1,
      ArrowUp: index + 1,
    }[event.key]
    if (event.key === "Escape") rest()
    if (next === undefined) return
    event.preventDefault()
    inspect(Math.max(0, Math.min(last, next)))
  })

  function update(next) {
    const from = shown
    config = { ...config, ...next }
    if (
      !config.label ||
      !config.series?.length ||
      config.series.some(
        (s) =>
          !(s.points?.length > 1) ||
          s.points.some(([x, y]) => !Number.isFinite(x) || !Number.isFinite(y))
      )
    )
      throw new Error("A trend needs a label and series of at least two finite [x, y] points")
    key.replaceChildren()
    const { series } = config
    if (config.legend ?? (series.length > 1 || series.some((s) => s.band))) {
      const entries = series.flatMap((s, i) => {
        const color = s.color ?? i + 1
        return [
          { label: s.label, color, mark: s.dash ? "dash" : "line" },
          ...(s.band && s.bandLabel ? [{ label: s.bandLabel, color, mark: "band" }] : []),
        ]
      })
      legend(key, [...entries, ...(config.key ?? [])])
    }
    if (active !== null && active >= series[0].points.length) active = null
    cancelAnimationFrame(frame)
    // Lines with the same points move to their new values.
    const same =
      from?.length === series.length &&
      from.every((s, i) => s.points.length === series[i].points.length) &&
      next.series
    if (!same || calm()) {
      shown = series
      paint()
      return
    }
    const start = performance.now()
    const mix = (a, b, t) => a?.map((row, i) => b[i].map((v, j) => row[j] + (v - row[j]) * t))
    const step = (now) => {
      const p = Math.min(1, Math.max(0, (now - start) / 420))
      const t = 1 - (1 - p) ** 4
      shown =
        p === 1
          ? series
          : series.map((s, i) => ({
              ...s,
              points: mix(from[i].points, s.points, t),
              band:
                s.band && from[i].band?.length === s.band.length
                  ? mix(from[i].band, s.band, t)
                  : s.band,
            }))
      paint()
      if (p < 1) frame = requestAnimationFrame(step)
    }
    step(start)
  }
  update(options)
  let width = plot.clientWidth
  const observer = new ResizeObserver(() => {
    if (plot.clientWidth === width) return
    width = plot.clientWidth
    paint()
  })
  observer.observe(plot)
  document.fonts?.ready.then(() => root.isConnected && paint())
  return {
    root,
    update,
    destroy() {
      cancelAnimationFrame(frame)
      observer.disconnect()
      root.remove()
    },
  }
}

/** One row per item on a shared scale. Rows are bars from zero, or dots when they
 * have the value they came from or a range around it. A `group` on each row colours
 * it and adds a legend, and `max` makes every bar a share of that whole. Neighbouring
 * rows with the same `heading` sit together under it. */
export function amounts(parent, options) {
  const root = block(parent, "div", "at-amounts")
  let config
  function update(next) {
    config = { ...config, ...next }
    const { label, rows, format = String, names = {}, reference, max } = config
    if (
      !label ||
      !rows?.length ||
      rows.some(
        (r) =>
          !r.label ||
          [r.value, r.from ?? 0, r.low ?? 0, r.high ?? 0].some((v) => !Number.isFinite(v))
      )
    )
      throw new Error("Amounts need a label and rows with a label and a finite value")
    const paired = rows.some((r) => r.from !== undefined)
    const ranged = rows.some((r) => r.low !== undefined)
    const bars = !paired && !ranged && config.mark !== "dot"
    const groups =
      config.groups ??
      [...new Set(rows.flatMap((r) => r.group ?? []))].map((name) => ({ label: name }))
    const colorOf = ({ color, group }) => {
      const index = groups.findIndex((g) => g.label === group)
      return color ?? groups[index]?.color ?? (index < 0 ? undefined : index + 1)
    }

    const values = rows.flatMap((r) =>
      [r.value, r.from, r.low, r.high].filter((v) => v !== undefined)
    )
    if (reference) values.push(reference.value)
    if (bars) values.push(0)
    const span = Math.max(...values) - Math.min(...values)
    let low = (bars ? undefined : config.min) ?? Math.min(...values)
    let high = max ?? Math.max(...values)
    let ticks = []
    if (!bars) {
      if (config.min === undefined && low >= 0 && low < 0.45 * high) low = 0
      ticks = config.ticks ?? niceTicks(low, high || 1, 4)
      if (config.min === undefined) low = Math.min(ticks[0], low - (low ? span * 0.04 : 0))
      if (max === undefined) {
        // The scale ends on a round number, or just past the data when that is far off.
        const spare = ticks.at(-1) - high
        if (!config.ticks && ticks.length > 3 && spare > 0.55 * (ticks.at(-1) - ticks.at(-2))) {
          ticks.pop()
          high += 0.04 * (high - low)
        } else high = Math.max(ticks.at(-1), high)
      }
    }
    const at = (value) => `${((100 * (value - low)) / (high - low || 1)).toFixed(3)}%`

    root.replaceChildren()
    root.dataset.mark = bars ? "bar" : "dot"
    root.setAttribute("role", "group")
    root.setAttribute("aria-label", label)
    const entries = groups.map((group, i) => ({
      color: i + 1,
      mark: bars ? "square" : "dot",
      ...group,
    }))
    if (paired) entries.push({ label: names.from ?? "Before", color: "ink", mark: "ring" })
    if (paired || names.value)
      entries.push({ label: names.value ?? "After", color: 1, mark: "dot" })
    if (names.range && ranged) entries.push({ label: names.range, color: 1, mark: "range" })
    if (entries.length) legend(root, entries)
    const grid = block(root, "div", "at-amounts-grid")
    const opens = rows.map((row, i) => row.heading && row.heading !== rows[i - 1]?.heading)
    grid.style.setProperty("--rows", rows.length + opens.filter(Boolean).length)
    const axis = block(grid, "div", "at-amounts-axis")
    axis.setAttribute("aria-hidden", "true")
    // The same lines again as a background, for the rows of a narrow chart.
    const rules = []
    for (const tick of ticks) {
      if (tick < low || tick > high) continue
      const line = block(axis, "i", "")
      line.style.setProperty("--x", at(tick))
      block(line, "span", "", format(tick))
      rules.push(`linear-gradient(var(--border) 0 0) ${at(tick)} 0 / 1px 100% no-repeat`)
    }
    if (reference) {
      const line = block(axis, "i", "at-amounts-reference")
      line.style.setProperty("--x", at(reference.value))
      block(line, "span", "", reference.label ?? format(reference.value))
      rules.unshift(
        `repeating-linear-gradient(var(--ink-2) 0 4px, transparent 4px 7px) ${at(reference.value)} 0 / 1.5px 100% no-repeat`
      )
    }
    if (rules.length) grid.style.setProperty("--rules", rules.join())
    let place = 0
    rows.forEach((row, i) => {
      if (opens[i])
        block(grid, "p", "at-amounts-heading", row.heading).style.setProperty("--row", ++place)
      const line = block(grid, "div", "at-amounts-row")
      line.style.setProperty("--row", ++place)
      line.style.setProperty("--order", i)
      const color = colorOf(row)
      if (color) line.style.setProperty("--swatch", ink(color))
      const name = block(line, "span", "at-amounts-label", row.label)
      if (row.note) block(name, "small", "", row.note)
      const track = block(line, "span", "at-amounts-track")
      track.setAttribute("aria-hidden", "true")
      const bar = (kind, a, b) => {
        const node = block(track, "i", kind)
        node.style.setProperty("--x", at(Math.min(a, b)))
        node.style.setProperty(
          "--w",
          `${((100 * Math.abs(b - a)) / (high - low || 1)).toFixed(3)}%`
        )
        return node
      }
      if (bars) {
        if (max !== undefined) bar("at-amounts-whole", low, high)
        bar("at-amounts-bar at-lit", 0, row.value).toggleAttribute("data-below", row.value < 0)
      } else {
        if (row.low !== undefined && row.high !== undefined)
          bar("at-amounts-range", row.low, row.high)
        if (row.from !== undefined) {
          bar("at-amounts-link", row.from, row.value)
          block(track, "i", "at-amounts-from").style.setProperty("--x", at(row.from))
        }
        block(track, "i", "at-amounts-value").style.setProperty("--x", at(row.value))
      }
      const reading = block(line, "span", "at-amounts-reading")
      if (row.from !== undefined) block(reading, "span", "", format(row.from))
      block(reading, "strong", "", format(row.value))
    })
  }
  update(options)
  return { root, update, destroy: () => root.remove() }
}

const DAY = 864e5
/** A date as its first moment, or as its last for the day a stretch ends on. */
const moment = (value, end) => {
  if (typeof value !== "string") return value
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? Date.parse(value) + (end ? DAY : 0) : Number.NaN
}
const dayOf = (at) => new Date(at).toISOString().slice(0, 10)
const dated = (at, parts) => new Date(at).toLocaleDateString("en-US", { timeZone: "UTC", ...parts })

/** The first days of weeks, months or years, with a long and a short name for each. */
function dateTicks(low, high, room) {
  const days = (high - low) / DAY
  const ticks = []
  // Past two months, the names of the months say more than dates do.
  const step = [1, 2, 7, ...(days > 62 ? [] : [14])].find((n) => days / n <= Math.min(8, room))
  if (step) {
    // Weeks start on a Monday, and day 0 was a Thursday. Shorter steps start with the axis.
    const shift = step < 7 ? Math.ceil(low / DAY) : 4
    let month
    for (let day = Math.ceil((low / DAY - shift) / step) * step + shift; day * DAY < high; ) {
      const at = day * DAY
      const long = dated(at, { month: "short", day: "numeric" })
      ticks.push({ at, long, short: month === dayOf(at).slice(0, 7) ? long.split(" ")[1] : long })
      month = dayOf(at).slice(0, 7)
      day += step
    }
    return ticks
  }
  const span =
    [1, 3, 6, 12, 24, 60, 120].find((n) => days / (30.4 * n) <= Math.min(12.5, room)) ?? 240
  const first = new Date(low)
  let month = Math.floor((first.getUTCFullYear() * 12 + first.getUTCMonth()) / span) * span
  for (; ; month += span) {
    const at = Date.UTC(Math.floor(month / 12), month % 12)
    if (at >= high) return ticks
    if (at < low) continue
    const year = days > 366 && month % 12 === 0
    const name = (length) => dated(at, year ? { year: "numeric" } : { month: length })
    ticks.push({ at, long: name("long"), short: name("short") })
  }
}

/** Stretches on one axis, a row for each item: what was kept, running or booked, and when.
 * Dates are "YYYY-MM-DD" and a stretch includes its last day; plain numbers work too.
 * Without `from` it began before the axis, and without `to` it is still going. */
export function spans(parent, options) {
  const root = block(parent, "div", "at-amounts at-spans")
  root.dataset.mark = "span"
  const key = block(root, "div", "")
  const grid = block(root, "div", "at-amounts-grid")
  const axis = block(grid, "div", "at-amounts-axis")
  axis.setAttribute("aria-hidden", "true")
  const tip = block(root, "div", "at-tip")
  tip.hidden = true
  let config
  let built
  let bars = []
  let low
  let high
  let days
  let timer = 0

  const at = (value) => (100 * (value - low)) / (high - low)
  const say = (value) => (config.x?.format ?? ((v) => v.toLocaleString("en")))(value)
  const words = ({ from, to }) => {
    if (from === undefined && to === undefined) return "Throughout"
    if (!days) {
      if (from === undefined) return `Until ${say(to)}`
      return to === undefined ? `From ${say(from)}` : `${say(from)} to ${say(to)}`
    }
    const years = from && to && from.slice(0, 4) !== to.slice(0, 4)
    const name = (day) =>
      dated(Date.parse(day), {
        month: "long",
        day: "numeric",
        ...(years && { year: "numeric" }),
      })
    if (!from) return `Until ${name(to)}`
    if (!to) return `Since ${name(from)}`
    if (from === to) return name(from)
    const together = from.slice(0, 7) === to.slice(0, 7)
    return `${name(from)} to ${together ? Number(to.slice(8)) : name(to)}`
  }
  const length = ({ from, to }) => {
    if (from === undefined || to === undefined) return ""
    if (!days) return say(to - from)
    const count = Math.round((moment(to, true) - moment(from)) / DAY)
    return count === 1 ? "1 day" : `${count.toLocaleString("en")} days`
  }

  // The lines, the shaded stretches and their names depend on the width.
  function measureAxis() {
    const { x = {}, zones = [], rules = [] } = config
    axis.replaceChildren()
    const width = axis.clientWidth || 600
    const font = getComputedStyle(root).fontFamily
    const wide = (text, weight = 400) => measure(text, `${weight} 13px ${font}`)
    const pieces = []
    const put = (name, from, to) => {
      const node = block(axis, "i", name)
      node.style.setProperty("--x", `${from.toFixed(3)}%`)
      if (to !== undefined) node.style.setProperty("--w", `${(to - from).toFixed(3)}%`)
      return node
    }
    // Names above the rows step up a line where they would meet.
    const names = []
    const title = (text, place) => {
      const size = wide(text, 600)
      const start = Math.min(Math.max(place(size), 0), Math.max(0, width - size))
      let level = 0
      while (
        names.some((n) => n.level === level && start < n.end + 14 && start + size > n.start - 14)
      )
        level++
      names.push({ start, end: start + size, level })
      const node = block(axis, "b", "at-spans-name", text)
      node.style.setProperty("--x", `${start.toFixed(1)}px`)
      node.style.setProperty("--level", level)
      return level
    }
    for (const zone of zones) {
      const from = Math.max(low, zone.from === undefined ? low : moment(zone.from))
      const to = Math.min(high, zone.to === undefined ? high : moment(zone.to, true))
      if (to <= from) continue
      const [a, b] = [at(from), at(to)]
      put("at-spans-zone", a, b)
      const where = `${b - a > 99.9 ? 0 : ((100 * a) / (100 - b + a)).toFixed(3)}% 0 / ${(b - a).toFixed(3)}% 100% no-repeat`
      pieces.push(`var(--at-hatch) ${where}`)
      if (zone.label) title(zone.label, (size) => (width * (a + b)) / 200 - size / 2)
    }
    for (const rule of rules) {
      const value = moment(rule.x)
      if (value < low || value > high) continue
      const x = at(value)
      const node = put("at-amounts-reference", x)
      pieces.unshift(
        `repeating-linear-gradient(var(--ink-2) 0 4px, transparent 4px 7px) ${x.toFixed(3)}% 0 / 1.5px 100% no-repeat`
      )
      const level = rule.label
        ? title(rule.label, (size) => (width * x) / 100 - (x > 50 ? size - 4 : 4))
        : 0
      node.style.setProperty("--level", level)
    }
    const room = width / (days ? 70 : 80)
    const own = x.ticks?.map((value) => {
      const text = x.format ? x.format(value) : days ? undefined : say(value)
      const name = text ?? dated(moment(value), { month: "short", day: "numeric" })
      return { at: moment(value), long: name, short: name }
    })
    const ticks =
      own ??
      (days
        ? dateTicks(low, high, room).map((tick) =>
            x.format
              ? { ...tick, long: x.format(dayOf(tick.at)), short: x.format(dayOf(tick.at)) }
              : tick
          )
        : niceTicks(low, high, Math.max(2, Math.floor(room))).map((value) => ({
            at: value,
            long: say(value),
            short: say(value),
          })))
    const shown = ticks.filter((tick) => tick.at >= low && tick.at <= high)
    // A date names the stretch after its line, so the name has to fit in there.
    const space = shown.map(
      (tick, i) =>
        (width * (at(shown[i + 1]?.at ?? high) - at(tick.at))) / 100 + (shown[i + 1] ? 0 : 6)
    )
    const fits = (tick, name, i) => !days || wide(tick[name]) + 11 <= space[i]
    const name =
      shown.filter((tick, i) => fits(tick, "long", i)).length >= shown.length - 1 ? "long" : "short"
    shown.forEach((tick, i) => {
      const x = at(tick.at)
      const line = put("", x)
      const text = [name, "short"].find((which) => fits(tick, which, i))
      if (text) block(line, "span", "", tick[text])
      pieces.push(`linear-gradient(var(--border) 0 0) ${x.toFixed(3)}% 0 / 1px 100% no-repeat`)
    })
    grid.style.setProperty("--rules", pieces.join())
    grid.style.setProperty("--levels", Math.max(0, ...names.map((n) => n.level + 1)))
  }

  function build(rows) {
    for (const node of [...grid.children]) if (node !== axis) node.remove()
    grid.style.setProperty("--rows", rows.length)
    bars = rows.map((row, i) => {
      const line = block(grid, "div", "at-amounts-row")
      line.style.setProperty("--row", i + 1)
      line.style.setProperty("--order", i)
      const name = block(line, "span", "at-amounts-label", row.label)
      if (row.note) block(name, "small", "", row.note)
      const track = block(line, "span", "at-amounts-track")
      track.setAttribute("role", "img")
      return { track, nodes: row.spans.map(() => block(track, "i", "at-span at-lit")) }
    })
  }

  function update(next) {
    const again = config !== undefined
    config = { ...config, ...next }
    const { label, rows, x = {}, zones = [], rules = [] } = config
    const every = [...(rows ?? []).flatMap((row) => row.spans ?? []), ...zones]
    const given = [
      ...every.flatMap(({ from, to }) => [from, to]),
      x.min,
      x.max,
      ...rules.map((rule) => rule.x),
      ...(x.ticks ?? []),
    ].filter((value) => value !== undefined)
    days = given.some((value) => typeof value === "string")
    if (
      !label ||
      !rows?.length ||
      rows.some((row) => !row.label || !Array.isArray(row.spans)) ||
      given.some(
        (value) => !Number.isFinite(moment(value)) || (typeof value === "string") !== days
      ) ||
      every.some((s) => moment(s.from) >= moment(s.to, true))
    )
      throw new Error(
        'Spans need a label and rows with a label and spans, whose from and to are all "YYYY-MM-DD" or all numbers, in order'
      )
    const edge = (name, end) =>
      every.map((s) => moment(s[name], end)).filter((value) => value !== undefined)
    low = moment(x.min) ?? Math.min(...edge("from"), ...edge("to", true))
    high = moment(x.max, true) ?? Math.max(...edge("to", true), ...edge("from"))
    if (!days && x.min === undefined && low >= 0 && low < 0.45 * high) low = 0
    if (!(high > low)) throw new Error("Spans need an axis that ends after it starts")

    root.setAttribute("role", "group")
    root.setAttribute("aria-label", label)
    root.toggleAttribute("data-dated", days)
    root.classList.toggle("at-draw", !again)
    key.replaceChildren()
    if (config.key) legend(key, config.key)
    // Rows that keep their shape keep their marks, which glide to the new places.
    const shapeOf = JSON.stringify(rows.map((row) => [row.label, row.note, row.spans.length]))
    if (shapeOf !== built) build(rows)
    built = shapeOf
    rows.forEach((row, i) => {
      const { track, nodes } = bars[i]
      const text = row.spans.map((s) => (s.label ? `${s.label}, ${words(s)}` : words(s)))
      track.setAttribute("aria-label", `${row.label}: ${text.join("; ") || "nothing"}`)
      const places = row.spans.map(({ from, to }) => [
        from === undefined ? Number.NEGATIVE_INFINITY : moment(from),
        to === undefined ? Number.POSITIVE_INFINITY : moment(to, true),
      ])
      nodes.forEach((node, j) => {
        const [from, to] = places[j]
        const [a, b] = [from, to].map((value) => at(Math.min(Math.max(value, low), high)))
        node.style.setProperty("--x", `${a.toFixed(3)}%`)
        node.style.setProperty("--w", `${(b - a).toFixed(3)}%`)
        const color = row.spans[j].color ?? row.color
        node.style.setProperty("--swatch", color === "muted" ? "var(--at-ended)" : ink(color))
        node.toggleAttribute("data-faint", Boolean(row.spans[j].faint))
        node.toggleAttribute("data-out", b <= a)
        node.dataset.open = [from < low && "start", to > high && "end"].filter(Boolean).join(" ")
        node.dataset.joined = [
          places.some((place) => place[1] === from) && "start",
          places.some((place) => place[0] === to) && "end",
        ]
          .filter(Boolean)
          .join(" ")
      })
    })
    rest()
    measureAxis()
  }

  function rest() {
    clearTimeout(timer)
    tip.hidden = true
  }
  // The whole height of a row answers, which a finger finds more easily than the bar.
  function inspect(event) {
    const index = bars.findIndex(({ track }) => track.parentNode.contains(event.target))
    const { track, nodes } = bars[index] ?? {}
    const over = nodes?.findIndex((node) => {
      const box = node.getBoundingClientRect()
      return (
        !node.hasAttribute("data-out") &&
        event.clientX >= box.left - 3 &&
        event.clientX <= box.right + 3
      )
    })
    if (!track || over < 0) return rest()
    const row = config.rows[index]
    const found = row.spans[over]
    tip.replaceChildren()
    block(tip, "strong", "", found.label ?? row.label)
    const line = block(tip, "span", "")
    line.style.setProperty("--swatch", nodes[over].style.getPropertyValue("--swatch"))
    block(line, "i", "").toggleAttribute("data-faint", Boolean(found.faint))
    block(line, "b", "", words(found))
    if (length(found)) block(tip, "small", "", length(found))
    tip.hidden = false
    const box = nodes[over].getBoundingClientRect()
    const home = root.getBoundingClientRect()
    const x = box.left - home.left + box.width / 2 - tip.offsetWidth / 2
    tip.style.translate = `${Math.max(0, Math.min(home.width - tip.offsetWidth, x))}px ${
      box.top - home.top - tip.offsetHeight - 9
    }px`
    clearTimeout(timer)
    if (event.pointerType === "touch") timer = setTimeout(rest, 2800)
  }
  grid.addEventListener("pointermove", inspect)
  grid.addEventListener("pointerdown", inspect)
  grid.addEventListener("pointerleave", (event) => {
    if (event.pointerType !== "touch") rest()
  })

  update(options)
  let width = root.clientWidth
  const observer = new ResizeObserver(() => {
    if (root.clientWidth === width) return
    width = root.clientWidth
    rest()
    measureAxis()
  })
  observer.observe(root)
  document.fonts?.ready.then(() => root.isConnected && measureAxis())
  return {
    root,
    update,
    destroy() {
      clearTimeout(timer)
      observer.disconnect()
      root.remove()
    },
  }
}
