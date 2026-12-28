import * as React from "react"
import { scenes } from "../../../../packages/artifacts/src/scenes.js"
import { createPageArt } from "../../../../skills/atelier-artifacts/assets/page-art.js"
import "../../../../skills/atelier-artifacts/assets/page-art.css"
import { byName, words } from "./words"

const stills = byName(
  import.meta.glob<string>("../../../../packages/artifacts/scenes/*.webp", {
    eager: true,
    import: "default",
    query: "?no-inline",
  })
)
export const covers = Object.entries(scenes).map(([name, { about }]) => ({
  name,
  still: stills[name],
  ...words(about),
}))

const Art = createPageArt(React)

/** A live cover scene by name. It keeps its canvas when the name changes, since a browser
 * only allows a few. */
export const Cover = ({ name }: { name: string }) => (
  <Art scene={scenes[name]} poster={stills[name]} />
)
