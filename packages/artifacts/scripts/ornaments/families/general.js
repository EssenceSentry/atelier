export const title = "For any subject"
export const scenes = {
  coil: {
    about: "A spring between two gold beads: growth, momentum, elasticity",
    moves: "Is pressed together, springs back and turns",
    tilt: [16, -20, -30],
    every: 7,
    bound: 1.55,
    glsl: `
const float TURNS = 4.6, WIDE = .52;
float PITCH, TURN;
void move(float t) {
  float free = clamp((t - .34)/.66, 0., 1.);
  float squeeze = t < .34 ? ease(t, 0., .30) : exp(-5.*free)*cos(free*TAU*3.)*(1. - free);
  PITCH = .33 - .072*squeeze; TURN = t*TAU;
}
vec3 along(float t) { float a = t*TAU; return vec3(cos(a)*WIDE, (t - TURNS*.5)*PITCH, sin(a)*WIDE); }
vec2 scene(vec3 p) {
  p.xz *= rot(TURN);
  float a = atan(p.z, p.x) / TAU;
  // The nearest winding at this angle. Past an end that is still the last one.
  float k = clamp(floor(p.y / PITCH + TURNS*.5 - a + .5), ceil(-a), floor(TURNS - a));
  float d = 9.;
  for (float i = -1.; i < 2.; i++) d = min(d, length(p - along(clamp(a + k + i, 0., TURNS))));
  vec2 r = vec2((d - .125)*.86, 0);
  r = near(r, vec2(ball(p - along(0.) , .19), 1));
  return near(r, vec2(ball(p - along(TURNS), .19), 1));
}
Mat material(vec3 p, float part) {
  if (part > .5) return gold();
  return lacquer(house(.5 + p.y*.205/PITCH));
}`,
  },
  gyro: {
    about: "Three nested rings around a gold core: balance, moving parts",
    moves: "Every ring turns on its own axis, inside the one before",
    tilt: [14, -24, 10],
    every: 16,
    glsl: `
mat2 OUTER, MIDDLE, INNER;
void move(float t) { OUTER = rot(-t*TAU); MIDDLE = rot(1.15 + t*TAU); INNER = rot(1.2 + t*TAU*2.); }
vec2 scene(vec3 p) {
  vec3 q = p; q.xz *= OUTER;
  vec2 r = vec2(ring(q, .98, .085), 0);
  q.yz *= MIDDLE;
  r = near(r, vec2(ring(q, .75, .085), 1));
  q.xz *= INNER; q.xy *= rot(.5);
  r = near(r, vec2(ring(q, .52, .085), 2));
  return near(r, vec2(ball(p, .25), 3));
}
Mat material(vec3 p, float part) {
  if (part > 2.5) return gold();
  if (part < .5) return paint(INDIGO);
  if (part < 1.5) return matte(LILAC);
  return paint(CORAL);
}`,
  },
  stack: {
    about: "Twisted layers under a gold bead: levels, steps, tiers",
    moves: "A quarter turn climbs from layer to layer, and the bead hops",
    tilt: [24, -28, 0],
    every: 9,
    glsl: `
mat2 LAYER[5];
float LIFT[5], BEAD;
void move(float t) {
  // A quarter turn climbs the stack. A square layer then looks as it did before.
  BEAD = 0.;
  for (int i = 0; i < 5; i++) {
    float from = .05 + float(i)*.11, turn = ease(t, from, from + .40);
    LAYER[i] = rot(float(i)*.27 + .1 + turn*PI*.5);
    LIFT[i] = BEAD += .016*sin(turn*PI);
  }
  BEAD += .10*sin(ease(t, .56, .92)*PI);
}
vec2 scene(vec3 p) {
  vec2 r = vec2(ball(p - vec3(.05, .87 + BEAD, .02), .17), 9);
  for (float i = 0.; i < 5.; i++) {
    vec3 q = p; q.y -= (i - 2.)*.285 - .03 + LIFT[int(i)]; q.xz *= LAYER[int(i)];
    r = near(r, vec2(tile(q, vec2(.68 - i*.035), .2, .112, .085), i));
  }
  return r;
}
Mat material(vec3 p, float part) {
  if (part > 8.) return gold();
  if (part < .5) return paint(NAVY);
  if (part < 1.5) return paint(INDIGO);
  if (part < 2.5) return matte(LILAC);
  if (part < 3.5) return paint(ROSE);
  return paint(CORAL);
}`,
  },
  columns: {
    about: "A field of pillars, one of them coral: amounts, comparison",
    moves: "The bead bounces from column to column, and each one gives a little",
    tilt: [30, -38, 0],
    every: 9,
    shift: [0, -0.1, 0],
    glsl: `
const float TALL[9] = float[9](.20, .34, .52, .30, .58, .84, .16, .42, .66);
const int WAY[8] = int[8](0, 1, 2, 5, 8, 4, 3, 0);
float DIP[9];
vec3 BEAD;
vec3 top(int i) { return vec3((float(i % 3) - 1.)*.54, TALL[i]*1.64 - .62 - DIP[i] + .15, (1. - float(i / 3))*.54); }
void move(float t) {
  // The bead flies for most of each hop, then sinks with the column it lands on. Its
  // way keeps to the columns in sight: the tall ones hide the two at the back.
  const float LAND = .74;
  float at = t*7.;
  int hop = min(int(at), 6);
  float s = at - float(hop);
  for (int i = 0; i < 9; i++) DIP[i] = 0.;
  if (s > LAND) DIP[WAY[hop + 1]] = .075*sin((s - LAND)/(1. - LAND)*PI);
  vec3 a = top(WAY[hop]), b = top(WAY[hop + 1]);
  float f = min(s/LAND, 1.);
  BEAD = mix(a, b, f);
  BEAD.y += (.62 + .5*abs(b.y - a.y))*f*(1. - f);
}
vec2 scene(vec3 p) {
  vec2 r = vec2(1e3, 0);
  for (int i = 0; i < 9; i++) {
    vec3 q = p - vec3(float(i % 3) - 1., 0, 1. - float(i / 3)) * vec3(.54, 1, .54);
    float h = TALL[i]*.82;
    q.y += .62 - h + DIP[i];
    r = near(r, vec2(tile(q, vec2(.21), .085, h, .06), i));
  }
  return near(r, vec2(ball(p - BEAD, .15), 20));
}
Mat material(vec3 p, float part) {
  if (part > 19.) return gold();
  if (part > 4.5 && part < 5.5) return paint(CORAL);
  if (part > 7.5) return paint(ROSE);
  if (part > 3.5 && part < 4.5) return paint(VIOLET);
  if (part > 1.5 && part < 2.5 || part > 6.5) return paint(INDIGO);
  return matte(LILAC);
}`,
  },
  arches: {
    about: "Nested arches over a gold sun: openings, stages, outlook",
    moves: "The sun passes through, rises behind and comes back over the top",
    tilt: [10, 26, 0],
    every: 9,
    glsl: `
vec3 SUN;
void move(float t) {
  float a = t*TAU;
  // In through the middle, up behind and back over the top.
  SUN = vec3(.02, .19 - .79*cos(a) - .05*sin(a*2.), .31 + .31*cos(a) - .62*sin(a));
}
float arch(vec3 p, float R, float r) {
  p.y += .35;
  return p.y > 0. ? length(vec2(length(p.xy) - R, p.z)) - r
    : rod(vec3(abs(p.x), p.yz), vec3(R, 0, 0), vec3(R, -.28, 0), r);
}
vec2 scene(vec3 p) {
  vec2 r = vec2(arch(p - vec3(0, 0, -.16), .94, .135), 0);
  r = near(r, vec2(arch(p, .63, .135), 1));
  r = near(r, vec2(arch(p - vec3(0, 0, .16), .32, .135), 2));
  return near(r, vec2(ball(p - SUN, .16), 3));
}
Mat material(vec3 p, float part) {
  if (part > 2.5) return gold();
  if (part < .5) return paint(INDIGO);
  if (part < 1.5) return matte(LILAC);
  return paint(CORAL);
}`,
  },
  orbit: {
    about: "A ringed sphere with a gold moon: cycles, seasons, reach",
    moves: "The moon circles, and the sphere turns",
    tilt: [20, 0, -16],
    every: 11,
    glsl: `
vec3 MOON;
mat2 SPIN;
void move(float t) { float a = .75 - t*TAU; MOON = vec3(cos(a), 0, sin(a))*1.08; SPIN = rot(t*TAU); }
float band(vec3 p, float R, float w) { return length(vec2(max(abs(length(p.xz) - R) - w, 0.), p.y)) - .028; }
vec2 scene(vec3 p) {
  vec2 r = vec2(ball(p, .56), 0);
  r = near(r, vec2(band(p, .84, .075), 1));
  r = near(r, vec2(band(p, 1.08, .012), 2));
  return near(r, vec2(ball(p - MOON, .13), 3));
}
Mat material(vec3 p, float part) {
  p.xz *= SPIN;
  if (part < .5) return lacquer(house(.5 + dot(p, normalize(vec3(.5, .8, .1)))*.95));
  if (part < 1.5) return matte(LILAC);
  return gold();
}`,
  },
  pebbles: {
    about: "Balanced stones: judgement, calm, a careful trade-off",
    moves: "The stones rock against each other without falling",
    tilt: [10, -20, 0],
    every: 8,
    glsl: `
mat2 LEAN[3];
vec3 SIT[4];
void move(float t) {
  // Every stone rocks against the one below it, and the bead rolls to keep its balance.
  float a = sin(t*TAU), b = sin(t*TAU*2.);
  float lean[3] = float[3](.06*a, -.15*a + .04*b, .22*a - .07*b);
  LEAN[0] = rot(-.04 - lean[0]); LEAN[1] = rot(.10 - lean[1]); LEAN[2] = rot(-.09 - lean[2]);
  SIT[0] = vec3(.02 - lean[0]*.30, -.62, 0);
  SIT[1] = vec3(-.07 - lean[0]*.52 - lean[1]*.24, -.10, .02);
  SIT[2] = vec3(.06 - lean[0]*.80 - lean[1]*.50 - lean[2]*.20, .335, 0);
  SIT[3] = vec3(.03 - lean[0] - lean[1]*.75 - lean[2]*.62, .69 - .02*abs(a), .01);
}
vec2 scene(vec3 p) {
  vec3 q = p - SIT[0]; q.xy *= LEAN[0];
  vec2 r = vec2(egg(q, vec3(.80, .30, .62)), 0);
  q = p - SIT[1]; q.xy *= LEAN[1];
  r = near(r, vec2(egg(q, vec3(.58, .245, .48)), 1));
  q = p - SIT[2]; q.xy *= LEAN[2];
  r = near(r, vec2(egg(q, vec3(.40, .20, .35)), 2));
  return near(r, vec2(ball(p - SIT[3], .165), 3));
}
Mat material(vec3 p, float part) {
  if (part > 2.5) return gold();
  if (part < .5) return paint(INDIGO);
  if (part < 1.5) return matte(LILAC);
  return paint(CORAL);
}`,
  },
  abacus: {
    about: "Beads on gold rods: counting, arithmetic, totals",
    moves: "One bead a row slides across, and later returns",
    tilt: [8, 28, -3],
    every: 10,
    glsl: `
const float LEFT[4] = float[4](4., 2., 5., 3.);
float OVER[4];
void move(float t) {
  for (int i = 0; i < 4; i++) {
    float from = .04 + float(i)*.085;
    OVER[i] = ease(t, from, from + .13) - ease(t, from + .5, from + .63);
  }
}
vec2 scene(vec3 p) {
  vec2 q = abs(p.xy) - vec2(.92, .80) + .26;
  float edge = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - .26;
  vec2 r = vec2(length(vec2(edge, p.z)) - .085, 0);
  for (int i = 0; i < 4; i++) {
    vec3 b = p - vec3(0, .51 - float(i)*.34, 0);
    r = near(r, vec2(max(length(b.yz) - .022, abs(b.x) - .9), 1));
    float n = LEFT[i], w = .185;
    float k = clamp(floor((b.x + .80)/w), 0., n - 2.), l = clamp(floor((.80 - b.x)/w), 0., 5. - n);
    vec3 e = vec3(.088, .148, .148);
    r = near(r, vec2(egg(b - vec3(-.80 + (k + .5)*w, 0, 0), e), 2 + i));
    r = near(r, vec2(egg(b - vec3(.80 - (l + .5)*w, 0, 0), e), 2 + i));
    r = near(r, vec2(egg(b - vec3(mix(-.80 + (n - .5)*w, .80 - (6.5 - n)*w, OVER[i]), 0, 0), e), 2 + i));
  }
  return r;
}
Mat material(vec3 p, float part) {
  if (part < .5) return matte(LILAC);
  if (part < 1.5) return gold();
  if (part < 2.5) return paint(INDIGO);
  if (part < 3.5) return paint(VIOLET);
  if (part < 4.5) return paint(ROSE);
  return paint(CORAL);
}`,
  },
  fan: {
    about: "Swatches on a gold pin: options, scenarios, variants",
    moves: "Folds up and opens again",
    tilt: [8, 22, 6],
    every: 9,
    shift: [0, -0.12, 0],
    glsl: `
mat2 BLADE[8];
void move(float t) {
  // It folds from one side and opens from the same side.
  for (int i = 0; i < 8; i++) {
    float late = float(i)*.022;
    float shut = ease(t, .08 + late, .36 + late) - ease(t, .50 + late, .80 + late);
    BLADE[i] = rot((float(i) - 3.5)*.215*(1. - .86*shut));
  }
}
vec2 scene(vec3 p) {
  p.y += .62;
  vec2 r = vec2(disc(p.xzy, .085, .30, .03), 20);
  for (float i = 0.; i < 8.; i++) {
    vec3 q = p; q.z -= (i - 3.5)*.062; q.xy *= BLADE[int(i)]; q.y -= .62;
    r = near(r, vec2(tile(q.xzy, vec2(.215, .80), .15, .022, .018), i));
  }
  return r;
}
Mat material(vec3 p, float part) {
  if (part > 19.) return gold();
  return lacquer(house(part/7.));
}`,
  },
  hill: {
    about: "A terraced peak: distribution, density, a most likely value",
    moves: "Sinks almost flat and grows back, with the bead riding on top",
    tilt: [30, -20, 0],
    every: 9,
    glsl: `
const float WIDE[6] = float[6](1.02, .80, .63, .48, .34, .20);
float HIGH[6], BEAD;
void move(float t) {
  // The peak sinks from the top down and grows back from the bottom up.
  HIGH[0] = -.50;
  for (int i = 1; i < 6; i++) {
    float late = float(i)*.045;
    float down = ease(t, .28 - late, .52 - late) - ease(t, .46 + late, .66 + late);
    HIGH[i] = HIGH[i - 1] + .18 - .125*down;
  }
  BEAD = HIGH[5] + .20 + .20*sin(ease(t, .66, .98)*PI);
}
vec2 scene(vec3 p) {
  vec2 r = vec2(ball(p - vec3(0, BEAD, 0), .135), 9);
  for (int i = 0; i < 6; i++)
    r = near(r, vec2(disc(p - vec3(0, HIGH[i], 0), WIDE[i], .088, .06), i));
  return r;
}
Mat material(vec3 p, float part) {
  if (part > 8.) return gold();
  if (part < .5) return matte(LILAC);
  return lacquer(house((part - 1.)/4.));
}`,
  },
  blocks: {
    about: "Three blocks and a bead: parts, assembly, structure",
    moves: "The top block jumps a quarter turn while the bead rolls aside",
    tilt: [24, -36, 0],
    every: 8,
    glsl: `
vec3 TOP, BEAD;
mat2 TURN;
void move(float t) {
  // The top block jumps a quarter turn, and the bead rolls out of its way and back.
  float jump = ease(t, .12, .46);
  TOP = vec3(.03, .41 + .17*sin(jump*PI), -.02);
  TURN = rot(-.42 + jump*PI*.5);
  BEAD = vec3(.16 - .52*(ease(t, .30, .62) - ease(t, .64, .98)), -.60, .68);
}
vec2 scene(vec3 p) {
  vec3 q = p - vec3(-.42, -.38, .02);
  vec2 r = vec2(slab(q, vec3(.39), .11), 0);
  q = p - vec3(.44, -.38, -.04); q.xz *= rot(.16);
  r = near(r, vec2(slab(q, vec3(.39), .11), 1));
  q = p - TOP; q.xz *= TURN;
  r = near(r, vec2(slab(q, vec3(.39), .11), 2));
  return near(r, vec2(ball(p - BEAD, .17), 3));
}
Mat material(vec3 p, float part) {
  if (part > 2.5) return gold();
  if (part < .5) return paint(INDIGO);
  if (part < 1.5) return matte(LILAC);
  return paint(CORAL);
}`,
  },
  quote: {
    about: "Quotation marks, for a pull quote",
    moves: "The marks nod in turn, like someone speaking",
    tilt: [6, 20, -6],
    every: 7,
    glsl: `
float mark(vec3 p) {
  p /= 1.28;
  float d = egg(p - vec3(0, -.24, 0), vec3(.31, .31, .24));
  vec2 a = vec2(-.16, -.22), b = vec2(-.21, .28), c = vec2(.20, .48);
  float tail = 9.;
  for (float i = 0.; i < 22.; i++) {
    float t = i/21.;
    vec2 q = mix(mix(a, b, t), mix(b, c, t), t);
    tail = smin(tail, ball(p - vec3(q, 0), mix(.150, .055, t)), .02);
  }
  return smin(d, tail, .10)*1.1;
}
vec3 AT[2];
mat2 NOD[2], FACE[2];
void move(float t) {
  // The marks nod one after the other, like someone speaking.
  for (int i = 0; i < 2; i++) {
    float a = sin(ease(t, .06 + .16*float(i), .74 + .16*float(i))*TAU);
    AT[i] = vec3(i == 0 ? -.48 : .48, .09*a, 0);
    NOD[i] = rot(.17*a); FACE[i] = rot(.55*a);
  }
}
vec2 scene(vec3 p) {
  vec2 r = vec2(1e3, 0);
  for (int i = 0; i < 2; i++) {
    vec3 q = p - AT[i]; q.xy *= NOD[i]; q.xz *= FACE[i];
    r = near(r, vec2(mark(q), i));
  }
  return r;
}
Mat material(vec3 p, float part) {
  if (part < .5) return paint(INDIGO);
  return paint(CORAL);
}`,
  },
  bloom: {
    about: "Petals around a gold centre: parts of a whole, a good result",
    moves: "Closes to a bud and opens while it turns",
    tilt: [16, 26, 0],
    every: 11,
    glsl: `
const float N = 11.;
mat2 WHEEL, OPEN;
float HEART, ROOT;
void move(float t) {
  // The petals close to a bud and open again while the flower turns by four of them.
  float shut = ease(t, .10, .50) - ease(t, .50, .94);
  WHEEL = rot(-t*4.*TAU/N); OPEN = rot(.30 - 1.15*shut); HEART = .10 + .06*shut; ROOT = .24 - .12*shut;
}
vec2 scene(vec3 p) {
  p.xy *= WHEEL;
  float a = atan(p.y, p.x), k = floor(a/TAU*N + .5), d = 9.;
  for (float i = -1.; i < 2.; i++) {
    vec3 q = p; q.xy *= rot(-(k + i)*TAU/N); q.x -= ROOT; q.xz *= OPEN; q.x -= .38;
    d = min(d, egg(q, vec3(.40, .165, .075)));
  }
  return near(vec2(d*.8, 0), vec2(egg(p - vec3(0, 0, HEART), vec3(.25, .25, .17)), 1));
}
Mat material(vec3 p, float part) {
  if (part > .5) return gold();
  return lacquer(house(.5 + .56*(p.y*.86 + p.x*.5)));
}`,
  },
  shell: {
    about: "A closing spiral: iteration, refinement, narrowing down",
    moves: "Winds inward without end",
    tilt: [14, 26, 0],
    every: 12,
    glsl: `
const float B = .155;
mat2 WIND;
void move(float t) { WIND = rot(-t*TAU); }
vec2 scene(vec3 p) {
  p.xy *= WIND;
  float rho = length(p.xy), a = atan(p.y, p.x);
  float n = floor((log(.80/max(rho, .01))/B - a)/TAU + .5), d = 9.;
  for (float i = -1.; i < 2.; i++) {
    float t = clamp(a + (n + i)*TAU, -.6, 15.), R = .80*exp(-B*t);
    vec3 c = vec3(cos(t)*R, sin(t)*R, .30 - R*.42);
    d = min(d, length(p - c) - R*.285);
  }
  return near(vec2(d*.7, 0), vec2(ball(p - vec3(.0, .0, .33), .075), 1));
}
Mat material(vec3 p, float part) {
  if (part > .5) return gold();
  return lacquer(house(1.08 - length(p.xy)*1.05));
}`,
  },
  beads: {
    about: "A ring of growing beads: sequence, progress, a time of year",
    moves: "The ring turns like a loading sign",
    tilt: [18, 28, 0],
    every: 7,
    glsl: `
mat2 RUN;
void move(float t) { RUN = rot((t - .09*sin(t*TAU))*TAU); }
vec2 scene(vec3 p) {
  p.xy *= RUN;
  vec2 r = vec2(1e3, 0);
  for (float i = 0.; i < 13.; i++) {
    float a = 1.15 - i*TAU/13.;
    r = near(r, vec2(ball(p - vec3(cos(a), sin(a), 0)*.80, .055 + i*.0125), i));
  }
  return r;
}
Mat material(vec3 p, float part) {
  if (part > 11.5) return gold();
  return lacquer(house(part/11.));
}`,
  },
  knot: {
    about: "A trefoil knot: links, dependencies, one connected system",
    moves: "Turns while its colours run along it",
    tilt: [9, -13, 10],
    every: 20,
    glsl: `
mat2 ROLL;
float FLOW;
void move(float t) { ROLL = rot(-t*TAU); FLOW = t*2.; }
vec3 along(float t) { return vec3((.60 + .29*cos(3.*t))*vec2(cos(2.*t), sin(2.*t)), .20*sin(3.*t)); }
vec2 scene(vec3 p) {
  p.xy *= ROLL;
  vec2 r = vec2(9., 0);
  // Two strands pass each angle. Slide along each to its nearest point.
  for (float k = 0.; k < 2.; k++) {
    float t = atan(p.y, p.x)*.5 + PI*k;
    for (int i = 0; i < 4; i++) {
      vec3 c = along(t), v = (along(t + .01) - c)/.01;
      t += clamp(dot(p - c, v)/dot(v, v), -.25, .25);
    }
    r = near(r, vec2((length(p - along(t)) - .15)*.8, t/TAU));
  }
  return r;
}
Mat material(vec3 p, float part) { return lacquer(house(.5 - .5*cos((part - FLOW)*TAU + 1.1))); }`,
  },
  dial: {
    about: "A ring with a filled arc: share, progress, a score",
    moves: "The bead leads round the ring, and the arc shortens and grows behind it",
    tilt: [14, 28, 0],
    every: 6,
    glsl: `
const float TO = -2.7;
float FROM;
mat2 SPIN;
void move(float t) {
  // The bead leads round the ring. The arc behind it catches up and falls back.
  SPIN = rot((t + .08*sin(t*TAU))*TAU);
  FROM = 1.5708 - 2.5*swing(t);
}
vec2 scene(vec3 p) {
  p.xy *= SPIN;
  float across = abs(length(p.xy) - .81) - .17, deep = abs(p.z + .10) - .035;
  vec2 r = vec2(length(max(vec2(across, deep), 0.)) + min(max(across, deep), 0.) - .04, 0);
  float a = atan(p.y, p.x), d = 9.;
  for (float i = 0.; i < 2.; i++) {
    float t = clamp(a - i*TAU, TO, FROM);
    d = min(d, length(p - vec3(cos(t)*.81, sin(t)*.81, .10)) - .125);
  }
  r = near(r, vec2(d, 1));
  return near(r, vec2(ball(p - vec3(cos(TO)*.81, sin(TO)*.81, .12), .19), 2));
}
Mat material(vec3 p, float part) {
  if (part < .5) return matte(LILAC);
  if (part > 1.5) return gold();
  p.xy *= SPIN;
  float a = atan(p.y, p.x); if (a > 2.3) a -= TAU;
  return lacquer(house((FROM - a)/(FROM - TO - .07)));
}`,
  },
  waves: {
    about: "Parallel waves: signals, seasonality, repeated measures",
    moves: "The waves travel",
    tilt: [14, 26, -8],
    every: 7,
    glsl: `
float RUN;
void move(float t) { RUN = -t*TAU; }
vec2 scene(vec3 p) {
  vec2 r = vec2(1e3, 0);
  for (float i = 0.; i < 8.; i++) {
    float y = (i - 3.5)*.235, w = sqrt(max(0., 1.0 - y*y)), x = clamp(p.x, -w, w);
    vec3 c = vec3(x, y + sin(x*3.6 + i*.42 + RUN)*.13, cos(x*3.6 + i*.42 + RUN)*.13);
    r = near(r, vec2((length(p - c) - .082)*.8, i));
  }
  return r;
}
Mat material(vec3 p, float part) {
  return lacquer(house(1. - part/7.));
}`,
  },
  tiles: {
    about: "A relief of tiles: a grid of values, a heat map",
    moves: "A swell crosses the grid, and the colours follow the heights",
    tilt: [22, 32, 0],
    every: 7,
    glsl: `
const float UP[16] = float[16](.02,.10,.24,.14, .06,.30,.46,.26, .12,.40,.62,.36, .04,.16,.28,.10);
float NOW[16];
void move(float t) {
  // A swell crosses the grid from corner to corner, and the values follow it.
  for (int i = 0; i < 16; i++) {
    float late = float(i % 4 + i / 4)*.7;
    NOW[i] = UP[i]*(1. + .42*(sin(t*TAU - late) + sin(late)));
  }
}
vec2 scene(vec3 p) {
  vec2 r = vec2(1e3, 0);
  for (int i = 0; i < 16; i++) {
    float h = .06 + NOW[i]*.44;
    vec3 q = p - vec3((float(i % 4) - 1.5)*.46, (1.5 - float(i / 4))*.46, h - .3);
    r = near(r, vec2(tile(q.xzy, vec2(.205), .075, h, .045), i));
  }
  return r;
}
Mat material(vec3 p, float part) {
  int i = int(part + .5);
  if (i == 10) return gold();
  // Low values are pale. They take colour as they rise, over a short stretch.
  float v = min(NOW[i]/.62, 1.), k = smoothstep(.195, .225, v);
  return Mat(mix(linear(LILAC), house((v - .2)*1.25), k), mix(.30, .06, k), LACQUER);
}`,
  },
  lens: {
    about: "A glass lens over three beads: a closer look, evidence",
    moves: "Sweeps over the beads, which grow and bend in the glass",
    tilt: [8, 18, 0],
    every: 9,
    bound: 1.8,
    glsl: `
vec3 GLIDE;
void move(float t) {
  // The glass sweeps over the beads and comes back.
  float a = t*TAU;
  GLIDE = vec3(-.12 + .15*sin(a), .14 + .13*(cos(a) - 1.)*.5 + .05*sin(a*2.), .34);
}
vec2 scene(vec3 p) {
  vec3 q = p - GLIDE;
  float a = length(q - vec3(0, 0, 2.6)) - 2.7, b = length(q + vec3(0, 0, 2.6)) - 2.7;
  vec2 r = vec2(shining ? 1e3 : max(max(a, b), length(q.xy) - .70), 0);
  r = near(r, vec2(length(vec2(length(q.xy) - .73, q.z - .035)) - .06, 4));
  r = near(r, vec2(rod(q, vec3(.55, -.55, 0), vec3(1.02, -1.02, 0), .085), 5));
  r = near(r, vec2(ball(p - vec3(-.36, .22, -.10), .22), 1));
  r = near(r, vec2(ball(p - vec3(.06, .36, -.16), .15), 2));
  return near(r, vec2(ball(p - vec3(.02, -.08, -.08), .19), 3));
}
Mat material(vec3 p, float part) {
  if (part < .5) return glass(vec3(.90, .90, 1.));
  if (part < 1.5) return paint(INDIGO);
  if (part < 2.5) return paint(ROSE);
  if (part < 3.5) return paint(CORAL);
  if (part < 4.5) return gold();
  return paint(NAVY);
}`,
  },
}
