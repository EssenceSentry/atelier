import type { VizTokens } from "./viz"

/**
 * How a Mermaid diagram is drawn, apart from its colours and type, which come
 * from the page's tokens.
 */
export type MermaidStyle = {
  /**
   * `frame` draws content on raised paper cards, each set in a band of colour,
   * one hue per node, with connectors in the colours of what they join.
   * `print` is black on white with no colour, shading or shadow, whatever the
   * page's theme: a figure for a paper or a LaTeX document.
   */
  fill: "frame" | "print"
}

export const MERMAID_FILLS = ["frame", "print"] as const
export const MERMAID_DEFAULT: MermaidStyle = { fill: "frame" }

/** Close to the type of a LaTeX document, falling back to the system's serif. */
const PRINT_FONT =
  '"Latin Modern Roman", "CMU Serif", "Computer Modern", "Times New Roman", Times, serif'
/** Steps of ink for categories in print. */
const PRINT_GREYS = [0.85, 0.6, 0.4, 0.25, 0.14, 0.7]
const DENSE = /^\s*(classDiagram|erDiagram|requirementDiagram)/m

type Rgb = [number, number, number]

let probe: CanvasRenderingContext2D | null = null

/**
 * A token as plain red, green and blue. Tokens arrive in whatever notation
 * the browser computed, and Mermaid's colour maths reads only the oldest
 * ones, so each is painted and read back. A translucent colour is flattened
 * over `over`.
 */
