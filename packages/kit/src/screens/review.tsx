import {
  ChevronDown,
  ChevronRight,
  CircleCheck,
  CircleHelp,
  CircleX,
  CloudCheck,
  ExternalLink,
  Flag,
  Languages,
  ListChecks,
  ListOrdered,
  ScanSearch,
  Search,
  SearchX,
  SkipForward,
  Undo2,
  X,
} from "lucide-react"
import type { ReactNode } from "react"
import { useEffect, useId, useReducer, useRef, useState } from "react"

import { AppBar } from "@/blocks/app-bar"
import { ShortcutsHelp } from "@/blocks/keyboard"
import { Eyebrow, Meter, Thumb } from "@/blocks/primitives"
import { EmptyState, NotBuiltButton } from "@/blocks/states"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Kbd } from "@/components/ui/kbd"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { useKeys } from "@/lib/keys"
import { itemDetail, queue } from "@/lib/sample"
import { cn } from "@/lib/utils"

const options = [
  { key: "Y", value: "yes", label: "Yes, travel", hint: "Most uploads document trips or places" },
  { key: "N", value: "no", label: "No", hint: "Travel appears only occasionally" },
  { key: "U", value: "unsure", label: "Unsure", hint: "Flags it for a second reviewer" },
] as const

const QUESTION = "Is this channel primarily travel content?"
const GUIDANCE =
  "Judge the channel as a whole. One travel video on a cooking channel is still a no."

type Choice = (typeof options)[number]["value"]
type Channel = (typeof queue)[number]
type Tab = "pending" | "saved" | "flagged"
const TABS = [
  ["pending", "To review"],
  ["saved", "Saved"],
  ["flagged", "Flagged"],
] as const
const TAB_NOUNS: Record<Tab, string> = {
  pending: "channels to review",
  saved: "saved channels",
  flagged: "flagged channels",
}

// The topic has 250 channels and loads them in slices; the sample queue is one.
const TOTAL = 250
const SAVED_BEFORE = 64

const ranked: Channel[] = [...queue].sort((a, b) => b.score - a.score)
const languageNames = new Intl.DisplayNames(["en"], { type: "language" })
const languageName = (code: string) => languageNames.of(code) ?? code
const labelOf = (choice: Choice) => options.find((o) => o.value === choice)?.label ?? choice

/** The three channels nearest in score, standing in for embedding neighbours. */
const neighbours = (channel: Channel) =>
  ranked
    .filter((c) => c !== channel)
    .sort((a, b) => Math.abs(a.score - channel.score) - Math.abs(b.score - channel.score))
    .slice(0, 3)

type State = {
  tab: Tab
  selected: string
  choice: Choice | null
  decisions: Record<string, Choice>
  /** Saved decisions in this slice, newest last, with what each one replaced. */
  history: { handle: string; previous?: Choice }[]
  /** Channels saved before this slice, in earlier sessions or slices. */
  savedBefore: number
  /** Search text that narrows the queue by name or handle. */
  query: string
}

type Action =
  | { type: "choose"; value: Choice }
  | { type: "select"; handle: string }
  | { type: "move"; by: 1 | -1 }
  | { type: "save" }
  | { type: "skip" }
  | { type: "undo" }
  | { type: "tab"; tab: Tab }
  | { type: "next-slice" }
  | { type: "search"; query: string }
  | { type: "advance" }
  | { type: "clear-and-next" }

const initialState: State = {
  tab: "pending",
  selected: ranked[0].handle,
  choice: null,
  decisions: {},
  history: [],
  savedBefore: SAVED_BEFORE,
  query: "",
}

const matcher = (query: string) => {
  const needle = query.trim().toLowerCase()
  return (c: Channel) =>
    !needle || c.name.toLowerCase().includes(needle) || c.handle.includes(needle)
}

function visible({
  tab,
  decisions,
  query = "",
}: Pick<State, "tab" | "decisions"> & { query?: string }) {
  const matches = matcher(query)
  if (tab === "flagged")
    return ranked.filter(
      (c) => matches(c) && (c.state === "flagged" || decisions[c.handle] === "unsure")
    )
  return ranked.filter((c) => matches(c) && (tab === "saved") === c.handle in decisions)
}

/**
 * The next unsaved channel after `handle`, wrapping round the slice. A search
 * narrows it too, so the next channel is always one the person can see.
 */
function nextPending(handle: string, decisions: Record<string, Choice>, query = "") {
  const matches = matcher(query)
  const at = ranked.findIndex((c) => c.handle === handle)
  for (let step = 1; step <= ranked.length; step++) {
    const candidate = ranked[(at + step) % ranked.length]
    if (!(candidate.handle in decisions) && matches(candidate)) return candidate
  }
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "choose":
      return { ...state, choice: action.value }
    case "select":
      return {
        ...state,
        selected: action.handle,
        choice: state.decisions[action.handle] ?? null,
      }
    case "move": {
      const list = visible(state)
      const at = list.findIndex((c) => c.handle === state.selected)
      const next = list[Math.min(list.length - 1, Math.max(0, at + action.by))]
      return next ? reducer(state, { type: "select", handle: next.handle }) : state
    }
    case "skip": {
      const next = nextPending(state.selected, state.decisions, state.query)
      return next ? reducer(state, { type: "select", handle: next.handle }) : state
    }
    case "advance": {
      const step = nextStep(state)
      return step.action ? reducer(state, step.action) : state
    }
    case "clear-and-next": {
      const cleared = { ...state, query: "" }
      const next = nextPending(state.selected, state.decisions)
      return next ? reducer(cleared, { type: "select", handle: next.handle }) : cleared
    }
    case "save": {
      if (!state.choice || state.decisions[state.selected] === state.choice) return state
      const decisions = { ...state.decisions, [state.selected]: state.choice }
      const history = [
        ...state.history,
        { handle: state.selected, previous: state.decisions[state.selected] },
      ]
      const next = nextPending(state.selected, decisions, state.query)
      return next
        ? { ...state, decisions, history, selected: next.handle, choice: null }
        : { ...state, decisions, history }
    }
    case "undo": {
      const last = state.history.at(-1)
      if (!last) return state
      const { [last.handle]: undone, ...rest } = state.decisions
      const decisions = last.previous ? { ...rest, [last.handle]: last.previous } : rest
      // Back on the channel with the undone answer still picked, ready to change.
      return {
        ...state,
        decisions,
        history: state.history.slice(0, -1),
        selected: last.handle,
        choice: undone ?? null,
      }
    }
    case "tab": {
      const next = { ...state, tab: action.tab }
      const list = visible(next)
      if (!list[0] || list.some((c) => c.handle === state.selected)) return next
      return reducer(next, { type: "select", handle: list[0].handle })
    }
    case "search": {
      // A filter never hides the channel being decided: if it would, the
      // selection moves to the first match.
      const next = { ...state, query: action.query }
      const list = visible(next)
      if (!list[0] || list.some((c) => c.handle === state.selected)) return next
      return reducer(next, { type: "select", handle: list[0].handle })
    }
    case "next-slice":
      // The example reloads the same channels; a real app fetches the next slice.
      return {
        ...initialState,
        savedBefore: state.savedBefore + Object.keys(state.decisions).length,
      }
  }
}

