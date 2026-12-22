const A = Atelier
const { block: b, slot } = A.modules.composition
const { createElement: h, useState, useId } = A.React
const book = A.notebook({
  title: "Atelier · Composition studio",
  layout: "explainer",
  navigation: "top",
})
const tools = A.toolbar(book.header, { label: "Page actions" })
const replay = A.element("button", "at-button studio-replay", "Replay motion")
const ns = "http://www.w3.org/2000/svg"
const icon = document.createElementNS(ns, "svg")
icon.setAttribute("viewBox", "0 0 24 24")
icon.setAttribute("aria-hidden", "true")
const arrow = document.createElementNS(ns, "path")
arrow.setAttribute("d", "M3 12a9 9 0 1 0 3-6.7L3 8m0-5v5h5")
arrow.setAttribute("fill", "none")
arrow.setAttribute("stroke", "currentColor")
arrow.setAttribute("stroke-width", "2")
arrow.setAttribute("stroke-linecap", "round")
arrow.setAttribute("stroke-linejoin", "round")
icon.append(arrow)
replay.prepend(icon)
replay.onclick = () => {
  const seen = [...document.querySelectorAll("[data-at-seen]")].filter((el) => {
    const box = el.getBoundingClientRect()
    return box.height && box.bottom > 0 && box.top < innerHeight
  })
  for (const el of seen) el.removeAttribute("data-at-seen")
  document.body.getBoundingClientRect()
  for (const el of seen) el.setAttribute("data-at-seen", "")
}
tools.append(replay)
book.themeToggle(tools)
const show = (id, navLabel, title, eyebrow, render) =>
  A.mount("composition", book.cell({ id, title, navLabel, eyebrow }).view, { render })
const sessions = [
  {
    id: "ridge",
    title: "North ridge",
    time: "05:42",
    length: "18:24",
    takes: 8,
    detail: "A gust crosses the ridge just before the first birdsong.",
  },
  {
    id: "lake",
    title: "Glass lake",
    time: "06:18",
    length: "12:06",
    takes: 5,
    detail: "Small waves break against the stones in pairs.",
  },
  {
    id: "pass",
    title: "West pass",
    time: "07:10",
    length: "21:10",
    takes: 9,
    detail: "A low wind carries the sound of bells up the pass.",
  },
]
// check-colours: off Fixed inks for three original screen-printed landscapes.
const inks = [
  [
    "#9992ff",
    "#ffc2be",
    "#ffe1aa",
    "#fff4d1",
    "#c05d94",
    "#984ba4",
    "#6943b6",
    "#423da8",
    "#292976",
    "#141944",
  ],
  [
    "#5f73d0",
    "#97c8ff",
    "#f5d5ec",
    "#fff9ed",
    "#9a9ddf",
    "#717fcd",
    "#5a5eb7",
    "#353b90",
    "#242867",
    "#10183a",
  ],
  [
    "#ff8067",
    "#ffb187",
    "#ffdda0",
    "#ffffd3",
    "#f08169",
    "#c25865",
    "#954362",
    "#642c5e",
    "#412453",
    "#211838",
  ],
]
// check-colours: on
function Landscape({ index }) {
  const id = useId()
  const c = inks[index]
  const layers = Array.from({ length: 6 }, (_, j) => {
    const edge = Array.from({ length: 181 }, (_, k) => {
      const x = k * 4,
        t = x / 720
      const y =
        151 +
        j * 32 +
        Math.sin(t * 6 + index + j * 1.6) * 30 +
        Math.sin(t * 17 + j + index) * 12 +
        Math.sin(t * 47 + j * 0.7) * 4 +
        Math.sin(k * 2.6) * 1.6
      return `${(k ? "L" : "M") + x} ${y.toFixed(1)}`
    }).join("")
    return h(
      "g",
      { key: j, style: { "--ridge": j } },
      h("path", { d: `${edge}V400H0Z`, fill: c[4 + j] }),
      ...[6, 12, 18].map((y) =>
        h("path", {
          key: y,
          d: edge,
          fill: "none",
          stroke: c[3],
          opacity: 0.16,
          transform: `translate(0 ${y})`,
        })
      )
    )
  })
  return h(
    "svg",
    {
      viewBox: "0 0 720 360",
      className: "studio-land",
      role: "img",
      "aria-label": `Illustration of ${sessions[index].title} at sunrise`,
      key: index,
    },
    h(
      "defs",
      null,
      h(
        "linearGradient",
        { id, x2: 0, y2: 1 },
        ...c
          .slice(0, 3)
          .map((color, i) => h("stop", { key: color, offset: i * 0.26, stopColor: color }))
      )
    ),
    h("rect", { width: 720, height: 360, fill: `url(#${id})` }),
    ...[101, 81, 60].map((r) =>
      h("circle", {
        key: r,
        cx: 490 - index * 126,
        cy: 119,
        r,
        fill: c[3],
        opacity: r === 60 ? 1 : 0.16,
      })
    ),
    ...layers
  )
}
const art = (index) => h(Landscape, { index })
const line = (name, value) =>
  h("div", { className: "studio-line", key: name }, h("span", null, name), h("strong", null, value))
