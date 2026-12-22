# @atelier/theme

One visual direction, **Lumen**, as design tokens. Components read tokens only,
so a project restyles without touching component code.

Lumen sets translucent panels over a soft field of colour. Five choices vary it
independently, each an attribute on `<html>`:

| Attribute | Options | Changes |
|---|---|---|
| `data-color` | `lumen` (default), `mist`, `ember`, `opal`, `prism` | Accent, neutrals, the page's field of colour, chart palette |
| `data-font` | `grotesque` (default), `grotesque-bold`, `geist`, `hanken` | Reading, heading and mono faces, heading weight |
| `data-shape` | `pill` (default), `rounded`, `crisp` | Corner radii of controls and panels |
| `data-motion` | `fluid` (default), `silk`, `spring`, `bounce`, `snap`, `cinematic` | Easing, duration and stagger of entrances |
| `data-bg` | `field` (default), `plain` | The field of colour behind the page, or none |

The kit's `Backdrop` block paints one of eight drawn backgrounds (contours,
embedding, flow, ridgeline, network, matrix, regression, series) from the
active tokens; the gallery offers them as further backdrop choices.

The default faces are DM Sans and DM Mono, with Bricolage Grotesque for large
headings. Small text such as labels, menus and table headings always uses the
plain sans at regular weight or heavier.

Each colouring has light and dark tokens. Status hues (good, warning, serious,
critical) are the same across colourings, with darker light-mode steps where a
hue would be hard to read on a light surface.

`lumen.css` is generated: edit `scripts/lumen/tokens.source` and run
`python3 scripts/lumen/generate.py`.

## Use

`vite.config.ts`:

```ts
import { atelierTheme } from "@atelier/theme/vite"

export default defineConfig({ plugins: [react(), tailwindcss(), atelierTheme()] })
```

`src/main.tsx`, before the app's own CSS:

```ts
import "@atelier/theme/direction.css"
```

`src/index.css`, after Tailwind:

```css
@import "@atelier/theme/tailwind.css";
```

## Choosing the theme

`lumen` is the only direction, so `theme` in `app.config.json` and `THEME=<name>`
accept `lumen` or `all` (the same tokens; the gallery uses it) and an unknown
name fails the build. Set the five choices above as attributes on `<html>`, in
`index.html` or at runtime.

Light or dark follows the viewer's system setting. `data-theme="light"` or
`data-theme="dark"` on `<html>` overrides it either way. Each colour token is a
single `light-dark()` pair, so a direction defines every colour once.

The pairs are resolved by the browser where they are used, which is what lets
a dark app bar or lead panel sit on a light page. The plugin therefore sets
`build.cssTarget` to browsers that have `light-dark()` (Chrome and Edge 123,
Firefox 120, Safari 17.5). With an older target the minifier rewrites every
token to the page's mode and those surfaces lose their light text; the layout
check fails a build where that happened.

## Surfaces and elevation

Each direction's neutrals share one hue and step evenly. Surfaces stack in a
fixed order, `page`, `sunken`, `card`, `raised`, `muted`, `popover`, and in
dark each is lighter than the one before it. Outlines strengthen from `border`
to `border-strong` to `input`.

Depth is a token too, so a direction decides how much of it there is:

| Token | Utility or class | Use |
|---|---|---|
| `--panel-ring`, `--panel-shadow` | `.panel`, `shadow-panel` | A section's surface |
| `--well-shadow` | `.well` | A recessed area inside a panel |
| `--elevation-control` | `shadow-control` | Inputs, selects, quiet buttons |
| `--elevation-action` | `shadow-action` | The filled primary button |
| `--elevation-overlay` | `shadow-overlay` | Menus, popovers and tooltips; includes a hairline |
| `--lead-fill`, `--lead-mode`, `--lead-rule` | `.atelier-lead` | The one panel a screen leads with |
| `--masthead-fill`, `--masthead-shadow` | `.atelier-masthead` | The app bar |
| `--page-texture` | `body` | The field of colour behind the page; fixed to the window, never repeats, and `data-bg="plain"` removes it |

Only `.panel` and the app bar are glass: a translucent fill with a backdrop blur
and a lit edge. `card`, `raised` and `sunken` are opaque, so content never shows
through a sticky bar or a menu. The lead panel follows the page's mode.

A direction also sets how words and icons are drawn: `--status-font` and
`--status-size` for status words (`.label-status`), which are the sans; `--icon-stroke` for the weight of
every lucide icon; and `--figure-tracking` for large figures, kept loose
enough that a decimal point never touches its neighbours.

`shadow-overlay` also returns a floating panel to the page's mode
(`--page-scheme`, set beside `color-scheme` in `modes.css`), so a menu opened
from a dark app bar on a light page is a light menu.

Gradients are tokens too, so a direction decides whether it has any.
`--accent-gradient` runs the accent into `--accent-2` for fills that show a
quantity or mark the active item; `--action-fill` lights the top of the
primary button; `--masthead-glow` lights the app bar's lower edge; and
`--lead-fill` may carry the accent's light across a corner of the lead panel.
Each colouring supplies its own pair of accents.

Scroll-driven motion is opt-in, by class: `scroll-rise` brings a block in as it
enters the window, `scroll-parallax` drifts a backdrop slower than the page,
`scroll-progress` draws the reader's place as a bar, and `atelier-scroll` beside
`atelier-enter` lets a screen's lower blocks arrive on scroll instead of on load.

Motion is in the shared layer and each kind happens once: `.atelier-enter`
raises a container's children into place in order on load;
`figure.plot-figure[data-enter]` draws a chart's lines, areas and bars the
first time it appears; `.sparkline`, `.sparkline-dot` and `.meter-fill` do the
same for the small marks. Transitions share one exponential ease-out. Under
`prefers-reduced-motion` everything is shown at rest, which is how every
check script opens the page.

Two tints mixed from the text colour show state on any surface in either
mode: `bg-hover` for what the pointer or keyboard is on, and `bg-track` behind
a meter, progress bar or slider.

`.skeleton` is the loading placeholder. A band of light crosses each one at
the same speed and they all start together, so a screenful moves as one; it
holds still under reduced motion.

## Artifacts

`ATELIER_TARGET=artifact` builds a page for a claude.ai artifact instead of an
app: one `index.html` holding only page content (the artifact host supplies the
document), with fonts from Google Fonts and all CSS and JavaScript inlined.

## Contrast

`node scripts/contrast.mjs` computes every text token against every surface,
per mode, and lists pairs below 4.5:1 (3:1 for `faint`, which
is for decoration and large figures only). The lead panel and the app bar
count as surfaces: text is measured on each colour stop of their fills, in
the mode the theme gives them. Lumen's translucent fills make the figures approximate. atelier apps are personal tools,
so this is a legibility reference for reviews, not a compliance gate.

## Charts

`@atelier/theme/viz` resolves chart colours from the active tokens:
`readVizTokens()` returns them and `observeTheme(callback)` reports direction or
mode changes. Categorical slots passed the dataviz validator (adjacent pairs on
every slot, all pairs on the first three, both modes). There are six slots;
past the last, fold series into "Other"
or facet instead of cycling.