function rgb(colour: string, over: Rgb = [255, 255, 255]): Rgb {
  probe ??= document.createElement("canvas").getContext("2d", { willReadFrequently: true })
  if (!probe) return over
  probe.fillStyle = `rgb(${over.join(" ")})`
  probe.fillRect(0, 0, 1, 1)
  probe.fillStyle = colour || "transparent"
  probe.fillRect(0, 0, 1, 1)
  const [r, g, b] = probe.getImageData(0, 0, 1, 1).data
  return [r, g, b]
}
const hex = (c: Rgb) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`
/** `amount` of `b` laid over `a`. */
const mix = (a: Rgb, b: Rgb, amount: number): Rgb => [
  a[0] + (b[0] - a[0]) * amount,
  a[1] + (b[1] - a[1]) * amount,
  a[2] + (b[2] - a[2]) * amount,
]
const luminance = ([r, g, b]: Rgb) => {
  const lin = (v: number) =>
    v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}
/** The face of a framed node: paper on a light page, a lifted surface on a dark one. */
const cardFace = (surface: Rgb) =>
  luminance(surface) < 0.2 ? mix(surface, [255, 255, 255], 0.1) : ([255, 255, 255] as Rgb)
/** White or near-black, whichever reads on `fill`. */
const on = (fill: Rgb): Rgb => (luminance(fill) > 0.36 ? [20, 22, 30] : [255, 255, 255])

/**
 * Mermaid options that draw every diagram type from the page's tokens. Spread
 * the result into `mermaid.initialize` beside your own security settings.
 */
export function mermaidConfig(
  t: VizTokens,
  style: MermaidStyle = MERMAID_DEFAULT,
  {
    radius = 10,
    source = "",
  }: {
    radius?: number
    /** The diagram's text. Boxes of rows are framed differently from single cards. */
    source?: string
  } = {}
) {
  // Print ignores the page: black ink on white paper in either theme.
  const print = style.fill === "print"
  const surface: Rgb = print ? [255, 255, 255] : rgb(t.surface)
  const ink: Rgb = print ? [0, 0, 0] : rgb(t.ink, surface)
  const text: Rgb = print ? [0, 0, 0] : rgb(t.text, surface)
  const border = print ? mix(surface, ink, 0.5) : rgb(t.border, surface)
  const grid = print ? mix(surface, ink, 0.25) : rgb(t.grid, surface)
  const font = print ? PRINT_FONT : t.font
  const accent = print ? ink : rgb(t.primary, surface)
  /** Lines between things. */
  const strong = print ? ink : mix(surface, ink, 0.6)
  // Categories: the validated series, or steps of grey that survive a
  // black-and-white printer.
  const series: Rgb[] = print
    ? PRINT_GREYS.map((step) => mix(surface, ink, step))
    : t.series.map((c) => rgb(c, surface))
  const slot = (i: number) => series[i % series.length]
  // Past the last slot a paler step of the same hues, so a ninth slice is
  // still distinct from the third without inventing a hue.
  const wide = (i: number) => (i < series.length ? slot(i) : mix(surface, slot(i), 0.5))

  const framed = !print && !DENSE.test(source)
  const nodeFill = framed ? cardFace(surface) : surface
  const nodeEdge = print ? ink : mix(surface, ink, 0.5)
  const nodeText = ink
  // Nodes carry the colour, so what groups them stays neutral.
  const group = mix(surface, ink, print ? 0 : 0.03)
  const groupEdge = mix(surface, ink, print ? 0.6 : 0.22)
  const quiet = mix(surface, ink, 0.05)
  const warning = print ? ink : rgb(t.warning, surface)
  const critical = print ? ink : rgb(t.critical, surface)
  // Areas that carry a category are a soft wash of it.
  const area = (i: number) => mix(surface, slot(i), print ? 0.5 : 0.18)
  const areaText = (_i: number) => ink

  const vars: Record<string, unknown> = {
    darkMode: !print && luminance(surface) < 0.2,
    background: hex(surface),
    fontFamily: font,
    fontSize: "14px",
    primaryColor: hex(nodeFill),
    primaryTextColor: hex(nodeText),
    primaryBorderColor: hex(nodeEdge),
    secondaryColor: hex(group),
    secondaryTextColor: hex(ink),
    secondaryBorderColor: hex(groupEdge),
    tertiaryColor: hex(quiet),
    tertiaryTextColor: hex(ink),
    tertiaryBorderColor: hex(border),
    lineColor: hex(strong),
    textColor: hex(ink),
    titleColor: hex(ink),
    mainBkg: hex(nodeFill),
    nodeBorder: hex(nodeEdge),
    nodeTextColor: hex(nodeText),
    clusterBkg: hex(group),
    clusterBorder: hex(groupEdge),
    edgeLabelBackground: hex(surface),
    labelColor: hex(ink),
    altBackground: hex(quiet),
    errorBkgColor: hex(mix(surface, critical, 0.16)),
    errorTextColor: hex(ink),

    noteBkgColor: hex(mix(surface, warning, print ? 0.06 : 0.16)),
    noteBorderColor: hex(mix(surface, warning, print ? 1 : 0.5)),
    noteTextColor: hex(ink),

    actorBkg: hex(nodeFill),
    actorBorder: hex(nodeEdge),
    actorTextColor: hex(nodeText),
    actorLineColor: hex(mix(surface, ink, 0.35)),
    signalColor: hex(ink),
    signalTextColor: hex(ink),
    labelBoxBkgColor: hex(group),
    labelBoxBorderColor: hex(groupEdge),
    labelTextColor: hex(ink),
    loopTextColor: hex(ink),
    activationBkgColor: hex(mix(surface, accent, 0.22)),
    activationBorderColor: hex(nodeEdge),
    sequenceNumberColor: hex(on(ink)),

    sectionBkgColor: hex(quiet),
    altSectionBkgColor: hex(surface),
    sectionBkgColor2: hex(quiet),
    taskBkgColor: hex(mix(surface, accent, 0.26)),
    taskBorderColor: hex(mix(surface, accent, 0.7)),
    taskTextColor: hex(ink),
    taskTextLightColor: hex(ink),
    taskTextDarkColor: hex(ink),
    taskTextOutsideColor: hex(ink),
    taskTextClickableColor: hex(accent),
    activeTaskBkgColor: hex(mix(surface, accent, 0.46)),
    activeTaskBorderColor: hex(accent),
    doneTaskBkgColor: hex(mix(surface, ink, 0.14)),
    doneTaskBorderColor: hex(mix(surface, ink, 0.34)),
    critBkgColor: hex(mix(surface, critical, 0.3)),
    critBorderColor: hex(critical),
    gridColor: hex(grid),
    todayLineColor: hex(critical),

    pieTitleTextColor: hex(ink),
    pieSectionTextColor: hex(on(slot(0))),
    pieLegendTextColor: hex(ink),
    pieStrokeColor: hex(surface),
    pieStrokeWidth: "2px",
    pieOuterStrokeColor: hex(border),
    pieOuterStrokeWidth: "1px",
    pieOpacity: "1",

    quadrant1Fill: hex(mix(surface, accent, 0.16)),
    quadrant2Fill: hex(mix(surface, accent, 0.1)),
    quadrant3Fill: hex(mix(surface, accent, 0.04)),
    quadrant4Fill: hex(mix(surface, accent, 0.07)),
    quadrant1TextFill: hex(text),
    quadrant2TextFill: hex(text),
    quadrant3TextFill: hex(text),
    quadrant4TextFill: hex(text),
    quadrantPointFill: hex(accent),
    quadrantPointTextFill: hex(ink),
    quadrantXAxisTextFill: hex(ink),
    quadrantYAxisTextFill: hex(ink),
    quadrantInternalBorderStrokeFill: hex(border),
    quadrantExternalBorderStrokeFill: hex(mix(surface, ink, 0.3)),
    quadrantTitleFill: hex(ink),

    xyChart: {
      backgroundColor: "transparent",
      titleColor: hex(ink),
      xAxisLabelColor: hex(text),
      xAxisTitleColor: hex(ink),
      xAxisTickColor: hex(grid),
      xAxisLineColor: hex(mix(surface, ink, 0.3)),
      yAxisLabelColor: hex(text),
      yAxisTitleColor: hex(ink),
      yAxisTickColor: hex(grid),
      yAxisLineColor: hex(mix(surface, ink, 0.3)),
      plotColorPalette: series.map(hex).join(","),
    },

    requirementBackground: hex(nodeFill),
    requirementBorderColor: hex(nodeEdge),
    requirementBorderSize: "1",
    requirementTextColor: hex(nodeText),
    relationColor: hex(strong),
    relationLabelBackground: hex(surface),
    relationLabelColor: hex(ink),

    archEdgeColor: hex(strong),
    archEdgeArrowColor: hex(strong),
    archEdgeWidth: "2",
    archGroupBorderColor: hex(groupEdge),
    archGroupBorderWidth: "1.5px",

    commitLabelColor: hex(ink),
    commitLabelBackground: hex(quiet),
    commitLabelFontSize: "11px",
    tagLabelColor: hex(ink),
    tagLabelBackground: hex(mix(surface, accent, 0.14)),
    tagLabelBorder: hex(mix(surface, accent, 0.5)),
    tagLabelFontSize: "11px",
    gitInv0: hex(on(slot(0))),
  }
  for (let i = 0; i < 12; i++) {
    vars[`pie${i + 1}`] = hex(wide(i))
    vars[`cScale${i}`] = hex(area(i))
    vars[`cScaleLabel${i}`] = hex(areaText(i))
    vars[`cScaleInv${i}`] = hex(slot(i))
    vars[`cScalePeer${i}`] = hex(mix(surface, slot(i), 0.5))
    vars[`fillType${i}`] = hex(mix(surface, slot(i), 0.16))
  }
  for (let i = 0; i < 8; i++) {
    vars[`git${i}`] = hex(slot(i))
    vars[`gitBranchLabel${i}`] = hex(on(slot(i)))
    vars[`gitInv${i}`] = hex(on(slot(i)))
  }

  // Corners follow the theme's shape.
  const corners = `.node rect, .cluster rect, rect.actor, .note, .labelBox, g.classGroup rect, .entityBox, .task, .section { rx: ${radius}px; ry: ${radius}px; }`
  return {
    theme: "base" as const,
    look: "classic" as const,
    fontFamily: font,
    themeVariables: vars,
    themeCSS: `${corners}
