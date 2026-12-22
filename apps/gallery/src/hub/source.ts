// What the hub asks of a backend. Everything here is an illustrative mock:
// rows are generated from a seed and served a page at a time with a short
// delay, the way an S3-backed service would answer. Replace `hub` with real
// calls and the screens need no change.

export type Kind = "dataset" | "model"

export type Entry = {
  kind: Kind
  id: string
  name: string
  summary: string
  /** Where it lives. */
  uri: string
  owner: string
  updated: string
  tags: string[]
  /** Two or three headline figures for a card. */
  figures: { label: string; value: string }[]
}

export type ColumnType =
  | "string"
  | "text"
  | "image"
  | "class"
  | "float"
  | "int"
  | "bool"
  | "list"
  | "timestamp"
  | "vector"

export type Column = {
  name: string
  type: ColumnType
  /** The storage type as the file declares it, such as `float32` or `list<string>`. */
  storage: string
  description: string
}

export type Cell = string | number | boolean | null | string[] | number[]
export type Row = Record<string, Cell>

export type ColumnStats =
  | {
      kind: "histogram"
      of: string
      bins: { from: number; to: number; count: number }[]
      nulls: number
    }
  | { kind: "classes"; classes: { value: string; count: number }[]; nulls: number }
  | { kind: "none"; note: string; nulls: number }

/** Keep rows whose column is one of these values, or falls in this range. */
export type Filter = { values: string[] } | { from: number; to: number }

export type RowQuery = {
  split: string
  offset: number
  limit: number
  sort?: { column: string; descending: boolean }
  search?: string
  filters?: Record<string, Filter>
}

export type S3Object = { key: string; size: number; modified: string }

export type DatasetInfo = Entry & {
  kind: "dataset"
  version: string
  versions: { name: string; date: string; note: string }[]
  splits: { name: string; rows: number }[]
  columns: Column[]
  bytes: number
  format: string
  files: S3Object[]
  /** Models trained on this dataset. */
  usedBy: string[]
  card: { title: string; body: string }[]
}

export type EvalRow = { label: boolean; score: number; language: string; size: string }

export type ModelVersion = {
  name: string
  date: string
  stage: "Production" | "Candidate" | "Archived"
  note: string
  /** Held-out predictions for this version. */
  evaluation: EvalRow[]
  latencyMs: number
}

export type ModelInfo = Entry & {
  kind: "model"
  task: string
  framework: string
  parameters: string
  bytes: number
  /** The dataset it was trained on. */
  trainedOn: string
  threshold: number
  versions: ModelVersion[]
  files: S3Object[]
  hyperparameters: Record<string, string>
  card: { title: string; body: string }[]
  usage: string
}

// ---------------------------------------------------------------- generation

function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const hash = (text: string) =>
  [...text].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7)
const gauss = (r: () => number) =>
  Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(2 * Math.PI * r())
const pick = <T>(r: () => number, items: readonly T[]) => items[Math.floor(r() * items.length)]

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
const LANGUAGES = ["en", "en", "en", "es", "es", "pt", "de", "fr", "ja"] as const
const TRAVEL_TOPICS = [
  "itineraries",
  "rail",
  "islands",
  "hiking",
  "city breaks",
  "budget",
  "road trips",
]
const OTHER_TOPICS = ["cooking", "gear reviews", "gaming", "music", "finance", "fitness", "crafts"]
const TRAVEL_LINES = [
  "Three days by train, ferry and rental car, with every cost listed.",
  "Border crossings, visas and the routes that actually work.",
  "A full itinerary with times, fees and where we slept.",
]
const OTHER_LINES = [
  "Weeknight recipes with substitutions for what you have.",
  "Hands-on reviews of the tools we use every day.",
  "Long sessions, commentary and the occasional guest.",
]

