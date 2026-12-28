import { slideRow } from "@atelier/theme/motion"
import hljs from "highlight.js/lib/core"
import javascript from "highlight.js/lib/languages/javascript"
import json from "highlight.js/lib/languages/json"
import python from "highlight.js/lib/languages/python"
import katex from "katex"
import { createElement, Fragment, type ReactNode, useEffect, useId, useState } from "react"
import { MotionIcon } from "../../../kit/src/blocks/motion-icon"
import type { MystNode as Node } from "./myst-worker"
import { type Description, readingRuns, readTable } from "./runs"
import "katex/dist/katex.min.css"

hljs.registerLanguage("python", python)
hljs.registerLanguage("javascript", javascript)
hljs.registerLanguage("json", json)

const plain = (node: Node): string => node.value ?? node.children?.map(plain).join("") ?? ""
const slug = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-|-$/g, "")
/** Every item opens with a bold phrase, so the list reads as findings. */
const isFindings = (node: Node) =>
  node.type === "list" &&
  (node.children?.length ?? 0) > 1 &&
  node.children?.every((item) => {
    const first = item.children?.[0]
    return (first?.type === "paragraph" ? first.children?.[0] : first)?.type === "strong"
  })
/** A formula on a line of its own is display math, even in inline delimiters. */
const isFormula = (node: Node) => {
  const [first, ...rest] = node.children?.filter((child) => plain(child).trim()) ?? []
  return node.type === "paragraph" && !rest.length && first?.type === "inlineMath"
}
/** Admonitions, figures, code, tables and main headings end a run of text. */
function describe(node: Node): Description {
  const size = plain(node).length
  if (isFormula(node)) return { kind: "wide", size }
  if (node.type === "mystTarget") return { kind: "text", size: 0 }
  if (node.type === "heading") return { kind: (node.depth ?? 2) > 2 ? "heading" : "title", size }
  if (!["paragraph", "list", "blockquote", "definitionList"].includes(node.type) || !size)
    return { kind: "wide", size }
  const solo = isFindings(node)
    ? "findings"
    : ({ paragraph: "paragraph", blockquote: "quote" } as const)[node.type as "paragraph"]
  return { kind: "text", size, solo }
}
const safeUrl = (value = "") => (/^(https?:|mailto:|#|\/|\.\/|\.\.\/)/i.test(value) ? value : "#")
function CodeBlock({ value = "", lang = "" }: { value?: string; lang?: string }) {
  const [copied, setCopied] = useState(false)
  const [failure, setFailure] = useState(false)
  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), 1600)
    return () => clearTimeout(timer)
  }, [copied])
  return (
    <div className="myst-code">
      <div>
        <span>{lang || "Text"}</span>
        <button
          type="button"
          className="at-button at-copy"
          aria-live="polite"
          onClick={() => {
            void navigator.clipboard
              .writeText(value)
              .then(() => {
                setCopied(true)
                setFailure(false)
              })
              .catch(() => setFailure(true))
          }}
        >
          <MotionIcon kind="copy" on={copied} />
          {copied ? "Copied" : failure ? "Copy failed" : "Copy code"}
        </button>
      </div>
      <pre>
        {hljs.getLanguage(lang) ? (
          <code
            // biome-ignore lint/security/noDangerouslySetInnerHtml: highlight.js escapes source before adding span markup.
            dangerouslySetInnerHTML={{ __html: hljs.highlight(value, { language: lang }).value }}
          />
        ) : (
          <code>{value}</code>
        )}
      </pre>
    </div>
  )
}
function MathNode({
  value = "",
  block,
  label,
  number,
}: {
  value?: string
  block: boolean
  label?: string
  number?: string
}) {
  const markup = katex.renderToString(value, {
    displayMode: block,
    throwOnError: false,
    trust: false,
    strict: "ignore",
  })
  // KaTeX creates the markup with trust disabled; source HTML is never injected.
  return block ? (
    <div className="myst-equation" id={label}>
      {/* biome-ignore lint/security/noDangerouslySetInnerHtml: Only KaTeX's trusted renderer output is inserted, with trust disabled. */}
      <div dangerouslySetInnerHTML={{ __html: markup }} />
      {number && (
        <a href={`#${label}`} aria-label={`Equation ${number}`}>
          {number}
        </a>
      )}
    </div>
  ) : (
    // biome-ignore lint/security/noDangerouslySetInnerHtml: Only KaTeX's trusted renderer output is inserted, with trust disabled.
    <span dangerouslySetInnerHTML={{ __html: markup }} />
  )
}
function Tabs({ node, render }: { node: Node; render: (node: Node, key: string) => ReactNode }) {
  const [active, setActive] = useState(0)
  const uid = useId()
  const tabs = (node.children ?? [])
    .map((child) => (child.type === "mystDirective" ? child.children?.[0] : child))
    .filter((child): child is Node => !!child)
  return (
    <div className="myst-tabs">
      <div role="tablist" aria-label="Document alternatives" ref={slideRow}>
        {tabs.map((tab, i) => (
          <button
            type="button"
            role="tab"
            key={tab.title ?? i}
            id={`${uid}-tab-${i}`}
            aria-controls={`${uid}-panel-${i}`}
            aria-selected={active === i}
            tabIndex={active === i ? 0 : -1}
            onClick={() => setActive(i)}
            onKeyDown={(event) => {
              let next = active
              if (event.key === "ArrowRight") next = (active + 1) % tabs.length
              else if (event.key === "ArrowLeft") next = (active + tabs.length - 1) % tabs.length
              else if (event.key === "Home") next = 0
              else if (event.key === "End") next = tabs.length - 1
              else return
              event.preventDefault()
              setActive(next)
              event.currentTarget.parentElement?.querySelectorAll("button")[next]?.focus()
            }}
          >
            {tab.title ?? `Tab ${i + 1}`}
          </button>
        ))}
      </div>
      {tabs.map((tab, i) => (
        <section
          key={tab.title ?? i}
          role="tabpanel"
          id={`${uid}-panel-${i}`}
          aria-labelledby={`${uid}-tab-${i}`}
          hidden={active !== i}
        >
          {tab.children?.map((child, k) => render(child, `tab-${i}-${k}`))}
        </section>
      ))}
    </div>
  )
}
export function Document({
  tree,
  labels,
  references = {},
}: {
  tree: Node
  labels: Map<string, string>
  references?: Record<string, { label: string; title: string; note?: string }>
}) {
  const render = (node: Node, key: string): ReactNode => {
    const children = node.children?.map((child, i) => render(child, `${key}-${i}`))
    const label = node.identifier ?? node.label
    const props = { ...(label ? { id: label } : {}) }
    switch (node.type) {
      case "root":
      case "mystRole":
      case "tabItem":
        return <Fragment key={key}>{children}</Fragment>
      case "mystDirective":
        return node.children?.length ? (
          <Fragment key={key}>{children}</Fragment>
        ) : (
          <aside className="myst-unsupported" key={key}>
            <strong>Unsupported directive: {node.name}</strong>
            <pre>{node.value}</pre>
          </aside>
        )
      case "mystTarget":
        return <span className="myst-target" key={key} {...props} />
      case "heading":
        return createElement(
          `h${Math.min(6, Math.max(1, node.depth ?? 2))}`,
          { ...props, key, id: label ?? slug(plain(node)) },
          children
        )
      case "paragraph":
        return (
          <p key={key} {...props}>
            {children}
          </p>
        )
      case "text":
        return node.value
      case "strong":
        return (
          <strong key={key} {...props}>
            {children}
          </strong>
        )
      case "emphasis":
        return (
          <em key={key} {...props}>
            {children}
          </em>
        )
      case "delete":
        return (
          <del key={key} {...props}>
            {children}
          </del>
        )
      case "inlineCode":
        return (
          <code key={key} {...props}>
            {node.value}
          </code>
        )
      case "code":
        return <CodeBlock key={key} value={node.value} lang={node.lang} />
      case "inlineMath":
        return <MathNode key={key} value={node.value} block={false} />
      case "math":
        return (
          <MathNode
            key={key}
            value={node.value}
            label={label}
            block
            number={label ? labels.get(label) : undefined}
          />
        )
      case "blockquote":
        return (
          <blockquote key={key} {...props}>
            {children}
          </blockquote>
        )
      case "list":
        return node.ordered ? (
          <ol
            key={key}
            {...props}
            start={node.start}
            data-findings={isFindings(node) ? "" : undefined}
          >
            {children}
          </ol>
        ) : (
          <ul key={key} {...props} data-findings={isFindings(node) ? "" : undefined}>
            {children}
          </ul>
        )
      case "listItem":
        return (
          <li key={key} {...props}>
            {typeof node.checked === "boolean" && (
              <input
                type="checkbox"
                aria-label={plain(node)}
                checked={node.checked}
                readOnly
                disabled
              />
            )}
            {children}
          </li>
        )
      case "link":
        return (
          <a key={key} {...props} href={safeUrl(node.url)}>
            {children}
          </a>
        )
      case "crossReference":
        return label && labels.has(label) ? (
          <a key={key} href={`#${label}`}>
            {children?.length ? children : labels.get(label)}
          </a>
        ) : (
          <span className="myst-unresolved" key={key}>
            Unresolved reference: {label}
          </span>
        )
      case "citeGroup":
        return (
          <span key={key}>
            {node.kind === "parenthetical" ? "(" : ""}
            {children}
            {node.kind === "parenthetical" ? ")" : ""}
          </span>
        )
      case "cite":
        return (
          <a key={key} href={`#cite-${label}`}>
            {references[label ?? ""]?.label ?? `Unresolved citation: ${label}`}
          </a>
        )
      case "admonition":
      case "proof":
        return (
          <aside className={`myst-admonition ${node.kind ?? "note"}`} key={key} {...props}>
            {node.type === "proof" && (
              <span className="eyebrow">{labels.get(label ?? "") ?? node.kind}</span>
            )}
            {children}
          </aside>
        )
      case "admonitionTitle":
        return (
          <strong className="myst-admonition-title" key={key} {...props}>
            {children}
          </strong>
        )
      case "details":
        return (
          <details className="myst-details at-detail" key={key} {...props}>
            {children}
          </details>
        )
      case "summary":
        return (
          <summary key={key} {...props}>
            {children}
          </summary>
        )
      case "tabSet":
        return <Tabs key={key} node={node} render={render} />
      case "definitionList":
        return (
          <dl key={key} {...props}>
            {children}
          </dl>
        )
      case "definitionTerm":
        return (
          <dt key={key} {...props}>
            {children}
          </dt>
        )
      case "definitionDescription":
        return (
          <dd key={key} {...props}>
            {children}
          </dd>
        )
      case "table": {
        const rows = (node.children ?? []).map((row) => row.children ?? [])
        const { labels, numeric, highlight, stack } = readTable(
          rows.map((row) =>
            row.map((cell) => ({
              text: plain(cell),
              bold: cell.children?.[0]?.type === "strong",
            }))
          )
        )
        const cells = (row: Node[], Tag: "th" | "td") =>
          row.map((cell, i) => (
            <Tag
              key={`${key}-${labels[i]}`}
              data-numeric={numeric.includes(i) || undefined}
              data-label={Tag === "td" ? labels[i] : undefined}
            >
              {cell.children?.map((child, j) => render(child, `${key}-${labels[i]}-${j}`))}
            </Tag>
          ))
        const [head = [], ...body] = rows
        return (
          <div className="at-prose-table" key={key}>
            <table data-stack={stack || undefined}>
              <thead>
                <tr>{cells(head, "th")}</tr>
              </thead>
              <tbody>
                {body.map((row, i) => (
                  <tr
                    key={`${key}-${row.map(plain).join("|")}`}
                    data-highlight={highlight.includes(i) ? "" : undefined}
                  >
                    {cells(row, "td")}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      }
      case "thematicBreak":
        return <hr key={key} />
      case "break":
        return <br key={key} />
      case "html":
        return <CodeBlock key={key} value={node.value} lang="HTML source" />
      default:
        return node.children?.length ? (
          <Fragment key={key}>{children}</Fragment>
        ) : node.value ? (
          <span key={key}>{node.value}</span>
        ) : null
    }
  }
  return (
    <article className="at-prose myst-document">
      {readingRuns(tree.children ?? [], describe).map(({ blocks, layout }, index) => {
        const id = `document-${index}`
        const content = blocks.map((block: Node, i: number) => render(block, `${id}-${i}`))
        return layout === "wide" ? (
          content
        ) : (
          <div className="at-run" data-layout={layout} key={id}>
            {content}
          </div>
        )
      })}
      {Object.keys(references).length > 0 && (
        <section className="myst-references">
          <h2>References</h2>
          {Object.entries(references).map(([id, reference]) => (
            <div id={`cite-${id}`} key={id}>
              <strong>
                {reference.label}. {reference.title}.
              </strong>
              <p>{reference.note}</p>
            </div>
          ))}
        </section>
      )}
    </article>
  )
}
