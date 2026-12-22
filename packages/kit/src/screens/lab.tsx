import type { VizTokens } from "@atelier/theme/viz"
import * as Plot from "@observablehq/plot"
import { ChevronDown, Download, SlidersHorizontal, X } from "lucide-react"
import {
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useId,
  useMemo,
  useRef,
  useState,
} from "react"
import { AppBar } from "@/blocks/app-bar"
import { ChartPanel, ChartRow } from "@/blocks/chart-panel"
import { Legend, LegendMark } from "@/blocks/legend"
import { labelWidth, PlotFigure, tipStyle } from "@/blocks/plot-figure"
import { Eyebrow, Meta, SectionHeader, Thumb } from "@/blocks/primitives"
import { ActionButton } from "@/blocks/states"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { contributions, points, prCurves } from "@/lib/sample"
import { cn } from "@/lib/utils"

type Point = (typeof points)[number]

/** Everything the controls change; the charts are rebuilt from it. */
type Settings = {
  projection: "pca" | "umap" | "polar"
  colourBy: "label" | "score"
  temperature: number
  k: number
  boundary: boolean
}

const PROJECTIONS = [
  ["pca", "PCA"],
  ["umap", "UMAP"],
  ["polar", "Polarity"],
] as const
const COLOUR_BY = [
  { value: "label", label: "Reviewed label" },
  { value: "score", label: "Probe score" },
]

// The sample's scores are at T = 0.7. Recovering the probe's raw logit lets
// any temperature rescale them, and puts the boundary where the logit is 0.
const SAMPLE_T = 0.7
const logit = (p: Point) => Math.log(p.score / (1 - p.score)) * SAMPLE_T
const scoreAt = (p: Point, temperature: number) => 1 / (1 + Math.exp(-logit(p) / temperature))

type XY = { x: number; y: number }

// Each projection is a linear map of the sample's own (UMAP) layout:
// x' = a·x + b·y + e, y' = c·x + d·y + f.
const MAPS: Record<Settings["projection"], [number, number, number, number, number, number]> = {
  umap: [1, 0, 0, 1, 0, 0],
  pca: [0.8, 0.35, -0.3, 0.6, 0, 0],
  polar: [0.9, 0.43, 0.43, -0.9, -0.29, 0],
}
const project = (p: XY, projection: Settings["projection"]): XY => {
  const [a, b, c, d, e, f] = MAPS[projection]
  return { x: a * p.x + b * p.y + e, y: c * p.x + d * p.y + f }
}
/** The layout position that a projection shows at `p`. */
const unproject = (p: XY, projection: Settings["projection"]): XY => {
  const [a, b, c, d, e, f] = MAPS[projection]
  const det = a * d - b * c
  const x = p.x - e
  const y = p.y - f
  return { x: (d * x - b * y) / det, y: (a * y - c * x) / det }
}

/**
 * The channels under study. A brush keeps its outline, stored in the layout so
 * it follows the points through every projection; a preset is only the items.
 */
type Selection = { name: string; ids: Set<number>; outline?: XY[] }
const NONE: Selection = { name: "", ids: new Set() }

/** Everything inside a rectangle drawn in `projection`. */
function brush(a: XY, b: XY, projection: Settings["projection"]): Selection {
  const [x1, x2] = [Math.min(a.x, b.x), Math.max(a.x, b.x)]
  const [y1, y2] = [Math.min(a.y, b.y), Math.max(a.y, b.y)]
  const inside = points.filter((p) => {
    const at = project(p, projection)
    return at.x >= x1 && at.x <= x2 && at.y >= y1 && at.y <= y2
  })
  const corners = [
    { x: x1, y: y1 },
    { x: x2, y: y1 },
    { x: x2, y: y2 },
    { x: x1, y: y2 },
  ]
  return {
    name: "Brushed",
    ids: new Set(inside.map((p) => p.id)),
    outline: corners.map((corner) => unproject(corner, projection)),
  }
}
const pick = (name: string, keep: (p: Point) => boolean): Selection => ({
  name,
  ids: new Set(points.filter(keep).map((p) => p.id)),
})
// Starting points that do not need a drag, so the keyboard and touch reach them.
const PRESETS: [string, () => Selection][] = [
  ["Near the boundary", () => pick("Near the boundary", (p) => Math.abs(logit(p)) < 0.3)],
  [
    "Probe disagrees",
    () =>
      pick(
        "Probe disagrees",
        (p) => logit(p) > 0 !== (p.label === "Travel") && Math.abs(logit(p)) > 1
      ),
  ],
]
const FIRST_BRUSH = brush({ x: 0.55, y: -0.15 }, { x: 2.45, y: 1.75 }, "umap")
const FIRST_PIN = points
  .filter((p) => p.label === "Travel" && FIRST_BRUSH.ids.has(p.id))
  .sort((a, b) => b.score - a.score)[40]

