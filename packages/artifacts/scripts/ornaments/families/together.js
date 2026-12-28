import { piece } from "../piece.js"

export const title = "Several agents, and people"
export const scenes = {
  hub: piece({
    about: "A large bead with six rods out to smaller ones: orchestrators, delegation and routing",
    moves: "Gold beads run out along one rod at a time, stop inside the bead there and come home",
    tilt: [14, -24, 0],
    every: 9,
    zoom: 1.274,
    shift: [0.02, -0.01, 0],
    bound: 1.3,
    globals: `
const vec3 K[6] = vec3[6](vec3(.05, 1.0, -.05), vec3(.90, .46, .20), vec3(.86, -.52, -.12),
  vec3(-.05, -1.0, .10), vec3(-.90, -.46, .20), vec3(-.86, .52, -.12));
mat2 ROUND;
float RUN[6], BALL[6], BEAT;`,
    move: `
  // A gold bead for each rod: out, a moment inside the other, and back home.
  const float TURN[6] = float[6](2., 0., 4., 1., 5., 3.);
  BEAT = 0.; ROUND = rot(.22*sin(t*TAU));
  for (int i = 0; i < 6; i++) {
    float s = fract(t + .085 - TURN[i]/6.);
    RUN[i] = ease(s, 0., .16) - ease(s, .20, .36); BALL[i] = .20 + .045*ringing(s, .13, .16, 1.);
    BEAT += .030*ringing(s, .31, .14, 1.);
  }`,
    scene: `
  p.xz *= ROUND;
  ADD(ball(p, .37 + BEAT), I)
  for (int i = 0; i < 6; i++) {
    vec3 k = K[i]; ADD(length(p - k*clamp(dot(p, k)/dot(k, k), 0., 1.)) - .040, L)
    ADD(ball(p - k, BALL[i]), i == 0 ? O : i == 1 ? C : i == 2 ? V : i == 3 ? L : i == 4 ? C : O)
    ADD(ball(p - k*RUN[i], .10), G)
  }`,
  }),
  ramps: piece({
    about: "A zigzag of ramps, one below the other: handoffs, workflows and stages in order",
    moves: "A gold bead rolls from ramp to ramp, then rides a lift back up",
    tilt: [20, -28, 0],
    every: 10,
    zoom: 1.27,
    shift: [-0.141, -0.016, 0],
    bound: 1.66,
    globals: `
const mat2 DOWN = mat2(.98007, .19867, -.19867, .98007), UP = mat2(.98007, -.19867, .19867, .98007);
vec3 BEAD;
float LIFT, GIVE[4];
/* On ramp i, x to the high side of its middle. */
vec2 on(int i, float x) {
  float s = i % 2 == 0 ? 1. : -1.; return vec2(s*.08 + s*x*.98, .695 - float(i)*.47 + x*.1987);
}`,
    move: `
  // Ramp by ramp, a drop between each two, then up again on the lift.
  float s = fract(t + .312); LIFT = mix(-.92, .83, 1. - ease(s, .06, .40) + ease(s, .73, .93));
  for (int i = 0; i < 4; i++) GIVE[i] = .035*ringing(s, float(i)*.17 + .036, .12, 1.5);
  if (s < .68) {
    int k = int(s/.17); float f = fract(s/.17), u = min(f/.24, 1.), g = max(f - .24, 0.)/.76;
    vec2 a = k == 0 ? vec2(1.0, .87) : on(k - 1, -.80), b = on(k, mix(.64, -.80, g*sqrt(g)));
    a = mix(a, b, vec2(u, u*u)); if (k > 0) a.x += (k % 2 == 0 ? .07 : -.07)*hop(u);
    BEAD = vec3(a.x, a.y - GIVE[k] + .045*hop((f - .24)/.16), 0);
  } else
    BEAD = vec3(mix(.704, 1.0, ease(s, .67, .73)),
      max(LIFT + .04, mix(on(3, -.80).y, -.88, ease(s, .68, .72))), 0);`,
    scene: `
  for (int i = 0; i < 4; i++) {
    bool left = i % 2 == 0; vec3 q = p - vec3(left ? .08 : -.08, .70 - float(i)*.47 - GIVE[i], 0);
    q.xy *= left ? DOWN : UP;
    ADD(max(max(abs(length(q.yz) - .19) - .035, q.y - .03), abs(q.x) - .76), 20. + float(i))
  }
  ADD(ball(p - BEAD, .150), G)
  ADD(rod(vec3(abs(p.x), p.yz), vec3(1.0, -1.05, -.26), vec3(1.0, 1.0, -.26), .045), L)
  ADD(rod(vec3(p.x, abs(p.y + .025), p.z), vec3(-1.0, 1.025, -.26), vec3(1.0, 1.025, -.26), .045),
    L)
  ADD(slab(p - vec3(1.0, LIFT - .14, .01), vec3(.165, .028, .20), .022), L)
  ADD(slab(p - vec3(1.0, LIFT - .06, -.25), vec3(.085, .11, .085), .03), G)`,
    paint: "if (part > 19.) return lacquer(house((part - 20.)/3.));",
  }),
  swarm: piece({
    about: "A flock of small darts, one of them gold: many agents at once, crowds and simulation",
    moves: "They wheel round together like birds, and each keeps its place",
    tilt: [16, -20, -8],
    every: 14,
    zoom: 1.095,
    shift: [-0.039, 0.08, 0],
    bound: 1.34,
    globals: `
const int KEEP[18] = int[18](13, 0, 8, 16, 3, 11, 6, 14, 1, 9, 17, 4, 12, 7, 15, 2, 10, 5);
vec3 AT[18], GO[18];
float ROUND;
float dart(vec3 p, int i) {
  float w = i == 13 ? 1.9 : 1.36; vec3 q = p - AT[i]; float y = -dot(q, GO[i]);
  return drop(vec3(sqrt(max(dot(q, q) - y*y, 0.)), y + .13*w, 0), .014, .070*w, .24*w);
}`,
    move: `
  // Each keeps its place in the wheel, a little ahead or behind, nearer or further out.
  ROUND = t*TAU + .17;
  for (int k = 0; k < 18; k++) {
    float i = float(KEEP[k]), a = i*2.399 + .4, out_ = i*1.7;
    float R = (.30 + .74*sqrt((i + .5)/18.))*(1. + .08*(sin(t*TAU*2. + out_) - sin(out_)));
    a += t*TAU + .18*(sin(t*TAU + i) - sin(i)); vec2 c = vec2(cos(a), sin(a));
    float h = c.y*.825 + c.x*.565;
    AT[k] = vec3(c.x, c.y*.72, .42*h)*R + vec3(0, .20*c.x*c.y, 0);
    GO[k] = normalize(vec3(-c.y, c.x*.78 + .18, .40*(c.x*.825 - c.y*.565)) - vec3(c, 0)*.25);
  }`,
    scene: `
  // They stand in order of angle, so only those around p's own can be the nearest.
  int from = int((atan(p.y/.72, p.x) - ROUND)/TAU*18. + 33.); float least = 1e6; int m = 0;
  for (int j = 0; j < 7; j++) {
    int i = (from + j) % 18; vec3 q = p - AT[i]; float e = dot(q, q);
    if (e < least) { least = e; m = i; }
  }
  float l = sqrt(least) - .30;
  if (l > .12 && !shining) { ADD(l, 20.) } else {
    ADD(dart(p, m), m == 13 ? G : 20.)
    for (int j = 0; j < 7; j++) {
      int i = (from + j) % 18; vec3 q = p - AT[i];
      float far_ = clamp(r.x, 0., .20) + (i == 13 ? .30 : .22);
      if (i != m && dot(q, q) < far_*far_) ADD(dart(p, i), i == 13 ? G : 20.)
    }
  }
  LIMIT(.20)`,
    paint: "if (part > 19.) return lacquer(house(.5 + p.y*.62 + p.x*.12));",
  }),
  hive: piece({
    about:
      "A honeycomb with honey in some of its cells: shared work, worker pools and many small tasks",
    moves: "Cells rise, fill, sink and empty again, in turn across the comb",
    tilt: [30, -28, 0],
    every: 12,
    zoom: 1.194,
    shift: [-0.02, -0.03, 0],
    bound: 1.24,
    globals: "vec2 CELL[25];",
    move: `
  // A cell rises, fills, comes down and gives it all away again.
  for (int i = 0; i < 25; i++) {
    float id = float(i) - 12., x = floor(float(i)/5.) - 2., y = float(i) - x*5. - 12.,
      f = fract(t + .62 + .11*x + .13*y + .30*hash(id));
    CELL[i] = vec2(.17*trip(f, 0., .10, .34, .46), .15*trip(f, .07, .28, .50, .68));
  }`,
    scene: `
  float c0 = clamp(floor(p.x/.402), -2., 1.);
  for (float x = c0; x < c0 + 1.5; x++) {
    float odd = mod(abs(x), 2.)*.5, top = 2. - abs(x)*.5, v = p.y/.464,
      a = clamp(floor(v - odd + .5) + odd, -top, top);
    for (int k = 0; k < 2; k++) {
      float y = k == 0 ? a : clamp(a + (v > a ? 1. : -1.), -top, top);
      vec2 up = CELL[int(x*5. + y - odd + 12.5)];
      float h = hex2(p.xy - vec2(x*.402, y*.464), .222), z = p.z - up.x;
      ADD(smax(ext(h, z, .16, .035), -max(h + .052, .02 - z), .02), x + y - odd < -.5 ? I : x + y -
        odd > 1.5 ? C : x + y - odd > .5 ? O : V)
      vec2 e = p.xy - vec2(x*.402, y*.464);
      ADD(ext(h + .055, z, .03, .02), W)
      if (up.y > .03) ADD(ext(h + .055, z + 1.4*dot(e, e), up.y + .02, .02)*.9, 20.)
    }
  }
  LIMIT(max(.12, abs(p.z) - .42))`,
    paint: "if (part > 19.) return lacquer(vec3(1., .56, .10));",
  }),
  lanes: piece({
    about:
      "Four lanes with a capsule in each and a gold finish line: parallel runs, concurrency and time to finish",
    moves: "They set off together, come in one after the other and wait for the last",
    tilt: [46, -34, 0],
    every: 8,
    zoom: 1.528,
    shift: [0.01, 0.151, 0],
    bound: 1.5,
    globals: `
vec2 AT[4];
float NUDGE;`,
    move: `
  // Off together, in one after the other. The last one in, all hop and go back.
  float s = fract(t + .27); NUDGE = 0.;
  for (int i = 0; i < 4; i++) {
    float d = i == 0 ? .37 : i == 1 ? .60 : i == 2 ? .27 : .47, back = .76 + .018*float(i);
    AT[i] = vec2(mix(-.84, .555, ease(s, .02, d) - ease(s, back, back + .16)) -
      .05*ringing(s, d - .02, .10, 1.) - .06*hop((s - back + .05)/.06),
      .22*hop((s - .625 - .012*float(i))/.09));
    NUDGE += .03*ringing(s, d - .035, .10, 1.);
  }`,
    scene: `
  ADD(slab(p + vec3(0, .10, 0), vec3(1.14, .08, .92), .06), L)
  float k = clamp(floor(p.z/.45 + .5), -1., 1.);
  ADD(rod(p - vec3(0, -.01, k*.45), vec3(-1.04, 0, 0), vec3(1.04, 0, 0), .018), W)
  k = clamp(floor(p.z/.45 + 2.), 0., 3.); float z = (k - 1.5)*.45, x = AT[int(k)].x;
  vec3 q = p - vec3(0, AT[int(k)].y, 0); k = k < .5 ? I : k < 1.5 ? V : k < 2.5 ? C : O;
  ADD(rod(q, vec3(x, .13, z), vec3(x + .26, .13, z), .140), k)
  ADD(rod(p, vec3(-1.0, .0, z), vec3(x + .02, .0, z), .034), k)
  LIMIT(max(.225 - abs(p.z - z), 0.) + .08)
  ADD(slab(p - vec3(1.0 + NUDGE, .10, 0), vec3(.045, .14, .92), .035), G)`,
  }),
  mobile: piece({
    about:
      "Thin gold arms hanging from a hook, with a shape balanced at each end: teams, hierarchies and balance",
    moves: "The arms turn at different speeds and stay in balance",
    tilt: [8, -18, 0],
    every: 18,
    zoom: 1.368,
    shift: [-0.221, -0.171, 0],
    bound: 1.7,
    globals: "mat2 ONE, TWO, THREE;",
    move: `
  // The top arm sways, the second goes round once, the smallest twice and the other way.
  ONE = rot(.42*sin(t*TAU)); TWO = rot(-t*TAU - .42*sin(t*TAU)); THREE = rot(3.*t*TAU);`,
    scene: `
  p.y -= .06;
  ADD(ring(p - vec3(-.10, 1.10, 0), .09, .024), G)
  ADD(rod(p, vec3(-.10, 1.02, 0), vec3(-.10, .80, 0), .010), G)
  p.x += .10; p.xz *= ONE;
  ADD(bend(p, vec3(-.78, .60, 0), vec3(-.02, 1.0, 0), vec3(.62, .60, 0), .026), G)
  ADD(rod(p, vec3(-.78, .60, 0), vec3(-.78, .20, 0), .010), G)
  ADD(egg(p - vec3(-.78, -.10, 0), vec3(.24, .31, .24)), I)
  if (length(p - vec3(.62, -.10, 0)) - 1.06 < r.x) {
    ADD(rod(p, vec3(.62, .60, 0), vec3(.62, .325, 0), .010), G)
    p.x -= .62; p.xz *= TWO;
    ADD(bend(p, vec3(-.50, .16, .14), vec3(-.02, .50, 0), vec3(.48, .14, -.14), .024), G)
    ADD(rod(p, vec3(-.50, .16, .14), vec3(-.50, -.22, .14), .010), G)
    ADD(ball(p - vec3(-.50, -.42, .14), .20), C)
    ADD(rod(p, vec3(.48, .14, -.14), vec3(.48, -.08, -.14), .010), G)
    p -= vec3(.48, 0, -.14); p.xz *= THREE;
    ADD(bend(p, vec3(-.32, -.26, .05), vec3(.0, .08, .0), vec3(.32, -.24, -.05), .022), G)
    ADD(rod(p, vec3(-.32, -.26, .05), vec3(-.32, -.62, .05), .010), G)
    ADD(disc((p - vec3(-.32, -.80, .05)).xzy, .19, .05, .04), L)
    ADD(rod(p, vec3(.32, -.24, -.05), vec3(.32, -.46, -.05), .010), G)
    ADD(slab(yaw(p - vec3(.32, -.62, -.05), .6), vec3(.135), .04), O)
  }`,
  }),
  council: piece({
    about: "Seven figures around a round table: review panels, voting and consensus",
    moves: "They lean in one at a time and change colour until all agree. Then all nod",
    tilt: [34, -16, 0],
    every: 11,
    zoom: 1.111,
    shift: [-0.02, 0.301, 0],
    bound: 1.32,
    globals: `
vec2 BOW[7];
float VOTE[7], JUMP;`,
    move: `
  // Each has a say in turn, and those who thought otherwise come round. Then all nod.
  const float SAY[7] = float[7](2., 0., 1., 4., 3., 5., 6.);
  JUMP = .34*hop((t - .725)/.10) + .10*hop((t - .825)/.05);
  for (int i = 0; i < 7; i++) {
    float at = .03 + SAY[i]*.092, all = .70 + .004*float(i);
    BOW[i] = vec2(.34*trip(t, at, at + .05, at + .07, at + .13) +
      .20*trip(t, all, all + .04, all + .06, all + .12), .09*hop((t - all - .13)/.06));
    VOTE[i] = ease(t, at + .02, at + .08) - ease(t, .90 + .008*float(i), .945 + .008*float(i));
  }`,
    scene: `
  p.y += .10;
  ADD(disc(p - vec3(0, .02, 0), .52, .06, .05), L) ADD(disc(p + vec3(0, .24, 0), .10, .24, .02), L)
  ADD(disc(p + vec3(0, .48, 0), .32, .05, .04), L)
  ADD(ball(p - vec3(0, .19 + JUMP, 0), .12), G)
  float n = mod(floor((atan(p.z, p.x) - .45)/(TAU/7.) + .5), 7.); int i = int(n);
  vec3 q = yaw(p, -.45 - n*TAU/7.) - vec3(.92, -.46, 0); q.xy *= rot(-BOW[i].x); q.y -= BOW[i].y;
  ADD(min(drop(q, .185, .075, .40), ball(q - vec3(0, .60, 0), .145)), 20. + n)
  LIMIT(max(.16, max(abs(length(p.xz) - .84) - .30, abs(p.y + .20) - .55)))`,
    paint: `
if (part > 19.) {
  int i = int(part - 19.5);
  return between(i == 2 || i == 5 ? L : i == 0 || i == 3 ? I : C, C, VOTE[i]);
}`,
  }),
  braid: piece({
    about: "Three thick strands plaited into one: merging work, combined models and shared effort",
    moves: "The strands run over and under each other without end",
    tilt: [8, -14, 18],
    every: 11,
    zoom: 1.282,
    shift: [0.01, 0, 0],
    bound: 1.26,
    globals: "vec2 RUN;",
    move: "RUN = vec2(-t*TAU, 1. - .10*swing(t*2.));",
    scene: `
  for (float i = 0.; i < 3.; i++) {
    float a = p.y*3.5 + i*TAU/3. + RUN.x; vec2 c = vec2(.31*sin(a), .17*sin(2.*a))*RUN.y;
    ADD(max((length(p.xz - c) - .172)*.56, abs(p.y) - 1.08), i < .5 ? I : i < 1.5 ? O : C)
  }
  ADD(flat_(p - vec3(0, 1.05, 0), .42, .07), G) ADD(flat_(p + vec3(0, 1.05, 0), .42, .07), G)`,
  }),
  dolls: piece({
    about:
      "Four nesting dolls, the largest standing open and empty: subagents, nested tasks and levels of detail",
    moves:
      "One after another they open, take in the next one down and close, until one is left. Then all come out again",
    tilt: [12, -20, 0],
    every: 14,
    zoom: 1.357,
    shift: [0.04, 0.03, 0],
    bound: 1.68,
    globals: `
vec4 AT[4];
mat2 KNOCK;
float doll(vec3 p, float s) {
  p /= s; return smin(egg(p, vec3(.50, .60, .50)), ball(p - vec3(0, .62, 0), .33), .16)*s*.9;
}
/* Up, across and down into the open one, or out of it the same way. */
vec3 into(vec3 a, vec3 b, float peak, float f) {
  float u = ease(f, .25, .80);
  return vec3(mix(a.x, b.x, u), mix(mix(a.y, b.y + peak, ease(f, 0., .50)), b.y, ease(f, .55, 1.)),
    mix(a.z, b.z, u));
}`,
    move: `
  // One after the other they open, take in the next one down and close, until a single
  // doll is left. A knock from inside, and all come out again.
  float v = clamp((t - .05)/.09, 0., 1.) - clamp((t - .87)/.09, 0., 1.),
    w = clamp((t - .21)/.10, 0., 1.) - clamp((t - .71)/.10, 0., 1.),
    c = clamp((t - .35)/.11, 0., 1.) - clamp((t - .59)/.10, 0., 1.);
  AT[0] = vec4(-.70, -.62, 0, 1. - trip(t, .455, .52, .56, .61) + .16*trip(t, .34, .38, .43, .47) +
    .16*trip(t, .59, .62, .67, .72));
  AT[1] = vec4(into(vec3(.08, -.74, .16), AT[0].xyz, .47, c), trip(t, .17, .22, .305, .345) +
    trip(t, .67, .72, .80, .85));
  AT[2] = vec4(into(vec3(.66, -.844, .26), AT[1].xyz, .37, w), trip(t, .005, .06, .135, .175) +
    trip(t, .82, .875, .95, .99));
  AT[3] = vec4(into(vec3(1.08, -.94, .34), AT[2].xyz, .29, v), 0);
  // Whatever is shut away needn't be drawn.
  if (AT[0].w < .002 && c > .999) AT[1].w = -1.; if (AT[1].w < .002 && w > .999) AT[2].w = -1.;
  if (AT[2].w < .002 && v > .999) AT[3].w = -1.;
  KNOCK = rot(.07*ringing(t, .515, .05, 2.));`,
    scene: `
  p -= vec3(-.70, -1.12, 0); p.xy *= KNOCK; p += vec3(-.70, -1.12, 0);
  for (int i = 0; i < 4; i++) {
    float up = AT[i].w, s = i == 0 ? .84 : i == 1 ? .64 : i == 2 ? .46 : .30, k = i == 0 ? I :
      i == 1 ? C : i == 2 ? O : V;
    vec3 q = p - AT[i].xyz;
    if (up < 0. || length(q - vec3(-.1, .15 + .5*up, 0)*s) - (.80 + .62*up)*s > r.x) continue;
    if (up < .002) {
      ADD(doll(q, s), k)
    } else { float o = doll(q, s); ADD(max(max(o, q.y - .04), -max(o + .045, -q.y - .6)), k) }
    vec3 t = spin(q - vec3(-.21, 1.26, -.05)*s*up, .32*up);
    if (up > .002) {
      float u = doll(t, s); ADD(max(max(u, .06 - t.y), -max(u + .045, t.y - .72*s)), k)
    }
    if (i == 0) ADD(flat_(q - vec3(0, .02, 0), .408, .034), G)
    ADD(egg(t - vec3(0, .62, .236)*s, vec3(.21, .226, .135)*s), W)
  }`,
  }),
  team: piece({
    about: "Three pawns of different heights, one with a gold head: people, roles and audiences",
    moves: "One at a time hops forward and bows, while the others lean in to look",
    tilt: [16, -22, 0],
    every: 9,
    zoom: 1.203,
    shift: [0.09, 0.14, 0],
    bound: 1.6,
    globals: `
vec3 AT[3];
vec2 BOW[3];
float pawn(vec3 p, float s) {
  p /= s;
  float d = min(disc(p - vec3(0, .09, 0), .42, .09, .06),
    smin(disc(p - vec3(0, .22, 0), .33, .06, .05), drop(p - vec3(0, .24, 0), .27, .11, .74), .12));
  return min(d, disc(p - vec3(0, 1.06, 0), .22, .045, .04))*s;
}`,
    move: `
  // One at a time hops forward and bows, while the other two lean in to look.
  const vec3 HOME[3] = vec3[3](vec3(-.02, -.98, -.18), vec3(-.72, -.98, .22), vec3(.72, -.98, .20)),
    STEP[3] = vec3[3](vec3(.0, 0, .62), vec3(.16, 0, .40), vec3(-.16, 0, .40));
  float act[3];
  for (int i = 0; i < 3; i++) {
    float s = clamp((t - (i == 1 ? 0. : i == 2 ? 1. : 2.)/3.)*3., 0., 1.); act[i] = s;
  }
  for (int i = 0; i < 3; i++) {
    float s = act[i], a = act[(i + 1) % 3], b = act[(i + 2) % 3];
    AT[i] = HOME[i] + STEP[i]*(ease(s, .06, .26) - ease(s, .70, .90)) +
      vec3(0, .24*(hop((s - .06)/.20) + hop((s - .70)/.20)), 0);
    float look_a = trip(a, .10, .30, .60, .80), look_b = trip(b, .10, .30, .60, .80),
      to = HOME[(i + 1) % 3].x - HOME[i].x, to_b = HOME[(i + 2) % 3].x - HOME[i].x;
    BOW[i] = vec2(.11*(look_a*sign(to) + look_b*sign(to_b)), -.30*trip(s, .30, .42, .50, .64) -
      .07*(look_a + look_b));
  }`,
    scene: `
  p.y -= .04;
  for (int i = 0; i < 3; i++) {
    float s = i == 0 ? 1.18 : i == 1 ? .84 : .70, k = i == 0 ? I : i == 1 ? C : L;
    vec3 q = p - AT[i]; q.yz *= rot(BOW[i].y); q.xy *= rot(BOW[i].x);
    ADD(pawn(q, s), k) ADD(ball(q - vec3(0, 1.33*s, 0), .27*s), i == 0 ? G : k)
  }`,
  }),
}
