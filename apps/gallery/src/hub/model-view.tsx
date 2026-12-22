import type { VizTokens } from "@atelier/theme/viz"
import * as Plot from "@observablehq/plot"
import { ChevronLeft, ChevronRight, Database, Download, NotebookPen } from "lucide-react"
import { useCallback, useId, useMemo, useState } from "react"
import { Backdrop } from "@/blocks/backdrop"
import { Legend } from "@/blocks/legend"
import { labelWidth, PlotFigure } from "@/blocks/plot-figure"
import { Delta } from "@/blocks/primitives"
import { CopyButton, NotBuiltButton, Skeleton } from "@/blocks/states"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { cn } from "@/lib/utils"
import { Fact, Files, LoadError, Segments, Tag, Uri, useLoad } from "./parts"
import { type EvalRow, formatBytes, hub, type Kind, type ModelInfo } from "./source"

/** What a threshold does to a set of scored, labelled rows. */
function score(rows: EvalRow[], threshold: number) {
  let tp = 0
  let fp = 0
  let fn = 0
  let tn = 0
  for (const row of rows) {
    const flagged = row.score >= threshold
    if (flagged && row.label) tp++
    else if (flagged) fp++
    else if (row.label) fn++
    else tn++
  }
  const precision = tp + fp ? tp / (tp + fp) : 0
  const recall = tp + fn ? tp / (tp + fn) : 0
  return {
    tp,
    fp,
    fn,
    tn,
    precision,
    recall,
    f1: precision + recall ? (2 * precision * recall) / (precision + recall) : 0,
  }
}

/** Area under the ROC curve: how often a positive outranks a negative. */
function auc(rows: EvalRow[]) {
  const sorted = [...rows].sort((a, b) => a.score - b.score)
  let ranks = 0
  let positives = 0
  sorted.forEach((row, i) => {
    if (!row.label) return
    ranks += i + 1
    positives++
  })
  const negatives = rows.length - positives
  return positives && negatives
    ? (ranks - (positives * (positives + 1)) / 2) / (positives * negatives)
    : 0
}

const percent = (n: number) => `${(n * 100).toFixed(1)}%`
const SLICES = [
  { value: "language", label: "Language" },
  { value: "size", label: "Channel size" },
] as const
type SliceKey = (typeof SLICES)[number]["value"]

const LABELS = ["Travel", "Not travel"]
const swatch = (label: string) => (label === "Travel" ? "var(--series-1)" : "var(--viz-text)")

const distribution = (t: VizTokens, rows: EvalRow[], threshold: number) => ({
  marginLeft: labelWidth(t, ["200"]) + 14,
  marginBottom: 28,
  x: { label: "Score", labelAnchor: "center" as const, domain: [0, 1], ticks: 5, tickSize: 0 },
  y: { label: null, ticks: 3, tickSize: 0 },
  color: { domain: LABELS, range: [t.series[0], t.text] },
  marks: [
    Plot.gridY({ stroke: t.grid, strokeOpacity: 1, ticks: 3 }),
    // Everything at or above the threshold is flagged.
    Plot.rect([{ x1: threshold, x2: 1 }], {
      x1: "x1",
      x2: "x2",
      fill: t.series[0],
      fillOpacity: 0.07,
    }),
    Plot.rectY(
      rows.map((row) => ({ label: row.label ? "Travel" : "Not travel", score: row.score })),
      Plot.binX<Plot.RectYOptions>(
        { y: "count" },
        {
          x: "score",
          fill: "label",
          thresholds: 25,
          stroke: t.surface,
          strokeWidth: 1,
          insetLeft: 1,
          insetRight: 1,
        }
      )
    ),
    Plot.ruleX([threshold], { stroke: t.ink, strokeWidth: 1.5, strokeDasharray: "5,4" }),
    Plot.ruleY([0], { stroke: t.axis }),
  ],
})

