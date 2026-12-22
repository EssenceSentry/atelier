import { CalendarSearch, Play, RotateCw } from "lucide-react"
import { useEffect, useState } from "react"

import { AppBar } from "@/blocks/app-bar"
import { SectionHeader, type Status, StatusBadge } from "@/blocks/primitives"
import {
  ActionButton,
  CopyButton,
  EmptyState,
  ErrorState,
  LiveIndicator,
  NotBuiltButton,
  Skeleton,
  UndoNotice,
} from "@/blocks/states"
import { Button } from "@/components/ui/button"
import type { LiveStatus } from "@/lib/live"

const statuses: Status[] = ["running", "done", "succeeded", "failed", "warning", "queued", "paused"]
const liveStatuses: LiveStatus[] = ["example", "connecting", "live", "offline"]

/** The undo notice after a release; once it closes, the demo can run again. */
function ReleaseExample() {
  const [round, setRound] = useState(0)
  const [phase, setPhase] = useState<"released" | "undone" | "final">("released")
  const release = () => {
    setRound((n) => n + 1)
    setPhase("released")
  }
  if (phase === "released")
    return (
      <UndoNotice key={round} onUndo={() => setPhase("undone")} onExpire={() => setPhase("final")}>
        Released the 30 GiB volume held by job{" "}
        <span className="label-mono text-xs whitespace-nowrap">…866245</span>.
      </UndoNotice>
    )
  return (
    <div className="flex items-center justify-between gap-3 text-[13px] text-muted-foreground">
      {phase === "final" ? "The release is final." : "Release undone."}
      <Button size="sm" variant="destructive" onClick={release}>
        {phase === "final" ? "Release again" : "Release volume"}
      </Button>
    </div>
  )
}

/** Retry shows its progress, then the outcome; the demo can be replayed. */
function RetryExample() {
  const [fixed, setFixed] = useState(false)
  if (fixed)
    return (
      <div className="flex items-center justify-between gap-3 rounded-lg bg-muted px-4 py-3 text-[13px]">
        <span>Query finished in 4.2 s, 128 rows.</span>
        <Button size="sm" variant="ghost" onClick={() => setFixed(false)}>
          Show the error again
        </Button>
      </div>
    )
  return (
    <ErrorState
      title="Query timed out after 30 s"
      action={
        <ActionButton
          size="sm"
          variant="outline"
          pendingLabel="Retrying…"
          onAction={async () => {
            await new Promise((done) => setTimeout(done, 1500))
            setFixed(true)
          }}
        >
          <RotateCw /> Retry
        </ActionButton>
      }
    >
      The warehouse was suspended while the query queued. Retry resumes it first.
    </ErrorState>
  )
}

const tiles = [
  { key: "throughput", label: "Throughput", value: "412 /s", line: [5, 6, 5, 7, 8, 7, 9, 8, 9] },
  { key: "gpu", label: "GPU", value: "87%", line: [7, 8, 8, 7, 9, 8, 8, 9, 8] },
  { key: "memory", label: "Memory", value: "21.4 GiB", line: [3, 4, 4, 5, 6, 6, 7, 8, 8] },
  { key: "spend", label: "Spend", value: "$38.20", line: [1, 2, 3, 4, 5, 6, 7, 8, 9] },
]
const series = [22, 30, 28, 41, 38, 52, 49, 61, 58, 66, 71, 69, 78, 83, 80, 88]

