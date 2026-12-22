import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Box,
  Check,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Download,
  FilterX,
  Minus,
  NotebookPen,
  Search,
  X,
} from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { Thumb } from "@/blocks/primitives"
import { CopyButton, EmptyState, NotBuiltButton, Skeleton } from "@/blocks/states"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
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
import {
  type Cell,
  type Column,
  type ColumnStats,
  type DatasetInfo,
  type Filter,
  formatBytes,
  hub,
  type Kind,
  type Row,
} from "./source"

const PAGE = 25
const compact = (n: number) =>
  n >= 1e6
    ? `${(n / 1e6).toFixed(1)}M`
    : n >= 1e4
      ? `${Math.round(n / 1e3)}K`
      : n >= 1e3
        ? `${(n / 1e3).toFixed(1)}K`
        : String(Math.round(n))
const day = (n: number) => new Date(n * 86_400_000).toISOString().slice(0, 7)

// How wide each kind of column wants to be; the table scrolls inside its frame.
const WIDTH: Record<Column["type"], string> = {
  string: "min-w-[150px]",
  text: "min-w-[300px]",
  image: "min-w-[104px]",
  class: "min-w-[130px]",
  float: "min-w-[130px]",
  int: "min-w-[120px]",
  bool: "min-w-[110px]",
  list: "min-w-[190px]",
  timestamp: "min-w-[120px]",
  vector: "min-w-[130px]",
}

/** A vector as signed bars around a baseline: enough to tell two rows apart. */
function Vector({ values, className }: { values: number[]; className?: string }) {
  const peak = Math.max(...values.map(Math.abs), 0.001)
  return (
    <span className={cn("flex h-6 items-center gap-px", className)} aria-hidden="true">
      {values.map((v, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: positions in a fixed-length vector
        <span key={i} className="relative h-full w-1.5">
          <span
            className={cn(
              "absolute inset-x-0 rounded-[1px]",
              v >= 0 ? "bottom-1/2 bg-primary" : "top-1/2 bg-muted-foreground/60"
            )}
            style={{ height: `${(Math.abs(v) / peak) * 50}%` }}
          />
        </span>
      ))}
    </span>
  )
}

const Empty = () => <span className="text-xs text-faint italic">empty</span>

/** One value, drawn for its type. `full` is the inspector's untruncated form. */
function Value({ column, value, full = false }: { column: Column; value: Cell; full?: boolean }) {
  if (value === null) return <Empty />
  switch (column.type) {
    case "image":
      return (
        <Thumb
          seed={value as string}
          className={cn("aspect-video rounded-md", full ? "w-full max-w-[320px]" : "w-20")}
        />
      )
    case "text":
      return (
        <span
          className={cn(
            "block text-[13px] leading-snug whitespace-normal text-ink-2",
            !full && "line-clamp-2 max-w-[380px]"
          )}
        >
          {value as string}
        </span>
      )
    case "class":
      return (
        <span className="inline-flex h-6 items-center gap-1.5 rounded-full bg-muted px-2.5 text-xs font-medium whitespace-nowrap">
          {value as string}
        </span>
      )
    case "float":
      return (
        <span className="flex items-center gap-2">
          <span className="num w-12 text-right text-[13px]">{(value as number).toFixed(3)}</span>
          <span className="h-1.5 w-14 overflow-hidden rounded-full bg-track">
            <span
              className="block h-full rounded-full bg-primary bg-(image:--accent-gradient)"
              style={{ width: `${Math.min(1, value as number) * 100}%` }}
            />
          </span>
        </span>
      )
    case "int":
      return (
        <span className="num text-[13px]">
          {full ? (value as number).toLocaleString("en-US") : compact(value as number)}
        </span>
      )
    case "bool":
      return (
        <span className="inline-flex items-center gap-1.5 text-[13px]">
          {value ? (
            <Check className="size-3.5 text-primary" />
          ) : (
            <Minus className="size-3.5 text-muted-foreground" />
          )}
          {value ? "Yes" : "No"}
        </span>
      )
    case "list": {
      const items = value as string[]
      const shown = full ? items : items.slice(0, 2)
      return (
        <span className="flex flex-wrap gap-1">
          {shown.map((item) => (
            <span
              key={item}
              className="rounded-md bg-muted px-1.5 py-0.5 text-xs whitespace-nowrap"
            >
              {item}
            </span>
          ))}
          {items.length > shown.length && (
            <span className="num px-1 py-0.5 text-xs text-muted-foreground">
              +{items.length - shown.length}
            </span>
          )}
        </span>
      )
    }
    case "vector":
      return full ? (
        <span className="block space-y-2">
          <Vector values={value as number[]} className="h-12" />
          <span className="label-mono block text-[11px] leading-relaxed break-all text-muted-foreground">
            [{(value as number[]).map((v) => v.toFixed(3)).join(", ")}, …]
          </span>
        </span>
      ) : (
        <Vector values={value as number[]} />
      )
    case "timestamp":
      return <span className="num text-[13px] whitespace-nowrap">{value as string}</span>
    default:
      return (
        <span
          className={cn(
            // Identifiers are set in mono; names and other words are not.
            column.name.endsWith("_id") ? "label-mono text-xs" : "text-[13px] font-medium",
            !full && "block max-w-[220px] truncate"
          )}
        >
          {String(value)}
        </span>
      )
  }
}

