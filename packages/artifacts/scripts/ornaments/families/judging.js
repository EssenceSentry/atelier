import { piece } from "../piece.js"

export const title = "Tests, comparisons and choices"
export const scenes = {
  target: piece({
    about: "A round target with three darts in it: goals, accuracy, precision and recall",
    moves: "One by one the darts come out and strike again, first close together and later wide",
    tilt: [10, -34, 0],
    every: 12,
    zoom: 1.084,
    shift: [-0.04, -0.032, 0],
    bound: 1.35,
    globals: `
vec3 AIM[3], TIP[3];
float KICK;
mat2 NOD;`,
    move: `
  // One by one they come out and strike again close together, and later wide again.
  const vec2 WIDE[3] = vec2[3](vec2(-.02, .0), vec2(-.40, .42), vec2(.10, -.60)),
    TIGHT[3] = vec2[3](vec2(.05, .04), vec2(-.12, .08), vec2(.02, -.13));
  KICK = 0.; float nod_ = 0.;
  for (int i = 0; i < 3; i++) {
    AIM[i] = normalize(vec3(1.5, .75, 1.) +
      (i == 1 ? vec3(-.2, .2, 0) : i == 2 ? vec3(.1, -.2, 0) : vec3(0)));
    float far = 0., over = 0.;
    for (int k = 0; k < 2; k++) {
      float from = .012 + float(k)*.48 + float(i)*.13, f = clamp((t - from)/.15, 0., 1.);
      far += ease(f, .0, .42)*(1. - smoothstep(.72, 1., f)*smoothstep(.72, 1., f));
      over += (k == 0 ? 1. : -1.)*ease(f, .15, .75);
      KICK -= .035*ringing(t, from + .145, .10, 1.5);
      nod_ += .06*ringing(t, from + .145, .10, 1.5)*(k == 0 ? TIGHT[i].y : WIDE[i].y);
    }
    TIP[i] = vec3(mix(WIDE[i], TIGHT[i], over), i == 0 ? .15 : i == 1 ? mix(.09, .11, over) :
      mix(.09, .13, over)) + AIM[i]*.40*far;
  }
  NOD = rot(nod_);`,
    scene: `
  vec3 b = p; b.z -= KICK; b.yz *= NOD;
  const float R[5] = float[5](.98, .79, .59, .39, .19);
  for (int i = 0; i < 5; i++)
    ADD(disc(b.xzy, R[i], .07 + float(i)*.022, .025), i == 0 ? I : i == 2 ? O : i == 4 ? C : L)
  for (int i = 0; i < 3; i++) {
    vec3 d = AIM[i], t = TIP[i];
    ADD(rod(p, t, t + d*.52, .030), G)
    vec3 u = normalize(cross(vec3(0, 1, 0), d)), v = cross(d, u), q = p - t - d*.62;
    q = vec3(dot(q, u), dot(q, v), dot(q, d));
    ADD(min(slab(q, vec3(.12, .014, .14), .012), slab(q, vec3(.014, .12, .14), .012)), i == 0 ? C :
      i == 1 ? I : V)
  }`,
  }),
  scales: piece({
    about:
      "Balance scales with a gold beam and beads in both pans: comparing options, fairness, and cost against benefit",
    moves: "A gold bead hops across and the beam comes level. It hops back, and the beam tips",
    tilt: [14, -22, 0],
    every: 10,
    zoom: 1.208,
    shift: [-0.03, 0.03, 0],
    bound: 1.4,
    globals: "vec3 END[2], BEAD;",
    move: `
  // The gold bead hops across and the beam comes level. It hops back and the beam tips.
  float over = trip(t, .10, .27, .56, .73);
  float a = .19 - .19*(.4*trip(t, .09, .16, .69, .76) + .6*trip(t, .24, .34, .55, .62)) -
    .075*ringing(t, .29, .24, 2.) + .075*ringing(t, .72, .24, 2.);
  END[0] = vec3(-.80*cos(a), .80 - .80*sin(a), 0); END[1] = vec3(.80*cos(a), .80 + .80*sin(a), 0);
  BEAD = mix(END[0] + vec3(.14, -.86, .16), END[1] + vec3(.0, -.86, .15), over) +
    vec3(0, .34*sin(over*PI), .34*sin(over*PI));`,
    scene: `
  p.y -= .04;
  ADD(disc(p + vec3(0, .98, 0), .44, .06, .045), N)
  ADD(cone(p + vec3(0, .84, 0), .20, .06, .10, .03), N)
  ADD(rod(p, vec3(0, -.86, 0), vec3(0, .78, 0), .052), N) ADD(ball(p - vec3(0, .82, 0), .11), G)
  int h = p.x < 0. ? 0 : 1; vec3 e = END[h], c = e - vec3(0, .86, 0), q = p - c;
  ADD(rod(p, vec3(0, .80, 0), e, .045), G) ADD(ball(p - e, .07), G)
  for (float i = 0.; i < 3.; i++) {
    float a = i*TAU/3. + .5; ADD(rod(p, e, c + vec3(cos(a)*.35, .0, sin(a)*.35), .012), G)
  }
  float b = egg(q, vec3(.38, .20, .38));
  b = max(max(b, q.y), -egg(q - vec3(0, .02, 0), vec3(.34, .165, .34)));
  ADD(b*.8 - .012, h == 0 ? I : C)
  if (h == 0) { ADD(ball(q - vec3(-.07, .05, -.05), .19), O) }
  else {
    ADD(ball(q - vec3(-.12, -.02, -.08), .115), L) ADD(ball(q - vec3(.13, -.02, -.06), .115), V)
  }
  ADD(ball(p - BEAD, .115), G)`,
  }),
  sorter: piece({
    about:
      "A board with a round, a square and a three-sided hole, and the shapes that fit them: classification, validation and misfits",
    moves:
      "Each shape drops through its own hole. The cube tries the round one first and bounces off",
    tilt: [36, -28, 0],
    every: 12,
    zoom: 1.176,
    shift: [-0.02, 0.301, 0],
    bound: 1.74,
    globals: `
vec2 UP;
vec3 CUBE;
mat2 TWIST, TIP;`,
    move: `
  // The drum goes in. The cube tries the round hole, bounces and goes back to its own. The
  // wedge follows, and all three pop up again.
  UP.x = .10 - 1.20*pow(ease(t, .02, .13), 1.5) + 1.20*ease(t, .66, .76) +
    .10*ringing(t, .75, .14, 1.);
  UP.y = -.26 + .22*hop((t - .36)/.12) - .90*pow(ease(t, .45, .54), 1.5) + .90*ease(t, .74, .84) +
    .10*ringing(t, .83, .13, 1.);
  float over = trip(t, .10, .21, .36, .46), f = clamp((t - .21)/.15, 0., 1.), y = .46;
  y -= .63*ease(t, .19, .24); if (t > .24) y += .63*ease(t, .33, .41);
  y += t > .23 && t < .36 ? .20*hop((t - .235)/.055) + .09*hop((t - .29)/.04) : 0.;
  y -= 1.45*pow(ease(t, .47, .58), 1.5) - 1.45*ease(t, .82, .93) - .10*ringing(t, .92, .08, 1.);
  CUBE = vec3(-.64*over, y, 0);
  TWIST = rot(.5*(1. - ease(t, .40, .47) + ease(t, .84, .96)));
  TIP = rot(.22*ringing(t, .235, .13, 1.5));`,
    scene: `
  p.y += .10; p.x -= .02;
  float b = slab(p + vec3(0, .52, 0), vec3(1.04, .15, .52), .10);
  b = max(b, .235 - length(p.xz - vec2(-.64, 0))); b = max(b, -box2(p.xz, vec2(.215), .03));
  b = max(b, -tri2(vec2(p.x - .64, -p.z - .03), .25));
  ADD(b, L)
  ADD(disc(p - vec3(-.64, UP.x, 0), .20, .20, .05), I)
  vec3 q = p - CUBE; q.xz *= TWIST; q.xy *= TIP; ADD(slab(q, vec3(.20), .05), C)
  q = p - vec3(.64, UP.y, 0); ADD(ext(tri2(vec2(q.x, -q.z - .03), .195) - .02, q.y, .20, .05), G)`,
  }),
  cutoff: piece({
    about:
      "Rods of rising height crossed by a level sheet of glass: thresholds, alert rules and who qualifies",
    moves: "The sheet moves up and down, and only what stands above it takes on colour",
    tilt: [16, -30, 0],
    every: 10,
    zoom: 1.261,
    shift: [-0.02, 0.08, 0],
    bound: 1.48,
    globals: "float LINE;",
    move: "LINE = .06 + .52*trip(t, .05, .25, .36, .56) - .62*trip(t, .36, .60, .72, .94);",
    scene: `
  float n = clamp(floor(p.x/.26 + 4.), 0., 7.), side = p.x/.26 + 3.5 > n ? 1. : -1.;
  for (int k = 0; k < 2; k++) {
    float i = clamp(n + float(k)*side, 0., 7.), x = (i - 3.5)*.26, h = .16 + i*.112;
    ADD(rod(p, vec3(x, -.92, 0), vec3(x, -.92 + 2.*h, 0), .098), 20.)
  }
  ADD(slab(p - vec3(0, LINE, 0), vec3(1.10, .022, .40), .02), A)
  ADD(ext(abs(box2(p.xz, vec2(1.12, .42), .08)) - .022, p.y - LINE, .032, .018), G)`,
    paint: "if (part > 19.) return pick(p.y > LINE, paint(CORAL), paint(INDIGO));",
  }),
  podium: piece({
    about:
      "A three-step podium with a bead on each step, the gold one on top: rankings, benchmarks, leaderboards and the best model",
    moves: "The beads hop past each other and change places until each has been first",
    tilt: [18, -30, 0],
    every: 12,
    zoom: 1.16,
    shift: [-0.02, 0.311, 0],
    bound: 1.54,
    globals: "vec3 GIVE, BEAD[3];",
    move: `
  // First goes to third, third round the front to second, second up to first. Three times
  // over, everyone is back.
  const vec3 STEP[3] = vec3[3](vec3(0, .24, 0), vec3(.70, -.36, 0), vec3(-.70, -.12, 0));
  GIVE = vec3(0);
  for (int b = 0; b < 3; b++) {
    float r = b == 0 ? .26 : b == 1 ? .22 : .20; int s = b == 0 ? 0 : b == 1 ? 2 : 1;
    BEAD[b] = STEP[s] + vec3(0, r, 0);
    for (int k = 0; k < 3; k++) {
      int from = (s + k) % 3, to = (from + 1) % 3;
      float at = .012 + float(k)/3. + (from == 0 ? .0 : from == 1 ? .02 : .06),
        f = clamp((t - at)/.15, 0., 1.);
      BEAD[b] += (STEP[to] - STEP[from])*(from == 1 ? f*f*(3. - 2.*f) : f) +
        vec3(0, (from == 1 ? .30 : .42)*hop(f), from == 1 ? .80*sin(f*PI) : 0.);
      float hit = .045*sin(clamp((t - at - .15)/.11, 0., 1.)*PI);
      GIVE += to == 0 ? vec3(hit, 0, 0) : to == 1 ? vec3(0, 0, hit) : vec3(0, hit, 0);
      BEAD[b].y -= hit;
    }
  }
  GIVE = -GIVE*vec3(1);`,
    scene: `
  p.y += .10;
  ADD(slab(p - vec3(0, -.36 - GIVE.x, 0), vec3(.36, .60, .34), .07), I)
  ADD(slab(p - vec3(-.70, -.54 - GIVE.y, 0), vec3(.34, .42, .34), .07), L)
  ADD(slab(p - vec3(.70, -.66 - GIVE.z, 0), vec3(.34, .30, .34), .07), V)
  ADD(ball(p - BEAD[0], .26), G) ADD(ball(p - BEAD[1], .22), C) ADD(ball(p - BEAD[2], .20), O)`,
  }),
  tubes: piece({
    about:
      "Two glass tubes in a stand, filled to different heights: experiments, A/B tests and lift over a control",
    moves: "Both drain and fill at the same pace, and one stops sooner",
    tilt: [14, -30, 0],
    every: 10,
    zoom: 1.229,
    shift: [-0.01, 0.09, 0],
    bound: 1.42,
    globals: `
vec2 FULL;
float SLOSH;`,
    move: `
  // Both drain and fill at one pace. The left one stops first.
  float rise = -.66 + 1.06*ease(t, .32, .84), low = 1. - ease(t, .04, .26);
  FULL = t < .29 ? mix(vec2(-.66), vec2(.02, .40), low) : vec2(-smin(-rise, .02, .0001), rise);
  FULL.x = t < .29 ? FULL.x : min(rise, .02);
  SLOSH = .12*ringing(t, .24, .16, 1.5) + .10*ringing(t, .60, .3, 2.);`,
    scene: `
  int h = p.x < 0. ? 0 : 1; vec3 q = p - vec3(h == 0 ? -.36 : .36, 0, 0);
  ADD(max(abs(rod(q, vec3(0, -.72, 0), vec3(0, 1.4, 0), .235)) - .022, q.y - .96), A)
  ADD(flat_(q - vec3(0, .96, 0), .235, .034), L)
  ADD(smax(rod(q, vec3(0, -.72, 0), vec3(0, 1.4, 0), .20), (q.y - FULL[h] - SLOSH*q.x)*.95, .03),
    h == 0 ? I : C)
  ADD(flat_(p - vec3(.36, FULL.y, 0), .262, .032), G)
  ADD(flat_(p - vec3(-.36, FULL.x, 0), .262, .032), G)
  ADD(max(slab(p - vec3(0, .64, 0), vec3(.82, .055, .36), .045), .275 -
    length(vec2(abs(p.x) - .36, p.z))), N)
  ADD(slab(p + vec3(0, 1.02, 0), vec3(.82, .055, .36), .045), N)
  ADD(rod(vec3(abs(p.x), p.yz), vec3(.74, -1.0, 0), vec3(.74, .64, 0), .045), N)`,
  }),
  compass: piece({
    about: "A round compass with a gold needle: goals, direction and alignment",
    moves: "The needle swings past its mark, comes back and settles, then turns to the next",
    tilt: [28, -28, 0],
    every: 11,
    zoom: 1.074,
    shift: [-0.02, -0.02, 0],
    bound: 1.04,
    globals: "mat2 NEEDLE;",
    move: `
  // Three swings, each past its mark and back.
  float a = .62 - 2.3*ease(t, .03, .15) + 3.5*ease(t, .36, .50) - 1.2*ease(t, .70, .80);
  a += -.55*ringing(t, .125, .20, 2.) + .65*ringing(t, .475, .20, 2.) -
    .42*ringing(t, .78, .20, 2.);
  NEEDLE = rot(-a);`,
    scene: `
  ADD(disc(p.xzy, .98, .16, .07), I)
  ADD(ring(p - vec3(0, 0, .16), .86, .07), G)
  ADD(disc((p - vec3(0, 0, .10)).xzy, .82, .09, .02), L)
  float a = floor(atan(p.y, p.x)/(TAU/12.) + .5)*TAU/12.; vec3 q = p; q.xy *= rot(-a); q.z -= .19;
  bool big = abs(mod(a/(TAU/4.) + .5, 1.) - .5) < .01;
  ADD(slab(q - vec3(big ? .62 : .67, 0, 0), vec3(big ? .10 : .05, .022, .02), .015), big ? N : V)
  vec3 n = p; n.xy *= NEEDLE; n.z -= .27;
  float d = (abs(n.x)*.985 + abs(n.y)*4.2)/4.314 - .135;
  ADD(ext(d, n.z, .032, .015)*.9, n.x > 0. ? C : G)
  ADD(ball(p - vec3(0, 0, .29), .075), N)`,
  }),
  level: piece({
    about:
      "A builder’s level with a bubble in a glass vial: calibration, bias and checking a balance",
    moves: "Tilts one way and the other, and the bubble runs to the higher end a little late",
    tilt: [24, -30, 12],
    every: 10,
    zoom: 1.208,
    shift: [-0.03, 0.02, 0],
    bound: 1.22,
    globals: `
mat2 TIP;
float AIR;`,
    move: `
  // The bubble runs to the higher end, a little late.
  float a = -.17*trip(t, .04, .20, .30, .50) + .15*trip(t, .30, .50, .60, .76), s = t - .05;
  a -= .03*ringing(t, .74, .22, 1.5);
  TIP = rot(a);
  AIR = 1.22*(.17*trip(s, .04, .20, .30, .50) - .15*trip(s, .30, .50, .60, .76)) -
    .05*ringing(s, .74, .20, 1.5);`,
    scene: `
  p.xy *= TIP;
  float b = slab(p, vec3(1.08, .27, .19), .05);
  b = smax(b, -slab(p - vec3(0, .24, 0), vec3(.38, .20, .4), .05), .03);
  b = max(b, .165 - length(p.xy - vec2(.72, 0)));
  ADD(b, I) ADD(slab(vec3(abs(p.x) - 1.06, p.y, p.z), vec3(.07, .29, .21), .05), C)
  float v = rod(p, vec3(-.29, .16, 0), vec3(.29, .16, 0), .115);
  ADD(max(v, .058 - length((p - vec3(AIR, .205, 0))*vec3(.62, 1, 1))), T)
  ADD(ring(vec3(p.z, p.y - .16, abs(p.x) - .15), .117, .017), G)
  ADD(ring(p - vec3(.72, 0, .17), .165, .032), G)
  ADD(rod(p, vec3(.72, -.16, 0), vec3(.72, .16, 0), .065), T)`,
  }),
  caliper: piece({
    about:
      "A caliper closed around a sphere, with a gold wheel: measurement, evaluation metrics and effect size",
    moves: "The sphere grows and shrinks, and the jaws follow it exactly",
    tilt: [14, -26, 0],
    every: 9,
    zoom: 1.09,
    shift: [-0.04, -0.201, 0],
    bound: 1.4,
    globals: `
float FIT;
mat2 WHEEL;`,
    move: `
  FIT = .45 - .22*trip(t, .04, .26, .34, .54) + .08*trip(t, .34, .54, .64, .84) -
    .05*trip(t, .64, .84, .86, 1.);
  WHEEL = rot((FIT - .45)*2./.155);`,
    scene: `
  p.y += .04;
  ADD(slab(p - vec3(.0, .72, 0), vec3(1.10, .13, .06), .04), L)
  float k = clamp(floor(p.x/.11 + .5), -8., 8.);
  ADD(slab(p - vec3(k*.11, .66, .062), vec3(.013, mod(k, 4.) == 0. ? .06 : .035, .012), .01), N)
  ADD(max(slab(p - vec3(-.66, .10, 0), vec3(.13, .70, .09), .05),
    dot(p.xy - vec2(-.79, -.10), normalize(vec2(-1., -.42)))), I)
  vec3 q = p + vec3(2.*(.45 - FIT), 0, 0);
  ADD(max(slab(q - vec3(.50, .10, 0), vec3(.13, .70, .09), .05),
    dot(q.xy - vec2(.63, -.10), normalize(vec2(1., -.42)))), I)
  ADD(slab(q - vec3(.56, .72, 0), vec3(.26, .20, .11), .05), I)
  vec3 w = q - vec3(.56, .98, 0); w.xy *= WHEEL;
  ADD((disc(w.xzy, .155, .07, .02) + .010*cos(atan(w.y, w.x)*12.))*.8, G)
  ADD(ball(p - vec3(-.53 + FIT, -.10, 0), FIT), 20.)`,
    paint: "if (part > 19.) return lacquer(house(.78 + p.y*.6 - (.45 - FIT)*1.6));",
  }),
  signpost: piece({
    about:
      "A gold post with three boards pointing different ways: options, recommendations and next steps",
    moves: "Two boards swing round to point where the third does, and later turn away again",
    tilt: [10, -20, 0],
    every: 11,
    zoom: 1.24,
    shift: [-0.151, 0, 0],
    bound: 1.2,
    globals: "mat2 BOARD[3];",
    move: `
  // Two of them turn to point where the third does, and later away again.
  float a = .10*ringing(t, .06, .16, 1.5), b = 2.75 - 2.50*trip(t, .12, .30, .66, .84), c = -.55 +
    .80*trip(t, .28, .42, .74, .88);
  b += .35*ringing(t, .275, .20, 2.) - .35*ringing(t, .815, .18, 2.);
  c += .16*ringing(t, .40, .18, 2.) + .14*ringing(t, .86, .14, 1.5);
  BOARD[0] = rot(.25 + a); BOARD[1] = rot(b); BOARD[2] = rot(c);`,
    scene: `
  ADD(rod(p, vec3(0, -.98, 0), vec3(0, .98, 0), .07), G) ADD(ball(p - vec3(0, 1.04, 0), .115), G)
  ADD(disc(p + vec3(0, 1.02, 0), .40, .07, .05), L)
  for (int i = 0; i < 3; i++) {
    vec3 q = p - vec3(0, .62 - float(i)*.46, 0); q.xz *= BOARD[i]; q.z -= .09;
    float d = max(box2(q.xy - vec2(.26, 0), vec2(.60, .175), .04),
      dot(vec2(q.x - .86, abs(q.y)), vec2(.80, .60)));
    ADD(ext(d, q.z, .055, .03), i == 0 ? I : i == 1 ? O : C)
  }`,
  }),
}