const tradeoff = (t: VizTokens, rows: EvalRow[], threshold: number) => {
  const curve = Array.from({ length: 49 }, (_, i) => {
    const at = 0.02 + i * 0.02
    const m = score(rows, at)
    return { at, precision: m.precision, recall: m.recall }
  }).filter((p) => p.recall > 0)
  const now = score(rows, threshold)
  return {
    marginLeft: labelWidth(t, ["100%"]) + 12,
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
    marks: [
      Plot.gridY({ stroke: t.grid, strokeOpacity: 1, ticks: 4 }),
      Plot.lineY(curve, {
        x: "recall",
        y: "precision",
        stroke: t.series[0],
        strokeWidth: 2,
        curve: "monotone-x",
        clip: true,
      }),
      Plot.dot([now], {
        x: "recall",
        y: "precision",
        r: 6,
        fill: t.series[0],
        stroke: t.surface,
        strokeWidth: 2.5,
      }),
      Plot.dot([now], { x: "recall", y: "precision", r: 10, stroke: t.ink, strokeWidth: 1.25 }),
    ],
  }
}

/** The four outcomes at this threshold, shaded by how many rows land in each. */
function Confusion({ m, total }: { m: ReturnType<typeof score>; total: number }) {
  const cells = [
    { name: "Flagged, is travel", count: m.tp, good: true },
    { name: "Flagged, is not", count: m.fp, good: false },
    { name: "Passed, is travel", count: m.fn, good: false },
    { name: "Passed, is not", count: m.tn, good: true },
  ]
  return (
    <div className="grid grid-cols-2 gap-1.5">
      {cells.map((cell) => {
        const share = total ? cell.count / total : 0
        return (
          <div
            key={cell.name}
            className="rounded-lg p-3"
            style={{
              background: `color-mix(in oklab, var(${cell.good ? "--primary" : "--status-warning"}) ${Math.round(6 + share * 46)}%, transparent)`,
            }}
          >
            <div className="text-xs text-ink-2">{cell.name}</div>
            <div className="figure mt-1 text-[28px]">{cell.count.toLocaleString("en-US")}</div>
            <div className="num text-xs text-muted-foreground">{percent(share)}</div>
          </div>
        )
      })}
    </div>
  )
}

function Stat({ label, value, delta }: { label: string; value: string; delta?: number }) {
  return (
    <div className="space-y-1.5 p-5">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="figure text-[32px]">{value}</div>
      {delta !== undefined && (
        <Delta value={delta * 100} unit="pp" period="vs previous" className="text-xs" />
      )}
    </div>
  )
}

