import { observeLive } from "@atelier/theme/motion"
import { ArrowDown, ArrowRight, ArrowUpRight, Box, Layers, Orbit } from "lucide-react"
import { createRoot } from "react-dom/client"
import recipes from "../../../packages/artifacts/recipes/index.json"
import "../../../packages/theme/src/bundles/lumen.css"
import "./index.css"
import "./catalog.css"
import { Cover, covers } from "./pieces/covers"
import { studies } from "./playground/study-pages"
import type { Screen } from "./theme/board"

const screens: [Screen, string, string?, string?][] = [
  ["monitor", "Run monitor"],
  ["monitor", "Run triage", "triage"],
  ["report", "Research report"],
  ["report", "Research essay", "essay"],
  ["lab", "Embedding lab", "", "dark"],
  ["review", "Review queue"],
  ["review", "Review station", "station"],
  ["review", "Focused review", "focus"],
  ["channels", "Channel evidence"],
  ["states", "Feedback states"],
  ["hub", "Dataset and model hub"],
  ["hub", "Dataset details", "dataset"],
  ["hub", "Model evaluation", "model"],
]
const families = studies
  .filter((study) => study.id !== "notebook")
  .sort((a, b) => a.name.localeCompare(b.name))
const previews = import.meta.glob<string>("./previews/*.webp", { eager: true, import: "default" })

const names: Record<string, string> = {
  explainer: "Illustrated explainer",
  composition: "Composition studio",
  "listening-report": "Listening report",
  "channel-rows": "Channel evidence",
  "linked-analysis": "Linked analysis",
  architecture: "Architecture diagrams",
  document: "Scientific document",
  geometry: "Geometry & functions",
  scientific: "Scientific charts",
  spatial: "Spatial analysis",
  sanddance: "SandDance",
  recommend: "Chart recommendations",
  "rich-data": "Rich data tables",
  sql: "SQL workbench",
  "inputs-media": "Inputs & media",
  chat: "Chat",
  neural: "Neural networks",
  "external-viewers": "External viewers",
  "plot-gallery": "Plot gallery",
  "ui-patterns": "Shared UI patterns",
  "complex-review": "Evidence review workspace",
  "architecture-explorer": "Architecture explorer",
  "visual-methods": "Visual methods lab",
  "linked-workspace": "Linked desktop workspaces",
}
const recipeBase =
  import.meta.env.MODE === "pages"
    ? "./recipes/"
    : "https://essencesentry.github.io/atelier/recipes/"
const featured = [
  ["composition", "Composition studio", "Panels, tiles, accordions and overlays"],
  ["explainer", "Illustrated explainer", "Animated figures, equations and code"],
  ["listening-report", "Listening report", "Gauges, ranked bars and daily activity"],
]
const pieces = ["gauss", "network", "compass", "hourglass", "arm", "parachute"]

/** The objects' drawing code is heavy, so it loads once the page is up. Their places wait. */
function placePieces(section: HTMLElement) {
  const rest = observeLive(document.body, ".catalog-pieces")
  const placed = import("./pieces/objects").then(({ placeObjects }) => placeObjects(section))
  return () => {
    rest()
    placed.then((clear) => clear?.())
  }
}

