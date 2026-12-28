import { piece } from "../piece.js"

export const title = "Limits, approval and safety"
export const scenes = {
  shield: piece({
    about: "A curved shield with a gold centre: guardrails, protection and security",
    moves: "Beads bounce off its face, and it gives on the side that was hit",
    tilt: [10, -34, 0],
    every: 6,
    zoom: 1.048,
    shift: [0.07, 0.05, 0],
    bound: 1.46,
    globals: `
mat2 TURN, TIP;
vec3 AT[3];
float BACK;`,
    move: `
  // Three beads keep coming at it. It gives at every knock, on the side that was hit.
  const vec4 K[3] = vec4[3](vec4(.46, .44, .22, .55), vec4(-.32, -.50, .25, .38),
    vec4(.56, -.26, .16, .70));
  vec3 give = vec3(0);
  for (int i = 0; i < 3; i++) {
    vec4 k = K[i];
    float f = fract(t*(i == 1 ? 4. : 3.) + k.w), h = 4.*f*(1. - f),
      hit = sin(f*TAU*2.)*exp(-7.*f)*(1. - f)*(i == 0 ? 1. : .7);
    AT[i] = vec3(k.x + .16*h*sign(k.x), k.y + .14*h*sign(k.y), k.z + (i == 0 ? .78 : .64)*h);
    give += vec3(k.xy, .5)*hit;
  }
  BACK = .22*give.z; TURN = rot(.42*give.x); TIP = rot(.42*give.y);`,
    scene: `
  vec3 g = p + vec3(0, 0, BACK); g.xz *= TURN; g.yz *= TIP; vec3 q = g; q.z += .34*q.x*q.x;
  float x = abs(q.x);
  float d = q.y > .22 ? x - .80 : length(vec2(x + .58, q.y - .22)) - 1.38;
  d = smax(d, q.y - .86, .16);
  ADD(ext(d, q.z, .11, .06)*.62, I) ADD(ext(d + .15, q.z - .09, .07, .03)*.62, q.x < 0. ? L : V)
  ADD(egg(g - vec3(0, .10, .15), vec3(.24, .24, .15)), G)
  for (int i = 0; i < 3; i++)
    ADD(ball(p - AT[i], i == 0 ? .13 : i == 1 ? .10 : .085), i == 2 ? O : C)`,
  }),
  barrier: piece({
    about:
      "A striped barrier arm on a post, with a gold bead waiting: approvals, permissions and a human go-ahead",
    moves: "The arm lifts, lets the bead through and comes down behind it. Later it lets it back",
    tilt: [16, -28, 0],
    every: 9,
    zoom: 1.349,
    shift: [0, 0.345, 0],
    bound: 1.7,
    globals: `
mat2 ARM;
vec3 BEAD;
float LAMP;`,
    move: `
  // It lifts, comes down behind the bead, and lifts once more to let it back.
  float up = .36 + .50*ease(t, 0., .13) - .86*ease(t, .29, .41) + .86*ease(t, .53, .65) -
    .50*ease(t, .84, 1.) + .05*ringing(t, .41, .10, 1.5);
  ARM = rot(-up); LAMP = .03*(hop((t - .44)/.05) + hop((t - .50)/.05));
  BEAD = mix(vec3(.40, -.68, -.30), vec3(.02, -.68, .52), trip(t, .08, .30, .60, .84));`,
    scene: `
  ADD(slab(p + vec3(0, .98, 0), vec3(1.16, .06, .60), .045), L)
  ADD(slab(p - vec3(-.82, -.40, 0), vec3(.21, .56, .21), .07), I)
  ADD(ball(p - vec3(-.82, .24, 0), .13 + LAMP), C)
  vec3 q = p - vec3(-.82, -.06, .27); q.xy *= ARM;
  ADD(slab(q - vec3(.63, 0, 0), vec3(.87, .095, .055), .04), fract(q.x*1.9 + .1) < .5 ? C : W)
  ADD(disc(q.xzy, .13, .10, .03), G)
  ADD(ball(p - BEAD, .24), G)`,
  }),
  stamp: piece({
    about:
      "A round-handled stamp above a card with a gold seal: sign-off, certification and reviewed work",
    moves: "The old seal sinks away. The stamp comes down, presses and leaves a new one",
    tilt: [22, -28, 0],
    every: 8,
    zoom: 1.369,
    shift: [0.02, 0.141, 0],
    bound: 1.64,
    globals: `
vec3 AT;
mat2 LEAN;
float PUSH, DIP, SINK;`,
    move: `
  // The last seal sinks away. Down it comes, presses, and leaves a new one.
  float down = trip(t, .24, .42, .52, .70), high = trip(t, .12, .24, .30, .42) +
    .5*trip(t, .58, .70, .72, .90), press = trip(t, .40, .45, .49, .54);
  AT = mix(vec3(.10, .02, 0), vec3(0, -.785, .06), down) +
    vec3(0, .14*high - DIP + .02*sin(t*TAU), 0);
  LEAN = rot(.20*(1. - down) + .10*high);
  PUSH = .13*press - .05*ringing(t, .54, .20, 2.); DIP = .045*press; AT.y -= DIP;
  SINK = .08*trip(t, .06, .20, .43, .48);`,
    scene: `
  vec3 q = p - AT; q.xy *= LEAN;
  ADD(ball(q - vec3(0, .92 - PUSH, 0), .27), C)
  ADD(cone(q - vec3(0, .50 - PUSH*.6, 0), .20, .11, .28 - PUSH*.4, .04), C)
  ADD(disc(q - vec3(0, .16, 0), .50, .13, .06), I) ADD(disc(q, .44, .06, .02), N)
  ADD(flat_(q - vec3(0, .28, 0), .235, .035), G)
  ADD(slab(p + vec3(0, .90 + DIP, 0), vec3(1.02, .055, .78), .045), W)
  vec3 m = p + vec3(.0, .84 + DIP + SINK, -.06);
  ADD(min(flat_(m, .44, .030), min(rod(m, vec3(-.18, .0, -.02), vec3(-.04, .0, .13), .034),
    rod(m, vec3(-.04, .0, .13), vec3(.20, .0, -.15), .034))), G)`,
  }),
  padlock: piece({
    about: "A padlock with a gold shackle: access, privacy and secrets",
    moves:
      "The shackle swings back and snaps shut, holds against two tugs, and comes open at a turn of the keyhole",
    tilt: [14, -30, 0],
    every: 9,
    zoom: 1.069,
    shift: [-0.01, 0.08, 0],
    bound: 1.22,
    globals: `
mat2 SHAKE, ASIDE, KEY;
float UP;`,
    move: `
  // Swings back over the hole and snaps shut. Two tugs, it holds; a turn, and it is open.
  float shut = trip(t, .24, .285, .66, .74), away = 1. - trip(t, .04, .22, .76, .92) +
    .16*ringing(t, .92, .08, 1.);
  UP = .42 - .26*shut + .03*ringing(t, .285, .07, 1.) +
    .03*(hop((t - .40)/.05) + hop((t - .48)/.05));
  ASIDE = rot(-.62*away); KEY = rot(-1.57*trip(t, .58, .65, .78, .90));
  SHAKE = rot(.05*(ringing(t, .28, .08, 1.5) + ringing(t, .40, .08, 1.) -
    ringing(t, .48, .08, 1.)));`,
    scene: `
  p.xy *= SHAKE;
  ADD(slab(p + vec3(0, .44, 0), vec3(.72, .56, .28), .17), 20.)
  vec3 q = p + vec3(.42, 0, 0); q.xz *= ASIDE; q -= vec3(.42, UP, 0);
  float s = q.y > 0. ? length(vec2(length(q.xy) - .42, q.z)) :
    length(vec2(length(vec2(abs(q.x) - .42, min(q.y + (q.x < 0. ? .60 : .16), 0.))), q.z));
  ADD(s - .105, G)
  vec2 k = p.xy + vec2(0, .38); k *= KEY;
  ADD(disc((p - vec3(0, -.38, .28)).xzy, .125, .02, .012), N)
  ADD(ext(taper(k, vec2(0, -.04), vec2(0, -.30), .045, .075), p.z - .28, .02, .012), N)`,
    paint: "if (part > 19.) { p.xy *= SHAKE; return lacquer(house(.10 - p.y*.42)); }",
  }),
  cloche: piece({
    about: "A glass dome with a spinning top under it: sandboxes, trial runs and isolated tests",
    moves: "The top slows, leans until it touches the glass and rights itself. Nothing gets out",
    tilt: [16, -24, 0],
    every: 9,
    zoom: 1.282,
    shift: [0, 0.181, 0],
    bound: 1.5,
    globals: `
mat2 ROUND, LEAN, WHIRL;
vec2 FOOT;
/* Into the spinning top's own space, where it stands upright and still. */
vec3 toy(vec3 p) {
  p -= vec3(FOOT.x, -.82, FOOT.y); p.xz *= ROUND; p.xy *= LEAN; p.xz *= WHIRL; return p;
}`,
    move: `
  // It leans further as it slows, touches the glass and rights itself.
  float turn = 3.*t + .22*sin(t*TAU);
  ROUND = rot(turn*TAU);
  LEAN = rot(-(.24 + .11*sin(ease(t, 0., .46)*PI) - .16*sin(ease(t, .44, 1.)*PI)));
  WHIRL = rot(-turn*TAU + 7.*t*TAU);
  FOOT = .09*vec2(sin(t*TAU), cos(t*TAU) - 1.);`,
    scene: `
  p.y += .04;
  ADD(disc(p + vec3(0, .94, 0), .98, .10, .06), I) ADD(flat_(p + vec3(0, .83, 0), .80, .035), G)
  float d = p.y > .06 ? length(p - vec3(0, .06, 0)) - .78 : length(p.xz) - .78;
  ADD(max(abs(d) - .026, -.84 - p.y), A) ADD(ball(p - vec3(0, .94, 0), .125), G)
  vec3 q = toy(p);
  ADD(cone(q - vec3(0, .22, 0), .03, .46, .22, .03), C)
  ADD(disc(q - vec3(0, .49, 0), .48, .075, .06), 20.)
  ADD(cone(q - vec3(0, .66, 0), .30, .07, .10, .03), V)
  ADD(rod(q, vec3(0, .6, 0), vec3(0, 1.0, 0), .052), I) ADD(ball(q - vec3(0, 1.04, 0), .085), I)`,
    paint: `
if (part > 19.) {
  p.y += .04; vec3 q = toy(p); return swatch(fract(atan(q.z, q.x)/TAU*4.) < .5 ? O : W);
}`,
  }),
  battery: piece({
    about:
      "A clear battery on its side with four coloured cells: budget left, usage limits and energy",
    moves: "Runs down cell by cell, then fills up again from the left",
    tilt: [22, -36, 10],
    every: 10,
    zoom: 1.325,
    shift: [0, 0.05, 0],
    bound: 1.32,
    globals: "float POP[4], FULL;",
    move: `
  // Runs down cell by cell to the last. Then the colour comes back in from the left.
  FULL = 3. - ease(t, .04, .10) - ease(t, .16, .22) - ease(t, .28, .34) + 4.*ease(t, .44, .76) -
    ease(t, .90, .97);
  for (int k = 0; k < 4; k++) {
    float on_ = clamp(FULL - float(k), 0., 1.);
    POP[k] = .84 + .16*smoothstep(0., .9, on_) + .07*ringing(t, .53 + .055*float(k), .14, 1.);
  }`,
    scene: `
  ADD(abs(slab(p, vec3(.98, .50, .50), .10)) - .024, A)
  float i = clamp(floor(p.x/.445 + 2.), 0., 3.);
  ADD(slab(p - vec3((i - 1.5)*.445, 0, 0), vec3(.185, .40, .40)*POP[int(i)], .09), 20. + i)
  LIMIT(max(.03, .2225 - abs(p.x - (i - 1.5)*.445) + .037))
  ADD(slab(vec3(abs(p.x) - 1.0, p.yz), vec3(.075, .54, .54), .06), I)
  ADD(disc((p - vec3(1.14, 0, 0)).yxz, .21, .09, .04), G)`,
    paint: `
if (part > 19.) {
  float k = part - 20.;
  return swatch(p.x < (FULL - 2.)*.445 - .02*p.y ? (k < .5 ? C : k < 1.5 ? O : k < 2.5 ? V : I) :
    L);
}`,
  }),
  anchor: piece({
    about:
      "An anchor hanging from a gold ring and a link of chain: answers grounded in sources, fixed references and stability",
    moves: "Swings as if in a slow current and comes to rest",
    tilt: [10, -26, -14],
    every: 11,
    zoom: 1.186,
    shift: [0.003, -0.211, 0],
    bound: 1.42,
    globals: `
mat2 SWAY, TWIST;
vec3 hung(vec3 p) { p.y -= 1.28; p.xy *= SWAY; p.y += 1.26; return p; }`,
    move: `
  // A slow current takes it, turns it a little and lets it hang still again.
  float s = sin(t*PI); s *= s;
  SWAY = rot(.30*s*sin(t*TAU*3.)); TWIST = rot(.60*s*sin(t*TAU*2. - .5));`,
    scene: `
  p = hung(p);
  vec3 l = yaw(p - vec3(0, 1.06, 0), 1.2); l.y = max(abs(l.y) - .08, 0.);
  ADD(length(vec2(length(l.xy) - .14, l.z)) - .050, L)
  p.xz *= TWIST;
  ADD(rod(p, vec3(0, .58, 0), vec3(0, -.82, 0), .095), 20.)
  ADD(ring(p - vec3(0, .76, 0), .17, .060), G)
  ADD(rod(p, vec3(-.46, .36, 0), vec3(.46, .36, 0), .072), 20.)
  ADD(ball(vec3(abs(p.x) - .48, p.y - .36, p.z), .115), 20.)
  ADD(arc(vec3(p.x, -p.y - .10, p.z), .74, .092, 1.12), 20.)
  vec3 q = vec3(abs(p.x), p.yz); vec2 e = q.xy - vec2(.69, -.36);
  e *= rot(-.42); ADD(ext(tri2(e, .21) - .03, q.z, .075, .04), 20.)`,
    paint: "if (part > 19.) return lacquer(house(.42 - hung(p).y*.55));",
  }),
  bell: piece({
    about: "A bell with a gold clapper: alerts, escalation and asking for attention",
    moves: "Swings twice, with the clapper always a little late, and rests",
    tilt: [2, -20, -18],
    every: 6,
    zoom: 1.215,
    shift: [0.116, -0.03, 0],
    bound: 1.44,
    globals: `
mat2 SWAY, LAG;
vec3 hung(vec3 p) { p.y -= .92; p.xy *= SWAY; p.y += .92; return p; }`,
    move: `
  // Twice each way, the clapper always late, and a rest.
  float s = clamp(t/.80, 0., 1.), a = sin(s*PI); a = s < .5 ? sqrt(a) : a*a;
  a *= smoothstep(0., .16, s);
  float late = clamp((t - .035)/.80, 0., 1.), b = sin(late*PI); b *= smoothstep(0., .14, late);
  SWAY = rot(-.34*a*sin(s*TAU*2.5)); LAG = rot(clamp(.50*b*sin(late*TAU*2.5 - .7), -.31, .31));`,
    scene: `
  p = hung(p);
  float y = p.y, l = length(p.xz), w = y > .10 ? .47*sqrt(max(1. - pow((y - .10)/.62, 2.), 0.)) :
    .47 + .36*pow(clamp((.10 - y)/.78, 0., 1.), 1.9);
  float d = (l - w)*.60; d = max(d, -.68 - y); d = max(d, y - .72);
  d = max(d, -max((l - w + .07)*.6, y - .5));
  ADD(d, 20.) ADD(flat_(p + vec3(0, .66, 0), .82, .065), L)
  vec3 q = p - vec3(0, .45, 0); q.xy *= LAG;
  ADD(ball(q + vec3(0, 1.29, 0), .19), G) ADD(rod(q, vec3(0), vec3(0, -1.2, 0), .035), G)
  ADD(ring(p - vec3(0, .86, 0), .16, .058), G)`,
    paint: "if (part > 19.) return lacquer(house(.55 - hung(p).y*.62));",
  }),
  parachute: piece({
    about: "A striped canopy with a gold weight below it: fallbacks, rollback and failing safely",
    moves: "Rocks on its way down, folds and drops, then fills with a jolt",
    tilt: [14, -20, 12],
    every: 9,
    zoom: 1.126,
    shift: [0.05, 0.07, 0],
    bound: 1.32,
    globals: `
float WIDE, TALL;
vec3 LOAD;
mat2 SWAY;
vec3 hung(vec3 p) { p.y -= .60; p.xy *= SWAY; p.y += .58; return p; }`,
    move: `
  // Rocks on its way down. It folds, drops, fills with a jolt and settles.
  float fold = trip(t, .46, .58, .64, .74);
  WIDE = 1. - .50*fold + .10*ringing(t, .72, .24, 1.5) + .02*sin(t*TAU*4.);
  TALL = 1. + .16*fold - .10*ringing(t, .72, .24, 1.5);
  float rock = sin(t*TAU*2.)*(1. - fold); SWAY = rot(.15*rock);
  LOAD = vec3(.16*sin(t*TAU*2. - .9)*(1. - fold) + .125*(1. - fold), -.86 - .10*fold -
    .07*ringing(t, .72, .24, 1.5), 0);`,
    scene: `
  p = hung(p); float a = atan(p.z, p.x), g = abs(sin(a*5.)), R = .98 + .055*g*(2. - WIDE);
  vec3 q = p*vec3(1./WIDE, 1.16/TALL, 1./WIDE);
  float d = max((abs(length(q) - R) - .026/WIDE)*.62*WIDE, (.16 + .10*g - q.y/1.16)*.8*WIDE);
  ADD(d, 20.) ADD(ball(p - vec3(0, .90*TALL, 0), .07), G)
  vec2 to = LOAD.xz*clamp((.165*TALL - p.y)/(.165*TALL - LOAD.y), 0., 1.);
  float b = floor(atan(p.z - to.y, p.x - to.x)/(TAU/10.) + .5)*TAU/10.;
  ADD(rod(p, vec3(cos(b)*.965*WIDE, .165*TALL, sin(b)*.965*WIDE), LOAD, .011)*.9, L)
  ADD(ball(p - LOAD + vec3(0, .14, 0), .19), G)`,
    paint: `
if (part > 19.) {
  p = hung(p); return swatch(mod(floor(atan(p.z, p.x)/TAU*10. + 10.), 2.) < .5 ? C : I);
}`,
  }),
  reels: piece({
    about: "Two tape reels with the tape running between them: traces, logs and audit trails",
    moves:
      "The tape winds from one reel to the other, stops and winds back, and the emptier reel turns faster",
    tilt: [14, -30, 0],
    every: 13,
    zoom: 1.252,
    shift: [-0.111, -0.01, 0],
    bound: 1.56,
    globals: `
mat2 ONE, TWO;
vec2 WOUND, FROM, TO;`,
    move: `
  // Tape leaves one reel and fills the other, so one speeds up while the other slows.
  float m = trip(t, .03, .44, .54, .95);
  WOUND = sqrt(mix(vec2(.2116, .0576), vec2(.0576, .2116), m));
  ONE = rot(-52.*(.46 - WOUND.x)); TWO = rot(-52.*(WOUND.y - .24));
  // Where the tape touches each reel on its way to the roller below.
  vec2 g = vec2(-.36, -.60) - vec2(-.60, .16);
  float d = length(g), e = atan(g.y, g.x) - acos(WOUND.x/d);
  FROM = vec2(-.60, .16) + WOUND.x*vec2(cos(e), sin(e));
  g = vec2(.36, -.60) - vec2(.60, .16); e = atan(g.y, g.x) + acos(WOUND.y/d);
  TO = vec2(.60, .16) + WOUND.y*vec2(cos(e), sin(e));`,
    scene: `
  ADD(slab(p + vec3(0, 0, .24), vec3(1.24, .86, .10), .08), I)
  bool left = p.x < 0.; vec3 q = p - vec3(left ? -.60 : .60, .16, .06); q.xy *= left ? ONE : TWO;
  float a = atan(q.y, q.x), k = floor(a/(TAU/3.) + .5)*TAU/3., l = length(q.xy);
  float f = disc(q.xzy, .55, .17, .03); f = max(f, -(abs(q.z) - .125));
  f = max(f, .155 - length(q.xy - vec2(cos(k), sin(k))*.31));
  ADD(f, L) ADD(disc(q.xzy, left ? WOUND.x : WOUND.y, .115, .02), left ? C : O)
  ADD(disc(q.xzy, .10, .24, .03), G)
  ADD(min(rod(p, vec3(FROM, .06), vec3(-.30, -.66, .06), .026),
    min(rod(p, vec3(-.30, -.66, .06), vec3(.30, -.66, .06), .026),
    rod(p, vec3(.30, -.66, .06), vec3(TO, .06), .026))), p.x < 0. ? C : O)
  ADD(disc(vec3(abs(p.x) - .30, p.y + .60, p.z - .04).xzy, .06, .15, .02), G)
  ADD(slab(p - vec3(0, -.62, .02), vec3(.13, .12, .12), .04), N)`,
  }),
}
