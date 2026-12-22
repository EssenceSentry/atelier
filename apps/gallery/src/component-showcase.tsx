import { ArrowDown, RotateCcw } from "lucide-react"
import { useRef, useState } from "react"
import { Accordion, BentoGrid, Tabs as CompositionTabs, Drawer, Tile } from "@/blocks/composition"
import { MotionIcon } from "@/blocks/motion-icon"
import { BrandMark, SectionHeader, Sparkline, StatusBadge, Thumb } from "@/blocks/primitives"
import {
  CaptionedFigure,
  Detail,
  Insight,
  ProcessDiagram,
  References,
  Steps,
  Terms,
} from "@/blocks/reading"
import { CopyButton, EmptyState } from "@/blocks/states"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Kbd } from "@/components/ui/kbd"
import { Progress, ProgressLabel } from "@/components/ui/progress"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { Toggle } from "@/components/ui/toggle"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { MotionStudy } from "./motion-study"
import type { Mode } from "./theme/board"

const sites = [
  {
    name: "North ridge",
    tag: "NR",
    scene: "Sunrise",
    takes: 16,
    levels: [10, 12, 13, 9, 12, 16, 10, 6, 8, 12, 13, 11, 12, 15, 8, 7],
  },
  {
    name: "Lake shore",
    tag: "LS",
    scene: "Lake shore",
    takes: 4,
    levels: [4, 8, 6, 12, 9, 11, 8, 12, 13, 8, 6, 7, 9, 11, 13, 8],
  },
  {
    name: "West pass",
    tag: "WP",
    scene: "Twilight",
    takes: 64,
    levels: [8, 9, 12, 10, 7, 6, 9, 10, 11, 12, 15, 13, 9, 7, 5, 6],
  },
]
export function ComponentShowcase({ onMode }: { onMode: (mode: Mode) => void }) {
  const reading = useRef<HTMLDivElement>(null)
  function replay() {
    const section = reading.current
    if (!section) return
    // Re-run only the in-view accents. Keep open details, focus and inputs.
    const nodes = [...section.querySelectorAll("[data-at-seen]")]
    for (const el of nodes) el.removeAttribute("data-at-seen")
    void section.offsetWidth
    for (const el of nodes) el.setAttribute("data-at-seen", "")
  }
  const [index, setIndex] = useState(0)
  const [query, setQuery] = useState("")
  const [saved, setSaved] = useState<string[]>([])
  const [onlySaved, setOnlySaved] = useState(false)
  const [notes, setNotes] = useState<Record<string, string>>({})
  const [goal, setGoal] = useState(16)
  const [unit, setUnit] = useState("Takes")
  const site = sites[index]
  const selected = saved.includes(site.name)
  const filtered = sites.filter(
    (s) =>
      (!onlySaved || saved.includes(s.name)) && s.name.toLowerCase().includes(query.toLowerCase())
  )
  return (
    <section className="atelier-enter space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold">
            <BrandMark />
            Atelier
          </div>
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Component showcase</h1>
          <p className="measure mt-3 text-ink-2">
            Switch between day and night, then explore the controls for three fictional recording
            sites.
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() =>
            reading.current?.scrollIntoView({
              block: "start",
              behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
                ? "instant"
                : "smooth",
            })
          }
        >
          Reading components <ArrowDown />
        </Button>
      </header>
      <MotionStudy onMode={onMode} />
      <BentoGrid aria-label="Composition">
        <Tile
          span={2}
          title="Recording levels"
          actions={
            <Drawer trigger="Inspect" title="Field sessions">
              <Accordion
                items={sites.map((site) => ({
                  id: site.tag,
                  title: site.name,
                  content: <Sparkline fluid height={84} values={site.levels} />,
                }))}
              />
            </Drawer>
          }
        >
          <CompositionTabs
            label="Location"
            items={sites.map((site) => ({
              id: site.tag,
              title: site.name,
              content: <Sparkline fluid height={94} values={site.levels} />,
            }))}
          />
        </Tile>
        <Accordion
          defaultOpen={["notes"]}
          items={[
            {
              id: "notes",
              title: "Listening notes",
              content: <Input aria-label="Listening notes" placeholder="Write a note…" />,
            },
            {
              id: "counts",
              title: "Takes by location",
              content: sites.map((site) => (
                <div key={site.tag} className="flex justify-between py-1 text-sm">
                  {site.name}
                  <strong>{site.takes}</strong>
                </div>
              )),
            },
          ]}
        />
      </BentoGrid>
      <div className="grid gap-5 lg:grid-cols-[1.25fr_1fr]">
        <Card className="min-w-0 px-2 py-6">
          <CardHeader>
            <CardTitle>Field recordings</CardTitle>
            <CardDescription>Illustrations, labels and status</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid grid-cols-3 gap-3">
              {sites.map((s, i) => (
                <button
                  type="button"
                  key={s.name}
                  aria-pressed={i === index}
                  onClick={() => setIndex(i)}
                  className="group min-w-0 space-y-2 text-left text-sm font-medium aria-pressed:text-primary-ink"
                >
                  <div className="overflow-hidden rounded-xl group-aria-pressed:ring-2 group-aria-pressed:ring-primary group-aria-pressed:ring-offset-2 group-aria-pressed:ring-offset-card">
                    <Thumb
                      seed={s.scene}
                      className="aspect-[1.35] motion-safe:transition-transform motion-safe:duration-300 group-hover:scale-105"
                    />
                  </div>
                  <span className="block">{s.name}</span>
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Avatar className="max-sm:hidden">
                <AvatarFallback>{site.tag}</AvatarFallback>
              </Avatar>
              <h2 className="text-lg">{site.name}</h2>
              <StatusBadge
                status={site.takes >= goal ? "done" : "queued"}
                label={site.takes >= goal ? "Target met" : "Below target"}
              />
              <Tooltip>
                <TooltipTrigger
                  render={
                    <Toggle
                      aria-label="Save site"
                      className="ml-auto"
                      pressed={selected}
                      onPressedChange={(p) =>
                        setSaved(p ? [...saved, site.name] : saved.filter((s) => s !== site.name))
                      }
                    >
                      <MotionIcon kind="bookmark" on={selected} />
                    </Toggle>
                  }
                />
                <TooltipContent>{selected ? "Remove from saved" : "Save this site"}</TooltipContent>
              </Tooltip>
            </div>
            <CaptionedFigure
              label="Figure 1"
              caption={`Peak amplitude in 16 successive windows at ${site.name}, in arbitrary units.`}
            >
              <Sparkline fluid height={76} values={site.levels} />
            </CaptionedFigure>
          </CardContent>
        </Card>
        <Card className="min-w-0 px-2 py-6">
          <CardHeader>
            <CardTitle>Recording target</CardTitle>
            <CardDescription>Slider, progress and comparison</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <div className="figure text-5xl">
                {site.takes}{" "}
                <span className="text-xl font-medium tracking-normal text-ink-2">
                  of {goal} takes
                </span>
              </div>
              <Button
                variant="outline"
                size="sm"
                disabled={goal === 16}
                onClick={() => setGoal(16)}
              >
                <RotateCcw />
                Reset
              </Button>
            </div>
            <Progress value={Math.min(100, (100 * site.takes) / goal)}>
              <ProgressLabel>
                {site.takes >= goal ? "Target met" : `${goal - site.takes} more needed`}
              </ProgressLabel>
            </Progress>
            <Separator />
            <div className="flex justify-between text-sm">
              <span>Target per site</span>
              <strong className="num">{goal}</strong>
            </div>
            <Slider
              aria-label="Target per site"
              min={4}
              max={64}
              step={4}
              value={[goal]}
              onValueChange={(v) => setGoal(Array.isArray(v) ? v[0] : v)}
            />
            <Insight
              title={`${sites.filter((s) => s.takes >= goal).length} of 3 sites meet the target`}
            >
              The target applies to every site. Each site keeps its own notes and saved status.
            </Insight>
          </CardContent>
        </Card>
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="min-w-0 px-2 py-6">
          <CardHeader>
            <CardTitle>Collection</CardTitle>
            <CardDescription>Filter, table and selection</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3">
              <Input
                className="min-w-0 flex-1"
                type="search"
                aria-label="Filter sites"
                placeholder="Filter sites"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <label htmlFor="saved-sites" className="flex items-center gap-2 text-sm">
                <Switch id="saved-sites" checked={onlySaved} onCheckedChange={setOnlySaved} />
                Saved only
              </label>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge variant="outline">
                {filtered.length} / {sites.length} shown
              </Badge>
              <ToggleGroup
                aria-label="Measure"
                value={[unit]}
                onValueChange={(v) => {
                  if (v[0]) setUnit(v[0])
                }}
              >
                {["Takes", "Remaining"].map((name) => (
                  <ToggleGroupItem value={name} key={name}>
                    {name}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </div>
            {filtered.length ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Site</TableHead>
                    <TableHead className="text-right">{unit}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((s) => (
                    <TableRow key={s.name} data-state={s === site ? "selected" : undefined}>
                      <TableCell>
                        <Button variant="link" onClick={() => setIndex(sites.indexOf(s))}>
                          {s.name}
                        </Button>
                      </TableCell>
                      <TableCell className="text-right">
                        {unit === "Takes" ? s.takes : Math.max(0, goal - s.takes)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <EmptyState
                title="No sites match"
                action={
                  <Button
                    onClick={() => {
                      setQuery("")
                      setOnlySaved(false)
                    }}
                  >
                    Show all sites
                  </Button>
                }
              />
            )}
          </CardContent>
        </Card>
        <Card className="min-w-0 px-2 py-6">
          <CardHeader>
            <CardTitle>Site notebook</CardTitle>
            <CardDescription>Notes stay in this session.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Select
              value={site.name}
              onValueChange={(v) => {
                const i = sites.findIndex((s) => s.name === v)
                if (i >= 0) setIndex(i)
              }}
            >
              <SelectTrigger aria-label="Choose site">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {sites.map((s) => (
                  <SelectItem key={s.name} value={s.name}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Tabs defaultValue="notes">
              <TabsList aria-label="Notebook sections">
                <TabsTrigger value="notes">Notes</TabsTrigger>
                <TabsTrigger value="summary">Summary</TabsTrigger>
              </TabsList>
              <TabsContent value="notes" className="space-y-3">
                <Textarea
                  aria-label={`Notes for ${site.name}`}
                  value={notes[site.name] ?? ""}
                  onChange={(e) => setNotes({ ...notes, [site.name]: e.target.value })}
                  placeholder="Describe the recording conditions…"
                />
                <span className="text-xs text-muted-foreground">
                  Use <Kbd>Tab</Kbd> to move to the next control.
                </span>
              </TabsContent>
              <TabsContent value="summary">
                <ScrollArea className="h-32">
                  <p className="break-words whitespace-pre-wrap">
                    {notes[site.name] || "No notes for this site yet."}
                  </p>
                </ScrollArea>
                <CopyButton
                  label="Copy summary"
                  value={`${site.name} · ${site.takes} takes\n${notes[site.name] ?? ""}`}
                />
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
      <div className="panel flex scroll-mt-5 flex-col gap-7 p-6" ref={reading}>
        <SectionHeader
          level="h2"
          title="Reading components"
          eyebrow="Explanation and evidence"
          actions={
            <Button variant="ghost" size="sm" className="motion-reduce:hidden" onClick={replay}>
              <RotateCcw /> Replay motion
            </Button>
          }
        />
        <CaptionedFigure
          label="Figure 1"
          caption={`The highest amplitude at ${site.name} was ${Math.max(...site.levels)} in window ${site.levels.indexOf(Math.max(...site.levels)) + 1}. Each trace uses its own vertical scale.`}
        >
          <ProcessDiagram
            items={[
              [0, 5],
              [5, 10],
              [10, 16],
            ].map(([start, end]) => {
              const segment = site.levels.slice(start, end)
              return {
                title: `Windows ${start + 1}–${end}`,
                figure: <Sparkline fluid height={48} values={segment} />,
                text: `${site.name} · Peak amplitude ${Math.max(...segment)}`,
              }
            })}
          />
        </CaptionedFigure>
        <div className="at-pair">
          <Steps
            items={[
              { title: "Choose a site", text: "Select a landscape or a table row." },
              {
                title: "Set the target",
                text: "The progress bar stops at the target. The count shows every take.",
              },
              {
                title: "Record a note",
                text: "Open Summary to copy the selected site’s count and notes.",
              },
            ]}
          />
          <div className="grid content-start gap-3">
            <Terms
              items={[
                { title: "Take", text: "A single recording at one site." },
                { title: "Window", text: "A time interval within a recording." },
              ]}
            />
            <Detail title="How are the counts calculated?">
              Remaining takes equal the target minus the recorded count, with a minimum of zero.
            </Detail>
          </div>
        </div>
        <References
          items={[
            {
              title: "Example data",
              text: "The recording counts and amplitude values are illustrative. No audio was collected.",
            },
          ]}
        />
      </div>
    </section>
  )
}
