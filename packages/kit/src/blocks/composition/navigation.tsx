import { enterOnce } from "@atelier/theme/motion"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { type ReactNode, useEffect, useId, useRef, useState } from "react"
import { Tabs as Root, TabsContent, TabsList, TabsTrigger } from "../../components/ui/tabs"

type Item = { id: string; title: ReactNode; content: ReactNode }
type Selection = {
  items: Item[]
  label: string
  value?: string
  defaultValue?: string
  onChange?: (id: string) => void
}
function useSelection({ items, value, defaultValue, onChange }: Selection) {
  const [local, set] = useState(defaultValue)
  const index = Math.max(
    0,
    items.findIndex((t) => t.id === (value ?? local))
  )
  function select(i: number) {
    const id = items[i]?.id
    if (id === undefined || i === index) return
    if (value === undefined) set(id)
    onChange?.(id)
  }
  return { index, select }
}
function Switcher({ kind, ...props }: Selection & { kind: string }) {
  const { index, select } = useSelection(props)
  const { items, label } = props
  if (!items.length) return null
  return (
    <Root
      className={`ac-switcher ac-${kind}`}
      value={items[index].id}
      orientation={kind === "master" ? "vertical" : "horizontal"}
      onValueChange={(id) => select(items.findIndex((t) => t.id === id))}
    >
      <TabsList aria-label={label} variant={kind === "tabs" ? "line" : "default"}>
        {items.map((t, i) => (
          <TabsTrigger key={t.id} value={t.id}>
            {kind === "stepper" && <span data-done={i < index}>{i + 1}</span>}
            {t.title}
          </TabsTrigger>
        ))}
      </TabsList>
      <div className="ac-panes">
        {items.map((t) => (
          <TabsContent keepMounted value={t.id} key={t.id}>
            {t.content}
          </TabsContent>
        ))}
      </div>
      {kind === "stepper" && <Pager index={index} select={select} count={items.length} />}
    </Root>
  )
}
export function Tabs(props: Selection) {
  return <Switcher {...props} kind="tabs" />
}
export function Stepper(props: Selection) {
  return <Switcher {...props} kind="stepper" />
}
export function MasterDetail(props: Selection) {
  return <Switcher {...props} kind="master" />
}
export function SegmentedControl({
  items,
  label,
  ...rest
}: Omit<Selection, "items"> & { items: Omit<Item, "content">[] }) {
  const id = useId()
  const { index, select } = useSelection({
    ...rest,
    label,
    items: items.map((i) => ({ ...i, content: null })),
  })
  if (!items.length) return null
  return (
    <div role="radiogroup" aria-label={label} className="ac-segment" ref={enterOnce}>
      <i
        aria-hidden="true"
        style={{
          width: `calc((100% - 8px) / ${items.length})`,
          transform: `translateX(${index * 100}%)`,
        }}
      />
      {items.map((item, i) => (
        <label key={item.id}>
          <input
            type="radio"
            name={id}
            value={item.id}
            checked={i === index}
            onChange={() => select(i)}
          />
          <span>{item.title}</span>
        </label>
      ))}
    </div>
  )
}

function Pager({
  index,
  select,
  count,
}: {
  index: number
  select: (i: number) => void
  count: number
}) {
  return (
    <div className="ac-pager">
      <button
        type="button"
        disabled={index === 0}
        aria-label="Previous"
        onClick={() => select(index - 1)}
      >
        <ChevronLeft size={18} />
      </button>
      <span aria-live="polite">
        {index + 1} / {count}
      </span>
      <button
        type="button"
        disabled={index === count - 1}
        aria-label="Next"
        onClick={() => select(index + 1)}
      >
        <ChevronRight size={18} />
      </button>
    </div>
  )
}
export function Carousel(props: Selection) {
  const { index, select } = useSelection(props)
  const touch = useRef<number | null>(null)
  if (!props.items.length) return null
  return (
    <section
      ref={enterOnce}
      className="ac-carousel"
      aria-roledescription="carousel"
      aria-label={props.label}
    >
      <div
        className="ac-window"
        onTouchStart={(e) => {
          touch.current = e.touches[0].clientX
        }}
        onTouchEnd={(e) => {
          if (touch.current === null) return
          const dx = e.changedTouches[0].clientX - touch.current
          if (Math.abs(dx) > 56) select(index + (dx < 0 ? 1 : -1))
          touch.current = null
        }}
      >
        <div style={{ transform: `translateX(${-100 * index}%)` }}>
          {props.items.map((t, i) => (
            <div key={t.id} inert={i !== index}>
              <strong>{t.title}</strong>
              {t.content}
            </div>
          ))}
        </div>
      </div>
      <Pager count={props.items.length} index={index} select={select} />
    </section>
  )
}
export function Timeline({ items }: { items: Item[] }) {
  return (
    <ol className="ac-timeline">
      {items.map((t) => (
        <li key={t.id} ref={enterOnce}>
          <strong>{t.title}</strong>
          <div>{t.content}</div>
        </li>
      ))}
    </ol>
  )
}

export function Scrollytelling({
  items,
  label,
}: {
  items: (Item & { visual: ReactNode })[]
  label: string
}) {
  const root = useRef<HTMLElement>(null)
  const [active, set] = useState(0)
  useEffect(() => {
    const host = root.current
    if (!host) return
    let frame = 0
    const sync = () => {
      frame = 0
      const center = window.innerHeight * 0.5
      let best = Infinity,
        next = 0
      host.querySelectorAll<HTMLElement>(":scope > .ac-scenes > article").forEach((el, i) => {
        const box = el.getBoundingClientRect(),
          distance = Math.abs(box.top + box.height / 2 - center)
        if (distance < best) {
          best = distance
          next = i
        }
      })
      set(next)
    }
    const request = () => {
      if (!frame) frame = requestAnimationFrame(sync)
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.at(-1)?.isIntersecting) {
        window.addEventListener("scroll", request, true)
        request()
      } else window.removeEventListener("scroll", request, true)
    })
    observer.observe(host)
    window.addEventListener("resize", request)
    return () => {
      observer.disconnect()
      window.removeEventListener("scroll", request, true)
      window.removeEventListener("resize", request)
      cancelAnimationFrame(frame)
    }
  }, [])
  return (
    <section aria-label={label} ref={root} className="ac-story">
      <div className="ac-stage">
        {items.map((t, i) => (
          <div key={t.id} inert={i !== active} data-current={i === active}>
            {t.visual}
          </div>
        ))}
      </div>
      <div className="ac-scenes">
        {items.map((t, i) => (
          <article key={t.id} data-current={i === active}>
            <strong>{t.title}</strong>
            {t.content}
          </article>
        ))}
      </div>
    </section>
  )
}
