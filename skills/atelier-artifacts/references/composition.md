# Compose complex notebooks

## Nested components

Start with the portable `composition` recipe or add `"composition"` and
the families for your nested widgets to the manifest. This adapter uses the
shared React components from Atelier. It accepts text, elements, lists of
elements and mounted widgets in the same tree.

```js
const cell = book.cell({id:"recordings", title:"Recordings"})
const {block, slot} = Atelier.modules.composition
const log = slot(host => Atelier.mount("table", host, {columns, data}))
const items = [
  {id:"records", title:"Takes", content:log},
  {id:"notes", title:"Notes", content:"Recorded at first light."}
]
Atelier.mount("composition", cell.view, {
  render: () => block("Workspace", {
    side: block("Inspector", {title:"Location"}, "North ridge")
  }, block("Panel", {title:"Session"}, block("Tabs", {label:"Session views", items})))
})
```

Return the mounted handle or a cleanup function from each slot. Keep the
slot callback stable to retain the widget across updates. Use a separate
host for each instance. `Tabs` and disclosures keep hidden children mounted.
Use the notebook's lazy tabs below for expensive, deferred initialization.

| Purpose | Components |
|---|---|
| Surfaces | Surface, Panel, PanelHeader, Card, Tile, PreviewTile, Inset |
| Arrangement | Stack, Row, Grid, TileGrid, BentoGrid, PanelStack, SplitPane |
| Disclosure | Accordion, Collapsible, CollapsiblePanel, ExpandableCard, Reveal |
| Navigation | Tabs, SegmentedControl, Stepper, Carousel |
| Workspaces | Workspace, SidePanel, Inspector, ControlPanel, BottomPanel |
| Overlays | Dialog, Drawer, Popover, HoverCard, Lightbox |
| Reading | Section, Chapter, Figure, Callout, MarginNote, Footnote |
| Comparison | Comparison, BeforeAfter, Diff, MasterDetail |
| Sequences | Timeline, Steps, Process, AnimatedList |
| Presentation | Hero, Cover, Spotlight, StickySection, Scrollytelling |

Use `title`, `actions` and `note` on panels, `span` on bento tiles, and
`controls`, `side` and `bottom` to add independent workspace regions.
Use stable item IDs. Accordion takes an array of IDs for `defaultOpen`
and allows multiple sections with `multiple:true`. Navigation accepts
`label`, `items`, and either `defaultValue` or a controlled `value` and
`onChange(id)`. Overlay triggers wrap their label in a button. Scrollytelling
adds a `visual` to each item. The recipe demonstrates each pattern.

Entrances, disclosure, selection and overlay transitions are built in.
Reduced motion shows the final state immediately. Add a custom animation
only when the content itself needs one.

## Fixed workspaces

Use a **workspace** when controls, a main visualization and its linked supporting
views must stay visible together. Use ordinary notebook cells for independent
outputs, long prose and media galleries. The notebook scrolls between these units.

```js
const cell = book.cell({id:"review",title:"Review records",controls:true});
const views = Atelier.workspace(cell,{
  main:"Evidence chart", side:"Selected record", bottom:"Record decisions"
});
Atelier.mount("vega",views.main,{spec});
Atelier.mount("markdown",views.side,{source:details});
Atelier.mount("table",views.bottom,{data:rows,columns,pageSize:4,search:false});
Atelier.field(views.controls,{label:"Group",options:["All","A","B"],onChange:refresh});
```

`main` is always present (default title: Main view); `side` and `bottom` are optional panel titles. The helper
returns those host elements plus `controls`, `headers`, `root`, `focus(name)` and
`destroy()`. Mount one widget or a tab group in each host. Put linked filter and
selection state in one source of truth. `focus("side")` reveals selected details
on small screens and keeps the desktop workspace in place. Header actions can use
`views.headers.main`; canvas snapshots still use `Atelier.canvasLink`.

Desktop windows at least 1100px wide and 700px high get a bounded workspace.
The main view, side inspector, bottom records and control rail fit the viewport;
long records/details scroll inside their own pane. Shorter/narrower windows stack
the parts. Unit Vega plots, Plotly, Flow, Mermaid, JSON and JSXGraph respond to
panel size, including height-only resizing. Complex faceted figures retain their
native layout and may scroll within the pane; `fit:false` preserves explicit Vega
dimensions. Custom plots still warrant mark/label checks.

