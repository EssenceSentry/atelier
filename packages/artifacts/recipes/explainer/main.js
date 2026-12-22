const A = Atelier
const book = A.notebook({ title: "Atelier showcase", layout: "explainer", navigation: "top" })
function svg(tag, attrs = {}) {
  const el = document.createElementNS("http://www.w3.org/2000/svg", tag)
  for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value)
  return el
}
const mark = svg("svg", { viewBox: "0 0 32 32", "aria-hidden": true })
mark.append(
  svg("rect", { width: 32, height: 32, rx: 10, fill: "var(--primary)" }),
  svg("circle", {
    cx: 15,
    cy: 17,
    r: 7,
    stroke: "var(--primary-foreground)",
    fill: "none",
    "stroke-width": 2.6,
  }),
  svg("circle", {
    cx: 21,
    cy: 11,
    r: 4,
    fill: "var(--primary-foreground)",
    stroke: "var(--primary)",
    "stroke-width": 1.5,
  })
)
book.header.querySelector("h1").prepend(mark)
const tools = A.toolbar(book.header, { label: "Page actions" })
book.themeToggle(tools)
const cell = (id, navLabel, eyebrow, title, extra = {}) =>
  book.cell({ id, navLabel, eyebrow, title, ...extra })
const prose = (host, source) => A.mount("markdown", host, { source })
const cover = cell(
  "overview",
  "Cover",
  "An illustrated explainer   /   Statistics",
  "Finding a signal in noise",
  {
    cover: true,
    description:
      "A sensor records the same wave over and over. How many recordings do you need to cut the noise in half?",
  }
)
// An original contour illustration. The measured traces begin in Figure 1.
const art = svg("svg", { viewBox: "0 0 600 355", "aria-hidden": true })
const gradient = svg("linearGradient", { id: "ribbon", x1: 0, x2: 1, y1: 0, y2: 0.2 })
for (const [offset, color] of [
  [0, "--primary"],
  [0.32, "--primary-ink"],
  [0.63, "--series-3"],
  [1, "--series-2"],
])
  gradient.append(svg("stop", { offset, "stop-color": `var(${color})` }))
art.append(gradient)
const ribbon = svg("g")
const halo = A.element("div", "at-cover-halo")
halo.setAttribute("aria-hidden", "true")
cover.view.append(halo)
art.append(ribbon)
for (let i = 0; i < 87; i++) {
  const a = i / 86
  const points = []
  for (let j = 0; j <= 180; j++) {
    const u = j / 180
    const x = -12 + 686 * u + 22 * a
    const envelope = Math.sin(Math.PI * u) ** 1.3
    const y =
      177 +
      110 * (a - 0.5) +
      0.84 *
        envelope *
        (91 * Math.sin(u * 10 - 1.8 + a * 3.9) +
          50 * Math.sin(u * 18 + 1.3 - a * 1.6) +
          12 * Math.cos(u * 29 + 4 * a))
    points.push(`${x.toFixed(1)},${y.toFixed(1)}`)
  }
  ribbon.append(
    svg("polyline", {
      points: points.join(" "),
      stroke: "url(#ribbon)",
      fill: "none",
      "stroke-width": 1.2,
      opacity: 0.86,
      style: `--phase: ${-i * 0.035}s`,
    })
  )
}
cover.view.append(art)
book.depth(cover.section, [
  { node: art, depth: 15 },
  { node: halo, depth: -24 },
])
ribbon.classList.add("at-ribbon")
new IntersectionObserver(([entry]) => {
  ribbon.classList.toggle("at-playing", entry.isIntersecting)
}).observe(art)

