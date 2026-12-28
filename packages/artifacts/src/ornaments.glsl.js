/* The studio every floating object is drawn in: its shapes, colours, light and tone.
   scripts/ornaments/ traces the still pictures with it and ornament-live.js draws the
   moving ones, so both show one object. An object supplies three functions:

     vec2 scene(vec3 p)               the distance to it and a part number
     Mat material(vec3 p, float part) that part's surface
     void move(float t)               its pose, for t from 0 to 1 and round again

   move() writes globals the other two read. At t = 0 it is the still picture. */
export const shapes = `
const float PI = 3.14159265, TAU = 6.2831853;
const int LACQUER = 0, METAL = 1, GLASS = 2;
struct Mat { vec3 color; float rough; int kind; };
/* Shapes */
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float ball(vec3 p, float r) { return length(p) - r; }
float ring(vec3 p, float R, float r) { return length(vec2(length(p.xy) - R, p.z)) - r; }
float rod(vec3 p, vec3 a, vec3 b, float r) {
  vec3 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0., 1.)) - r;
}
float slab(vec3 p, vec3 b, float r) {
  vec3 q = abs(p) - b + r;
  return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r;
}
float disc(vec3 p, float R, float h, float r) {
  vec2 d = vec2(length(p.xz) - R + r, abs(p.y) - h + r);
  return min(max(d.x, d.y), 0.) + length(max(d, 0.)) - r;
}
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
vec2 near(vec2 a, vec2 b) { return a.x < b.x ? a : b; }
float egg(vec3 p, vec3 r) { float a = length(p / r), b = length(p / (r*r)); return a * (a - 1.) / b; }
/* A rounded square tile lying flat: half-widths, corner, half-height, edge. */
float tile(vec3 p, vec2 b, float corner, float h, float r) {
  vec2 q = abs(p.xz) - b + corner;
  float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - corner;
  vec2 w = vec2(d + r, abs(p.y) - h + r);
  return min(max(w.x, w.y), 0.) + length(max(w, 0.)) - r;
}
/* Outlines in the plane end in 2. ext() gives one a thickness of h either side. */
float line2(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  return length(pa - ba*clamp(dot(pa, ba)/dot(ba, ba), 0., 1.));
}
float box2(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r;
}
float hex2(vec2 p, float r) {
  const vec3 k = vec3(-.8660254, .5, .57735);
  p = abs(p);
  p -= 2.*min(dot(k.xy, p), 0.)*k.xy;
  p -= vec2(clamp(p.x, -k.z*r, k.z*r), r);
  return length(p)*sign(p.y);
}
float tri2(vec2 p, float r) {
  const float k = 1.7320508;
  p.x = abs(p.x) - r;
  p.y += r/k;
  if (p.x + k*p.y > 0.) p = vec2(p.x - k*p.y, -k*p.x - p.y)/2.;
  p.x -= clamp(p.x, -2.*r, 0.);
  return -length(p)*sign(p.y);
}
/* A stroke from a to b that goes from ra to rb. */
float taper(vec2 p, vec2 a, vec2 b, float ra, float rb) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba)/dot(ba, ba), 0., 1.);
  return length(pa - ba*h) - mix(ra, rb, h);
}
float ext(float d, float z, float h, float r) {
  vec2 w = vec2(d + r, abs(z) - h + r);
  return min(max(w.x, w.y), 0.) + length(max(w, 0.)) - r;
}
/* A ring lying flat, and a stretch of an upright one, a radians either side of the top. */
float flat_(vec3 p, float R, float r) { return ring(p.xzy, R, r); }
float arc(vec3 p, float R, float r, float a) {
  p.x = abs(p.x);
  float s = sin(a), c = cos(a), k = c*p.x > s*p.y ? dot(p.xy, vec2(s, c)) : length(p.xy);
  return sqrt(max(dot(p, p) + R*R - 2.*R*k, 0.)) - r;
}
/* A cone from radius a at the bottom to b at the top, h up and h down, with edges of r. */
float cone(vec3 p, float a, float b, float h, float r) {
  vec2 q = vec2(length(p.xz), p.y);
  a = max(a - r, 0.); b = max(b - r, 0.); h -= r;
  vec2 k1 = vec2(b, h), k2 = vec2(b - a, 2.*h);
  vec2 ca = vec2(q.x - min(q.x, q.y < 0. ? a : b), abs(q.y) - h);
  vec2 cb = q - k1 + k2*clamp(dot(k1 - q, k2)/dot(k2, k2), 0., 1.);
  float s = (cb.x < 0. && ca.y < 0.) ? -1. : 1.;
  return s*sqrt(min(dot(ca, ca), dot(cb, cb))) - r;
}
/* A drop standing on the origin, from radius r1 there to r2 at height h. */
float drop(vec3 p, float r1, float r2, float h) {
  float b = (r1 - r2)/h, a = sqrt(1. - b*b);
  vec2 q = vec2(length(p.xz), p.y);
  float k = dot(q, vec2(-b, a));
  if (k < 0.) return length(q) - r1;
  if (k > a*h) return length(q - vec2(0., h)) - r2;
  return dot(q, vec2(a, b)) - r1;
}
/* The twelve edges of a box. */
float edges(vec3 p, vec3 b, float e) {
  p = abs(p) - b;
  vec3 q = abs(p + e) - e;
  vec3 x = vec3(p.x, q.yz), y = vec3(q.x, p.y, q.z), z = vec3(q.xy, p.z);
  return min(min(length(max(x, 0.)) + min(max(x.x, max(x.y, x.z)), 0.),
    length(max(y, 0.)) + min(max(y.x, max(y.y, y.z)), 0.)),
    length(max(z, 0.)) + min(max(z.x, max(z.y, z.z)), 0.));
}
/* A tube from a to c that bends towards b. */
float bend(vec3 p, vec3 a, vec3 b, vec3 c, float r) {
  vec3 u = 2.*(b - a), w = a - 2.*b + c, e = p - a;
  float t = clamp(dot(e, c - a)/dot(c - a, c - a), 0., 1.);
  for (int i = 0; i < 3; i++) {
    vec3 v = u + 2.*t*w, g = t*(u + t*w) - e;
    t = clamp(t - dot(g, v)/(dot(v, v) + max(2.*dot(g, w), 0.)), 0., 1.);
  }
  return length(t*(u + t*w) - e) - r;
}
float smax(float a, float b, float k) { return -smin(-a, -b, k); }
vec3 spin(vec3 p, float a) { p.xy *= rot(a); return p; }
vec3 yaw(vec3 p, float a) { p.xz *= rot(a); return p; }
vec3 nod(vec3 p, float a) { p.yz *= rot(a); return p; }

/* Adds a part to a scene's result r. BEADS adds n beads of one size at the places in an
   array, SIZED n beads with their size in w. Their parts count up from k. Light goes through
   clear glass, parts 8 and 9, so it is left out while shining is on. */
bool shining = false;
#define ADD(d, k) r = shining && ((k) == 8. || (k) == 9.) ? r : near(r, vec2(d, k));
/* Holds a step to d where a scene looks only at the nearest of its repeated parts, so that
   a ray can't pass the next one. A soft shadow would take that short step for a part close
   by, so while shining is on the limit is kept apart, in most. */
float most = 1e3;
float limit(float x, float d) { if (shining) most = min(most, d); return shining ? x : min(x, d); }
#define LIMIT(d) r.x = limit(r.x, d);
#define BEADS(n, at, size_, k) { \\
  float least_ = 1e6; int m_ = 0; \\
  for (int i = 0; i < n; i++) { \\
    vec3 q_ = p - at[i]; float e_ = dot(q_, q_); if (e_ < least_) { least_ = e_; m_ = i; } } \\
  ADD(sqrt(least_) - size_, k + float(m_)) }
#define SIZED(n, at, k) for (int i = 0; i < n; i++) { \\
  vec3 q_ = p - at[i].xyz; float e_ = dot(q_, q_), far_ = r.x + at[i].w; \\
  if (at[i].w > 0. && e_ < far_*far_) ADD(sqrt(e_) - at[i].w, k + float(i)) }

/* Colour: the cover's indigo, violet, rose and coral, blended in OKLab. */
vec3 linear(vec3 c) { return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
vec3 toLab(vec3 c) {
  vec3 l = pow(max(vec3(.4122214708*c.r+.5363325363*c.g+.0514459929*c.b,.2119034982*c.r+.6806995451*c.g+.1073969566*c.b,.0883024619*c.r+.2817188376*c.g+.6299787005*c.b), 0.), vec3(1./3.));
  return vec3(.2104542553*l.x+.793617785*l.y-.0040720468*l.z,1.9779984951*l.x-2.428592205*l.y+.4505937099*l.z,.0259040371*l.x+.7827717662*l.y-.808675766*l.z);
}
vec3 fromLab(vec3 c) {
  vec3 l = vec3(c.x+.3963377774*c.y+.2158037573*c.z,c.x-.1055613458*c.y-.0638541728*c.z,c.x-.0894841775*c.y-1.291485548*c.z);
  l = l*l*l;
  return max(vec3(4.0767416621*l.x-3.3077115913*l.y+.2309699292*l.z,-1.2684380046*l.x+2.6097574011*l.y-.3413193965*l.z,-.0041960863*l.x-.7034186147*l.y+1.707614701*l.z), 0.);
}
vec3 blend(vec3 a, vec3 b, float t) { return fromLab(mix(toLab(linear(a)), toLab(linear(b)), t)); }
const vec3 INDIGO = vec3(.49,.47,1.), VIOLET = vec3(.69,.51,1.), ROSE = vec3(.99,.58,.72), CORAL = vec3(1.,.55,.43);
const vec3 NAVY = vec3(.20,.21,.54), LILAC = vec3(.89,.87,1.), GOLD = vec3(1.,.85,.55), CREAM = vec3(1.,.95,.91);
vec3 house(float t) {
  t = clamp(t, 0., 1.);
  if (t < .42) return blend(INDIGO, VIOLET, t / .42);
  if (t < .74) return blend(VIOLET, ROSE, (t - .42) / .32);
  return blend(ROSE, CORAL, (t - .74) / .26);
}
Mat lacquer(vec3 c) { return Mat(c, .06, LACQUER); }
Mat satin(vec3 c) { return Mat(c, .30, LACQUER); }
Mat paint(vec3 c) { return lacquer(linear(c)); }
Mat matte(vec3 c) { return satin(linear(c)); }
Mat gold() { return Mat(linear(GOLD), .12, METAL); }
Mat glass(vec3 tint) { return Mat(tint, .0, GLASS); }
/* The plain colours by number: indigo, violet, rose, coral, lilac, navy, cream and gold. */
vec3 hue(float k) {
  if (k < 3.5) return k < .5 ? INDIGO : k < 1.5 ? VIOLET : k < 2.5 ? ROSE : CORAL;
  return k < 4.5 ? LILAC : k < 5.5 ? NAVY : CREAM;
}
float grain(float k) { return k > 3.5 && k < 4.5 || k > 5.5 ? .30 : .06; }
Mat plain(float k) {
  if (k > 6.5) return gold();
  return Mat(linear(hue(k)), grain(k), LACQUER);
}
/* One on its way to another. Gold can't take part: it is a metal. */
Mat between(float a, float b, float t) {
  return Mat(mix(linear(hue(a)), linear(hue(b)), t), mix(grain(a), grain(b), t), LACQUER);
}
Mat pick(bool b, Mat x, Mat y) { if (b) return x; return y; }
float hash(float n) { return fract(sin(n*127.1 + 3.7)*43758.5453); }

/* Timing. A swing leaves 0, reaches 1 halfway through its turn and comes back. */
float swing(float t) { return .5 - .5*cos(t*TAU); }
/* Goes from 0 to 1 between two moments, starting and landing softly. */
float ease(float t, float from, float to) { t = clamp((t - from)/(to - from), 0., 1.); return t*t*t*(t*(t*6. - 15.) + 10.); }
/* There between a and b, and away again between c and d. A hop leaves the ground at 0 and
   lands at 1. After a knock at a, ringing swings n times and fades within d. */
float trip(float t, float a, float b, float c, float d) { return ease(t, a, b) - ease(t, c, d); }
float hop(float f) { f = clamp(f, 0., 1.); return 4.*f*(1. - f); }
float ringing(float t, float a, float d, float n) {
  float f = clamp((t - a)/d, 0., 1.);
  return sin(f*TAU*n)*(1. - f)*(1. - f)*step(a, t);
}
`

