import { revealTheme } from "@atelier/theme/motion"
import { Check, ChevronDown } from "lucide-react"
import { type KeyboardEvent, useEffect, useLayoutEffect, useRef, useState } from "react"
import { flushSync } from "react-dom"
import { MotionIcon } from "@/blocks/motion-icon"
import "./toolbar-select.css"

/**
 * The gallery toolbar's dropdown: the label sits inside the trigger so a
 * control is never unnamed, the list opens from the trigger, a highlight
 * glides between options and a tick marks the current one.
 */
export function ToolbarSelect<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: readonly T[]
  value: T
  onChange: (value: T) => void
}) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [end, setEnd] = useState(false)
  const [highlight, setHighlight] = useState({ y: 0, height: 0 })
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const outside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener("pointerdown", outside)
    return () => document.removeEventListener("pointerdown", outside)
  }, [open])

  useLayoutEffect(() => {
    const option = list.current?.querySelectorAll<HTMLElement>("[role=option]")[active]
    if (open && option) setHighlight({ y: option.offsetTop, height: option.offsetHeight })
  }, [open, active])

  const toggle = () => {
    if (!open) {
      setActive(Math.max(0, options.indexOf(value)))
      // Open toward the side with room, so the list never leaves the window.
      const box = trigger.current?.getBoundingClientRect()
      setEnd(!!box && box.left + 208 > window.innerWidth)
    }
    setOpen(!open)
  }
  const choose = (next: T) => {
    setOpen(false)
    trigger.current?.focus()
    if (label === "Mode" && trigger.current && value !== next) {
      revealTheme(trigger.current, () => flushSync(() => onChange(next)))
    } else onChange(next)
  }
  const keys = (event: KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key]
    if (!open) {
      if (step) {
        event.preventDefault()
        toggle()
      }
      return
    }
    if (step) {
      event.preventDefault()
      setActive((active + step + options.length) % options.length)
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault()
      choose(options[active])
    } else if (event.key === "Escape" || event.key === "Tab") {
      setOpen(false)
    }
  }
  const name = (option: string) => option.replace(/-/g, " ")

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: keys pressed on the trigger or an option arrive here.
    <div
      className="toolbar-select"
      data-open={open || undefined}
      data-end={end || undefined}
      ref={root}
      onKeyDown={keys}
    >
      <button
        type="button"
        ref={trigger}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${label}: ${name(value)}`}
        onClick={toggle}
      >
        {label === "Mode" && value !== "system" ? (
          <MotionIcon kind="theme" on={value === "dark"} />
        ) : (
          <span data-part="label">{label}</span>
        )}
        <span data-part="value">{name(value)}</span>
        <span data-part="chevron">
          <ChevronDown size={13} aria-hidden="true" />
        </span>
      </button>
      <div data-part="list" role="listbox" aria-label={label} ref={list}>
        <div
          data-part="highlight"
          aria-hidden="true"
          style={{ transform: `translateY(${highlight.y}px)`, height: highlight.height }}
        />
        {options.map((option, index) => (
          <button
            type="button"
            role="option"
            aria-selected={option === value}
            tabIndex={-1}
            key={option}
            onPointerMove={() => setActive(index)}
            onClick={() => choose(option)}
          >
            <span>{name(option)}</span>
            <Check size={14} aria-hidden="true" />
          </button>
        ))}
      </div>
    </div>
  )
}