const sizes = [1, 4, 16, 64]
const example = cell("signal", "Figure", "Interactive figure", "One signal, many recordings")
const picks = A.toolbar(example.header, { label: "Recordings to average" })
const buttons = sizes.map((n) => A.button(String(n), () => choose(n), picks, { variant: "ghost" }))
const selection = A.element("span", "at-selection")
selection.setAttribute("aria-hidden", "true")
picks.prepend(selection)
const figure = A.figure(example.view, { label: "Figure 1" })
const ns = 129
const wave = Array.from(
  { length: ns },
  (_, i) =>
    0.68 * Math.sin((4 * Math.PI * i) / (ns - 1)) + 0.21 * Math.cos((10 * Math.PI * i) / (ns - 1))
)
let seed = 19
function uniform() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return (seed + 0.5) / 4294967296
}
const sigma = 0.42
function normal() {
  return Math.sqrt(-2 * Math.log(uniform())) * Math.cos(2 * Math.PI * uniform())
}
const trials = Array.from({ length: 64 }, () => wave.map((x) => x + sigma * normal()))
const means = sizes.map((n) =>
  wave.map((_, i) => trials.slice(0, n).reduce((sum, row) => sum + row[i], 0) / n)
)
const rms = (values) => Math.sqrt(values.reduce((sum, x, i) => sum + (x - wave[i]) ** 2, 0) / ns)
const graph = svg("svg", { role: "img" })
figure.view.append(graph)
const legend = A.element("div", "at-legend")
for (const [i, name] of ["Recorded average", "Underlying signal"].entries()) {
  const label = A.element("span", "", name)
  const swatch = svg("svg", { viewBox: "0 0 24 12", width: 24, height: 12, "aria-hidden": true })
  swatch.append(
    svg("path", {
      d: "M1 6H23",
      stroke: i ? "var(--series-2)" : "var(--primary)",
      "stroke-width": 3,
      "stroke-linecap": "round",
      "stroke-dasharray": i ? "5 5" : "none",
    })
  )
  label.prepend(swatch)
  legend.append(label)
}
figure.view.prepend(legend)
let display = means[1],
  frame
