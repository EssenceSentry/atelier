import { piece } from "../piece.js"

export const title = "Tools and workflows"
export const scenes = {
  gears: piece({
    about:
      "Three meshed gears of different sizes: automation, mechanisms and how parts affect each other",
    moves: "Each one drives the next, at its own speed",
    tilt: [18, -30, 0],
    every: 16,
    zoom: 1.05,
    shift: [0.03, 0.01, 0],
    bound: 1.26,
    globals: `
vec3 TURN;
float gear(vec3 p, float R, float n, float ph, float holes) {
  float a = atan(p.y, p.x) + ph, l = length(p.xy), d = l - R - clamp(sin(a*n)*2.1, -1., 1.)*.058;
  if (holes > 0.) {
    float s = TAU/holes, k = floor(a/s + .5)*s - ph;
    d = max(d, .105 - length(p.xy - vec2(cos(k), sin(k))*R*.58));
  }
  return ext(d*.8, p.z, .15, .04)*.5;
}`,
    move: `
  // One turn of the large wheel moves each of the others on by the same fourteen teeth.
  const float A1 = .8378, A2 = -1.0821;
  float a = t*TAU, b = -1.4*(A1 + a) - A1 - PI;
  TURN = vec3(a, b, -10.*(A2 + b)/8. - A2 - PI);`,
    scene: `
  ADD(gear(p - vec3(-.46, -.34, 0), .58, 14., TURN.x, 5.), I)
  ADD(gear(p - vec3(.205, .399, 0), .414, 10., TURN.y, 0.), C)
  ADD(gear(p - vec3(.555, -.259, 0), .331, 8., TURN.z, 0.), L)
  ADD(disc((p - vec3(-.46, -.34, 0)).xzy, .13, .23, .04), G)
  ADD(disc((p - vec3(.205, .399, 0)).xzy, .10, .21, .04), G)
  ADD(disc((p - vec3(.555, -.259, 0)).xzy, .085, .21, .04), G)`,
  }),
  plug: piece({
    about: "A plug and a socket on two loose cables: integrations, APIs and connectors",
    moves: "They meet, colour runs from one cable into the other and back, and they part",
    tilt: [18, -24, 16],
    every: 9,
    zoom: 1.145,
    shift: [-0.07, -0.05, 0],
    bound: 1.48,
    globals: "float NEAR_, FLOW;",
    move: `
  // They meet, the plug's colour runs through to the end of the other cable, drains back
  // and they part.
  NEAR_ = .235*trip(t, .10, .26, .74, .90) + .02*ringing(t, .25, .14, 1.5);
  FLOW = -.2 + 2.3*trip(t, .28, .46, .56, .72);`,
    scene: `
  vec3 a = p - vec3(NEAR_, 0, 0), b = p + vec3(NEAR_, 0, 0), q = a.yxz;
  ADD(disc(q - vec3(0, -.44, 0), .33, .27, .09), I)
  ADD(disc(q - vec3(0, -.74, 0), .20, .12, .05), N)
  ADD(rod(vec3(a.x, abs(a.y), a.z), vec3(-.2, .14, 0), vec3(.14, .14, 0), .05), G)
  ADD(bend(p, vec3(-.84 + NEAR_, 0, 0), vec3(-1.18 + NEAR_*.5, 0, 0), vec3(-1.16, -.62, .0), .075),
    I)
  q = b.yxz; float s = disc(q - vec3(0, .56, 0), .36, .25, .09);
  s = max(s, .068 - length(vec2(abs(p.y) - .14, p.z)));
  ADD(s, 20.) ADD(disc(q - vec3(0, .84, 0), .22, .10, .05), 21.)
  ADD(bend(p, vec3(.92 - NEAR_, 0, 0), vec3(1.24 - NEAR_*.5, 0, 0), vec3(1.20, .62, 0), .075), 20.)`,
    paint: `
if (part > 19.) return swatch(p.x + max(p.y, 0.)*1.2 - .2*p.z < FLOW ? I : part > 20.5 ? O : C);`,
  }),
  arm: piece({
    about: "A jointed arm with a two-finger grip holding a bead: actions, automation and tool use",
    moves: "Swings over, sets the bead down on the other side and lets go. Then it takes it back",
    tilt: [14, -24, 0],
    every: 12,
    zoom: 1.142,
    shift: [-0.03, 0.141, 0],
    bound: 1.58,
    globals: `
mat2 YAW;
vec3 ELBOW, WRIST, HAND, BEAD;
float OPEN;`,
    move: `
  // Over to the left with the bead, down, let go, up. Then down again, take it and back.
  float over = trip(t, .02, .20, .68, .88), a = -PI*over;
  float down = trip(t, .20, .28, .32, .40) + trip(t, .48, .56, .60, .68) +
    .35*trip(t, .88, .93, .93, .99);
  float free = ease(t, .285, .315)*(1. - ease(t, .56, .59));
  OPEN = .085*free; YAW = rot(a);
  HAND = vec3(.86, .32 - .72*down, 0); WRIST = HAND + vec3(-.36, .36, 0);
  // Where the elbow has to be for two arms of a known length to reach.
  vec2 d = WRIST.xy - vec2(0, -.62); float l = length(d), x = (l*l + .80*.80 - .84*.84)/(2.*l);
  ELBOW = vec3(vec2(0, -.62) + d/l*x + vec2(-d.y, d.x)/l*sqrt(max(.64 - x*x, 0.)), 0);
  float lie = step(.30, t)*step(t, .575);
  BEAD = lie > .5 ? vec3(-.86, -.40 - .46, 0) : vec3(cos(a)*.86, HAND.y - .46, -sin(a)*.86);`,
    scene: `
  p.y -= .06;
  ADD(disc(p - vec3(0, -1.0, 0), .40, .09, .05), N)
  ADD(disc(p - vec3(0, -.82, 0), .28, .14, .05), I)
  for (float s = -1.; s < 2.; s += 2.) ADD(disc(p - vec3(s*.86, -1.02, 0), .29, .055, .04), L)
  ADD(ball(p - BEAD, .145), C)
  p.xz *= YAW;
  ADD(rod(p, vec3(0, -.62, 0), ELBOW, .13), I) ADD(rod(p, ELBOW, WRIST, .115), I)
  ADD(rod(p, WRIST, HAND, .095), I)
  vec3 a = p - vec3(0, -.62, 0), b = p - ELBOW, c = p - WRIST;
  ADD(min(disc(a.xzy, .195, .19, .05), min(disc(b.xzy, .18, .19, .05), disc(c.xzy, .16, .17, .05))),
    L)
  ADD(min(disc(a.xzy, .08, .215, .02),
    min(disc(b.xzy, .075, .215, .02), disc(c.xzy, .065, .195, .02))), G)
  vec3 q = p - HAND; ADD(slab(q + vec3(0, .16, 0), vec3(.21, .065, .11), .04), N)
  q.x = abs(q.x);
  ADD(min(rod(q, vec3(.17, -.18, 0), vec3(.20 + OPEN, -.40, 0), .042),
    rod(q, vec3(.20 + OPEN, -.40, 0), vec3(.12 + OPEN*1.6, -.56, 0), .042)), L)`,
  }),
  terminal: piece({
    about: "A thick window with bars for lines of text: code, commands and logs",
    moves: "Each line is typed at the prompt, then moves up to make room for the next",
    tilt: [16, -30, 0],
    every: 9,
    zoom: 1.119,
    shift: [-0.02, 0.02, 0],
    bound: 1.38,
    globals: `
const vec4 WORD[4] = vec4[4](vec4(-.62, -.30, -.12, .46), vec4(-.62, .10, .28, .62),
  vec4(-.62, -.34, -.16, .74), vec4(-.62, -.02, .16, .40));
float LINE_, UP, TYPED, CARET;`,
    move: `
  // Four lines, over and over: each is typed at the prompt and then moves up.
  float s = t*4. + .55, f = fract(s); LINE_ = mod(floor(s), 4.);
  UP = ease(f, .76, .98); TYPED = clamp((f - .02)/.60, 0., 1.);
  float end = LINE_ < .5 ? .46 : LINE_ < 1.5 ? .62 : LINE_ < 2.5 ? .74 : .40;
  CARET = mix(min(mix(-.66, 1.0, TYPED), end) + .15, -.51, UP);`,
    scene: `
  ADD(slab(p, vec3(1.08, .82, .09), .08), N)
  ADD(slab(p - vec3(0, .66, .035), vec3(1.08, .165, .125), .08), L)
  float d = clamp(floor(p.x/.19 + 4.13), -1., 1.); d = clamp(floor((p.x + .69)/.19 + .5), -1., 1.);
  ADD(ball(p - vec3(-.69 + d*.19, .66, .155), .062), d < -.5 ? C : d < .5 ? G : I)
  // The two lines nearest to p. The newest is at the bottom, still being written.
  float j = floor((p.y + .585)/.22 - UP);
  for (float k = max(j, 0.); k < min(j + 1.5, 5.5); k++) {
    float y = -.585 + .22*(k + UP); int i = int(mod(LINE_ - k + 8., 4.)); vec4 w = WORD[i];
    float to = k < .5 ? mix(-.66, 1.0, TYPED) : 9.; vec2 r_ = .052*clamp((to - w.xz)*20., 0., 1.);
    if (r_.x > .01)
      ADD(rod(p, vec3(w.x, y, .09), vec3(min(w.y, to), y, .09), r_.x), i == 0 ? C : i == 1 ? V :
        i == 2 ? O : I)
    if (r_.y > .01)
      ADD(rod(p, vec3(w.z, y, .09), vec3(min(w.w, to), y, .09), r_.y), i == 0 ? L : i == 1 ? W :
        i == 2 ? L : C)
  }
  vec2 q = vec2(p.x, abs(p.y + .585));
  ADD(rod(vec3(q, p.z), vec3(-.88, .085, .09), vec3(-.79, .0, .09), .034), G)
  ADD(slab(p - vec3(CARET, -.585, .09), vec3(.05, .085, .05), .025), W)`,
  }),
  multitool: piece({
    about: "A folding pocket tool with three tools out: skills, toolkits and choosing a method",
    moves: "One tool at a time folds into the handle and comes out again with a click",
    tilt: [12, -22, -16],
    every: 11,
    zoom: 0.985,
    shift: [-0.02, 0.03, 0],
    bound: 1.24,
    globals: "mat2 ONE, TWO, THREE;",
    move: `
  // One tool at a time folds into the handle, and comes out again with a click.
  float a = trip(t, .06, .20, .42, .54), b = trip(t, .30, .44, .66, .78),
    c = trip(t, .56, .70, .86, .97);
  ONE = rot(1.02*a - .10*ringing(t, .53, .14, 2.));
  TWO = rot(-1.66*b + .12*ringing(t, .77, .14, 2.));
  THREE = rot(-.66*c + .80*trip(t, .18, .32, .50, .62) + .08*ringing(t, .96, .04, 1.));`,
    scene: `
  p.y += .34;
  float b = box2(p.xy, vec2(.86, .235), .23);
  ADD(ext(b, abs(p.z) - .14, .075, .05), C) ADD(ext(b + .025, p.z, .075, .01), N)
  ADD(disc(vec3(abs(p.x) - .62, p.z, p.y), .07, .235, .02), G)
  vec2 q = p.xy - vec2(-.62, .02); q *= ONE;
  ADD(ext(max(taper(q, vec2(0), vec2(.60, 1.02), .175, .10),
    dot(q - vec2(.60, 1.02), normalize(vec2(.98, .16))) - .02), p.z - .035, .024, .012)*.9, L)
  q = (p.xy - vec2(.62, .02))*TWO;
  ADD(ext(min(taper(q, vec2(0), vec2(.10, .74), .105, .075),
    box2(q - vec2(.108, .82), vec2(.13, .10), .02)), p.z - .035, .026, .014), I)
  q = (p.xy - vec2(.62, .02))*THREE; float h = taper(q, vec2(0), vec2(-.50, .40), .10, .13);
  h = max(h, .085 - length(q - vec2(-.56, .50)));
  ADD(ext(h, p.z + .035, .024, .012), V)
  ADD(ring(p - vec3(.98, -.02, 0), .12, .028), G)`,
  }),
  switch: piece({
    about:
      "One large pill-shaped switch with a gold-rimmed knob: settings, feature flags, and on or off",
    moves: "The knob is pressed and slides across, and the colour follows it",
    tilt: [26, -30, 12],
    every: 7,
    zoom: 1.122,
    shift: [-0.03, 0, 0],
    bound: 1.16,
    globals: "vec3 KNOB;",
    move: `
  // Pressed, over with a stretch, and back later. The colour follows the knob.
  float off = trip(t, .12, .24, .62, .74), fast = sin(ease(t, .12, .24)*PI) +
    sin(ease(t, .62, .74)*PI);
  KNOB = vec3(.48 - .96*off - .05*ringing(t, .235, .16, 1.5) + .05*ringing(t, .735, .16, 1.5),
    -.07*(trip(t, .06, .11, .22, .28) + trip(t, .56, .61, .72, .78)), 1. + .16*fast);`,
    scene: `
  float o = ext(box2(p.xy, vec2(1.10, .60), .60), p.z, .24, .12),
    c = ext(box2(p.xy, vec2(.92, .43), .43), p.z - .28, .20, .06);
  ADD(smax(o, -c, .05), 20.)
  vec3 q = p - vec3(KNOB.x, 0, KNOB.y); q.x /= KNOB.z; ADD(ball(q - vec3(0, 0, .16), .39)*.85, L)
  ADD(ring(q - vec3(0, 0, .28), .385, .038)*.85, G)`,
    paint: `
if (part > 19.) {
  float e = smoothstep(-.10, .10, p.x - KNOB.x);
  return Mat(mix(house(.5 + p.x*.50), linear(LILAC), e), mix(.06, .30, e), LACQUER);
}`,
  }),
  checklist: piece({
    about:
      "A clipboard with four rows, a gold clip and a pencil: tasks, quality checks and progress",
    moves: "The pencil hops from row to row and ticks each one off. Then the sheet is clean again",
    tilt: [14, -30, 0],
    every: 11,
    zoom: 1.24,
    shift: [-0.02, -0.04, 0],
    bound: 1.51,
    globals: `
const vec3 PEN = vec3(.457, .567, .6855);
vec3 ROW[4], TIP;`,
    move: `
  // A pencil goes from row to row and ticks each one off. It waits beside them until the
  // sheet is clean again.
  float s = fract(t + .47);
  vec3 rest = vec3(.30, -.62, .30) + vec3(0, .05*sin(s*TAU*2.), 0); TIP = rest;
  for (int i = 0; i < 4; i++) {
    float f = float(i), at = .10 + f*.155, off = .86 + f*.02, w = ease(s, at, at + .07);
    ROW[i] = vec3(w - step(off + .02, s), ease(s, at + .01, at + .07) - ease(s, off, off + .05),
      .055*ringing(s, at + .05, .14, 1.5)*-1. + .03*hop((s - off)/.06));
    vec2 pen = w < .4 ? mix(vec2(-.06, -.005), vec2(-.015, -.055), w*2.5) :
      mix(vec2(-.015, -.055), vec2(.07, .055), (w - .4)/.6);
    TIP = mix(TIP, vec3(-.44 + pen.x, .50 - f*.38 + pen.y, .18), ease(s, at - .085, at));
    TIP.z += .15*hop((s - at + .085)/.085);
  }
  TIP = mix(TIP, rest, ease(s, .645, .74));`,
    scene: `
  ADD(slab(p, vec3(.82, 1.04, .065), .06), I)
  ADD(slab(p - vec3(0, -.05, .07), vec3(.70, .90, .03), .028), W)
  ADD(slab(p - vec3(0, .92, .13), vec3(.32, .11, .085), .06), G)
  ADD(ext(max(length(p.xy - vec2(0, 1.06)) - .15, .07 - length(p.xy - vec2(0, 1.08))), p.z - .09,
    .05, .03), G)
  float i = clamp(floor((.50 - p.y)/.38 + .5), 0., 3.), y = .50 - i*.38; int k = int(i);
  vec3 s = ROW[k], q = p - vec3(-.44, y, .10 + s.z);
  ADD(slab(q, vec3(.125 + s.z*.25, .125 + s.z*.25, .045), .04), 20. + i)
  if (s.x > 0.) {
    ADD(rod(q, vec3(-.06, -.005, .05),
      mix(vec3(-.06, -.005, .05), vec3(-.015, -.055, .05), min(s.x*2.5, 1.)), .022), W)
    if (s.x > .4)
      ADD(rod(q, vec3(-.015, -.055, .05),
        mix(vec3(-.015, -.055, .05), vec3(.07, .055, .05), (s.x - .4)/.6), .022), W)
  }
  ADD(rod(p, vec3(-.17, y, .10), vec3(i == 0. ? .50 : i == 1. ? .28 : i == 2. ? .44 : .16, y, .10),
    .045), L)
  vec3 e = p - TIP; float w = dot(e, PEN), l = length(e - PEN*w);
  ADD(rod(e, PEN*.23, PEN*.86, .066), 30.) ADD(rod(e, PEN*.90, PEN*.95, .068), O)
  ADD(taper(vec2(l, w), vec2(0, .02), vec2(0, .22), .016, .062)*.95, w < .09 ? N : W)`,
    paint: `
if (part > 29.) return lacquer(vec3(1., .56, .10));
if (part > 19.) {
  int i = int(part - 19.5); return between(L, i == 0 ? C : i == 1 ? O : i == 2 ? V : I, ROW[i].y);
}`,
  }),
  domino: piece({
    about: "A long curve of dominoes, the first one gold: triggers and knock-on effects",
    moves: "They fall one after another round the curve, then get up again from the far end",
    tilt: [28, -8, 0],
    every: 9,
    zoom: 1.347,
    shift: [-0.119, 0.291, 0],
    bound: 1.72,
    globals: "float LEAN[11];",
    move: `
  // Each starts to fall as the one before touches it, and none can fall further than the
  // next one lets it. They get up again from the far end.
  float s = fract(t + .205), next = 9.;
  for (int i = 10; i >= 0; i--) {
    float f = float(i), u = clamp((s - .05 - f*.034)/.11, 0., 1.), up = .66 + (10. - f)*.017;
    float a = 1.50*u*u*(1.9 - .9*u)*(1. - ease(s, up, up + .13));
    if (i < 10) a = min(a, next + asin(clamp((.28*cos(next) - .108)/.72, -1., 1.)));
    LEAN[i] = next = a;
  }`,
    scene: `
  float n = floor((atan(p.x/1.02, (p.z + .42)/.98) + 1.38)/.276 + .5);
  for (float i = max(n - 3., 0.); i < min(n + 1.5, 10.5); i++) {
    float a = -1.38 + i*.276; vec3 q = yaw(p - vec3(sin(a)*1.02, -.52, cos(a)*.98 - .42), a);
    q.x -= .052; q.xy *= rot(LEAN[int(i)]); q.x += .052;
    ADD(slab(q - vec3(0, .36, 0), vec3(.052, .36, .20), .035), i < .5 ? G : 19. + i)
  }
  LIMIT(max(.14, max(abs(p.y + .16) - .40,
    abs(length(vec2(p.x/1.02, (p.z + .42)/.98)) - 1.) - .24)))`,
    paint: "if (part > 19.) return lacquer(house((part - 20.)/9.));",
  }),
  parcel: piece({
    about:
      "A box with its flaps open and a shape rising out of it: releases, deployments and deliveries",
    moves:
      "The shape turns and sinks in, and the flaps close over it. A knock, and it is out again",
    tilt: [28, -36, 0],
    every: 11,
    zoom: 1.391,
    shift: [-0.02, 0.06, 0],
    bound: 1.44,
    globals: `
float RISE, BUMP;
mat2 ROUND, LID[2];`,
    move: `
  // The shape turns, sinks in, and the flaps close over it. A knock, and it is out again.
  float shut = trip(t, .24, .36, .72, .86), one = trip(t, .36, .46, .64, .71),
    two = trip(t, .32, .42, .67, .74);
  RISE = .94 - .86*shut + .05*sin(t*TAU*2.)*(1. - shut) + .07*ringing(t, .84, .15, 1.5);
  ROUND = rot(.5 + TAU*(ease(t, .0, .34) + ease(t, .70, 1.)));
  LID[0] = rot(-.50 + 3.60*one + .20*ringing(t, .70, .16, 2.));
  LID[1] = rot(-.50 + 3.60*two + .20*ringing(t, .73, .16, 2.));
  BUMP = .06*hop((t - .53)/.05) + .10*hop((t - .60)/.06);`,
    scene: `
  p.y += .34 - BUMP;
  float b = slab(p, vec3(.68, .50, .68), .05),
    cut = -slab(p - vec3(0, .12, 0), vec3(.61, .52, .61), .03);
  ADD(max(b, cut), I)
  ADD(max(slab(p, vec3(.13, .505, .69), .04), cut), O)
  for (float i = 0.; i < 4.; i++) {
    bool side = mod(i, 2.) < .5; vec3 q = yaw(p, i*PI*.5) - vec3(0, side ? .48 : .515, .67);
    q.yz *= side ? LID[0] : LID[1];
    ADD(slab(q - vec3(0, 0, .28), vec3(.64, .024, .28), .020), side ? V : I)
  }
  vec3 g = p - vec3(0, RISE, 0); g.xz *= ROUND;
  ADD((abs(g.x) + abs(g.y)*.80 + abs(g.z) - .40)*.60 - .035, C)
  ADD(ball(p - vec3(0, RISE - .50, 0), .22), G)`,
  }),
  conveyor: piece({
    about: "A belt on rollers that runs under an arch: batch jobs, queues and throughput",
    moves: "Pale blocks go in on one side, stop under the arch and come out in colour",
    tilt: [22, -34, 0],
    every: 9,
    zoom: 1.263,
    shift: [-0.04, 0.181, 0],
    bound: 1.44,
    globals: `
float RUN, KNOCK;
mat2 ROLL;`,
    move: `
  // Three steps. At each stop the block under the arch gets its colour.
  RUN = 0.; KNOCK = 0.;
  for (int k = 0; k < 3; k++) {
    float from = .015 + float(k)/3.; RUN += ease(t, from, from + .20);
    KNOCK += .10*hop((t - from - .21)/.06) + .04*hop((t - from - .27)/.04);
  }
  // A roller makes five half turns in the loop, so its slot ends where it began.
  ROLL = rot(RUN*PI*5./3.);`,
    scene: `
  p.y += .06;
  ADD(ext(box2(p.xy + vec2(0, .52), vec2(1.18, .18), .18), p.z, .42, .03), N)
  float k = clamp(floor(p.x/.40 + .5), -2., 2.); vec3 w = p - vec3(k*.40, -.52, 0); w.xy *= ROLL;
  ADD(disc(w.xzy, .105, .46, .03), abs(w.x) < .028 ? N : k == 0. ? G : L)
  float o = box2(vec2(p.z, p.y + .02), vec2(.62, .66), .16),
    n = box2(vec2(p.z, p.y + .16), vec2(.45, .62), .10);
  ADD(ext(max(o, -n), p.x, .27, .05), I)
  ADD(ext(abs(max(o, -n)) - .02, abs(p.x) - .27, .02, .01), V)
  ADD(ball(p - vec3(.0, .66 + KNOCK, .0), .10), G)
  float i = floor(p.x/.52 - RUN + .5);
  for (float j = i - 1.; j < i + 1.5; j++) {
    float x = (j + RUN)*.52, s = .165*smoothstep(1.24, 1.02, abs(x));
    if (s > .01) ADD(slab(p - vec3(x, -.33 + s, 0), vec3(s), s*.27), 20. + mod(j, 3.))
  }`,
    paint: "if (part > 19.) return swatch(p.x < 0. ? L : part < 20.5 ? C : part < 21.5 ? O : V);",
  }),
}
