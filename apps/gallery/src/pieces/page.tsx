import { observeLive, slideRow } from "@atelier/theme/motion"
import { ArrowUpRight, Layers, Search } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { createRoot } from "react-dom/client"
import { MotionIcon } from "@/blocks/motion-icon"
import { EmptyState } from "@/blocks/states"
import "../../../../packages/theme/src/bundles/lumen.css"
import "../index.css"
import "../catalog.css"
import { Cover, covers } from "./covers"
import { placeObjects, subjects } from "./objects"
import "./pieces.css"

const total = subjects.reduce((sum, { objects }) => sum + objects.length, 0)

/** Copies a piece's name and says so for a moment. Where the browser won't allow it, the
 * name is left selected instead. */
function useCopy() {
  const [copied, setCopied] = useState("")
  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(""), 1600)
    return () => clearTimeout(timer)
  }, [copied])
  const copy = async (name: string, label: Element | null) => {
    try {
      await navigator.clipboard.writeText(name)
      setCopied(name)
    } catch {
      if (label) getSelection()?.selectAllChildren(label)
    }
  }
  return { copied, copy }
}

function Name({ name, copied }: { name: string; copied: boolean }) {
  return (
    <span className="piece-name">
      <strong>{name}</strong>
      <small aria-live="polite">{copied && "Copied"}</small>
      <MotionIcon kind="copy" on={copied} />
    </span>
  )
}

function Pieces() {
  const [cover, setCover] = useState(covers[1])
  const [query, setQuery] = useState("")
  const [subject, setSubject] = useState(subjects[0].id)
  const { copied, copy } = useCopy()
  const art = useRef<HTMLDivElement>(null)
  const results = useRef<HTMLDivElement>(null)

  useEffect(() => {
    // The page is drawn after the browser looks for the address's section, so look again.
    if (location.hash) location.replace(location.hash)
    const shelves = document.querySelectorAll(".piece-shelf")
    const spy = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) if (isIntersecting) setSubject(target.id)
        // A jump back to the top leaves the last subject without reaching another.
        if (shelves[0].getBoundingClientRect().top > innerHeight * 0.35) setSubject(shelves[0].id)
      },
      { rootMargin: "-30% 0px -65%" }
    )
    for (const shelf of shelves) spy.observe(shelf)
    const rest = observeLive(document.body, ".piece-shelf")
    return () => {
      spy.disconnect()
      rest()
    }
  }, [])

  function choose(next: (typeof covers)[number]) {
    setCover(next)
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return
    art.current?.animate([{ opacity: 0, scale: 0.9, rotate: "-7deg" }, {}], {
      duration: 720,
      easing: "cubic-bezier(0.2, 0.8, 0.2, 1)",
    })
  }

  function search(text: string) {
    setQuery(text)
    // Someone far down the page would otherwise be left below the results.
    if ((results.current?.getBoundingClientRect().top ?? 0) < 0) results.current?.scrollIntoView()
  }

  const asked = query.toLowerCase().split(/\s+/).filter(Boolean)
  const shelves = subjects.map(({ objects, ...shelf }) => ({
    ...shelf,
    objects: objects.map((object) => {
      const { name, shows, suits, moves } = object
      const text = `${name} ${shows} ${suits} ${moves} ${shelf.title}`.toLowerCase()
      return { ...object, found: asked.every((word) => text.includes(word)) }
    }),
  }))
  const found = shelves.flatMap(({ objects }) => objects.filter((object) => object.found)).length

  return (
    <div className="catalog pieces">
      <header className="catalog-mast">
        <a href="./gallery.html" className="pieces-brand">
          <span>
            <Layers aria-hidden size={23} /> Atelier
          </span>
        </a>
        <a href="./gallery.html">
          Interface gallery <ArrowUpRight size={16} />
        </a>
      </header>
      <main>
        <div className="catalog-title">
          <div>
            <h1>3D pieces</h1>
            <p>
              {covers.length} live covers and {total} objects for any Atelier page. Each moves in
              its own way and leans toward your pointer. Click one to copy its name for your agent.
            </p>
            <button
              type="button"
              className="cover-now"
              onClick={(event) =>
                copy(cover.name, event.currentTarget.querySelector(".piece-name strong"))
              }
            >
              <Name name={cover.name} copied={copied === cover.name} />
              <span className="piece-suits">{cover.suits}</span>
            </button>
          </div>
          <div className="catalog-art" ref={art}>
            <Cover name={cover.name} />
          </div>
        </div>
        <ul className="cover-row" aria-label="Live covers" ref={slideRow}>
          {covers.map((item) => (
            <li key={item.name}>
              <button
                type="button"
                aria-current={item === cover || undefined}
                onClick={() => choose(item)}
              >
                <img src={item.still} alt={item.shows} width={840} height={840} />
                {item.name}
              </button>
            </li>
          ))}
        </ul>
        <div className="piece-bar">
          <label>
            <Search aria-hidden size={17} />
            <input
              type="search"
              value={query}
              placeholder="Try “forecast”"
              aria-label="Search the objects"
              onChange={(event) => search(event.target.value)}
            />
          </label>
          <nav aria-label="Subjects" ref={slideRow}>
            {shelves.map(({ id, objects }) => (
              <a
                key={id}
                href={`#${id}`}
                aria-current={id === subject || undefined}
                data-empty={!objects.some((object) => object.found) || undefined}
                // A subject without a match is hidden, so going there ends the search.
                onClick={() => objects.some((object) => object.found) || setQuery("")}
              >
                {id}
              </a>
            ))}
          </nav>
        </div>
        <div className="piece-results" ref={results}>
          {shelves.map(({ id, title, objects }) => (
            <section
              key={id}
              id={id}
              // The class is how an object finds the section that turns it.
              className="piece-shelf at-cell"
              hidden={!objects.some((object) => object.found)}
              ref={placeObjects}
            >
              <h2>{title}</h2>
              <ul>
                {objects.map(({ name, shows, suits, found }) => (
                  <li key={name} id={name} hidden={!found}>
                    <button
                      type="button"
                      onClick={(event) =>
                        copy(name, event.currentTarget.querySelector(".piece-name strong"))
                      }
                    >
                      <span
                        className="piece-place"
                        data-object={name}
                        role="img"
                        aria-label={shows}
                      />
                      <Name name={name} copied={copied === name} />
                      <span className="piece-suits">{suits}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          {!found && (
            <EmptyState icon={<Search />} title={`No objects match “${query.trim()}”`}>
              Try the subject of your section, such as threshold, approval or growth.
            </EmptyState>
          )}
        </div>
        <footer>
          <a href="./gallery.html">Interface gallery</a>
          <a href="https://github.com/EssenceSentry/atelier">
            View on GitHub <ArrowUpRight size={16} />
          </a>
        </footer>
      </main>
    </div>
  )
}

document.documentElement.dataset.direction = "lumen"
const root = document.getElementById("root")
if (root) createRoot(root).render(<Pieces />)
