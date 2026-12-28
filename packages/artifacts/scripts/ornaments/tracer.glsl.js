import { shapes, studio, tone } from "../../src/ornaments.glsl.js"

/* A path tracer for small studio objects, written as signed distance fields.
   src/ornaments.glsl.js holds what an object supplies and the studio it stands in.
   The object floats in front of a card and casts a soft shadow on it. The two are
   separate pictures, so the page can lift one off the other. Neither draws the
   card: they keep the light they let through, and sit on any surface colour. */
export const prelude = `#version 300 es
precision highp float;
precision highp int;
uniform vec2 size;
uniform int frame;
uniform float bound, wall, zoom;
uniform bool shadowOnly;
uniform float night; // 0 lights the object on a white card, 1 on a dark one
uniform mat3 pose;
uniform vec3 shift;
layout(location = 0) out vec4 light;   // what solid parts send back, and their cover
layout(location = 1) out vec4 through; // the card's light that still arrives
layout(location = 2) out vec4 gloss;   // reflections on glass

uvec4 seed;
uint next() {
  seed = seed * 1664525u + 1013904223u;
  seed.x += seed.y * seed.w; seed.y += seed.z * seed.x; seed.z += seed.x * seed.y; seed.w += seed.y * seed.z;
  seed ^= seed >> 16u;
  seed.x += seed.y * seed.w; seed.y += seed.z * seed.x; seed.z += seed.x * seed.y; seed.w += seed.y * seed.z;
  return seed.x;
}
float rand() { return float(next() >> 8u) / 16777216.; }

${shapes}`