// The sample has no channel names, so each item gets a steady made-up one.
const FIRST = [
  "Slow",
  "Island",
  "Ridge",
  "Night",
  "City",
  "Harbour",
  "Paper",
  "Salt",
  "Quiet",
  "Amber",
  "Open",
  "Far",
]
const SECOND = [
  "Diaries",
  "Atlas",
  "Roads",
  "Notes",
  "Journal",
  "Miles",
  "Trails",
  "Kitchen",
  "Bench",
  "Studio",
  "Weekly",
  "Hours",
]
const nameOf = (id: number) =>
  id === FIRST_PIN.id ? "Wander North" : `${FIRST[id % 12]} ${SECOND[Math.floor(id / 12) % 12]}`
const channelOf = (id: number) =>
  `UC${((id + 7) * 2654435761).toString(36).slice(-4)}…${((id + 3) * 40503).toString(36).slice(-4)}`

/** The pinned item's nearest neighbours in the layout, as a stand-in for cosine. */
const nearest = (pin: Point, k: number) =>
  points
    .filter((p) => p.id !== pin.id)
    .map((p) => ({ p, d: Math.hypot(p.x - pin.x, p.y - pin.y) }))
    .sort((a, b) => a.d - b.d)
    .slice(0, k)
    .map(({ p, d }) => ({ p, sim: Math.exp(-3.2 * d) * 0.97 }))
const MAX_K = 8

/** The sample's contributions, scaled so they add up to this item's logit. */
const contributionsOf = (pin: Point): { feature: string; value: number }[] => {
  if (pin.id === FIRST_PIN.id) return contributions
  const scale = Math.max(-1.6, Math.min(1.6, logit(pin) / logit(FIRST_PIN)))
  return contributions.map((c, i) => {
    const value = c.value * scale + (((pin.id * (i + 3)) % 9) - 4) * 0.012
    // Nothing rounds to a bare zero, which would read as a missing bar.
    const shown = Math.abs(value) < 0.01 ? 0.01 * (value < 0 ? -1 : 1) : value
    return { feature: c.feature, value: Math.round(shown * 100) / 100 }
  })
}

// Travel, the class under study, takes series 1; everything else is neutral so
// the eye goes to it. Other charts use ink and series 3 onwards, so no colour
// means two things.
const LABELS = ["Travel", "Not travel"]
const METHODS = ["Weighted", "Max", "RRF"]
const labelColours = (t: VizTokens) => ({ domain: LABELS, range: [t.series[0], t.text] })
const labelSwatch = (label: string) => (label === "Travel" ? "var(--series-1)" : "var(--viz-text)")
const methodColours = (t: VizTokens) => [t.ink, t.series[2], t.series[3]]

/** Downloads the selection with its scores at the current temperature as CSV. */
function exportSelection(rows: Point[], temperature: number) {
  const lines = [
    "id,label,score",
    ...rows.map((p) => `${p.id},${p.label},${scoreAt(p, temperature).toFixed(4)}`),
  ]
  const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }))
  Object.assign(document.createElement("a"), { href: url, download: "selection.csv" }).click()
  URL.revokeObjectURL(url)
}

const extent = (values: number[]) => [Math.min(...values), Math.max(...values)]

