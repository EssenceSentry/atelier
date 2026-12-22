import { enterOnce } from "@atelier/theme/motion"
import { Plus } from "lucide-react"
import { type ReactNode, useId, useState } from "react"

type Entry = { id: string; title: ReactNode; content: ReactNode }
type DisclosureProps = {
  title: ReactNode
  children: ReactNode
  defaultOpen?: boolean
  open?: boolean
  onOpenChange?: (value: boolean) => void
}
function Disclosure({
  title,
  children,
  defaultOpen = false,
  open,
  onOpenChange,
  variant,
}: DisclosureProps & { variant: string }) {
  const [local, set] = useState(defaultOpen)
  const id = useId()
  const expanded = open ?? local
  return (
    <div ref={enterOnce} className={`ac-disclosure ac-${variant}`}>
      <button
        type="button"
        id={`${id}-trigger`}
        aria-controls={id}
        aria-expanded={expanded}
        onClick={() => {
          if (open === undefined) set(!expanded)
          onOpenChange?.(!expanded)
        }}
      >
        <span>{title}</span>
        <Plus aria-hidden="true" size={18} />
      </button>
      <section id={id} aria-labelledby={`${id}-trigger`} className="ac-fold" inert={!expanded}>
        <div>
          <div className="ac-copy">{children}</div>
        </div>
      </section>
    </div>
  )
}
export function Accordion({
  items,
  multiple = false,
  defaultOpen = [],
  onChange,
}: {
  items: Entry[]
  multiple?: boolean
  defaultOpen?: string[]
  onChange?: (ids: string[]) => void
}) {
  const [active, set] = useState(() => (multiple ? defaultOpen : defaultOpen.slice(0, 1)))
  return (
    <div className="ac-accordion">
      {items.map((item) => (
        <Disclosure
          key={item.id}
          variant="entry"
          title={item.title}
          open={active.includes(item.id)}
          onOpenChange={(opening) => {
            const next = opening
              ? multiple
                ? [...active, item.id]
                : [item.id]
              : active.filter((v) => v !== item.id)
            set(next)
            onChange?.(next)
          }}
        >
          {item.content}
        </Disclosure>
      ))}
    </div>
  )
}
export function Collapsible(props: DisclosureProps) {
  return <Disclosure {...props} variant="collapsible" />
}
export function ExpandableCard({ summary, ...props }: DisclosureProps & { summary?: ReactNode }) {
  return (
    <Disclosure
      {...props}
      title={
        <>
          <strong>{props.title}</strong>
          {summary && <span className="ac-summary">{summary}</span>}
        </>
      }
      variant="expandable"
    />
  )
}
export function Reveal(props: DisclosureProps) {
  return <Disclosure {...props} variant="reveal" />
}
export function CollapsiblePanel(props: DisclosureProps) {
  return <Disclosure {...props} variant="panel" />
}
