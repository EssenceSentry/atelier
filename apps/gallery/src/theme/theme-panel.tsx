import { revealTheme } from "@atelier/theme/motion"
import { ChevronDown } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { flushSync } from "react-dom"
import { LUMEN_CHOICES, type LumenChoice, type LumenState } from "./board"
import "./toolbar-select.css"

const KEYS = Object.keys(LUMEN_CHOICES) as LumenChoice[]
const LABELS: Record<LumenChoice, string> = {
  color: "Colour",
  font: "Type",
  shape: "Shape",
  motion: "Motion",
  bg: "Backdrop",
}
const name = (option: string) => option.replace(/-/g, " ")

/**
 * One control for the theme's five choices. The trigger names the current
 * colour; the panel lists every option of every choice, so a change is one
 * press and the page behind it updates while the panel stays open.
 */
export function ThemePanel<M extends string = string>({
  value,
  onChange,
  mode,
  modes,
  onMode,
}: {
  value: LumenState
  onChange: (next: LumenState) => void
  /** Light or dark, offered inside the panel where the toolbar has no room for it. */
  mode?: M
  modes?: readonly M[]
  onMode?: (next: M) => void
}) {
  const [open, setOpen] = useState(false)
  const [end, setEnd] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const outside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      setOpen(false)
      trigger.current?.focus()
    }
    document.addEventListener("pointerdown", outside)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("pointerdown", outside)
      document.removeEventListener("keydown", onKey)
    }
  }, [open])

  const toggle = () => {
    if (!open) {
      // Open toward the side with room, so the panel never leaves the window.
      const box = trigger.current?.getBoundingClientRect()
      setEnd(!!box && box.left + 340 > window.innerWidth)
    }
    setOpen(!open)
  }

  return (
    <div
      className="toolbar-select theme-panel"
      data-open={open || undefined}
      data-end={end || undefined}
      ref={root}
    >
      <button
        type="button"
        ref={trigger}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`Theme: ${name(value.color)}`}
        onClick={toggle}
      >
        <span data-part="swatch" aria-hidden="true" />
        <span data-part="label">Theme</span>
        <span data-part="value">{name(value.color)}</span>
        <span data-part="chevron">
          <ChevronDown size={13} aria-hidden="true" />
        </span>
      </button>
      <div data-part="panel" role="dialog" aria-label="Theme">
        {modes && onMode && (
          <fieldset data-narrow="">
            <legend>Mode</legend>
            <div data-part="options">
              {modes.map((option) => (
                <button
                  type="button"
                  key={option}
                  aria-pressed={mode === option}
                  tabIndex={open ? 0 : -1}
                  onClick={(event) => {
                    if (mode !== option)
                      revealTheme(event.currentTarget, () => flushSync(() => onMode(option)))
                  }}
                >
                  {option}
                </button>
              ))}
            </div>
          </fieldset>
        )}
        {KEYS.map((key) => (
          <fieldset key={key}>
            <legend>{LABELS[key]}</legend>
            <div data-part="options">
              {LUMEN_CHOICES[key].map((option) => (
                <button
                  type="button"
                  key={option}
                  aria-pressed={value[key] === option}
                  tabIndex={open ? 0 : -1}
                  onClick={() => onChange({ ...value, [key]: option } as LumenState)}
                >
                  {name(option)}
                </button>
              ))}
            </div>
          </fieldset>
        ))}
      </div>
    </div>
  )
}
