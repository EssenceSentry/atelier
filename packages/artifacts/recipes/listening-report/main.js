const book = Atelier.notebook({
  title: "Listening report",
  layout: "dashboard",
  description: "Podcast network   ·   Four weeks of simulated plays",
})
const plays = [
  1980, 2130, 2570, 2220, 2950, 3480, 2580, 2820, 2780, 3350, 2970, 3580, 4130, 3020, 3110, 3470,
  3950, 3560, 4370, 4880, 3530, 3750, 4670, 4360, 5290, 6240, 5580, 4830,
]
const shows = ["The sound of cities", "Night Radio", "Off Script", "Tempo"]
const devices = ["Phone", "Desktop", "Speaker", "Other"]
const daily = plays.map((value, i) => {
  const parts = (a, b, c) => {
    const counts = [a, b, c].map((x) => Math.round((x * value) / 100))
    return [...counts, value - counts.reduce((x, y) => x + y, 0)]
  }
  const w = Math.floor(i / 7)
  return {
    label: `Day ${i + 1}`,
    value,
    complete: Math.round(value * (0.61 + 0.043 * w + 0.012 * (i % 7))),
    shows: parts(38 + w * 2, 30 - w, 19 - w),
    devices: parts(47 + w * 2, 26 - w, 16 - w),
  }
})
const overview = book.cell({
  id: "completion",
  title: "Episode completion",
  span: "wide",
  tall: true,
})
const feature = book.cell({ id: "plays", title: "Total plays", span: "narrow" })
const breakdown = book.cell({ id: "devices", title: "Playback devices", span: "narrow" })
const chart = book.cell({ id: "trend", title: "Daily plays", span: "wide" })
const records = book.cell({ id: "weeks", title: "Weekly totals", span: "narrow" })
const promoted = book.cell({ id: "promotions", title: "Promotions" })
const number = (n) => n.toLocaleString("en-US")
const actions = Atelier.toolbar(book.header, { label: "Reporting period" })
const options = [7, 14, 28]
let days = 28
const buttons = options.map((option) =>
  Atelier.button(
    `${option} days`,
    () => {
      if (days === option) return
      days = option
      return render()
    },
    actions,
    { variant: "ghost" }
  )
)
const total = (rows, read) => rows.reduce((sum, row) => sum + read(row), 0)
const ratio = (rows) => total(rows, (d) => d.complete) / total(rows, (d) => d.value)
const stack = Atelier.stack(overview.view)
const subhead = Atelier.element("strong", "", "Share of plays by show")
const bars = Atelier.element("div")
const dial = Atelier.element("div")
stack.append(dial, subhead, bars)
const volume = Atelier.metrics(feature.view, [])
const headphones = document.createElementNS("http://www.w3.org/2000/svg", "svg")
headphones.setAttribute("viewBox", "0 0 32 32")
const band = document.createElementNS(headphones.namespaceURI, "path")
band.setAttribute(
  "d",
  "M3 16a13 13 0 0 1 26 0v7a5 5 0 0 1-5 5h-2a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2h4a10 10 0 0 0-20 0h4a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H8a5 5 0 0 1-5-5Z"
)
band.setAttribute("fill", "currentColor")
headphones.append(band)
// Day 1 is Monday, June 1. A show can be promoted more than once.
const date = (day) => `2026-06-${String(day).padStart(2, "0")}`
const promotions = [
  {
    label: "The sound of cities",
    spans: [
      [1, 7],
      [22, 28],
    ],
  },
  { label: "Night Radio", spans: [[8, 14]] },
  { label: "Off Script", spans: [[12, 18]] },
  { label: "Tempo", spans: [[15, 21]] },
].map(({ label, spans }) => ({
  label,
  spans: spans.map(([from, to]) => ({ from: date(from), to: date(to) })),
}))
let table, gauge, ranking, donut, calendar
function render() {
  buttons.forEach((button, i) => {
    button.setAttribute("aria-pressed", String(options[i] === days))
  })
  const rows = daily.slice(-days)
  const count = total(rows, (d) => d.value)
  const by = (names, key) =>
    names.map((label, i) => ({ label, value: total(rows, (d) => d[key][i]) }))
  const byShow = by(shows, "shows")
  const top = Math.max(...rows.map((d) => d.value))
  chart.view.replaceChildren()
  const rates = [
    { label: `${days} days`, fraction: ratio(rows) },
    { label: "First week", fraction: ratio(daily.slice(0, 7)) },
  ]
  const ranks = { data: byShow, total: count, format: number }
  if (gauge) gauge.update(rates)
  else gauge = Atelier.gauge(dial, rates)
  if (ranking) ranking.update(ranks)
  else ranking = Atelier.ranking(bars, ranks)
  const weekTotals = Array.from({ length: days / 7 }, (_, i) =>
    total(rows.slice(i * 7, i * 7 + 7), (d) => d.value)
  )
  volume.update([
    {
      label: "Total plays",
      value: number(count),
      featured: true,
      emblem: headphones,
      figure: {
        type: "columns",
        values: days === 7 ? rows.map((d) => d.value) : weekTotals,
        label: days === 7 ? "Daily plays" : "Weekly plays",
      },
    },
  ])
  donut?.destroy()
  donut = Atelier.donut(breakdown.view, { data: by(devices, "devices"), index: donut?.index })
  Atelier.bars(chart.view, {
    label: "Daily plays",
    data: rows,
    format: number,
    index: rows.findIndex((d) => d.value === top),
  })
  const weeks = {
    label: "Days each show was promoted",
    x: { min: date(29 - days), max: date(28) },
    rows: promotions,
  }
  if (calendar) calendar.update(weeks)
  else calendar = Atelier.spans(promoted.view, weeks)
  const settings = {
    search: false,
    data: weekTotals.map((value, i) => ({
      week: 5 - weekTotals.length + i,
      value,
      rate: ratio(rows.slice(7 * i, 7 * i + 7)),
    })),
    columns: [
      { key: "week", title: "Week" },
      { key: "value", title: "Plays", numeric: true, format: number },
      { key: "rate", title: "Finished", numeric: true, format: (n) => `${(100 * n).toFixed(1)}%` },
    ],
  }
  if (table) return table.update(settings)
  table = Atelier.mount("table", records.view, settings)
  return table.ready
}
await render()
