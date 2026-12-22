import { Search } from "lucide-react"
import { useState } from "react"
import { AppBar } from "@/blocks/app-bar"
import { type ChannelEvidence, ChannelRow } from "@/blocks/channel-row"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
// Public-domain NASA and SpaceX photographs from https://scikit-image.org/docs/stable/api/skimage.data.html
import astronaut from "./astronaut.jpg"
import field from "./deep-field.jpg"
import launch from "./launch.jpg"

const examples: ChannelEvidence[] = [
  {
    id: "orbital-notes",
    name: "Orbital Notes",
    badges: [
      { label: "Science · Yes", tone: "accent" },
      { label: "Reviewed", tone: "positive" },
    ],
    metadata: ["Long-form", "Rank 12", "Model score 0.927"],
    rationale: "The examples cover spaceflight, telescope observations and launch operations.",
    description: "Field notes on space science and the people who do it.",
    details: [{ label: "Reviewer votes", value: "Two of three reviewers cited the launch image." }],
    videos: [
      {
        id: "launch",
        title: "A night launch at Cape Canaveral",
        thumbnail: launch,
        citations: { count: 2, total: 3 },
      },
      {
        id: "collins",
        title: "Eileen Collins: Space Pioneer",
        thumbnail: astronaut,
        href: "https://www.youtube.com/watch?v=SMlCj6og5JA",
      },
      { id: "field", title: "What a deep-field exposure reveals", thumbnail: field },
      { id: "orbit", title: "How engineers choose a launch window" },
      {
        id: "optics",
        title: "Reading a telescope exposure",
        originalTitle: "Interpretar una exposición",
      },
      { id: "archive", title: "A tour of the mission archive" },
    ],
  },
  {
    id: "night-log",
    name: "The Night Log",
    badges: [{ label: "Science · Unlabeled" }],
    metadata: ["Format unknown"],
    evidenceNote: "Only titles were supplied for review.",
    videos: [
      { id: "guide", title: "Tracking the night sky" },
      { id: "notes", title: "Planning an observation" },
    ],
  },
  { id: "archive", name: "Archive feed", metadata: ["Awaiting review"], videos: [] },
]

type Status = "reviewed" | "open" | "empty"
const statusOf = (channel: ChannelEvidence): Status =>
  channel.videos.length === 0
    ? "empty"
    : channel.badges?.some((badge) => badge.label === "Reviewed")
      ? "reviewed"
      : "open"
const FILTERS = [
  ["all", "All"],
  ["open", "To review"],
  ["reviewed", "Reviewed"],
  ["empty", "No evidence yet"],
] as const
type Filter = (typeof FILTERS)[number][0]

export function ChannelRowsScreen() {
  const [filter, setFilter] = useState<Filter>("all")
  const [query, setQuery] = useState("")
  const needle = query.trim().toLowerCase()
  const count = (value: Filter) =>
    value === "all" ? examples.length : examples.filter((c) => statusOf(c) === value).length
  const shown = examples.filter(
    (channel) =>
      (filter === "all" || statusOf(channel) === filter) &&
      (!needle ||
        channel.name.toLowerCase().includes(needle) ||
        channel.videos.some((video) => video.title.toLowerCase().includes(needle)))
  )
  return (
    <div className="min-h-svh">
      <AppBar product="Channel review" crumbs={["Evidence rows"]} />
      <main className="atelier-enter mx-auto max-w-[1360px] space-y-5 px-4 py-6 md:px-6">
        <header className="space-y-2">
          <h1 className="text-[28px] leading-tight">Channel evidence</h1>
          <p className="text-sm text-muted-foreground">
            Illustrative channels and review decisions. Sample photographs courtesy of NASA and
            SpaceX.
          </p>
        </header>
        {/* Where the list stands, and the two ways to narrow it. */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <div
            className="flex max-w-full gap-1 overflow-x-auto rounded-lg bg-muted p-1"
            role="tablist"
            aria-label="Channels shown"
          >
            {FILTERS.map(([value, label]) => (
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
                <span className="num text-xs text-muted-foreground">{count(value)}</span>
              </button>
            ))}
          </div>
          <div className="relative ml-auto w-full sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Find a channel or a video title"
              placeholder="Find a channel or video"
              className="pl-9"
            />
          </div>
        </div>
        {shown.length === 0 ? (
          <div className="panel space-y-3 p-10 text-center">
            <p className="text-sm text-muted-foreground">
              No channel matches{needle ? ` “${query.trim()}”` : ""} in this view.
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setFilter("all")
                setQuery("")
              }}
            >
              Show all channels
            </Button>
          </div>
        ) : (
          shown.map((channel) => <ChannelRow key={channel.id} channel={channel} />)
        )}
      </main>
    </div>
  )
}
