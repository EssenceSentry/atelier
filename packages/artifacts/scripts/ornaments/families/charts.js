import { piece } from "../piece.js"

export const title = "Shapes and relationships"
export const scenes = {
  scatter: piece({
    about: "Beads floating around a long gold rod: correlation, regression and trends",
    moves: "The rod swings to a new slope, and the beads catch up one by one and close in on it",
    tilt: [16, -24, 0],
    every: 11,
    zoom: 1.21,
    shift: [0.05, -0.03, 0],
    bound: 1.4,
    globals: `
vec3 LINE;
vec4 AT[18];`,
    move: `
  // The rod swings to a new slope, the beads catch up one by one and close in on it.
  float lean = .13*sin(t*TAU);
  LINE = vec3(1.0*cos(lean) + .78*sin(lean), .78*cos(lean) - 1.0*sin(lean), -.10);
  for (int i = 0; i < 18; i++) {
    float f = float(i), u = -.92 + f*.108, late = .10*hash(f + 3.), a = hash(f)*TAU +
      .8*sin(t*TAU + f) - .8*sin(f);
    float w = (.15 + .24*hash(f + 40.))*(1. -
      .72*trip(t, .12 + late, .38 + late, .60 + late, .84 + late));
    AT[i] = vec4(LINE*u + vec3(-.55*cos(a), .75*cos(a), sin(a))*(w + .04), .085 +
      .055*hash(f + 9.));
  }`,
    scene: `
  ADD(rod(p, -LINE, LINE, .055), G)
  SIZED(18, AT, 20.)`,
    paint: `
if (part > 19.) {
  float k = mod(part - 20., 5.);
  return swatch(k < .5 ? I : k < 1.5 ? O : k < 2.5 ? L : k < 3.5 ? V : C);
}`,
  }),
  saddle: piece({
    about:
      "A curved saddle with a fine grid across it and a gold bead on top: response surfaces, optimization and an unstable balance",
    moves:
      "The bead slips off one side of the ridge, the saddle tips to bring it back, and it slips off the other",
    tilt: [30, -36, 0],
    every: 7,
    zoom: 1.069,
    shift: [0, 0.08, 0],
    bound: 1.18,
    globals: `
mat2 ROCK;
vec3 BEAD;`,
    move: `
  // It slips off one side of the ridge, the saddle tips to bring it back, and it slips off
  // the other.
  float z = .60*sin(t*TAU), x = .26*sin(t*TAU*2.);
  ROCK = rot(-.34*sin(t*TAU + .35) + .34*sin(.35)*cos(t*TAU));
  BEAD = vec3(x, .5*(x*x - z*z), z) + normalize(vec3(-x, 1., z))*.205;`,
    scene: `
  p.yz *= ROCK;
  float f = .50*(p.x*p.x - p.z*p.z);
  ADD(max((abs(p.y - f) - .055)*.52, length(p.xz) - .99), 20.)
  ADD(ball(p - BEAD, .15), G)`,
    paint: `
if (part > 19.) {
      p.yz *= ROCK; float f = .50*(p.x*p.x - p.z*p.z); vec2 g = abs(fract(p.xz*4. + .5) - .5)/4.;
      return pick(min(g.x, g.y) < .011, matte(LILAC), lacquer(house(.5 + f*1.05))); }`,
  }),
  river: piece({
    about:
      "A wide ribbon that divides into three, like a delta: allocation, attribution and where a total goes",
    moves: "Gold beads run down the branches, which take turns to be the widest",
    tilt: [34, -20, -4],
    every: 11,
    zoom: 1.135,
    shift: [-0.06, 0.181, 0],
    bound: 1.48,
    globals: `
const vec3 FROM = vec3(.26, 0., -.26), TO = vec3(.72, .12, -.64);
vec3 WIDE;
vec4 BEAD[6];`,
    move: `
  // The three widths go round, always adding up to the same.
  float a = ease(t, .04, .26), b = ease(t, .37, .59), c = ease(t, .70, .92);
  WIDE = vec3(.17, .085, .23) + a*vec3(.06, .085, -.145) + b*vec3(-.145, .06, .085) +
    c*vec3(.085, -.145, .06);
  for (int i = 0; i < 6; i++) {
    int k = i % 3;
    float u = fract(t + float(i)*.5 + float(k)*.19 + .22), x = mix(-1.0, 1.0, u),
      s = smoothstep(-.55, .75, x);
    BEAD[i] = vec4(x, mix(FROM[k], TO[k], s), .19,
      (.075 + .20*(mix(.125, WIDE[k], s) - .085))*min(1., min(u, 1. - u)*12.));
  }`,
    scene: `
  float s = smoothstep(-.55, .75, p.x);
  for (int i = 0; i < 3; i++) {
    float d = (abs(p.y - mix(FROM[i], TO[i], s)) - mix(.125, WIDE[i], s))*.70;
    ADD(max(ext(d, p.z, .10, .05), abs(p.x) - 1.05), 20. + float(i))
  }
  SIZED(6, BEAD, 30.)`,
    paint: `
if (part > 29.) return gold();
  if (part > 19.)
    return lacquer(blend(INDIGO, part < 20.5 ? ROSE : part < 21.5 ? LILAC : CORAL,
      smoothstep(-.55, .45, p.x)));`,
  }),
  waterfall: piece({
    about:
      "Floating blocks that step up and down between two columns: what drove a change, contributions and SHAP values",
    moves: "The steps fold flat and grow back in order, and the last column follows the total",
    tilt: [18, -30, 0],
    every: 11,
    zoom: 1.122,
    shift: [-0.03, 0.08, 0],
    bound: 1.44,
    globals: "float LEVEL[5];",
    move: `
  // The steps fold flat from the last to the first and grow back in order. Each level
  // starts from the one before, so the last column always shows the sum.
  const float STEP[4] = float[4](.39, .50, -.34, -.28);
  LEVEL[0] = -.05;
  for (int i = 0; i < 4; i++) {
    float k = float(i), grown = 1. - trip(t, .24 - k*.05, .34 - k*.05, .42 + k*.13, .53 + k*.13);
    LEVEL[i + 1] = LEVEL[i] + STEP[i]*(grown + .10*ringing(t, .52 + k*.13, .10, 1.));
  }`,
    scene: `
  for (int i = 0; i < 6; i++) {
    float x = -.95 + float(i)*.38, a = i == 0 || i == 5 ? -.84 : LEVEL[i - 1], b = LEVEL[min(i, 4)],
      h = max(abs(b - a)*.5, .022);
    ADD(slab(p - vec3(x, (a + b)*.5, 0), vec3(.155, h, .22), min(h*.9, .06)), i == 0 ? I : i < 3 ?
      C : i < 5 ? L : V)
    if (i < 5) ADD(rod(p, vec3(x, b, 0), vec3(x + .38, b, 0), .017), G)
  }`,
  }),
  cube: piece({
    about: "Twenty-seven small cubes packed into one: data cubes, tensors and slicing by dimension",
    moves: "The top and the bottom layer take turns to slide out, turn and slide back",
    tilt: [28, -36, 0],
    every: 14,
    zoom: 1.234,
    shift: [0.01, 0.01, 0],
    bound: 1.32,
    globals: `
mat2 TURN[3];
float LIFT[3];`,
    move: `
  // The top and the bottom layer take turns. Each moves out, makes a quarter turn and goes
  // back, four times over.
  float top = 0., low = 0., up = 0., down = 0.;
  for (int i = 0; i < 4; i++) {
    float a = fract(t + .075)*4. - float(i);
    top += ease(a, .06, .46); up += trip(a, .0, .10, .42, .52);
    low += ease(a, .56, .96); down += trip(a, .50, .60, .92, 1.02);
  }
  TURN[0] = rot(-low*PI*.5); TURN[1] = rot(0.); TURN[2] = rot(top*PI*.5);
  LIFT[0] = -.10*down; LIFT[1] = 0.; LIFT[2] = .10*up;`,
    scene: `
  const float S = .50;
  for (int k = 0; k < 3; k++) {
    vec3 q = p - vec3(0, float(k - 1)*S + LIFT[k], 0); q.xz *= TURN[k];
    vec3 c = vec3(clamp(floor(q.x/S + .5), -1., 1.), 0, clamp(floor(q.z/S + .5), -1., 1.));
    ADD(slab(q - c*S, vec3(.225), .055), k == 1 && c.x > .5 && c.z > .5 ? G : 20. + (c.x + 1.) +
      float(k)*3. + (1. - c.z))
  }`,
    paint: "if (part > 19.) return lacquer(house((part - 20.)/10.));",
  }),
  chord: piece({
    about:
      "A thick ring with coloured threads stretched across it: links between groups, co-occurrence and flows",
    moves: "Its threads are plucked one after another and tremble while the ring turns",
    tilt: [20, -26, 0],
    every: 15,
    zoom: 1.054,
    shift: [-0.03, -0.02, 0],
    bound: 1.08,
    globals: `
vec4 ENDS[7];
vec3 BOW[7];
mat2 ROUND;`,
    move: `
  // The ring turns once while its threads are plucked one after another. Each rings on
  // while the next begins.
  ROUND = rot(t*TAU);
  const vec2 E[7] = vec2[7](vec2(95., 245.), vec2(60., 205.), vec2(18., 165.), vec2(140., 325.),
    vec2(222., 345.), vec2(292., 40.), vec2(118., 0.));
  for (int i = 0; i < 7; i++) {
    vec2 e = radians(E[i]), a = vec2(cos(e.x), sin(e.x))*.90, b = vec2(cos(e.y), sin(e.y))*.90;
    float f = fract(t - float(i)/7. - .03)*3.4, pull = ease(f, .0, .16)*(1. - ease(f, .16, .22)) -
      step(.19, f)*sin((f - .19)*TAU*7.)*exp(-(f - .19)*4.5);
    ENDS[i] = vec4(a, b);
    BOW[i] = vec3((a + b)*-.17, (float(i) - 3.)*.05) +
      vec3(normalize(a + b + .01)*.20, .24)*pull*step(f, 1.4);
  }`,
    scene: `
  p.xy *= ROUND; ADD(ring(p, .92, .105), 20.)
  for (int i = 0; i < 7; i++) {
    vec3 a = vec3(ENDS[i].xy, 0), b = vec3(ENDS[i].zw, 0) - a, q = p - a;
    float s = clamp(dot(q, b)/dot(b, b), 0., 1.);
    ADD((length(q - s*b - 4.*s*(1. - s)*BOW[i]) - .034)*.85, i == 0 ? C : i == 1 ? O : i == 2 ? I :
      i == 3 ? G : i == 4 ? V : i == 5 ? L : C)
  }`,
    paint: `
if (part > 19.) {
  p.xy *= ROUND; float a = fract(atan(p.y, p.x)/TAU + .1)*6.; float k = floor(a);
  return swatch(fract(a) < .06 ? W : k < 1. ? C : k < 2. ? O : k < 3. ? V : k < 4. ? I : k < 5. ?
    L : N);
}`,
  }),
  axes: piece({
    about:
      "Three rods meeting at a gold corner, with one bead between them: features, dimensions and position",
    moves: "The bead wanders while thin arms keep it tied to each axis",
    tilt: [24, -38, 0],
    every: 11,
    zoom: 1.389,
    shift: [-0.04, -0.211, 0],
    bound: 1.58,
    globals: "vec3 AT;",
    move: `
  float a = t*TAU;
  AT = vec3(.62, .36, .16) + vec3(.30*(cos(a) - 1.) - .22*sin(a*2.), .34*sin(a) - .16*sin(a*2.),
    .28*(cos(a*2.) - 1.) - .18*sin(a) + .30*(1. - cos(a)));`,
    scene: `
  p.y += .10; vec3 o = vec3(-.62, -.56, -.62), b = AT;
  ADD(rod(p, o, vec3(.98, o.y, o.z), .06), I) ADD(rod(p, o, vec3(o.x, 1.0, o.z), .06), V)
  ADD(rod(p, o, vec3(o.x, o.y, 1.0), .06), O)
  ADD(cone((p - vec3(1.06, o.y, o.z)).yxz, .15, .0, .15, .02), I)
  ADD(cone(p - vec3(o.x, 1.06, o.z), .15, .0, .15, .02), V)
  ADD(cone((p - vec3(o.x, o.y, 1.06)).xzy, .15, .0, .15, .02), O)
  ADD(ball(p - o, .16), G)
  ADD(ball(p - b, .23), C)
  float thin = min(rod(p, b, vec3(b.x, o.y, b.z), .02),
    min(rod(p, vec3(b.x, o.y, b.z), vec3(b.x, o.y, o.z), .02),
    rod(p, vec3(b.x, o.y, b.z), vec3(o.x, o.y, b.z), .02)));
  thin = min(thin, min(rod(p, b, vec3(o.x, b.y, b.z), .02),
    rod(p, vec3(o.x, b.y, b.z), vec3(o.x, b.y, o.z), .02)));
  ADD(min(thin, min(min(ball(p - vec3(b.x, o.y, o.z), .075), ball(p - vec3(o.x, b.y, o.z), .075)),
    min(ball(p - vec3(o.x, o.y, b.z), .075), ball(p - vec3(b.x, o.y, b.z), .05)))), L)`,
  }),
  aspect: piece({
    about:
      "One solid whose outlines are a triangle, a square and a circle: projections, points of view and dimension reduction",
    moves: "Glides up to each outline in turn and fits it exactly",
    tilt: [24, -44, 0],
    every: 11,
    zoom: 1.188,
    shift: [-0.01, 0.131, 0],
    bound: 1.38,
    globals: "vec3 AT, HIT;",
    move: `
  // Up to each wall in turn, where its outline fits. The outline springs a little.
  vec3 go = vec3(trip(t, .36, .48, .56, .67), trip(t, .69, .81, .89, 1.),
    trip(t, .03, .15, .23, .34));
  AT = vec3(.22, .20, .22) - .555*go;
  HIT = -.05*vec3(ringing(t, .475, .13, 1.5), ringing(t, .805, .13, 1.5),
    ringing(t, .145, .13, 1.5));`,
    scene: `
  vec3 q = p - AT;
  ADD(smax(disc(q, .46, .46, .05), abs(q.z)*.894 + (q.y - .46)*.447, .06), 20.)
  ADD(disc(p - vec3(.22, -.86 + HIT.y, .22), .47, .035, .02), L)
  ADD(ext(box2(p.xy - vec2(.22, .20), vec2(.47), .04), p.z + .86 - HIT.z, .035, .02), I)
  ADD(ext(max(abs(p.z - .22)*.894 + (p.y - .20 - .47)*.447, -(p.y - .20 + .47)), p.x + .86 - HIT.x,
    .035, .02), O)`,
    paint: `
if (part > 19.) {
  vec3 q = p - AT;
  return pick(abs(q.z)*.894 + (q.y - .46)*.447 > length(q.xz) - .46, paint(CORAL), gold());
}`,
  }),
  strata: piece({
    about:
      "A slab of ground cut open to show wavy layers: composition over time, stacked shares and history",
    moves: "Each layer swells in turn, and the others make room",
    tilt: [22, -34, 0],
    every: 12,
    zoom: 1.188,
    shift: [-0.01, 0.231, 0],
    bound: 1.38,
    globals: "float RUN, SHARE_[5];",
    move: `
  // Each layer's share of the height swells in turn, and the rest make room.
  RUN = t*TAU;
  float sum = 0., all = 0.;
  for (int i = 0; i < 6; i++)
    all += 1. + .75*sin(RUN - float(i)*TAU/6.) + .75*sin(float(i)*TAU/6.)*cos(RUN);
  for (int i = 0; i < 5; i++) {
    sum += 1. + .75*sin(RUN - float(i)*TAU/6.) + .75*sin(float(i)*TAU/6.)*cos(RUN);
    SHARE_[i] = sum/all;
  }`,
    scene: `
  float top = .46 + .15*sin(p.x*2.7 + .5 - RUN) + .07*cos(p.z*3.4 + p.x);
  float d = smax(slab(p + vec3(0, .06, 0), vec3(.98, .74, .56), .09), (p.y - top)*.85, .07), k = 0.,
    g = 9.;
  for (int i = 0; i < 5; i++) {
    float f = float(i) + 1., b = mix(-.80, top, SHARE_[i]) +
      .05*sin(p.x*2.2 + f*1.7 + p.z*1.3 - RUN)*(6. - f)*f/9.;
    if (p.y > b) k = f; g = min(g, abs(p.y - b));
  }
  ADD((d + .016*smoothstep(.034, .0, g))*.7, 20. + k)`,
    paint: `
if (part > 19.)
  return swatch(part < 20.5 ? N : part < 21.5 ? I : part < 22.5 ? L : part < 23.5 ? V :
    part < 24.5 ? O : C);`,
  }),
  weave: piece({
    about:
      "A square of woven strips, indigo one way and coral the other: cross-tabs, interactions and two factors at once",
    moves: "The strips slide row by row, then column by column, every other one the other way",
    tilt: [34, -30, 0],
    every: 13,
    zoom: 1.229,
    shift: [-0.03, -0.01, 0],
    bound: 1.6,
    globals: "float ALONG[5], DOWN[5];",
    move: `
  // Row by row and then column by column, every other one the other way.
  for (int k = 0; k < 5; k++) {
    float f = float(k), side = mod(f, 2.)*2. - 1.;
    ALONG[k] = -side*.17*(sin(TAU*(t - f*.035)) + sin(TAU*f*.035)*cos(TAU*t));
    DOWN[k] = side*.17*(sin(TAU*(t - f*.035 - .25)) + sin(TAU*(f*.035 + .25))*cos(TAU*t));
  }`,
    scene: `
  const float S = .42;
  float j = clamp(floor(p.y/S + .5), -2., 2.), i = clamp(floor(p.x/S + .5), -2., 2.);
  float h = p.z - .062*cos(PI*(p.x/S + j)), v = p.z + .062*cos(PI*(p.y/S + i));
  float a = p.x - ALONG[int(j) + 2], b = p.y - DOWN[int(i) + 2];
  ADD(max(box2(vec2(p.y - j*S, h), vec2(.182, .036), .032), abs(a) - 1.03)*.8, abs(a) > .93 ? W : I)
  ADD(max(box2(vec2(p.x - i*S, v), vec2(.182, .036), .032), abs(b) - 1.03)*.8, abs(b) > .93 ? W :
    abs(i) < .5 ? G : C)`,
  }),
}