function Catalog() {
  return (
    <div className="catalog">
      <header className="catalog-mast">
        <span>
          <Layers aria-hidden size={23} /> Atelier
        </span>
        <nav aria-label="Gallery sections">
          <a href="#pieces">
            3D pieces <small>{covers.length + __OBJECTS__}</small>
          </a>
          <a href="#artifacts">
            Artifacts <small>{recipes.length}</small>
          </a>
          <a href="#screens">
            Screens <small>{screens.length}</small>
          </a>
          <a href="#components">
            Studies <small>{families.length}</small>
          </a>
        </nav>
        <a href="./playground.html?view=notebook">
          Open notebook <ArrowUpRight size={16} />
        </a>
      </header>
      <main>
        <div className="catalog-title">
          <div>
            <h1>Interface gallery</h1>
            <p>
              Explore the building blocks of Atelier, from a single transition to a complete
              research workspace.
            </p>
            <div className="catalog-actions">
              <a href="./index.html?s=examples&amp;m=light">
                Component showcase <ArrowRight size={18} />
              </a>
              <a href="./motion.html">
                <Orbit size={18} /> Motion playground
              </a>
              <a href="./pieces.html">
                <Box size={18} /> 3D pieces
              </a>
            </div>
          </div>
          <div className="catalog-art">
            <Cover name="swatches" />
          </div>
        </div>
        <section className="featured" aria-label="Featured artifacts">
          {featured.map(([id, name, caption]) => (
            <a href={`${recipeBase + id}.html`} key={id}>
              <div>
                <img
                  alt=""
                  width={720}
                  height={390}
                  src={previews[`./previews/feature-${id}.webp`]}
                />
              </div>
              <div className="catalog-caption">
                <h2>{name}</h2>
                <ArrowUpRight size={18} />
              </div>
              <p>{caption}</p>
            </a>
          ))}
        </section>
        <section id="pieces" className="catalog-pieces at-cell" data-tone="night" ref={placePieces}>
          <div>
            <h2>3D pieces</h2>
            <p>
              {covers.length} live covers and {__OBJECTS__} objects that move and lean toward your
              pointer.
            </p>
            <a href="./pieces.html" className="catalog-more">
              See them all <ArrowRight size={18} />
            </a>
          </div>
          <ul>
            {pieces.map((name) => (
              <li key={name}>
                <a href={`./pieces.html#${name}`} className="catalog-piece">
                  <span className="piece-place" data-object={name} />
                  {name}
                </a>
              </li>
            ))}
          </ul>
        </section>
        <section id="artifacts" className="catalog-families">
          <h2>Artifact recipes</h2>
          <ul>
            {recipes.map(({ id, families }) => (
              <li key={id}>
                <a href={`${recipeBase + id}.html`}>
                  <img
                    alt=""
                    width={112}
                    height={70}
                    loading="lazy"
                    src={previews[`./previews/recipe-${id}.webp`]}
                  />
                  <span>
                    <strong>{names[id] ?? id}</strong>
                    <small>{families.slice(0, 3).join(" · ")}</small>
                  </span>
                  <ArrowUpRight size={15} />
                </a>
              </li>
            ))}
          </ul>
        </section>
        <section id="screens" className="catalog-families">
          <h2>App screens</h2>
          <ul>
            {screens.map(([id, name, variant, mode = "light"]) => {
              const key = variant ? `${id}-${variant}` : id
              return (
                <li key={key}>
                  <a href={`./index.html?s=${id}&m=${mode}${variant ? `&v=${variant}` : ""}`}>
                    <img
                      src={previews[`./previews/${variant ? "screen-" : ""}${key}.webp`]}
                      loading="lazy"
                      alt=""
                      width={112}
                      height={70}
                    />
                    <span>
                      <strong>{name}</strong>
                      <small>{mode === "light" ? "Light" : "Dark"} mode</small>
                    </span>
                    <ArrowUpRight size={15} />
                  </a>
                </li>
              )
            })}
          </ul>
        </section>
        <section id="components" className="catalog-families">
          <h2>Component studies</h2>
          <ul>
            {families.map(({ id, name, libraries }) => (
              <li key={id}>
                <a href={`./playground.html?view=${id}`}>
                  <img
                    src={previews[`./previews/${id}.webp`]}
                    width="112"
                    height="70"
                    loading="lazy"
                    alt=""
                  />
                  <span>
                    <strong>{name}</strong>
                    <small>{libraries.slice(0, 2).join(" · ")}</small>
                  </span>
                  <ArrowUpRight aria-hidden="true" size={15} />
                </a>
              </li>
            ))}
          </ul>
        </section>
        <footer>
          <a href="#root">
            Back to top <ArrowDown size={16} />
          </a>
          <a href="https://github.com/EssenceSentry/atelier">
            View on GitHub <ArrowUpRight size={16} />
          </a>
        </footer>
      </main>
    </div>
  )
}
const root = document.getElementById("root")
document.documentElement.dataset.direction = "lumen"
if (root) createRoot(root).render(<Catalog />)
