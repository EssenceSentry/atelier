/* Running text sets in columns on a wide card. A run is a stretch of text with
   nothing full-width in it: a table, code, display math or a main heading ends
   it. Long runs break into rows about half a screen tall, so nobody scrolls
   down one column and back up for the next. Sizes count characters. */
const ROW = 2400
const BESIDE = 700
const LEDE = 420

export type Description = {
  /** A title is a main heading. A heading introduces the text of its own run. */
  kind: "text" | "heading" | "title" | "wide" | "skip"
  size?: number
  /** What the block can be on its own: larger type, or a list of findings, each
      opening with a bold phrase, that lines up in columns under its introduction. */
  solo?: "paragraph" | "quote" | "findings"
}
type Item<Block> = Description & { block: Block; size: number }
type Run<Block> = { blocks: Block[]; layout: "wide" | "columns" | "beside" | "lede" }

/** How a run is set: a heading beside its short text, a lone quote or a short
    opening paragraph in larger type, or columns. */
function layoutOf(run: Item<unknown>[], size: number, opens: boolean) {
  const headings = run.filter((item) => item.kind === "heading").length
  if (headings === 1 && run[0].kind === "heading" && size < BESIDE) return "beside"
  const solo = run.length === 1 && size < LEDE && run[0].solo
  if (solo === "quote" || (solo === "paragraph" && opens)) return "lede"
  return "columns"
}

/** Groups blocks into runs that `.at-run` styles. */
export function readingRuns<Block>(blocks: Block[], describe: (block: Block) => Description) {
  const runs: Run<Block>[] = []
  let run: Item<Block>[] = []
  let size = 0
  let opens = true
  const flush = () => {
    // A heading with nothing under it introduces the wide block that follows.
    const introduces: Block[] = []
    while (run.at(-1)?.kind === "heading")
      introduces.unshift(...run.splice(-1).map((item) => item.block))
    if (run.length) {
      runs.push({ blocks: run.map((item) => item.block), layout: layoutOf(run, size, opens) })
      opens = false
    }
    for (const block of introduces) runs.push({ blocks: [block], layout: "wide" })
    run = []
    size = 0
  }
  for (const block of blocks) {
    const item: Item<Block> = { size: 0, ...describe(block), block }
    if (item.kind === "skip") continue
    if (item.kind === "wide" || item.kind === "title") {
      flush()
      runs.push({ blocks: [block], layout: "wide" })
      opens = item.kind === "title"
      continue
    }
    const full = item.kind === "heading" ? size > ROW * 0.4 : size + item.size > ROW
    if (full && run.some((member) => member.kind === "text")) {
      // Keep a heading with the text it introduces.
      const heading = run.at(-1)?.kind === "heading" ? run.splice(-1) : []
      flush()
      run = heading
      size = heading[0]?.size ?? 0
    }
    const alone = item.solo === "findings" && !run.some((member) => member.kind === "heading")
    if (alone) flush()
    run.push(item)
    size += item.size
    if (alone) flush()
  }
  flush()
  return runs
}

const figure = /^[-−–+~≈<>≤≥$€£¥]*\s*\d[\d.,\s]*\s*(%|[kKmMbBxX×]|pts?|pp)?$|^[-–—]$/

/** Reads a table so it can be set well. The first row holds the headings. */
export function readTable([head = [], ...body]: { text: string; bold: boolean }[][]) {
  const bold = body.map(([cell]) => Boolean(cell?.bold))
  const longest = (values: string[]) => Math.max(0, ...values.map((value) => value.length))
  const wordy =
    head.length > 2 && longest(body.map((row) => row.map((c) => c.text).join("  "))) > 44
  // What each column needs to read well: its longest word, or a few words a line.
  const need = head.map((_, column) => {
    const texts = body.map((row) => row[column]?.text.trim() ?? "")
    return (
      3 +
      Math.max(longest(texts.flatMap((text) => text.split(/\s+/))), Math.min(24, longest(texts)))
    )
  })
  return {
    labels: head.map((cell) => cell.text.trim()),
    /** Columns of figures, which line up on the right. The first one names its row. */
    numeric: head.flatMap((_, column) =>
      column && body.length && body.every((row) => figure.test(row[column]?.text.trim() || "–"))
        ? [column]
        : []
    ),
    /** Body rows with a bold first cell among plain ones: a total, or the pick. */
    highlight: bold.every(Boolean) ? [] : bold.flatMap((yes, row) => (yes ? [row] : [])),
    /** The words won't fit side by side on a phone, or with long names on a tablet. */
    stack: wordy && (need.reduce((sum, width) => sum + width, 0) > 80 ? "tablet" : "phone"),
  }
}
