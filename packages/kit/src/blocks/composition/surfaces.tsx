import { enterOnce } from "@atelier/theme/motion"
import { type ComponentProps, type CSSProperties, type ReactNode, useState } from "react"

type FrameProps = Omit<ComponentProps<"div">, "title"> & {
  title?: ReactNode
  actions?: ReactNode
  note?: ReactNode
  variant?: "plain" | "featured"
  span?: 1 | 2 | 3
}
export function PanelHeader({ title, actions, children, className = "", ...props }: FrameProps) {
  return (
    <div {...props} ref={enterOnce} className={`ac-head ${className}`}>
      {title && <strong>{title}</strong>}
      {children}
      {actions}
    </div>
  )
}

function frame(name: string, tag: "section" | "aside" | "div" = "div") {
  function Frame({
    title,
    actions,
    note,
    variant,
    span,
    children,
    className = "",
    ...attrs
  }: FrameProps) {
    const Tag = tag
    return (
      <Tag
        {...attrs}
        ref={enterOnce}
        data-variant={variant}
        data-span={span}
        className={`ac-frame ac-${name} ${className}`}
      >
        {(title || actions) && <PanelHeader title={title} actions={actions} />}
        {children}
        {note && <div className="ac-note">{note}</div>}
      </Tag>
    )
  }
  Frame.displayName = name
  return Frame
}
export const Surface = frame("surface")
export const Panel = frame("panel", "section")
export const Tile = frame("tile")
export const Inset = frame("inset")
export const SidePanel = frame("side", "aside")
export const Inspector = frame("inspector", "aside")
export const ControlPanel = frame("controls", "aside")
export const BottomPanel = frame("bottom", "section")
export const Section = frame("section", "section")
export const Chapter = frame("chapter", "section")
export const Hero = frame("hero", "section")
export const Cover = frame("cover", "section")
export const Callout = frame("callout", "aside")
export const Footnote = frame("footnote", "aside")

export function PreviewTile({ className = "", ...props }: ComponentProps<"button">) {
  return <button type="button" {...props} ref={enterOnce} className={`ac-preview ${className}`} />
}

type GroupProps = ComponentProps<"div"> & { columns?: number; compact?: boolean }
function group(name: string) {
  function Group({ className = "", columns, compact, style, ...attrs }: GroupProps) {
    return (
      <div
        {...attrs}
        ref={enterOnce}
        data-compact={compact || undefined}
        className={`ac-group ac-${name} ${className}`}
        style={{ ...style, "--ac-cols": columns } as CSSProperties}
      />
    )
  }
  Group.displayName = name
  return Group
}
export const Stack = group("stack")
export const PanelStack = group("panel-stack")
export const Row = group("row")
export const Grid = group("grid")
export const TileGrid = group("tiles")
export const BentoGrid = group("bento")
export const AnimatedList = group("list")

type Content = { children: ReactNode }
export function Workspace({
  controls,
  side,
  bottom,
  children,
}: Content & { controls?: ReactNode; side?: ReactNode; bottom?: ReactNode }) {
  return (
    <div ref={enterOnce} className="ac-workspace" data-left={!!controls} data-right={!!side}>
      {controls && <div className="ac-left">{controls}</div>}
      <div className="ac-primary">{children}</div>
      {side && <div className="ac-right">{side}</div>}
      {bottom && <div className="ac-below">{bottom}</div>}
    </div>
  )
}
export function SplitPane({
  children,
  side,
  initial = 62,
  label = "Main panel width",
}: Content & { side: ReactNode; initial?: number; label?: string }) {
  const [ratio, setRatio] = useState(Math.max(22, Math.min(78, initial)))
  return (
    <div className="ac-split-wrap">
      <div
        ref={enterOnce}
        className="ac-split"
        style={{ "--ac-ratio": `${ratio}%` } as CSSProperties}
      >
        <div>{children}</div>
        <input
          aria-label={label}
          type="range"
          min={22}
          max={78}
          value={ratio}
          aria-valuetext={`${ratio}%`}
          onChange={(e) => setRatio(+e.currentTarget.value)}
        />
        <div>{side}</div>
      </div>
    </div>
  )
}
export function Figure({ children, caption }: Content & { caption: ReactNode }) {
  return (
    <figure className="ac-figure" ref={enterOnce}>
      {children}
      <figcaption>{caption}</figcaption>
    </figure>
  )
}
export function MarginNote({ children, note }: Content & { note: ReactNode }) {
  return (
    <div className="ac-margin" ref={enterOnce}>
      <div>{children}</div>
      <aside>{note}</aside>
    </div>
  )
}
export function StickySection({ children, sticky }: Content & { sticky: ReactNode }) {
  return (
    <div ref={enterOnce} className="ac-sticky">
      <div>{sticky}</div>
      <div>{children}</div>
    </div>
  )
}
export function Spotlight({ children }: Content) {
  return (
    <div
      ref={enterOnce}
      className="ac-spot"
      onPointerMove={(e) => {
        if (e.pointerType === "touch" || matchMedia("(prefers-reduced-motion: reduce)").matches)
          return
        const el = e.currentTarget,
          r = el.getBoundingClientRect()
        el.style.setProperty("--ac-x", `${e.clientX - r.left}px`)
        el.style.setProperty("--ac-y", `${e.clientY - r.top}px`)
      }}
    >
      {children}
    </div>
  )
}
export function Comparison({
  left,
  right,
  leftLabel,
  rightLabel,
}: {
  left: ReactNode
  right: ReactNode
  leftLabel: string
  rightLabel: string
}) {
  return (
    <div className="ac-comparison" ref={enterOnce}>
      <Panel title={leftLabel}>{left}</Panel>
      <Panel title={rightLabel}>{right}</Panel>
    </div>
  )
}
export function BeforeAfter({
  before,
  after,
  beforeLabel = "Before",
  afterLabel = "After",
  initial = 50,
}: {
  before: ReactNode
  after: ReactNode
  beforeLabel?: string
  afterLabel?: string
  initial?: number
}) {
  const [value, set] = useState(Math.max(0, Math.min(initial, 100)))
  return (
    <div
      ref={enterOnce}
      className="ac-compare"
      style={{ "--ac-cut": `${value}%` } as CSSProperties}
    >
      <div>
        {after}
        <span>{afterLabel}</span>
      </div>
      <div>
        {before}
        <span>{beforeLabel}</span>
      </div>
      <i aria-hidden="true" />
      <input
        aria-label={`${beforeLabel} / ${afterLabel}`}
        type="range"
        min="0"
        max="100"
        value={value}
        aria-valuetext={`${value}% ${beforeLabel}`}
        onChange={(e) => set(+e.currentTarget.value)}
      />
    </div>
  )
}
export function Diff({
  lines,
}: {
  lines: { id: string; kind: "add" | "remove" | "context"; text: string }[]
}) {
  return (
    <pre className="ac-diff" ref={enterOnce}>
      {lines.map((l) => (
        <code key={l.id} data-kind={l.kind}>
          {l.kind === "add" ? "+ " : l.kind === "remove" ? "− " : "  "}
          {l.text}
        </code>
      ))}
    </pre>
  )
}