function makeRows(seed: string, count: number): Row[] {
  const r = rng(hash(seed))
  const start = Date.UTC(2023, 0, 1)
  return Array.from({ length: count }, (_, i) => {
    const travel = r() < 0.38
    const logit = (travel ? 1.5 : -1.4) + gauss(r) * 1.25
    const score = 1 / (1 + Math.exp(-logit))
    const name = `${pick(r, FIRST)} ${pick(r, SECOND)}`
    const topics = Array.from(
      new Set(
        Array.from({ length: 1 + Math.floor(r() * 3) }, () =>
          pick(r, travel ? TRAVEL_TOPICS : OTHER_TOPICS)
        )
      )
    )
    const extra = Math.floor(r() * 5)
    return {
      channel_id: `UC${hash(`${seed}/${i}`).toString(36).padStart(7, "0")}${hash(`${i}:${seed}`).toString(36).slice(-4).padStart(4, "0")}`,
      thumbnail: `${seed}-${i}`,
      title: name,
      description: `${pick(r, travel ? TRAVEL_LINES : OTHER_LINES)}${" New uploads most weeks.".repeat(extra)}`,
      label: travel ? "Travel" : "Not travel",
      probe_score: Math.round(score * 10000) / 10000,
      subscribers: Math.round(10 ** (3 + r() * 3.4)),
      language: pick(r, LANGUAGES),
      topics,
      published: new Date(start + r() * 1000 * 86400 * 1400).toISOString().slice(0, 10),
      embedding: Array.from({ length: 12 }, () => Math.round(gauss(r) * 1000) / 1000),
      // Not every row has been through review.
      reviewed: r() < 0.24 ? null : r() < 0.7,
    } satisfies Row
  })
}

const COLUMNS: Column[] = [
  {
    name: "channel_id",
    type: "string",
    storage: "string",
    description: "YouTube channel identifier.",
  },
  {
    name: "thumbnail",
    type: "image",
    storage: "image",
    description: "Most recent upload's thumbnail.",
  },
  { name: "title", type: "string", storage: "string", description: "Channel title." },
  {
    name: "description",
    type: "text",
    storage: "string",
    description: "Channel description, untruncated.",
  },
  { name: "label", type: "class", storage: "class label", description: "Reviewed label." },
  {
    name: "probe_score",
    type: "float",
    storage: "float32",
    description: "Linear probe's probability of Travel.",
  },
  {
    name: "subscribers",
    type: "int",
    storage: "int64",
    description: "Subscriber count at collection.",
  },
  { name: "language", type: "class", storage: "string", description: "Detected primary language." },
  {
    name: "topics",
    type: "list",
    storage: "list<string>",
    description: "Topics assigned by annotators.",
  },
  {
    name: "published",
    type: "timestamp",
    storage: "date32",
    description: "Date the channel was created.",
  },
  {
    name: "embedding",
    type: "vector",
    storage: "fixed_list<float32>[384]",
    description: "Text embedding; the first 12 of 384 values are shown.",
  },
  {
    name: "reviewed",
    type: "bool",
    storage: "bool",
    description: "Whether a reviewer confirmed the label; empty if not yet reviewed.",
  },
]

const BUCKET = "s3://ds-lab"
const DATASETS: {
  id: string
  name: string
  summary: string
  rows: number
  updated: string
  tags: string[]
  usedBy: string[]
}[] = [
  {
    id: "travel-channels",
    name: "Travel channels",
    summary: "Channels labelled for travel content, with probe scores, topics and text embeddings.",
    rows: 2400,
    updated: "2026-11-28",
    tags: ["classification", "text", "image", "parquet"],
    usedBy: ["travel-probe", "travel-two-stage"],
  },
  {
    id: "thumbnail-audit",
    name: "Thumbnail audit sample",
    summary:
      "A stratified sample of thumbnails drawn for the weekly audit of the travel classifier.",
    rows: 960,
    updated: "2026-12-02",
    tags: ["audit", "image", "parquet"],
    usedBy: ["thumbnail-encoder"],
  },
  {
    id: "holdout-2026q4",
    name: "Holdout, 2026 Q4",
    summary: "The frozen evaluation set for this quarter's releases. Never used for training.",
    rows: 1200,
    updated: "2026-10-01",
    tags: ["evaluation", "frozen", "parquet"],
    usedBy: [],
  },
]

const SPLITS = [
  ["train", 0.8],
  ["validation", 0.1],
  ["test", 0.1],
] as const

const MODELS: {
  id: string
  name: string
  summary: string
  updated: string
  tags: string[]
  trainedOn: string
  quality: number
  task: string
  framework: string
  parameters: string
  bytes: number
}[] = [
  {
    id: "travel-probe",
    name: "Travel probe",
    summary:
      "A linear probe on text embeddings that scores how likely a channel is travel content.",
    updated: "2026-11-30",
    tags: ["classification", "linear", "production"],
    trainedOn: "travel-channels",
    quality: 1.5,
    task: "Binary classification",
    framework: "scikit-learn 1.7",
    parameters: "385",
    bytes: 18_400,
  },
  {
    id: "travel-two-stage",
    name: "Travel two-stage ranker",
    summary:
      "A cheap SQL prefilter followed by a gradient-boosted reranker over text and thumbnail features.",
    updated: "2026-12-03",
    tags: ["ranking", "gbdt", "candidate"],
    trainedOn: "travel-channels",
    quality: 1.9,
    task: "Binary classification",
    framework: "LightGBM 4.6",
    parameters: "1.2M",
    bytes: 6_420_000,
  },
  {
    id: "thumbnail-encoder",
    name: "Thumbnail classifier",
    summary:
      "An image classifier fine-tuned on audited thumbnails; its score feeds the two-stage ranker.",
    updated: "2026-11-12",
    tags: ["classification", "vision", "production"],
    trainedOn: "thumbnail-audit",
    quality: 1.2,
    task: "Binary classification",
    framework: "PyTorch 2.9",
    parameters: "86M",
    bytes: 344_000_000,
  },
]

