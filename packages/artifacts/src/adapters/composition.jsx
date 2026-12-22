import { createElement, useEffect, useRef } from "react"
import { flushSync } from "react-dom"
import { createRoot } from "react-dom/client"
import * as composition from "../../../kit/src/blocks/composition"
import "./composition.css"

// A slot owns an isolated node, so an async widget cleanup can't clear a
// replacement that React has already installed in the same position.
function Slot({ mount }) {
  const ref = useRef(null)
  useEffect(() => {
    const host = document.createElement("div")
    ref.current.append(host)
    const owned = mount(host)
    return () => {
      host.remove()
      if (typeof owned === "function") owned()
      else owned?.destroy?.()
    }
  }, [mount])
  return <div ref={ref} className="ac-slot" />
}
const blocks = Object.freeze({ ...composition })
function block(name, props, ...children) {
  if (!Object.hasOwn(blocks, name)) throw new Error(`Unknown composition block: ${name}`)
  return createElement(blocks[name], props, ...children)
}
const slot = (mount, key) => createElement(Slot, { mount, key })
const A = globalThis.Atelier
A.register(
  "composition",
  (host, initial) => {
    const root = createRoot(host)
    const render = ({ render }) => {
      const tree = render(block, slot)
      flushSync(() => root.render(tree))
    }
    try {
      render(initial)
    } catch (error) {
      root.unmount()
      throw error
    }
    return { update: render, theme() {}, destroy: () => root.unmount() }
  },
  { block, slot, blocks }
)