Use `search:false` on a workspace table when its search already lives in the left
rail. Pagination and headers stay visible while rows scroll. Use tabs for
alternative details, retaining their state; do not put simultaneously important
main/auxiliary views in separate tabs. Keep controls specific to a detail tab in a
group hidden by the tab's `onChange` callback. See `complex-review` and
`architecture-explorer` for complete linked patterns.

`recommend` demonstrates dropdown-first assignment to X, Y, color, size and mark,
with the active plot, ranked alternatives and source records visible together.
The native CompassQL query remains available; ranking does not establish a
statistical claim about the data.

Use `ui-patterns` alongside the family recipe. Keep one controlled widget and its
related views in one cell. Give separate tasks their own cells; sidebar anchors
are automatic. Avoid custom CSS and manual pixel widths for ordinary UI.

```js
const cell = book.cell({id:"review",title:"Review records",controls:true});
const layout = Atelier.stack(cell.view); // shared vertical gap
Atelier.notice(layout,{title:"Illustrative data",text:"Supplied fixture records."});
const summary = Atelier.metrics(layout,[{label:"Records",value:rows.length,note:"Local"}]);
const views = Atelier.tabs(layout,{
  label:"Record views",
  items:[
    {id:"table",label:"Records",render:panel=>Atelier.mount("table",panel,{data:rows,columns})},
    {id:"details",label:"Details",render:panel=>Atelier.mount("markdown",panel,{source:detail})}
  ]
});
await views.ready;
```

Tabs share one row, which slides toward the pointer at either end when they don't fit.
They mount only on first selection. Return a handle (or array of handles) from
`render` so readiness and cleanup are managed. Panels remain mounted: table state,
drafts, camera positions and training state survive switching. `await views.select(id)`
opens a panel; `views.panel(id)`, `views.value`, `views.destroy()` are available.
To refresh an unmounted detail view, update your selected record variable; its
render callback must read the latest value. Update mounted handles using complete
options. Never remount a whole workspace for one selection.
Keep callbacks in a single options factory so an update does not drop them.
For Flow selection/highlights, `handle.api.flow.setNodes(updater)` retains dragged
positions and avoids relayout. Table Inspect can call `book.go("details")` to
reveal a distant detail cell; selecting diagram nodes need not move the notebook.

`Atelier.stack(parent,{compact:true})` groups related blocks with a smaller gap.
Pass a stack directly to `Atelier.mount`: it creates an owned child slot, keeping
neighboring notices, metrics and widgets intact. Destroy removes that slot.
`Atelier.toolbar(parent,{label:"Record actions"})` wraps actions responsively.
`Atelier.button(label,action,parent,{variant:"primary"|"secondary"|"ghost"|"danger",
busyLabel:"Saving…",disabled:false,title:"…"})` awaits async work and shows errors.
Choose one primary action per task; inspection and view controls are secondary.
Action callbacks receive their button; set `.disabled` when the action is unavailable.

`Atelier.field(parent,{label,type,value,onChange,description,...nativeAttributes})`
supports select, textarea, search, text, checkbox, number and range. Range fields
display their value; `format:value=>...` formats it. It returns the native control,
so reset it by assigning `.value` or `.checked` alongside application state.
Use a visible label for each control and a note for a saved/local/unsaved state.
Put the fields that drive one chart in `Atelier.fields(parent)`: they share a row, a
menu gets room for its longest option, and they wrap on a phone.

`Atelier.metrics(parent,items)` returns `{root,update(items),destroy()}` with
`{label,value,note?}` items. `Atelier.notice(parent,{title,text,tone})` uses info,
success, warning or error. Prefer notices for durable state, not repeated alerts.

Derive `visibleRows` once for a shared filter and update all intended linked views.
Store decisions/drafts in the complete dataset using stable ids. Preserve them
when filtering, sorting or switching tabs. Make an empty result useful and
recoverable: Vega shows a shared empty message for an empty direct `data.values`;
tables retain their toolbar. Put reset in the control rail. Use supplied local
images/assets and label scripted chat; never invent a service connection.

Check populated and empty states, selected details, async busy actions, tab round
trips, exports and desktop→phone→desktop resizing with the automated checker and
task-specific browser interactions. Library-owned UI needs no per-artifact visual
inspection. New chart labels and diagram topology still warrant overlap checks.