export const tracer = `
float map(vec3 p) { most = 1e3; float d = scene(pose * (p - shift)).x; return min(d, most); }
vec3 normalAt(vec3 p) {
  vec2 e = vec2(1., -1.) * .0006;
  return normalize(e.xyy*map(p+e.xyy) + e.yyx*map(p+e.yyx) + e.yxy*map(p+e.yxy) + e.xxx*map(p+e.xxx));
}
bool march(vec3 ro, vec3 rd, out float t) {
  float b = dot(ro - shift, rd), h = b*b - dot(ro - shift, ro - shift) + bound*bound;
  t = 0.;
  if (h < 0.) return false;
  h = sqrt(h);
  t = max(0., -b - h);
  float far = -b + h, last = t;
  for (int i = 0; i < 220; i++) {
    float d = map(ro + rd*t);
    if (d < -.002) {
      // The step ended inside a part that the last distance didn't know about, such as a
      // neighbour in a row. Its surface lies behind, unless the part begins where the
      // distance jumps. Then there is none to find.
      float deep = t;
      for (int k = 0; k < 12; k++) {
        float middle = .5*(last + deep);
        if (map(ro + rd*middle) < 0.) deep = middle; else last = middle;
      }
      if (map(ro + rd*deep) > -.002) t = last;
      return true;
    }
    if (d < .00045) return true;
    last = t;
    t += d;
    if (t > far) return false;
  }
  return false;
}
bool inside(vec3 ro, vec3 rd, out float t) {
  t = .004;
  for (int i = 0; i < 120; i++) {
    float d = -map(ro + rd*t);
    if (d < .00045) return true;
    t += d;
    if (t > 6.) return false;
  }
  return true;
}

${studio}vec3 cosine(vec3 n) {
  float r = sqrt(rand()), a = TAU*rand();
  vec3 u, v; basis(n, u, v);
  return normalize(u*cos(a)*r + v*sin(a)*r + n*sqrt(max(0., 1. - r*r)));
}
vec3 lobe(vec3 d, float rough) {
  float a = rough*rough, x = rand(), y = TAU*rand();
  float c = sqrt((1. - x) / (1. + (a*a - 1.)*x)), s = sqrt(max(0., 1. - c*c));
  vec3 u, v; basis(d, u, v);
  return normalize(u*cos(y)*s*.5 + v*sin(y)*s*.5 + d*c);
}
/* Light from one panel, as seen by a matt surface. */
vec3 direct(vec3 p, vec3 n, int i) {
  Panel q = panelAt(i);
  vec2 s = vec2(rand(), rand())*2. - 1.;
  vec3 d = q.dir + q.u*s.x*q.half_.x + q.v*s.y*q.half_.y;
  float len = length(d);
  d /= len;
  float facing = dot(n, d);
  if (facing <= 0.) return vec3(0);
  float t;
  shining = true;
  bool shut = march(p + n*.003, d, t);
  shining = false;
  if (shut) return vec3(0);
  return panelLight(q, d) * facing * 4.*q.half_.x*q.half_.y / (len*len*len) / PI;
}

void main() {
  move(0.);
  shining = shadowOnly;
  seed = uvec4(gl_FragCoord.xy, frame, uint(gl_FragCoord.x)*7919u ^ uint(frame)*104729u);
  next(); next();
  vec2 jitter = vec2(rand(), rand()) + vec2(rand(), rand()) - 1.;
  vec2 uv = (gl_FragCoord.xy + jitter*.75 - .5*size + .5) / size.y * 2. * zoom;
  vec3 ro = vec3(0, 0, 11), rd = normalize(vec3(uv, -11));
  vec3 sum = vec3(0), pass = vec3(0), weight = vec3(1);
  bool clear = true, sharp = true;
  float solid = 0.;
  for (int bounce = 0; bounce < 9; bounce++) {
    float t;
    if (shadowOnly || !march(ro, rd, t)) {
      if (clear) {
        // Only the card is left. Keep the share of its light that arrives.
        if (rd.z >= -.02) { sum += weight * studio(rd) * SCALE; break; }
        light = vec4(0);
        gloss = vec4(sum, 0);
        if (!shadowOnly) { through = vec4(weight, 1); return; }
        vec3 p = ro + rd * (-wall - ro.z) / rd.z, n = vec3(0, 0, 1);
        vec3 open = vec3(0), seen = vec3(0);
        Panel q = shadowPanel();
        vec2 s = vec2(rand(), rand())*2. - 1.;
        vec3 d = q.dir + q.u*s.x*q.half_.x + q.v*s.y*q.half_.y;
        float len = length(d);
        d /= len;
        vec3 e = panelLight(q, d) * d.z * 4.*q.half_.x*q.half_.y / (len*len*len) / PI;
        open += e;
        if (!march(p + n*.003, d, t)) seen += e;
        d = cosine(n);
        e = room(d) * 1.3;
        open += e;
        if (!march(p + n*.003, d, t)) seen += e;
        else {
          // Light that reaches the card off the object keeps its colour.
          vec3 at = p + d*t;
          Mat m = material(pose * (at - shift), scene(pose * (at - shift)).y);
          seen += m.color * room(normalAt(at)) * .9;
        }
        through = vec4(seen / open, 1);
        return;
      }
      sum += weight * (sharp ? min(studio(rd), vec3(14)) : room(rd)) * SCALE;
      break;
    }
    vec3 p = ro + rd*t, n = normalAt(p), o = pose * (p - shift);
    Mat m = material(o, scene(o).y);
    float c = clamp(-dot(n, rd), 0., 1.), f = pow(1. - c, 5.);
    if (bounce == 0) solid = m.kind == GLASS ? 0. : 1.;
    if (m.kind == GLASS) {
      float reflectance = .04 + .96*f;
      if (rand() < max(reflectance, .22)) {
        weight *= reflectance / max(reflectance, .22);
        rd = reflect(rd, n); ro = p + n*.003; clear = false;
        continue;
      }
      weight *= (1. - reflectance) / (1. - max(reflectance, .22));
      vec3 d = refract(rd, n, 1./1.42), q = p - n*.003;
      float path = 0., s;
      for (int i = 0; i < 4; i++) {
        inside(q, d, s);
        path += s;
        q += d*s;
        vec3 k = -normalAt(q), e = refract(d, k, 1.42);
        if (dot(e, e) > 0.) { d = e; q -= k*.003; break; }
        d = reflect(d, k); q += k*.003;
      }
      weight *= exp(-(1. - m.color) * path * 2.6);
      ro = q; rd = d;
      continue;
    }
    clear = false;
    if (m.kind == METAL) {
      weight *= m.color + (1. - m.color)*f;
      rd = lobe(reflect(rd, n), m.rough);
      if (dot(rd, n) <= 0.) break;
      ro = p + n*.003; sharp = true;
      continue;
    }
    float coat = mix(.04 + .96*f, .04 + .5*f, smoothstep(.1, .4, m.rough)), pick = bounce == 0 ? .5 : .22;
    if (rand() < pick) {
      weight *= coat / pick;
      rd = lobe(reflect(rd, n), m.rough);
      if (dot(rd, n) <= 0.) break;
      sharp = true;
    } else {
      weight *= (1. - coat) / (1. - pick) * m.color;
      if (bounce == 0) for (int i = 0; i < 3; i++) sum += weight * direct(p, n, i) * SCALE;
      else sum += weight * direct(p, n, min(2, int(rand()*3.))) * 3. * SCALE;
      rd = cosine(n);
      sharp = false;
    }
    ro = p + n*.003;
    if (bounce > 2) {
      float keep = clamp(max(weight.r, max(weight.g, weight.b)), .05, .95);
      if (rand() > keep) break;
      weight /= keep;
    }
  }
  sum = min(sum, vec3(12));
  light = vec4(sum * solid, solid);
  gloss = vec4(sum * (1. - solid), 0);
  through = vec4(0);
}`

