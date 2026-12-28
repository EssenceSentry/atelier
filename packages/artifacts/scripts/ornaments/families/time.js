import { piece } from "../piece.js"

export const title = "Forecasts, cycles and change"
export const scenes = {
  hourglass: piece({
    about: "A glass hourglass with coral beads: time left, latency and waiting",
    moves: "The beads run down one by one. Then the glass turns over, and they start again",
    tilt: [14, -24, 12],
    every: 15,
    zoom: 1.272,
    shift: [0.02, 0.03, 0],
    bound: 1.3,
    globals: `
mat2 OVER;
vec3 AT[22];
/* Places in the upper bulb, counted from the neck, and on the heap below in the order
   they fill. */
vec3 high(float k) {
  if (k < .5) return vec3(0, .13, 0);
  vec2 c = k < 3.5 ? vec2((k - 1.)/3., .115) : k < 4.5 ? vec2(0) : k < 10.5 ?
    vec2((k - 5.)/6. + .05, .205) : k < 13.5 ? vec2((k - 11.)/3. + .1, .118) :
    vec2((k - 14.)/8., .335);
  return vec3(cos(c.x*TAU)*c.y, k < 3.5 ? .285 : k < 10.5 ? .445 : .605, sin(c.x*TAU)*c.y);
}
vec3 low(float k) {
  vec2 c = k < 2.5 ? vec2(k/3., .115) : k < 11.5 ? vec2((k - 3.)*4./9. + .05, .315) : k < 12.5 ?
    vec2(0) : k < 18.5 ? vec2((k - 13.)/6., .205) : vec2((k - 19.)/3. + .2, .115);
  return vec3(cos(c.x*TAU)*c.y, k < 11.5 ? -.71 : k < 18.5 ? -.555 : -.40, sin(c.x*TAU)*c.y);
}`,
    move: `
  // They run down one by one. Then the glass turns over, and the last to land is the first
  // to leave.
  float s = fract(t + .36), over = ease(s, .80, .94);
  OVER = rot(-PI*over);
  float gone = 22.*clamp(s/.70, 0., 1.);
  for (int i = 0; i < 22; i++) {
    float f = float(i), k = max(f - gone, 0.), u = clamp((s/.70*22. - f)/2.6, 0., 1.);
    vec3 a = mix(high(floor(k)), high(ceil(k)), fract(k)), b = low(f);
    if (u > 0.) { a = high(0.); a = vec3(b.xz*smoothstep(.45, 1., u), mix(a.y, b.y, u*u)).xzy; }
    vec3 c = high(21. - f)*vec3(-1, -1, 1);
    AT[i] = mix(a, c, ease(s, .84 + .002*f, .955 + .002*f));
  }`,
    scene: `
  p.xy *= OVER;
  float w = .115 + .50*pow(sin(min(abs(p.y)/.80, 1.)*PI*.5), 1.6);
  ADD(max((abs(length(p.xz) - w) - .022)*.6, abs(p.y) - .82), A)
  ADD(disc(vec3(p.x, abs(p.y) - .92, p.z), .74, .10, .06), I)
  ADD(min(rod(vec3(abs(p.x), p.yz), vec3(.555, -.9, .32), vec3(.555, .9, .32), .032),
    rod(p, vec3(0, -.9, -.64), vec3(0, .9, -.64), .032)), G)
  if (length(p.xz) < w + r.x) BEADS(22, AT, .098, 20.)`,
    paint: `
if (part > 19.) { float k = part - 20.; return swatch(mod(min(k, 21. - k), 4.) == 1. ? O : C); }`,
  }),
  cradle: piece({
    about: "Five beads hanging in a row from a gold frame: cause and effect, lag and momentum",
    moves: "The end beads swing out in turn, and the three between them only tremble",
    tilt: [16, -30, 0],
    every: 2.4,
    zoom: 1.327,
    shift: [-0.001, 0.141, 0],
    bound: 1.58,
    globals: "vec3 AT[5];",
    move: `
  float hit = fract(t*2. + .5);
  for (int i = 0; i < 5; i++) {
    float c = cos(t*TAU), a = i == 0 ? -.54*max(c, 0.) : i == 4 ? .54*max(-c, 0.) :
      (i == 2 ? -.016 : .016)*sin(hit*TAU*3.)*exp(-7.*hit);
    AT[i] = vec3((float(i) - 2.)*.35 + 1.22*sin(a), .82 - 1.22*cos(a), 0);
  }`,
    scene: `
  ADD(slab(p + vec3(0, .92, 0), vec3(1.0, .075, .54), .05), L)
  vec3 q = vec3(p.xy, abs(p.z) - .42);
  ADD(min(rod(q, vec3(-.92, .82, 0), vec3(.92, .82, 0), .042),
    rod(vec3(abs(q.x), q.yz), vec3(.92, -.90, 0), vec3(.92, .82, 0), .042)), G)
  for (int i = 0; i < 5; i++) {
    float x = (float(i) - 2.)*.35; vec3 c = AT[i];
    ADD(ball(p - c, .175), i == 0 ? C : i == 1 ? O : i == 2 ? L : i == 3 ? V : I)
    ADD(rod(vec3(p.xy, abs(p.z)), c, vec3(x, .82, .42), .010), W)
  }`,
  }),
  horn: piece({
    about:
      "Nested glass shells that widen to the right around a gold line: forecasts, growing uncertainty and scenarios",
    moves: "The mouth narrows and widens, and the line ripples inside it",
    tilt: [14, -40, 8],
    every: 9,
    zoom: 1.261,
    shift: [-0.261, 0.05, 0],
    bound: 1.54,
    globals: `
vec2 WIDE;
float SWAY, RUN;`,
    move: `
  float shut = trip(t, .06, .34, .46, .76) - .12*ringing(t, .76, .22, 1.);
  WIDE = vec2(.84 - .46*shut, .44 - .28*shut);
  SWAY = .10 + .06*sin(t*TAU*2.)*(1. - shut) - .06*shut; RUN = t*TAU*2.;`,
    scene: `
  float u = clamp((p.x + 1.08)/2.16, 0., 1.), l = length(p.yz), s = pow(u, 1.6);
  ADD(max((abs(l - .07 - WIDE.x*s) - .022)*.62, abs(p.x) - 1.06), A)
  ADD(max((abs(l - .05 - WIDE.y*s) - .022)*.62, abs(p.x) - 1.06), T)
  ADD(ring((p - vec3(1.06, 0, 0)).zyx, .07 + WIDE.x, .055), I)
  ADD(ring((p - vec3(1.06, 0, 0)).zyx, .05 + WIDE.y, .045), C)
  float i = clamp(floor(p.x/.54 + 2.5), 1., 3.);
  ADD(ring((p - vec3(-1.08 + i*.54, 0, 0)).zyx, .07 + WIDE.x*pow(i*.25, 1.6), .020), V)
  float g = SWAY*sin(p.x*4.4 - RUN)*u;
  ADD(max(length(vec2(p.y - g, p.z - SWAY*.6*(cos(p.x*4.4 - RUN) - 1.)*u)) - .040, abs(p.x) -
    1.2)*.85, G)
  ADD(ball(p - vec3(-1.12, 0, 0), .11), G)`,
  }),
  calendar: piece({
    about: "A desk calendar on two gold rings: schedules, daily figures and deadlines",
    moves:
      "A bead hops from day to day and turns each one over. After a week the whole month turns over in a wave",
    tilt: [18, -32, 0],
    every: 10,
    zoom: 1.137,
    shift: [-0.07, 0.02, 0],
    bound: 1.34,
    globals: `
float TURN[7], DAY;
vec3 BEAD;`,
    move: `
  // A bead goes through the week, a hop a day. Each day turns over as it lands. At the end
  // it flies back, and the whole month turns over in a wave.
  float s = fract(t + .487); DAY = s;
  float n = clamp((s - .05)/.105, 0., 6.), k = min(floor(n), 5.), f = clamp((n - k)*1.8, 0., 1.),
    back = clamp((s - .80)/.18, 0., 1.);
  BEAD = vec3((k + f - 3.)*.255, -.20, .20 + .20*hop(f));
  if (back > 0.)
    BEAD = vec3(.765 - 1.53*back*back*(3. - 2.*back), -.20 + .20*sin(back*PI), .20 + .45*hop(back));
  for (int i = 0; i < 7; i++) {
    float d = float(i); TURN[i] = PI*ease(n, d - .50, d + .10 + .001*d);
  }
  TURN[0] = PI*ease(s, .0, .06);`,
    scene: `
  vec3 q = nod(p - vec3(0, -.02, .10), .14);
  ADD(slab(q, vec3(.96, .80, .055), .05), W)
  ADD(slab(q - vec3(0, .62, .01), vec3(.96, .20, .06), .05), C)
  vec2 g = vec2(clamp(floor(q.x/.255 + .5), -3., 3.), clamp(floor((q.y + .20)/.235 + .5), -2., 2.));
  if (!(g.y > 1.5 && g.x < -1.5) && !(g.y < -1.5 && g.x > .5)) {
    float late = (g.x - g.y + 5.)*.0105, a = PI*ease(DAY, .775 + late, .885 + late) +
      (g.y == 0. ? TURN[int(g.x) + 3] : 0.);
    vec3 d = q - vec3(g.x*.255, g.y*.235 - .20, .065 + .085*abs(sin(a))); d.yz *= rot(a);
    ADD(slab(d, vec3(.098, .088, .028), .025), g.y == 0. && d.z < 0. ? I : g.x > 1.5 || g.x < -2.5 ?
      O : L)
  }
  LIMIT(max(.10, q.z - .22))
  ADD(ball(q - BEAD, .105), G)
  ADD(ring((vec3(abs(q.x) - .52, q.y - .80, q.z + .05)).zyx, .13, .034), G)
  vec3 b = nod(p - vec3(0, -.02, -.24), -.22); ADD(slab(b, vec3(.96, .80, .045), .04), I)`,
  }),
  metronome: piece({
    about: "A metronome with a gold weight on its arm: cadence, refresh rates and routines",
    moves: "The arm ticks from side to side, and the lower its weight slides, the faster it goes",
    tilt: [14, -30, 0],
    every: 11,
    zoom: 1.202,
    shift: [0.01, 0.12, 0],
    bound: 1.4,
    globals: `
mat2 BEAT;
float SET;`,
    move: `
  // The lower the weight, the faster it ticks.
  float low = .5 - .5*cos(t*TAU);
  SET = 1.16 - .56*low; BEAT = rot(-.31*sin(TAU*7.*t - 3.4*sin(t*TAU) + .58));`,
    scene: `
  float h = clamp((p.y + .86)/1.76, 0., 1.), w = mix(.60, .24, h);
  float d = max(smax(abs(p.x) - w, abs(p.z) - w*.82, .08)*.95, abs(p.y - .02) - .88);
  ADD(smax(d, abs(p.y - .02) - .86, .08), I)
  float f = max(max(abs(p.x) - w*.62, abs(p.y - .06) - .66), abs(p.z - w*.82) - .025); ADD(f*.9, L)
  ADD(slab(p + vec3(0, .92, 0), vec3(.70, .085, .60), .05), N)
  vec3 q = p - vec3(0, -.56, .60); q.xy *= BEAT; q.yz *= rot(-.10);
  ADD(rod(q, vec3(0), vec3(0, 1.62, 0), .030), W) ADD(ball(q, .075), G)
  ADD(ext(max(box2(q.xy - vec2(0, SET), vec2(.17, .13), .03), abs(q.x) - .13 - (q.y - SET)*.28),
    q.z, .075, .035), G)`,
  }),
  tank: piece({
    about: "A glass globe half full of coloured liquid: stock, capacity and how full something is",
    moves: "Fills, drains and settles, with a slow slosh after each change",
    tilt: [14, -24, 0],
    every: 11,
    zoom: 1.149,
    shift: [0, 0.151, 0],
    bound: 1.2,
    globals: `
float LEVEL, CHOP, RUN;
float top(vec2 p) { return LEVEL + CHOP*(.075*sin(p.x*3.4 + .6 + RUN) + .03*sin(p.y*5. + RUN)); }`,
    move: `
  // Fills, drains and settles where it was. Each change leaves a slosh behind.
  LEVEL = .06 + .30*ease(t, .02, .22) - .62*ease(t, .38, .62) + .32*ease(t, .76, .94);
  CHOP = 1. + .9*sin(ease(t, .08, .42)*PI) + .9*sin(ease(t, .46, .84)*PI);
  RUN = t*TAU*4.;`,
    scene: `
  float s = length(p) - .94;
  ADD(max(abs(s) - .026, p.y - .70), A) ADD(flat_(p - vec3(0, .70, 0), .625, .055), G)
  ADD(smax(length(p) - .885, (p.y - top(p.xz))*.86, .06), 20.)
  ADD(disc(p + vec3(0, .98, 0), .50, .08, .05), I)
  ADD(ball(p - vec3(.24, top(vec2(.24, .40)) - .03, .40), .15), G)
  ADD(ball(p - vec3(-.40, top(vec2(-.40, .28)) - .02, .28), .10), L)`,
    paint: "if (part > 19.) return lacquer(house(1. + (p.y - .1)*.75));",
  }),
  dune: piece({
    about:
      "A dune with one sharp, curving crest under a gold sun: data drift, slow change and moving baselines",
    moves: "The crest wanders, fine ripples run across the slope, and the sun passes over",
    tilt: [28, -40, 0],
    every: 14,
    zoom: 1.198,
    shift: [-0.02, 0.016, 0],
    bound: 1.36,
    globals: `
float RUN;
vec3 SUN;
float crest(float z) { return .06 + .12*sin(RUN) + .22*sin(z*2.6 + .4 - .9*sin(RUN)); }`,
    move: "RUN = t*TAU; SUN = vec3(.55, .72, -.66) + vec3(.58*(cos(RUN) - 1.), -.10*sin(RUN), .0);",
    scene: `
  float x0 = crest(p.z), H = .92*(1. - pow(abs(p.z)/1.06, 2.6));
  float a = clamp((p.x + 1.02)/(x0 + 1.02), 0., 1.), b = clamp((1.02 - p.x)/(1.02 - x0), 0., 1.);
  float h = -.52 + H*(p.x < x0 ? a*a*(1.9 - .9*a) : b*b*(1.6 - .6*b));
  h += p.x < x0 ? .012*sin((p.x - x0*a)*44. - RUN*6.)*smoothstep(.0, .25, a) : 0.;
  ADD(max(max((p.y - h)*.40, -.66 - p.y), length(p.xz) - 1.02), 20.)
  ADD(ball(p - SUN, .17), G)`,
    paint: `
  if (part > 19.) {
    float x0 = crest(p.z);
    return pick(p.y < -.60 || length(p.xz) > 1.005, matte(LILAC),
      pick(p.x < x0, satin(house(.06 + .55*clamp((p.x + 1.)/1.2, 0., 1.))), satin(house(.98))));
  }`,
  }),
  helix: piece({
    about:
      "Two strands twisting round each other, joined by rungs: paired data and series that move together",
    moves: "Turns on its axis while gold climbs from rung to rung",
    tilt: [10, -20, 22],
    every: 12,
    zoom: 1.229,
    shift: [0.04, -0.07, 0],
    bound: 1.28,
    globals: `
mat2 ROUND;
float READ;`,
    move: `
  // It turns, and gold runs through one rung after another on its way up.
  ROUND = rot(t*TAU); READ = mix(-1.35, 1.35, fract(t*2. + .5));`,
    scene: `
  const float TW = 3.7; p.xz *= ROUND; vec3 q = yaw(p, p.y*TW);
  ADD(max(length(vec2(abs(q.x) - .46, q.z)) - .115, abs(p.y) - 1.08)*.52, q.x < 0. ? I : C)
  float y = clamp(floor(p.y/.216 + .5), -4., 4.)*.216, e = (y - READ)/.17; vec3 g = yaw(p, y*TW);
  g.y -= y;
  ADD((max(length(g.yz) - .040 - .034*exp(-e*e), abs(g.x) - .44))*.8,
    abs(g.x) < .46*smoothstep(.19, .05, abs(y - READ)) ? G : g.x < 0. ? V : O)`,
  }),
  pulse: piece({
    about:
      "A thick line, flat except for one sharp beat, with a gold bead at the end: monitoring, health checks and live status",
    moves: "The beat grows at one end, runs along the line and is taken in by the bead",
    tilt: [18, -30, 0],
    every: 4.5,
    zoom: 1.21,
    shift: [-0.09, -0.06, 0],
    bound: 1.38,
    globals: `
vec2 K[9];
float JUMP;`,
    move: `
  // The beat grows out of the left end, runs along and is taken in by the bead.
  const vec2 P[9] = vec2[9](vec2(-1.16, 0.), vec2(-.54, 0.), vec2(-.38, .24), vec2(-.22, 0.),
    vec2(-.04, 1.0), vec2(.22, -.74), vec2(.40, .18), vec2(.54, 0.), vec2(1.08, 0.));
  float at = mix(-1.75, 1.75, fract(t + .48));
  for (int i = 0; i < 9; i++) {
    float x = i == 0 ? -1.16 : i == 8 ? 1.08 :
      clamp(P[i].x + at, -1.16 + float(i)*.002, 1.064 + float(i)*.002);
    K[i] = vec2(x, -.08 + P[i].y*smoothstep(-1.16, -.80, x)*(1. - smoothstep(.72, 1.06, x)));
  }
  JUMP = .16*ringing(t, .24, .16, 1.);`,
    scene: `
  float d = 9.; for (int i = 0; i < 8; i++) d = min(d, line2(p.xy, K[i], K[i+1]));
  ADD(length(vec2(d, p.z)) - .092, 20.)
  ADD(ball(p - vec3(1.12, -.08 + JUMP, 0), .19 + abs(JUMP)*.25), G)`,
    paint: "if (part > 19.) return lacquer(house(.5 + p.x*.52));",
  }),
  phases: piece({
    about:
      "Seven moons in an arc, from dark to full and back, the full one gold: cycles, stages and seasons",
    moves: "The light passes along the arc, and each moon goes through its whole month",
    tilt: [10, -14, 0],
    every: 12,
    zoom: 1.165,
    shift: [-0.03, 0.01, 0],
    bound: 1.34,
    globals: `
vec4 MOON[7];
vec3 SUN[7];`,
    move: `
  // Seven moons, a seventh of a month apart. Each goes through the whole month.
  for (int i = 0; i < 7; i++) {
    float a = (float(i) - 3.)*.46, k = (float(i) - 3.)*TAU/7. - t*TAU, full = .5 + .5*cos(k);
    MOON[i] = vec4(vec3(sin(a), cos(a) - .30, 0)*.98, .160 + .085*full*full);
    SUN[i] = normalize(vec3(-sin(k), .0, cos(k)));
  }`,
    scene: `
  p.y += .32;
  for (int i = 0; i < 7; i++) {
    vec3 m = MOON[i].xyz; ADD(ball(p - m, MOON[i].w), dot(p - m, SUN[i]) > 0. ? G : I)
  }`,
  }),
}
