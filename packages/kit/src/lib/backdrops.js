// @ts-nocheck: ported as plain canvas code from the Lumen study; the public
// surface below is typed in backdrops.d.ts.
/**
 * Generated data-science drawings for page and panel backdrops. Each is drawn
 * on a canvas from the active theme's colours with a fixed seed, so a page
 * looks the same on every load. They are illustrations, never plots of data.
 */
const TAU = Math.PI * 2
const rng = (seed) => () => {
  seed |= 0
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const gauss = (r) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(TAU * r())
function colours(el) {
  const probe = document.createElement("i")
  probe.style.display = "none"
  el.parentNode.append(probe)
  const get = (name) => {
    probe.style.color = `var(${name})`
    return getComputedStyle(probe).color
  }
  const c = {
    a: get("--series-1"),
    b: get("--series-2"),
    c: get("--series-3"),
    d: get("--series-4"),
    n: get("--muted-foreground"),
    fg: get("--foreground"),
  }
  probe.remove()
  return c
}
/* a smooth scalar field made of a few bumps: stands in for a loss surface or a density */
function field(r, n = 5) {
  const bumps = Array.from({ length: n }, () => ({
    x: r(),
    y: r(),
    s: 0.12 + r() * 0.22,
    a: (r() < 0.3 ? -1 : 1) * (0.5 + r() * 0.7),
  }))
  return (x, y) =>
    bumps.reduce(
      (v, b) => v + b.a * Math.exp(-((x - b.x) ** 2 + (y - b.y) ** 2) / (2 * b.s * b.s)),
      0
    )
}

const KINDS = {
  /* iso-lines of a loss surface, with one descent path stepping down to a minimum */
  contours(g, w, h, c, r) {
    const f = field(r, 6),
      nx = 90,
      ny = Math.round((nx * h) / w),
      cw = w / nx,
      ch = h / ny
    const v = []
    let lo = Infinity,
      hi = -Infinity
    for (let j = 0; j <= ny; j++)
      for (let i = 0; i <= nx; i++) {
        const z = f(i / nx, j / ny)
        v.push(z)
        lo = Math.min(lo, z)
        hi = Math.max(hi, z)
      }
    const at = (i, j) => v[j * (nx + 1) + i],
      levels = 13
    g.lineWidth = 1
    for (let l = 1; l < levels; l++) {
      const t = lo + ((hi - lo) * l) / levels
      g.strokeStyle = l % 4 === 0 ? c.a : c.fg
      g.globalAlpha = l % 4 === 0 ? 0.5 : 0.13
      g.beginPath()
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < nx; i++) {
          const a = at(i, j),
            b = at(i + 1, j),
            d = at(i + 1, j + 1),
            e = at(i, j + 1),
            pts = []
          const cut = (p, q, x1, y1, x2, y2) => {
            if (p < t !== q < t) {
              const k = (t - p) / (q - p)
              pts.push([(x1 + (x2 - x1) * k) * cw, (y1 + (y2 - y1) * k) * ch])
            }
          }
          cut(a, b, i, j, i + 1, j)
          cut(b, d, i + 1, j, i + 1, j + 1)
          cut(e, d, i, j + 1, i + 1, j + 1)
          cut(a, e, i, j, i, j + 1)
          for (let k = 0; k + 1 < pts.length; k += 2) {
            g.moveTo(pts[k][0], pts[k][1])
            g.lineTo(pts[k + 1][0], pts[k + 1][1])
          }
        }
      g.stroke()
    }
    let x = 0.12 + r() * 0.2,
      y = 0.15 + r() * 0.2
    const path = [[x, y]]
    for (let s = 0; s < 46; s++) {
      const e = 0.004,
        gx = (f(x + e, y) - f(x - e, y)) / (2 * e),
        gy = (f(x, y + e) - f(x, y - e)) / (2 * e),
        m = Math.hypot(gx, gy) || 1
      x -= (0.02 * gx) / m
      y -= (0.02 * gy) / m
      if (x < 0 || x > 1 || y < 0 || y > 1) break
      path.push([x, y])
    }
    g.globalAlpha = 0.9
    g.strokeStyle = c.a
    g.lineWidth = 1.5
    g.beginPath()
    path.forEach((p, i) => {
      g[i ? "lineTo" : "moveTo"](p[0] * w, p[1] * h)
    })
    g.stroke()
    g.fillStyle = c.a
    path.forEach((p, i) => {
      if (i % 4 === 0 || i === path.length - 1) {
        g.globalAlpha = i === path.length - 1 ? 1 : 0.8
        g.beginPath()
        g.arc(p[0] * w, p[1] * h, i === path.length - 1 ? 4.5 : 2.2, 0, TAU)
        g.fill()
      }
    })
  },
  /* an embedding map: clusters of points, a few of them lit */
  embedding(g, w, h, c, r) {
    const cols = [c.a, c.b, c.c, c.d, c.n],
      k = 7
    for (let i = 0; i < k; i++) {
      const cx = (0.08 + r() * 0.84) * w,
        cy = (0.1 + r() * 0.8) * h,
        sx = (0.04 + r() * 0.07) * w,
        sy = (0.04 + r() * 0.08) * h,
        rot = r() * Math.PI,
        col = cols[i % cols.length],
        n = (150 + r() * 220) | 0
      for (let p = 0; p < n; p++) {
        const u = gauss(r) * sx,
          t = gauss(r) * sy,
          x = cx + u * Math.cos(rot) - t * Math.sin(rot),
          y = cy + u * Math.sin(rot) + t * Math.cos(rot),
          lit = r() < 0.06
        g.globalAlpha = lit ? 0.95 : 0.2 + r() * 0.3
        g.fillStyle = col
        g.beginPath()
        g.arc(x, y, lit ? 2.6 : 1 + r() * 1.3, 0, TAU)
        g.fill()
      }
    }
  },
  /* streamlines following the gradient of a field */
  flow(g, w, h, c, r) {
    const f = field(r, 5)
    g.lineWidth = 1
    g.lineCap = "round"
    for (let s = 0; s < 420; s++) {
      let x = r(),
        y = r()
      const hot = r() < 0.12
      g.strokeStyle = hot ? c.a : c.fg
      g.globalAlpha = hot ? 0.55 : 0.13
      g.beginPath()
      g.moveTo(x * w, y * h)
      for (let i = 0; i < 26; i++) {
        const e = 0.005,
          gx = f(x + e, y) - f(x - e, y),
          gy = f(x, y + e) - f(x, y - e),
          m = Math.hypot(gx, gy) || 1
        x += (0.011 * -gy) / m
        y += ((0.011 * gx) / m) * (w / h)
        g.lineTo(x * w, y * h)
      }
      g.stroke()
    }
  },
  /* a ridgeline of densities, one group per row */
  ridgeline(g, w, h, c, r) {
    const rows = 9,
      top = h * 0.12,
      gap = (h * 0.82) / rows
    for (let j = 0; j < rows; j++) {
      const mu = 0.25 + r() * 0.5,
        sd = 0.05 + r() * 0.09,
        mu2 = r(),
        a2 = r() * 0.5,
        base = top + gap * (j + 1),
        amp = gap * (1.6 + r() * 1.2)
      const d = (x) =>
        Math.exp(-((x - mu) ** 2) / (2 * sd * sd)) + a2 * Math.exp(-((x - mu2) ** 2) / (2 * 0.0036))
      g.beginPath()
      g.moveTo(0, base)
      for (let i = 0; i <= 160; i++) {
        const x = i / 160
        g.lineTo(x * w, base - d(x) * amp)
      }
      g.lineTo(w, base)
      g.closePath()
      g.globalAlpha = j % 3 === 1 ? 0.16 : 0.05
      g.fillStyle = j % 3 === 1 ? c.a : c.fg
      g.fill()
      g.globalAlpha = j % 3 === 1 ? 0.8 : 0.3
      g.strokeStyle = j % 3 === 1 ? c.a : c.fg
      g.lineWidth = 1.1
      g.beginPath()
      for (let i = 0; i <= 160; i++) {
        const x = i / 160
        g[i ? "lineTo" : "moveTo"](x * w, base - d(x) * amp)
      }
      g.stroke()
    }
  },
  /* a small feed-forward network; a few paths carry signal */
  network(g, w, h, c, r) {
    const layers = [4, 7, 9, 7, 5, 2],
      xs = layers.map((_, i) => w * (0.08 + (0.84 * i) / (layers.length - 1)))
    const nodes = layers.map((n, i) =>
      Array.from({ length: n }, (_, k) => [xs[i], h * (0.5 + (k - (n - 1) / 2) * 0.095)])
    )
    for (let i = 0; i + 1 < nodes.length; i++)
      for (const a of nodes[i])
        for (const b of nodes[i + 1]) {
          const hot = r() < 0.07
          g.globalAlpha = hot ? 0.7 : 0.09
          g.strokeStyle = hot ? c.a : c.fg
          g.lineWidth = hot ? 1.4 : 1
          g.beginPath()
          g.moveTo(a[0], a[1])
          g.bezierCurveTo((a[0] + b[0]) / 2, a[1], (a[0] + b[0]) / 2, b[1], b[0], b[1])
          g.stroke()
        }
    nodes.flat().forEach((p) => {
      const hot = r() < 0.25
      g.globalAlpha = 1
      g.fillStyle = hot ? c.a : c.n
      g.beginPath()
      g.arc(p[0], p[1], hot ? 4.5 : 3.2, 0, TAU)
      g.fill()
    })
  },
  /* a correlation matrix: strong cells near the diagonal, noise elsewhere */
  matrix(g, w, h, c, r) {
    const n = 22,
      s = (Math.min(w, h * 1.5) / n) * 0.92,
      ox = w - n * s - w * 0.04,
      oy = (h - n * s * 0.66) / 2
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const v = Math.max(0, 1 - Math.abs(i - j) / 5) * 0.9 + (r() - 0.5) * 0.5,
          neg = v < 0
        g.globalAlpha = Math.min(0.85, Math.abs(v)) * 0.8 + 0.03
        g.fillStyle = neg ? c.c : i === j ? c.a : Math.abs(i - j) < 4 ? c.a : c.fg
        const pad = s * 0.09
        g.beginPath()
        g.roundRect(ox + i * s + pad, oy + j * s * 0.66 + pad, s - pad * 2, s * 0.66 - pad * 2, 2.5)
        g.fill()
      }
  },
  /* observations, the fitted curve through them, and its interval */
  regression(g, w, h, c, r) {
    const f = (x) => 0.68 - 0.42 * Math.tanh((x - 0.45) * 3.2) * 0.9 - 0.08 * Math.sin(x * 7),
      band = (x) => 0.035 + 0.06 * (x - 0.5) ** 2 * 4
    g.beginPath()
    for (let i = 0; i <= 100; i++) {
      const x = i / 100
      g[i ? "lineTo" : "moveTo"](x * w, (f(x) - band(x)) * h)
    }
    for (let i = 100; i >= 0; i--) {
      const x = i / 100
      g.lineTo(x * w, (f(x) + band(x)) * h)
    }
    g.closePath()
    g.globalAlpha = 0.1
    g.fillStyle = c.a
    g.fill()
    for (let i = 0; i < 260; i++) {
      const x = r(),
        y = f(x) + gauss(r) * 0.05,
        out = r() < 0.05
      g.globalAlpha = out ? 0.9 : 0.32
      g.fillStyle = out ? c.c : c.fg
      g.beginPath()
      g.arc(x * w, (out ? y + (r() - 0.5) * 0.3 : y) * h, out ? 2.8 : 1.9, 0, TAU)
      g.fill()
    }
    g.globalAlpha = 0.95
    g.strokeStyle = c.a
    g.lineWidth = 2
    g.beginPath()
    for (let i = 0; i <= 100; i++) {
      const x = i / 100
      g[i ? "lineTo" : "moveTo"](x * w, f(x) * h)
    }
    g.stroke()
  },
  /* many series at once: a wall of small time-series, one of them selected */
  series(g, w, h, c, r) {
    const rows = 12,
      pick = 3 + ((r() * 5) | 0)
    for (let j = 0; j < rows; j++) {
      const base = h * (0.1 + (0.84 * j) / (rows - 1))
      let y = 0
      const hot = j === pick
      g.globalAlpha = hot ? 0.95 : 0.2
      g.strokeStyle = hot ? c.a : c.fg
      g.lineWidth = hot ? 1.8 : 1
      g.beginPath()
      for (let i = 0; i <= 220; i++) {
        y = y * 0.93 + gauss(r) * (hot ? 3.4 : 2.4) + (hot && i > 150 ? -0.9 : 0)
        g[i ? "lineTo" : "moveTo"]((i / 220) * w, base + y)
      }
      g.stroke()
    }
  },
}

const SEEDS = {
  contours: 11,
  embedding: 4,
  flow: 23,
  ridgeline: 7,
  network: 5,
  matrix: 3,
  regression: 9,
  series: 14,
}

export const BACKDROP_KINDS = Object.keys(KINDS)

/** Draws `kind` into the canvas at its current CSS size. */
export function drawBackdrop(canvas, kind, seed) {
  if (!KINDS[kind]) return
  const w = canvas.clientWidth
  const h = canvas.clientHeight
  if (!w || !h) return
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  canvas.width = w * dpr
  canvas.height = h * dpr
  const g = canvas.getContext("2d")
  g.setTransform(dpr, 0, 0, dpr, 0, 0)
  g.clearRect(0, 0, w, h)
  KINDS[kind](g, w, h, colours(canvas), rng(seed ?? SEEDS[kind]))
  g.globalAlpha = 1
}