.edgeLabel, .messageText, .loopText, .noteText, .taskText, .sectionTitle, .titleText { font-family: ${font}; }
.nodeLabel, text.actor { font-weight: 500; }
.cluster-label, .cluster text { font-weight: 600; font-size: 12px; fill: ${hex(text)}; }
.flowchart-link, .messageLine0, .messageLine1, .relation, .transition, .relationshipLine { stroke-width: 1.5px; stroke-linecap: round; stroke-linejoin: round; }
text[class*="doneText"], text[class*="critText"], text[class*="activeText"] { fill: ${hex(ink)} !important; }
.actor-line { stroke: ${hex(mix(surface, ink, 0.28))}; stroke-width: 1px; stroke-dasharray: 3 5; }
.cluster rect { rx: ${radius + 4}px; ry: ${radius + 4}px; }`,
    flowchart: {
      htmlLabels: false,
      // A framed node keeps its label clear of the band around it.
      padding: framed ? 32 : 18,
      curve: "basis" as const,
    },
    sequence: { useMaxWidth: true, actorMargin: 56, mirrorActors: false, height: framed ? 76 : 65 },
    state: { padding: framed ? 16 : 8 },
    gantt: { barHeight: 24, barGap: 6, topPadding: 56, fontSize: 12, sectionFontSize: 12 },
  }
}

/** Mermaid's Sankey colours its nodes from a fixed palette; use the series instead. */
function recolourSankey(root: Element, series: string[]) {
  if (!root.querySelector(".node-labels") || !root.querySelector(".links")) return
  const swap = new Map<string, string>()
  for (const node of root.querySelectorAll(".nodes rect[fill]")) {
    const old = node.getAttribute("fill") as string
    if (!swap.has(old)) swap.set(old, series[swap.size % series.length])
  }
  for (const attribute of ["fill", "stroke", "stop-color"])
    for (const el of root.querySelectorAll(`[${attribute}]`)) {
      const next = swap.get(el.getAttribute(attribute) as string)
      if (next) el.setAttribute(attribute, next)
    }
}

const SVG = "http://www.w3.org/2000/svg"
// Diagrams made of boxes joined by lines. The rest (charts, mindmaps, boards)
// already carry a colour per category and are left as Mermaid draws them.
/**
 * Finishes a rendered diagram the way the theme finishes a panel: node fills
 * become gradients, nodes lift off the page on a soft shadow, and edge labels
 * sit on the surface. Call it on the element holding Mermaid's SVG; what it
 * adds is plain SVG, so an exported file keeps it.
 */
export function polishMermaid(root: Element, t: VizTokens, style: MermaidStyle = MERMAID_DEFAULT) {
  const svg = root.querySelector("svg")
  if (!svg) return
  const kind = svg.getAttribute("aria-roledescription") ?? ""
  const set = (el: Element, name: string, value: string) =>
    (el as SVGElement).style.setProperty(name, value, "important")
  // Edge labels sit on a chip of the surface, so the line never runs through the words.
  const chips = (colour: string) => {
    for (const chip of svg.querySelectorAll("g > rect.background")) {
      set(chip, "fill", colour)
      // Mermaid draws the chip half transparent, which lets the line show through.
      set(chip, "opacity", "1")
      chip.setAttribute("rx", "5")
    }
  }
  if (style.fill === "print") {
    const paper: Rgb = [255, 255, 255]
    recolourSankey(
      root,
      PRINT_GREYS.map((step) => hex(mix(paper, [0, 0, 0], step)))
    )
    chips(hex(paper))
    // The figure carries its own paper, so it reads on a dark page too.
    svg.style.setProperty("background", hex(paper))
    return
  }
  const surface = rgb(t.surface)
  const ink = rgb(t.ink, surface)
  recolourSankey(
    root,
    t.series.map((c) => hex(rgb(c, surface)))
  )
  chips(hex(surface))
  const dark = luminance(surface) < 0.2
  const id = svg.id || "mermaid"
  const defs = document.createElementNS(SVG, "defs")
  const gradient = (name: string, stops: Rgb[], vertical: boolean) => {
    const el = document.createElementNS(SVG, "linearGradient")
    el.id = `${id}-${name}`
    for (const [k, v] of Object.entries({ x1: 0, y1: 0, x2: vertical ? 0 : 1, y2: 1 }))
      el.setAttribute(k, String(v))
    stops.forEach((stop, i) => {
      const s = document.createElementNS(SVG, "stop")
      s.setAttribute("offset", String(i / (stops.length - 1)))
      s.setAttribute("stop-color", hex(stop))
      el.append(s)
    })
    defs.append(el)
    return `url(#${el.id})`
  }
  const shadow = (name: string, colour: Rgb, opacity: number, dy: number, blur: number, dx = 0) => {
    const el = document.createElementNS(SVG, "filter")
    el.id = `${id}-${name}`
    for (const [k, v] of Object.entries({ x: "-30%", y: "-30%", width: "160%", height: "190%" }))
      el.setAttribute(k, v)
    const drop = document.createElementNS(SVG, "feDropShadow")
    for (const [k, v] of Object.entries({
      dx,
      dy,
      stdDeviation: blur,
      "flood-color": hex(colour),
      "flood-opacity": opacity,
    }))
      drop.setAttribute(k, String(v))
    el.append(drop)
    defs.append(el)
    return `url(#${el.id})`
  }

  {
    svg.prepend(defs)
    const count = Math.max(t.series.length, 1)
    const hueOf = (i: number) => rgb(t.series[i % count] ?? t.primary, surface)
    const face = cardFace(surface)
    const bands = new Map<number, string>()
    frameDiagram(svg, defs, id, kind, {
      // The colour of a node's band. Swap `series` for the accent pair to
      // draw every node in the theme's own gradient instead.
      band: (i) => {
        const slot = i % count
        if (!bands.has(slot)) {
          const hue = hueOf(slot)
          const lit = mix(hue, [255, 255, 255], dark ? 0.12 : 0.3)
          bands.set(slot, gradient(`band-${slot}`, [lit, hue, mix(hue, [8, 10, 40], 0.3)], false))
        }
        return bands.get(slot) as string
      },
      // In the dark the hues are already light tints; in the light they are
      // deepened a little, so a thin line holds against the page.
      hues: t.series.map((c) =>
        hex(dark ? rgb(c, surface) : mix(rgb(c, surface), [8, 10, 40], 0.08))
      ),
      tint: (i) => hex(mix(face, hueOf(i), dark ? 0.16 : 0.09)),
      face: hex(face),
      well: hex(mix(surface, dark ? [255, 255, 255] : ink, dark ? 0.04 : 0.03)),
      line: hex(mix(surface, ink, dark ? 0.3 : 0.3)),
      neutral: hex(mix(surface, ink, dark ? 0.55 : 0.6)),
      critical: hex(rgb(t.critical, surface)),
      ink: hex(ink),
      lift: shadow("lift", [0, 0, 0], dark ? 0.6 : 0.3, 2.5, 2.2, 1.5),
      shade: dark ? 0.55 : 0.26,
      set,
    })
  }
}

