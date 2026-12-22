import {
  MERMAID_DEFAULT,
  type MermaidStyle,
  mermaidConfig,
  polishMermaid,
} from "@atelier/theme/mermaid"
import type { VizTokens } from "@atelier/theme/viz"
import Panzoom, { type PanzoomObject } from "@panzoom/panzoom"
import { Maximize2, Minus, Plus } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { useVizTokens } from "@/blocks/use-viz-tokens"
import { canvasOnly } from "./canvas-tab"

// Mermaid keeps one configuration for the whole page, so diagrams drawn in
// different styles take turns: each sets the configuration and renders before
// the next begins.
let queue: Promise<unknown> = Promise.resolve()
let serial = 0

/** Corners follow the theme's shape choice. */
const radius = () => ({ crisp: 3, rounded: 8 })[document.documentElement.dataset.shape ?? ""] ?? 12

export function renderMermaid(source: string, tokens: VizTokens, style: MermaidStyle) {
  const task = queue
    .catch(() => {})
    .then(async () => {
      const { default: mermaid } = await import("mermaid")
      mermaid.initialize({
        startOnLoad: false,
        securityLevel: "strict",
        suppressErrorRendering: true,
        ...mermaidConfig(tokens, style, { radius: radius(), source }),
      })
      return mermaid.render(`mermaid-${++serial}`, source)
    })
  queue = task
  return task
}

/** Draws `source` into a host element whenever it, the tokens or the style change. */
function useMermaid(
  source: string,
  style: MermaidStyle,
  done?: (svg: string) => void,
  failed?: (message: string) => void
) {
  const tokens = useVizTokens()
  const host = useRef<HTMLDivElement>(null)
  const [svg, setSvg] = useState("")
  const report = useRef({ done, failed })
  report.current = { done, failed }
  useEffect(() => {
    if (!tokens || !host.current) return
    let disposed = false
    renderMermaid(source, tokens, style)
      .then((result) => {
        if (disposed || !host.current) return
        // Mermaid emits sanitized SVG under strict security.
        host.current.innerHTML = result.svg
        host.current.querySelector("svg")?.style.removeProperty("max-width")
        polishMermaid(host.current, tokens, style)
        host.current.dataset.ready = "true"
        // What is on screen, so a download matches it.
        const drawn = host.current.innerHTML
        setSvg(drawn)
        report.current.done?.(drawn)
        report.current.failed?.("")
      })
      .catch((cause: unknown) => {
        if (disposed) return
        report.current.failed?.(cause instanceof Error ? cause.message : String(cause))
      })
    return () => {
      disposed = true
    }
  }, [tokens, source, style])
  return { host, svg }
}

/** A diagram at rest, scaled to its box. For galleries and comparisons. */
export function MermaidThumb({
  source,
  style = MERMAID_DEFAULT,
}: {
  source: string
  style?: MermaidStyle
}) {
  const [error, setError] = useState("")
  const { host } = useMermaid(source, style, undefined, setError)
  return (
    <div className="mermaid-thumb" aria-hidden="true">
      <div ref={host} />
      {error && <span>Could not draw this type</span>}
    </div>
  )
}

/** A diagram that pans and zooms, with keyboard and on-canvas controls. */
export function MermaidCanvas({
  source,
  style = MERMAID_DEFAULT,
  onSvg,
  onError,
}: {
  source: string
  style?: MermaidStyle
  onSvg?: (svg: string) => void
  onError?: (message: string) => void
}) {
  const { host, svg } = useMermaid(source, style, onSvg, onError)
  const viewport = useRef<HTMLDivElement>(null)
  const pan = useRef<PanzoomObject | null>(null)
  const [zoom, setZoom] = useState(1)
  useEffect(() => {
    const element = host.current
    const area = viewport.current
    const drawn = element?.querySelector("svg")
    if (!svg || !element || !area || !drawn) return
    const box = drawn.viewBox.baseVal
    element.style.width = `${box.width}px`
    element.style.height = `${box.height}px`
    const instance = Panzoom(element, { minScale: 0.08, maxScale: 8, canvas: true })
    const fit = () => {
      const scale = Math.min(
        (area.clientWidth - 32) / box.width,
        (area.clientHeight - 40) / box.height,
        1
      )
      instance.setOptions({ startScale: scale })
      instance.reset()
    }
    pan.current = instance
    const changed = (event: Event) =>
      setZoom((event as CustomEvent<{ scale: number }>).detail.scale)
    const wheel = (event: WheelEvent) => {
      if (canvasOnly || event.ctrlKey || event.metaKey || document.activeElement === area)
        instance.zoomWithWheel(event)
    }
    element.addEventListener("panzoomchange", changed)
    area.addEventListener("wheel", wheel, { passive: false })
    const observer = new ResizeObserver(fit)
    observer.observe(area)
    fit()
    return () => {
      observer.disconnect()
      element.removeEventListener("panzoomchange", changed)
      area.removeEventListener("wheel", wheel)
      instance.destroy()
      pan.current = null
    }
  }, [svg, host])
  return (
    <div
      className="mermaid-viewport"
      ref={viewport}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: This canvas handles keyboard pan and zoom.
      tabIndex={0}
      role="application"
      aria-label="Diagram canvas. Drag to pan; plus and minus to zoom; zero to fit."
      onDoubleClick={(event) => {
        if (!(event.target as Element).closest(".canvas-zoom-tools")) pan.current?.reset()
      }}
      onKeyDown={(event) => {
        const instance = pan.current
        if (!instance) return
        if (
          ["+", "=", "-", "0", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(
            event.key
          )
        )
          event.preventDefault()
        if (event.key === "+" || event.key === "=") instance.zoomIn()
        if (event.key === "-") instance.zoomOut()
        if (event.key === "0") instance.reset()
        if (event.key.startsWith("Arrow")) {
          const point = instance.getPan()
          const delta = 45 / instance.getScale()
          instance.pan(
            point.x + (event.key === "ArrowLeft" ? delta : event.key === "ArrowRight" ? -delta : 0),
            point.y + (event.key === "ArrowUp" ? delta : event.key === "ArrowDown" ? -delta : 0)
          )
        }
      }}
    >
      <div className="mermaid-host" ref={host} />
      <div className="canvas-zoom-tools panzoom-exclude">
        <button
          type="button"
          className="demo-button"
          aria-label="Zoom diagram in"
          onClick={() => pan.current?.zoomIn()}
        >
          <Plus size={15} />
        </button>
        <output aria-label="Diagram zoom">{Math.round(zoom * 100)}%</output>
        <button
          type="button"
          className="demo-button"
          aria-label="Zoom diagram out"
          onClick={() => pan.current?.zoomOut()}
        >
          <Minus size={15} />
        </button>
        <button
          type="button"
          className="demo-button"
          aria-label="Fit diagram"
          onClick={() => pan.current?.reset()}
        >
          <Maximize2 size={15} />
        </button>
      </div>
    </div>
  )
}
