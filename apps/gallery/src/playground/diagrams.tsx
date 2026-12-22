import { MERMAID_DEFAULT, MERMAID_FILLS, type MermaidStyle } from "@atelier/theme/mermaid"
import { Download, Play, RotateCcw } from "lucide-react"
import { useMemo, useState } from "react"
import { PanelHeader, PanelStack } from "@/blocks/composition"
import { download } from "./data"
import { diagramSamples } from "./diagram-samples"
import { MermaidCanvas, MermaidThumb } from "./mermaid-view"
import "./diagrams.css"

const NAMES: Record<string, string> = {
  frame: "Frame",
  print: "Print",
}
const FILL_NOTES: Record<MermaidStyle["fill"], string> = {
  frame: "Paper cards in a band of colour, one hue per node. For the screen.",
  print: "Black on white, no colour or shadow. For papers and LaTeX documents.",
}

/** One choice among a few, as a row of pressed and unpressed buttons. */
function Choice<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: readonly T[]
  value: T
  onChange: (next: T) => void
}) {
  return (
    <fieldset className="diagram-choice">
      <legend>{label}</legend>
      <div>
        {options.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={value === option}
            onClick={() => onChange(option)}
          >
            {NAMES[option]}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

export default function Diagrams() {
  const [style, setStyle] = useState<MermaidStyle>(MERMAID_DEFAULT)
  const [typeId, setTypeId] = useState(diagramSamples[0].id)
  const sample = diagramSamples.find((item) => item.id === typeId) ?? diagramSamples[0]
  const [source, setSource] = useState(sample.source)
  const [applied, setApplied] = useState(sample.source)
  const [svg, setSvg] = useState("")
  const [error, setError] = useState("")
  // One steady object per fill, so a comparison redraws only when it must.
  const byFill = useMemo(() => MERMAID_FILLS.map((fill) => ({ fill })), [])
  const choose = (id: string) => {
    const next = diagramSamples.find((item) => item.id === id)
    if (!next) return
    setTypeId(id)
    setSource(next.source)
    setApplied(next.source)
  }
  const edited = source !== sample.source
  return (
    <div className="demo-stack diagram-study">
      <div className="diagram-workspace">
        <PanelStack className="demo-stack diagram-side" role="complementary">
          <section className="demo-panel">
            <PanelHeader className="demo-panel-head">
              <h2>Drawing</h2>
            </PanelHeader>
            <div className="demo-panel-body diagram-styles">
              <Choice
                label="Style"
                options={MERMAID_FILLS}
                value={style.fill}
                onChange={(fill) => setStyle({ ...style, fill })}
              />
              <p>
                Colour, type, corners and light or dark come from the page. Change them in the Theme
                control and every diagram follows.
              </p>
            </div>
          </section>
          <section className="demo-panel">
            <PanelHeader className="demo-panel-head">
              <h2>Mermaid source</h2>
              <div className="demo-toolbar">
                {edited && (
                  <button
                    type="button"
                    className="demo-button"
                    aria-label="Restore the example"
                    onClick={() => choose(typeId)}
                  >
                    <RotateCcw size={12} />
                  </button>
                )}
                <button
                  type="button"
                  className="demo-button primary"
                  disabled={source === applied}
                  onClick={() => setApplied(source)}
                >
                  <Play size={12} /> Render
                </button>
              </div>
            </PanelHeader>
            <textarea
              aria-label="Mermaid source"
              className="mermaid-source"
              value={source}
              onChange={(event) => setSource(event.target.value)}
              spellCheck={false}
            />
          </section>
        </PanelStack>
        <section className="demo-panel diagram-main">
          <PanelHeader className="demo-panel-head">
            <div>
              <h2>{sample.name}</h2>
              <p>
                {sample.use} · {NAMES[style.fill]}
              </p>
            </div>
            <div className="demo-toolbar">
              <select
                aria-label="Diagram type"
                className="diagram-example"
                value={typeId}
                onChange={(event) => choose(event.target.value)}
              >
                {diagramSamples.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="demo-button"
                disabled={!svg}
                onClick={() => download(`${sample.id}.svg`, svg, "image/svg+xml")}
              >
                <Download size={12} /> SVG
              </button>
            </div>
          </PanelHeader>
          <MermaidCanvas source={applied} style={style} onSvg={setSvg} onError={setError} />
          {error ? (
            <p role="alert" className="status-message error diagram-error">
              {error}
            </p>
          ) : (
            <p className="demo-panel-note">
              Drag to pan · pinch or focus and scroll to zoom · double-click to fit
            </p>
          )}
        </section>
      </div>

      <section className="demo-panel">
        <PanelHeader className="demo-panel-head">
          <div>
            <h2>The same diagram in each style</h2>
            <p>Press one to use it above</p>
          </div>
        </PanelHeader>
        <div className="diagram-grid fills">
          {byFill.map((option) => (
            <button
              key={option.fill}
              type="button"
              className="diagram-card"
              aria-pressed={style.fill === option.fill}
              onClick={() => setStyle({ ...style, fill: option.fill })}
            >
              <MermaidThumb source={applied} style={option} />
              <strong>{NAMES[option.fill]}</strong>
              <span>{FILL_NOTES[option.fill]}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="demo-panel">
        <PanelHeader className="demo-panel-head">
          <div>
            <h2>Every diagram type</h2>
            <p>
              {diagramSamples.length} types in {NAMES[style.fill]}
            </p>
          </div>
        </PanelHeader>
        <div className="diagram-grid">
          {diagramSamples.map((item) => (
            <button
              key={item.id}
              type="button"
              className="diagram-card"
              aria-pressed={item.id === typeId}
              onClick={() => choose(item.id)}
            >
              <MermaidThumb source={item.source} style={style} />
              <strong>{item.name}</strong>
              <span>{item.use}</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}