export const studio = `
/* The studio: three soft panels in a pale room, or in a dark one at night. A
   surface seen edge-on mirrors the card behind it, so an object lit on white
   keeps a pale outline on a dark page, like a bad cutout. Each needs its own. */
struct Panel { vec3 dir, u, v; vec2 half_; vec3 power; };
Panel panel(vec3 dir, vec2 half_, vec3 power) {
  dir = normalize(dir);
  vec3 u = normalize(cross(vec3(0, 1, .001), dir));
  return Panel(dir, u, cross(dir, u), half_, power);
}
Panel panelAt(int i) {
  if (i == 0) return panel(vec3(-.62, .82, .66), vec2(.42, .34), vec3(1., .98, .95) * mix(13., 12., night));
  // At night the side panels turn into rim lights, one warm and one violet.
  if (i == 1) return panel(mix(vec3(.98, .12, .30), vec3(1., -.10, -.22), night), vec2(mix(.10, .16, night), .62), mix(vec3(1., .84, .78) * 9., vec3(1., .62, .58) * 13., night));
  return panel(mix(vec3(.15, .98, -.35), vec3(-.80, .55, -.55), night), mix(vec2(.75, .16), vec2(.22, .60), night), mix(vec3(.84, .86, 1.) * 8., vec3(.60, .58, 1.) * 12., night));
}
/* The shadow's light sits more to the front, so the shadow stays close. */
Panel shadowPanel() { return panel(vec3(-.36, .60, 1.), vec2(.42, .42), vec3(1.) * 9.); }
vec3 panelLight(Panel q, vec3 d) {
  float t = dot(d, q.dir);
  if (t <= 0.) return vec3(0);
  vec2 s = abs(vec2(dot(d, q.u), dot(d, q.v)) / t / q.half_);
  vec2 f = smoothstep(1., .82, s);
  return q.power * f.x * f.y;
}
vec3 room(vec3 d) {
  vec3 warm = vec3(.95, .42, .30) * smoothstep(.1, 1., dot(d, normalize(vec3(.7, -.55, .45))));
  vec3 cool = vec3(.35, .32, .95) * smoothstep(.1, 1., dot(d, normalize(vec3(-.9, -.35, .2))));
  vec3 day = mix(vec3(.60, .58, .78), vec3(1., 1., 1.06), smoothstep(-.7, .8, d.y)) * 1.12 + warm * .28 + cool * .22;
  vec3 dusk = mix(vec3(.26, .23, .46), vec3(.86, .84, 1.12), smoothstep(-.7, .8, d.y)) + warm * .34 + cool * .36;
  // The card behind the object returns its light.
  float back = smoothstep(-.05, -.35, d.z);
  return mix(mix(day, vec3(.94, .94, .98) * 1.25, back), mix(dusk, vec3(.20, .19, .36), back), night);
}
vec3 studio(vec3 d) {
  vec3 c = room(d);
  for (int i = 0; i < 3; i++) c += panelLight(panelAt(i), d);
  return c;
}
void basis(vec3 n, out vec3 a, out vec3 b) {
  float s = n.z >= 0. ? 1. : -1., k = -1. / (s + n.z), m = n.x*n.y*k;
  a = vec3(1. + s*n.x*n.x*k, s*m, -s*n.x);
  b = vec3(m, s + n.y*n.y*k, -n.y);
}
const float SCALE = .30;
`

