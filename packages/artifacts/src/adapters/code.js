import hljs from "highlight.js/lib/common"
import { editor, updateEditor } from "./code-editor"

const A = globalThis.Atelier
A.register("editor", (host, options) => {
  const view = editor(host, options)
  return {
    update: (next) => updateEditor(view, next),
    theme() {},
    destroy: () => view.destroy(),
    api: {
      view,
      get source() {
        return view.state.doc.toString()
      },
    },
  }
})

// The family name is also the natural widget name for a read-only code example.
A.register("code", (host, options, ctx) => {
  const frame = ctx.element("div", "at-snippet")
  const header = ctx.element("header")
  const title = ctx.element("span")
  header.append(title)
  let reset
  const icon = A.motionIcon("copy")
  const label = ctx.element("span", "", "Copy code")
  const copy = ctx.button(
    "Copy code",
    async () => {
      if (!navigator.clipboard?.writeText)
        throw new Error("Clipboard unavailable. Select the code to copy it.")
      await navigator.clipboard.writeText(current.source)
      clearTimeout(reset)
      icon.set(true)
      label.textContent = "Copied"
      reset = setTimeout(() => {
        icon.set(false)
        label.textContent = "Copy code"
      }, 1600)
    },
    header,
    { variant: "ghost" }
  )
  copy.replaceChildren(icon.svg, label)
  copy.classList.add("at-copy")
  copy.setAttribute("aria-live", "polite")
  const pre = ctx.element("pre", "at-code-block")
  const code = ctx.element("code")
  pre.append(code)
  frame.append(header, pre)
  host.append(frame)
  let current
  const render = (next) => {
    current = next
    title.textContent = next.title || next.language || "Code"
    if (next.language && hljs.getLanguage(next.language))
      code.innerHTML = hljs.highlight(next.source, { language: next.language }).value
    else code.textContent = next.source
  }
  render(options)
  return {
    update: render,
    destroy: () => clearTimeout(reset),
    theme() {},
    api: {
      get source() {
        return current.source
      },
    },
  }
})