type Frame = {
  /** A gradient of the hue in a slot, for bands and solid marks. */
  band: (index: number) => string
  /** The hues as flat colours, for lines. */
  hues: string[]
  /** A faint wash of a hue over the card face. */
  tint: (index: number) => string
  face: string
  well: string
  line: string
  neutral: string
  critical: string
  ink: string
  lift: string
  shade: number
  set: (el: Element, name: string, value: string) => void
}

/**
 * Carries one idea to every diagram type: content sits on paper cards, colour
 * is a band around the card, and lines take the colour of what they join.
 */
function frameDiagram(svg: SVGSVGElement, defs: Element, id: string, kind: string, k: Frame) {
  const { band, hues, tint, face, well, line, neutral, lift, set } = k
  const all = (selector: string) => [...svg.querySelectorAll(selector)]
  const flat = (i: number) => hues[i % Math.max(hues.length, 1)] ?? neutral
  /** Numbers elements by the colour Mermaid gave them, so a category keeps one hue. */
  const slots = (elements: Element[]) => {
    const seen = new Map<string, number>()
    const found = new Map<Element, number>()
    for (const el of elements) {
      const colour = getComputedStyle(el).fill
      if (!seen.has(colour)) seen.set(colour, seen.size)
      found.set(el, seen.get(colour) as number)
    }
    return (el: Element) => found.get(el) ?? 0
  }
  /** A card edged in its hue: for shapes too small or too detailed to layer. */
  const edged = (el: Element, i: number, stroke = band(i), width = 3) => {
    const group = el.tagName === "g"
    for (const part of group ? el.querySelectorAll(":scope > path, :scope > g > path") : [el]) {
      const has = (attribute: string) => (part.getAttribute(attribute) ?? "none") !== "none"
      if (!group || has("fill")) set(part, "fill", face)
      if (!group || has("stroke")) {
        set(part, "stroke", stroke)
        set(part, "stroke-width", `${width}px`)
        // Mermaid draws a box's sides as separate strokes; square ends close
        // the corners a thick edge would otherwise leave notched.
        if (group) set(part, "stroke-linecap", "square")
      }
    }
    set(el, "filter", lift)
    el.setAttribute("data-hue", String(i))
  }

  if (/class|^er$|requirement/i.test(kind)) {
    // Boxes of rows: the card keeps its rows, banded in a wash of its hue.
    all(".node > .label-container, .node > .outer-path").forEach((el, i) => {
      edged(el, i)
      const node = el.parentElement as Element
      for (const row of node.querySelectorAll("[class*='row-rect'] path")) {
        const even = row.parentElement?.getAttribute("class")?.includes("even")
        if ((row.getAttribute("fill") ?? "none") !== "none") set(row, "fill", even ? tint(i) : face)
        set(row, "stroke", "none")
      }
      for (const rule of node.querySelectorAll(".divider path")) {
        set(rule, "stroke", flat(i))
        set(rule, "stroke-opacity", "0.45")
      }
      // The edge goes on last, so rows and rules end under it, not over it.
      for (const side of el.querySelectorAll(":scope > path, :scope > g > path"))
        if (
          (side.getAttribute("stroke") ?? "none") !== "none" &&
          (side.getAttribute("fill") ?? "none") === "none"
        ) {
          const moved = el.getAttribute("transform")
          if (moved && !side.getAttribute("transform")) side.setAttribute("transform", moved)
          node.querySelector(":scope > g.label")?.before(side) ?? node.append(side)
        }
    })
    styleEdges(svg, defs, id, k, "", "path.relation, path.relationshipLine")
  } else if (/mindmap|timeline/i.test(kind)) {
    frameNodes(svg, k, ".node circle.label-container")
    // The root's label was drawn for a solid disc; it now sits on paper.
    for (const text of all(".node:has(> circle[data-layer]) :is(text, tspan, foreignObject *)")) {
      set(text, "fill", k.ink)
      set(text, "color", k.ink)
    }
    const cards = all("path.node-bkg")
    const slot = slots(cards)
    // The root took the first hue, so a mindmap's branches start at the second.
    const shift = all("[data-layer='well']").length
    for (const el of cards) edged(el, slot(el) + shift, band(slot(el) + shift), 2.5)
    for (const rule of all("line[class*='node-line']")) set(rule, "stroke", "none")
    styleEdges(svg, defs, id, k, "", "path.edge")
  } else if (/journey/i.test(kind)) {
    const cards = all("rect.journey-section, rect.task")
    const slot = slots(cards)
    for (const el of cards) edged(el, slot(el), band(slot(el)), 2.5)
  } else if (/gantt/i.test(kind)) {
    // A task is a card; the colour of its edge says what state it is in.
    for (const el of all("rect.task")) {
      const state = el.getAttribute("class") ?? ""
      if (/done/.test(state)) edged(el, 0, neutral, 1.5)
      else if (/crit/.test(state)) edged(el, 0, k.critical, 2.5)
      else if (/active/.test(state)) edged(el, 3, band(3), 2.5)
      else edged(el, 0, band(0), 2.5)
    }
  } else if (/pie/i.test(kind)) {
    const marks = all("path.pieCircle, .legend rect")
    const slot = slots(marks)
    for (const el of marks) {
      set(el, "fill", el.tagName === "rect" ? flat(slot(el)) : band(slot(el)))
      set(el, "stroke", face)
      set(el, "stroke-width", el.tagName === "rect" ? "0" : "3px")
    }
    const wheel = svg.querySelector("path.pieCircle")?.parentElement
    if (wheel) set(wheel, "filter", lift)
    for (const rim of all(".pieOuterCircle")) set(rim, "stroke", "none")
  } else if (/xychart/i.test(kind)) {
    const bars = all("g[class*='bar-plot'] rect")
    const slot = slots(bars)
    for (const el of bars) {
      set(el, "fill", band(slot(el)))
      set(el, "stroke", "none")
      set(el, "filter", lift)
    }
    for (const el of all("g[class*='line-plot'] path")) set(el, "stroke-width", "2.6px")
  } else if (/kanban/i.test(kind)) {
    const columns = all(".cluster > rect")
    for (const el of columns) {
      set(el, "fill", well)
      set(el, "stroke", line)
    }
    const centre = (el: Element) => {
      const box = el.getBoundingClientRect()
      return (box.left + box.right) / 2
    }
    for (const el of all(".node > rect.label-container")) {
      const x = centre(el)
      const column = columns.findIndex((c) => {
        const box = c.getBoundingClientRect()
        return x >= box.left && x <= box.right
      })
      edged(el, Math.max(column, 0), band(Math.max(column, 0)), 2.5)
    }
  } else if (/treemap/i.test(kind)) {
    const leaves = all("rect.treemapLeaf")
    const slot = slots(leaves)
    for (const el of leaves) edged(el, slot(el), band(slot(el)), 2.5)
    for (const el of all("rect.treemapSection")) {
      set(el, "fill", well)
      set(el, "stroke", line)
    }
  } else if (/gitGraph/i.test(kind)) {
    for (const el of all("circle.commit")) {
      set(el, "stroke", face)
      set(el, "stroke-width", "3px")
    }
    for (const group of all("g.commit-bullets")) set(group, "filter", lift)
  } else if (/quadrant/i.test(kind)) {
    for (const el of all(".data-point circle")) {
      set(el, "fill", band(0))
      set(el, "stroke", face)
      set(el, "stroke-width", "2px")
      set(el, "filter", lift)
    }
  } else if (/flowchart|state|block|sequence/i.test(kind)) {
    frameNodes(svg, k)
    styleEdges(svg, defs, id, k, "path.flowchart-link, path.transition")
    // A sequence's note is a card too, and an activation takes its actor's hue.
    for (const note of all("rect.note")) edged(note, 4, band(4), 2)
    const actors = all("rect.actor[data-hue]")
    for (const bar of all("rect[class*='activation']")) {
      const x = bar.getBoundingClientRect().left
      const owner = actors.reduce(
        (best, actor) => {
          const box = actor.getBoundingClientRect()
          const gap = Math.abs((box.left + box.right) / 2 - x)
          return gap < best.gap ? { gap, hue: Number(actor.getAttribute("data-hue")) } : best
        },
        { gap: Number.POSITIVE_INFINITY, hue: 0 }
      )
      set(bar, "fill", band(owner.hue))
      set(bar, "stroke", face)
      set(bar, "stroke-width", "1.5px")
    }
  }
}