## Illustrated explainers

Use the `explainer` recipe for a reading sequence. Open with a cover: `cover: true`
pairs the title and description with a live scene. Use short navigation labels and
let each section title make a claim. The options work in every layout.

```js
const book = Atelier.notebook({title:"Repeated measurements",layout:"explainer",navigation:"top"})
book.cell({id:"overview",navLabel:"Cover",title:"Finding a signal in noise",cover:true,
  artwork:"waves",description:"How many recordings cut the noise in half?"})
const section = book.cell({id:"model",navLabel:"Model",eyebrow:"Assumptions",
  title:"Four independent takes halve the noise SD",ornament:"knot",tone:"night"})
const {left,right} = Atelier.pair(section.view)
Atelier.steps(left, [{title:"Align the takes",text:"Compare the same instant in each recording."},
  {title:"Average",text:"Add the aligned values and divide by four."}])
Atelier.terms(right, [{term:"SD",text:"Standard deviation across repeated measurements."}])
Atelier.insight(right, {tone:"warning",title:"Shared errors persist",
  text:"Noise common to all takes survives averaging."})
```

Mount charts into `figure(parent, {title, label, caption}).view` and update its
returned `text.textContent` with the selection. `title` states the finding above
the chart. A long caption moves beside the chart on a wide card, where it stays in
view while a tall chart scrolls past; set `side` to choose. An `insight` that answers a control changes with `note.update({title,
text, tone})` and keeps its height, so the page below holds still. `steps` run
across a wide card and down a phone. Use `processDiagram(parent,
[{title, text}, …]).views` for the graphics of an ordered sequence.
Mount optional math or code in `detail(parent, {title}).view`.
Finish with `references(parent, [{id, title, href, text}])` for source notes.
Reading blocks require only core. Declare the families used inside them.
The notebook draws process graphics, connects step numbers and accents
definitions, quotes, math, captions and code as the reader reaches them.
Give Markdown its whole text in one block, with a heading for each idea, so it
can balance the columns. Splitting it across cells or `pair` defeats that.
Keep text visible from the first frame. Let the built-in motion run once
and avoid adding another entrance to the containing cell. With reduced
motion, all content appears in its final state.

When a form already controls an image comparison, pass `showSlider: false`
to the media adapter and update its `position` from that one control.

## Compact dashboards and figures

Start from `listening-report` for a page of linked summaries. A dashboard has
no sidebar. Its wide and narrow columns stack in source order below 901px.
Use a tall wide cell followed by two narrow cells, or pair one wide cell
with one narrow cell. Other cells span both columns. Put shared actions in
`Atelier.toolbar(book.header)` and label the selection with `aria-pressed`.

```js
const book = Atelier.notebook({title:"Review progress",layout:"dashboard"})
const lead = book.cell({id:"progress",title:"Reviewed",span:"wide",tall:true})
const stack = Atelier.stack(lead.view)
const gauge = Atelier.gauge(stack,[
  {label:"Current",fraction:reviewed/total},
  {label:"Baseline",fraction:baseline}
])
Atelier.ranking(stack,{data:groups,total,format:n=>n.toLocaleString()})
const count = book.cell({id:"count",title:"Records",span:"narrow"})
Atelier.metrics(count.view,[{label:"Records",value:total,featured:true,
  figure:{type:"columns",values:weekly,label:"Weekly records"}}])
const split = book.cell({id:"split",title:"By source",span:"narrow"})
Atelier.donut(split.view,{data:sources})
```

Every figure here is in the portable core. Each returns `root` and `destroy()`.
Use `Atelier.tokens(book.root)` for custom marks in a dashboard.

Lines and bars for a simple page need no chart library:

