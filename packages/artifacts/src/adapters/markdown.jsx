import Markdown from "react-markdown"
import rehypeKatex from "rehype-katex"
import remarkGfm from "remark-gfm"
import remarkMath from "remark-math"
import "katex/dist/katex.min.css"
import { readingRuns, readTable } from "./runs"

const A = globalThis.Atelier
const text = (node) => node.value ?? node.children?.map(text).join("") ?? ""
const flowing = new Set(["p", "ul", "ol", "dl", "blockquote"])
const elements = (node) => node.children?.filter((child) => child.type === "element") ?? []
const box = (className, properties, children) => ({
  type: "element",
  tagName: "div",
  properties: { className: [className], ...properties },
  children,
})

/** Every item opens with a bold phrase, so the list reads as findings. */
function isFindings(list) {
  const items = elements(list)
  return (
    /^[uo]l$/.test(list.tagName) &&
    items.length > 1 &&
    items.every((item) => {
      const first = elements(item)[0]
      const lead = first?.tagName === "p" ? first.children : item.children
      return lead?.find((child) => text(child).trim())?.tagName === "strong"
    })
  )
}

/** A formula on a line of its own is display math, even in inline delimiters. */
function isFormula(node) {
  const [first, ...rest] = node.children?.filter((child) => text(child).trim()) ?? []
  return node.tagName === "p" && !rest.length && first?.properties?.className?.includes("katex")
}

function describe(node) {
  if (node.type !== "element") return { kind: text(node).trim() ? "wide" : "skip" }
  if (isFormula(node)) return { kind: "wide" }
  const size = text(node).length
  if (/^h\d$/.test(node.tagName)) return { kind: node.tagName < "h3" ? "title" : "heading", size }
  // A picture in a paragraph of its own is a figure.
  if (!flowing.has(node.tagName) || !size) return { kind: "wide" }
  const solo = isFindings(node) ? "findings" : { p: "paragraph", blockquote: "quote" }[node.tagName]
  return { kind: "text", size, solo }
}

const mark = (node, properties) => {
  node.properties = { ...node.properties, ...properties }
}
/** Marks up what readTable() found: figures, the row that stands out, and each
    value's heading for phones, where the rows of a wordy table stack. */
function setTable(table) {
  const rows = elements(table).flatMap(elements)
  const cells = rows.map(elements)
  const { labels, numeric, highlight, stack } = readTable(
    cells.map((row) =>
      row.map((cell) => ({ text: text(cell), bold: elements(cell)[0]?.tagName === "strong" }))
    )
  )
  for (const row of cells)
    for (const i of numeric) if (row[i]) mark(row[i], { "data-numeric": "true" })
  for (const row of cells.slice(1))
    row.forEach((cell, i) => {
      if (labels[i]) mark(cell, { "data-label": labels[i] })
    })
  for (const i of highlight) mark(rows[i + 1], { "data-highlight": "" })
  if (stack) mark(table, { "data-stack": stack })
}

/** Sets running text in columns and gives tables their own scroll area. */
function rehypeReading() {
  return (tree) => {
    tree.children = readingRuns(tree.children, describe).flatMap(({ blocks, layout }) => {
      for (const block of blocks) {
        if (isFindings(block)) mark(block, { "data-findings": "" })
        if (block.tagName === "table") setTable(block)
      }
      if (layout !== "wide") return box("at-run", { "data-layout": layout }, blocks)
      return blocks.map((block) =>
        block.tagName === "table" ? box("at-prose-table", {}, [block]) : block
      )
    })
  }
}
A.register(
  "markdown",
  (host, options) => {
    host.classList.add("at-prose")
    const root = A.ReactClient.createRoot(host)
    const render = (next) =>
      A.ReactDOM.flushSync(() =>
        root.render(
          <Markdown
            remarkPlugins={[remarkGfm, remarkMath]}
            rehypePlugins={[[rehypeKatex, { trust: false }], rehypeReading]}
            skipHtml
          >
            {next.source}
          </Markdown>
        )
      )
    render(options)
    return { update: render, theme() {}, destroy: () => root.unmount() }
  },
  { Markdown }
)