/**
 * Draws each node as three layers inside the outline Mermaid measured: a
 * hairline well, a band of colour, and a raised card that holds the label.
 * Nothing grows outward, so edges still meet the node where Mermaid ended them.
 */
function frameNodes(
  svg: SVGSVGElement,
  { band, face, well, line, lift, set }: Frame,
  selector = ".node .label-container, rect.actor, .statediagram-state rect.basic"
) {
  const shapes = svg.querySelectorAll(selector)
  let index = 0
  for (const el of new Set(shapes)) {
    if (el.hasAttribute("data-layer")) continue
    el.setAttribute("data-hue", String(index))
    const colour = band(index++)
    const box = (el as SVGGraphicsElement).getBBox?.()
    const tag = el.tagName
    const whole = tag === "g" || tag === "path"
    // A pill is drawn as a group of paths whose top edge starts half a
    // height in from the left; a cylinder is one path of elliptical arcs.
    const start = /^M\s*(-?[\d.]+)[ ,]+(-?[\d.]+)/.exec(
      (tag === "g" ? el.querySelector("path") : el)?.getAttribute("d") ?? ""
    )
    const pill =
      tag === "g" &&
      box &&
      start !== null &&
      Math.abs(Number(start[1]) - (box.x + box.height / 2)) < 1.5 &&
      Math.abs(Number(start[2]) - box.y) < 1.5
    const drum =
      tag === "path" ? /^M[^a]*a\s*([\d.]+)[ ,]+([\d.]+)/.exec(el.getAttribute("d") ?? "") : null
    const layered = box && box.width > 0
    if (!layered) {
      // Nothing to measure, as in a hidden container: one layer, edged in its hue.
      const parts = el.tagName === "g" ? [...el.querySelectorAll("path")] : [el]
      for (const part of parts) {
        const has = (attribute: string) => (part.getAttribute(attribute) ?? "none") !== "none"
        if (el.tagName !== "g" || has("fill")) set(part, "fill", face)
        if (el.tagName !== "g" || has("stroke")) {
          set(part, "stroke", colour)
          set(part, "stroke-width", "3.5px")
        }
      }
      set(el, "filter", lift)
      continue
    }
    // Thinner layers on a short node, so its label keeps its room.
    const depth = Math.max(6, Math.min(14, Math.min(box.width, box.height) * 0.19))
    const inset = (d: number, layer: string) => {
      if (pill || drum) {
        // Built to measure, so the band is one width all the way round.
        const copy = document.createElementNS(SVG, pill ? "rect" : "path")
        copy.setAttribute("data-layer", layer)
        const w = box.width - 2 * d
        const h = box.height - 2 * d
        if (pill) {
          for (const [k, v] of Object.entries({ x: box.x + d, y: box.y + d, width: w, height: h }))
            copy.setAttribute(k, String(v))
          set(copy, "rx", `${h / 2}px`)
          set(copy, "ry", `${h / 2}px`)
        } else if (drum) {
          const rx = w / 2
          const ry = (Number(drum[2]) * rx) / Number(drum[1])
          const side = h - 2 * ry
          copy.setAttribute(
            "d",
            `M${box.x + d},${box.y + d + ry} a${rx},${ry} 0,0,0 ${w},0 a${rx},${ry} 0,0,0 ${-w},0 l0,${side} a${rx},${ry} 0,0,0 ${w},0 l0,${-side}`
          )
          const moved = el.getAttribute("transform")
          if (moved) copy.setAttribute("transform", moved)
        }
        return copy as SVGGraphicsElement
      }
      const copy = el.cloneNode(tag === "g") as SVGGraphicsElement
      copy.removeAttribute("id")
      copy.setAttribute("data-layer", layer)
      if (el.tagName === "rect") {
        copy.setAttribute("x", String(box.x + d))
        copy.setAttribute("y", String(box.y + d))
        copy.setAttribute("width", String(box.width - 2 * d))
        copy.setAttribute("height", String(box.height - 2 * d))
        const corner = Number.parseFloat(getComputedStyle(el).getPropertyValue("rx")) || 0
        const rounded = `${Math.max(corner - d, 2)}px`
        set(copy, "rx", rounded)
        set(copy, "ry", rounded)
      } else if (el.tagName === "circle") {
        copy.setAttribute("r", String(box.width / 2 - d))
      } else {
        const cx = box.x + box.width / 2
        const cy = box.y + box.height / 2
        // A polygon's sides slant, so it shrinks evenly; a rounded outline shrinks by
        // the same distance on each axis.
        const k = 1 - (2 * d * Math.SQRT2) / Math.min(box.width, box.height)
        const scale = whole ? `${1 - (2 * d) / box.width} ${1 - (2 * d) / box.height}` : `${k}`
        copy.setAttribute(
          "transform",
          `${el.getAttribute("transform") ?? ""} translate(${cx} ${cy}) scale(${scale}) translate(${-cx} ${-cy})`
        )
      }
      return copy
    }
    const paint = (layer: Element, fill: string, stroke: string, filter: string) => {
      const group = layer.tagName === "g"
      for (const part of group ? layer.querySelectorAll("path") : [layer]) {
        const has = (attribute: string) => (part.getAttribute(attribute) ?? "none") !== "none"
        if (!group || has("fill")) set(part, "fill", fill)
        set(part, "stroke", !group || has("stroke") ? stroke : "none")
        set(part, "stroke-width", "1px")
      }
      set(layer, "filter", filter)
    }
    el.setAttribute("data-layer", "well")
    if (drum) {
      // A cylinder's lid is a line inside the shape, so its colour is drawn
      // as the outline itself: one paper drum, edged and lidded in its hue.
      const edge = Math.max(4, depth * 0.5)
      // The hairline goes round the drum's silhouette only: the lid's own
      // line belongs to the coloured edge.
      paint(el, "none", "none", "none")
      {
        const rx = box.width / 2
        const ry = (Number(drum[2]) * rx) / Number(drum[1])
        const side = box.height - 2 * ry
        const outline = document.createElementNS(SVG, "path")
        outline.setAttribute("data-layer", "outline")
        outline.setAttribute(
          "d",
          `M${box.x},${box.y + ry} a${rx},${ry} 0,0,1 ${box.width},0 l0,${side} a${rx},${ry} 0,0,1 ${-box.width},0 z`
        )
        const moved = el.getAttribute("transform")
        if (moved) outline.setAttribute("transform", moved)
        paint(outline, well, line, "none")
        el.before(outline)
      }
      const body = inset(edge / 2 + depth * 0.24, "card")
      paint(body, face, colour, lift)
      set(body, "stroke-width", `${edge}px`)
      set(body, "stroke-linejoin", "round")
      el.after(body)
    } else {
      paint(el, well, line, "none")
      const ring = inset(depth * 0.24, "band")
      paint(ring, colour, "none", "none")
      const card = inset(depth, "card")
      // A lone path may draw lines inside its outline, as a cylinder's lid;
      // the card keeps them, faintly.
      paint(card, face, tag === "path" ? line : "none", lift)
      el.after(ring, card)
    }
    // Some types draw the label before the shape; it belongs on top of the card.
    const words = el.parentElement?.querySelector(":scope > g.label")
    if (words && el.parentElement?.classList.contains("node")) el.parentElement.append(words)
  }
}