/**
 * A column's distribution, small enough for a header and pressable: a bar or
 * a class narrows the table to the rows behind it.
 */
function Distribution({
  stats,
  filter,
  onFilter,
  name,
}: {
  stats?: ColumnStats
  filter?: Filter
  onFilter: (next: Filter | null) => void
  name: string
}) {
  if (!stats) return <Skeleton className="h-9 w-full" />
  if (stats.kind === "none")
    return <div className="flex h-9 items-end text-[11px] text-muted-foreground">{stats.note}</div>
  if (stats.kind === "classes") {
    const total = stats.classes.reduce((sum, c) => sum + c.count, 0) || 1
    const chosen = filter && "values" in filter ? filter.values : []
    const shown = stats.classes.slice(0, 7)
    return (
      <div className="space-y-1">
        <div className="flex h-3 gap-0.5">
          {shown.map((c) => {
            const on = chosen.includes(c.value)
            return (
              <button
                key={c.value}
                type="button"
                title={`${c.value}: ${c.count.toLocaleString("en-US")}`}
                aria-label={`Filter ${name} to ${c.value}, ${c.count} rows`}
                aria-pressed={on}
                onClick={() => {
                  const next = on ? chosen.filter((v) => v !== c.value) : [...chosen, c.value]
                  onFilter(next.length ? { values: next } : null)
                }}
                className={cn(
                  "min-w-1.5 rounded-[2px] bg-primary outline-none transition-opacity hover:opacity-100 focus-visible:ring-2 focus-visible:ring-ring",
                  chosen.length ? (on ? "opacity-100" : "opacity-25") : "opacity-70"
                )}
                style={{ flexGrow: c.count / total, flexBasis: 0 }}
              />
            )
          })}
        </div>
        <div className="num flex justify-between text-[11px] text-muted-foreground">
          <span>
            {stats.classes.length} {stats.classes.length === 1 ? "class" : "classes"}
          </span>
          {stats.nulls > 0 && <span>{stats.nulls.toLocaleString("en-US")} empty</span>}
        </div>
      </div>
    )
  }
  const peak = Math.max(...stats.bins.map((b) => b.count), 1)
  const range = filter && "from" in filter ? filter : null
  const label = (n: number) =>
    stats.of === "date" ? day(n) : n >= 1000 ? compact(n) : Number(n.toFixed(2)).toString()
  return (
    <div className="space-y-1">
      <div className="flex h-6 items-end gap-px">
        {stats.bins.map((bin) => {
          const on = range?.from === bin.from && range?.to === bin.to
          return (
            <button
              key={bin.from}
              type="button"
              title={`${label(bin.from)} to ${label(bin.to)}: ${bin.count.toLocaleString("en-US")}`}
              aria-label={`Filter ${name} to ${label(bin.from)} through ${label(bin.to)}, ${bin.count} rows`}
              aria-pressed={on}
              onClick={() => onFilter(on ? null : { from: bin.from, to: bin.to })}
              className="group flex h-full flex-1 items-end outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span
                className={cn(
                  "w-full rounded-t-[2px] bg-primary transition-opacity group-hover:opacity-100",
                  range ? (on ? "opacity-100" : "opacity-25") : "opacity-60"
                )}
                style={{ height: `${Math.max(6, (bin.count / peak) * 100)}%` }}
              />
            </button>
          )
        })}
      </div>
      <div className="num flex justify-between text-[11px] text-muted-foreground">
        <span>{label(stats.bins[0].from)}</span>
        <span>{stats.of === "length" ? "length" : ""}</span>
        <span>{label(stats.bins[stats.bins.length - 1].to)}</span>
      </div>
    </div>
  )
}