const scatter = (t: VizTokens, s: Settings, chosen: Selection, pinId: number) => {
  const placed = points.map((p) => ({
    ...p,
    ...project(p, s.projection),
    at: scoreAt(p, s.temperature),
  }))
  const xDomain = extent(placed.map((p) => p.x))
  const yDomain = extent(placed.map((p) => p.y))
  // The probe's boundary, 1.9x + 0.9y = 0.6 in the UMAP layout, carried through
  // the same linear projection as the points.
  const boundary = [-4, 5].map((x) => project({ x, y: (0.6 - 1.9 * x) / 0.9 }, s.projection))
  const pin = placed.find((p) => p.id === pinId) ?? placed[0]
  const any = chosen.ids.size > 0
  return {
    marginLeft: labelWidth(t, ["−3.5"]) + 12,
    marginBottom: 24,
    x: { label: null, ticks: 6, tickSize: 0, domain: xDomain },
    y: { label: null, ticks: 5, tickSize: 0, domain: yDomain },
    r: { type: "identity" as const },
    color:
      s.colourBy === "label"
        ? labelColours(t)
        : { type: "linear" as const, domain: [0, 1], range: [t.rampLow, t.series[0]] },
    marks: [
      Plot.gridX({ stroke: t.grid, strokeOpacity: 1, ticks: 6 }),
      Plot.gridY({ stroke: t.grid, strokeOpacity: 1, ticks: 5 }),
      ...(chosen.outline
        ? [
            Plot.line(
              chosen.outline.map((p) => project(p, s.projection)),
              {
                x: "x",
                y: "y",
                curve: "linear-closed",
                fill: t.ink,
                fillOpacity: 0.04,
                stroke: t.ink,
                strokeOpacity: 0.5,
                ariaLabel: () => "Selection outline",
              }
            ),
          ]
        : []),
      Plot.dot(placed, {
        // Preserve row order across selections. Plot otherwise sorts by radius,
        // drawing highlighted points underneath the surrounding cloud.
        sort: null,
        x: "x",
        y: "y",
        r: (d: Point) => (any && chosen.ids.has(d.id) ? 2.5 : 2.1),
        fill: s.colourBy === "label" ? "label" : "at",
        // With nothing selected every point reads; with a selection the rest step back.
        fillOpacity: (d: Point) => (!any ? 0.7 : chosen.ids.has(d.id) ? 0.95 : 0.3),
      }),
      ...(s.boundary
        ? [
            Plot.line(boundary, {
              x: "x",
              y: "y",
              stroke: t.ink,
              strokeWidth: 1.5,
              strokeDasharray: "5,4",
              clip: true,
            }),
          ]
        : []),
      Plot.dot([pin], {
        x: "x",
        y: "y",
        r: 7,
        fill: t.series[0],
        stroke: t.surface,
        strokeWidth: 2.5,
      }),
      Plot.dot([pin], { x: "x", y: "y", r: 11, stroke: t.ink, strokeWidth: 1.25 }),
      Plot.tip(
        placed,
        Plot.pointer({
          x: "x",
          y: "y",
          title: (d: Point & { at: number }) =>
            `item ${d.id}\n${d.label}\nscore ${d.at.toFixed(3)}`,
          ...tipStyle(t),
        })
      ),
    ],
  }
}

const prChart = (t: VizTokens) => {
  const lastPoint = (method: string) => {
    const curve = prCurves.filter((d) => d.method === method)
    return curve[curve.length - 1]
  }
  const ends = METHODS.map(lastPoint)
  return {
    marginLeft: labelWidth(t, ["100%"]) + 12,
    marginRight: labelWidth(t, METHODS) + 18,
    marginBottom: 40,
    x: {
      label: "Recall",
      labelAnchor: "center" as const,
      domain: [0, 1],
      ticks: 4,
      tickFormat: "%",
      tickSize: 0,
    },
    y: { label: null, domain: [0.3, 1], ticks: 4, tickFormat: "%", tickSize: 0 },
    color: { domain: METHODS, range: methodColours(t) },
    marks: [
      Plot.gridY({ stroke: t.grid, strokeOpacity: 1, ticks: 4 }),
      Plot.ruleX([0.6], { stroke: t.axis, strokeDasharray: "4,3" }),
      Plot.lineY(prCurves, {
        x: "recall",
        y: "precision",
        stroke: "method",
        strokeWidth: 2,
        curve: "monotone-x",
      }),
      Plot.dot(ends, {
        x: "recall",
        y: "precision",
        fill: "method",
        r: 4,
        stroke: t.surface,
        strokeWidth: 2,
      }),
      Plot.text(ends, {
        x: "recall",
        y: "precision",
        text: "method",
        dx: 9,
        textAnchor: "start",
        fill: t.ink,
      }),
      Plot.text([{ x: 0.6, y: 1 }], {
        x: "x",
        y: "y",
        text: () => "60% recall target",
        dx: 4,
        textAnchor: "start",
        fill: t.text,
        fontFamily: t.font,
        fontSize: 11,
      }),
    ],
  }
}