/**
 * What the main button and Enter do next. Label and effect come from this one
 * place, so the button never promises one thing and does another: a new slice
 * loads only when the slice is done, and a search that hides the work says so.
 */
function nextStep(state: State): { label: string; action: Action | null } {
  if (!state.choice) return { label: "Choose an answer", action: null }
  const channel = ranked.find((c) => c.handle === state.selected)
  if (state.query.trim() && channel && !matcher(state.query)(channel))
    return { label: "Clear search", action: { type: "search", query: "" } }
  const saved = state.decisions[state.selected]
  if (saved !== state.choice)
    return { label: saved ? "Update and next" : "Save and next", action: { type: "save" } }
  if (nextPending(state.selected, state.decisions, state.query))
    return { label: "Next", action: { type: "skip" } }
  if (!sliceDone(state))
    return { label: "Clear search and next", action: { type: "clear-and-next" } }
  return { label: "Load next slice", action: { type: "next-slice" } }
}

/** The review keys, bound through the kit's `useKeys`. */
function useReviewKeys(dispatch: (action: Action) => void, commit = false) {
  useKeys([
    ...options.map((o) => ({
      key: o.key,
      run: () => {
        dispatch({ type: "choose", value: o.value })
        // In the one-press variants an answer saves and moves on; Z takes it back.
        if (commit) dispatch({ type: "advance" })
      },
    })),
    { key: "j", repeat: true, run: () => dispatch({ type: "move", by: 1 }) },
    { key: "k", repeat: true, run: () => dispatch({ type: "move", by: -1 }) },
    {
      key: "Enter",
      run: (event) => {
        // A radio keeps focus after a mouse pick; drop it so its focus ring
        // is not mistaken for an answer on the next channel.
        if (event.target instanceof HTMLInputElement) event.target.blur()
        dispatch({ type: "advance" })
      },
    },
    { key: "s", run: () => dispatch({ type: "skip" }) },
    {
      key: "/",
      run: () =>
        [...document.querySelectorAll<HTMLInputElement>("[data-search]")]
          .find((input) => input.getClientRects().length > 0)
          ?.focus(),
    },
    { key: "z", run: () => dispatch({ type: "undo" }) },
    { key: "z", mod: true, run: () => dispatch({ type: "undo" }) },
  ])
}

function Highlight({ parts }: { parts: string[] }) {
  // Odd positions hold the highlighted terms; character offsets make stable keys.
  let offset = 0
  return (
    <>
      {parts.map((part, position) => {
        const key = offset
        offset += part.length
        return position % 2 ? (
          // The negative margin cancels the padding so punctuation stays attached.
          <mark
            key={key}
            className="-mx-0.5 rounded-[3px] bg-primary-soft box-decoration-clone px-0.5 text-foreground"
          >
            {part}
          </mark>
        ) : (
          <span key={key}>{part}</span>
        )
      })}
    </>
  )
}

const shortcuts = [
  ["Y N U", "choose"],
  ["J K", "next or previous channel"],
  ["⏎", "save and go to the next"],
  ["S", "skip"],
  ["Z or ⌘Z", "undo the last save"],
  ["/", "search the queue"],
  ["Esc", "leave the search"],
] as [string, string][]

function DecisionActions({
  state,
  dispatch,
  className,
}: {
  state: State
  dispatch: (action: Action) => void
  className?: string
}) {
  // A disabled action says what it is waiting for.
  const { label } = nextStep(state)
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <Button
        variant="ghost"
        size="icon-lg"
        aria-label="Undo the last save (Z)"
        disabled={!state.history.length}
        onClick={() => dispatch({ type: "undo" })}
      >
        <Undo2 />
      </Button>
      <Button variant="ghost" size="lg" onClick={() => dispatch({ type: "skip" })}>
        <SkipForward /> Skip <Kbd className="ml-0.5 pointer-coarse:hidden">S</Kbd>
      </Button>
      <Button
        size="lg"
        className="ml-auto flex-1"
        disabled={!state.choice}
        onClick={() => dispatch({ type: "advance" })}
      >
        {label} <Kbd className="ml-1 pointer-coarse:hidden">⏎</Kbd>
      </Button>
    </div>
  )
}

/** A decision, marked with a flag only when it sends the channel to Flagged. */
function DecisionBadge({ choice, prefix = "" }: { choice: Choice; prefix?: string }) {
  return (
    <span className="inline-flex h-6 items-center gap-1.5 rounded-full bg-muted px-2.5 text-xs font-medium whitespace-nowrap text-ink-2">
      {choice === "unsure" && <Flag className="size-3.5 text-warning" />}
      {prefix}
      {labelOf(choice)}
    </span>
  )
}

function SavedAs({ choice }: { choice?: Choice }) {
  if (!choice) return null
  return <DecisionBadge choice={choice} prefix="Saved: " />
}

