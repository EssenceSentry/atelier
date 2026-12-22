import { createContext, useContext } from "react"
import { MONITOR_VARIANTS } from "@/screens/monitor"
import { REPORT_VARIANTS } from "@/screens/report"
import { REVIEW_VARIANTS } from "@/screens/review"
import { HUB_VIEWS } from "../hub/screen"

export const DIRECTIONS = ["lumen"] as const
// The theme's independent choices; the first of each list is its default.
export const LUMEN_CHOICES = {
  color: ["lumen", "mist", "ember", "opal", "prism"],
  font: ["grotesque", "grotesque-bold", "geist", "hanken"],
  shape: ["pill", "rounded", "crisp"],
  motion: ["fluid", "silk", "spring", "bounce", "snap", "cinematic"],
  bg: [
    "field",
    "plain",
    "contours",
    "embedding",
    "flow",
    "ridgeline",
    "network",
    "matrix",
    "regression",
    "series",
  ],
} as const
export type LumenChoice = keyof typeof LUMEN_CHOICES
export type LumenState = { [K in LumenChoice]: (typeof LUMEN_CHOICES)[K][number] }
// "system" leaves data-theme unset so the page follows the viewer's setting.
export const MODES = ["system", "light", "dark"] as const
export const SCREENS = [
  "monitor",
  "review",
  "lab",
  "report",
  "states",
  "channels",
  "hub",
  "examples",
] as const

// Screens that come in more than one layout; the first is the default.
export const VARIANTS: Partial<Record<(typeof SCREENS)[number], readonly string[]>> = {
  review: REVIEW_VARIANTS,
  monitor: MONITOR_VARIANTS,
  report: REPORT_VARIANTS,
  hub: HUB_VIEWS,
}
export type Direction = (typeof DIRECTIONS)[number]
export type Mode = (typeof MODES)[number]
export type Screen = (typeof SCREENS)[number]

export type BoardState = { direction: Direction; mode: Mode; screen: Screen; variant: string }

export const BoardContext = createContext<BoardState>({
  direction: "lumen",
  mode: "system",
  screen: "monitor",
  variant: "",
})

export const useBoard = () => useContext(BoardContext)