const line = svg("polyline", {
  fill: "none",
  stroke: "var(--primary)",
  "stroke-width": 2.6,
  "stroke-linejoin": "round",
})
const extent = Math.ceil(Math.max(...means.flat().map(Math.abs)))
let width, height
function points(values) {
  return values
    .map(
      (v, i) =>
        `${36 + ((width - 58) * i) / (ns - 1)},${((height - 38) * (1 - v / extent)) / 2 + 6}`
    )
    .join(" ")
}
function draw() {
  width = Math.max(250, figure.view.clientWidth)
  height = width < 500 ? 195 : 235
  graph.setAttribute("viewBox", `0 0 ${width} ${height}`)
  graph.replaceChildren()
  function text(x, y, name, anchor) {
    const t = svg("text", {
      x,
      y,
      fill: "var(--muted-foreground)",
      "font-size": 12,
      "text-anchor": anchor,
    })
    t.textContent = name
    graph.append(t)
  }
  for (let i = -extent; i <= extent; i++) {
    const y = ((height - 38) * (1 - i / extent)) / 2 + 6
    graph.append(
      svg("path", {
        d: `M36 ${y}H${width - 22}`,
        stroke: i ? "var(--border)" : "var(--border-strong)",
        "stroke-dasharray": i ? "3 5" : "none",
      })
    )
    text(23, y + 4, i, "end")
  }
  for (let i = 0; i <= 4; i++)
    text(36 + ((width - 58) * i) / 4, height - 6, `${i * 25} ms`, "middle")
  graph.append(
    line,
    svg("polyline", {
      points: points(wave),
      stroke: "var(--series-2)",
      fill: "none",
      "stroke-width": 2.5,
      "stroke-dasharray": "6 5",
    })
  )
  line.setAttribute("points", points(display))
}
new ResizeObserver(draw).observe(figure.view)
draw()
const stats = A.metrics(Atelier.stack(example.view), [])
function choose(n) {
  buttons.forEach((b, i) => {
    b.setAttribute("aria-pressed", String(sizes[i] === n))
    b.setAttribute("aria-label", sizes[i] === 1 ? "1 recording" : `${sizes[i]} recordings`)
  })
  selection.style.setProperty("--selected", sizes.indexOf(n))
  const target = means[sizes.indexOf(n)]
  const start = performance.now(),
    from = display
  cancelAnimationFrame(frame)
  function interpolate(now) {
    const p = matchMedia("(prefers-reduced-motion: reduce)").matches
      ? 1
      : Math.min(1, (now - start) / 350)
    display = target.map((v, i) => v + (from[i] - v) * (1 - p) ** 4)
    line.setAttribute("points", points(display))
    if (p < 1) frame = requestAnimationFrame(interpolate)
  }
  interpolate(start)
  const count = n === 1 ? "a single recording" : `${n} recordings`
  figure.text.textContent = `The solid line shows ${n === 1 ? count : `the mean of ${count}`} at each of 129 time points. The dashed line is the simulated signal.`
  graph.setAttribute("aria-label", figure.text.textContent)
  stats.update([
    {
      label: "Recordings",
      value: n,
      note: "Aligned in time",
      figure: {
        type: "line",
        values: target.filter((_, i) => i % 4 === 0),
        label: "Recorded average",
      },
    },
    {
      label: "Expected noise SD",
      value: (sigma / Math.sqrt(n)).toFixed(3),
      note: "Model prediction",
      figure: { type: "ring", fraction: 1 / Math.sqrt(n), label: "Fraction of original noise" },
    },
    {
      label: "Measured RMS error",
      value: rms(target).toFixed(3),
      note: "This simulation",
      figure: {
        type: "columns",
        values: target.slice(0, 12).map((v, i) => Math.abs(v - wave[i])),
        label: "Absolute error at the first 12 time points",
      },
    },
  ])
}
choose(4)
const processCell = cell("process", "Diagram", "Process diagram", "From raw takes to one estimate")
const process = A.processDiagram(processCell.view, [
  { title: "Record", text: "Capture the same signal four times with different background noise." },
  {
    title: "Align",
    text: "Match each time point across recordings. The dashed rule marks one instant.",
  },
  { title: "Average", text: "Average the four values at each instant to estimate the signal." },
])
process.views.forEach((host, stage) => {
  const picture = svg("svg", { viewBox: "0 0 280 126", "aria-hidden": true })
  const rows = stage === 2 ? [means[1]] : trials.slice(0, 4)
  rows.forEach((row, i) => {
    const coords = row.map((v, j) => {
      const y = stage === 0 ? 17 + 30 * i - v * 7 : 63 - v * 27
      return `${4 + (j * 272) / (row.length - 1)},${y}`
    })
    picture.append(
      svg("polyline", {
        points: coords.join(" "),
        stroke: `var(--series-${i + 1})`,
        fill: "none",
        "stroke-width": stage === 2 ? 2.6 : 1.3,
        "stroke-linejoin": "round",
        opacity: stage === 1 ? 0.65 : 1,
      })
    )
  })
  if (stage === 1) {
    picture.append(
      svg("path", { d: "M140 3V123", stroke: "var(--foreground)", "stroke-dasharray": "3 3" })
    )
    rows.forEach((row, i) => {
      picture.append(
        svg("circle", {
          cx: 140,
          cy: 63 - row[64] * 27,
          r: 4,
          fill: `var(--series-${i + 1})`,
          stroke: "var(--raised)",
        })
      )
    })
  }
  host.append(picture)
})
const reading = cell("reading", "Text", "Prose & definitions", "What stays and what fades")
const columns = A.pair(reading.view)
prose(
  columns.left,
  `### Listen for the repeating part

Imagine recording the same note in a room with a faint hiss. Line up the recordings and average them. The note is present in every take. A random fluctuation in one take can be offset by a fluctuation in another.

> Four independent recordings cut the standard deviation of the noise in half.`
)
A.terms(columns.right, [
  { term: "Signal", text: "The value shared by all recordings at a given instant." },
  { term: "Noise", text: "The random difference between one measurement and the signal." },
  { term: "Bias", text: "A systematic shift. Repeating the measurement leaves it in place." },
])
A.insight(columns.right, {
  title: "Timing matters",
  text: "If one recording starts late, the peaks no longer line up. Averaging can then weaken the signal itself.",
  tone: "warning",
})
const derivation = cell("derivation", "Math", "Equation & derivation", "The square-root rule")
const math = A.stack(derivation.view)
prose(
  math,
  String.raw`At one instant, let $X_i=s+\varepsilon_i$ be the reading on take $i$. Assume independent errors with mean zero and common variance $\sigma^2$.

$$
\operatorname{SD}(\bar X)=\frac{\sigma}{\sqrt n}
$$`
)
const split = A.pair(math)
A.steps(split.left, [
  {
    title: "Add the recordings",
    text: "The signal adds up to n times its original value. The independent noise variances also add.",
  },
  {
    title: "Divide by the number of takes",
    text: "Scaling the sum by 1/n scales its variance by 1/n².",
  },
  {
    title: "Return to the original units",
    text: "The square root of the variance gives the standard deviation.",
  },
])
A.terms(split.right, [
  { term: "n", text: "Number of recordings in the average." },
  { term: "σ", text: "Noise standard deviation in one recording." },
  { term: "X̄", text: "Mean of the readings at one instant." },
])
const proof = A.detail(math, { title: "Show the variance calculation" })
prose(
  proof.view,
  String.raw`Independence makes all cross-covariances zero.

$$
\operatorname{Var}(\bar X)
=\frac{1}{n^2}\sum_{i=1}^n \operatorname{Var}(X_i)
=\frac{n\sigma^2}{n^2}=\frac{\sigma^2}{n}.
$$`
)
const model = cell(
  "assumptions",
  "Comparison",
  "Comparison & controls",
  "What if the noise repeats?"
)
const modelStack = A.stack(model.view)
const sides = A.pair(modelStack)
A.insight(sides.left, {
  title: "Independent errors",
  text: "Each take has its own hiss. More takes keep reducing the standard deviation.",
})
A.insight(sides.right, {
  title: "Shared errors",
  tone: "warning",
  text: "A common vibration appears in every recording. The part they share survives the average.",
})
const rhoHost = A.pair(modelStack)
let correlation = 0.25
const input = A.field(rhoHost.left, {
  label: "Correlation between takes",
  type: "range",
  min: 0,
  max: 1,
  step: 0.05,
  value: correlation,
  format: (v) => Number(v).toFixed(2),
  onChange: (v) => {
    correlation = v
    update()
  },
})
const info = A.element("p", "at-caption")
rhoHost.left.append(info)
const view = A.element("div")
rhoHost.right.append(view)
const forecasts = () =>
  sizes.map((n) => ({
    label: n === 1 ? "1 take" : `${n} takes`,
    value: sigma * Math.sqrt(correlation + (1 - correlation) / n),
  }))
