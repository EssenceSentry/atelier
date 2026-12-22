import { useEffect, useRef } from "react"

import { type BackdropKind, drawBackdrop } from "@/lib/backdrops"
import { cn } from "@/lib/utils"

/**
 * A generated drawing behind a page or a panel: contours, an embedding map, a
 * flow field and so on. Decorative only. It redraws when its box changes size
 * and when the theme or mode changes, since its colours are the theme's.
 * Give it a positioned parent; `className` sets where and how strongly it shows.
 */
export function Backdrop({
  kind,
  seed,
  className,
}: {
  kind: BackdropKind
  seed?: number
  className?: string
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const element = canvas.current
    if (!element) return
    const draw = () => drawBackdrop(element, kind, seed)
    draw()
    const resize = new ResizeObserver(draw)
    resize.observe(element)
    const theme = new MutationObserver(draw)
    theme.observe(document.documentElement, { attributes: true })
    const scheme = window.matchMedia("(prefers-color-scheme: dark)")
    scheme.addEventListener("change", draw)
    return () => {
      resize.disconnect()
      theme.disconnect()
      scheme.removeEventListener("change", draw)
    }
  }, [kind, seed])
  return (
    <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0", className)}>
      <canvas ref={canvas} className="at-backdrop block size-full" />
    </div>
  )
}