const histogram = (t: VizTokens, s: Settings, rows: Point[]) => ({
  marginLeft: labelWidth(t, ["200"]) + 14,
  marginBottom: 24,
  x: { label: null, domain: [0, 1], ticks: 5, tickSize: 0 },
  y: { label: null, ticks: 3, tickSize: 0 },
  color: labelColours(t),
  marks: [
    Plot.gridY({ stroke: t.grid, strokeOpacity: 1, ticks: 3 }),
    Plot.rectY(
      rows.map((p) => ({ label: p.label, at: scoreAt(p, s.temperature) })),
      Plot.binX<Plot.RectYOptions>(
        { y: "count" },
        {
          x: "at",
          fill: "label",
          thresholds: 20,
          // A surface-coloured edge keeps the stacked labels apart.
          stroke: t.surface,
          strokeWidth: 1,
          insetLeft: 1,
          insetRight: 1,
        }
      )
    ),
    Plot.ruleY([0], { stroke: t.axis }),
  ],
})

const CONTRIBUTION_ROW = 24

type Contribution = { feature: string; value: number }

const contributionChart = (t: VizTokens, rows: Contribution[]) => ({
  marginLeft:
    labelWidth(
      t,
      rows.map((c) => c.feature)
    ) + 14,
  marginRight: labelWidth(t, ["+0.41"]) + 12,
  marginTop: 4,
  marginBottom: 4,
  x: {
    label: null,
    axis: null,
    domain: [
      Math.min(-0.2, ...rows.map((c) => c.value)) * 1.1,
      Math.max(0.3, ...rows.map((c) => c.value)) * 1.15,
    ],
  },
  y: { label: null, domain: rows.map((c) => c.feature), tickSize: 0 },
  marks: [
    Plot.ruleX([0], { stroke: t.axis }),
    Plot.barX(rows, {
      x: "value",
      y: "feature",
      // Pushes towards a label take that label's colour.
      fill: (d: Contribution) => (d.value > 0 ? t.series[0] : t.text),
      rx2: 3,
      insetTop: 4,
      insetBottom: 4,
    }),
    ...[1, -1].map((sign) =>
      Plot.text(
        rows.filter((d) => (d.value > 0 ? 1 : -1) === sign),
        {
          // Negative values are labelled across the baseline so they never
          // collide with the feature names on the left.
          x: sign > 0 ? "value" : () => 0,
          y: "feature",
          text: (d: Contribution) => (sign > 0 ? "+" : "−") + Math.abs(d.value).toFixed(2),
          dx: 6,
          textAnchor: "start",
          fill: t.ink,
        }
      )
    ),
  ],
})

function Field({
  id,
  label,
  value,
  children,
}: {
  id: string
  label: string
  value?: string
  children: ReactNode
}) {
  return (
    <div className="space-y-2.5">
      <div className="flex items-baseline justify-between">
        <span id={id} className="text-[13px] font-medium">
          {label}
        </span>
        {value && <span className="label-mono num text-xs text-muted-foreground">{value}</span>}
      </div>
      {children}
    </div>
  )
}