```js
const {view} = Atelier.figure(section.view, {title:"Most of the gain comes early",
  label:"Figure 1", caption:"Share finished by day. The band covers the middle 80%."})
const chart = Atelier.trend(view, {label:"Share finished by day",
  series:[{label:"This year",points,band,bandLabel:"Middle 80%"},{label:"Last year",points:before,dash:true}],
  x:{label:"Days"}, y:{format:v => `${Math.round(100*v)}%`,min:0,max:1}, at:14})
Atelier.amounts(section.view, {label:"Finished by subject",
  names:{from:"Last year",value:"This year"}, format:v => `${v}%`,
  rows:[{label:"Crime",from:61,value:78},{label:"Travel",note:"Guides excluded",from:44,value:51}]})
Atelier.spans(section.view, {label:"Recordings we still have", x:{min:"2026-03-01",max:"2026-05-31"},
  rows:[{label:"Old archive",color:"muted",spans:[{to:"2026-03-29"}]},
    {label:"New archive",spans:[{from:"2026-04-20"}]}],
  zones:[{from:"2026-03-30",to:"2026-04-19",label:"Nothing kept"}]})
```

- `trend` draws up to six `{label, points}` series of `[x, y]`, over a linear axis
  or `x.scale:"log"`. A series takes `band` as `[x, low, high]`, `bandLabel`, `dash`,
  `area` and `color`. The chart takes `at` (a marked x), `rules:[{x|y, label}]`,
  `zones:[{from, to}]` and `height`. Its values follow the pointer or the arrow keys.
  `update({series})` moves the lines to new values. When a control changes the chart,
  fix `x` and `y` with `min` and `max`, so the axes hold still and only the marks move.
- `amounts` puts items on one shared scale. Rows with only a `value` are bars from
  zero, and `max` makes each a share of that whole. Rows with `from` show where a
  value came from, and rows with `low` and `high` show a range. `group` colours rows
  and adds a legend. Neighbouring rows with the same `heading` sit under it.
  `reference:{value,label}` marks a line. Each row shows its value.
- `spans` shows when things ran, were kept or booked: a row for each item, with one or
  more `{from, to}` stretches on a shared axis. Dates are `"YYYY-MM-DD"` and a stretch
  includes its last day. Plain numbers work too, such as the seconds of an agent's run.
  Leave out `from` for one that began before the axis and `to` for one still going; that
  end fades out. A row takes `note` and `color` (`"muted"` for what is over), and a stretch
  takes `label`, `color` and `faint`. `zones:[{from,to,label}]` shades a gap, and
  `rules:[{x,label}]` marks a day. Name colours with `key:[{label,color,mark:"faint"}]`.
  Hovering or tapping gives the exact dates. `update({x:{min,max}})` glides to another period.
- `draw(parent,{label,paint})` is for a small diagram of your own. `paint({width,
  small, add, text})` returns the height and runs again when the width changes, so
  text stays one size. `legend(parent,[{label,color,mark}])` names the marks.
- A colour is a series slot from 1 to 6, `"muted"` or `"ink"`. The next series takes
  the next slot, and an item keeps its colour when others leave.

- `gauge` accepts one or two short labels and fractions from 0 to 1.
  Call `update(items)` with the same number of arcs for a smooth change.
- `ranking` takes ordered `{label,value}` rows from zero to `total`.
  Use a meaningful positive denominator. Refresh with `update({data,total,format})`.
- `donut` takes one to six nonnegative `{label,value}` rows that sum to a
  positive number. Its `index` selects a segment. Hover previews a segment
  and clicking or activating a legend button pins it.
- `Atelier.bars(parent,{label,data,format,index})` shows up to 60 equally spaced
  nonnegative observations with short labels. The selected value follows the
  pointer, touch or arrow keys. It defaults to the last observation.
- `metrics(parent,items,{size:"large"})` suits two or three figures that carry a
  section. An item takes a `share` from 0 to 1 for a bar under its label, and
  `ornament:"stack"` for an object in a featured one. `update(items)` rolls only the
  digits that change and glides the bars, so call it from a slider.
- A metric can include a `figure` of type `line` or `columns` with 2–100
  finite values, or `ring` with a `fraction`. Columns start at zero and
  require nonnegative values. Lines scale to their own range. Add a short
  accessible `label` when the figure adds information. A single featured
  metric can take a decorative SVG element as `emblem`.
- Keep the exact value, comparison and units visible. Omit a figure if its
  denominator is unknown. For sortable tables, set `numeric:true` on quantity
  columns and keep raw numbers in data so sorting uses their numeric values.
- Use a `meter` column for values with a meaningful zero and a shared upper
  bound. For example, `{key:"share", title:"Share", type:"meter", max:1,
  format:v => (v * 100).toFixed(1) + "%"}` pairs the value with a proportional
  bar. The default maximum is 1. Values outside the range appear as text.