/** Which columns to show: a small menu that closes on a press elsewhere. */
function ColumnPicker({
  columns,
  hidden,
  onChange,
}: {
  columns: Column[]
  hidden: Set<string>
  onChange: (next: Set<string>) => void
}) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const outside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    const key = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false)
    document.addEventListener("pointerdown", outside)
    document.addEventListener("keydown", key)
    return () => {
      document.removeEventListener("pointerdown", outside)
      document.removeEventListener("keydown", key)
    }
  }, [open])
  return (
    <div className="relative" ref={root}>
      <Button variant="outline" size="sm" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Columns3 /> Columns
        <span className="num text-xs text-muted-foreground">
          {columns.length - hidden.size}/{columns.length}
        </span>
      </Button>
      {open && (
        <div className="absolute right-0 z-30 mt-1.5 w-60 rounded-xl bg-popover p-1.5 shadow-overlay">
          {columns.map((column) => (
            <label
              key={column.name}
              className="flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 text-[13px] hover:bg-hover"
            >
              <input
                type="checkbox"
                className="size-3.5 accent-(--primary)"
                checked={!hidden.has(column.name)}
                onChange={() => {
                  const next = new Set(hidden)
                  if (next.has(column.name)) next.delete(column.name)
                  else if (next.size < columns.length - 1) next.add(column.name)
                  onChange(next)
                }}
              />
              <span className="label-mono min-w-0 flex-1 truncate text-xs">{column.name}</span>
              <span className="text-[11px] text-muted-foreground">{column.type}</span>
            </label>
          ))}
        </div>
      )}
    </div>
  )
}

function exportRows(columns: Column[], rows: Row[]) {
  const quote = (value: Cell) =>
    `"${String(Array.isArray(value) ? value.join("|") : (value ?? "")).replace(/"/g, '""')}"`
  const lines = [
    columns.map((c) => c.name).join(","),
    ...rows.map((row) => columns.map((c) => quote(row[c.name])).join(",")),
  ]
  const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }))
  Object.assign(document.createElement("a"), { href: url, download: "selection.csv" }).click()
  URL.revokeObjectURL(url)
}

/** The whole of one row, every field in full. */
function Inspector({ info, row, close }: { info: DatasetInfo; row: Row; close: () => void }) {
  const key = info.columns[0].name
  return (
    <aside
      // Below the table on a narrow window, so bring it to the reader.
      ref={(el) => {
        if (el && !matchMedia("(min-width: 64rem)").matches)
          el.scrollIntoView({ block: "nearest", behavior: "smooth" })
      }}
      className="flex min-h-0 flex-col border-t lg:max-h-[calc(68svh+3rem)] lg:border-t-0 lg:border-l"
      aria-label="Row inspector"
    >
      <div className="flex items-center justify-between gap-2 border-b px-4 py-2.5">
        <div className="min-w-0">
          <div className="text-xs text-muted-foreground">Row</div>
          <div className="label-mono truncate text-xs font-medium">{String(row[key])}</div>
        </div>
        <div className="flex items-center gap-1">
          <CopyButton value={JSON.stringify(row, null, 2)} label="Copy JSON" />
          <Button variant="ghost" size="icon-sm" aria-label="Close the inspector" onClick={close}>
            <X />
          </Button>
        </div>
      </div>
      <dl className="min-h-0 flex-1 divide-y overflow-auto px-4">
        {info.columns.map((column) => (
          <div key={column.name} className="space-y-1.5 py-3">
            <dt className="flex items-baseline justify-between gap-3">
              <span className="label-mono text-xs font-medium">{column.name}</span>
              <span className="text-[11px] text-muted-foreground">{column.storage}</span>
            </dt>
            <dd>
              <Value column={column} value={row[column.name]} full />
            </dd>
          </div>
        ))}
      </dl>
    </aside>
  )
}