function Controls({
  settings,
  change,
}: {
  settings: Settings
  change: (next: Partial<Settings>) => void
}) {
  const projectionId = useId()
  const colourId = useId()
  const temperatureId = useId()
  const neighboursId = useId()
  const boundaryId = useId()
  return (
    <div className="space-y-7">
      <Field id={projectionId} label="Projection">
        <ToggleGroup
          aria-labelledby={projectionId}
          value={[settings.projection]}
          onValueChange={(value: string[]) =>
            value[0] && change({ projection: value[0] as Settings["projection"] })
          }
          variant="outline"
          size="sm"
          spacing={0}
          className="w-full"
        >
          {PROJECTIONS.map(([value, name]) => (
            <ToggleGroupItem key={value} value={value} className="flex-1">
              {name}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </Field>
      <Field id={colourId} label="Colour by">
        <Select
          items={COLOUR_BY}
          value={settings.colourBy}
          onValueChange={(value) => value && change({ colourBy: value as Settings["colourBy"] })}
        >
          <SelectTrigger aria-labelledby={colourId} size="sm" className="w-full bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {COLOUR_BY.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      {/* Centered thumbs use the value directly, even when the disclosure mounted at zero width. */}
      <Field id={temperatureId} label="Temperature" value={settings.temperature.toFixed(2)}>
        <Slider
          thumbAlignment="center"
          aria-labelledby={temperatureId}
          value={[settings.temperature]}
          onValueChange={(value) => change({ temperature: (value as number[])[0] })}
          min={0.1}
          max={2}
          step={0.05}
        />
        {settings.temperature !== SAMPLE_T && (
          <Button
            variant="link"
            size="sm"
            className="px-0"
            onClick={() => change({ temperature: SAMPLE_T })}
          >
            Reset temperature
          </Button>
        )}
      </Field>
      <Field id={neighboursId} label="Neighbours" value={`k = ${settings.k}`}>
        <Slider
          thumbAlignment="center"
          aria-labelledby={neighboursId}
          value={[settings.k]}
          onValueChange={(value) => change({ k: (value as number[])[0] })}
          min={1}
          max={MAX_K}
          step={1}
        />
      </Field>
      <div className="flex items-center justify-between text-[13px] font-medium">
        <span id={boundaryId}>Decision boundary</span>
        <Switch
          aria-labelledby={boundaryId}
          checked={settings.boundary}
          onCheckedChange={(boundary) => change({ boundary })}
        />
      </div>
      <div className="well space-y-2 p-3.5">
        <Eyebrow>Probe</Eyebrow>
        <div className="font-mono text-[13px]">p = σ((w·x + b) / T)</div>
        <p className="text-[13px] leading-relaxed text-muted-foreground">
          Lower temperatures move sample scores toward 0 or 1. Higher temperatures move them toward
          0.5.
        </p>
      </div>
    </div>
  )
}

/** In the side column it stacks; `wide` sets the same parts in two columns. */
function Inspector({
  settings,
  pin,
  onPin,
  wide = false,
}: {
  settings: Settings
  pin: Point
  /** Pressing a neighbour inspects it in turn. */
  onPin: (p: Point) => void
  wide?: boolean
}) {
  const rows = useMemo(() => contributionsOf(pin), [pin])
  const close = useMemo(() => nearest(pin, MAX_K), [pin])
  const buildContrib = useCallback((t: VizTokens) => contributionChart(t, rows), [rows])
  const name = nameOf(pin.id)
  const summary = (
    <div className="space-y-3">
      <Eyebrow>Inspector</Eyebrow>
      {/* Keyed by item, so a new pin arrives rather than swapping in place. */}
      <div key={pin.id} className="atelier-enter space-y-3">
        <Thumb seed={name} className="aspect-video max-w-[320px] rounded-lg" />
        <div>
          <h2 className="text-xl leading-tight">{name}</h2>
          <Meta
            items={[`item ${pin.id}`, channelOf(pin.id)]}
            className="label-mono mt-1 block text-[11px] text-muted-foreground"
          />
        </div>
        <div className="flex items-end gap-6">
          <div>
            <div className="figure text-[32px]">
              {scoreAt(pin, settings.temperature).toFixed(3)}
            </div>
            <div className="num mt-1 text-xs text-muted-foreground">
              Probe score at T = {settings.temperature.toFixed(2)}
            </div>
            {settings.temperature !== SAMPLE_T && (
              <div className="num mt-1 text-xs text-muted-foreground">
                Baseline {pin.score.toFixed(3)} at T = {SAMPLE_T.toFixed(2)}
              </div>
            )}
          </div>
          <div>
            <div className="flex items-center gap-1.5 pb-1 text-sm font-medium">
              <LegendMark colour={labelSwatch(pin.label)} /> {pin.label}
            </div>
            <div className="text-xs text-muted-foreground">reviewed label</div>
          </div>
        </div>
        {pin.score > 0.5 !== (pin.label === "Travel") && (
          <p className="rounded-md bg-warning/12 px-2.5 py-1.5 text-xs text-foreground">
            The probe and the reviewed label disagree on this channel.
          </p>
        )}
      </div>
    </div>
  )
  const details = (
    <>
      <div className="space-y-2">
        <SectionHeader title="Feature contributions" />
        <PlotFigure build={buildContrib} height={rows.length * CONTRIBUTION_ROW + 8} />
      </div>
      <div className="space-y-2">
        <SectionHeader
          title="Closest in this layout"
          meta={<span className="label-mono num">k = {settings.k}</span>}
        />
        <ul className="divide-y text-[13px]">
          {close.slice(0, settings.k).map(({ p, sim }) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => onPin(p)}
                className="-mx-2 flex pointer-coarse:min-h-11 w-[calc(100%+1rem)] items-center gap-2.5 rounded-md px-2 py-2 text-left outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
              >
                <LegendMark colour={labelSwatch(p.label)} />
                <span className="min-w-0 flex-1 truncate">{nameOf(p.id)}</span>
                {/* The label in words too, so it never rests on colour alone. */}
                <span className="text-xs text-muted-foreground">{p.label}</span>
                <span className="label-mono num text-xs text-muted-foreground">
                  {sim.toFixed(3)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </>
  )
  return wide ? (
    <div className="grid gap-x-8 gap-y-6 md:grid-cols-[280px_1fr]">
      {summary}
      <div className="space-y-6">{details}</div>
    </div>
  ) : (
    <div className="space-y-6">
      {summary}
      {details}
    </div>
  )
}

/**
 * The scatter, taking a drag as a brush and a press as a pin. Touch only pins,
 * so a finger still scrolls the page; the presets cover selection there.
 */
function Scatter({
  build,
  projection,
  onBrush,
  onPin,
}: {
  build: (t: VizTokens) => Plot.PlotOptions
  projection: Settings["projection"]
  onBrush: (next: Selection) => void
  onPin: (p: Point) => void
}) {
  const chart = useRef<ReturnType<typeof Plot.plot> | null>(null)
  const start = useRef<{ x: number; y: number; drag: boolean } | null>(null)
  const [band, setBand] = useState<{
    left: number
    top: number
    width: number
    height: number
  } | null>(null)

  /** Pixel position inside the chart, and the scales that turn it into data. */
  const scales = () => {
    const x = chart.current?.scale("x")
    const y = chart.current?.scale("y")
    const box = chart.current?.getBoundingClientRect()
    return x?.invert && y?.invert && box ? { x, y, box } : null
  }
  const down = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return
    start.current = { x: event.clientX, y: event.clientY, drag: false }
  }
  const move = (event: ReactPointerEvent<HTMLDivElement>) => {
    const from = start.current
    if (!from || event.pointerType === "touch") return
    if (!from.drag && Math.hypot(event.clientX - from.x, event.clientY - from.y) < 5) return
    if (!from.drag) {
      from.drag = true
      try {
        event.currentTarget.setPointerCapture(event.pointerId)
      } catch {
        // Capture is a convenience; the drag still works inside the plot.
      }
    }
    const host = event.currentTarget.getBoundingClientRect()
    setBand({
      left: Math.min(from.x, event.clientX) - host.left,
      top: Math.min(from.y, event.clientY) - host.top,
      width: Math.abs(event.clientX - from.x),
      height: Math.abs(event.clientY - from.y),
    })
  }
  const up = (event: ReactPointerEvent<HTMLDivElement>) => {
    const from = start.current
    start.current = null
    setBand(null)
    const s = scales()
    if (!from || !s) return
    const data = (clientX: number, clientY: number) => ({
      x: s.x.invert?.(clientX - s.box.left) as number,
      y: s.y.invert?.(clientY - s.box.top) as number,
    })
    if (from.drag) {
      onBrush(brush(data(from.x, from.y), data(event.clientX, event.clientY), projection))
      return
    }
    // A press pins the nearest point, if one is within reach of the pointer.
    let best: Point | null = null
    let reach = event.pointerType === "touch" ? 22 : 14
    for (const p of points) {
      const at = project(p, projection)
      const d = Math.hypot(
        s.x.apply(at.x) + s.box.left - event.clientX,
        s.y.apply(at.y) + s.box.top - event.clientY
      )
      if (d < reach) {
        reach = d
        best = p
      }
    }
    if (best) onPin(best)
  }
  return (
    <div
      className="relative flex min-h-0 flex-1 cursor-crosshair flex-col select-none"
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={() => {
        start.current = null
        setBand(null)
      }}
    >
      <PlotFigure
        build={build}
        height={360}
        fill
        onChart={(drawn) => {
          chart.current = drawn
        }}
      />
      {band && (
        <div
          className="pointer-events-none absolute rounded-[3px] border border-primary bg-primary/10"
          style={band}
        />
      )}
    </div>
  )
}

export function LabScreen({
  product = "Embedding lab",
  icon,
}: {
  product?: string
  icon?: ReactNode
}) {
  const [settings, setSettings] = useState<Settings>({
    projection: "umap",
    colourBy: "label",
    temperature: SAMPLE_T,
    k: 5,
    boundary: true,
  })
  const change = (next: Partial<Settings>) => setSettings((now) => ({ ...now, ...next }))
  const [chosen, setChosen] = useState<Selection>(FIRST_BRUSH)
  const [pin, setPin] = useState<Point>(FIRST_PIN)
  const rows = useMemo(() => points.filter((p) => chosen.ids.has(p.id)), [chosen])
  // With nothing selected the distribution describes every channel.
  const studied = rows.length ? rows : points
  const buildScatter = useCallback(
    (t: VizTokens) => scatter(t, settings, chosen, pin.id),
    [settings, chosen, pin]
  )
  const buildPr = useCallback(prChart, [])
  const buildHist = useCallback(
    (t: VizTokens) => histogram(t, settings, studied),
    [settings, studied]
  )
  const travelShare = studied.filter((p) => p.label === "Travel").length / studied.length
  const meanScore =
    studied.reduce((sum, p) => sum + scoreAt(p, settings.temperature), 0) / studied.length
  const projectionName = PROJECTIONS.find(([value]) => value === settings.projection)?.[1]

  return (
    <div className="flex min-h-svh flex-col lg:h-svh">
      <AppBar product={product} icon={icon} crumbs={["Travel channels · sample"]} />

      <div className="grid flex-1 grid-cols-1 lg:min-h-0 lg:grid-cols-[264px_1fr] xl:grid-cols-[264px_1fr_320px] 2xl:grid-cols-[264px_1fr_340px]">
        <aside className="hidden min-h-0 space-y-7 overflow-auto border-r bg-background/40 p-5 backdrop-blur-xl lg:block">
          <Eyebrow>Controls</Eyebrow>
          <Controls settings={settings} change={change} />
        </aside>

        <main className="atelier-enter flex flex-col gap-4 p-4 md:p-5 lg:min-h-0 lg:overflow-auto">
          {/* Narrower windows fold the controls away rather than losing them. */}
          <details className="panel group lg:hidden">
            <summary className="flex cursor-pointer list-none items-center gap-2 p-4 text-sm font-medium [&::-webkit-details-marker]:hidden">
              <SlidersHorizontal className="size-4 text-muted-foreground" /> Controls
              <ChevronDown className="ml-auto size-4 text-muted-foreground transition-transform group-open:rotate-180" />
            </summary>
            <div className="border-t p-5">
              <Controls settings={settings} change={change} />
            </div>
          </details>

          {/* Only wide windows fit the scatter to the screen; narrower ones scroll. */}
          <section className="panel flex flex-col gap-3 p-5 xl:min-h-[28rem] xl:flex-1">
            <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
              <div>
                <h1 className="text-xl leading-tight md:text-[22px]">Channel embeddings</h1>
                <p className="num mt-1 text-xs text-muted-foreground">
                  {projectionName} · {points.length.toLocaleString("en-US")} channels · drag to
                  select, press a point to inspect
                </p>
              </div>
              <div className="text-xs text-muted-foreground">
                {settings.colourBy === "label" ? (
                  <Legend items={LABELS.map((l) => ({ label: l, colour: labelSwatch(l) }))} />
                ) : (
                  <span className="flex items-center gap-2">
                    probe score <span className="num">0</span>
                    <span
                      className="h-2 w-20 rounded-full"
                      style={{
                        background: "linear-gradient(90deg, var(--viz-ramp-low), var(--series-1))",
                      }}
                    />
                    <span className="num">1</span>
                  </span>
                )}
              </div>
            </div>
            {/* What is selected, how to change it and what to do with it, beside the plot. */}
            <div
              className={cn(
                "flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-lg py-1.5 pr-1.5 pl-3 text-[13px]",
                rows.length ? "bg-primary-soft" : "bg-muted"
              )}
            >
              {rows.length ? (
                <>
                  <span className="num font-semibold text-primary-ink" aria-live="polite">
                    {rows.length.toLocaleString("en-US")} selected
                  </span>
                  <span className="num text-ink-2">{(travelShare * 100).toFixed(0)}% travel</span>
                  <span className="num text-ink-2">mean score {meanScore.toFixed(2)}</span>
                </>
              ) : (
                <span className="text-muted-foreground" aria-live="polite">
                  {chosen.name ? "No channels there." : "Nothing selected."} Drag on the plot, or
                  start from a preset.
                </span>
              )}
              <span className="ml-auto flex flex-wrap items-center gap-1.5">
                {PRESETS.map(([label, make]) => (
                  <Button
                    key={label}
                    variant={chosen.name === label ? "secondary" : "ghost"}
                    size="sm"
                    aria-pressed={chosen.name === label}
                    onClick={() => setChosen(make())}
                  >
                    {label}
                  </Button>
                ))}
                {rows.length > 0 && (
                  <>
                    <Button variant="ghost" size="sm" onClick={() => setChosen(NONE)}>
                      <X /> Clear
                    </Button>
                    {/* The export acts on the selection, so it sits with it. */}
                    <ActionButton
                      variant="outline"
                      size="sm"
                      pendingLabel="Exporting…"
                      onAction={async () => exportSelection(rows, settings.temperature)}
                    >
                      <Download /> Export CSV
                    </ActionButton>
                  </>
                )}
              </span>
            </div>
            <Scatter
              build={buildScatter}
              projection={settings.projection}
              onBrush={setChosen}
              onPin={setPin}
            />
          </section>
          <ChartRow className="md:grid-cols-[1.25fr_1fr]">
            <ChartPanel
              title="Precision against recall"
              note="Illustrative curves for three ranking methods"
            >
              <PlotFigure build={buildPr} height={176} />
            </ChartPanel>
            <ChartPanel
              title="Score distribution"
              meta={
                <Legend
                  items={LABELS.map((l) => ({
                    label: l,
                    colour: labelSwatch(l),
                    mark: "square" as const,
                  }))}
                />
              }
              note={
                <Meta
                  items={[
                    rows.length
                      ? `${rows.length.toLocaleString("en-US")} selected`
                      : "All channels",
                    `${(travelShare * 100).toFixed(0)}% travel`,
                  ]}
                  className="num"
                />
              }
            >
              <PlotFigure build={buildHist} height={176} />
            </ChartPanel>
          </ChartRow>

          <section className="panel p-5 xl:hidden">
            <Inspector settings={settings} pin={pin} onPin={setPin} wide />
          </section>
        </main>

        <aside className="hidden min-h-0 overflow-auto border-l bg-background/40 p-5 backdrop-blur-xl xl:block">
          <Inspector settings={settings} pin={pin} onPin={setPin} />
        </aside>
      </div>
    </div>
  )
}
