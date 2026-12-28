// Places for the example records, drawn in layers that darken toward the reader.
// check-colours: off. The pictures keep their own light in every theme.
function place(kind, [sky, horizon, ink, sun]) {
  const edge = {
    field: (x, i) => 176 + i * 45 + Math.sin(x / 92 + i * 1.7) * 36 + Math.cos(x / 37 - i) * 7,
    city: (x, i) =>
      128 + i * 50 + Math.abs(Math.sin(Math.floor(x / (30 + i * 9)) * 7.3 + i * 2)) * 128,
    water: (x, i) => 246 + i * 34 + Math.sin(x / (17 + i * 8) + i * 2) * (1.5 + i * 1.7),
  }[kind]
  const layers = Array.from({ length: 6 }, (_, i) => {
    const points = Array.from({ length: 401 }, (_, j) => `${j * 2},${edge(j * 2, i).toFixed(1)}`)
    return `<polygon points="0,450 ${points.join(" ")} 800,450" opacity="${0.24 + i * 0.13}"/>`
  })
  const glints = [0, 1, 2, 3, 4].map(
    (i) => `<rect x="${488 + i * 7}" y="${262 + i * 22}" width="${84 - i * 14}" height="4" rx="2"/>`
  )
  return (
    "data:image/svg+xml," +
    encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450" width="800" height="450">
      <defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset=".6" stop-color="${horizon}"/></linearGradient>
      <linearGradient id="ink" x2="0" y2="1"><stop stop-color="${ink}"/><stop offset="1" stop-color="${ink}" stop-opacity=".5"/></linearGradient></defs>
      <rect width="800" height="450" fill="url(#sky)"/><circle cx="530" cy="138" r="50" fill="${sun}"/>
      <g fill="url(#ink)">${layers.join("")}</g>
      <g fill="${sun}" opacity=".7">${kind === "water" ? glints.join("") : ""}</g></svg>`)
  )
}
const images = [
  place("field", ["#f3b892", "#fff0dd", "#7c3f3d", "#fffaf0"]),
  place("city", ["#8fa8dc", "#fbd9c6", "#2c3863", "#fff4da"]),
  place("water", ["#7fa9e6", "#fdeedd", "#28498c", "#fff8e8"]),
]
const evenings = [
  place("field", ["#3b2a4a", "#e58a68", "#2c1828", "#ffd9a8"]),
  place("city", ["#1b2140", "#d9806a", "#0e1330", "#ffe2b8"]),
  place("water", ["#1a2750", "#e79a80", "#101c42", "#ffe6c2"]),
]
// check-colours: on
const records = [
  {
    id: "r01",
    title: "Mountain field survey — sample 1",
    group: "North",
    status: "Ready",
    decision: "Pending",
    score: 0.21,
    volume: 24,
    summary:
      "Illustrative evidence record with a deliberately longer title and local review metadata.",
    imageIndex: 0,
    metadata: { origin: "supplied fixture", revision: 1, tags: ["illustrative", "field"] },
  },
  {
    id: "r02",
    title: "Urban transit observation — sample 2",
    group: "South",
    status: "Pending",
    decision: "Pending",
    score: 0.3,
    volume: 31,
    summary:
      "Illustrative evidence record with a deliberately longer title and local review metadata.",
    imageIndex: 1,
    metadata: { origin: "supplied fixture", revision: 2, tags: ["illustrative", "city"] },
  },
  {
    id: "r03",
    title: "Wetland restoration study — sample 3",
    group: "West",
    status: "Flagged",
    decision: "Pending",
    score: 0.39,
    volume: 38,
    summary:
      "Illustrative evidence record with a deliberately longer title and local review metadata.",
    imageIndex: 2,
    metadata: { origin: "supplied fixture", revision: 3, tags: ["illustrative", "water"] },
  },
  {
    id: "r04",
    title: "Mountain field survey — sample 4",
    group: "North",
    status: "Ready",
    decision: "Pending",
    score: 0.48,
    volume: 45,
    summary:
      "Illustrative evidence record with a deliberately longer title and local review metadata.",
    imageIndex: 0,
    metadata: { origin: "supplied fixture", revision: 4, tags: ["illustrative", "field"] },
  },
  {
    id: "r05",
    title: "Urban transit observation — sample 5",
    group: "South",
    status: "Pending",
    decision: "Pending",
    score: 0.57,
    volume: 52,
    summary:
      "Illustrative evidence record with a deliberately longer title and local review metadata.",
    imageIndex: 1,
    metadata: { origin: "supplied fixture", revision: 1, tags: ["illustrative", "city"] },
  },
  {
    id: "r06",
    title: "Wetland restoration study — sample 6",
    group: "West",
    status: "Flagged",
    decision: "Pending",
    score: 0.66,
    volume: 59,
    summary:
      "Illustrative evidence record with a deliberately longer title and local review metadata.",
    imageIndex: 2,
    metadata: { origin: "supplied fixture", revision: 2, tags: ["illustrative", "water"] },
  },
  {
    id: "r07",
    title: "Mountain field survey — sample 7",
    group: "North",
    status: "Ready",
    decision: "Pending",
    score: 0.75,
    volume: 66,
    summary:
      "Illustrative evidence record with a deliberately longer title and local review metadata.",
    imageIndex: 0,
    metadata: { origin: "supplied fixture", revision: 3, tags: ["illustrative", "field"] },
  },
  {
    id: "r08",
    title: "Urban transit observation — sample 8",
    group: "South",
    status: "Pending",
    decision: "Pending",
    score: 0.84,
    volume: 73,
    summary:
      "Illustrative evidence record with a deliberately longer title and local review metadata.",
    imageIndex: 1,
    metadata: { origin: "supplied fixture", revision: 4, tags: ["illustrative", "city"] },
  },
  {
    id: "r09",
    title: "Wetland restoration study — sample 9",
    group: "West",
    status: "Flagged",
    decision: "Pending",
    score: 0.21,
    volume: 80,
    summary:
      "Illustrative evidence record with a deliberately longer title and local review metadata.",
    imageIndex: 2,
    metadata: { origin: "supplied fixture", revision: 1, tags: ["illustrative", "water"] },
  },
  {
    id: "r10",
    title: "Mountain field survey — sample 10",
    group: "North",
    status: "Ready",
    decision: "Pending",
    score: 0.3,
    volume: 87,
    summary:
      "Illustrative evidence record with a deliberately longer title and local review metadata.",
    imageIndex: 0,
    metadata: { origin: "supplied fixture", revision: 2, tags: ["illustrative", "field"] },
  },
  {
    id: "r11",
    title: "Urban transit observation — sample 11",
    group: "South",
    status: "Pending",
    decision: "Pending",
    score: 0.39,
    volume: 94,
    summary:
      "Illustrative evidence record with a deliberately longer title and local review metadata.",
    imageIndex: 1,
    metadata: { origin: "supplied fixture", revision: 3, tags: ["illustrative", "city"] },
  },
  {
    id: "r12",
    title: "Wetland restoration study — sample 12",
    group: "West",
    status: "Flagged",
    decision: "Pending",
    score: 0.48,
    volume: 101,
    summary:
      "Illustrative evidence record with a deliberately longer title and local review metadata.",
    imageIndex: 2,
    metadata: { origin: "supplied fixture", revision: 4, tags: ["illustrative", "water"] },
  },
  {
    id: "r13",
    title: "Mountain field survey — sample 13",
    group: "North",
    status: "Ready",
    decision: "Pending",
    score: 0.57,
    volume: 108,
    summary:
      "Illustrative evidence record with a deliberately longer title and local review metadata.",
    imageIndex: 0,
    metadata: { origin: "supplied fixture", revision: 1, tags: ["illustrative", "field"] },
  },
  {
    id: "r14",
    title: "Urban transit observation — sample 14",
    group: "South",
    status: "Pending",
    decision: "Pending",
    score: 0.66,
    volume: 115,
    summary:
      "Illustrative evidence record with a deliberately longer title and local review metadata.",
    imageIndex: 1,
    metadata: { origin: "supplied fixture", revision: 2, tags: ["illustrative", "city"] },
  },
  {
    id: "r15",
    title: "Wetland restoration study — sample 15",
    group: "West",
    status: "Flagged",
    decision: "Pending",
    score: 0.75,
    volume: 122,
    summary:
      "Illustrative evidence record with a deliberately longer title and local review metadata.",
    imageIndex: 2,
    metadata: { origin: "supplied fixture", revision: 3, tags: ["illustrative", "water"] },
  },
  {
    id: "r16",
    title: "Mountain field survey — sample 16",
    group: "North",
    status: "Ready",
    decision: "Pending",
    score: 0.84,
    volume: 129,
    summary:
      "Illustrative evidence record with a deliberately longer title and local review metadata.",
    imageIndex: 0,
    metadata: { origin: "supplied fixture", revision: 4, tags: ["illustrative", "field"] },
  },
  {
    id: "r17",
    title: "Urban transit observation — sample 17",
    group: "South",
    status: "Pending",
    decision: "Pending",
    score: 0.21,
    volume: 136,
    summary:
      "Illustrative evidence record with a deliberately longer title and local review metadata.",
    imageIndex: 1,
    metadata: { origin: "supplied fixture", revision: 1, tags: ["illustrative", "city"] },
  },
  {
    id: "r18",
    title: "Wetland restoration study — sample 18",
    group: "West",
    status: "Flagged",
    decision: "Pending",
    score: 0.3,
    volume: 143,
    summary:
      "Illustrative evidence record with a deliberately longer title and local review metadata.",
    imageIndex: 2,
    metadata: { origin: "supplied fixture", revision: 2, tags: ["illustrative", "water"] },
  },
].map((row) => ({
  ...row,
  image: images[row.imageIndex],
}))
const book = Atelier.notebook({
  title: "Evidence review workspace",
  description: "A local notebook for reviewing illustrative evidence records.",
  ornament: "lens",
})
const overviewCell = book.cell({ id: "overview", title: "Review overview" })
const overview = Atelier.stack(overviewCell.view)
Atelier.notice(overview, {
  title: "Illustrative data",
  text: "Illustrative fixture supplied for UI evaluation; no production evidence.",
  tone: "info",
})
const metrics = Atelier.metrics(overview, [
  { label: "Records", value: records.length, note: "Supplied fixture" },
  { label: "Groups", value: 3, note: "North · South · West" },
  { label: "Decisions made", value: 0, note: "Local to this notebook" },
])
const review = book.cell({ id: "review", title: "Filter and review", controls: true })
const reviewViews = Atelier.workspace(review, {
  main: "Evidence chart",
  side: "Selected record",
  bottom: "Review queue",
})
let group = "All",
  query = "",
  selectedId = records[0].id,
  table,
  chart
let summaryView,
  jsonView,
  comparisonView,
  draftNote = "",
  comparisonPosition = 50
const columns = [
  { key: "image", title: "Preview", type: "image", altKey: "title" },
  { key: "title", title: "Record title" },
  {
    key: "status",
    title: "Status",
    type: "badge",
    tone: (v) => (v === "Ready" ? "success" : v === "Flagged" ? "warning" : "info"),
  },
  { key: "score", title: "Score" },
  { key: "decision", title: "Decision", type: "select", options: ["Pending", "Accept", "Reject"] },
  {
    key: "inspect",
    title: "Inspect",
    type: "button",
    action: async (row) => {
      if (selectedId !== row.id) comparisonPosition = 50
      selectedId = row.id
      await refreshDetails()
      await detailTabs.select("summary")
      reviewViews.focus("side")
    },
  },
]
const filtered = () =>
  records.filter(
    (r) =>
      (group === "All" || r.group === group) && r.title.toLowerCase().includes(query.toLowerCase())
  )
const selected = () => records.find((r) => r.id === selectedId) || records[0]
const chartOptions = (rows) => ({
  spec: {
    data: { values: rows },
    width: "container",
    height: 260,
    mark: { type: "point", filled: true, size: 110 },
    encoding: {
      x: { field: "score", type: "quantitative", title: "Illustrative score" },
      y: { field: "volume", type: "quantitative", title: "Volume" },
      color: { field: "group", type: "nominal", title: "Group" },
      tooltip: [{ field: "title" }, { field: "group" }, { field: "decision" }, { field: "score" }],
    },
  },
})
const summaryOptions = () => {
  const r = selected()
  return {
    source: `## ${r.title}\n\n**Stable record ID:** ${r.id}  \n**Group:** ${r.group} · **Status:** ${r.status} · **Decision:** ${r.decision}\n\n${r.summary}\n\n**Local draft note**\n\n${draftNote || "No note drafted yet."}`,
  }
}
async function refreshDetails() {
  const r = selected()
  if (summaryView) await summaryView.update(summaryOptions())
  if (jsonView) await jsonView.update({ data: r })
  if (comparisonView)
    await comparisonView.update({
      type: "compare",
      before: images[r.imageIndex],
      after: evenings[r.imageIndex],
      beforeAlt: "Illustration of the place by day",
      afterAlt: "The same place in the evening",
      position: comparisonPosition,
      onChange: (value) => {
        comparisonPosition = value
      },
      controls: detail.controls,
    })
}
function updateMetrics() {
  metrics.update([
    { label: "Records", value: records.length, note: "Supplied fixture" },
    { label: "Showing", value: filtered().length, note: `of ${records.length} records` },
    {
      label: "Decisions made",
      value: records.filter((r) => r.decision !== "Pending").length,
      note: "Accept or Reject",
    },
  ])
}
const changed = (rows) => {
  for (const row of rows) {
    const original = records.find((r) => r.id === row.id)
    if (original) original.decision = row.decision
  }
  void refreshDetails()
  if (chart) void chart.update(chartOptions(filtered()))
  updateMetrics()
}
async function refresh() {
  const rows = filtered()
  if (chart) await chart.update(chartOptions(rows))
  if (table)
    await table.update({
      data: rows,
      columns,
      pageSize: 4,
      search: false,
      rowId: "id",
      onChange: changed,
    })
  updateMetrics()
}
const groupField = Atelier.field(review.controls, {
  label: "Group",
  type: "select",
  value: group,
  options: ["All", "North", "South", "West"],
  onChange: async (v) => {
    group = v
    await refresh()
  },
})
const search = Atelier.field(review.controls, {
  label: "Record search",
  type: "search",
  value: query,
  description: "Search title; combines with Group.",
  onChange: async (v) => {
    query = v
    await refresh()
  },
})
Atelier.button(
  "Reset filters",
  async () => {
    group = "All"
    query = ""
    groupField.value = "All"
    search.value = ""
    await refresh()
  },
  review.controls,
  { variant: "secondary" }
)
Atelier.field(review.controls, {
  label: "Local draft note",
  type: "textarea",
  value: draftNote,
  description: "Stored in this page session and shown in selected record details.",
  onChange: async (v) => {
    draftNote = v
    await refreshDetails()
  },
})
chart = Atelier.mount("vega", reviewViews.main, chartOptions(filtered()))
table = Atelier.mount("table", reviewViews.bottom, {
  data: filtered(),
  columns,
  pageSize: 4,
  search: false,
  rowId: "id",
  onChange: changed,
})
const actions = Atelier.toolbar(review.controls, { label: "Workspace actions" })
Atelier.button(
  "Export all 18 decisions",
  () =>
    Atelier.download(
      "evidence-review-decisions.json",
      JSON.stringify(
        records.map(({ id, title, group, status, score, decision }) => ({
          id,
          title,
          group,
          status,
          score,
          decision,
        })),
        null,
        2
      )
    ),
  actions,
  { variant: "primary" }
)
const mediaControls = Atelier.stack(review.controls)
mediaControls.hidden = true
const detail = { view: reviewViews.side, controls: mediaControls }
const detailTabs = Atelier.tabs(detail.view, {
  label: "Selected record views",
  onChange: (id) => {
    mediaControls.hidden = id !== "comparison"
  },
  items: [
    {
      id: "summary",
      label: "Summary",
      render: (panel) => {
        summaryView = Atelier.mount("markdown", panel, summaryOptions())
        return summaryView
      },
    },
    {
      id: "comparison",
      label: "Image comparison",
      render: (panel) => {
        const r = selected()
        comparisonView = Atelier.mount("media", panel, {
          type: "compare",
          before: images[r.imageIndex],
          after: evenings[r.imageIndex],
          beforeAlt: "Illustration of the place by day",
          afterAlt: "The same place in the evening",
          position: comparisonPosition,
          onChange: (value) => {
            comparisonPosition = value
          },
          controls: detail.controls,
        })
        return comparisonView
      },
    },
    {
      id: "json",
      label: "JSON",
      render: (panel) => {
        jsonView = Atelier.mount("json", panel, { data: selected() })
        return jsonView
      },
    },
  ],
})
const gallery = book.cell({ id: "carousel", title: "Illustration carousel" })
Atelier.mount("carousel", gallery.view, {
  slides: images.map((src, i) => ({
    src,
    alt: ["Hills in layers", "A city skyline", "Water below a low sun"][i],
    title: ["Field", "City", "Water"][i],
    text: "Illustrative fixture image",
  })),
})
const sqlCell = book.cell({ id: "query", title: "Review query example" })
Atelier.mount("code", sqlCell.view, {
  language: "sql",
  source:
    "SELECT id, title, group, status, score, decision\nFROM illustrative_records\nWHERE (:group = 'All' OR group = :group)\n  AND lower(title) LIKE '%' || lower(:search) || '%'\nORDER BY score DESC;",
})
const guide = book.cell({ id: "guidance", title: "Review guidance", tone: "glow" })
Atelier.mount("markdown", guide.view, {
  source:
    "## A consistent review pass\n\n1. Use **Group** and **Record search** together to narrow the same chart and table.\n2. Choose **Accept** or **Reject** in the table; **Pending** leaves a record undecided. Sorting and pagination remain available as decisions change.\n3. Select **Inspect** to open the chosen stable record ID. Its summary, image comparison, and JSON are available in tabs.\n4. The draft note stays local to this page session. Export includes all 18 fixture decisions, including records outside the current filter.\n\n> The score and volume are supplied illustrative values. They do not describe production evidence.",
})
const chatCell = book.cell({ id: "chat", title: "Local scripted assistant" })
Atelier.notice(chatCell.view, {
  title: "Scripted local chat",
  text: "Replies come from a small local example adapter; no model or remote service is connected.",
})
Atelier.mount("chat", chatCell.view, {
  emptyMessage: "Ask a question about this review interface.",
  adapter: {
    async *run({ messages, abortSignal }) {
      const q = messages
        .at(-1)
        .content.filter((p) => p.type === "text")
        .map((p) => p.text)
        .join(" ")
      const answer = q.toLowerCase().includes("export")
        ? "The export action includes all 18 fixture records, including those hidden by filters."
        : q.toLowerCase().includes("decision")
          ? "Choose Pending, Accept, or Reject in a record row. Decisions are stored by stable ID in the full fixture."
          : `This scripted local reply received: “${q}”. No model or remote service is connected.`
      for (let i = 18; i <= answer.length; i += 18) {
        if (abortSignal.aborted) return
        await new Promise((r) => setTimeout(r, 20))
        yield { content: [{ type: "text", text: answer.slice(0, i) }] }
      }
      yield { content: [{ type: "text", text: answer }] }
    },
  },
})
await Promise.all([chart.ready, table.ready, detailTabs.ready])
