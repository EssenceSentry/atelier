import { enterOnce } from "@atelier/theme/motion"
import { CircleAlert, CircleCheck, Info, TriangleAlert } from "lucide-react"
import type { ReactNode } from "react"

type Entry = { title: string; text: ReactNode }

export function Insight({
  title,
  children,
  tone = "info",
}: {
  title: string
  children: ReactNode
  tone?: "info" | "success" | "warning" | "error"
}) {
  const Icon = { info: Info, success: CircleCheck, warning: TriangleAlert, error: CircleAlert }[
    tone
  ]
  return (
    <aside ref={enterOnce} className="at-insight" data-tone={tone}>
      <Icon aria-hidden />
      <div>
        <strong>{title}</strong>
        <p>{children}</p>
      </div>
    </aside>
  )
}
export function Steps({ items }: { items: Entry[] }) {
  return (
    <ol ref={enterOnce} className="at-steps">
      {items.map(({ title, text }) => (
        <li key={title}>
          <strong>{title}</strong>
          <p>{text}</p>
        </li>
      ))}
    </ol>
  )
}
export function Terms({ items }: { items: Entry[] }) {
  return (
    <dl ref={enterOnce} className="at-terms">
      {items.map(({ title, text }) => (
        <div key={title}>
          <dt>{title}</dt>
          <dd>{text}</dd>
        </div>
      ))}
    </dl>
  )
}
export function Detail({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details ref={enterOnce} className="at-detail">
      <summary>{title}</summary>
      <div>{children}</div>
    </details>
  )
}
export function ProcessDiagram({ items }: { items: (Entry & { figure?: ReactNode })[] }) {
  return (
    <ol className="at-process">
      {items.map(({ title, text, figure }) => (
        <li ref={enterOnce} key={title}>
          <strong>{title}</strong>
          <div className="at-process-view">{figure}</div>
          <p>{text}</p>
        </li>
      ))}
    </ol>
  )
}
export function CaptionedFigure({
  title,
  label,
  children,
  caption,
  side = false,
}: {
  /** The finding, above the chart. */
  title?: ReactNode
  label: string
  children: ReactNode
  caption: ReactNode
  /** Sets a long caption beside the chart where there is room. */
  side?: boolean
}) {
  return (
    <figure className="at-figure" data-side={side ? "" : undefined}>
      {title && <p className="at-figure-title">{title}</p>}
      <div>{children}</div>
      <figcaption ref={enterOnce}>
        <strong>{label}</strong>
        {caption}
      </figcaption>
    </figure>
  )
}
export function References({ items }: { items: (Entry & { href?: string })[] }) {
  return (
    <div className="at-references">
      {items.map(({ title, href, text }, i) => (
        <div ref={enterOnce} key={title} className="at-citation">
          <span>[{i + 1}]</span>
          <div>
            {href ? <a href={href}>{title}</a> : <strong>{title}</strong>}
            <p>{text}</p>
          </div>
        </div>
      ))}
    </div>
  )
}