function Overview({
  info,
  versionName,
  open,
}: {
  info: ModelInfo
  versionName: string
  open: (kind: Kind, id: string) => void
}) {
  const index = Math.max(
    0,
    info.versions.findIndex((v) => v.name === versionName)
  )
  const version = info.versions[index]
  const previous = info.versions[index + 1]
  const [threshold, setThreshold] = useState(info.threshold)
  const [sliceBy, setSliceBy] = useState<SliceKey>("language")
  const [focus, setFocus] = useState<string | null>(null)
  const thresholdId = useId()

  const rows = useMemo(
    () => (focus ? version.evaluation.filter((row) => row[sliceBy] === focus) : version.evaluation),
    [version, focus, sliceBy]
  )
  const now = useMemo(() => score(rows, threshold), [rows, threshold])
  const before = useMemo(
    () => (previous && !focus ? score(previous.evaluation, threshold) : null),
    [previous, focus, threshold]
  )
  const area = useMemo(() => auc(rows), [rows])
  const areaBefore = useMemo(
    () => (previous && !focus ? auc(previous.evaluation) : null),
    [previous, focus]
  )
  const slices = useMemo(() => {
    const names = [...new Set(version.evaluation.map((row) => row[sliceBy]))]
    return names
      .map((name) => {
        const part = version.evaluation.filter((row) => row[sliceBy] === name)
        return { name, n: part.length, ...score(part, threshold) }
      })
      .sort((a, b) => b.n - a.n)
  }, [version, sliceBy, threshold])
  const overall = useMemo(() => score(version.evaluation, threshold), [version, threshold])
  const buildDistribution = useCallback(
    (t: VizTokens) => distribution(t, rows, threshold),
    [rows, threshold]
  )
  const buildTradeoff = useCallback(
    (t: VizTokens) => tradeoff(t, rows, threshold),
    [rows, threshold]
  )

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="flex min-w-0 flex-col gap-5">
        {/* One widget: the threshold, what it flags, and what that costs. */}
        <section className="panel overflow-hidden" aria-label="Evaluation">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b p-4 md:px-5">
            <div className="min-w-0">
              <h2 className="text-[17px] leading-tight">Evaluation on the holdout</h2>
              <p className="num mt-0.5 text-xs text-muted-foreground">
                {rows.length.toLocaleString("en-US")} channels
                {focus ? ` · ${focus} only` : ""} · {version.name}
              </p>
            </div>
            <div className="flex w-full min-w-0 items-center gap-3 sm:ml-auto sm:w-auto sm:min-w-64 sm:max-w-sm sm:flex-1">
              <span id={thresholdId} className="text-[13px] font-medium whitespace-nowrap">
                Threshold
              </span>
              <Slider
                thumbAlignment="center"
                aria-labelledby={thresholdId}
                value={[threshold]}
                onValueChange={(value) => setThreshold((value as number[])[0])}
                min={0.05}
                max={0.95}
                step={0.01}
              />
              <span className="label-mono num w-9 text-right text-xs">{threshold.toFixed(2)}</span>
              {threshold !== info.threshold && (
                <Button variant="ghost" size="sm" onClick={() => setThreshold(info.threshold)}>
                  Reset
                </Button>
              )}
            </div>
          </div>
          <div className="grid grid-cols-2 divide-x border-b lg:grid-cols-4 max-lg:[&>*:nth-child(n+3)]:border-t">
            <Stat
              label="Precision"
              value={percent(now.precision)}
              delta={before ? now.precision - before.precision : undefined}
            />
            <Stat
              label="Recall"
              value={percent(now.recall)}
              delta={before ? now.recall - before.recall : undefined}
            />
            <Stat label="F1" value={now.f1.toFixed(3)} />
            <Stat
              label="ROC AUC"
              value={area.toFixed(3)}
              delta={areaBefore !== null ? area - areaBefore : undefined}
            />
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:divide-x">
            <div className="space-y-3 p-4 md:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-[13px] font-semibold">Scores by reviewed label</h3>
                <div className="text-xs text-muted-foreground">
                  <Legend
                    items={LABELS.map((label) => ({
                      label,
                      colour: swatch(label),
                      mark: "square" as const,
                    }))}
                  />
                </div>
              </div>
              <PlotFigure build={buildDistribution} height={220} />
              <p className="text-xs text-muted-foreground">
                The shaded side is flagged as travel. Drag the threshold to move the line.
              </p>
            </div>
            <div className="space-y-3 border-t p-4 md:p-5 lg:border-t-0">
              <h3 className="text-[13px] font-semibold">Outcomes at this threshold</h3>
              <Confusion m={now} total={rows.length} />
            </div>
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)] border-t lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] lg:divide-x">
            <div className="space-y-3 p-4 md:p-5">
              <h3 className="text-[13px] font-semibold">Precision against recall</h3>
              <PlotFigure build={buildTradeoff} height={200} />
            </div>
            <div className="space-y-3 border-t p-4 md:p-5 lg:border-t-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-[13px] font-semibold">Where it is weaker</h3>
                <Segments
                  label="Slice by"
                  value={sliceBy}
                  onChange={(next) => {
                    setSliceBy(next)
                    setFocus(null)
                  }}
                  options={SLICES}
                />
              </div>
              <Table className="text-[13px]">
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Slice</TableHead>
                    <TableHead className="text-right">Rows</TableHead>
                    <TableHead className="text-right">Precision</TableHead>
                    <TableHead>Recall</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {slices.map((slice) => {
                    const on = focus === slice.name
                    const gap = slice.recall - overall.recall
                    return (
                      <TableRow
                        key={slice.name}
                        aria-selected={on}
                        className={cn(
                          "cursor-pointer",
                          on && "bg-primary-soft hover:bg-primary-soft"
                        )}
                        onClick={() => setFocus(on ? null : slice.name)}
                      >
                        <TableCell>
                          <button
                            type="button"
                            className="rounded-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            aria-pressed={on}
                            onClick={(event) => {
                              event.stopPropagation()
                              setFocus(on ? null : slice.name)
                            }}
                          >
                            {slice.name}
                          </button>
                        </TableCell>
                        <TableCell className="num text-right text-muted-foreground">
                          {slice.n}
                        </TableCell>
                        <TableCell className="num text-right">{percent(slice.precision)}</TableCell>
                        <TableCell>
                          <span className="flex items-center gap-2">
                            <span className="num w-12 text-right">{percent(slice.recall)}</span>
                            <span className="hidden h-1.5 flex-1 overflow-hidden rounded-full bg-track sm:block">
                              <span
                                className={cn(
                                  "block h-full rounded-full",
                                  gap < -0.05
                                    ? "bg-warning"
                                    : "bg-primary bg-(image:--accent-gradient)"
                                )}
                                style={{ width: `${slice.recall * 100}%` }}
                              />
                            </span>
                          </span>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
              <p className="text-xs text-muted-foreground">
                {focus
                  ? `Everything above now describes ${focus} only. Press it again to return to all channels.`
                  : "Press a slice to see the whole evaluation for it. Amber marks recall more than 5 points under the overall."}
              </p>
            </div>
          </div>
        </section>

        <section className="panel grid gap-6 p-5 md:grid-cols-3 md:p-6">
          {info.card.map((section) => (
            <div key={section.title} className="space-y-2">
              <h3 className="text-[15px]">{section.title}</h3>
              <p className="text-[13px] leading-relaxed text-ink-2">{section.body}</p>
            </div>
          ))}
        </section>
      </div>

      <div className="panel divide-y">
        <section className="p-5">
          <h3 className="mb-1 text-[15px]">About</h3>
          <dl className="divide-y">
            <Fact label="Task">{info.task}</Fact>
            <Fact label="Framework">{info.framework}</Fact>
            <Fact label="Parameters">{info.parameters}</Fact>
            <Fact label="Size">{formatBytes(info.bytes)}</Fact>
            <Fact label="Latency">{version.latencyMs.toFixed(1)} ms per 1K rows</Fact>
            <Fact label="Owner">{info.owner}</Fact>
          </dl>
        </section>
        <section className="space-y-2 p-5">
          <h3 className="text-[15px]">Trained on</h3>
          <button
            type="button"
            onClick={() => open("dataset", info.trainedOn)}
            className="-mx-2 flex w-[calc(100%+1rem)] items-center gap-2.5 rounded-md px-2 py-2 text-left outline-none hover:bg-hover focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Database className="size-4 text-muted-foreground" />
            <span className="label-mono min-w-0 flex-1 truncate text-xs font-medium">
              {info.trainedOn}
            </span>
            <ChevronRight className="size-4 text-muted-foreground" />
          </button>
        </section>
        <section className="p-5">
          <h3 className="mb-1 text-[15px]">Training settings</h3>
          <dl className="divide-y">
            {Object.entries(info.hyperparameters).map(([name, value]) => (
              <Fact key={name} label={name}>
                {value}
              </Fact>
            ))}
          </dl>
        </section>
        <section className="space-y-2 p-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[15px]">Load it</h3>
            <CopyButton value={info.usage} label="Copy" />
          </div>
          <pre className="label-mono overflow-x-auto rounded-lg bg-muted p-3 text-[11px] leading-relaxed">
            {info.usage}
          </pre>
        </section>
      </div>
    </div>
  )
}

function Versions({
  info,
  current,
  choose,
}: {
  info: ModelInfo
  current: string
  choose: (name: string) => void
}) {
  return (
    <div className="panel overflow-x-auto p-2 md:p-3">
      <Table className="text-[13px]">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>Version</TableHead>
            <TableHead>Stage</TableHead>
            <TableHead className="text-right">Precision</TableHead>
            <TableHead className="text-right">Recall</TableHead>
            <TableHead className="text-right">ROC AUC</TableHead>
            <TableHead className="hidden text-right md:table-cell">Latency</TableHead>
            <TableHead className="hidden lg:table-cell">What changed</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {info.versions.map((version) => {
            const m = score(version.evaluation, info.threshold)
            const on = version.name === current
            return (
              <TableRow
                key={version.name}
                aria-selected={on}
                className={cn("cursor-pointer", on && "bg-primary-soft hover:bg-primary-soft")}
                onClick={() => choose(version.name)}
              >
                <TableCell>
                  <button
                    type="button"
                    aria-pressed={on}
                    className="rounded-sm text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    onClick={(event) => {
                      event.stopPropagation()
                      choose(version.name)
                    }}
                  >
                    <span className="font-semibold">{version.name}</span>
                    <span className="num block text-xs text-muted-foreground">{version.date}</span>
                  </button>
                </TableCell>
                <TableCell>
                  <Tag tone={version.stage === "Archived" ? "plain" : "accent"}>
                    {version.stage}
                  </Tag>
                </TableCell>
                <TableCell className="num text-right">{percent(m.precision)}</TableCell>
                <TableCell className="num text-right">{percent(m.recall)}</TableCell>
                <TableCell className="num text-right">
                  {auc(version.evaluation).toFixed(3)}
                </TableCell>
                <TableCell className="num hidden text-right md:table-cell">
                  {version.latencyMs.toFixed(1)} ms
                </TableCell>
                <TableCell className="hidden text-ink-2 lg:table-cell">{version.note}</TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
      <p className="px-2 pt-3 pb-1 text-xs text-muted-foreground">
        Figures at the default threshold of {info.threshold.toFixed(2)}. Press a version to explore
        it.
      </p>
    </div>
  )
}

const TABS = [
  { value: "overview", label: "Card" },
  { value: "versions", label: "Versions" },
  { value: "files", label: "Files" },
] as const

export function ModelView({
  id,
  open,
}: {
  id: string
  open: (kind: Kind | "browse", id?: string) => void
}) {
  const [tab, setTab] = useState<(typeof TABS)[number]["value"]>("overview")
  const [versionName, setVersionName] = useState("")
  const { data: info, error, retry } = useLoad(() => hub.model(id), [id])
  const current = info?.versions.find((v) => v.name === versionName) ?? info?.versions[0]
  return (
    <main className="mx-auto flex max-w-[1360px] flex-col gap-5 p-4 md:p-6">
      <header className="relative isolate space-y-4">
        <Backdrop
          kind="regression"
          className="-inset-x-4 -top-6 -bottom-6 -z-10 opacity-50 md:-inset-x-6 [mask-image:linear-gradient(to_right,transparent_45%,black)]"
        />
        <Button variant="ghost" size="sm" className="-ml-2.5" onClick={() => open("browse")}>
          <ChevronLeft /> All datasets and models
        </Button>
        {error ? (
          <div className="panel p-5">
            <LoadError what="this model" message={error} retry={retry} />
          </div>
        ) : !info || !current ? (
          <div className="space-y-3">
            <Skeleton className="h-9 w-72" />
            <Skeleton className="h-4 w-full max-w-xl" />
            <Skeleton className="h-6 w-80" />
          </div>
        ) : (
          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
            <div className="min-w-0 space-y-2.5">
              <div className="text-xs text-muted-foreground">
                Model · {current.name} · {current.stage} · updated {current.date}
              </div>
              <h1 className="text-[28px] leading-tight md:text-[32px]">{info.name}</h1>
              <p className="max-w-[68ch] text-sm leading-relaxed text-ink-2">{info.summary}</p>
              <div className="flex flex-wrap items-center gap-1.5">
                <Tag tone="accent">{info.task}</Tag>
                {info.tags.map((tag) => (
                  <Tag key={tag}>{tag}</Tag>
                ))}
              </div>
              <Uri value={info.uri.replace(/v\d+$/, current.name)} className="max-w-full" />
            </div>
            <div className="flex flex-wrap gap-2">
              <NotBuiltButton variant="outline" size="sm">
                <NotebookPen /> Open in notebook
              </NotBuiltButton>
              <NotBuiltButton variant="outline" size="sm">
                <Download /> Download
              </NotBuiltButton>
            </div>
          </div>
        )}
      </header>
      {info && current && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Segments label="Model sections" value={tab} onChange={setTab} options={TABS} />
            <Segments
              label="Version"
              value={current.name}
              onChange={setVersionName}
              options={info.versions.map((v) => ({ value: v.name, label: v.name, count: v.stage }))}
            />
          </div>
          {tab === "overview" ? (
            <Overview
              key={`${info.id}-${current.name}`}
              info={info}
              versionName={current.name}
              open={open}
            />
          ) : tab === "versions" ? (
            <Versions
              info={info}
              current={current.name}
              choose={(name) => {
                setVersionName(name)
                setTab("overview")
              }}
            />
          ) : (
            <div className="panel p-5 md:p-6">
              <Files files={info.files} root={info.uri} />
            </div>
          )}
        </>
      )}
    </main>
  )
}
