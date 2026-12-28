import { piece } from "../piece.js"

export const title = "Distributions and uncertainty"
export const scenes = {
  gauss: piece({
    about:
      "A row of slats cut to the shape of a bell curve, with a gold bead on top: distributions, typical values and natural spread",
    moves:
      "The bead hops down one side. The slats fold flat, let it roll back and lift it up again for the other side",
    tilt: [16, -30, 0],
    every: 15,
    zoom: 1.069,
    shift: [-0.03, 0.02, 0],
    bound: 1.36,
    globals: `
float TALL[11];
vec3 BEAD;`,
    move: `
  // The bead hops down one side, the slats go flat, and it rolls back to the middle to be
  // lifted again. Then the other side.
  float s = fract(t*2.), side = t < .5 ? 1. : -1.;
  for (int i = 0; i < 11; i++) {
    float k = abs(float(i) - 5.), up = 1. - ease(s, .40 - k*.012, .52 - k*.012) +
      ease(s, .70 + k*.022, .82 + k*.022);
    TALL[i] = .13 + (.70*exp(-k*k*.107) - .03)*(up + .05*ringing(s, .80 + k*.022, .09, 1.));
  }
  float n = clamp((s - .05)/.066, 0., 5.), k = min(floor(n), 4.), f = n - k,
    back = ease(s, .53, .69);
  vec2 a = vec2(k*.185 + min(k, 1.)*.03, -.86 + 2.*(.13 + .70*exp(-k*k*.107) - .03)),
    b = vec2((k + 1.)*.185 + .03, -.86 + 2.*(.13 + .70*exp(-(k + 1.)*(k + 1.)*.107) - .03));
  BEAD = vec3(mix(a.x, b.x, f), a.y + .16*f - (.16 + a.y - b.y)*f*f, 0);
  if (s > .38)
    BEAD = vec3(.955*(1. - back), -.86 + 2.*(back > .99 ? TALL[5] : back < .01 ? TALL[10] : .13),
      0);
  BEAD += vec3(0, .125, 0); BEAD.x *= side;`,
    scene: `
  for (int i = 0; i < 11; i++)
    ADD(slab(p - vec3((float(i) - 5.)*.185, -.86 + TALL[i], 0), vec3(.078, TALL[i], .21), .072),
      20. + abs(float(i) - 5.))
  ADD(ball(p - BEAD, .125), G)`,
    paint: "if (part > 19.) return lacquer(house(1. - (part - 20.)/5.));",
  }),
  pegs: piece({
    about:
      "Rows of pegs above a row of slots, with beads piling up in them: chance, sampling and small effects that add up",
    moves:
      "Beads bounce left or right at every peg and pile up in the slots. Then the board turns over, and they run back",
    tilt: [10, -30, 0],
    every: 14,
    zoom: 1.22,
    shift: [-0.04, 0.02, 0],
    bound: 1.4,
    globals: `
const int SLOT[12] = int[12](2, 3, 1, 4, 2, 3, 0, 3, 2, 5, 1, 4),
  LEVEL[12] = int[12](0, 0, 0, 0, 1, 1, 0, 2, 2, 0, 1, 1),
  SIDES[12] = int[12](24, 44, 8, 54, 36, 26, 0, 50, 10, 62, 16, 46);
mat2 FLIP;
vec4 DROP[12];
/* Where a bead is after s bounces: out of the hopper, over four pegs and a wall, into a slot. */
vec2 way(int i, float s) {
  float HIGH[7] = float[7](.74, .504, .329, .154, -.021, -.297, -.87 + float(LEVEL[i])*.168),
    x = 0.;
  int h = min(int(s), 5); float f = s - float(h);
  for (int k = 1; k < h; k++) x += (SIDES[i] >> k & 1) == 1 ? .125 : -.125;
  float to = h == 0 ? 0. : (SIDES[i] >> h & 1) == 1 ? .125 : -.125, a = HIGH[h], b = HIGH[h + 1],
    v = h == 0 ? 0. : .20;
  return vec2(x + to*(1. - (1. - f)*(1. - f)), a + v*f - (v + a - b)*f*f);
}`,
    move: `
  // Beads leave the hopper one after another, bounce left or right at every peg and pile up.
  // Then the board turns over, they run back, and it turns upright again.
  float u = fract(t + .60);
  FLIP = rot(-PI*(ease(u, .775, .865) + ease(u, .905, .995)));
  for (int i = 0; i < 12; i++) {
    float s = (u - .012 - .046*float(i))/.031,
      back = ease(u, .838 + .003*float(i), .895 + .003*float(i));
    vec2 at = way(i, clamp(s, 0., 6.)*(1. - back)); at.y += .05*abs(ringing(s, 6., 1.6, 1.5));
    DROP[i] = vec4(at, 0, .083);
  }`,
    scene: `
  p.xy *= FLIP;
  ADD(slab(p + vec3(0, 0, .17), vec3(.86, 1.04, .055), .05), L)
  ADD(ext(abs(box2(p.xy, vec2(.84, 1.02), .12)) - .05, p.z + .04, .17, .04), I)
  ADD(slab(p - vec3(0, .82, -.03), vec3(.82, .17, .155), .05), I)
  ADD(flat_(p - vec3(0, .645, 0), .115, .032), G)
  float row = floor((.56 - p.y)/.175);
  for (float j = row; j < row + 1.5; j++) {
    float at = clamp(j, 0., 4.), low = at > 3.5 ? 1. : 0.;
    float x = (clamp(floor(p.x/.25 + (at + 1.)*.5 + .5), low, at + 1. - low) - (at + 1.)*.5)*.25;
    ADD(rod(p, vec3(x, .56 - at*.175, -.14), vec3(x, .56 - at*.175, .08), .036), V)
  }
  float n = clamp(floor(p.x/.25 + .5), -2., 2.);
  ADD(slab(p - vec3(n*.25, -.66, -.02), vec3(.018, .28, .12), .016), I)
  SIZED(12, DROP, 20.)`,
    paint: `
if (part > 19.) {
  p.xy *= FLIP; return pick(p.y < -.21, lacquer(house(float(SLOT[int(part - 19.5)])/5.)), gold());
}`,
  }),
  dice: piece({
    about: "Two rounded dice with raised pips: randomness, probability and risk",
    moves: "They take turns to roll onto another face",
    tilt: [26, -34, 0],
    every: 15,
    zoom: 1.111,
    shift: [-0.06, -0.001, 0],
    bound: 1.42,
    globals: `
mat3 TURN[2];
vec3 AT[2];`,
    move: `
  // Six quarter turns each, over one edge and then the other, show every face and end
  // where they began. The dice take turns.
  for (int i = 0; i < 2; i++) {
    float y = i == 0 ? .30 : -.35, up = 0.;
    mat3 m = mat3(cos(y), 0, sin(y), 0, 1, 0, -sin(y), 0, cos(y));
    if (i == 1) m = mat3(1, 0, 0, 0, cos(.5), sin(.5), 0, -sin(.5), cos(.5))*m;
    for (int k = 0; k < 6; k++) {
      float from = (float(k) + .48*float(i))/6.45 + .01, a = ease(t, from, from + .085)*PI*.5,
        c = cos(a), s = sin(a);
      m = (k % 2 == 0 ? mat3(1, 0, 0, 0, c, -s, 0, s, c) : mat3(c, s, 0, -s, c, 0, 0, 0, 1))*m;
      up += .26*hop((t - from)/.085) + .045*abs(ringing(t, from + .085, .045, .5));
    }
    TURN[i] = m;
    AT[i] = i == 0 ? vec3(-.36, -.40 + up*.6, .16) : vec3(.46, .42 + up*.7, -.16);
  }`,
    scene: `
  for (int i = 0; i < 2; i++) {
    float s = i == 0 ? .50 : .40;
    vec3 q = TURN[i]*(p - AT[i]), a = abs(q);
    ADD(slab(q, vec3(s), s*.30), i == 0 ? I : C)
    // Which face is nearest, how many pips it has and where on it p is. Opposites add up to 7.
    vec3 f; float n;
    if (a.z > a.x && a.z > a.y) { f = q; n = i == 0 ? (q.z > 0. ? 5. : 2.) : q.z > 0. ? 4. : 3.; }
    else if (a.y > a.x) { f = q.xzy; n = i == 0 ? (q.y > 0. ? 3. : 4.) : q.y > 0. ? 1. : 6.; }
    else { f = q.zyx; n = i == 0 ? (q.x > 0. ? 6. : 1.) : q.x > 0. ? 2. : 5.; }
    float o = s*.46, d = mod(n, 2.) > .5 ? dot(f.xy, f.xy) : 9.;
    if (n > 3.5) {
      vec2 c = abs(f.xy) - o; d = min(d, dot(c, c));
      if (n > 5.5) { c = vec2(abs(f.x) - o, f.y); d = min(d, dot(c, c)); }
    }
    else if (n > 1.5) { vec2 c = f.xy + f.y/abs(f.y)*vec2(o, -o); d = min(d, dot(c, c)); }
    ADD((sqrt(d + (abs(f.z) - s*.93)*(abs(f.z) - s*.93)) - s*(n < 1.5 ? .20 : .155))*.95, i == 0 ?
      G : W)
  }`,
  }),
  violin: piece({
    about:
      "A turned spindle on a gold rod, widest where values are common: comparing distributions, or data with two typical values",
    moves:
      "The small bulge runs into the large one, rides down and up with it, and they part again",
    tilt: [14, -24, 16],
    every: 11,
    zoom: 1.21,
    shift: [-0.08, -0.03, 0],
    bound: 1.24,
    globals: `
vec3 ONE, TWO;
vec2 MARK;
/* Two bulges, each with a place, a size and a length. */
float wide(float y) {
  return .022 + ONE.y*exp(-pow((y - ONE.x)/ONE.z, 2.)) + TWO.y*exp(-pow((y - TWO.x)/TWO.z, 2.));
}`,
    move: `
  // The small bulge runs into the large one, that goes down and up, and they part again.
  float one = trip(t, .04, .24, .74, .96), low = trip(t, .22, .42, .44, .66),
    high = trip(t, .46, .66, .70, .92);
  ONE = vec3(-.30 + .26*one - .34*low + .36*high, .56 + .06*one, .33 - .02*low);
  TWO = vec3(.48 - .36*one - .34*low + .30*high, .34*(1. - .82*one), .22 + .10*one);
  MARK.x = ONE.x + .12*(1. - one); MARK.y = wide(MARK.x) + .012;`,
    scene: `
  ADD(max((length(p.xz) - wide(p.y))*.5, abs(p.y) - 1.0), 20.)
  ADD(rod(p, vec3(0, -1.10, 0), vec3(0, 1.10, 0), .036), G)
  ADD(ball(vec3(p.x, abs(p.y) - 1.12, p.z), .075), G)
  ADD(flat_(p - vec3(0, MARK.x, 0), MARK.y, .035), W)`,
    paint: "if (part > 19.) return lacquer(house(.5 + p.y*.56));",
  }),
  whisker: piece({
    about: "A drum on a gold rod between two caps: ranges, quartiles, and typical against extreme",
    moves: "The drum slides and stretches from one sample to the next, and the caps follow",
    tilt: [20, -36, 14],
    every: 10,
    zoom: 1.101,
    shift: [-0.03, 0, 0],
    bound: 1.2,
    globals: `
vec2 ENDS;
vec3 BOX;`,
    move: `
  // Three samples: broad, narrow and low, high and lopsided.
  float b = trip(t, .06, .24, .40, .58), c = trip(t, .40, .58, .74, .92);
  BOX = vec3(-.50, .085, .61) + b*vec3(-.10, -.45, -.65) + c*vec3(.36, .37, .19);
  ENDS = vec2(-1., 1.) + b*vec2(.05, -.52) + c*vec2(.55, .06);`,
    scene: `
  vec3 q = p.yxz;
  ADD(rod(p, vec3(ENDS.x, 0, 0), vec3(ENDS.y, 0, 0), .045), G)
  ADD(disc(q - vec3(0, ENDS.x, 0), .30, .06, .045), I)
  ADD(disc(q - vec3(0, ENDS.y, 0), .30, .06, .045), I)
  float a = (BOX.y - .045 - BOX.x)*.5, b = (BOX.z - BOX.y - .045)*.5;
  ADD(disc(q - vec3(0, BOX.x + a, 0), .50, a, .07), V)
  ADD(disc(q - vec3(0, BOX.z - b, 0), .50, b, .07), C)
  ADD(disc(q - vec3(0, BOX.y, 0), .53, .045, .03), G)`,
  }),
  sleeve: piece({
    about:
      "A gold line running inside a curved glass tube: confidence intervals, expected ranges and tolerance",
    moves: "The tube tightens until it holds the line still, then widens and lets it snake about",
    tilt: [20, -22, 0],
    every: 9,
    zoom: 1.111,
    shift: [-0.04, -0.01, 0],
    bound: 1.26,
    globals: "float WIDE, LOOSE, RUN;",
    move: `
  // Loose, the line snakes about. Tight, it is held.
  float hold = trip(t, .10, .36, .58, .88);
  WIDE = .30 - .165*hold; LOOSE = .13*(1. - hold); RUN = TAU*(2.*t + .15);`,
    scene: `
  float x = clamp(p.x, -1.04, 1.04), n = x;
  for (int i = 0; i < 2; i++) {
    float m = .90*cos(n*2.5);
    n = clamp(n + (p.x - n + (p.y - .36*sin(n*2.5))*m)/(1. + m*m), -1.04, 1.04);
  }
  ADD(max(abs(length(p - vec3(n, .36*sin(n*2.5), 0)) - WIDE) - .024, abs(p.x) - .86)*.85, A)
  float a = x*2.5, b = x*4. - RUN, slope = .90*cos(a) + LOOSE*4.*cos(b);
  ADD((length(vec3((p.y - .36*sin(a) - LOOSE*sin(b))/sqrt(1. + slope*slope), p.z - LOOSE*.6*cos(b),
    p.x - x)) - .055)*.85, G)
  for (float s = -1.; s < 2.; s += 2.) {
    vec3 q = spin(p - vec3(s*.86, .36*sin(s*.86*2.5), 0), .47);
    ADD(ring(q.zyx, WIDE, .06), s < 0. ? I : C)
  }`,
  }),
  coin: piece({
    about: "A thick coin with a milled gold rim: coin-flip baselines, yes or no, and even odds",
    moves: "Twirls on its edge, tips over, rattles until it lies flat and gets up again",
    tilt: [12, -46, 10],
    every: 12,
    zoom: 1.131,
    shift: [-0.04, 0.039, 0],
    bound: 1.36,
    globals: `
mat2 ROUND, LEAN, SPIN;
vec3 AT;`,
    move: `
  // Twirls upright, tips over and rattles round faster and faster until it lies flat, then
  // gets up again. Rolling on its rim, it hardly turns against the ground.
  float fall = pow(ease(t, .28, .76), .8), up = ease(t, .80, .98), f = clamp((t - .28)/.48, 0., 1.);
  float low = 1.30*fall*(1. - up), roll = 3.*f*f*(.70 + .30*f);
  ROUND = rot(-TAU*(2.*ease(t, .0, .42) + roll)); LEAN = rot(low); SPIN = rot(TAU*roll);
  AT = vec3(0, -.74*(1. - cos(low)) + .05*sin(low)*(1. - fall), 0);`,
    scene: `
  p -= AT; p.xz *= ROUND; p.yz *= LEAN; p.xy *= SPIN;
  ADD(disc(p.xzy, .90, .115, .05), p.z > 0. ? I : C)
  ADD(max(ring(p, .90, .13 + .008*sin(atan(p.y, p.x)*56.)), abs(p.z) - .15)*.8, G)
  float z = abs(p.z); vec3 q = vec3(p.z > 0. ? p.x : -p.x, p.y, z);
  ADD(ring(q - vec3(0, 0, .115), .60, .035), p.z > 0. ? V : W)
  for (float i = -1.; i < 2.; i++) {
    float h = i < -.5 ? .15 : i < .5 ? .24 : .34;
    ADD(rod(q, vec3(i*.21, -.30, .12), vec3(i*.21, -.30 + 2.*h, .12), .075), i < .5 ? L : p.z > 0. ?
      C : I)
  }`,
  }),
  tail: piece({
    about:
      "Discs standing in a row, from one tall one down to tiny ones: the long tail, skew and rare events",
    moves: "Gold beads hop down from disc to disc and off the far end",
    tilt: [22, -40, 0],
    every: 11,
    zoom: 1.221,
    shift: [0.191, -0.042, 0],
    bound: 1.6,
    globals: `
float SIZE[10], DIP[10];
vec4 BEAD[2];`,
    move: `
  // Two beads, half a loop apart: down the discs in ten hops and off the far end. Each disc
  // gives as one lands on it.
  for (int i = 0; i < 10; i++) { SIZE[i] = .075 + .66*exp(-float(i)*.40); DIP[i] = 0.; }
  for (int b = 0; b < 2; b++) {
    float n = fract(t + .5*float(b) + .155)*14. - 1.; int k = int(clamp(floor(n), 0., 9.));
    float f = n - float(k), from = -.66 + 2.*SIZE[k], to = k < 9 ? -.66 + 2.*SIZE[k + 1] : -1.5;
    vec2 at = n < 0. ? vec2(0, from + .34*n*n) : vec2(f, from + .17*f - (.17 + from - to)*f*f);
    BEAD[b] = vec4(-.92 + (float(k) + at.x)*.205, at.y + .125, 0,
      .125*ease(n, -1., -.6)*(1. - ease(n, 9.4, 10.)) - .001);
    for (int i = 0; i < 10; i++)
      DIP[i] += .055*exp(-float(i)*.12)*ease(n, float(i) - .06, float(i) + .14)*(1. -
        ease(n, float(i) + .2, float(i) + 1.3));
  }`,
    scene: `
  for (int i = 0; i < 10; i++)
    ADD(disc((p - vec3(-.92 + float(i)*.205, -.66 + SIZE[i] - DIP[i], 0)).yxz, SIZE[i], .062, .045),
      20. + float(i))
  for (int i = 0; i < 2; i++) if (BEAD[i].w > 0.) ADD(ball(p - BEAD[i].xyz, BEAD[i].w), G)`,
    paint: "if (part > 19.) return lacquer(house((part - 20.)/9.));",
  }),
  stray: piece({
    about:
      "Pale beads in neat rows, a gold ring where one is missing and a coral bead outside: outliers, anomalies and the odd case",
    moves: "The stray circles the others, drops into its place, rests there and leaves again",
    tilt: [16, -26, 0],
    every: 12,
    zoom: 1.157,
    shift: [-0.271, 0.01, 0],
    bound: 1.76,
    globals: `
float GAP, HOME;
vec4 LOST;`,
    move: `
  // Once round the others, in at the gap, a rest there and out again.
  float go = ease(t, .02, .58), a = .2 + TAU*go, in_ = trip(t, .52, .64, .80, .98);
  HOME = trip(t, .58, .64, .78, .84);
  GAP = .46*(1. + .06*ringing(t, .62, .16, 1.5));
  vec3 out_ = vec3(.22 + 1.02*cos(a), .84 - .46*sin(go*PI) - .2*go*step(t, .7), .62*sin(a) + .08),
    gap = vec3(.69, .23, 0);
  LOST = vec4(mix(out_, gap, in_), .21 - .035*in_);`,
    scene: `
  vec2 g = clamp(floor(p.xy/GAP + 1.5), 0., 2.);
  for (float dx = 0.; dx < 2.; dx++) for (float dy = 0.; dy < 2.; dy++) {
    vec2 c = g + vec2(dx, dy);
    if (c.x < 2.5 || c.y != 2.) ADD(ball(p - vec3((c - 1.5)*GAP, 0), .175), L)
  }
  ADD(ring(p - vec3(1.5*GAP, .5*GAP, 0), .165 + .034*HOME, .022), G)
  ADD(ball(p - LOST.xyz, LOST.w), 20.)`,
    paint: "if (part > 19.) return between(C, L, HOME);",
  }),
  jar: piece({
    about: "A glass jar of mixed beads with a gold lid: random draws, samples and mixtures",
    moves: "The beads stir, and the top ones jump toward the lid in turn",
    tilt: [14, -24, 0],
    every: 14,
    zoom: 1.143,
    shift: [0, 0.05, 0],
    bound: 1.18,
    globals: "vec3 AT[17];",
    move: `
  // The layers go round against each other and ride up over the beads below. The top ones
  // jump in turn.
  for (int i = 0; i < 17; i++) {
    float f = float(i), up = .5 - .5*cos(t*TAU*6.);
    if (i == 0) AT[i] = vec3(0, -.66, 0);
    else if (i < 7) { float a = f*TAU/6.; AT[i] = vec3(cos(a)*.43, -.66, sin(a)*.43); }
    else if (i < 13) {
      float a = (f - 6.5)*TAU/6. - t*TAU; AT[i] = vec3(cos(a)*.41, -.32 + .055*up, sin(a)*.41);
    }
    else {
      float a = (f - 13.)*TAU/4. + .9;
      AT[i] = vec3(cos(a)*.31, .02 + .06*up + .36*hop(fract(t*2. - (f - 13.)*.25)*3.2), sin(a)*.31);
    }
  }`,
    scene: `
  p.y += .04;
  ADD(abs(disc(p + vec3(0, .10, 0), .70, .82, .24)) - .030, A)
  ADD(disc(p - vec3(0, .86, 0), .58, .125, .05), G)
  BEADS(17, AT, .195, 20.)`,
    paint: `
if (part > 19.) {
  float f = part - 20., k = mod(f*5. + (f < 6.5 ? 0. : f < 12.5 ? 2. : 4.), 7.);
  return swatch(k < .5 ? I : k < 1.5 ? C : k < 2.5 ? L : k < 3.5 ? O : k < 4.5 ? V : k < 5.5 ? W :
    I);
}`,
  }),
}
