import { Download, Play } from "lucide-react"
import { useState } from "react"
import Markdown from "react-markdown"
import rehypeKatex from "rehype-katex"
import remarkGfm from "remark-gfm"
import remarkMath from "remark-math"
import { CanvasTab, canvasState } from "./canvas-tab"
import { download } from "./data"
import { MermaidCanvas } from "./mermaid-view"
import "katex/dist/katex.min.css"

const article = `## Updating a belief

A probabilistic model carries uncertainty through a calculation. For an illustrative coin, let $p$ be its unknown probability of heads.

$$
p \\sim \\operatorname{Beta}(\\alpha, \\beta)
$$

After observing $h$ heads and $t$ tails, the conjugate update is:

$$
p \\mid y \\sim \\operatorname{Beta}(\\alpha + h,\\; \\beta + t)
$$

With a **Beta(2, 2)** prior and **14 heads in 20 tosses**, the posterior is **Beta(16, 8)**. Its mean is $16 / 24 \\approx 0.667$.

> The observations here are synthetic. The update is analytic and does not require a sampling service.

### From model to explanation

1. Start with a distribution and its parameters.
2. Show the evidence that enters the likelihood.
3. Connect the updated distribution to a prediction.

| Quantity | Prior | Posterior |
| :--- | ---: | ---: |
| Alpha | 2 | 16 |
| Beta | 2 | 8 |
| Mean | 0.500 | 0.667 |

The same values can drive a chart, a variable card and a narrative explanation.
`
const flow = `flowchart LR
  accTitle: A probabilistic update
  accDescr: Prior belief and observed tosses enter the update, which produces a posterior and a predictive outcome.
  P["Prior belief"] --> U["Conjugate update"]
  D["Observed tosses"] --> U
  U --> B["Posterior belief"]
  B --> Y["Predictive outcome"]`
const sequence = `sequenceDiagram
  accTitle: An interactive analysis
  accDescr: A reader changes a parameter and receives updated analysis and a rendered view.
  participant R as Reader
  participant C as Controls
  participant A as Analysis
  participant V as View
  R->>C: Change parameter
  C->>A: Updated value
  A->>V: Derived results
  V-->>R: Updated explanation`

// The notebook's diagram keeps straight edges and outlined nodes.
const STYLE = { fill: "frame" } as const

export default function Writing() {
  const [source, setSource] = useState(() => canvasState({ source: flow }).source)
  const [applied, setApplied] = useState(source)
  const [error, setError] = useState("")
  const [rendered, setRendered] = useState("")
  const [editing, setEditing] = useState(false)
  const [prose, setProse] = useState(article)
  return (
    <div className="demo-two-col writing-layout">
      <section className="demo-panel">
        <div className="demo-panel-head">
          <div>
            <h2>A short notebook explanation</h2>
            <p>Markdown + math + a data table</p>
          </div>
          <button
            type="button"
            className="demo-button"
            onClick={() => setEditing((value) => !value)}
          >
            {editing ? "Read explanation" : "Edit Markdown"}
          </button>
        </div>
        {editing ? (
          <div className="demo-panel-body">
            <textarea
              className="demo-input markdown-source"
              aria-label="Markdown source"
              value={prose}
              onChange={(event) => setProse(event.target.value)}
            />
          </div>
        ) : (
          <article className="demo-prose">
            <Markdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
              {prose}
            </Markdown>
          </article>
        )}
      </section>
      <div className="demo-stack writing-right">
        <section className="demo-panel">
          <div className="demo-panel-head">
            <div>
              <h2>Diagram preview</h2>
              <p>Rendered from the Mermaid source</p>
            </div>
            <div className="demo-toolbar">
              <CanvasTab view="writing" state={{ source: applied }} />
              <button
                type="button"
                className="demo-button"
                disabled={!rendered}
                onClick={() => download("analysis-diagram.svg", rendered, "image/svg+xml")}
              >
                <Download size={12} /> SVG
              </button>
            </div>
          </div>
          <MermaidCanvas source={applied} style={STYLE} onSvg={setRendered} onError={setError} />
          <p className="demo-panel-note">
            Drag to pan · pinch or focus and scroll to zoom · double-click to fit
          </p>
          {error && (
            <p role="alert" className="status-message error diagram-error">
              {error}
            </p>
          )}
        </section>
        <section className="demo-panel">
          <div className="demo-panel-head">
            <h2>Mermaid source</h2>
            <div className="demo-toolbar">
              <select
                aria-label="Diagram example"
                className="diagram-example"
                onChange={(event) => {
                  const value = event.target.value === "flow" ? flow : sequence
                  setSource(value)
                  setApplied(value)
                }}
              >
                <option value="flow">Flowchart</option>
                <option value="sequence">Sequence</option>
              </select>
              <button
                type="button"
                className="demo-button primary"
                onClick={() => setApplied(source)}
              >
                <Play size={12} /> Render
              </button>
            </div>
          </div>
          <textarea
            aria-label="Mermaid source"
            className="mermaid-source"
            value={source}
            onChange={(event) => setSource(event.target.value)}
            spellCheck={false}
          />
        </section>
        <details className="demo-panel structured-details">
          <summary>Inspect the underlying model values</summary>
          <div className="demo-panel-body">
            <pre className="code-preview">
              {JSON.stringify(
                {
                  family: "Beta–Binomial",
                  prior: { alpha: 2, beta: 2 },
                  observations: { heads: 14, tails: 6 },
                  posterior: { alpha: 16, beta: 8 },
                  source: "Illustrative synthetic observations",
                },
                null,
                2
              )}
            </pre>
          </div>
        </details>
      </div>
    </div>
  )
}