function makeEvaluation(seed: string, quality: number): EvalRow[] {
  const r = rng(hash(seed))
  return Array.from({ length: 1200 }, () => {
    const label = r() < 0.38
    const language = pick(r, LANGUAGES)
    const size = pick(r, ["Under 10K", "10K to 100K", "Over 100K"] as const)
    // Smaller and non-English channels are harder, as they are in practice.
    const handicap = (language === "en" ? 0 : 0.35) + (size === "Under 10K" ? 0.3 : 0)
    const logit = (label ? 1 : -1) * (quality - handicap) + gauss(r) * 1.15
    return { label, score: 1 / (1 + Math.exp(-logit)), language, size }
  })
}

const compact = (n: number) =>
  n >= 1e6
    ? `${(n / 1e6).toFixed(1)}M`
    : n >= 1e3
      ? `${(n / 1e3).toFixed(n >= 1e4 ? 0 : 1)}K`
      : String(n)

function datasetInfo(id: string): DatasetInfo {
  const d = DATASETS.find((item) => item.id === id)
  if (!d) throw new Error(`No dataset named "${id}" under ${BUCKET}/datasets.`)
  const splits = SPLITS.map(([name, share]) => ({ name, rows: Math.round(d.rows * share) }))
  const bytes = d.rows * 4_150
  const prefix = `datasets/${d.id}/v4`
  return {
    kind: "dataset",
    id: d.id,
    name: d.name,
    summary: d.summary,
    uri: `${BUCKET}/${prefix}`,
    owner: "Data science",
    updated: d.updated,
    tags: d.tags,
    figures: [
      { label: "Rows", value: compact(d.rows) },
      { label: "Columns", value: String(COLUMNS.length) },
      { label: "Size", value: `${(bytes / 1e6).toFixed(1)} MB` },
    ],
    version: "v4",
    versions: [
      { name: "v4", date: d.updated, note: "Added topics and re-embedded descriptions." },
      { name: "v3", date: "2026-09-14", note: "Removed 212 duplicate channels." },
      { name: "v2", date: "2026-06-30", note: "Second annotation pass." },
      { name: "v1", date: "2026-03-02", note: "First labelled release." },
    ],
    splits,
    columns: COLUMNS,
    bytes,
    format: "Parquet, zstd",
    files: [
      ...splits.map((split, i) => ({
        key: `${prefix}/${split.name}-00000-of-00001.parquet`,
        size: split.rows * 4_150,
        modified: d.updated,
        order: i,
      })),
      { key: `${prefix}/dataset_card.md`, size: 3_420, modified: d.updated },
      { key: `${prefix}/schema.json`, size: 1_180, modified: d.updated },
      { key: `${prefix}/stats.json`, size: 9_640, modified: d.updated },
    ].map(({ key, size, modified }) => ({ key, size, modified })),
    usedBy: d.usedBy,
    card: [
      {
        title: "What it is",
        body: `${d.summary} Each row is one channel at the time of collection. The values are illustrative.`,
      },
      {
        title: "How it was built",
        body: "Channels were sampled uniformly above a subscriber floor, labelled by two annotators, and adjudicated by a lead where they disagreed. Scores come from the production probe at the time of export.",
      },
      {
        title: "Known issues",
        body: "About a quarter of rows have not been through review, so `reviewed` is empty there. Non-English channels are under-represented relative to the catalogue.",
      },
    ],
  }
}