const config = () => ({ data: forecasts(), total: sigma, format: (v) => v.toFixed(3) })
const ranks = A.ranking(view, config())
function update() {
  ranks.update(config())
  info.textContent = `At this correlation, the noise SD approaches ${(sigma * Math.sqrt(correlation)).toFixed(3)} as the number of takes grows. This comparison uses a separate model from Figure 1.`
}
update()
A.button(
  "Reset correlation",
  () => {
    input.value = ".25"
    input.dispatchEvent(new Event("input"))
  },
  rhoHost.left
)
const results = cell("evidence", "Table", "Sortable evidence", "Prediction and simulation")
const rows = sizes.map((n, i) => ({
  n,
  expected: sigma / Math.sqrt(n),
  observed: rms(means[i]),
  change: 1 - 1 / Math.sqrt(n),
}))
const metric = (key, title, format = (v) => v.toFixed(3)) => ({ key, title, numeric: true, format })
const resultStack = A.stack(results.view)
A.mount("table", resultStack, {
  data: rows,
  search: false,
  columns: [
    metric("n", "Takes", String),
    metric("expected", "Expected SD"),
    metric("observed", "RMS error"),
    { ...metric("change", "Expected drop", (v) => `${v * 100}%`), type: "meter" },
  ],
})
A.notice(resultStack, {
  title: "Why the columns differ",
  text: "Each simulated error is computed from 129 time points. A different draw would change the RMS error. The model’s predicted standard deviation would stay the same.",
})
const impl = cell("implementation", "Code", "Code & alternatives", "Average each time point")
const sources = [
  [
    "Python",
    "python",
    `from statistics import fmean

def average(takes):
    # Each column contains the readings at one instant.
    return [fmean(column) for column in zip(*takes, strict=True)]`,
  ],
  [
    "JavaScript",
    "javascript",
    `function average(takes) {
  return takes[0].map((_, i) =>
    takes.reduce((sum, row) => sum + row[i], 0) / takes.length
  )
}`,
  ],
  [
    "SQL",
    "sql",
    `SELECT time_ms, AVG(amplitude) AS signal
FROM readings
GROUP BY time_ms
ORDER BY time_ms;`,
  ],
]
const tabs = A.tabs(impl.view, {
  label: "Example language",
  items: sources.map(([label, language, source]) => ({
    id: language,
    label,
    render: (host) =>
      A.mount("code", host, { language, title: `${label} · Aligned recordings`, source }),
  })),
})
await tabs.ready
const refs = cell("notes", "Notes", "Sources & method", "Reproduce the example")
A.references(refs.view, [
  {
    id: "simulation",
    title: "Simulated recordings",
    href: "#signal",
    text: "A fixed seed of 19 generates 64 noisy copies of a wave. Each observation adds simulated Gaussian noise with standard deviation 0.42. Smaller samples use the first recordings from the same set.",
  },
  {
    id: "analysis",
    title: "Model assumptions",
    href: "#derivation",
    text: "The expected drop compares each standard deviation with a single take. The independent model assumes a common signal and equal noise variance.",
  },
  {
    id: "shared",
    title: "Correlated errors",
    href: "#assumptions",
    text: "For common pairwise correlation ρ, the variance of the average is σ²[ρ + (1 − ρ)/n]. This follows by including the n(n − 1) off-diagonal covariance terms.",
  },
])
