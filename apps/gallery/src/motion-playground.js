import * as d3 from "d3"
import * as THREE from "three"
import knot from "../../../packages/artifacts/scenes/knot.webp"
import layers from "../../../packages/artifacts/scenes/layers.webp"
import towers from "../../../packages/artifacts/scenes/towers.webp"
import "../../../packages/theme/src/bundles/lumen.css"
import "./motion-playground.css"

const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)]
const reduced = matchMedia("(prefers-reduced-motion: reduce)")
let slow = 1
const paths = {
  AudioLines: "M3 9v6 M7 5v14 M12 2v20 M17 7v10 M21 10v4",
  RotateCcw: "M3 4v7h7 M3 11a9 9 0 1 1 2 7",
  ChartNoAxesCombined: "M4 20v-4m5 4v-7m5 7v-5m5 5V9M3 10l6-6 5 4 6-6",
  Plus: "M5 12h14M12 5v14",
  ChevronDown: "M6 9l6 6 6-6",
  MoveRight: "M4 12h16m-6-6 6 6-6 6",
  Expand: "M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5",
  Shrink: "M9 4v5H4m16 0h-5V4M4 15h5v5m6 0v-5h5",
}
const ic = (k) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`
const trigger = (k, label, id) =>
  `<button type="button" class="icon" id="${id}" aria-label="${label}" title="${label}">${ic(k)}</button>`
const patterns = [
  ["Glide", "Cascade", "Fold"],
  ["Morph", "Sweep", "Stack"],
  ["Fan", "Flip", "Float"],
]
const modes = [0, 0, 0]
const demo = (label, n, inside) =>
  `<article class="demo"><div class="stage demo${n}">${inside}</div><div class="demoFoot"><strong>${label}</strong><label class="motionStyle"><select aria-label="${label} transition">${patterns[n - 1].map((s, i) => `<option value="${i}">${s}</option>`).join("")}</select>${ic("ChevronDown")}</label></div></article>`
const findings = [
  [
    "Audience growth",
    "The largest jump came in week three, when 820 new listeners joined.",
    "AudioLines",
  ],
  [
    "Returning listeners",
    "Two in five listeners played another episode within seven days.",
    "RotateCcw",
  ],
  [
    "Traffic sources",
    "Search brought in 52% of new listeners. Recommendations accounted for 31%.",
    "ChartNoAxesCombined",
  ],
]
const covers = [
  [layers, "Layers"],
  [knot, "Knot"],
  [towers, "Towers"],
]
$("#demos").innerHTML =
  demo(
    "Accordions",
    1,
    '<div class="acc">' +
      findings
        .map(
          ([title, body, k], i) =>
            `<div class="item"><button aria-expanded="${!i}" aria-controls="ans${i}">${ic(k)}${title}<span class="push"></span>${ic("Plus")}</button><div class="answer" id="ans${i}" ${i ? "hidden" : ""}><p>${body}</p></div></div>`
        )
        .join("") +
      "</div>"
  ) +
  demo(
    "Tabs",
    2,
    `<div class="mini"><div class="segments" id="tabs" role="tablist" aria-label="Listening period"><i></i>${["Week", "Month", "Year"].map((n, i) => `<button role="tab" aria-selected="${!i}" tabindex="${i ? -1 : 0}" aria-controls="metric">${n}</button>`).join("")}</div><div id="metric" role="tabpanel"><span>Plays</span><div class="digits"><b></b><small></small></div><svg id="spark" viewBox="0 0 300 78" preserveAspectRatio="none"><defs><linearGradient id="tint" x1="0" y1="0" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".32"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs><path fill="url(#tint)"/><path fill="none" stroke="currentColor" stroke-width="3.1" stroke-linecap="round"/><circle fill="currentColor" stroke="var(--raised)" stroke-width="2" r="5.4"/></svg></div></div>`
  ) +
  demo(
    "Cards",
    3,
    `<button class="fan" aria-label="Replay card entrance">${covers.map(([still, name]) => `<span class="cover"><img src="${still}" alt=""><b>${name}</b></span>`).join("")}</button><button class="softAction" id="again">${ic("RotateCcw")} Replay entrance</button>`
  )

const ease = "cubic-bezier(.2,.8,.22,1)"
const fx = (el, kf, d, delay = 0, easing = ease) => {
  if (!reduced.matches)
    return el.animate(kf, { duration: d * slow, delay: delay * slow, easing, fill: "backwards" })
}
let openRow = 0
function expand(index) {
  openRow = index
  $$(".item").forEach((row, i) => {
    const b = row.querySelector("button"),
      a = row.querySelector(".answer"),
      p = a.querySelector("p"),
      symbol = b.lastElementChild
    const yes = i === index
    if ((b.getAttribute("aria-expanded") === "true") === yes) return
    const h = a.getBoundingClientRect().height,
      turn = getComputedStyle(symbol).transform,
      op = getComputedStyle(p).opacity
    for (const el of [symbol, p, a]) for (const animation of el.getAnimations()) animation.cancel()
    b.setAttribute("aria-expanded", yes)
    a.hidden = false
    a.inert = !yes
    fx(symbol, [{ transform: turn }, { transform: yes ? "rotate(45deg)" : "rotate(0deg)" }], 340)
    const dest = yes ? a.scrollHeight : 0
    const kind = modes[0]
    const an = fx(a, [{ height: `${h}px` }, { height: `${dest}px` }], kind === 2 ? 530 : 390)
    if (an)
      an.onfinish = () => {
        a.hidden = !yes
      }
    else a.hidden = !yes
    const start =
      kind === 2
        ? "perspective(490px) rotateX(-72deg)"
        : kind === 1
          ? "translate(13px,0)"
          : "translateY(-6px)"
    fx(
      p,
      [
        {
          opacity: yes && !h ? 0 : op,
          transform: yes ? start : "none",
          filter: kind === 1 && yes ? "blur(4px)" : "none",
        },
        { opacity: +yes, transform: yes ? "none" : start, filter: "none" },
      ],
      yes ? (kind === 2 ? 470 : 300) : 190,
      yes ? 65 : 0
    )
    if (kind === 1 && yes)
      fx(
        row.querySelector("button svg:first-child"),
        [
          { transform: "scale(.62)" },
          { transform: "scale(1.23)", offset: 0.58 },
          { transform: "none" },
        ],
        435
      )
  })
}
$$(".item button").forEach((b, i) => {
  b.onclick = () => expand(i === openRow ? -1 : i)
})
const samples = [
  [12408, "+18.2%", [8, 18, 14, 25, 22, 32, 21, 24, 40, 37, 55, 42, 48, 44, 61]],
  [42719, "+9.6%", [17, 28, 33, 23, 40, 53, 43, 54, 26, 33, 22, 41, 55, 56, 60]],
  [486206, "+32.1%", [9, 13, 19, 15, 21, 13, 18, 33, 45, 37, 46, 53, 38, 54, 65]],
]
let tab = 0,
  vals = samples[0][2],
  amount = samples[0][0],
  sparkRAF = 0
const xScale = d3.scaleLinear([0, 14], [5, 294]),
  line = d3
    .line()
    .x((_, i) => xScale(i))
    .y((v) => 73 - v)
    .curve(d3.curveCatmullRom.alpha(0.6))
function chart() {
  const path = line(vals)
  $("#spark path").setAttribute("d", `${path}L294,78L5,78Z`)
  $("#spark path+path").setAttribute("d", path)
  const dot = $("#spark circle")
  dot.setAttribute("cx", 294)
  dot.setAttribute("cy", 73 - vals.at(-1))
  $(".digits b").textContent = Math.round(amount).toLocaleString("en-US")
}
function pick(i, init = false) {
  const prev = tab
  tab = i
  const tabs = $$("#tabs button")
  tabs.forEach((b, j) => {
    b.tabIndex = i === j ? 0 : -1
    b.setAttribute("aria-selected", i === j)
  })
  const pill = $("#tabs i"),
    initial = getComputedStyle(pill).transform
  for (const animation of pill.getAnimations()) animation.cancel()
  pill.style.transform = `translateX(${i * 100}%)`
  if (!init)
    fx(
      pill,
      [{ transform: initial }, { transform: pill.style.transform }],
      385,
      0,
      "cubic-bezier(.2,.85,.26,1.12)"
    )
  const [v, delta, series] = samples[i],
    from = d3.interpolateArray(vals, series),
    num = d3.interpolateNumber(amount, v)
  $("#metric").setAttribute("aria-label", `${tabs[i].textContent} plays ${v} ${delta}`)
  $(".digits small").textContent = delta
  if (!init)
    fx(
      $(".digits small"),
      [
        { opacity: 0, transform: `translateX(${prev < i ? 6 : -6}px)` },
        { opacity: 1, transform: "none" },
      ],
      320,
      60
    )
  cancelAnimationFrame(sparkRAF)
  const start = performance.now()
  const kind = modes[1],
    plot = $("#spark")
  for (const animation of plot.getAnimations()) animation.cancel()
  if (!init && kind === 1)
    fx(plot, [{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)" }], 650)
  if (!init && kind === 2)
    fx(
      plot,
      [
        { opacity: 0, transform: "perspective(530px) translateY(23px) rotateX(-44deg) scale(.87)" },
        { opacity: 1, transform: "none" },
      ],
      620,
      0,
      "cubic-bezier(.13,.83,.28,1.14)"
    )
  function step(now) {
    const t = init || reduced.matches ? 1 : Math.min(1, Math.max(0, (now - start) / (560 * slow)))
    const u = d3.easeCubicInOut(t)
    vals = from(kind ? 1 : u).slice()
    amount = num(u)
    chart()
    if (t < 1) sparkRAF = requestAnimationFrame(step)
  }
  step(start)
}
$$("#tabs button").forEach((b, i) => {
  b.onclick = () => pick(i)
  b.onkeydown = (e) => {
    if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) {
      e.preventDefault()
      const j =
        e.key === "Home" ? 0 : e.key === "End" ? 2 : (i + (e.key === "ArrowRight" ? 1 : 2)) % 3
      pick(j)
      $$("#tabs button")[j].focus()
    }
  }
})
pick(0, true)
function fan() {
  $$(".cover").forEach((el, i) => {
    for (const animation of el.getAnimations()) animation.cancel()
    const dir = i - 1
    const end = `translate(${dir * 74}%,${dir ? 14 : 0}px) rotate(${dir * 13}deg)`
    const start = [
      `translate(0,55px) scale(.72) rotate(${-dir * 8}deg)`,
      `${end} perspective(500px) rotateY(98deg)`,
      `${end} translateY(60px) scale(.89)`,
    ][modes[2]]
    fx(
      el,
      [
        { opacity: 0, transform: start, filter: modes[2] === 2 ? "blur(9px)" : "none" },
        { opacity: 1, offset: 0.42 },
        { opacity: 1, transform: end, filter: "none" },
      ],
      690,
      i * 98,
      "cubic-bezier(.2,.83,.26,1.15)"
    )
  })
}
$(".fan").onclick = $("#again").onclick = fan
$$(".motionStyle select").forEach((s, i) => {
  s.onchange = () => {
    modes[i] = +s.value
    if (i === 0) expand((openRow + 1) % 3)
    if (i === 1) pick((tab + 1) % 3)
    if (i === 2) fan()
  }
})

$("#speed").onclick = () => {
  slow = slow === 1 ? 2 : slow === 2 ? 4 : 1
  $("#speed").textContent = `${1 / slow}×`
  $("#speed").setAttribute("aria-label", `Playback speed ${1 / slow}×`)
}
$("#allReplay").onclick = () => {
  expand(openRow === -1 ? 0 : (openRow + 1) % 3)
  pick((tab + 1) % 3)
  fan()
}
new IntersectionObserver(
  (entries, o) => {
    if (entries.at(-1).isIntersecting) {
      fan()
      o.disconnect()
    }
  },
  { threshold: 0.15 }
).observe($(".demo3"))
// check-colours: off custom palette for the generative point artwork
const art = $("#graphics")
art.innerHTML = `<div id="canvas"><div id="out"></div><div class="artText"><small id="engine">Three.js + D3</small><h2 id="artName">Solar knot</h2><p id="artNote"></p></div><div class="artKeys">${trigger("MoveRight", "Rotate right", "turn")}${trigger("Expand", "Enlarge artwork", "full")}</div></div>
<div id="artBar"><div class="segments" id="shapes">${["Knot", "Tides", "Cloud", "Distribution"].map((s, i) => `<button aria-pressed="${!i}">${s}</button>`).join("")}</div><label>Transform<input id="scrub" type="range" min="0" max="300" step="1" value="0"></label></div>`
let renderer,
  scene,
  cam,
  cloud,
  attr,
  colors,
  xyz,
  canvas,
  context,
  visOn = false,
  ready3 = false,
  raf,
  blend = 0,
  alpha = 0,
  beta = 0,
  held = null,
  spin = !reduced.matches,
  changing,
  loopT = 0,
  shape = 0
const count = 12000,
  tau = 2 * Math.PI,
  rand = d3.randomLcg(0.317),
  normal = d3.randomNormal.source(rand)(0, 1)
const shapes = [[], [], [], []],
  colorSet = []
const palette = d3.interpolateRgbBasis([
  "#8577ff",
  "#70c2ff",
  "#d3b2ff",
  "#ff85bc",
  "#ffab79",
  "#ffe3ab",
  "#ff9e95",
  "#be8dff",
  "#8577ff",
])
function buildArt() {
  const data = d3.range(count).map((i) => ({ i, v: normal() * 0.65 + ((i % 3) - 1) * 1.34 })),
    bins = d3
      .bin()
      .domain([-5, 5])
      .thresholds(d3.range(-4.9, 5, 0.1))
      .value((d) => d.v)(data),
    maximum = d3.max(bins, (d) => d.length)
  for (const [j, bin] of bins.entries())
    for (const [k, { i }] of bin.entries()) {
      shapes[3][i] = [(j - 49.5) / 21 + (rand() - 0.5) * 0.033, -0.92 + (k / maximum) * 1.9, 0]
    }
  for (const { i, v } of data) {
    const u = ((i % 300) / 300) * tau,
      z = (Math.floor(i / 300) / 40) * tau,
      rr = 1.19 + 0.44 * Math.cos(3 * u) + (0.26 + 0.08 * Math.sin(4 * u)) * Math.cos(3 * u + z)
    shapes[0].push([
      rr * Math.cos(2 * u),
      rr * Math.sin(2 * u) * 0.84,
      0.63 * Math.sin(3 * u) + 0.34 * Math.sin(3 * u + z),
    ])
    const a = ((i % 200) / 199) * 2 - 1,
      b = (Math.floor(i / 200) / 59) * 2 - 1
    shapes[1].push([
      a * 2.6,
      0.47 * Math.sin(4.7 * a + 2.2 * b) +
        0.36 * Math.cos(b * 3.7 - a * 2) +
        0.32 * Math.sin(7 * a + b * 3),
      b * 1.11,
    ])
    shapes[2].push([v * 0.89, 0.34 * normal() + Math.sin(v * 2.7) * 0.57, 0.31 * normal()])
    if (!shapes[3][i]) shapes[3][i] = [Math.sign(v) * 2.36, -0.92, 0]
    const c = d3.rgb(palette((i % 300) / 300))
    colorSet.push([c.r / 255, c.g / 255, c.b / 255])
  }
  xyz = new Float32Array(count * 3)
  colors = new Float32Array(count * 3)
  const root = $("#out")
  try {
    const elem = document.createElement("canvas"),
      gl = elem.getContext("webgl2", { alpha: true, antialias: true })
    if (!gl) throw Error("WebGL unavailable")
    renderer = new THREE.WebGLRenderer({ canvas: elem, context: gl, alpha: true, antialias: true })
    scene = new THREE.Scene()
    cam = new THREE.PerspectiveCamera(38, 1, 0.1, 60)
    cam.position.z = 6
    const g = new THREE.BufferGeometry()
    attr = new THREE.BufferAttribute(xyz, 3)
    g.setAttribute("position", attr)
    g.setAttribute("color", new THREE.BufferAttribute(colors, 3))
    const mat = new THREE.ShaderMaterial({
      vertexColors: true,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
      uniforms: { scale: { value: 1 } },
      vertexShader:
        "varying vec3 shade;uniform float scale;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(scale/(-p.z),1.2,11.);shade=color*(1.+p.z*.075);}",
      fragmentShader:
        "varying vec3 shade;void main(){float d=length(gl_PointCoord-vec2(.5));float a=(1.-smoothstep(.0,.50,d));gl_FragColor=vec4(shade,.77*a+.23*a*a);}",
    })
    cloud = new THREE.Points(g, mat)
    cloud.frustumCulled = false
    scene.add(cloud)
    root.append(elem)
  } catch {
    renderer = null
    canvas = document.createElement("canvas")
    context = canvas.getContext("2d")
    root.append(canvas)
    $("#engine").textContent = "Canvas + D3"
  }
  new ResizeObserver(sizeArt).observe(root)
  ready3 = true
  sizeArt()
  setArt(0)
}
function sizeArt() {
  const w = $("#out").clientWidth,
    h = $("#out").clientHeight
  if (!w || !ready3) return
  const pr = Math.min(2, devicePixelRatio)
  if (renderer) {
    renderer.setPixelRatio(pr)
    renderer.setSize(w, h)
    cam.aspect = w / h
    cam.position.z = 6 * Math.max(1, 1.42 / cam.aspect)
    cam.updateProjectionMatrix()
    cloud.material.uniforms.scale.value = pr * 22 * Math.min(1.3, Math.max(0.75, h / 390))
  } else {
    canvas.width = w * pr
    canvas.height = h * pr
    context.setTransform(pr, 0, 0, pr, 0, 0)
  }
  paint()
}
function setArt(value) {
  blend = value
  const a = Math.min(2, Math.floor(value)),
    f = value - a,
    stat = Math.max(0, value - 2)
  for (let i = 0; i < count; i++) {
    const k = 3 * i
    for (let j = 0; j < 3; j++) {
      xyz[k + j] = shapes[a][i][j] * (1 - f) + shapes[a + 1][i][j] * f
      colors[k + j] = colorSet[i][j] * (1 - stat) + [0.61, 0.54, 1][j] * stat
    }
  }
  if (renderer) {
    attr.needsUpdate = true
    cloud.geometry.attributes.color.needsUpdate = true
  }
  $("#scrub").value = Math.round(100 * blend)
  $("#scrub").style.setProperty("--fill", `${(100 * blend) / 3}%`)
  paint()
}
function paint() {
  if (!ready3) return
  const rx = (1 - Math.max(0, blend - 2)) * (beta + 0.33),
    ry = alpha * (1 - Math.max(0, blend - 2))
  if (renderer) {
    cloud.rotation.set(rx, ry, -0.2 * Math.max(0, 1 - blend))
    renderer.render(scene, cam)
  } else {
    const w = $("#out").clientWidth,
      h = $("#out").clientHeight
    context.clearRect(0, 0, w, h)
    context.globalCompositeOperation = "lighter"
    context.globalAlpha = 0.73
    for (let i = 0; i < count; i++) {
      const k = i * 3,
        x = xyz[k],
        y = xyz[k + 1],
        z = xyz[k + 2],
        xp = x * Math.cos(ry) + z * Math.sin(ry),
        zp = -x * Math.sin(ry) + z * Math.cos(ry),
        yp = y * Math.cos(rx) - zp * Math.sin(rx),
        s = (Math.min(h / 4.15, w / 5.7) * 6) / (6 - zp * 0.7)
      context.fillStyle =
        "rgb(" +
        Math.floor(colors[k] * 255) +
        "," +
        Math.floor(colors[k + 1] * 255) +
        "," +
        Math.floor(colors[k + 2] * 255) +
        ")"
      context.fillRect(w / 2 + xp * s, h / 2 - yp * s, 1.28, 1.28)
    }
  }
}
function loop(now) {
  raf = 0
  if (!spin || !visOn || document.hidden || blend === 3) return
  if (!held) {
    alpha += (Math.min(45, now - loopT) * 0.00024) / slow
    paint()
  }
  loopT = now
  raf = requestAnimationFrame(loop)
}
function wake() {
  if (!raf && spin && visOn) raf = requestAnimationFrame(loop)
}
function describe(i) {
  shape = i
  $("#artName").textContent = ["Solar knot", "Silk tides", "Sample cloud", "Score distribution"][i]
  $("#artNote").textContent = [
    "12,000 points · Decorative form",
    "A folded sheet of light · Decorative form",
    "Synthetic scores along the horizontal axis",
    "12,000 samples · D3 bins of width 0.1",
  ][i]
  $$("#shapes button").forEach((b, j) => {
    b.setAttribute("aria-pressed", i === j)
  })
  $("#turn").disabled = blend === 3
}
function reform(i) {
  cancelAnimationFrame(changing)
  const begin = performance.now(),
    from = blend,
    old = alpha
  describe(i)
  const run = (now) => {
    const t = reduced.matches ? 1 : Math.max(0, Math.min(1, (now - begin) / (1200 * slow)))
    if (i === 2 || i === 3) {
      alpha = old * (1 - d3.easeCubicInOut(t))
      beta *= 0.92
    }
    setArt(from + (i - from) * d3.easeCubicInOut(t))
    if (t < 1) changing = requestAnimationFrame(run)
    else {
      describe(i)
      wake()
    }
  }
  run(begin)
}
function startVisual() {
  if (!ready3) buildArt()
  sizeArt()
  describe(shape)
  wake()
}
new IntersectionObserver((entries) => {
  visOn = entries.at(-1).isIntersecting
  if (visOn) startVisual()
}).observe(art)
document.addEventListener("visibilitychange", wake)
$("#turn").onclick = () => {
  alpha += 0.45
  paint()
}
$("#full").onclick = () => {
  const large = art.classList.toggle("big")
  $("#full").innerHTML = ic(large ? "Shrink" : "Expand")
  $("#full").setAttribute("aria-label", large ? "Restore artwork" : "Enlarge artwork")
  $("#full").title = $("#full").getAttribute("aria-label")
  art.scrollIntoView({ block: "nearest" })
}
$$("#shapes button").forEach((b, i) => {
  b.onclick = () => reform(i)
})
$("#scrub").oninput = (e) => {
  cancelAnimationFrame(changing)
  setArt(+e.target.value / 100)
  describe(Math.round(blend))
  wake()
}
$("#out").onpointerdown = (e) => {
  held = [e.clientX, e.clientY]
  e.currentTarget.setPointerCapture(e.pointerId)
}
$("#out").onlostpointercapture = () => (held = null)
$("#out").onpointermove = (e) => {
  if (
    !held ||
    (e.pointerType === "touch" && Math.abs(e.clientY - held[1]) > Math.abs(e.clientX - held[0]))
  )
    return
  alpha += (e.clientX - held[0]) * 0.008
  beta += (e.clientY - held[1]) * 0.008
  held = [e.clientX, e.clientY]
  paint()
}
reduced.addEventListener("change", () => {
  spin = !reduced.matches
  wake()
})
// check-colours: on