function modelInfo(id: string): ModelInfo {
  const m = MODELS.find((item) => item.id === id)
  if (!m) throw new Error(`No model named "${id}" under ${BUCKET}/models.`)
  const prefix = `models/${m.id}`
  const versions: ModelVersion[] = [
    {
      name: "v3",
      date: m.updated,
      stage: m.tags.includes("production") ? "Production" : "Candidate",
      note: "Retrained on v4 of the training data.",
      q: m.quality,
      ms: 4.2,
    },
    {
      name: "v2",
      date: "2026-09-20",
      stage: "Archived" as const,
      note: "Added calibration.",
      q: m.quality - 0.25,
      ms: 4.6,
    },
    {
      name: "v1",
      date: "2026-06-11",
      stage: "Archived" as const,
      note: "First release.",
      q: m.quality - 0.55,
      ms: 5.9,
    },
  ].map(({ q, ms, ...version }) => ({
    ...version,
    stage: version.stage as ModelVersion["stage"],
    evaluation: makeEvaluation(`${m.id}-${version.name}`, q),
    latencyMs: ms,
  }))
  return {
    kind: "model",
    id: m.id,
    name: m.name,
    summary: m.summary,
    uri: `${BUCKET}/${prefix}/v3`,
    owner: "Data science",
    updated: m.updated,
    tags: m.tags,
    figures: [
      { label: "Parameters", value: m.parameters },
      {
        label: "Size",
        value:
          m.bytes > 1e6 ? `${(m.bytes / 1e6).toFixed(0)} MB` : `${(m.bytes / 1e3).toFixed(1)} KB`,
      },
      { label: "Versions", value: "3" },
    ],
    task: m.task,
    framework: m.framework,
    parameters: m.parameters,
    bytes: m.bytes,
    trainedOn: m.trainedOn,
    threshold: 0.5,
    versions,
    files: [
      { key: `${prefix}/v3/model.safetensors`, size: m.bytes, modified: m.updated },
      { key: `${prefix}/v3/config.json`, size: 1_240, modified: m.updated },
      { key: `${prefix}/v3/metrics.json`, size: 2_860, modified: m.updated },
      { key: `${prefix}/v3/predictions-holdout.parquet`, size: 96_400, modified: m.updated },
      { key: `${prefix}/v3/model_card.md`, size: 4_100, modified: m.updated },
    ],
    hyperparameters: {
      "Regularisation (C)": "0.8",
      "Class weight": "balanced",
      Temperature: "0.70",
      "Feature dimension": "384",
      "Random seed": "42",
    },
    card: [
      {
        title: "Intended use",
        body: "Ranking channels for review and reporting the share of travel content in a slice. It is not meant to label a single channel without a person checking the evidence.",
      },
      {
        title: "Limitations",
        body: "Recall is lower for non-English channels and for channels under 10K subscribers. Scores drift when the embedding model changes; recalibrate after any re-embedding.",
      },
      {
        title: "Evaluation data",
        body: "Scored on the frozen quarterly holdout, 1,200 channels that were never used for training. The figures on this page are illustrative.",
      },
    ],
    usage: `from lab import hub\n\nmodel = hub.load("${BUCKET}/${prefix}/v3")\nscores = model.predict_proba(channels)[:, 1]\nflagged = scores >= 0.50`,
  }
}

// ------------------------------------------------------------------- service

const rowCache = new Map<string, Row[]>()
function splitRows(id: string, split: string): Row[] {
  const key = `${id}/${split}`
  let rows = rowCache.get(key)
  if (!rows) {
    const info = datasetInfo(id)
    rows = makeRows(key, info.splits.find((s) => s.name === split)?.rows ?? 0)
    rowCache.set(key, rows)
  }
  return rows
}

/** The number a column sorts and bins by: its value, its length, or its day. */
export function measure(column: Column, value: Cell): number | null {
  if (value === null) return null
  if (column.type === "float" || column.type === "int") return value as number
  if (column.type === "text" || column.type === "string") return (value as string).length
  if (column.type === "timestamp") return Date.parse(value as string) / 86_400_000
  if (column.type === "list") return (value as string[]).length
  return null
}

function matches(row: Row, columns: Column[], query: Pick<RowQuery, "search" | "filters">) {
  const needle = query.search?.trim().toLowerCase()
  if (needle) {
    const hit = columns.some(
      (c) =>
        (c.type === "string" || c.type === "text") &&
        String(row[c.name]).toLowerCase().includes(needle)
    )
    if (!hit) return false
  }
  for (const [name, filter] of Object.entries(query.filters ?? {})) {
    const column = columns.find((c) => c.name === name)
    if (!column) continue
    const value = row[name]
    if ("values" in filter) {
      const items = Array.isArray(value)
        ? (value as string[])
        : [value === null ? "empty" : String(value)]
      if (!items.some((item) => filter.values.includes(item))) return false
    } else {
      const n = measure(column, value)
      if (n === null || n < filter.from || n > filter.to) return false
    }
  }
  return true
}

