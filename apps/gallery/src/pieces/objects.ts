import { parallax } from "@atelier/theme/motion"
import { families, scenes } from "../../../../packages/artifacts/scripts/ornaments/scenes.js"
import {
  addOrnaments,
  ornament,
  ornamentLayers,
} from "../../../../packages/artifacts/src/ornaments.js"
import "../../../../packages/artifacts/src/ornaments.css"
import { byName, words } from "./words"

const stills = byName(
  import.meta.glob<string>("../../../../packages/artifacts/ornaments/*.webp", {
    eager: true,
    import: "default",
    query: "?no-inline",
  })
)
addOrnaments(
  Object.fromEntries(
    Object.entries(scenes).map(([name, live]) => [
      name,
      { day: stills[name], night: stills[`${name}-night`], shade: stills[`${name}-shade`], live },
    ])
  )
)

/** Every object by subject, from Atelier's own list, so a new one appears by itself. */
export const subjects = Object.entries(families).map(([id, { title, scenes }]) => ({
  id,
  title,
  objects: Object.entries(scenes).map(([name, { about, moves }]) => ({
    name,
    moves,
    ...words(about),
  })),
}))

/** A ref for a section. Fills its [data-object] places when it comes near the screen, and
 * from then on the whole section turns them toward the pointer. */
export function placeObjects(section: HTMLElement | null) {
  if (!section) return
  let still = () => {}
  const near = new IntersectionObserver(
    (entries) => {
      // After a jump down the page several reports arrive at once, and the last one is true.
      if (!entries.at(-1)?.isIntersecting) return
      near.disconnect()
      const layers = [...section.querySelectorAll<HTMLElement>("[data-object]")].flatMap((place) =>
        ornamentLayers(place.appendChild(ornament(place.dataset.object ?? "", { size: "100%" })))
      )
      still = parallax(section, layers)
    },
    { rootMargin: "60% 0px" }
  )
  near.observe(section)
  return () => {
    near.disconnect()
    still()
  }
}
