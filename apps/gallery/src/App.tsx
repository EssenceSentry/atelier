import { useEffect, useLayoutEffect, useState } from "react"
import { Backdrop } from "@/blocks/backdrop"
import { BrandMark } from "@/blocks/primitives"
import { TooltipProvider } from "@/components/ui/tooltip"
import { BACKDROP_KINDS, type BackdropKind } from "@/lib/backdrops"
import "./gallery-toolbar.css"
import { LabScreen } from "@/screens/lab"
import { MonitorScreen } from "@/screens/monitor"
import { ReportScreen } from "@/screens/report"
import { REVIEW_VARIANTS, ReviewScreen, type ReviewVariant } from "@/screens/review"
import { ChannelRowsScreen } from "./channel-rows/screen"
import { HUB_VIEWS, HubScreen, type HubView } from "./hub/screen"
import { Showcase } from "./showcase"
import { StatesScreen } from "./states"
import {
  BoardContext,
  type BoardState,
  DIRECTIONS,
  type Direction,
  LUMEN_CHOICES,
  type LumenChoice,
  type LumenState,
  MODES,
  SCREENS,
  VARIANTS,
} from "./theme/board"
import { ThemePanel } from "./theme/theme-panel"
import { ToolbarSelect } from "./theme/toolbar-select"

const LUMEN_KEYS = Object.keys(LUMEN_CHOICES) as LumenChoice[]

const screens = {
  monitor: MonitorScreen,
  review: ReviewScreen,
  lab: LabScreen,
  report: ReportScreen,
  states: StatesScreen,
  channels: ChannelRowsScreen,
  hub: HubScreen,
}

// Only a build with every direction can switch between them.
const BOARD = __THEME__ === "all"

function readLumen(): LumenState {
  const q = new URLSearchParams(location.search)
  const state = {} as Record<LumenChoice, string>
  for (const key of LUMEN_KEYS) {
    const options: readonly string[] = LUMEN_CHOICES[key]
    const value = q.get(key) ?? ""
    state[key] = options.includes(value) ? value : options[0]
  }
  return state as LumenState
}

function readUrl(): BoardState & { chrome: boolean } {
  const q = new URLSearchParams(location.search)
  const pick = <T extends string>(key: string, options: readonly T[]) =>
    options.includes(q.get(key) as T) ? (q.get(key) as T) : options[0]
  return {
    direction: BOARD ? pick("d", DIRECTIONS) : (__THEME__ as Direction),
    mode: pick("m", MODES),
    screen: pick("s", SCREENS),
    variant: q.get("v") ?? "",
    chrome: q.get("chrome") !== "0",
  }
}

function PreviewBar({
  state,
  set,
  lumen,
  setLumen,
}: {
  state: BoardState
  set: (s: Partial<BoardState>) => void
  lumen: LumenState
  setLumen: (s: LumenState) => void
}) {
  const picker = <T extends string>(
    name: string,
    options: readonly T[],
    value: T,
    change: (v: T) => void
  ) => <ToolbarSelect label={name} options={options} value={value} onChange={change} />
  return (
    <nav className="gallery-toolbar" aria-label="Gallery preview">
      {__HAS_CATALOG__ && (
        <a href="./gallery.html">
          <BrandMark className="size-5" />
          <span>Gallery</span>
        </a>
      )}
      {picker("Screen", SCREENS, state.screen, (screen) => set({ screen, variant: "" }))}
      {VARIANTS[state.screen] &&
        picker(
          "Variant",
          VARIANTS[state.screen] ?? [],
          VARIANTS[state.screen]?.includes(state.variant)
            ? state.variant
            : (VARIANTS[state.screen]?.[0] ?? ""),
          (variant) => set({ variant })
        )}
      {/* On a phone Mode moves into the Theme panel, so the row keeps full names. */}
      <span className="gallery-mode">
        {picker("Mode", MODES, state.mode, (mode) => set({ mode }))}
      </span>
      <ThemePanel
        value={lumen}
        onChange={setLumen}
        mode={state.mode}
        modes={MODES}
        onMode={(mode) => set({ mode })}
      />
    </nav>
  )
}

export default function App() {
  const [{ chrome, ...initial }] = useState(readUrl)
  const [state, setState] = useState<BoardState>(initial)
  const [lumen, setLumenState] = useState<LumenState>(readLumen)

  // Layout effect so the tokens are in place before charts read them.
  useLayoutEffect(() => {
    const root = document.documentElement
    root.dataset.direction = state.direction
    if (state.mode === "system") delete root.dataset.theme
    else root.dataset.theme = state.mode
  }, [state.direction, state.mode])

  // Lumen's own choices sit beside data-direction; a default leaves no attribute.
  useLayoutEffect(() => {
    const root = document.documentElement
    for (const key of LUMEN_KEYS) {
      const on = lumen[key] !== LUMEN_CHOICES[key][0]
      if (on) root.dataset[key] = lumen[key]
      else delete root.dataset[key]
    }
  }, [lumen])

  useEffect(() => {
    const q = new URLSearchParams(location.search)
    if (BOARD) q.set("d", state.direction)
    q.set("m", state.mode)
    q.set("s", state.screen)
    if (state.variant && VARIANTS[state.screen]?.includes(state.variant)) q.set("v", state.variant)
    else q.delete("v")
    for (const key of LUMEN_KEYS) {
      if (state.direction === "lumen" && lumen[key] !== LUMEN_CHOICES[key][0])
        q.set(key, lumen[key])
      else q.delete(key)
    }
    history.replaceState(null, "", `?${q}`)
  }, [state, lumen])

  const Screen = state.screen === "examples" ? null : screens[state.screen]
  return (
    <BoardContext.Provider value={state}>
      <TooltipProvider>
        {chrome && (
          <PreviewBar
            state={state}
            set={(s) => setState((prev) => ({ ...prev, ...s }))}
            lumen={lumen}
            setLumen={setLumenState}
          />
        )}
        {(BACKDROP_KINDS as string[]).includes(lumen.bg) && (
          <Backdrop
            kind={lumen.bg as BackdropKind}
            className="fixed -z-10 opacity-50 [mask-image:linear-gradient(to_bottom,black,transparent_155%)]"
          />
        )}
        <div className={chrome ? "gallery-preview" : undefined}>
          {state.screen === "review" ? (
            <ReviewScreen
              variant={
                (REVIEW_VARIANTS as readonly string[]).includes(state.variant)
                  ? (state.variant as ReviewVariant)
                  : "sweep"
              }
            />
          ) : state.screen === "hub" ? (
            <HubScreen
              view={
                (HUB_VIEWS as readonly string[]).includes(state.variant)
                  ? (state.variant as HubView)
                  : "browse"
              }
              onView={(variant) => setState((prev) => ({ ...prev, variant }))}
            />
          ) : state.screen === "monitor" ? (
            <MonitorScreen
              variant={state.variant === "triage" ? "triage" : "overview"}
              notebookHref="./playground.html?view=notebook"
            />
          ) : state.screen === "report" ? (
            <ReportScreen variant={state.variant === "essay" ? "essay" : "brief"} />
          ) : Screen ? (
            <Screen />
          ) : (
            <Showcase onMode={(mode) => setState((prev) => ({ ...prev, mode }))} />
          )}
        </div>
      </TooltipProvider>
    </BoardContext.Provider>
  )
}