function stats(column: Column, rows: Row[]): ColumnStats {
  const values = rows.map((row) => row[column.name])
  const nulls = values.filter((v) => v === null).length
  if (column.type === "image") return { kind: "none", note: "images", nulls }
  if (column.type === "vector") return { kind: "none", note: "384 dimensions", nulls }
  if (column.type === "class" || column.type === "bool" || column.type === "list") {
    const counts = new Map<string, number>()
    for (const value of values) {
      const items = Array.isArray(value)
        ? (value as string[])
        : value === null
          ? []
          : [String(value)]
      for (const item of items) counts.set(item, (counts.get(item) ?? 0) + 1)
    }
    return {
      kind: "classes",
      classes: [...counts]
        .map(([value, count]) => ({ value, count }))
        .sort((a, b) => b.count - a.count),
      nulls,
    }
  }
  const numbers = values.map((v) => measure(column, v)).filter((n): n is number => n !== null)
  // Identifiers are all one length; saying how many there are is more use.
  if (column.type === "string" && new Set(numbers).size === 1)
    return { kind: "none", note: `${new Set(values).size.toLocaleString("en-US")} unique`, nulls }
  const log = column.name === "subscribers"
  const scale = (n: number) => (log ? Math.log10(n) : n)
  const low = Math.min(...numbers.map(scale))
  const high = Math.max(...numbers.map(scale))
  const count = 12
  const width = (high - low) / count || 1
  const bins = Array.from({ length: count }, (_, i) => {
    const from = low + i * width
    const to = i === count - 1 ? high : from + width
    return { from: log ? 10 ** from : from, to: log ? 10 ** to : to, count: 0 }
  })
  for (const n of numbers) bins[Math.min(count - 1, Math.floor((scale(n) - low) / width))].count++
  return {
    kind: "histogram",
    of:
      column.type === "string" || column.type === "text"
        ? "length"
        : column.type === "timestamp"
          ? "date"
          : "value",
    bins,
    nulls,
  }
}

/** A service answers after a moment; the screens show that moment honestly. */
const later = <T>(value: () => T, ms = 320): Promise<T> =>
  new Promise((resolve, reject) =>
    setTimeout(() => {
      // `?fail=1` makes every request fail, to exercise the error states.
      if (new URLSearchParams(location.search).get("fail") === "1")
        reject(new Error("The bucket did not answer (simulated)."))
      else
        try {
          resolve(value())
        } catch (cause) {
          reject(cause)
        }
    }, ms)
  )

export const hub = {
  list: (): Promise<Entry[]> =>
    later(
      () => [...DATASETS.map((d) => datasetInfo(d.id)), ...MODELS.map((m) => modelInfo(m.id))],
      260
    ),
  dataset: (id: string): Promise<DatasetInfo> => later(() => datasetInfo(id), 240),
  model: (id: string): Promise<ModelInfo> => later(() => modelInfo(id), 300),
  rows: (id: string, query: RowQuery): Promise<{ rows: Row[]; total: number }> =>
    later(() => {
      const { columns } = datasetInfo(id)
      const kept = splitRows(id, query.split).filter((row) => matches(row, columns, query))
      const { sort } = query
      if (sort) {
        const column = columns.find((c) => c.name === sort.column)
        const key = (row: Row) => {
          const value = row[sort.column]
          if (!column || value === null) return null
          return column.type === "float" || column.type === "int"
            ? (value as number)
            : String(value)
        }
        kept.sort((a, b) => {
          const [x, y] = [key(a), key(b)]
          // Empty values sort last in either direction.
          if (x === null || y === null) return x === y ? 0 : x === null ? 1 : -1
          return (x < y ? -1 : x > y ? 1 : 0) * (sort.descending ? -1 : 1)
        })
      }
      return { rows: kept.slice(query.offset, query.offset + query.limit), total: kept.length }
    }),
  stats: (id: string, split: string): Promise<Record<string, ColumnStats>> =>
    later(() => {
      const { columns } = datasetInfo(id)
      const rows = splitRows(id, split)
      return Object.fromEntries(columns.map((column) => [column.name, stats(column, rows)]))
    }, 420),
}

export const formatBytes = (bytes: number) =>
  bytes >= 1e9
    ? `${(bytes / 1e9).toFixed(2)} GB`
    : bytes >= 1e6
      ? `${(bytes / 1e6).toFixed(1)} MB`
      : bytes >= 1e3
        ? `${(bytes / 1e3).toFixed(1)} KB`
        : `${bytes} B`