/** A line through evenly spaced values, drawn to fill whatever box holds it. */
function Line({
  values,
  area,
  className,
}: {
  values: number[]
  area?: boolean
  className?: string
}) {
  const top = Math.max(...values) * 1.1
  const at = values.map((v, i) => `${(i / (values.length - 1)) * 100},${100 - (v / top) * 100}`)
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className={className} aria-hidden="true">
      {area && <polygon points={`0,100 ${at.join(" ")} 100,100`} className="fill-primary-soft" />}
      <polyline
        points={at.join(" ")}
        fill="none"
        className="stroke-primary"
        strokeWidth={1.75}
        vectorEffect="non-scaling-stroke"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** Skeletons give way to content of the same shape; the demo can be replayed. */
function LoadingExample() {
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    if (!loading) return
    const timer = setTimeout(() => setLoading(false), 2200)
    return () => clearTimeout(timer)
  }, [loading])
  return (
    <section className="panel col-span-12 flex flex-col gap-5 p-5 lg:col-span-7">
      <SectionHeader
        title="Loading"
        meta={<span>skeletons shaped like what they replace</span>}
        actions={
          <Button size="sm" variant="outline" disabled={loading} onClick={() => setLoading(true)}>
            <RotateCw /> {loading ? "Loading…" : "Replay"}
          </Button>
        }
      />
      <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4">
        {tiles.map((tile) =>
          loading ? (
            <div key={tile.key} className="space-y-3">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-7 w-24" />
              <Skeleton className="h-9 w-full" />
            </div>
          ) : (
            <div key={tile.key} className="atelier-enter space-y-3">
              <div className="h-3 text-xs leading-3 text-muted-foreground">{tile.label}</div>
              <div className="figure h-7 text-2xl leading-7">{tile.value}</div>
              <Line values={tile.line} className="h-9 w-full" />
            </div>
          )
        )}
      </div>
      {loading ? (
        <Skeleton className="min-h-52 w-full flex-1" />
      ) : (
        <figure className="atelier-enter flex min-h-52 flex-1 flex-col gap-2">
          <Line values={series} area className="min-h-0 w-full flex-1" />
          <figcaption className="text-xs text-muted-foreground">
            The chart takes the space its skeleton held, so nothing moves.
          </figcaption>
        </figure>
      )}
    </section>
  )
}

/** The blocks an app shows before, without and instead of its content. */
export function StatesScreen() {
  return (
    <div className="min-h-svh">
      <AppBar product="Atelier" crumbs={["States"]} innerClassName="mx-auto max-w-[1360px]" />

      <main className="atelier-enter atelier-scroll mx-auto grid max-w-[1360px] grid-cols-12 gap-4 p-4 md:gap-5 md:p-6">
        <LoadingExample />

        <div className="col-span-12 flex flex-col gap-4 md:gap-5 lg:col-span-5">
          <section className="panel space-y-5 p-5">
            <SectionHeader title="Status" />
            <div className="space-y-2">
              <div className="flex flex-wrap gap-2">
                {statuses.map((status) => (
                  <StatusBadge key={status} status={status} />
                ))}
              </div>
              <p className="text-xs text-muted-foreground">
                Done is routine completion. Succeeded, the only green one, marks an outcome worth
                noticing, such as a healthy service.
              </p>
            </div>
            <div className="space-y-3">
              <div className="text-xs text-muted-foreground">
                Live source, from <code className="label-mono">useLiveState</code>
              </div>
              <div className="flex flex-wrap gap-x-6 gap-y-3">
                {liveStatuses.map((status) => (
                  <LiveIndicator key={status} status={status} />
                ))}
              </div>
            </div>
          </section>

          <section className="panel flex-1 space-y-4 p-5">
            <SectionHeader title="Errors" />
            <RetryExample />
          </section>
        </div>

        <section className="panel col-span-12 flex md:col-span-6 lg:col-span-4">
          <EmptyState
            className="flex-1 justify-start"
            icon={<Play />}
            title="No runs yet"
            action={
              <NotBuiltButton size="sm">
                <Play /> Start a run
              </NotBuiltButton>
            }
          >
            Runs started from a notebook appear here as soon as their first cell starts.
          </EmptyState>
        </section>

        <section className="panel col-span-12 flex md:col-span-6 lg:col-span-4">
          <EmptyState
            className="flex-1 justify-start"
            icon={<CalendarSearch />}
            title="No rows for September"
            action={
              <NotBuiltButton size="sm" variant="outline">
                Change month
              </NotBuiltButton>
            }
          >
            The query ran and returned nothing for this month.
          </EmptyState>
        </section>

        <section className="panel col-span-12 space-y-4 p-5 lg:col-span-4">
          <SectionHeader title="Feedback" />
          <ReleaseExample />
          <div className="flex items-center justify-between gap-3 text-[13px] text-muted-foreground">
            Copy confirms itself
            <CopyButton />
          </div>
        </section>
      </main>
    </div>
  )
}