function wave(seed) {
  return h(
    "div",
    { className: "studio-wave", "aria-hidden": true },
    ...Array.from({ length: 65 }, (_, i) =>
      h("i", {
        key: i,
        style: {
          height: `${7 + Math.abs(Math.sin(i * 0.53 + seed) * Math.sin(i * 0.12 + seed)) * 91}%`,
          "--bar": i,
        },
      })
    )
  )
}
const entry = (id, title, content) => ({ id, title, content })
const pages = sessions.map((s, i) =>
  entry(s.id, s.title, b("Figure", { caption: s.detail }, art(i)))
)
function Album() {
  const [id, pick] = useState("ridge")
  const i = sessions.findIndex((s) => s.id === id)
  const s = sessions[i]
  return b(
    "Stack",
    {},
    b(
      "BentoGrid",
      {},
      b(
        "Tile",
        {
          span: 2,
          title: "Field recordings",
          actions: b("Lightbox", { title: s.title, trigger: "Enlarge" }, art(i)),
        },
        b("Tabs", { value: id, onChange: pick, items: pages, label: "Recording location" })
      ),
      b(
        "PanelStack",
        {},
        b(
          "Tile",
          { title: "Duration", variant: "featured", className: "studio-feature" },
          h("div", { className: "studio-value", key: id }, s.length),
          wave(i)
        ),
        b(
          "Spotlight",
          {},
          b(
            "Panel",
            { title: "Session log" },
            line("First take", s.time),
            line("Recordings", s.takes),
            line("Sample rate", "48 kHz")
          )
        )
      )
    ),
    b(
      "Grid",
      { columns: 2 },
      b("Accordion", {
        defaultOpen: ["note"],
        items: [
          entry(
            "note",
            "Listening notes",
            h("input", {
              className: "studio-input",
              "aria-label": "Listening notes",
              defaultValue: "Keep the opening ten seconds.",
            })
          ),
          entry("metadata", "Recording setup", "Stereo pair · 24-bit WAV · 48 kHz"),
          entry("session", "Location notes", s.detail),
        ],
      }),
      b(
        "Stack",
        {},
        b(
          "ExpandableCard",
          { title: "Session summary", summary: "22 takes across three locations" },
          b("AnimatedList", { compact: true }, ...sessions.map((x) => line(x.title, x.length)))
        ),
        b(
          "CollapsiblePanel",
          { title: "Component names" },
          "BentoGrid, Tile, PanelStack, Spotlight, Panel, Tabs, Accordion, ExpandableCard and CollapsiblePanel."
        )
      )
    )
  )
}
show("tiles", "Tiles", "Field sessions", "Bento grid · Tabs · Accordion", () => h(Album))
function Desk() {
  const [id, pick] = useState("ridge")
  const i = sessions.findIndex((s) => s.id === id)
  const s = sessions[i]
  const [mode, choose] = useState("art")
  return b(
    "Stack",
    {},
    b(
      "Workspace",
      {
        controls: b(
          "ControlPanel",
          { title: "Locations" },
          b(
            "TileGrid",
            { columns: 1 },
            ...sessions.map((x, j) =>
              b(
                "PreviewTile",
                {
                  key: x.id,
                  "aria-label": x.title,
                  onClick: () => pick(x.id),
                  "aria-pressed": x.id === id,
                },
                art(j),
                x.title
              )
            )
          )
        ),
        side: b(
          "SidePanel",
          { title: "View" },
          b("SegmentedControl", {
            label: "Preview",
            items: [
              { id: "art", title: "Artwork" },
              { id: "audio", title: "Wave" },
            ],
            value: mode,
            onChange: choose,
          }),
          b(
            "Inspector",
            { title: "Inspector" },
            line("Start", s.time),
            line("Takes", s.takes),
            b("Collapsible", { title: "Field note" }, s.detail)
          )
        ),
        bottom: b("BottomPanel", { title: "Recording log" }, log),
      },
      b("Panel", { title: s.title, note: s.detail }, mode === "art" ? art(i) : wave(i))
    ),
    b(
      "Section",
      { title: "Split pane", note: "Drag the slider to change the space given to each side." },
      b("SplitPane", { side: b("Inset", { title: s.title }, s.detail) }, art(i))
    )
  )
}
const log = slot((host) =>
  A.mount("table", host, {
    data: sessions,
    search: false,
    columns: [
      { key: "title", title: "Location" },
      { key: "time", title: "Start" },
      { key: "length", title: "Duration" },
      { key: "takes", title: "Takes", numeric: true },
    ],
  })
)
show("desk", "Workspace", "Recording desk", "Control panel · Inspector · Bottom panel", () =>
  h(Desk)
)
const stages = sessions.map((s, i) => ({ title: s.title, text: s.detail, figure: art(i) }))
show("browse", "Navigation", "Browse the collection", "Stepper · Carousel · Master detail", () =>
  b(
    "Stack",
    {},
    b(
      "Grid",
      { columns: 2 },
      b(
        "Panel",
        { title: "Route" },
        b("Stepper", {
          label: "Route",
          items: sessions.map((s, i) => entry(s.id, s.time, pages[i].content)),
        })
      ),
      b("Carousel", { label: "Locations", items: pages })
    ),
    b(
      "Surface",
      {},
      b("MasterDetail", {
        label: "Recording",
        items: sessions.map((s, i) => entry(s.id, s.title, b("Stack", {}, wave(i), s.detail))),
      })
    )
  )
)
show(
  "overlays",
  "Overlays",
  "Open a closer view",
  "Dialog · Drawer · Popover · Hover card · Lightbox",
  () =>
    b(
      "Row",
      {},
      ...["Dialog", "Drawer", "Popover", "HoverCard", "Lightbox"].map((name, i) =>
        b(name, { key: name, title: sessions[i % 3].title, trigger: name }, pages[i % 3].content)
      )
    )
)
show("compare", "Comparison", "Across the pass", "BeforeAfter · Comparison · Diff", () =>
  b(
    "Stack",
    {},
    b("BeforeAfter", {
      before: art(0),
      after: art(2),
      beforeLabel: "North ridge",
      afterLabel: "West pass",
    }),
    b("Comparison", {
      leftLabel: "North ridge",
      rightLabel: "West pass",
      left: wave(0),
      right: wave(2),
    }),
    b("Diff", {
      lines: [
        { id: "rate", kind: "context", text: "Sample rate   48 kHz" },
        { id: "a", kind: "remove", text: "Takes         8" },
        { id: "b", kind: "add", text: "Takes         9" },
      ],
    })
  )
)
show("story", "Story", "A walk at dawn", "Hero · Chapter · Margin note · Timeline", () =>
  b(
    "Stack",
    {},
    b(
      "Hero",
      { title: "The first hour of light", variant: "featured" },
      b(
        "MarginNote",
        { note: "Field notes / 05:42–07:10" },
        "The first microphone catches a gust on the ridge. At the water’s edge, each wave leaves a pause long enough to hear the next one coming."
      )
    ),
    b("Chapter", { title: "Three listening posts" }, b("Process", { items: stages })),
    b(
      "StickySection",
      {
        sticky: b(
          "Card",
          {},
          b(
            "CardHeader",
            {},
            b("CardTitle", {}, "Route timeline"),
            b("CardDescription", {}, "Morning recordings")
          ),
          b(
            "CardContent",
            {},
            b("Timeline", { items: sessions.map((s) => entry(s.id, s.time, s.title)) })
          )
        ),
      },
      b(
        "Stack",
        {},
        b("Steps", { items: stages }),
        b(
          "Callout",
          { title: "Listening tip" },
          "Compare the quiet gaps between sounds.",
          b(
            "Reveal",
            { title: "Why the gaps matter" },
            "The quietest moments reveal what the wind masks."
          )
        )
      )
    ),
    b(
      "Section",
      { title: "Scroll through the route" },
      b("Scrollytelling", {
        label: "Dawn walk",
        items: sessions.map((s, i) => ({ ...entry(s.id, s.title, s.detail), visual: art(i) })),
      })
    ),
    b("Cover", { title: "West pass", note: "Last stop · 07:10" }, art(2)),
    b("Footnote", {}, "Illustrative sessions. All landscapes and waveforms are generated locally.")
  )
)