function Viewer({ info }: { info: DatasetInfo }) {
  const [split, setSplit] = useState(info.splits[0].name)
  const [page, setPage] = useState(0)
  const [search, setSearch] = useState("")
  const [sort, setSort] = useState<{ column: string; descending: boolean } | undefined>()
  const [filters, setFilters] = useState<Record<string, Filter>>({})
  const [hidden, setHidden] = useState<Set<string>>(new Set())
  const [inspected, setInspected] = useState<Row | null>(null)
  const [chosen, setChosen] = useState<Map<string, Row>>(new Map())
  const key = info.columns[0].name
  const columns = info.columns.filter((column) => !hidden.has(column.name))

  const stats = useLoad(() => hub.stats(info.id, split), [info.id, split])
  const rows = useLoad(
    () => hub.rows(info.id, { split, offset: page * PAGE, limit: PAGE, sort, search, filters }),
    [info.id, split, page, sort, search, filters]
  )
  const total = rows.data?.total ?? 0
  const pages = Math.max(1, Math.ceil(total / PAGE))
  const narrowed = search.trim() !== "" || Object.keys(filters).length > 0
  // Any change to what is asked for starts again from the first page.
  const restart = () => setPage(0)
  const clear = () => {
    setSearch("")
    setFilters({})
    restart()
  }
  const pageRows = rows.data?.rows ?? []
  const allChosen = pageRows.length > 0 && pageRows.every((row) => chosen.has(String(row[key])))
  const toggle = (row: Row) => {
    const next = new Map(chosen)
    const id = String(row[key])
    if (next.has(id)) next.delete(id)
    else next.set(id, row)
    setChosen(next)
  }
  const rangeText = (name: string, range: { from: number; to: number }) => {
    const column = info.columns.find((c) => c.name === name)
    const show = (n: number) =>
      column?.type === "timestamp"
        ? day(n)
        : n >= 1000
          ? compact(n)
          : Number(n.toFixed(2)).toString()
    const unit = column?.type === "string" || column?.type === "text" ? " characters" : ""
    return `${show(range.from)} to ${show(range.to)}${unit}`
  }
  const filterNote = Object.entries(filters).map(([name, filter]) => ({
    name,
    text: "values" in filter ? filter.values.join(", ") : rangeText(name, filter),
  }))

  return (
    <section className="panel overflow-hidden" aria-label="Dataset viewer">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2.5 border-b p-3">
        <Segments
          label="Split"
          value={split}
          onChange={(next) => {
            setSplit(next)
            setInspected(null)
            // A selection belongs to one split; an export should not mix them.
            setChosen(new Map())
            restart()
          }}
          options={info.splits.map((s) => ({
            value: s.name,
            label: s.name,
            count: s.rows.toLocaleString("en-US"),
          }))}
        />
        <div className="relative min-w-40 flex-1 sm:max-w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Search this split"
            placeholder="Search text columns"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              restart()
            }}
            className="h-8 pl-9"
          />
        </div>
        <div className="ml-auto flex items-center gap-2">
          {narrowed && (
            <Button variant="ghost" size="sm" onClick={clear}>
              <FilterX /> Clear filters
            </Button>
          )}
          <ColumnPicker columns={info.columns} hidden={hidden} onChange={setHidden} />
        </div>
        {(filterNote.length > 0 || chosen.size > 0) && (
          <div className="flex w-full flex-wrap items-center gap-1.5 text-xs">
            {filterNote.map((note) => (
              <button
                key={note.name}
                type="button"
                onClick={() => {
                  const { [note.name]: _, ...rest } = filters
                  setFilters(rest)
                  restart()
                }}
                className="inline-flex h-6 items-center gap-1 rounded-full bg-primary-soft pr-1.5 pl-2.5 text-primary-ink outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="label-mono">{note.name}</span>
                <span className="max-w-40 truncate">{note.text}</span>
                <X className="size-3" aria-label="Remove this filter" />
              </button>
            ))}
            {chosen.size > 0 && (
              <span className="ml-auto flex items-center gap-1.5">
                <span className="num font-medium">{chosen.size} selected</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => exportRows(info.columns, [...chosen.values()])}
                >
                  <Download /> Export CSV
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setChosen(new Map())}>
                  Clear
                </Button>
              </span>
            )}
          </div>
        )}
      </div>

      <div className={cn("grid", inspected && "lg:grid-cols-[minmax(0,1fr)_340px]")}>
        <div className="min-w-0">
          {rows.error ? (
            <div className="p-5">
              <LoadError what="these rows" message={rows.error} retry={rows.retry} />
            </div>
          ) : (
            <div
              className={cn(
                "max-h-[68svh] overflow-auto transition-opacity",
                rows.loading && rows.data && "opacity-60"
              )}
            >
              {/* A plain table: the kit's wraps itself in a second scroll box, which
                  would unpin the header and bury the sideways scrollbar. */}
              <table className="w-full border-separate border-spacing-0 text-[13px]">
                <TableHeader className="sticky top-0 z-20 bg-card">
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="sticky left-0 z-10 w-10 border-b bg-card align-bottom">
                      <input
                        type="checkbox"
                        className="mb-2 size-3.5 accent-(--primary)"
                        aria-label="Select every row on this page"
                        checked={allChosen}
                        onChange={() => {
                          const next = new Map(chosen)
                          for (const row of pageRows)
                            if (allChosen) next.delete(String(row[key]))
                            else next.set(String(row[key]), row)
                          setChosen(next)
                        }}
                      />
                    </TableHead>
                    {columns.map((column) => {
                      const sorted = sort?.column === column.name
                      const sortable =
                        column.type !== "image" &&
                        column.type !== "vector" &&
                        column.type !== "list"
                      return (
                        <TableHead
                          key={column.name}
                          className={cn(
                            "h-auto border-b border-l px-3 py-2.5 align-top",
                            WIDTH[column.type]
                          )}
                          aria-sort={
                            sorted ? (sort.descending ? "descending" : "ascending") : undefined
                          }
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="label-mono truncate text-xs font-semibold text-foreground">
                              {column.name}
                            </span>
                            {sortable && (
                              <button
                                type="button"
                                aria-label={`Sort by ${column.name}`}
                                onClick={() => {
                                  setSort(
                                    !sorted
                                      ? { column: column.name, descending: true }
                                      : sort.descending
                                        ? { column: column.name, descending: false }
                                        : undefined
                                  )
                                  restart()
                                }}
                                className={cn(
                                  "grid size-6 shrink-0 place-items-center rounded-md outline-none hover:bg-hover focus-visible:ring-2 focus-visible:ring-ring",
                                  sorted ? "text-primary" : "text-muted-foreground"
                                )}
                              >
                                {!sorted ? (
                                  <ArrowUpDown className="size-3.5" />
                                ) : sort.descending ? (
                                  <ArrowDown className="size-3.5" />
                                ) : (
                                  <ArrowUp className="size-3.5" />
                                )}
                              </button>
                            )}
                          </div>
                          <div className="mb-2 truncate text-[11px] font-normal text-muted-foreground">
                            {column.storage}
                          </div>
                          <Distribution
                            name={column.name}
                            stats={stats.data?.[column.name]}
                            filter={filters[column.name]}
                            onFilter={(next) => {
                              const { [column.name]: _, ...rest } = filters
                              setFilters(next ? { ...rest, [column.name]: next } : rest)
                              restart()
                            }}
                          />
                        </TableHead>
                      )
                    })}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {!rows.data
                    ? Array.from({ length: 8 }, (_, i) => (
                        // biome-ignore lint/suspicious/noArrayIndexKey: placeholders have no identity
                        <TableRow key={i} className="hover:bg-transparent">
                          <TableCell className="border-b" />
                          {columns.map((column) => (
                            <TableCell key={column.name} className="border-b border-l px-3 py-3">
                              <Skeleton
                                className={cn(
                                  "h-4",
                                  column.type === "image" ? "h-11 w-20" : "w-3/4"
                                )}
                              />
                            </TableCell>
                          ))}
                        </TableRow>
                      ))
                    : pageRows.map((row) => {
                        const id = String(row[key])
                        const open = inspected !== null && String(inspected[key]) === id
                        return (
                          <TableRow
                            key={id}
                            aria-selected={open}
                            onClick={() => setInspected(open ? null : row)}
                            className={cn(
                              "cursor-pointer",
                              open && "bg-primary-soft hover:bg-primary-soft"
                            )}
                          >
                            <TableCell
                              className={cn(
                                "sticky left-0 z-10 border-b",
                                open ? "bg-primary-soft" : "bg-card"
                              )}
                              onClick={(event) => event.stopPropagation()}
                            >
                              <input
                                type="checkbox"
                                className="size-3.5 accent-(--primary)"
                                aria-label={`Select row ${id}`}
                                checked={chosen.has(id)}
                                onChange={() => toggle(row)}
                              />
                            </TableCell>
                            {columns.map((column, i) => (
                              <TableCell
                                key={column.name}
                                className="border-b border-l px-3 py-2 align-middle"
                              >
                                {i === 0 ? (
                                  <button
                                    type="button"
                                    className="rounded-sm text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                    aria-label={`Inspect row ${id}`}
                                    onClick={(event) => {
                                      event.stopPropagation()
                                      setInspected(open ? null : row)
                                    }}
                                  >
                                    <Value column={column} value={row[column.name]} />
                                  </button>
                                ) : (
                                  <Value column={column} value={row[column.name]} />
                                )}
                              </TableCell>
                            ))}
                          </TableRow>
                        )
                      })}
                </TableBody>
              </table>
              {rows.data && total === 0 && (
                <EmptyState
                  icon={<Search />}
                  title="No rows match"
                  action={
                    <Button size="sm" variant="outline" onClick={clear}>
                      Clear filters
                    </Button>
                  }
                >
                  Nothing in this split matches the search and filters.
                </EmptyState>
              )}
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t px-3 py-2.5 text-[13px]">
            <span className="num text-muted-foreground" aria-live="polite">
              {rows.data
                ? total === 0
                  ? "0 rows"
                  : `Rows ${(page * PAGE + 1).toLocaleString("en-US")}–${Math.min(total, (page + 1) * PAGE).toLocaleString("en-US")} of ${total.toLocaleString("en-US")}${narrowed ? " matching" : ""}`
                : "Loading rows…"}
            </span>
            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="sm"
                disabled={page === 0}
                onClick={() => setPage(page - 1)}
              >
                <ChevronLeft /> Previous
              </Button>
              <span className="num px-1 text-muted-foreground">
                {page + 1} / {pages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= pages - 1}
                onClick={() => setPage(page + 1)}
              >
                Next <ChevronRight />
              </Button>
            </div>
          </div>
        </div>
        {inspected && <Inspector info={info} row={inspected} close={() => setInspected(null)} />}
      </div>
    </section>
  )
}

