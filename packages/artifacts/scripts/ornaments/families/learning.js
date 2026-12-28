import { piece } from "../piece.js"

export const title = "How models work"
export const scenes = {
  tree: piece({
    about: "A tree of beads and rods that forks three times: decision trees, rules and segments",
    moves:
      "A gold bead rolls down to another leaf each time, and the way it took fills with colour behind it",
    tilt: [12, -26, 0],
    every: 14,
    zoom: 1.122,
    shift: [-0.03, -0.05, 0],
    bound: 1.4,
    globals: `
int WAY[3], OLD;
float BUMP[4], FADE, WIDE;
vec3 FROM[3], TO[3];
vec4 BEAD, LAST;`,
    move: `
  // Four runs, each to another leaf. The way fills up behind the bead, the nodes swell as it
  // passes, and the leaf it reaches is gold until the next run is under way.
  const int LEAF[4] = int[4](6, 1, 4, 3);
  float s = fract(t + .16)*4., u = fract(s); int run = int(s);
  WAY[2] = LEAF[run]; WAY[1] = WAY[2]/2; WAY[0] = WAY[1]/2; OLD = LEAF[(run + 3) % 4];
  vec3 at[4] = vec3[4](vec3(0, .92, 0), vec3(float(WAY[0]) - .5, .38, 0),
    vec3((float(WAY[1]) - 1.5)*.52, -.20, 0), vec3((float(WAY[2]) - 3.5)*.27, -.80, 0));
  for (int i = 1; i < 3; i++) BUMP[i] = .055*hop((u - float(i)*.24 + .05)/.17);
  BUMP[0] = .055*hop(u/.15); BUMP[3] = .045*hop((u - .70)/.16); FADE = -.106*hop((u - .24)/.24);
  WIDE = .060*ease(u, .02, .10)*(1. - ease(u, .84, .98));
  BEAD = vec4(at[0], mix(.10, .114, ease(u, .62, .72)) + BUMP[3]);
  for (int i = 0; i < 3; i++) {
    float g = clamp(u/.24 - float(i), 0., 1.); FROM[i] = at[i];
    TO[i] = mix(at[i], at[i + 1], g*(.55 + .45*g)) - vec3(0, .001, 0);
    if (g > 0.) BEAD.xyz = mix(at[i], at[i + 1], g*(.55 + .45*g));
  }
  LAST = vec4((float(OLD) - 3.5)*.27, -.80, 0, u < .36 ? .114 + FADE*1.08 : 0.);`,
    scene: `
  ADD(ball(p - vec3(0, .92, 0), .18 + BUMP[0]), N)
  for (int i = 0; i < 2; i++) {
    vec3 a = vec3(float(i) - .5, .38, 0);
    ADD(ball(p - a, .15 + (i == WAY[0] ? BUMP[1] : 0.)), i == 0 ? I : C)
    ADD(rod(p, vec3(0, .92, 0), a, .032), L)
  }
  for (int i = 0; i < 4; i++) {
    vec3 a = vec3((float(i) - 1.5)*.52, -.20, 0), b = vec3(float(i/2) - .5, .38, 0);
    ADD(ball(p - a, .125 + (i == WAY[1] ? BUMP[2] : 0.)), i < 2 ? V : O) ADD(rod(p, b, a, .030), L)
  }
  for (int i = 0; i < 8; i++) {
    vec3 a = vec3((float(i) - 3.5)*.27, -.80, 0), b = vec3((float(i/2) - 1.5)*.52, -.20, 0);
    ADD(ball(p - a, .108 + (i == WAY[2] ? BUMP[3] : i == OLD ? FADE : 0.)), 20. + float(i))
    ADD(rod(p, b, a, .028), L)
  }
  if (WIDE > .02) for (int i = 0; i < 3; i++) ADD(rod(p, FROM[i], TO[i], WIDE), C)
  ADD(ball(p - BEAD.xyz, BEAD.w), G) if (LAST.w > 0.) ADD(ball(p - LAST.xyz, LAST.w), G)`,
    paint: "if (part > 19.) return satin(house((part - 20.)/7.));",
  }),
  forest: piece({
    about:
      "A grove of small rounded trees of different heights: random forests, ensembles and many opinions",
    moves: "They sway in a light wind, and one after another gives a start and turns coral",
    tilt: [22, -28, 0],
    every: 12,
    zoom: 1.149,
    shift: [0, 0.291, 0],
    bound: 1.4,
    globals: `
const vec4 K[9] = vec4[9](vec4(-.58, .42, .46, .20), vec4(-.06, .60, .28, .16),
  vec4(.52, .40, .52, .20), vec4(-.22, .02, .84, .25), vec4(.28, -.10, .66, .23),
  vec4(-.78, -.12, .28, .16), vec4(.80, -.06, .24, .15), vec4(-.50, -.48, .62, .20),
  vec4(.40, -.62, .92, .22));
vec2 SWAY[9];
float GROW[9], SURE[9];`,
    move: `
  // They sway like trees in a light wind. One after another gives a start and turns coral.
  for (int i = 0; i < 9; i++) {
    float f = float(i), from = .08 + f*.045, to = .68 + mod(f*4., 9.)*.03;
    SWAY[i] = .17*vec2(sin(TAU*(t*3. - K[i].x*.25)) + sin(TAU*K[i].x*.25), .4*sin(TAU*t*2. + f) -
      .4*sin(f));
    SURE[i] = trip(t, from, from + .06, to, to + .06);
    GROW[i] = .11*ringing(t, from, .14, 1.5) - .06*ringing(t, to, .12, 1.);
  }`,
    scene: `
  p.y += .06;
  ADD(disc(p + vec3(0, .80, 0), 1.02, .06, .05), L)
  for (int i = 0; i < 9; i++) {
    vec4 k = K[i]; vec3 q = p - vec3(k.x, -.74, k.y); float up = max(q.y/1.2, 0.);
    q.xz -= SWAY[i]*up*up; q.y /= 1. + GROW[i];
    ADD(rod(q, vec3(0), vec3(0, .30, 0), .030), G)
    ADD(drop(q - vec3(0, .22 + k.w*.8, 0), k.w, k.w*.42, k.z)*.9, 20. + float(i))
  }`,
    paint: `
if (part > 19.) {
  int i = int(part - 19.5);
  return between(i == 1 || i == 4 ? O : i == 2 || i == 3 ? I : i == 5 || i == 8 ? V : i == 7 ? L :
    C, C, SURE[i]);
}`,
  }),
  network: piece({
    about: "Columns of beads joined by thin rods: neural networks, layers and inference",
    moves: "A pulse enters on the left, spreads through the layers and leaves by one bead",
    tilt: [14, -32, 0],
    every: 8,
    zoom: 1.049,
    shift: [-0.03, 0, 0],
    bound: 1.32,
    globals: "float PULSE;",
    move: `
  // A pulse runs through from left to right. In the last column only one bead answers.
  PULSE = -1.45 + 2.9*fract(t*2. + .46);`,
    scene: `
  const vec4 X = vec4(-.96, -.32, .32, .96), M = vec4(3., 4., 4., 2.);
  int c = int(clamp(floor((p.x + .96)/.64), 0., 2.));
  float s = clamp((p.x - X[c])/.64, 0., 1.), d = 9.;
  for (float i = 0.; i < M[c]; i++) for (float k = 0.; k < M[c + 1]; k++) {
    float a = (i - (M[c] - 1.)*.5)*.50, b = (k - (M[c + 1] - 1.)*.5)*.50;
    d = min(d, abs(p.y - mix(a, b, s))*inversesqrt(1. + (b - a)*(b - a)*2.44));
  }
  float near_ = (p.x - PULSE)/.13;
  ADD((length(vec3(d, p.z, p.x - clamp(p.x, -.96, .96))) - .014 - .026*exp(-near_*near_))*.92, 20.)
  for (int k = c; k < c + 2; k++) {
    float i = clamp(floor(p.y/.50 + M[k]*.5), 0., M[k] - 1.), e = (X[k] - PULSE)/.17;
    ADD(ball(p - vec3(X[k], (i - (M[k] - 1.)*.5)*.50, 0), .140 +
      .042*exp(-e*e)*(k < 3 ? 1. : i > .5 ? 1.9 : -.9)), k == 0 ? I : k == 1 ? V : k == 2 ? O :
      i > .5 ? G : C)
  }`,
    paint: "if (part > 19.) { float e = (p.x - PULSE)/.15; return between(L, C, exp(-e*e)); }",
  }),
  bowl: piece({
    about:
      "A wide bowl with contour lines and a gold bead at the bottom: optimization, training loss and convergence",
    moves:
      "The bead circles down and leaves a trail while the bowl rocks under it. Then it is tossed back to the rim",
    tilt: [44, -20, 0],
    every: 11,
    zoom: 1.133,
    shift: [-0.02, -0.151, 0],
    bound: 1.22,
    globals: `
vec4 MARK[16];
vec3 BEAD;
mat2 SIDE, DEEP;
/* The bowl stands on its round bottom and leans to where the bead is. */
vec3 rock(vec3 p) { p.y += .56; p.xy *= SIDE; p.zy *= DEEP; p.y -= .56; return p; }
/* A place on the way down, w above the surface. */
vec3 way(float i, float w) {
  float a = 2.6 - i*.62, k = .86 - i*.043; vec2 d = vec2(cos(a), sin(a))*k;
  return vec3(d.x, .86*k*k - .52, d.y) + normalize(vec3(-1.72*d.x, 1., -1.72*d.y))*w;
}`,
    move: `
  // Round and down to the lowest point, leaving a trail, then back up through the air.
  float n = 16.*(1. - ease(t, .07, .10) + pow(clamp((t - .25)/.69, 0., 1.), .85)),
    up = clamp((t - .05)/.20, 0., 1.);
  BEAD = t < .25 ? mix(way(16., .195), way(0., .195), up*up*(3. - 2.*up)) +
    vec3(0, .62*hop(up), 0) : way(n, .195);
  SIDE = rot(BEAD.x*.24); DEEP = rot(BEAD.z*.24);
  for (int i = 0; i < 16; i++) {
    float f = float(i);
    MARK[i] = vec4(way(f, .055), (.030 + .0018*f)*(t < .25 ? 1. -
      ease(t, .04 + f*.009, .09 + f*.009) : clamp((n - f - .6)*1.5, 0., 1.)));
  }`,
    scene: `
  p = rock(p); float l = length(p.xz), f = .86*l*l - .52;
  ADD(max((abs(p.y - f) - .05)*.52, l - .98), 20.)
  ADD(flat_(p - vec3(0, .31, 0), .98, .055), I)
  SIZED(16, MARK, 30.)
  ADD(ball(p - BEAD, .145), G)`,
    paint: `
if (part > 29.) return swatch(W);
if (part > 19.) {
  float l = length(rock(p).xz);
  return pick(fract(l*5.) < .10 && l < .95, matte(LILAC), satin(house(.98 - l)));
}`,
  }),
  cluster: piece({
    about: "Three clumps of beads, each around a gold centre: clustering, segments and audiences",
    moves: "The gold centres trade clumps, and every bead takes the colour of the nearest one",
    tilt: [14, -22, 0],
    every: 13,
    zoom: 1.038,
    shift: [-0.09, 0.03, 0],
    bound: 1.18,
    globals: `
vec3 HEART[3], CLUMP[3];
vec4 AT[21];`,
    move: `
  // The gold centres change clumps three times. A bead shows the colour of whichever centre
  // is nearer, so the colours sweep across as they go.
  const vec3 K[7] = vec3[7](vec3(-.27, .12, -.04), vec3(.04, .28, -.14), vec3(.27, .10, .02),
    vec3(.17, -.20, .06), vec3(-.14, -.25, .02), vec3(.0, .04, -.28), vec3(-.34, -.13, -.18));
  const vec3 O_[3] = vec3[3](vec3(-.52, .44, .0), vec3(.58, .32, -.10), vec3(.04, -.60, .16));
  for (int c = 0; c < 3; c++) {
    HEART[c] = O_[c] + vec3(0, 0, .13); CLUMP[c] = O_[c] - vec3(0, 0, .08);
    float in_ = 1.;
    for (int k = 0; k < 3; k++) {
      float from = .06 + float(k)/3., f = ease(t, from, from + .20);
      HEART[c] += (O_[(c + k + 1) % 3] - O_[(c + k) % 3])*f + vec3(0, 0, .42*hop(f));
      in_ += .13*trip(t, from - .02, from + .07, from + .13, from + .24) -
        .06*ringing(t, from + .2, .10, 1.);
    }
    for (int i = 0; i < 7; i++) {
      vec3 k = K[i]; k.xy *= rot(float(c)*1.9);
      AT[c*7 + i] = vec4(O_[c] + k*1.06*in_, .118 + .022*hash(float(i + c*7)));
    }
  }`,
    scene: `
  for (int c = 0; c < 3; c++) {
    ADD(ball(p - HEART[c], .125), G)
    // A clump further away than what was found already doesn't matter.
    if (ball(p - CLUMP[c], .56) < r.x)
      for (int i = c*7; i < c*7 + 7; i++) ADD(ball(p - AT[i].xyz, AT[i].w), 20.)
  }`,
    paint: `
if (part > 19.) {
  vec3 d = vec3(length(p.xy - HEART[0].xy), length(p.xy - HEART[1].xy), length(p.xy - HEART[2].xy));
  return swatch(d.x < d.y && d.x < d.z ? I : d.y < d.z ? O : C);
}`,
  }),
  divide: piece({
    about:
      "A glass pane standing between two groups of beads: classification, decision boundaries and telling two cases apart",
    moves: "The pane swings too far one way, then the other, and settles in the widest gap",
    tilt: [14, -30, 0],
    every: 9,
    zoom: 1.137,
    shift: [-0.131, 0.01, 0],
    bound: 1.26,
    globals: `
const vec3 K[6] = vec3[6](vec3(-.44, .42, .18), vec3(-.84, .10, .05), vec3(-.42, .03, -.30),
  vec3(-.50, -.34, .34), vec3(-.94, -.40, -.16), vec3(-.80, .56, -.22));
mat2 AIM;
float SHIFT_;`,
    move: `
  // Too far one way, too far the other, and a last small swing into the widest gap.
  AIM = rot(-.42*ease(t, .10, .30) + .76*ease(t, .34, .56) - .34*ease(t, .60, .76) -
    .08*ringing(t, .74, .20, 1.5));
  SHIFT_ = .10*trip(t, .12, .30, .34, .56) - .09*trip(t, .34, .56, .60, .76);`,
    scene: `
  vec3 q = spin(p, .30), e = q; e.x -= SHIFT_; e.xy *= AIM;
  ADD(slab(e, vec3(.032, .92, .66), .03), A)
  ADD(ext(abs(box2(e.zy, vec2(.68, .94), .10)) - .034, e.x, .045, .025), G)
  q.xy *= q.x > 0. ? -1. : 1.; q.y += p.x*cos(.30) - p.y*sin(.30) > 0. ? .06 : 0.;
  float far = 1e6; int m = 0;
  for (int i = 0; i < 6; i++) {
    vec3 k = q - K[i]; float e = dot(k, k); if (e < far) { far = e; m = i; }
  }
  ADD((sqrt(far) - .163)*.95, p.x*cos(.30) - p.y*sin(.30) < 0. ? (m == 1 || m == 4 ? V : I) :
    m == 2 || m == 5 ? O : C)`,
  }),
  attention: piece({
    about:
      "A row of beads with arcs fanning out from one of them: attention, which inputs matter and links across a text",
    moves: "The focus passes from bead to bead, and each time other arcs swell",
    tilt: [16, -24, 0],
    every: 11,
    zoom: 1.09,
    shift: [-0.04, 0.141, 0],
    bound: 1.34,
    globals: "float FOCUS, WIDE[7];",
    move: `
  // The focus stops at three beads. Each time other arcs swell.
  float a = ease(t, .07, .27), b = ease(t, .40, .56), c = ease(t, .74, .90);
  FOCUS = .66 - 1.32*a + .66*b + .66*c;
  const float ONE[7] = float[7](.026, .075, .034, .055, .030, .0, .040),
    TWO[7] = float[7](.040, .0, .030, .030, .024, .080, .050),
    SIX[7] = float[7](.062, .030, .026, .0, .040, .030, .075);
  for (int i = 0; i < 7; i++)
    WIDE[i] = (ONE[i]*(1. - a + c) + TWO[i]*(a - b) + SIX[i]*(b - c))*smoothstep(.10, .33,
      abs((float(i) - 3.)*.33 - FOCUS)) - .001;`,
    scene: `
  p.y += .10;
  float n = clamp(floor(p.x/.33 + 3.5), 0., 6.);
  ADD(ball(p - vec3((n - 3.)*.33, -.52, 0), .125), n == 1. ? C : n == 3. ? O : n == 5. ? V : L)
  ADD(ball(p - vec3(FOCUS, -.52, 0), .168), G)
  for (int i = 0; i < 7; i++) if (WIDE[i] > 0.) {
    float x = (float(i) - 3.)*.33; vec3 q = p - vec3((x + FOCUS)*.5, -.52, 0); q.y *= .72;
    ADD(q.y > 0. ? (length(vec2(length(q.xy) - abs(x - FOCUS)*.5, q.z)) - WIDE[i])*.86 : 9.,
      i == 1 ? C : i == 3 ? O : i == 5 ? V : i == 0 || i == 4 ? L : I)
  }`,
  }),
  sheaf: piece({
    about:
      "A bundle of rods gathered at the waist by a gold ring: compression, embeddings and bottlenecks",
    moves: "The ring slides up and down, and the rods bunch up and spread around it",
    tilt: [14, -20, 12],
    every: 10,
    zoom: 1.282,
    shift: [0.02, 0.02, 0],
    bound: 1.44,
    globals: `
vec2 ENDS, BAND;
float TWIST;`,
    move: `
  // The waist follows the ring: up, tighter, down, and back.
  float go = sin(t*TAU);
  ENDS = .62*vec2(1. + .42*go, 1. - .42*go); TWIST = 2.35 + .28*sin(t*TAU*2.);
  float k = 2.*ENDS.x*ENDS.y*cos(TWIST), all = dot(ENDS, ENDS) - k, s = (ENDS.x*ENDS.x - k*.5)/all;
  BAND = vec2(s*2. - 1., ENDS.x*ENDS.y*abs(sin(TWIST))/sqrt(all) + .062);`,
    scene: `
  // The rods come round again every 20 degrees, so only the ones beside p count.
  float s = clamp(p.y*.5 + .5, 0., 1.),
    a = floor((atan(p.z, p.x) - atan(s*ENDS.y*sin(TWIST), (1. - s)*ENDS.x +
    s*ENDS.y*cos(TWIST)))/(TAU/18.) + .5), d = 9.;
  for (float i = a - 1.; i < a + 1.5; i++) {
    float b = i*TAU/18., c = b + TWIST;
    d = min(d, rod(p, vec3(cos(b)*ENDS.x, -1., sin(b)*ENDS.x),
      vec3(cos(c)*ENDS.y, 1., sin(c)*ENDS.y), .052));
  }
  ADD(d*.9, 20.)
  ADD(flat_(p - vec3(0, BAND.x, 0), BAND.y, .075), G)`,
    paint: "if (part > 19.) return lacquer(house(.5 + p.y*.52));",
  }),
  wire: piece({
    about:
      "A wire bent through a row of beads, beside a straight gold one: overfitting, smoothing and simpler models",
    moves:
      "Lets go of the beads and trembles into a smooth curve, then strains to touch every one again",
    tilt: [12, -20, 0],
    every: 9,
    zoom: 1.122,
    shift: [-0.05, -0.04, 0],
    bound: 1.44,
    globals: "float BENT[57];",
    move: `
  // Lets go of the beads, trembles, and strains back to reach them all.
  float bend_ = 1. - .84*trip(t, .06, .34, .62, .94) + .10*ringing(t, .34, .26, 2.5);
  for (int i = 0; i < 57; i++) {
    float x = -1.05 + float(i)*.0375; BENT[i] = .55*x + .34*bend_*sin(x*8.6);
  }`,
    scene: `
  float d = 1e3; int k = int(clamp((p.x + 1.05)/.0375, 0., 55.));
  for (int i = max(k - 6, 0); i < min(k + 7, 56); i++)
    d = min(d, line2(p.xy, vec2(-1.05 + float(i)*.0375, BENT[i]),
      vec2(-1.0125 + float(i)*.0375, BENT[i + 1])));
  ADD(length(vec2(d, p.z)) - .048, 20.)
  LIMIT(length(vec2(.3, p.z)) - .048)
  ADD(rod(p, vec3(-1.06, -.60, -.10), vec3(1.06, .60, -.10), .026), G)
  const float K[7] = float[7](-.93, -.62, -.33, .02, .34, .64, .94);
  for (int i = 0; i < 7; i++)
    ADD(ball(p - vec3(K[i], .55*K[i] + .34*sin(K[i]*8.6), 0), .125), i == 2 || i == 5 ? C : L)`,
    paint: "if (part > 19.) return lacquer(house(.42 + p.x*.4));",
  }),
  mixer: piece({
    about:
      "A small console with three sliders and a gold knob: tuning, hyperparameters and settings",
    moves: "The sliders glide to a new setting, the knob turns after them, and a button goes in",
    tilt: [36, -28, 0],
    every: 11,
    zoom: 1.068,
    shift: [-0.03, 0, 0],
    bound: 1.26,
    globals: `
float SET[3], PUSH[3];
mat2 KNOB;`,
    move: `
  // Three settings in a row. The knob follows and a button goes in for each.
  float a = ease(t, .06, .24), b = ease(t, .38, .56), c = ease(t, .72, .90), a2 = ease(t, .12, .28),
    b2 = ease(t, .44, .60), c2 = ease(t, .78, .94);
  SET[0] = .22 - .52*a + .62*b - .10*c;
  SET[1] = -.26 + .56*a2 - .22*b2 - .34*c2;
  SET[2] = .02 + .28*a - .60*b2 + .32*c2;
  KNOB = rot(1.9*a2 - 3.6*b2 + 1.7*c2);
  for (int i = 0; i < 3; i++)
    PUSH[i] = trip(t, .26 + float(i)*.34, .29 + float(i)*.34, .56 + float(i)*.34, .60 +
      float(i)*.34) + trip(t, float(i)*.34 - .74, float(i)*.34 - .71, float(i)*.34 - .44,
      float(i)*.34 - .40);`,
    scene: `
  ADD(slab(p, vec3(1.0, .76, .13), .10), L)
  float i = clamp(floor(p.x/.40 + 2.15), 0., 2.), x = -.66 + i*.40, y = SET[int(i)];
  ADD(rod(p, vec3(x, -.48, .125), vec3(x, .48, .125), .035), N)
  ADD(slab(p - vec3(x, y, .19), vec3(.145, .095, .10), .045), i < .5 ? I : i < 1.5 ? O : C)
  ADD(slab(p - vec3(x, y, .29), vec3(.09, .012, .012), .01), W)
  vec3 q = p - vec3(.62, .24, .22); q.xy *= KNOB;
  ADD(disc(q.xzy, .235, .11, .04), G) ADD(rod(q, vec3(.0, .0, .11), vec3(.10, .13, .11), .022), N)
  float b = clamp(floor(p.x/.17 - 3.206), -1., 1.), in_ = PUSH[int(b) + 1];
  ADD(ball(p - vec3(.63 + b*.17, -.32, .13 - in_*.045), .065 + in_*.010), b < -.5 ? C : b < .5 ? V :
    I)`,
  }),
}