const sliceDone = (state: State) => ranked.every((c) => c.handle in state.decisions)
const leftInTopic = (state: State) =>
  TOTAL - state.savedBefore - Object.keys(state.decisions).length

function ModelEstimate({ channel }: { channel: Channel }) {
  const rank = ranked.indexOf(channel) + 1
  return (
    <div className="well space-y-3 p-4">
      <div className="flex items-center justify-between">
        <Eyebrow>Model estimate</Eyebrow>
        <span className="text-xs text-muted-foreground">calibrated</span>
      </div>
      <div className="flex items-end gap-3">
        <span className="figure text-[22px]">{channel.score.toFixed(2)}</span>
        <span className="num pb-1 text-xs text-muted-foreground">
          rank {rank} of {ranked.length} in this slice
        </span>
      </div>
      <Meter value={channel.score} max={1} />
    </div>
  )
}

function ReviewerNote({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <details className="group/note">
      <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 rounded-md text-sm font-medium text-ink-2 focus-visible:outline-2 focus-visible:outline-ring pointer-coarse:min-h-11 [&::-webkit-details-marker]:hidden">
        <ChevronRight aria-hidden className="size-4 group-open/note:rotate-90" />
        {value.trim() ? "Reviewer note" : "Add a note"}
      </summary>
      <Textarea
        aria-label="Reviewer note"
        placeholder="What should the next reviewer know?"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 min-h-20 bg-card text-sm"
      />
    </details>
  )
}