function Card({ info, open }: { info: DatasetInfo; open: (kind: Kind, id: string) => void }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="panel divide-y">
        <div className="grid gap-6 p-5 md:grid-cols-3 md:p-6">
          {info.card.map((section) => (
            <section key={section.title} className="space-y-2">
              <h3 className="text-[15px]">{section.title}</h3>
              <p className="text-[13px] leading-relaxed text-ink-2">{section.body}</p>
            </section>
          ))}
        </div>
        <section className="space-y-3 p-5 md:p-6">
          <h3 className="text-[15px]">Schema</h3>
          <Table className="text-[13px]">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Column</TableHead>
                <TableHead>Type</TableHead>
                <TableHead className="hidden sm:table-cell">Meaning</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {info.columns.map((column) => (
                <TableRow key={column.name}>
                  <TableCell className="label-mono text-xs font-medium">{column.name}</TableCell>
                  <TableCell className="text-muted-foreground">{column.storage}</TableCell>
                  <TableCell className="hidden text-ink-2 sm:table-cell">
                    {column.description}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </section>
      </div>
      <div className="panel divide-y">
        <section className="p-5">
          <h3 className="mb-1 text-[15px]">About</h3>
          <dl className="divide-y">
            <Fact label="Rows">
              {info.splits.reduce((n, s) => n + s.rows, 0).toLocaleString("en-US")}
            </Fact>
            <Fact label="Columns">{info.columns.length}</Fact>
            <Fact label="Size">{formatBytes(info.bytes)}</Fact>
            <Fact label="Format">{info.format}</Fact>
            <Fact label="Owner">{info.owner}</Fact>
            <Fact label="Updated">{info.updated}</Fact>
          </dl>
        </section>
        <section className="space-y-2 p-5">
          <h3 className="text-[15px]">Models trained on it</h3>
          {info.usedBy.length === 0 ? (
            <p className="text-[13px] text-muted-foreground">
              None. This set is kept for evaluation.
            </p>
          ) : (
            <ul className="space-y-1">
              {info.usedBy.map((model) => (
                <li key={model}>
                  <button
                    type="button"
                    onClick={() => open("model", model)}
                    className="-mx-2 flex w-[calc(100%+1rem)] items-center gap-2.5 rounded-md px-2 py-2 text-left text-[13px] font-medium outline-none hover:bg-hover focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Box className="size-4 text-muted-foreground" />
                    <span className="label-mono min-w-0 flex-1 truncate text-xs">{model}</span>
                    <ChevronRight className="size-4 text-muted-foreground" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="space-y-2 p-5">
          <h3 className="text-[15px]">Versions</h3>
          <ol className="space-y-3">
            {info.versions.map((version) => (
              <li key={version.name} className="text-[13px]">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="font-medium">{version.name}</span>
                  <span className="num text-xs text-muted-foreground">{version.date}</span>
                </div>
                <p className="text-ink-2">{version.note}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  )
}

const TABS = [
  { value: "viewer", label: "Viewer" },
  { value: "card", label: "Card" },
  { value: "files", label: "Files" },
] as const

export function DatasetView({
  id,
  open,
}: {
  id: string
  open: (kind: Kind | "browse", id?: string) => void
}) {
  const [tab, setTab] = useState<(typeof TABS)[number]["value"]>("viewer")
  const { data: info, error, retry } = useLoad(() => hub.dataset(id), [id])
  return (
    <main className="mx-auto flex max-w-[1360px] flex-col gap-5 p-4 md:p-6">
      <header className="space-y-4">
        <Button variant="ghost" size="sm" className="-ml-2.5" onClick={() => open("browse")}>
          <ChevronLeft /> All datasets and models
        </Button>
        {error ? (
          <div className="panel p-5">
            <LoadError what="this dataset" message={error} retry={retry} />
          </div>
        ) : !info ? (
          <div className="space-y-3">
            <Skeleton className="h-9 w-72" />
            <Skeleton className="h-4 w-full max-w-xl" />
            <Skeleton className="h-6 w-80" />
          </div>
        ) : (
          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
            <div className="min-w-0 space-y-2.5">
              <div className="text-xs text-muted-foreground">
                Dataset · {info.version} · updated {info.updated}
              </div>
              <h1 className="text-[28px] leading-tight md:text-[32px]">{info.name}</h1>
              <p className="max-w-[68ch] text-sm leading-relaxed text-ink-2">{info.summary}</p>
              <div className="flex flex-wrap items-center gap-1.5">
                {info.figures.map((figure) => (
                  <Tag key={figure.label} tone="accent">
                    {figure.value} {figure.label.toLowerCase()}
                  </Tag>
                ))}
                {info.tags.map((tag) => (
                  <Tag key={tag}>{tag}</Tag>
                ))}
              </div>
              <Uri value={info.uri} className="max-w-full" />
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
      {info && (
        <>
          <Segments
            label="Dataset sections"
            value={tab}
            onChange={setTab}
            options={TABS}
            className="self-start"
          />
          {tab === "viewer" ? (
            <Viewer key={info.id} info={info} />
          ) : tab === "card" ? (
            <Card info={info} open={open} />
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
