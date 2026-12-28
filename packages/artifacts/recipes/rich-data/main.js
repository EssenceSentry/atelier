const book = Atelier.notebook({
  title: "Rich data inspection",
  description:
    "Synthetic records. Edits persist in this page session; export saves the current rows.",
  ornament: "index",
})
// Each synthetic preview uses its own trace. The full score stays numeric for sorting and export.
function preview(i) {
  const ink = Atelier.tokens().series[i % 3]
  const lines = Array.from({ length: 14 }, (_, n) => {
    const points = Array.from({ length: 81 }, (_, j) => {
      const y = 16 + n * 4.6 + Math.sin(j * 0.13 + i) * 7 + Math.cos(j * 0.24 + n * 0.15 + i) * 5
      return `${j * 2},${Math.round(y)}`
    })
    return `<polyline points="${points.join(" ")}"/>`
  })
  return (
    "data:image/svg+xml," +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 90"><rect width="160" height="90" fill="${ink}"/><g stroke="white" fill="none" opacity=".7">${lines.join("")}</g></svg>`
    )
  )
}
const rows = Array.from({ length: 12 }, (_, i) => ({
  id: `r-${i + 1}`,
  image: preview(i),
  status: "Pending",
  score: i / 12,
}))
const cell = book.cell({ id: "review", title: "Review records" })
const notice = Atelier.element("p", "at-note", "Choose a row to inspect its JSON.")
cell.view.append(notice)
const tableHost = Atelier.element("div")
cell.view.append(tableHost)
const jsonCell = book.cell({ id: "json", title: "Selected record" })
// Show the editable data, keeping the encoded artwork out of the JSON view.
const record = ({ id, status, score }) => ({ id, status, score })
const json = Atelier.mount("json", jsonCell.view, { data: record(rows[0]) })
const table = Atelier.mount("table", tableHost, {
  data: rows,
  columns: [
    { key: "image", title: "Preview", type: "image", altKey: "id" },
    { key: "id", title: "Record" },
    {
      key: "status",
      title: "Decision",
      type: "select",
      options: ["Pending", "Accepted", "Rejected"],
    },
    { key: "score", title: "Score", type: "meter", format: (value) => value.toFixed(3) },
    {
      key: "inspect",
      title: "Inspect",
      type: "button",
      action: (row) => {
        notice.textContent = `Selected ${row.id}`
        void json.update({ data: record(row) })
        book.go("json")
      },
    },
  ],
})
Atelier.button(
  "Export decisions",
  () => Atelier.download("decisions.json", JSON.stringify(table.api.rows, null, 2)),
  Atelier.toolbar(cell.header)
)
const gridCell = book.cell({ id: "grid", title: "Spreadsheet editor" })
Atelier.mount("grid", gridCell.view, {
  data: rows.map(record),
  columns: [
    { id: "id", title: "Record", readonly: true },
    { id: "status", title: "Decision" },
    { id: "score", title: "Score", format: (value) => value.toFixed(3) },
  ],
})
await Promise.all([table.ready, json.ready])