/**
 * Draws connectors to match framed nodes: each line runs from the hue of the
 * node it leaves to the hue of the node it reaches, starts at a small port
 * and ends in an arrowhead cut from the same paper as the cards.
 */
function styleEdges(
  svg: SVGSVGElement,
  defs: Element,
  id: string,
  { hues, neutral, face, shade, set }: Frame,
  /** Lines that take a port and an arrowhead. */
  arrows: string,
  /** Lines that keep Mermaid's own ends, which carry meaning. */
  plain = ""
) {
  const make = (tag: string, attributes: Record<string, string | number>, parent: Element) => {
    const el = document.createElementNS(SVG, tag)
    for (const [k, v] of Object.entries(attributes)) el.setAttribute(k, String(v))
    parent.append(el)
    return el
  }
  const made = new Map<string, string>()
  const marker = (kind: "port" | "arrow" | "reach", colour: string) => {
    const key = `${id}-${kind}-${colour.replace("#", "")}`
    if (!made.has(key)) {
      const el = make(
        "marker",
        {
          id: key,
          viewBox: "-16 -9 22 18",
          markerWidth: 22,
          markerHeight: 18,
          markerUnits: "userSpaceOnUse",
          // A port sits a little way along the line and an arrow's tip is the
          // line's end. A sequence message stops short of its lifeline, so its
          // arrow reaches past the end to touch it.
          refX: { port: -9, arrow: 0.5, reach: -2 }[kind],
          refY: 0,
          orient: "auto",
        },
        defs
      )
      if (kind === "port") {
        make("circle", { r: 5.2, fill: face }, el)
        make("circle", { r: 2.5, fill: colour }, el)
      } else
        make(
          "path",
          {
            d: "M-11,-6.2 L1.5,0 L-11,6.2 Z",
            fill: colour,
            stroke: face,
            "stroke-width": 2.2,
            "stroke-linejoin": "round",
            "paint-order": "stroke",
          },
          el
        )
      made.set(key, `url(#${key})`)
    }
    return made.get(key) as string
  }
  let lines = 0
  const paint = (
    el: Element,
    from: string,
    to: string,
    a: { x: number; y: number },
    b: { x: number; y: number },
    head: "arrow" | "reach" | "" = "arrow"
  ) => {
    let stroke = from
    if (from !== to && (a.x !== b.x || a.y !== b.y)) {
      const run = make(
        "linearGradient",
        {
          id: `${id}-run-${lines++}`,
          gradientUnits: "userSpaceOnUse",
          x1: a.x,
          y1: a.y,
          x2: b.x,
          y2: b.y,
        },
        defs
      )
      make("stop", { offset: 0, "stop-color": from }, run)
      make("stop", { offset: 1, "stop-color": to }, run)
      stroke = `url(#${run.id})`
    }
    set(el, "stroke", stroke)
    set(el, "stroke-width", head ? "2.4px" : "2px")
    if (!head) return
    if (!el.getAttribute("marker-start")) el.setAttribute("marker-start", marker("port", from))
    // Only plain arrowheads are redrawn; crosses and circles keep their meaning.
    if (/point|barb|arrowhead/i.test(el.getAttribute("marker-end") ?? ""))
      el.setAttribute("marker-end", marker(head, to))
  }

  // One soft shadow under all the lines of a group. It is sized in the
  // drawing's own units, because a level line has no height to size it by.
  const view = svg.viewBox.baseVal
  if (view.width > 0) {
    const cast = make(
      "filter",
      {
        id: `${id}-cast`,
        filterUnits: "userSpaceOnUse",
        x: view.x - view.width,
        y: view.y - view.height,
        width: view.width * 3,
        height: view.height * 3,
      },
      defs
    )
    make(
      "feDropShadow",
      { dx: 1, dy: 2.5, stdDeviation: 2, "flood-color": "#000", "flood-opacity": shade },
      cast
    )
    for (const group of svg.querySelectorAll("g.edgePaths"))
      set(group, "filter", `url(#${cast.id})`)
  }

  const nodes = [...svg.querySelectorAll("[data-hue]")].map((el) => ({
    box: el.getBoundingClientRect(),
    hue: hues[Number(el.getAttribute("data-hue")) % hues.length] ?? neutral,
    actor: el.classList.contains("actor"),
  }))
  const scale = view.width > 0 ? svg.getBoundingClientRect().width / view.width : 1
  /** The hue of the node at a point on the screen, or the neutral line colour. */
  const hueAt = (x: number, y: number) => {
    let best = neutral
    let nearest = 16 * scale
    for (const { box, hue } of nodes) {
      const gap = Math.hypot(
        Math.max(box.left - x, 0, x - box.right),
        Math.max(box.top - y, 0, y - box.bottom)
      )
      if (gap < nearest) {
        nearest = gap
        best = hue
      }
    }
    return best
  }
  const dressed = arrows ? new Set(svg.querySelectorAll(arrows)) : new Set<Element>()
  const paths = [arrows, plain].filter(Boolean).join(", ")
  for (const edge of svg.querySelectorAll<SVGPathElement>(paths)) {
    const length = edge.getTotalLength?.() ?? 0
    const matrix = edge.getScreenCTM?.()
    if (!length || !matrix) continue
    const a = edge.getPointAtLength(0)
    const b = edge.getPointAtLength(length)
    const from = new DOMPoint(a.x, a.y).matrixTransform(matrix)
    const to = new DOMPoint(b.x, b.y).matrixTransform(matrix)
    paint(edge, hueAt(from.x, from.y), hueAt(to.x, to.y), a, b, dressed.has(edge) ? "arrow" : "")
  }
  // A sequence message runs between two lifelines, each under its actor.
  const actors = nodes.filter((node) => node.actor)
  const under = (x: number) =>
    actors.reduce(
      (best, node) => {
        const gap = Math.abs((node.box.left + node.box.right) / 2 - x)
        return gap < best.gap ? { gap, hue: node.hue } : best
      },
      { gap: Number.POSITIVE_INFINITY, hue: neutral }
    ).hue
  if (actors.length)
    for (const line of svg.querySelectorAll<SVGLineElement>("line[class*='messageLine']")) {
      const matrix = line.getScreenCTM?.()
      if (!matrix) continue
      const a = { x: line.x1.baseVal.value, y: line.y1.baseVal.value }
      const b = { x: line.x2.baseVal.value, y: line.y2.baseVal.value }
      const from = under(new DOMPoint(a.x, a.y).matrixTransform(matrix).x)
      const to = under(new DOMPoint(b.x, b.y).matrixTransform(matrix).x)
      paint(line, from, to, a, b, "reach")
      line.removeAttribute("marker-start")
    }
}