function Queue({
  state,
  dispatch,
  onPick,
}: {
  state: State
  dispatch: (action: Action) => void
  onPick?: () => void
}) {
  const listRef = useRef<HTMLUListElement>(null)
  const list = visible(state)
  const saved = Object.keys(state.decisions).length
  const counts: Record<Tab, number> = {
    pending: ranked.length - saved,
    saved,
    flagged: visible({ tab: "flagged", decisions: state.decisions }).length,
  }
  const left = leftInTopic(state)

  // biome-ignore lint/correctness/useExhaustiveDependencies: runs when the selection changes
  useEffect(() => {
    listRef.current?.querySelector("[aria-current='true']")?.scrollIntoView({ block: "nearest" })
  }, [state.selected])

  return (
    <>
      <div className="space-y-3 px-3 pt-3">
        <div className="relative">
          <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Search channels"
            placeholder="Search channels"
            data-search
            className="bg-card pl-8"
            value={state.query}
            onChange={(event) => dispatch({ type: "search", query: event.target.value })}
          />
        </div>
        <Tabs value={state.tab} onValueChange={(tab: Tab) => dispatch({ type: "tab", tab })}>
          <TabsList variant="line" className="-mx-3 gap-0 px-3">
            {TABS.map(([tab, name]) => (
              <TabsTrigger key={tab} value={tab} className="text-[13px]">
                {name}{" "}
                <span className="num text-muted-foreground">
                  {/* A filtered list shows how many match out of how many. */}
                  {state.query.trim()
                    ? `${visible({ tab, decisions: state.decisions, query: state.query }).length}/${counts[tab]}`
                    : counts[tab]}
                </span>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>
      {list.length ? (
        <ul ref={listRef} className="min-h-0 flex-1 overflow-auto p-1.5">
          {list.map((c) => {
            const on = c.handle === state.selected
            const decision = state.decisions[c.handle]
            return (
              <li key={c.handle}>
                <button
                  type="button"
                  aria-current={on ? "true" : undefined}
                  onClick={() => {
                    dispatch({ type: "select", handle: c.handle })
                    onPick?.()
                  }}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-md px-2.5 py-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    on ? "bg-primary-soft" : "hover:bg-hover"
                  )}
                >
                  <Thumb
                    seed={`${c.handle}-avatar`}
                    className="size-8 shrink-0 rounded-full ring-1 ring-border"
                  />
                  <span className="min-w-0 flex-1">
                    <span
                      className={cn(
                        "block truncate text-[13px] font-medium",
                        on && "text-primary-ink"
                      )}
                    >
                      {c.name}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {decision ? `Saved: ${labelOf(decision)}` : `${c.handle}, ${c.subs}`}
                    </span>
                  </span>
                  {(c.state === "flagged" || decision === "unsure") && (
                    <Flag className="size-3.5 shrink-0 text-warning" aria-label="Flagged" />
                  )}
                  <span className="label-mono num w-9 text-right text-xs text-ink-2">
                    {c.score.toFixed(2)}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      ) : state.query.trim() ? (
        <EmptyState
          icon={<SearchX />}
          title={`No ${TAB_NOUNS[state.tab]} match “${state.query.trim()}”`}
          className="flex-1"
          action={
            <div className="flex flex-wrap justify-center gap-2">
              {/* An empty filtered list names its scope and points to any scope with matches. */}
              {TABS.filter(([tab]) => tab !== state.tab).map(([tab, name]) => {
                const found = visible({ tab, decisions: state.decisions, query: state.query })
                return found.length ? (
                  <Button key={tab} size="sm" onClick={() => dispatch({ type: "tab", tab })}>
                    Show {found.length} {name.toLowerCase()}
                  </Button>
                ) : null
              })}
              <Button
                size="sm"
                variant="outline"
                onClick={() => dispatch({ type: "search", query: "" })}
              >
                Clear search
              </Button>
            </div>
          }
        >
          Search looks at names and handles.
        </EmptyState>
      ) : state.tab === "pending" ? (
        <EmptyState
          icon={<ListChecks />}
          title={`Slice done: ${saved} saved`}
          className="flex-1"
          action={
            <div className="flex gap-2">
              <Button size="sm" variant="ghost" onClick={() => dispatch({ type: "undo" })}>
                <Undo2 /> Undo last save
              </Button>
              <Button size="sm" onClick={() => dispatch({ type: "next-slice" })}>
                Load next slice
              </Button>
            </div>
          }
        >
          {left} channels left in this topic.
        </EmptyState>
      ) : (
        <EmptyState
          icon={state.tab === "saved" ? <ListChecks /> : <Flag />}
          title={state.tab === "saved" ? "Nothing saved in this slice" : "No flagged channels"}
          className="flex-1"
        >
          {state.tab === "saved"
            ? "Channels you save appear here."
            : "Unsure answers and channels flagged earlier appear here."}
        </EmptyState>
      )}
      <div className="flex items-center justify-between border-t px-3 py-2 text-xs text-muted-foreground">
        <span>Sorted by model score</span>
        <span className="flex items-center gap-1 pointer-coarse:hidden">
          <Kbd>J</Kbd>
          <Kbd>K</Kbd> move
        </span>
      </div>
    </>
  )
}

/** Sweep is the default: most slices are answered fastest row by row. */
export const REVIEW_VARIANTS = ["sweep", "station", "focus"] as const
export type ReviewVariant = (typeof REVIEW_VARIANTS)[number]

/** The answer's own icon. A key is a shortcut hint and never stands in for one. */
function AnswerIcon({ choice, className }: { choice: Choice; className?: string }) {
  const Icon = choice === "yes" ? CircleCheck : choice === "no" ? CircleX : CircleHelp
  return <Icon className={className} aria-hidden />
}

/** One segment per channel in the slice, coloured by its saved answer. */
function SliceProgress({ state, className }: { state: State; className?: string }) {
  const saved = Object.keys(state.decisions).length
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <div className="flex min-w-24 flex-1 gap-1" aria-hidden>
        {ranked.map((c) => {
          const answer = state.decisions[c.handle]
          return (
            <span
              key={c.handle}
              className={cn(
                "h-1.5 flex-1 rounded-full bg-track",
                answer === "yes" && "bg-primary",
                answer === "no" && "bg-muted-foreground",
                answer === "unsure" && "bg-warning",
                !answer && c.handle === state.selected && "bg-primary/40"
              )}
            />
          )
        })}
      </div>
      <span className="num text-xs whitespace-nowrap text-muted-foreground">
        {saved} of {ranked.length} in this slice
      </span>
    </div>
  )
}

/** The last answer saved, with the model's score shown only after the fact. */
function LastSaved({ state, dispatch }: { state: State; dispatch: (action: Action) => void }) {
  const entry = state.history.at(-1)
  const channel = entry && ranked.find((c) => c.handle === entry.handle)
  const choice = channel && state.decisions[channel.handle]
  if (!channel || !choice) return null
  return (
    <span className="flex min-w-0 items-center gap-2 text-[13px] text-muted-foreground">
      <span className="truncate">Saved {channel.name}</span>
      <DecisionBadge choice={choice} />
      <span className="num max-sm:hidden">model {channel.score.toFixed(2)}</span>
      <Button variant="ghost" size="sm" onClick={() => dispatch({ type: "undo" })}>
        <Undo2 /> Undo <Kbd className="ml-0.5 pointer-coarse:hidden">Z</Kbd>
      </Button>
    </span>
  )
}

/**
 * Focus: one channel, the evidence in reading order and the answers docked
 * under it. An answer saves and moves on in one press; the queue stays out of
 * the way and the model's score is shown only for the answer just saved, so it
 * cannot lead the next one.
 */
function FocusReview({
  state,
  dispatch,
  channel,
  english,
  setEnglish,
}: {
  state: State
  dispatch: (action: Action) => void
  channel: Channel
  english: boolean
  setEnglish: (value: boolean) => void
}) {
  const detail = itemDetail(channel.handle, channel.score)
  const translateId = useId()
  const scroller = useRef<HTMLElement>(null)
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs when the selection changes
  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 })
  }, [state.selected])
  const answer = (value: Choice) => {
    dispatch({ type: "choose", value })
    dispatch({ type: "advance" })
  }
  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <SliceProgress state={state} className="mx-auto w-full max-w-[880px] px-5 pt-4 md:px-7" />
      <main ref={scroller} className="min-h-0 flex-1 overflow-auto">
        <div className="mx-auto max-w-[880px] space-y-5 p-5 pb-48 md:p-7 md:pb-48">
          <div className="flex flex-wrap items-center gap-4">
            <Thumb
              seed={`${channel.handle}-avatar`}
              className="size-14 shrink-0 rounded-full ring-1 ring-border"
            />
            <div className="min-w-0 flex-1 basis-60 space-y-1">
              <h1 className="text-[28px] leading-tight">{channel.name}</h1>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted-foreground">
                <span>{channel.handle}</span>
                <span className="num">{channel.subs} subscribers</span>
                <span className="num">{detail.uploads.toLocaleString()} videos</span>
                <span className="num">since {detail.since}</span>
              </div>
            </div>
            <NotBuiltButton variant="outline" size="sm">
              <ExternalLink /> Open channel
            </NotBuiltButton>
          </div>

          <section className="panel space-y-3 p-5">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <Eyebrow>What the channel says</Eyebrow>
                <span className="text-xs text-muted-foreground">from titles and descriptions</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Languages className="size-4" aria-hidden />
                <span id={translateId}>Translate quotes</span>
                <Switch
                  aria-labelledby={translateId}
                  checked={english}
                  onCheckedChange={setEnglish}
                  size="sm"
                />
              </div>
            </div>
            <ul className="space-y-2.5">
              {detail.quotes.map((q) => (
                <li key={q.en.join("")} className="text-[15px] leading-relaxed">
                  <Highlight parts={english ? q.en : q.text} />
                  {q.lang !== "en" && (
                    <span className="ml-2 text-xs whitespace-nowrap text-muted-foreground">
                      {english ? `from ${languageName(q.lang)}` : languageName(q.lang)}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </section>

          <section className="space-y-3">
            <Eyebrow>Recent videos</Eyebrow>
            <div className="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-4">
              {detail.videos.map((v) => (
                <figure key={v.seed} className="m-0 space-y-1.5">
                  <div className="relative">
                    <Thumb seed={v.seed} className="aspect-video rounded-lg" />
                    <span className="label-mono num absolute right-1.5 bottom-1.5 rounded bg-black/72 px-1.5 py-0.5 text-[11px] text-white">
                      {v.length}
                    </span>
                  </div>
                  <figcaption className="text-[13px] leading-snug font-medium text-pretty">
                    {v.title}
                  </figcaption>
                </figure>
              ))}
            </div>
          </section>
        </div>
      </main>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 px-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))]">
        <div className="panel pointer-events-auto mx-auto max-w-[760px] space-y-2.5 p-3 shadow-overlay">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-1">
            <span className="text-[13px] font-medium">{QUESTION}</span>
            <LastSaved state={state} dispatch={dispatch} />
          </div>
          <div className="flex gap-2">
            {options.map((o) => (
              <button
                key={o.value}
                type="button"
                aria-pressed={state.decisions[state.selected] === o.value}
                onClick={() => answer(o.value)}
                className={cn(
                  "flex h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-lg border bg-card px-3 text-sm font-semibold whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.98]",
                  state.decisions[state.selected] === o.value
                    ? "border-primary bg-primary-soft text-primary-ink ring-1 ring-primary"
                    : "hover:border-border-strong hover:bg-hover"
                )}
              >
                <AnswerIcon choice={o.value} className="size-4 shrink-0" />
                <span className="truncate">{o.label}</span>
                <Kbd className="pointer-coarse:hidden">{o.key}</Kbd>
              </button>
            ))}
            <Button
              variant="ghost"
              size="icon-lg"
              className="h-12"
              aria-label="Skip this channel (S)"
              onClick={() => dispatch({ type: "skip" })}
            >
              <SkipForward />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

/**
 * Sweep: the whole slice as rows, highest model score first, for slices where
 * most answers are obvious. Each row carries enough evidence to answer in
 * place and opens for the rest; J and K move the cursor, an answer key saves
 * and moves down, and the confident top of the list can be accepted at once.
 */
const SWEEP_FILTERS = [
  ["all", "All"],
  ["pending", "To review"],
  ["saved", "Answered"],
] as const
type SweepFilter = (typeof SWEEP_FILTERS)[number][0]
const CONFIDENT = 0.9

function SweepReview({ state, dispatch }: { state: State; dispatch: (action: Action) => void }) {
  const [filter, setFilter] = useState<SweepFilter>("all")
  const [open, setOpen] = useState<string | null>(null)
  useKeys([
    {
      key: "e",
      run: () => setOpen((handle) => (handle === state.selected ? null : state.selected)),
    },
  ])
  useEffect(() => {
    document
      .querySelector(`[data-sweep-row="${CSS.escape(state.selected)}"]`)
      ?.scrollIntoView({ block: "nearest" })
  }, [state.selected])

  const answer = (handle: string, value: Choice) => {
    dispatch({ type: "select", handle })
    dispatch({ type: "choose", value })
    dispatch({ type: "advance" })
  }
  const confident = ranked.filter((c) => c.score >= CONFIDENT && !state.decisions[c.handle])
  const acceptConfident = () => {
    for (const c of confident) {
      dispatch({ type: "select", handle: c.handle })
      dispatch({ type: "choose", value: "yes" })
      dispatch({ type: "save" })
    }
  }
  const counts: Record<SweepFilter, number> = {
    all: ranked.length,
    pending: ranked.filter((c) => !state.decisions[c.handle]).length,
    saved: Object.keys(state.decisions).length,
  }
  const rows = ranked.filter((c) =>
    filter === "all"
      ? true
      : filter === "saved"
        ? state.decisions[c.handle]
        : !state.decisions[c.handle]
  )

  return (
    <main className="min-h-0 flex-1 overflow-auto">
      <div className="mx-auto max-w-[1180px] space-y-4 p-5 md:p-7">
        <div className="space-y-1">
          <h1 className="text-[28px] leading-tight">{QUESTION}</h1>
          <p className="text-[13px] text-muted-foreground">{GUIDANCE}</p>
        </div>

        <div className="sticky top-0 z-10 -mx-2 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-background/85 px-2 py-2 backdrop-blur">
          <div
            className="flex gap-1 rounded-lg bg-muted p-1"
            role="tablist"
            aria-label="Rows shown"
          >
            {SWEEP_FILTERS.map(([value, label]) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={filter === value}
                onClick={() => setFilter(value)}
                className={cn(
                  "flex h-7 pointer-coarse:min-h-11 items-center gap-1.5 rounded-md px-2.5 text-[13px] font-medium whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  filter === value
                    ? "bg-raised text-foreground shadow-control"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {label}
                <span className="num text-xs text-muted-foreground">{counts[value]}</span>
              </button>
            ))}
          </div>
          <SliceProgress state={state} className="min-w-48 flex-1" />
          {confident.length > 0 && (
            <Button variant="outline" size="sm" onClick={acceptConfident}>
              <ListChecks /> Mark {confident.length} above {CONFIDENT.toFixed(2)} as Yes
            </Button>
          )}
        </div>
        <LastSaved state={state} dispatch={dispatch} />

        {rows.length === 0 ? (
          <div className="panel p-10 text-center text-sm text-muted-foreground">
            {filter === "pending"
              ? "Every channel in this slice has an answer."
              : "No answers saved in this slice yet."}
          </div>
        ) : (
          <ul className="panel divide-y overflow-hidden">
            {rows.map((c) => {
              const detail = itemDetail(c.handle, c.score)
              const current = c.handle === state.selected
              const saved = state.decisions[c.handle]
              const expanded = open === c.handle
              return (
                <li
                  key={c.handle}
                  data-sweep-row={c.handle}
                  aria-current={current || undefined}
                  className={cn(current && "bg-primary-soft")}
                >
                  <div className="grid items-center gap-x-5 gap-y-3 px-4 py-3 lg:grid-cols-[minmax(0,15rem)_auto_minmax(0,1fr)_auto]">
                    <button
                      type="button"
                      onClick={() => dispatch({ type: "select", handle: c.handle })}
                      className="flex min-w-0 items-center gap-3 rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <Thumb
                        seed={`${c.handle}-avatar`}
                        className="size-9 shrink-0 rounded-full ring-1 ring-border"
                      />
                      <span className="min-w-0 flex-1 space-y-1">
                        <span className="block truncate text-sm font-semibold">{c.name}</span>
                        <span className="flex items-center gap-2 text-xs text-muted-foreground">
                          <span className="num whitespace-nowrap">{c.subs}</span>
                          <span className="w-14 shrink-0">
                            <Meter value={c.score} max={1} />
                          </span>
                          <span className="num">{c.score.toFixed(2)}</span>
                        </span>
                      </span>
                    </button>
                    <div
                      className={cn(
                        "flex gap-1.5 max-lg:hidden",
                        saved && !current && "opacity-60"
                      )}
                    >
                      {detail.videos.slice(0, 3).map((v) => (
                        <Thumb
                          key={v.seed}
                          seed={v.seed}
                          className="aspect-video w-[5.5rem] rounded-md"
                        />
                      ))}
                    </div>
                    <p
                      className={cn(
                        "line-clamp-2 min-w-0 text-[13px] leading-snug text-ink-2",
                        saved && !current && "opacity-60"
                      )}
                    >
                      {detail.quotes[0] && <Highlight parts={detail.quotes[0].en} />}
                    </p>
                    <div className="flex items-center gap-1.5">
                      {options.map((o) => (
                        <button
                          key={o.value}
                          type="button"
                          aria-pressed={saved === o.value}
                          aria-label={`${o.label}: ${c.name}`}
                          onClick={() => answer(c.handle, o.value)}
                          className={cn(
                            "flex h-9 pointer-coarse:min-h-11 items-center gap-1.5 rounded-md border bg-card px-2.5 text-[13px] font-medium whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.97]",
                            saved === o.value
                              ? "border-primary bg-primary-soft text-primary-ink ring-1 ring-primary"
                              : saved
                                ? "text-muted-foreground hover:border-border-strong hover:bg-hover hover:text-foreground"
                                : "hover:border-border-strong hover:bg-hover"
                          )}
                        >
                          <AnswerIcon choice={o.value} className="size-4 shrink-0" />
                          {o.value === "yes" ? "Yes" : o.label}
                          {current && <Kbd className="pointer-coarse:hidden">{o.key}</Kbd>}
                        </button>
                      ))}
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-expanded={expanded}
                        aria-label={`${expanded ? "Hide" : "Show"} all evidence for ${c.name}`}
                        onClick={() => {
                          dispatch({ type: "select", handle: c.handle })
                          setOpen(expanded ? null : c.handle)
                        }}
                      >
                        <ChevronDown
                          className={cn(
                            "transition-transform duration-200",
                            expanded && "rotate-180"
                          )}
                        />
                      </Button>
                    </div>
                  </div>
                  {expanded && (
                    <div className="grid gap-x-8 gap-y-4 border-t border-dashed px-4 py-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
                      <div className="space-y-2">
                        <Eyebrow>What the channel says</Eyebrow>
                        <ul className="space-y-2">
                          {detail.quotes.map((q) => (
                            <li key={q.en.join("")} className="text-[14px] leading-relaxed">
                              <Highlight parts={q.en} />
                              {q.lang !== "en" && (
                                <span className="ml-2 text-xs whitespace-nowrap text-muted-foreground">
                                  from {languageName(q.lang)}
                                </span>
                              )}
                            </li>
                          ))}
                        </ul>
                        <p className="num text-xs text-muted-foreground">
                          {c.handle} · {detail.uploads.toLocaleString()} videos · since{" "}
                          {detail.since}
                        </p>
                      </div>
                      <div className="grid grid-cols-2 gap-x-3 gap-y-3 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
                        {detail.videos.map((v) => (
                          <figure key={v.seed} className="m-0 space-y-1.5">
                            <Thumb seed={v.seed} className="aspect-video rounded-md" />
                            <figcaption className="text-xs leading-snug font-medium text-pretty">
                              {v.title}
                            </figcaption>
                          </figure>
                        ))}
                      </div>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        )}

        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground pointer-coarse:hidden">
          <span>
            <Kbd>J</Kbd> <Kbd>K</Kbd> move
          </span>
          <span>
            <Kbd>Y</Kbd> <Kbd>N</Kbd> <Kbd>U</Kbd> answer and move down
          </span>
          <span>
            <Kbd>E</Kbd> show all evidence
          </span>
          <span>
            <Kbd>Z</Kbd> undo
          </span>
        </p>
      </div>
    </main>
  )
}

export function ReviewScreen({
  product = "Review desk",
  icon,
  variant = "sweep",
}: {
  product?: string
  icon?: ReactNode
  /** Station: queue, evidence and decision side by side. Focus: one channel, one press. Sweep: the slice as rows. */
  variant?: ReviewVariant
}) {
  const [state, dispatch] = useReducer(reducer, initialState)
  const [english, setEnglish] = useState(true)
  const [notes, setNotes] = useState<Record<string, string>>({})
  const queueDialog = useRef<HTMLDialogElement>(null)
  const queueTitle = useId()
  const translateId = useId()
  const evidenceRef = useRef<HTMLElement>(null)
  useReviewKeys(dispatch, variant !== "station")

  useEffect(() => {
    const wide = window.matchMedia("(min-width: 48rem)")
    const closeOnDesktop = () => {
      if (wide.matches && queueDialog.current?.open) queueDialog.current.close()
    }
    wide.addEventListener("change", closeOnDesktop)
    return () => wide.removeEventListener("change", closeOnDesktop)
  }, [])

  const channel = ranked.find((c) => c.handle === state.selected) ?? ranked[0]
  const detail = itemDetail(channel.handle, channel.score)
  const savedTotal = state.savedBefore + Object.keys(state.decisions).length
  const savedThisSession = savedTotal - SAVED_BEFORE
  const note = notes[channel.handle] ?? ""
  const setNote = (value: string) => setNotes((all) => ({ ...all, [channel.handle]: value }))

  // biome-ignore lint/correctness/useExhaustiveDependencies: runs when the selection changes
  useEffect(() => {
    evidenceRef.current?.scrollTo({ top: 0 })
  }, [state.selected])

  return (
    <div className="flex h-svh flex-col">
      <AppBar
        product={product}
        icon={icon}
        crumbs={["Travel topic", "Channel review"]}
        center={
          <div className="flex w-full items-center gap-3 text-xs text-muted-foreground lg:w-72">
            <span className="num whitespace-nowrap">
              <span className="font-medium text-foreground">{savedTotal}</span> of {TOTAL} saved in
              topic
            </span>
            <Meter value={savedTotal} max={TOTAL} />
          </div>
        }
        right={
          <>
            {savedThisSession > 0 && (
              <span className="mr-1 hidden items-center gap-1.5 text-xs text-muted-foreground md:flex">
                <CloudCheck className="size-4" /> {savedThisSession} saved this session
              </span>
            )}
            <Button
              size="sm"
              variant="outline"
              className={
                variant === "sweep" ? "hidden" : variant === "station" ? "md:hidden" : undefined
              }
              aria-haspopup="dialog"
              onClick={() => queueDialog.current?.showModal()}
            >
              <ListOrdered /> Queue
            </Button>
            <ShortcutsHelp items={shortcuts} />
          </>
        }
      />

      {/* Phones get the queue as a full-screen sheet instead of a side column. */}
      <dialog
        ref={queueDialog}
        aria-labelledby={queueTitle}
        onKeyDown={(event) => event.stopPropagation()}
        className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none flex-col bg-background p-0 text-foreground open:flex motion-safe:transition-transform motion-safe:duration-150 motion-safe:ease-out motion-safe:starting:open:translate-y-2"
      >
        <div className="flex h-14 shrink-0 items-center justify-between border-b px-4">
          <h2 id={queueTitle} className="text-[15px] font-semibold">
            Queue
          </h2>
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label="Close queue"
            onClick={() => queueDialog.current?.close()}
          >
            <X />
          </Button>
        </div>
        <Queue state={state} dispatch={dispatch} onPick={() => queueDialog.current?.close()} />
      </dialog>

      {variant === "focus" && (
        <FocusReview
          state={state}
          dispatch={dispatch}
          channel={channel}
          english={english}
          setEnglish={setEnglish}
        />
      )}
      {variant === "sweep" && <SweepReview state={state} dispatch={dispatch} />}
      {variant === "station" && (
        <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[280px_1fr] xl:grid-cols-[300px_1fr_380px]">
          <aside className="hidden min-h-0 flex-col border-r bg-sunken/50 md:flex">
            <Queue state={state} dispatch={dispatch} />
          </aside>

          {/* Evidence, with the decision bar below it until the side panel fits */}
          <div className="flex min-h-0 flex-col">
            <main ref={evidenceRef} className="min-h-0 flex-1 overflow-auto">
              <div className="mx-auto max-w-[920px] space-y-6 p-5 md:p-7">
                <div className="flex flex-wrap items-start gap-4">
                  <Thumb
                    seed={`${channel.handle}-avatar`}
                    className="size-16 shrink-0 rounded-full ring-1 ring-border"
                  />
                  <div className="min-w-0 flex-1 basis-60 space-y-1">
                    <h1 className="text-[28px] leading-tight">{channel.name}</h1>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted-foreground">
                      <span>{channel.handle}</span>
                      <span className="num">{channel.subs} subscribers</span>
                      <span className="num">{detail.uploads.toLocaleString()} videos</span>
                      <span className="num">since {detail.since}</span>
                    </div>
                  </div>
                  <NotBuiltButton variant="outline" size="sm">
                    <ExternalLink /> Open channel
                  </NotBuiltButton>
                </div>

                <Tabs defaultValue="videos" className="gap-6">
                  <div>
                    <TabsList variant="line" className="gap-4">
                      <TabsTrigger value="videos" className="flex-none">
                        Recent videos{" "}
                        <span className="num text-muted-foreground">{detail.videos.length}</span>
                      </TabsTrigger>
                      <TabsTrigger value="about" className="flex-none">
                        About
                      </TabsTrigger>
                      <TabsTrigger value="similar" className="flex-none">
                        Similar decisions
                      </TabsTrigger>
                    </TabsList>
                  </div>

                  <TabsContent value="videos">
                    <div className="grid grid-cols-2 gap-x-4 gap-y-5">
                      {detail.videos.map((v) => (
                        <figure key={v.seed} className="m-0 space-y-2">
                          <div className="relative">
                            <Thumb seed={v.seed} className="aspect-video rounded-lg" />
                            <span className="label-mono num absolute right-1.5 bottom-1.5 rounded bg-black/72 px-1.5 py-0.5 text-[11px] text-white">
                              {v.length}
                            </span>
                            {v.evidence && (
                              <span className="absolute top-1.5 left-1.5 inline-flex items-center gap-1 rounded bg-background/90 px-1.5 py-0.5 text-[11px] font-medium text-foreground shadow-xs backdrop-blur-sm">
                                <ScanSearch className="size-3" /> Evidence
                              </span>
                            )}
                          </div>
                          <figcaption className="space-y-0.5">
                            <div className="text-sm leading-snug font-semibold text-pretty">
                              {v.title}
                            </div>
                            <div className="num text-xs text-muted-foreground">{v.views} views</div>
                          </figcaption>
                        </figure>
                      ))}
                    </div>
                  </TabsContent>

                  <TabsContent value="about">
                    <div className="max-w-[640px]">
                      <dl className="grid grid-cols-[max-content_1fr] gap-x-6 gap-y-2 text-[13px]">
                        {[
                          ["Handle", channel.handle],
                          ["Subscribers", channel.subs],
                          ["Uploads", detail.uploads.toLocaleString()],
                          ["On YouTube since", String(detail.since)],
                          ["Model score", channel.score.toFixed(2)],
                        ].map(([term, value]) => (
                          <div key={term} className="contents">
                            <dt className="text-muted-foreground">{term}</dt>
                            <dd>{value}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  </TabsContent>

                  <TabsContent value="similar">
                    <ul className="max-w-[640px] divide-y text-[13px]">
                      {neighbours(channel).map((n) => (
                        <li key={n.handle} className="flex items-center gap-3 py-3">
                          <span className="min-w-0 flex-1">
                            <span className="block font-medium">{n.name}</span>
                            <span className="num block text-muted-foreground">
                              model {n.score.toFixed(2)}
                            </span>
                          </span>
                          {state.decisions[n.handle] ? (
                            <DecisionBadge choice={state.decisions[n.handle]} />
                          ) : (
                            <span className="text-muted-foreground">Not saved yet</span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </TabsContent>
                </Tabs>

                <section className="panel space-y-3 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <Eyebrow>Text evidence</Eyebrow>
                      <span className="text-xs text-muted-foreground">
                        from titles and descriptions
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Languages className="size-4" aria-hidden />
                      <span id={translateId}>Translate quotes</span>
                      <Switch
                        aria-labelledby={translateId}
                        checked={english}
                        onCheckedChange={setEnglish}
                        size="sm"
                      />
                    </div>
                  </div>
                  <ul className="space-y-2.5">
                    {detail.quotes.map((q) => (
                      <li key={q.en.join("")} className="flex gap-3 text-[14px] leading-relaxed">
                        <span>
                          <Highlight parts={english ? q.en : q.text} />
                          {q.lang !== "en" && (
                            <span className="ml-2 text-xs whitespace-nowrap text-muted-foreground">
                              {english ? `from ${languageName(q.lang)}` : languageName(q.lang)}
                            </span>
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>

                {/* The side panel's guidance, estimate and note, until it fits */}
                <section className="panel space-y-5 p-5 xl:hidden">
                  <p className="text-[13px] leading-relaxed text-muted-foreground">{GUIDANCE}</p>
                  <ModelEstimate channel={channel} />
                  <ReviewerNote key={channel.handle} value={note} onChange={setNote} />
                </section>
              </div>
            </main>

            <div className="border-t bg-card px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] md:px-7 xl:hidden">
              <div className="mx-auto max-w-[920px] space-y-2.5">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px]">
                  {/* Phones get the short form so the bar keeps to one line of context. */}
                  <span className="font-medium">
                    <span className="sm:hidden">Travel content?</span>
                    <span className="max-sm:hidden">{QUESTION}</span>
                  </span>
                  <SavedAs choice={state.decisions[state.selected]} />
                  {sliceDone(state) && (
                    <span className="text-muted-foreground">
                      Slice done, {leftInTopic(state)} left in this topic
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <div className="flex gap-2 max-sm:w-full">
                    {options.map((o) => {
                      const on = state.choice === o.value
                      return (
                        <button
                          key={o.value}
                          type="button"
                          aria-pressed={on}
                          onClick={() => dispatch({ type: "choose", value: o.value })}
                          className={cn(
                            "flex h-10 flex-1 items-center justify-center gap-2 rounded-lg border bg-card px-3 text-sm font-medium whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:h-11",
                            on
                              ? "border-primary bg-primary-soft text-primary-ink ring-1 ring-primary"
                              : "hover:border-border-strong hover:bg-hover"
                          )}
                        >
                          <AnswerIcon choice={o.value} className="size-4 shrink-0" />
                          {o.label}
                          <Kbd className="pointer-coarse:hidden">{o.key}</Kbd>
                        </button>
                      )
                    })}
                  </div>
                  <DecisionActions
                    state={state}
                    dispatch={dispatch}
                    className="ml-auto max-sm:w-full"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Decision */}
          <aside className="hidden min-h-0 flex-col border-l bg-card xl:flex">
            <div className="min-h-0 flex-1 space-y-6 overflow-auto p-6">
              <div className="space-y-2">
                <h2 className="text-[22px] leading-snug">{QUESTION}</h2>
                <p className="text-[13px] leading-relaxed text-muted-foreground">{GUIDANCE}</p>
              </div>

              <fieldset className="min-w-0 space-y-2">
                <legend className="sr-only">Decision</legend>
                <SavedAs choice={state.decisions[state.selected]} />
                {options.map((o) => {
                  const on = state.choice === o.value
                  return (
                    <label
                      key={o.value}
                      className={cn(
                        "flex w-full cursor-pointer items-center gap-3 rounded-lg border bg-card px-3.5 py-3 text-left transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring/50",
                        on
                          ? "border-primary bg-primary-soft ring-1 ring-primary"
                          : "hover:border-border-strong hover:bg-hover"
                      )}
                    >
                      <input
                        type="radio"
                        name="decision"
                        value={o.value}
                        checked={on}
                        onChange={() => dispatch({ type: "choose", value: o.value })}
                        className="sr-only"
                      />
                      <AnswerIcon
                        choice={o.value}
                        className={cn(
                          "size-5 shrink-0",
                          on ? "text-primary-ink" : "text-muted-foreground"
                        )}
                      />
                      <span className="min-w-0 flex-1">
                        <span
                          className={cn("block text-sm font-semibold", on && "text-primary-ink")}
                        >
                          {o.label}
                        </span>
                        <span className="block text-[13px] text-muted-foreground">{o.hint}</span>
                      </span>
                      <Kbd className="pointer-coarse:hidden">{o.key}</Kbd>
                    </label>
                  )
                })}
              </fieldset>

              <ModelEstimate channel={channel} />

              <ReviewerNote key={channel.handle} value={note} onChange={setNote} />
            </div>
            <div className="space-y-3 border-t p-4">
              {sliceDone(state) && (
                <p className="text-[13px] text-muted-foreground">
                  Slice done, {leftInTopic(state)} left in this topic
                </p>
              )}
              <DecisionActions state={state} dispatch={dispatch} />
            </div>
          </aside>
        </div>
      )}
    </div>
  )
}