/* A product photograph's tone curve, which keeps hues. */
export const tone = `
vec3 neutral(vec3 c) {
  float x = min(c.r, min(c.g, c.b)), offset = x < .08 ? x - 6.25*x*x : .04;
  c -= offset;
  float peak = max(c.r, max(c.g, c.b)), start = .76;
  if (peak < start) return c;
  float d = 1. - start, top = 1. - d*d / (peak + d - start);
  c *= top / peak;
  return mix(c, vec3(top), 1. - 1. / (.15*(peak - top) + 1.));
}
vec3 encode(vec3 c) { return mix(c*12.92, 1.055*pow(max(c, 0.), vec3(1./2.4)) - .055, step(.0031308, c)); }
`

/* An object fills its still, 1.2 units from the middle to an edge. Its live picture
   shows LIVE_FRAME times as much, so it can lean and jump past the still's border. A
   shadow needs even more room, and less detail. ornaments.css places all three. */
export const LIVE_FRAME = 1.16
export const SHADE_FRAME = 1.9 / 1.2

/** What both renderers set for an object. */
export const settings = ({
  shift = [0, 0, 0],
  bound = 1.35,
  wall = 0.95,
  zoom = 1.2,
  exposure = 1.22,
  shade = 0.85,
}) => ({ shift, bound, wall, zoom, exposure, shade })

/** The camera's turn to an object, for a tilt in degrees and a lean in radians. The
 * object turns on its own axis, leans to the camera and rolls: Rz·Rx·Ry. The rows
 * are the columns that take the camera back to the object. */
export function pose([x, y, z] = [0, 0, 0], [across = 0, down = 0] = []) {
  const turn = (a) => [Math.cos(a), Math.sin(a)]
  const [[cx, sx], [cy, sy], [cz, sz]] = [x, y, z].map((degrees) => turn((degrees * Math.PI) / 180))
  const rows = [
    [cz * cy - sz * sx * sy, -sz * cx, cz * sy + sz * sx * cy],
    [sz * cy + cz * sx * sy, cz * cx, sz * sy - cz * sx * cy],
    [-cx * sy, sx, cx * cy],
  ]
  const [ca, sa] = turn(across)
  const [cd, sd] = turn(down)
  const [a, b, c] = rows
  // The lean turns the posed object about the picture's own axes.
  const side = a.map((v, i) => ca * v + sa * c[i])
  const deep = a.map((v, i) => ca * c[i] - sa * v)
  return [
    side,
    b.map((v, i) => cd * v - sd * deep[i]),
    b.map((v, i) => sd * v + cd * deep[i]),
  ].flat()
}