/* Averages the samples and applies a product-photography tone curve that keeps
   hues. Solid parts keep their own cover, so their edges stay clean on any
   colour. Shadows and glass get the transparency that is exact on a white card. At
   night the card is dark, and glass adds the light it mirrors. */
export const develop = `#version 300 es
precision highp float;
uniform sampler2D light, through, gloss;
uniform float samples, exposure, shade, soften, size, night;
out vec4 pixel;
${tone}void main() {
  // Two accumulated pixels a side make one, which removes the last noise.
  ivec2 at = ivec2(gl_FragCoord.xy)*2;
  vec4 l = vec4(0), t = vec4(0), g = vec4(0);
  for (int y = 0; y < 2; y++) for (int x = 0; x < 2; x++) {
    l += texelFetch(light, at + ivec2(x, y), 0);
    t += texelFetch(through, at + ivec2(x, y), 0);
    g += texelFetch(gloss, at + ivec2(x, y), 0);
  }
  l /= samples*4.; t /= samples*4.; g /= samples*4.;
  float cover = l.a, rest = max(1. - cover, 1e-4);
  vec3 object = cover > 0. ? encode(neutral(l.rgb / cover * exposure)) : vec3(0);
  vec3 shine = encode(min(g.rgb / rest * exposure, 1.));
  // A soft toe drops the faint far end of the shadow, and what is left fades out
  // before the border, so the picture has no edge.
  vec3 lost = max(1. - t.rgb / rest, 0.);
  float depth = max(lost.r, max(lost.g, lost.b));
  vec2 rim = 1. - smoothstep(.5, .98, abs(gl_FragCoord.xy / size * 2. - 1.));
  lost *= mix(1., depth / (depth + .09) * rim.x * rim.y * shade, soften);
  vec3 card = encode(min(g.rgb / rest * exposure + 1. - lost, 1.)) - shine;
  float veil = clamp(1. - min(card.r, min(card.g, card.b)), 0., 1.);
  vec3 tint = clamp(shine + card - (1. - veil), 0., veil);
  if (night > .5) {
    veil = max(depth, max(shine.r, max(shine.g, shine.b)));
    tint = shine;
  }
  if (veil < .008) { veil = 0.; tint = vec3(0); }
  pixel = vec4(object * cover + tint * rest, cover + veil * rest);
}`
