import { piece } from "../piece.js"

export const title = "Collecting, cleaning and joining data"
export const scenes = {
  silo: piece({
    about:
      "Three drums stacked like the symbol for a database, with gold seams: databases, warehouses and stored records",
    moves:
      "A bead leaves the upper seam, drops past the middle drum and is shut into the lower one. Later it goes back",
    tilt: [24, -28, 0],
    every: 10,
    zoom: 1.211,
    shift: [0, -0.05, 0],
    bound: 1.46,
    globals: `
float LOW, HIGH;
vec3 BEAD;`,
    move: `
  // A bead waits in the upper seam. It comes out, drops past the middle drum and is shut in
  // the lower one. The second half brings it back the same way.
  float s = 1. - abs(2.*t - 1.);
  HIGH = .36*trip(s, .06, .24, .40, .56);
  LOW = .36*trip(s, .46, .62, .80, .96);
  float far = mix(.30, 1.02, trip(s, .16, .36, .62, .82));
  BEAD = vec3(.80*far, mix(.49, -.11, ease(s, .34, .64)) + .10*hop((s - .16)/.24), .60*far);`,
    scene: `
  for (float i = 0.; i < 3.; i++) {
    vec3 q = p - vec3(0, (i - 1.)*.60 + (i > .5 ? LOW : 0.) + (i > 1.5 ? HIGH : 0.), 0);
    ADD(disc(q, .76, .255, .10), i < .5 ? I : i < 1.5 ? L : C)
    vec3 s = q - vec3(.36, .0, .665); ADD(ball(s, .055), G)
    s = q - vec3(.19, .0, .73); ADD(ball(s, .04), i > .5 && i < 1.5 ? V : W)
  }
  ADD(disc(p - vec3(0, .3 + LOW, 0), .68, .06, .02), G)
  ADD(disc(p + vec3(0, .3, 0), .68, .06, .02), G)
  ADD(ball(p - BEAD, .13), W)`,
  }),
  funnel: piece({
    about:
      "A deep funnel with a gold rim and beads inside: conversion, eligibility and narrowing a list",
    moves:
      "Beads circle down the wall and leave below one at a time, and the colour turns with them",
    tilt: [30, -20, 0],
    every: 13,
    zoom: 1.111,
    shift: [0, -0.08, 0],
    bound: 1.26,
    globals: `
vec4 BEAD[6];
float WHIRL;`,
    move: `
  // Six beads follow each other: in over the rim, round and round down the wall, out below.
  // The colour turns with them like water in a drain.
  WHIRL = t*TAU*6.;
  for (int i = 0; i < 6; i++) {
    float u = fract(t + float(i)/6. + .02), down = ease(u, -.18, .66),
      wide = mix(.76, .0, down*down*(1.6 - .6*down));
    float a = 1.1 + float(i)*.5 - TAU*(1.1*u + 3.2*u*u), y = .62 - 1.12*(.92 - wide) + .17;
    if (u > .62) y = mix(y, -1.34, (u - .62)*(u - .62)/.09);
    y += 1.4*pow(max(.08 - u, 0.)/.08, 2.)*.22;
    BEAD[i] = vec4(cos(a)*wide, y, sin(a)*wide,
      .155*min(u/.05, 1.)*(1. - .27*ease(u, .45, .66))*(1. - ease(u, .84, .92)) - .002);
  }`,
    scene: `
  vec2 q = vec2(length(p.xz), p.y);
  ADD((smin(line2(q, vec2(.92, .62), vec2(.17, -.22)), line2(q, vec2(.17, -.22), vec2(.15, -.86)),
    .12) - .055)*.95, 20.)
  ADD(flat_(p - vec3(0, .64, 0), .93, .075), G)
  for (int i = 0; i < 6; i++)
    if (BEAD[i].w > 0.)
      ADD(ball(p - BEAD[i].xyz, BEAD[i].w), i == 0 ? C : i == 1 ? O : i == 2 ? W : i == 3 ? V :
        i == 4 ? L : I)`,
    paint: `
if (part > 19.) {
  float arm = .5 + .5*sin(atan(p.z, p.x)*3. - log(length(p.xz) + .05)*7. + WHIRL);
  return lacquer(house(.26 - p.y*.40 + .34*arm*arm));
}`,
  }),
  sieve: piece({
    about: "A round sieve full of large and small beads: cleaning, filtering and removing noise",
    moves: "Shakes from side to side. The small beads fall through, the large ones stay",
    tilt: [34, -34, 0],
    every: 9,
    zoom: 1.239,
    shift: [-0.039, -0.161, 0],
    bound: 1.46,
    globals: `
float SHAKE;
vec4 UP, FALL[6];`,
    move: `
  SHAKE = .085*sin(t*TAU*12.);
  UP = .07*abs(sin(t*TAU*12. + vec4(.4, 1.1, 2., 2.6)));
  const vec2 AT[6] = vec2[6](vec2(-.36, .38), vec2(.10, .36), vec2(.44, .18), vec2(-.10, .12),
    vec2(.30, -.12), vec2(-.44, .06));
  for (int i = 0; i < 6; i++) {
    float u = fract(t*2. + float(i)*.17 + .2);
    FALL[i] = vec4(AT[i].x, -.15 - 1.12*u*u - .10*u, AT[i].y,
      .078*min(u*5., 1.)*(1. - ease(u, .86, .98)) - .002);
  }`,
    scene: `
  p.x += .26 - SHAKE; p.y -= .30;
  vec2 q = vec2(length(p.xz), p.y);
  ADD(line2(q, vec2(.80, .20), vec2(.76, -.14)) - .06, I)
  ADD(flat_(p - vec3(0, .22, 0), .80, .075), V)
  vec2 g = abs(fract(p.xz/.17 + .5) - .5)*.17;
  float mesh = min(length(vec2(g.x, p.y + .14)), length(vec2(g.y, p.y + .14))) - .018;
  ADD(max(mesh, q.x - .76)*.9, L)
  ADD(rod(p, vec3(.86, .2, 0), vec3(1.42, .28, 0), .075), G)
  vec3 s = p + vec3(SHAKE*.5, 0, 0);
  ADD(ball(s - vec3(-.26, .10 + UP.x, .22), .22), C)
  ADD(ball(s - vec3(.26, .07 + UP.y, .26), .19), O)
  ADD(ball(s - vec3(.10, .08 + UP.z, -.28), .20), V)
  ADD(ball(s - vec3(-.42, .06 + UP.w, -.24), .18), W)
  for (int i = 0; i < 6; i++)
    if (FALL[i].w > 0.)
      ADD(ball(p + vec3(SHAKE, 0, 0) - FALL[i].xyz, FALL[i].w), i == 0 ? C : i == 1 ? O : i == 2 ?
        I : i == 3 ? V : i == 4 ? W : L)`,
  }),
  pipes: piece({
    about:
      "One pipe folded into a block of bends, with a clear stretch: pipelines, scheduled jobs and lineage",
    moves:
      "Gold beads run through it. The pipe swells as they pass, and its colour flows along with them",
    tilt: [24, -32, 0],
    every: 9,
    zoom: 1.236,
    shift: [0.121, 0.06, 0],
    bound: 1.56,
    globals: `
const vec3 WAY[10] = vec3[10](vec3(-1.02,-.74,.5), vec3(.62,-.74,.5), vec3(.62,-.74,-.5),
  vec3(.62,-.02,-.5), vec3(-.62,-.02,-.5), vec3(-.62,-.02,.5), vec3(.62,-.02,.5), vec3(.62,.72,.5),
  vec3(-.30,.72,.5), vec3(-.30,.72,-.62));
vec4 LOAD[3];
vec3 SEEN;
float FLOW;
/* The squared distance to a stretch of the way. All of them run along an axis. */
float off(vec3 p, int i) {
  vec3 a = min(WAY[i], WAY[i + 1]), b = max(WAY[i], WAY[i + 1]); p -= clamp(p, a, b);
  return dot(p, p);
}`,
    move: `
  // Three beads, a third of a run apart, and the colour flows with them. Only the one in the
  // glass shows. The others are a swelling.
  FLOW = t; SEEN = vec3(0, 0, -9);
  for (int i = 0; i < 3; i++) {
    float s = fract(t + .655 + float(i)/3.)*9.62, w = .01 +
      .20*min(min(s, 9.62 - s)/.5, 1.)*clamp((abs(s - 6.22) - .42)/.5, 0., 1.);
    int k = 0;
    for (; k < 8; k++) { float l = length(WAY[k+1] - WAY[k]); if (s < l) break; s -= l; }
    LOAD[i] = vec4(WAY[k] + normalize(WAY[k+1] - WAY[k])*s, w);
    if (k == 5) { SEEN = LOAD[i].xyz; if (abs(SEEN.x) < .42) LOAD[i].w = -9.; }
  }`,
    scene: `
  float d = 9.;
  for (int i = 0; i < 9; i++) if (i != 5) d = min(d, off(p, i));
  // The stretch in glass has a pipe on either side of it.
  vec3 q = p - vec3(0, -.02, .5), e = vec3(q.x -
    clamp(q.x, sign(q.x)*.52 - .10, sign(q.x)*.52 + .10), q.yz);
  d = sqrt(min(d, dot(e, e))) - .145;
  // The pipe swells where a bead goes by.
  float b = min(ball(p - LOAD[0].xyz, LOAD[0].w),
    min(ball(p - LOAD[1].xyz, LOAD[1].w), ball(p - LOAD[2].xyz, LOAD[2].w)));
  d = smin(d, b, .13);
  ADD(d*.95, 20.)
  ADD(max(abs(length(q.yz) - .145) - .022, abs(q.x) - .42), A)
  ADD(ring(vec3(q.z, q.y, abs(q.x) - .42), .15, .05), L)
  ADD(ball(p - SEEN, .105), G)
  ADD(ring((p - vec3(-1.0, -.74, .5)).zyx, .15, .05), L)`,
    paint: `
if (part > 19.) {
      float s = 0., least = 9., at = 0.;
      for (int i = 0; i < 9; i++) {
        vec3 b = WAY[i + 1] - WAY[i]; float l = length(b), e = off(p, i);
        if (e < least) { least = e; at = s + clamp(dot(p - WAY[i], b)/l, 0., l); } s += l;
      }
      return lacquer(house(1. - abs(1. - 2.*fract(at/19.24 - FLOW))));
    }`,
  }),
  zipper: piece({
    about:
      "Two toothed ribbons, half closed by a gold slider: joins, matching records and merging tables",
    moves: "The slider runs up and down, and the teeth lock or part behind it",
    tilt: [16, -26, 14],
    every: 9,
    zoom: 1.113,
    shift: [0.131, -0.1, 0],
    bound: 1.54,
    globals: `
float AT;
mat2 PULL;`,
    move: `
  AT = .02 + .70*ease(t, .02, .26) - 1.24*ease(t, .34, .70) + .54*ease(t, .78, 1.);
  PULL = rot(.30*ringing(t, .24, .24, 2.) - .34*ringing(t, .66, .26, 2.));`,
    scene: `
  float s = p.x < 0. ? -1. : 1.;
  for (float k = -1.; k < 2.; k += 2.) {
    float up = max(p.y - AT, 0.), c1 = 1. + .9*up, steep = .55*up*(2. + .9*up)/(c1*c1);
    float u = p.x*k - .55*up*up/c1, slope = inversesqrt(1. + steep*steep);
    vec3 q = vec3((u - .33)*slope, p.y, p.z);
    ADD(slab(q, vec3(.25, .98, .045), .04)*.9, k < 0. ? I : C)
    float y = p.y + (k < 0. ? 0. : .085), c = clamp(floor(y/.17 + .5), -5., 5.);
    ADD(slab(vec3((u - .035)*slope, y - c*.17, p.z), vec3(.115, .052, .085), .03)*.85, L)
  }
  vec3 q = p - vec3(0, AT + .02, .06);
  ADD(slab(q, vec3(.21 + .10*q.y, .19, .11), .08)*.9, G)
  q.y += .15; q.xy *= PULL; q.y -= .15;
  ADD(ext(max(box2(q.xy - vec2(0, -.36), vec2(.10, .24), .09), .055 - length(q.xy - vec2(0, -.47))),
    q.z - .13, .035, .025), G)`,
  }),
  carton: piece({
    about:
      "An egg carton with five eggs, one empty cup and a glass egg above it: missing values, completeness and filling gaps",
    moves: "The glass egg lands in the empty cup and fills with colour. Then all six jump in turn",
    tilt: [36, -30, 0],
    every: 11,
    zoom: 1.208,
    shift: [0.01, 0.1, 0],
    bound: 1.2,
    globals: "float UP, FULL, LIFT[6];",
    move: `
  // Down into the empty cup and full of colour. With the box complete, every egg jumps in
  // turn. Then it is empty again and goes up.
  for (int i = 0; i < 6; i++) {
    float at = .47 + .035*float(i % 3) + (i > 2 ? .0 : .018);
    LIFT[i] = .26*hop((t - at)/.10) + .05*hop((t - at - .10)/.05);
  }
  UP = .46*(1. - trip(t, .02, .20, .84, .99)) + .035*abs(ringing(t, .18, .14, 1.)) + LIFT[2];
  FULL = -.28 + .56*trip(t, .23, .45, .69, .84);`,
    scene: `
  p.y += .16;
  vec3 c = vec3(clamp(floor(p.x/.62 + .5), -1., 1.)*.62, .20, p.z > 0. ? .31 : -.31);
  float body = slab(p, vec3(.98, .20, .66), .13);
  float cup = length((p - c)/vec3(1, 1.1, 1)) - .25;
  ADD(smax(body, -cup, .05)*.9, L)
  int i = int(clamp(floor(p.x/.62 + .5), -1., 1.) + 1.) + (p.z > 0. ? 0 : 3);
  vec3 o = vec3(c.x, .27, c.z);
  if (i != 2)
    ADD(egg(p - o - vec3(0, LIFT[i], 0), vec3(.215, .29, .215))*.9, i == 0 ? I : i == 1 ? O :
      i == 3 ? V : i == 4 ? C : G)
  o = p - vec3(.62, .27 + UP, .31);
  ADD(abs(egg(o, vec3(.205, .28, .205))*.9) - .014, A)
  ADD(max(egg(o, vec3(.180, .252, .180))*.9, o.y - FULL), 20.)
  LIMIT(min(abs(abs(p.x) - .31), abs(p.z)) + .09)`,
    paint: "if (part > 19.) return lacquer(house(.55 - (p.y + .16 - .27 - UP)*1.7));",
  }),
  drawers: piece({
    about:
      "A small cabinet of six drawers with gold knobs: categories, catalogs and feature stores",
    moves: "Its drawers slide open and shut in turn",
    tilt: [22, -34, 0],
    every: 10,
    zoom: 1.19,
    shift: [-0.06, -0.007, 0],
    bound: 1.38,
    globals: "float OUT[6];",
    move: `
  const float FROM[6] = float[6](.52, .80, .94, .36, .20, .66);
  for (int i = 0; i < 6; i++) {
    float s = fract(t - FROM[i]); OUT[i] = .52*trip(s, 0., .16, .24, .42);
  }`,
    scene: `
  p.z += .16;
  ADD(slab(p, vec3(.74, .92, .46), .09), I)
  int col = p.x > 0. ? 1 : 0, at = int(clamp(floor(1.5 - p.y/.575), 0., 2.));
  for (int k = 0; k < 2; k++) {
    int row = k == 0 ? at : clamp(at + (p.y > (1. - float(at))*.575 ? -1 : 1), 0, 2), i = row*2 +
      col;
    vec3 q = p - vec3((float(col) - .5)*.69, (1. - float(row))*.575, .06 + OUT[i]);
    float d = slab(q, vec3(.305, .245, .46), .05);
    d = max(d, -slab(q - vec3(0, .10, -.04), vec3(.25, .28, .40), .03));
    ADD(d, i == 1 ? C : i == 2 ? O : i == 5 ? V : i == 3 ? W : L)
    ADD(ball(q - vec3(0, 0, .52), .06), G)
  }
  // The other column's drawers may stand open just across the middle.
  LIMIT(max(min(abs(p.x) + .035, .28), length(max(abs(p) - vec3(.68, .86, 1.06), 0.))))`,
  }),
  tag: piece({
    about: "A thick luggage tag on a gold loop: labels, annotation and prices",
    moves: "Swings on its loop and turns over to its other colour",
    tilt: [12, -28, 16],
    every: 9,
    zoom: 1.071,
    shift: [-0.07, -0.02, 0],
    bound: 1.18,
    globals: "mat2 SWAY, TURN;",
    move: `
  SWAY = rot(.10*sin(t*TAU*2.));
  TURN = rot(PI*(ease(t, .12, .46) + ease(t, .60, .94)));`,
    scene: `
  p.y -= 1.02; p.xy *= SWAY; p.y += 1.02;
  ADD(ring(yaw(p - vec3(0, .70, 0), 1.1), .32, .032), G)
  p.xz *= TURN;
  float d = box2(p.xy - vec2(0, -.18), vec2(.56, .80), .13);
  d = smax(d, dot(vec2(abs(p.x), p.y), vec2(.7071)) - .66, .06);
  d = max(d, .13 - length(p.xy - vec2(0, .36)));
  ADD(ext(d, p.z, .085, .045), p.z > .0 ? C : I)
  ADD(ring(p - vec3(0, .36, 0), .15, .055), G)
  vec3 q = vec3(p.z > 0. ? p.x : -p.x, p.y, abs(p.z));
  ADD(rod(q, vec3(-.28, -.30, .085), vec3(.28, -.30, .085), .045), W)
  ADD(rod(q, vec3(-.28, -.52, .085), vec3(.12, -.52, .085), .045), W)`,
  }),
  map: piece({
    about: "A folded map with a gold pin in it: countries, regions and markets",
    moves: "The pin hops from panel to panel, and the folds give each time it lands",
    tilt: [42, -28, 0],
    every: 9,
    zoom: 1.274,
    shift: [0.01, 0.211, 0],
    bound: 1.3,
    globals: `
float FOLD;
vec3 PIN;
mat2 TIP;`,
    move: `
  // The pin visits three panels. The sheet gives each time it lands.
  FOLD = 1. - .35*sin(t*TAU*3.)*(.6 + .4*cos(t*TAU));
  float a = ease(t, .06, .24), b = ease(t, .40, .58), c = ease(t, .74, .92);
  PIN = vec3(.25, 0, .10) + a*vec3(-.98, 0, -.16) + b*vec3(1.46, 0, .30) + c*vec3(-.48, 0, -.14);
  PIN.y = .34*(sin(a*PI) + sin(b*PI) + .7*sin(c*PI));
  TIP = rot(.22*(sin(b*TAU) - sin(a*TAU) - .5*sin(c*TAU)));`,
    scene: `
  p.y += .30;
  float f = abs(fract(p.x + 1.) - .5)*2., y = .20*(f - .5)*FOLD;
  float d = (abs(p.y - y)*.88 - .035);
  d = max(d, box2(p.xz, vec2(1., .72), .04));
  ADD(d*.9, 20.)
  vec3 q = p - PIN; q.xy *= TIP;
  ADD(drop(q - vec3(0, .10, 0), .025, .25, .74), G)
  ADD(ball(q - vec3(.10, .92, .23), .085), W)`,
    paint: `
if (part > 19.) {
      float land = sin(p.x*3.1 + 1.2)*cos(p.z*4.0 + p.x*1.3) + .35*sin(p.x*7. - p.z*5.);
      float panel = mod(floor((p.x + 1.)/.5), 2.);
      vec3 sea = blend(INDIGO, LILAC, panel < .5 ? .0 : .35);
      return satin(land > .32 ? linear(CORAL) : land > .22 ? linear(CREAM) : sea); }`,
  }),
  book: piece({
    about: "An open book with thick, curved pages: documentation, sources and data dictionaries",
    moves:
      "A leaf rises from the right, bends as it turns and settles on the left. The next one has another colour",
    tilt: [38, -30, 0],
    every: 11,
    zoom: 1.25,
    shift: [0.01, 0.151, 0],
    bound: 1.3,
    globals: `
vec2 LEAF[8];
float LEAF_;`,
    move: `
  // A leaf rises out of the right-hand pages, bends as it turns and sinks into the left.
  // The next one has another colour.
  float u = fract(t*2. + .40), a = mix(-.02, PI + .02, ease(u, .06, .90)), up = sin(a);
  LEAF_ = fract(t + .20) < .5 ? C : V; LEAF[0] = vec2(0, .02 + .06*up);
  for (int i = 1; i < 8; i++) {
    float s = float(i)/7., b = a + up*(.55 - 1.15*s) +
      (1. - up)*(a < PI*.5 ? 1. : -1.)*(.42 - .72*s);
    LEAF[i] = LEAF[i-1] + .128*vec2(cos(b), sin(b));
  }`,
    scene: `
  p.y += .16;
  float x = abs(p.x), z = abs(p.z);
  float top = .06 + .26*pow(clamp(x/.95, 0., 1.), .42)*(1. - .55*clamp(x/.95, 0., 1.));
  float low = -.10 + .02*x;
  float d = max(max(p.y - top, low - p.y), max(x - .90, z - .66));
  ADD(d*.55, 20.)
  ADD(slab(vec3(x - .49, p.y + .145 - .02*x, p.z), vec3(.49, .04, .72), .035), I)
  float leaf = 9.;
  for (int i = 0; i < 7; i++) leaf = min(leaf, line2(p.xy, LEAF[i], LEAF[i+1]));
  ADD(max(leaf - .018, z - .64), LEAF_)
  ADD(max(max(abs(p.x + .30) - .05, abs(p.y - .235) - .012), abs(p.z - .30) - .50)*.8, G)`,
    paint: `
if (part > 19.)
  return matte(abs(p.x) > .885 || abs(p.z) > .645 ? mix(LILAC, CREAM, step(.5, fract(p.y*22.))) :
    CREAM);`,
  }),
}
