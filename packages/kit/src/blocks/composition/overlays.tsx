import { X } from "lucide-react"
import { type ReactNode, useCallback, useEffect, useId, useRef } from "react"

type Overlay = {
  trigger: ReactNode
  title: string
  children: ReactNode
  onOpenChange?: (open: boolean) => void
}
function Modal({ trigger, title, children, onOpenChange, kind }: Overlay & { kind: string }) {
  const id = useId()
  const dialog = useRef<HTMLDialogElement>(null)
  return (
    <div className="ac-anchor">
      <button
        className="ac-trigger"
        type="button"
        aria-haspopup="dialog"
        onClick={() => {
          dialog.current?.showModal()
          onOpenChange?.(true)
        }}
      >
        {trigger}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={id}
        className={`ac-modal ac-${kind}`}
        onClose={() => onOpenChange?.(false)}
        onPointerUp={(e) => {
          if (e.target !== e.currentTarget) return
          const b = e.currentTarget.getBoundingClientRect()
          if (
            e.clientY < b.top ||
            e.clientY > b.bottom ||
            e.clientX < b.left ||
            e.clientX > b.right
          )
            e.currentTarget.close()
        }}
      >
        <div className="ac-head">
          <strong id={id}>{title}</strong>
          <button
            type="button"
            className="ac-close"
            aria-label="Close"
            onClick={() => dialog.current?.close()}
          >
            <X size={18} />
          </button>
        </div>
        <div className="ac-body">{children}</div>
      </dialog>
    </div>
  )
}
export function Dialog(props: Overlay) {
  return <Modal {...props} kind="dialog" />
}
export function Drawer(props: Overlay) {
  return <Modal {...props} kind="drawer" />
}
export function Lightbox(props: Overlay) {
  return <Modal {...props} kind="lightbox" />
}

function Floating({ trigger, title, children, onOpenChange, hover }: Overlay & { hover: boolean }) {
  const id = useId(),
    button = useRef<HTMLButtonElement>(null),
    card = useRef<HTMLDivElement>(null)
  const timer = useRef(0)
  const clear = useCallback(() => clearTimeout(timer.current), [])
  const position = useCallback(() => {
    const panel = card.current,
      anchor = button.current
    if (!panel || !anchor || !panel.matches(":popover-open")) return
    const rect = anchor.getBoundingClientRect()
    const top =
      rect.bottom + 8 + panel.offsetHeight <= innerHeight
        ? rect.bottom + 8
        : rect.top - panel.offsetHeight - 8
    panel.style.top = `${Math.max(8, Math.min(top, innerHeight - panel.offsetHeight - 8))}px`
    panel.style.left = `${Math.max(8, Math.min(rect.left, innerWidth - panel.offsetWidth - 8))}px`
  }, [])
  useEffect(() => {
    const el = card.current
    if (!el) return
    const resize = new ResizeObserver(position)
    resize.observe(el)
    function toggle() {
      if (el?.matches(":popover-open")) {
        window.addEventListener("scroll", position, true)
        window.addEventListener("resize", position)
        position()
      } else stop()
    }
    function stop() {
      window.removeEventListener("scroll", position, true)
      window.removeEventListener("resize", position)
    }
    el.addEventListener("toggle", toggle)
    return () => {
      el.removeEventListener("toggle", toggle)
      clear()
      stop()
      resize.disconnect()
    }
  }, [clear, position])
  return (
    <div
      className="ac-anchor"
      onPointerEnter={(e) => {
        if (!hover || e.pointerType === "touch") return
        clear()
        timer.current = window.setTimeout(() => {
          card.current?.showPopover()
          position()
        }, 145)
      }}
      onPointerLeave={() => {
        if (!hover) return
        clear()
        timer.current = window.setTimeout(() => {
          if (!card.current?.contains(document.activeElement)) card.current?.hidePopover()
        }, 200)
      }}
    >
      <button type="button" className="ac-trigger" popoverTarget={id} ref={button} onClick={clear}>
        {trigger}
      </button>
      <section
        id={id}
        aria-label={title}
        ref={card}
        popover="auto"
        onToggle={(e) => onOpenChange?.(e.newState === "open")}
        className={`ac-popup ${hover ? "ac-hovercard" : "ac-popover"}`}
      >
        <strong>{title}</strong>
        {children}
      </section>
    </div>
  )
}
export function Popover(props: Overlay) {
  return <Floating {...props} hover={false} />
}
export function HoverCard(props: Overlay) {
  return <Floating {...props} hover />
}
