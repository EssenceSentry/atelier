import { piece } from "../piece.js"

export const title = "How an agent reasons"
export const scenes = {
  chat: piece({
    about: "Two speech bubbles, one large and one small: questions, prompts and assistants",
    moves: "Three beads hop as while someone types. Then the answer pops up and writes itself",
    tilt: [12, -26, 0],
    every: 8,
    zoom: 1.165,
    shift: [0.01, 0.211, 0],
    bound: 1.6,
    globals: `
mat2 NOD;
float DOT[3], POP;
vec2 TEXT;`,
    move: `
  // The beads hop as while someone types. The answer pops up and writes itself.
  float s = fract(t + .80);
  for (int i = 0; i < 3; i++) {
    float f = float(i);
    DOT[i] = .03 + .20*(hop((s - .06 - f*.035)/.09) + hop((s - .23 - f*.035)/.09) +
      .6*hop((s - .40 - f*.03)/.07));
  }
  POP = clamp(ease(s, .50, .58) + .10*ringing(s, .57, .14, 1.) - ease(s, .94, 1.), 0., 1.2);
  TEXT = vec2(ease(s, .58, .66), ease(s, .66, .72));
  NOD = rot(.05*ringing(s, .50, .20, 1.5));`,
    scene: `
  vec3 q = p - vec3(-.16, .26, 0); q.xy *= NOD;
  float d = smin(box2(q.xy, vec2(.88, .56), .30),
    taper(q.xy, vec2(-.42, -.40), vec2(-.70, -.86), .20, .02), .10);
  ADD(ext(d, q.z, .17, .10), I)
  float i = clamp(floor(q.x/.36 + .5), -1., 1.);
  ADD(ball(q - vec3(i*.36, DOT[int(i) + 1], .17), .115), i == 0. ? G : W)
  if (POP > .02) {
    q = (p - vec3(1.04, -1.08, .26))/POP + vec3(.42, -.48, 0);
    d = smin(box2(q.xy, vec2(.46, .31), .20),
      taper(q.xy, vec2(.20, -.20), vec2(.42, -.48), .13, .02), .08);
    ADD(ext(d, q.z, .13, .08)*POP, C)
    ADD(rod(q, vec3(-.22, .07, .14), vec3(-.22 + .44*TEXT.x, .07, .14), .035)*POP, W)
    ADD(rod(q, vec3(-.22, -.08, .14), vec3(-.22 + .28*TEXT.y, -.08, .14), .035)*POP, W)
  } else ADD(max(length(p - vec3(1.04, -1.08, .26)) - .05, .05), C)`,
  }),
  cycle: piece({
    about:
      "Three thick arrows chasing each other round a gold bead: plan, act and check, iteration and feedback",
    moves:
      "They run a third of the way round, pause and go on, and their tails stretch as they set off",
    tilt: [16, -28, 0],
    every: 8,
    zoom: 1.016,
    shift: [0.05, 0.053, 0],
    bound: 1.12,
    globals: `
vec2 RUN;
float BEAT;`,
    move: `
  // A third of the way round, three times. The tails stretch as they set off.
  float at = 0., late = 0.; BEAT = 0.;
  for (int k = 0; k < 3; k++) {
    float from = .03 + float(k)/3.; at += ease(t, from, from + .19);
    late += ease(t, from + .03, from + .22); BEAT += .035*ringing(t, from + .17, .14, 1.);
  }
  RUN = vec2(at*TAU/3., min((at - late)*TAU/3., .24));`,
    scene: `
  // The three arrows are one, turned: only the one nearest by angle counts.
  float i = floor((atan(p.x, p.y) - .32 - RUN.x + RUN.y*.5)/(TAU/3.) + .5);
  vec3 q = spin(p, .25 + RUN.x + i*TAU/3.); float a = atan(q.x, q.y), l = length(q.xy);
  float d = max(abs(l - .74) - .135, max(a - .34, (-a - .80 - RUN.y))*.74);
  vec2 n = vec2(sin(.34), cos(.34)), t = vec2(n.y, -n.x), o = q.xy - n*.74,
    e = vec2(dot(o, t), abs(dot(o, n)));
  d = min(d, max(-e.x - .02, dot(e - vec2(.44, 0), normalize(vec2(.31, .44)))));
  i = mod(i, 3.);
  ADD(ext(d, q.z, .15, .07)*.8, i < .5 ? I : i < 1.5 ? O : C)
  ADD(ball(p, .25 + BEAT), G)`,
  }),
  window: piece({
    about:
      "A glass box around the middle of a long row of beads: context windows, moving averages and limited memory",
    moves:
      "The row steps through while the box glides along it. Beads take on colour inside and lose it when they leave",
    tilt: [20, -42, 0],
    every: 8,
    zoom: 1.283,
    shift: [-0.071, 0.03, 0],
    bound: 1.6,
    globals: "float RUN, SLIDE;",
    move: `
  // The row steps through, and the window glides along it.
  SLIDE = .40*sin(t*TAU); RUN = ease(t, .04, .28) + ease(t, .37, .61) + ease(t, .70, .94);`,
    scene: `
  float k = floor(clamp(p.x/.27, -5., 5.) + RUN + .5);
  for (float i = k - 1.; i < k + 1.5; i++) {
    float x = (i - RUN)*.27, fit = .150*smoothstep(1.62, 1.36, abs(x)) - .02;
    if (fit > 0.) ADD(ball(p - vec3(x, 0, 0), fit), 20. + mod(i + 1., 3.))
  }
  p.x -= SLIDE; ADD(max(abs(box2(p.yz, vec2(.36), .03)) - .018, abs(p.x) - .53), A)
  ADD(edges(p, vec3(.55, .39, .39), .024), I)`,
    paint: `
if (part > 19.)
  return pick(abs(p.x - SLIDE) < .52, swatch(part < 20.5 ? O : part < 21.5 ? G : C), swatch(L));`,
  }),
  tokens: piece({
    about:
      "Lines of text as bars, cut into pieces of uneven length: tokens, splitting text and cost per call",
    moves: "Line by line the pieces step forward and come apart, then close up again",
    tilt: [24, -30, 0],
    every: 9,
    zoom: 1.095,
    shift: [0.019, -0.03, 0],
    bound: 1.38,
    globals: `
const vec4 K[11] = vec4[11](vec4(-.82, .20, .52, 0), vec4(-.26, .32, .52, 4),
  vec4(.24, .14, .52, 7), vec4(.72, .30, .52, 3), vec4(-.68, .34, .0, 2), vec4(-.18, .12, .0, 4),
  vec4(.32, .34, .0, 1), vec4(.86, .16, .0, 4), vec4(-.86, .16, -.52, 4), vec4(-.32, .34, -.52, 3),
  vec4(.32, .26, -.52, 0));
vec3 AT[11];`,
    move: `
  // Read line by line: each piece steps forward, and the line comes apart. Then it closes.
  for (int i = 0; i < 11; i++) {
    vec4 k = K[i];
    float s = (.52 - k.z)*.36 + (k.x + 1.)*.085,
      away = trip(t, .04 + s, .14 + s, .62 + s*.6, .74 + s*.6);
    AT[i] = vec3(k.x*(1. + .09*away), k.z, .30*hop((t - .04 - s)/.15) -
      .06*ringing(t, .19 + s, .10, 1.));
  }`,
    scene: `
  for (int i = 0; i < 11; i++) ADD(slab(p - AT[i], vec3(K[i].y, .205, .16), .10), K[i].w)`,
  }),
  index: piece({
    about: "An open box of cards, one standing above the rest: memory, lookups and search indexes",
    moves: "Cards rise one at a time, take on colour and drop back",
    tilt: [30, -36, 0],
    every: 11,
    zoom: 1.253,
    shift: [0.02, 0.231, 0],
    bound: 1.42,
    globals: "float UP[8];",
    move: `
  // Four cards in turn. A card takes on colour as it clears the others.
  for (int i = 0; i < 8; i++) UP[i] = 0.;
  const int CARD[4] = int[4](5, 2, 6, 3);
  for (int k = 0; k < 4; k++) {
    float f = fract(t - float(k)*.25 + .16);
    UP[CARD[k]] = .52*trip(f, .0, .085, .20, .30) + .05*ringing(f, .08, .10, 1.);
  }`,
    scene: `
  p.y += .22;
  float b = slab(p + vec3(0, .22, 0), vec3(.74, .40, .86), .06);
  b = max(b, -slab(p - vec3(0, .16, 0), vec3(.66, .68, .78), .03)); ADD(b, I)
  float n = clamp(floor((p.z + .66 - (p.y - .3)*.10)/.185 + .5), 0., 7.);
  for (float i = max(n - 1., 0.); i < min(n + 1.5, 7.5); i++) {
    float up = UP[int(i)]; vec3 q = nod(p - vec3(0, .04 + up, -.66 + i*.185), .10);
    float k = mod(i, 3.) < .5 ? L : mod(i, 3.) < 1.5 ? W : V;
    ADD(slab(q, vec3(.60, .44, .026), .024), up > .001 ? 20. + i : k)
    ADD(slab(q - vec3(-.38 + mod(i*2., 5.)*.19, .47, 0), vec3(.13, .075, .026), .022), up > .001 ?
      30. + i : k)
  }
  LIMIT(max(.20, abs(p.z) - 1.1))`,
    paint: `
  if (part > 19.) {
    float i = mod(part, 10.), up = UP[int(i)], k = mod(i, 3.) < .5 ? L : mod(i, 3.) < 1.5 ? W : V;
    return swatch(p.y + .22 > .60 - .16*up ? (part > 29.5 ? G : C) : k);
  }`,
  }),
  chain: piece({
    about:
      "Five heavy links of different colours: step-by-step reasoning, dependencies and provenance",
    moves:
      "Goes slack and buckles from the bottom. Then a tug at the top pulls it tight link by link",
    tilt: [12, -34, 32],
    every: 7,
    zoom: 1.186,
    shift: [0.01, -0.03, 0],
    bound: 1.38,
    globals: "vec3 LINK[5];",
    move: `
  // It goes slack and buckles from the bottom up. A tug at the top pulls it tight link by
  // link.
  float slack[4], all = 0.;
  for (int i = 0; i < 4; i++) {
    float f = float(i); slack[i] = trip(t, .06 + f*.03, .30 + f*.03, .60 - f*.055, .645 - f*.055);
    all += slack[i];
  }
  float jerk = .12*trip(t, .40, .44, .46, .70), y = .91 - all*.040 + jerk;
  for (int i = 4; i >= 0; i--) {
    float s = i > 0 ? slack[i - 1] : slack[0], turn = i % 2 == 1 ? PI*.5 : 0.;
    LINK[i] = vec3(y + .03*ringing(t, .645 - float(i)*.055, .16, 2.), turn +
      (i % 2 == 1 ? .5 : -.4)*s*(i == 4 ? .5 : 1.), (i % 2 == 1 ? .34 : -.30)*s*(i == 4 ? .5 : 1.) -
      (i % 2 == 1 ? .12 : -.12)*ringing(t, .645 - float(i)*.055, .20, 1.5));
    if (i > 0) y -= .455 - .095*slack[i - 1];
  }`,
    scene: `
  int n = int(clamp(floor(p.y/.44 + 2.5), 0., 4.));
  for (int i = max(n - 1, 0); i < min(n + 2, 5); i++) {
    vec3 q = spin(p - vec3(0, LINK[i].x, 0), LINK[i].z); q = yaw(q, LINK[i].y);
    q.y = max(abs(q.y) - .13, 0.);
    ADD(length(vec2(length(q.xy) - .185, q.z)) - .085, i == 0 ? I : i == 1 ? V : i == 2 ? G :
      i == 3 ? O : C)
  }`,
  }),
  magnet: piece({
    about:
      "A horseshoe magnet with gold tips and beads clinging to it: retrieval, search and matching",
    moves:
      "Lets its coral beads fall among pale ones. The coral ones fly up again, and the pale ones stay",
    tilt: [12, -28, -14],
    every: 9,
    zoom: 1.197,
    shift: [0.02, 0.181, 0],
    bound: 1.46,
    globals: `
vec3 AT[8];
float LIFT;`,
    move: `
  // It lets go and they fall among the pale ones. Then the coral ones fly up again, and
  // the pale ones stay.
  const vec3 K[4] = vec3[4](vec3(-.10, -.86, .10), vec3(.13, -.87, -.02), vec3(.02, -1.07, .06),
    vec3(-.02, -.85, -.16));
  LIFT = .05*trip(t, .02, .10, .40, .52) - .05*ringing(t, .60, .24, 2.);
  for (int i = 0; i < 8; i++) {
    float side = i < 4 ? -1. : 1., f = float(i), from = .10 + .03*mod(f*3., 8.)/8.,
      u = clamp((t - from)/.10, 0., 1.), go = .50 + .20*mod(f*5., 8.)/8.;
    vec3 k = K[i % 4]*vec3(-side, 1, 1) + vec3(side*.56, LIFT, 0),
      low = vec3(-.72 + f*.206, -1.225, mod(f, 2.) < .5 ? -.08 : .04);
    vec3 a = vec3(mix(k.xz, low.xz, u), mix(k.y, low.y, u*u) + .13*hop((t - from - .10)/.07) +
      .04*hop((t - from - .17)/.04)).xzy;
    float up = clamp((t - go)/.09, 0., 1.); up *= up*up*(4. - 3.*up);
    AT[i] = mix(a, k, up) + vec3(0, 0, .16*hop(up));
  }`,
    scene: `
  p.y -= .16; vec3 m = p - vec3(0, LIFT, 0);
  float s = abs(abs(m.x) - .56) - .215, d = m.y > 0. ? abs(length(m.xy) - .56) - .215 : s;
  ADD(ext(max(d, -m.y - .74), m.z, .21, .07)*.95, m.y < -.40 ? G : m.x < 0. ? I : C)
  BEADS(8, AT, .125, 20.)
  ADD(min(ball(p - vec3(-.40, -1.23, .22), .115),
    min(ball(p - vec3(.05, -1.23, .30), .115), ball(p - vec3(.46, -1.23, .18), .115))), L)`,
    paint: "if (part > 19.) return swatch(part == 22. || part == 25. ? O : C);",
  }),
  maze: piece({
    about: "A square maze in relief with a gold bead: planning, exploration, and trial and error",
    moves: "The maze tips, and the bead rolls into a dead end, backs out and finds the way through",
    tilt: [50, -30, 0],
    every: 14,
    zoom: 1.56,
    shift: [0.06, 0.09, 0],
    bound: 1.6,
    globals: `
const vec2 WAY[14] = vec2[14](vec2(-1.1, 0), vec2(0, 0), vec2(0, 2), vec2(1, 2), vec2(1, 0),
  vec2(4, 0), vec2(4, 1), vec2(2, 1), vec2(2, 4), vec2(0, 4), vec2(0, 3), vec2(0, 4), vec2(4, 4),
  vec2(5.1, 4));
vec3 BEAD;
float GONE;
mat2 SIDE, DEEP;
vec2 cell(vec2 c) { return (c + .5)*.40 - 1.; }
vec2 walk(float s) {
  for (int i = 0; i < 13; i++) {
    float l = length(WAY[i + 1] - WAY[i]);
    if (s < l) return cell(mix(WAY[i], WAY[i + 1], max(s/l, 0.))); s -= l;
  }
  return cell(WAY[13]);
}
vec3 tip(vec3 p) { p.xy *= SIDE; p.zy *= DEEP; return p; }`,
    move: `
  // In on the left, into the dead end at the back, out of it again and through. The board
  // tips to where the bead should roll.
  float s = fract(t + .345)*25.2; GONE = s;
  float size = .14*min(s*1.6, 1.)*(1. - ease(s, 23.4, 24.2));
  BEAD = vec3(walk(s), size);
  vec2 to = (walk(s + .9) - walk(s - .9))*.26*ease(s, 0., 1.2)*(1. - ease(s, 22.6, 24.));
  SIDE = rot(to.x); DEEP = rot(-to.y);`,
    scene: `
  const vec4 K[12] = vec4[12](vec4(0,1,0,5), vec4(0,5,5,5), vec4(5,0,5,4), vec4(0,0,5,0),
    vec4(1,0,1,2), vec4(0,3,2,3), vec4(2,1,2,4), vec4(2,1,4,1), vec4(3,2,5,2), vec4(3,2,3,4),
    vec4(4,3,4,4), vec4(1,4,1,4));
  p = tip(p); float d = 9.; vec2 q = vec2(p.x, -p.z);
  if (p.y < .30 || r.x > 2.)
    for (int i = 0; i < 12; i++) d = min(d, line2(q, K[i].xy*.40 - 1., K[i].zw*.40 - 1.));
  ADD(ext(d - .048, p.y - .09, .15, .03), I)
  ADD(slab(p + vec3(0, .12, 0), vec3(1.10, .07, 1.10), .05), 20.)
  if (BEAD.z > 0.) ADD(ball(p - vec3(BEAD.x, -.05 + BEAD.z, -BEAD.y), BEAD.z), G)`,
    paint: `
  if (part > 19.) {
    p = tip(p); float s = GONE, d = 9.; vec2 q = vec2(p.x, -p.z);
    for (int i = 0; i < 13; i++) {
      float l = length(WAY[i + 1] - WAY[i]), f = clamp(s/l, 0., 1.);
      if (i != 10) d = min(d, line2(q, cell(WAY[i]), cell(mix(WAY[i], WAY[i + 1], f)))); s -= l;
      if (s < 0.) break;
    }
    return swatch(d < .045*(1. - ease(GONE, 24.2, 25.)) && p.y > -.08 &&
      max(abs(q.x), abs(q.y)) < 1.0 ? C : L);
  }`,
  }),
  hanoi: piece({
    about:
      "Three pegs and three discs of different sizes: breaking a task down, recursion and order of steps",
    moves: "The discs make the seven moves that solve the puzzle, then take them back",
    tilt: [22, -28, 0],
    every: 15,
    zoom: 1.199,
    shift: [-0.02, 0.342, 0],
    bound: 1.48,
    globals: "vec2 AT[3];",
    move: `
  // The seven moves that solve it, and the seven that take it back. Two digits a state:
  // which peg, and how high.
  const int BIG[15] = int[15](0, 0, 0, 0, 20, 20, 20, 20, 20, 20, 20, 0, 0, 0, 0);
  const int MID[15] = int[15](1, 1, 10, 10, 10, 10, 21, 21, 21, 10, 10, 10, 10, 1, 1);
  const int TOP[15] = int[15](2, 20, 20, 11, 11, 0, 0, 22, 0, 0, 11, 11, 20, 20, 2);
  float s = fract(t + 2.02/14.)*14., f = fract(s); int k = int(s);
  for (int i = 0; i < 3; i++) {
    int a = i == 0 ? BIG[k] : i == 1 ? MID[k] : TOP[k], b = i == 0 ? BIG[k + 1] : i == 1 ?
      MID[k + 1] : TOP[k + 1];
    float ya = -.43 + .24*float(a % 10), yb = -.43 + .24*float(b % 10),
      x = mix(float(a/10), float(b/10), ease(f, .26, .68)) - 1.;
    float y = a == b ? ya : f < .47 ? mix(ya, .66, ease(f, .04, .40)) :
      mix(.66, yb, pow(clamp((f - .58)/.30, 0., 1.), 2.)) + .05*hop((f - .88)/.10);
    AT[i] = vec2(x*.72, y);
  }`,
    scene: `
  p.y += .12;
  ADD(slab(p + vec3(0, .66, 0), vec3(1.12, .10, .40), .07), L)
  float n = clamp(floor(p.x/.72 + .5), -1., 1.);
  ADD(rod(p, vec3(n*.72, -.6, 0), vec3(n*.72, .46, 0), .05), G)
  for (int i = 0; i < 3; i++) {
    vec3 q = p - vec3(AT[i], 0);
    ADD(max(disc(q, i == 0 ? .35 : i == 1 ? .285 : .22, .12, .08), .058 - length(q.xz)), i == 0 ?
      I : i == 1 ? O : C)
  }`,
  }),
  bellows: piece({
    about:
      "A pleated concertina between two end plates: summaries, compression and compacting a long context",
    moves: "Squeezes nearly flat, then opens out again",
    tilt: [20, -34, 0],
    every: 8,
    zoom: 1.239,
    shift: [0, 0.01, 0],
    bound: 1.34,
    globals: "float OPEN;",
    move: "OPEN = 1. - .60*trip(t, .04, .38, .46, .84) + .05*ringing(t, .84, .16, 1.);",
    scene: `
  float w = .43 + .09*(1. - OPEN) + (.04 + .11*OPEN)*abs(fract(p.x/.17/OPEN) - .5)*2.;
  ADD(max(box2(p.yz, vec2(w), .12), abs(p.x) - .78*OPEN)*min(.42, .5*OPEN), 20.)
  for (float s = -1.; s < 2.; s += 2.) {
    vec3 q = p - vec3(s*(.78*OPEN + .06), 0, 0);
    ADD(slab(q, vec3(.09, .66, .66), .07), s < 0. ? I : C)
    ADD(rod(q, vec3(0, .62, -.26), vec3(0, .80, -.26), .042), G)
    ADD(rod(q, vec3(0, .62, .26), vec3(0, .80, .26), .042), G)
    ADD(rod(q, vec3(0, .80, -.26), vec3(0, .80, .26), .042), G)
  }`,
    paint: "if (part > 19.) return lacquer(house(.5 + p.x/OPEN*.60));",
  }),
}
