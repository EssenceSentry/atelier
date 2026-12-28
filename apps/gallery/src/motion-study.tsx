import { parallax, revealTheme } from "@atelier/theme/motion"
import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import { flushSync } from "react-dom"
import { MotionIcon } from "@/blocks/motion-icon"
import { type Mode, useBoard } from "./theme/board"
import "./motion-study.css"

const scheme = matchMedia("(prefers-color-scheme: dark)")
function listen(update: () => void) {
  scheme.addEventListener("change", update)
  return () => scheme.removeEventListener("change", update)
}

// Samples of the skyline, from the far peaks down to the wooded foreground.
const profiles = [
  [
    172, 145, 166, 130, 191, 143, 177, 113, 156, 124, 165, 200, 174, 206, 176, 153, 165, 111, 171,
    134, 175,
  ],
  [
    173, 185, 153, 163, 181, 203, 174, 194, 161, 195, 217, 210, 237, 219, 235, 205, 194, 176, 147,
    192, 166,
  ],
  [
    145, 166, 184, 168, 201, 211, 225, 204, 220, 250, 243, 262, 247, 243, 211, 226, 219, 194, 173,
    178, 158,
  ],
  [
    191, 178, 181, 206, 221, 240, 229, 255, 271, 276, 290, 285, 281, 264, 255, 247, 212, 207, 205,
    171, 201,
  ],
  [
    182, 213, 217, 238, 232, 266, 275, 293, 300, 312, 333, 348, 323, 301, 311, 282, 269, 222, 227,
    200, 189,
  ],
  [
    209, 242, 231, 268, 275, 294, 332, 327, 370, 388, 394, 389, 363, 356, 335, 311, 295, 293, 261,
    239, 226,
  ],
]
const ridges = profiles.map((profile, index) => {
  const points = []
  for (let i = 0; i < 600; i++) {
    const t = i / 30
    const k = Math.floor(t)
    const x = i * 2
    const y =
      profile[k] +
      (profile[k + 1] - profile[k]) * (t - k) +
      (3 * Math.sin(t * 9) + 2 * Math.sin(t * 18) + Math.sin(t * 49)) * (1 - index / 7)
    points.push(`L${x} ${y.toFixed(1)}`)
    // Varied crowns break up the straight edge of the two closest hills.
    if (index >= 4 && i % (index === 4 ? 3 : 5) === 0) {
      const size = (index === 4 ? 16 : 33) * (0.35 + Math.sin(i * 41.37) ** 2 * 0.85)
      const w = size * 0.22
      const point = (u: number, v: number) =>
        `L${(x + w * u).toFixed(1)} ${(y - size * v).toFixed(1)}`
      points.push(
        point(-1, 0),
        point(-0.45, 0.43),
        point(-0.75, 0.38),
        point(-0.25, 0.7),
        point(-0.42, 0.66),
        point(0, 1),
        point(0.42, 0.66),
        point(0.25, 0.7),
        point(0.75, 0.38),
        point(0.45, 0.43),
        point(1, 0)
      )
    }
  }
  return { path: `M0 490${points.join("")}L1200 490Z`, depth: [-6, -3, 2, 8, 15, 23][index] }
})
const stars = Array.from({ length: 96 }, (_, i) => ({
  x: (i * 263.27) % 1200,
  y: (i * 79.2 + i * i * 0.77) % 180,
  r: 0.55 + (i % 7) * 0.14,
}))
function Landscape({ dark }: { dark: boolean }) {
  return (
    <svg
      className="study-art"
      viewBox="0 0 1200 400"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="alpine-glow">
          <stop stopColor="var(--glow)" stopOpacity=".96" />
          <stop offset="1" stopColor="var(--glow)" stopOpacity="0" />
        </radialGradient>
        <mask id="alpine-phase">
          <circle cx="692" cy="131" r="45" fill="white" />
          <circle cx={dark ? 711 : 810} cy="113" r="42" fill="black" />
        </mask>
      </defs>
      <g data-depth="-11" className="at-depth">
        <ellipse cx="692" cy="135" rx="495" ry="260" fill="url(#alpine-glow)" />
        {dark &&
          stars.map(({ x, y, r }) => (
            <circle key={x} cx={x} cy={y} r={r} fill="white" opacity=".72" />
          ))}
        <circle cx="692" cy="131" r="46" fill="var(--orb)" mask="url(#alpine-phase)" />
      </g>
      <g className="study-clouds" fill="var(--cloud)">
        <path d="M53 92Q110 89 145 84T215 84Q304 84 381 93Z M338 124Q396 116 456 122Q512 121 565 127Z M749 86Q838 74 882 79Q922 73 958 83L1040 89Z" />
        <path opacity=".6" d="M144 104L243 97L331 104Z M802 109L943 103L1132 111Z" />
      </g>
      {ridges.map(({ path, depth }, i) => (
        <path
          key={depth}
          d={path}
          data-depth={depth}
          className="at-depth"
          fill={`var(--ridge-${i})`}
        />
      ))}
      <g
        className="study-flock"
        fill="none"
        stroke="var(--ridge-4)"
        strokeWidth="2.1"
        strokeLinecap="round"
      >
        <path d="M459 117q7 0 10 5q3 -6 10 -8M496 97q8 0 11 5q2 -6 9 -8M530 110q5 0 7 4q2 -5 7 -6M483 130q5 0 7 4q2 -5 7 -6" />
      </g>
    </svg>
  )
}
export function MotionStudy({ onMode }: { onMode: (mode: Mode) => void }) {
  const { mode } = useBoard()
  const systemDark = useSyncExternalStore(listen, () => scheme.matches)
  const dark = mode === "dark" || (mode === "system" && systemDark)
  const [expanded, setExpanded] = useState(false)
  const host = useRef<HTMLElement>(null)
  useEffect(() => {
    const root = host.current
    if (!root) return
    const layers = Array.from(root.querySelectorAll<SVGElement>("[data-depth]"), (node) => ({
      node,
      depth: Number(node.dataset.depth),
    }))
    const stop = parallax(root, layers)
    const visible = new IntersectionObserver((entries) => {
      root.dataset.playing = String(entries.at(-1)?.isIntersecting)
    })
    visible.observe(root)
    return () => {
      visible.disconnect()
      stop()
    }
  }, [])
  return (
    <section aria-label="Motion study" ref={host} className="motion-study" data-expanded={expanded}>
      <Landscape dark={dark} />
      <div className="study-caption">
        <div>
          <h2>Alpine valley</h2>
          <p>Move the pointer or scroll to explore the layers.</p>
        </div>
        <div className="study-controls">
          <button
            type="button"
            onClick={(e) =>
              revealTheme(e.currentTarget, () => flushSync(() => onMode(dark ? "light" : "dark")))
            }
          >
            <MotionIcon kind="theme" on={dark} />
            {dark ? "Light mode" : "Dark mode"}
          </button>
          <button
            type="button"
            onClick={() => setExpanded(!expanded)}
            aria-expanded={expanded}
            aria-label={expanded ? "Collapse scene" : "Expand scene"}
            title={expanded ? "Collapse scene" : "Expand scene"}
          >
            <MotionIcon kind="expand" on={expanded} />
          </button>
        </div>
      </div>
    </section>
  )
}
