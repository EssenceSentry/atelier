import { Box, Database, Search } from "lucide-react"
import { useState } from "react"
import { EmptyState, Skeleton } from "@/blocks/states"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { LoadError, Segments, Tag, useLoad } from "./parts"
import { type Entry, hub, type Kind } from "./source"

type Shown = "all" | Kind

function Card({ entry, open }: { entry: Entry; open: (kind: Kind, id: string) => void }) {
  const Icon = entry.kind === "dataset" ? Database : Box
  return (
    <button
      type="button"
      onClick={() => open(entry.kind, entry.id)}
      className="panel group flex flex-col gap-4 p-5 text-left outline-none transition-shadow hover:shadow-overlay focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary-ink">
          <Icon className="size-[18px]" />
        </span>
        <div className="min-w-0">
          <div className="text-xs text-muted-foreground">
            {entry.kind === "dataset" ? "Dataset" : "Model"} · updated {entry.updated}
          </div>
          <h2 className="truncate text-[17px] leading-tight">{entry.name}</h2>
        </div>
      </div>
      <p className="line-clamp-2 text-[13px] leading-relaxed text-ink-2">{entry.summary}</p>
      <dl className="mt-auto grid grid-cols-3 gap-3 border-t pt-4">
        {entry.figures.map((figure) => (
          <div key={figure.label}>
            <dt className="text-xs text-muted-foreground">{figure.label}</dt>
            <dd className="num text-[15px] font-semibold">{figure.value}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-wrap gap-1.5">
        {entry.tags.slice(0, 3).map((tag) => (
          <Tag key={tag}>{tag}</Tag>
        ))}
      </div>
      <code className="label-mono truncate text-[11px] text-muted-foreground">{entry.uri}</code>
    </button>
  )
}

export function BrowseView({ open }: { open: (kind: Kind, id: string) => void }) {
  const [shown, setShown] = useState<Shown>("all")
  const [query, setQuery] = useState("")
  const { data, error, loading, retry } = useLoad(() => hub.list(), [])
  const needle = query.trim().toLowerCase()
  const entries = (data ?? []).filter(
    (entry) =>
      (shown === "all" || entry.kind === shown) &&
      (!needle ||
        [entry.name, entry.summary, entry.uri, ...entry.tags].some((text) =>
          text.toLowerCase().includes(needle)
        ))
  )
  const count = (kind: Shown) =>
    String((data ?? []).filter((entry) => kind === "all" || entry.kind === kind).length)
  return (
    <main className="atelier-enter mx-auto flex max-w-[1360px] flex-col gap-5 p-4 md:p-6">
      <header className="space-y-1">
        <h1 className="text-[28px] leading-tight md:text-[32px]">Datasets and models</h1>
        <p className="text-sm text-muted-foreground">
          Everything saved under <code className="label-mono text-xs">s3://ds-lab</code>. The
          entries and their figures are illustrative.
        </p>
      </header>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <Segments
          label="Kind shown"
          value={shown}
          onChange={setShown}
          options={[
            { value: "all", label: "All", count: data ? count("all") : undefined },
            { value: "dataset", label: "Datasets", count: data ? count("dataset") : undefined },
            { value: "model", label: "Models", count: data ? count("model") : undefined },
          ]}
        />
        <div className="relative ml-auto w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Search datasets and models"
            placeholder="Search by name, tag or path"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="pl-9"
          />
        </div>
      </div>
      {error ? (
        <div className="panel p-5">
          <LoadError what="the bucket listing" message={error} retry={retry} />
        </div>
      ) : loading && !data ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {["a", "b", "c", "d", "e", "f"].map((key) => (
            <Skeleton key={key} className="h-64 w-full rounded-(--panel-radius)" />
          ))}
        </div>
      ) : entries.length === 0 ? (
        <div className="panel">
          <EmptyState
            icon={<Search />}
            title="Nothing matches"
            action={
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setQuery("")
                  setShown("all")
                }}
              >
                Show everything
              </Button>
            }
          >
            No dataset or model has that name, tag or path.
          </EmptyState>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {entries.map((entry) => (
            <Card key={`${entry.kind}-${entry.id}`} entry={entry} open={open} />
          ))}
        </div>
      )}
    </main>
  )
}
