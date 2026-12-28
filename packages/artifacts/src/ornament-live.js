// Draws the floating objects live, so each moves its own way and leans to the pointer.
// One WebGL context serves them all: it draws an object, and the picture is copied to
// that object's canvas. The still picture shows until this works, and where it can't.
import { LIVE_FRAME, pose, SHADE_FRAME, settings, shapes, studio, tone } from "./ornaments.glsl.js"

const vertex = `#version 300 es
void main() { vec2 p = vec2(gl_VertexID % 2, gl_VertexID / 2)*4. - 1.; gl_Position = vec4(p, 0, 1); }`

/* One ray a pixel, against the tracer's thousand: the lights are areas whose share is
   worked out, shadows are cones, and a neighbour's colour stands in for bounced light.
   A loop that starts from a uniform can't be unrolled, which keeps compiling quick. */
const fragment = (scene) => `#version 300 es
${/\bglass\(/.test(scene) ? "#define CLEAR_PARTS" : ""}
precision highp float;
precision highp int;
uniform vec2 size;
uniform float bound, wall, zoom, exposure, shade, night, phase;
uniform int zero;
uniform bool shadowOnly;
uniform mat3 pose;
uniform vec3 shift;
out vec4 pixel;
${shapes}
${scene}
${studio}
${tone}
vec3 world(vec3 d) { return d*pose; }
vec3 normalAt(vec3 p) {
  vec3 n = vec3(0);
  for (int i = zero; i < 4; i++) {
    vec3 e = vec3(((i + 3) >> 1) & 1, (i >> 1) & 1, i & 1)*2. - 1.;
    n += e*scene(p + e*.0011).x;
  }
  return normalize(n);
}
/* The room's light on a matt surface facing n. */
vec3 ambient(vec3 n) {
  vec3 u, v; basis(n, u, v);
  return (room(n)*2. + room(normalize(n + u*.9)) + room(normalize(n - u*.9)) + room(normalize(n + v*.9)) + room(normalize(n - v*.9)))/6.;
}
/* How much of a cone towards d stays clear, and where the rest is cut off. Its steps grow
   with its width, and two of them together also tell how near something came between them.
   Without both, a soft shadow shows its steps as bands. */
float clear(vec3 p, vec3 d, float wide, float far, out vec3 cut) {
  float t = .03, open = 1., before = 0., gone = 0.;
  cut = p;
  for (int i = zero; i < 32; i++) {
    most = 1e3;
    float h = scene(p + d*t).x;
    float back = gone > 0. ? clamp((h*h - before*before + gone*gone)/(2.*gone), 0., gone) : 0.;
    float now = .5 + .5*sign(h)*sqrt(max(h*h - back*back, 0.))/(wide*(t - back));
    if (now < open) { open = now; cut = p + d*(t - back); }
    if (open < 0. || t > far) break;
    before = h;
    gone = clamp(min(h, most), .012 + .11*t, .04 + .3*t);
    t += gone;
  }
  open = max(open, 0.);
  return open*open*(3. - 2.*open);
}
float share(Panel q, vec3 n) { return max(dot(n, q.dir), 0.)*4.*q.half_.x*q.half_.y/PI*.84; }
/* Light on a matt surface, and what a neighbour in the way sends instead. */
vec3 lit(vec3 p, vec3 n, float open, vec3 bounce, bool shadows) {
  vec3 w = world(n), sum = ambient(w)*open + bounce*(1. - open), cut;
  for (int i = zero; i < 3; i++) {
    Panel q = panelAt(i);
    float k = share(q, w);
    if (k < .002) continue;
    sum += q.power*k*(shadows && i != 1 ? clear(p + n*.01, pose*q.dir, i == 0 ? .34 : .42, 2.6, cut) : open);
  }
  return sum;
}
/* The studio in a mirror, each panel averaged over the arc a pixel's reflection spans.
   A narrow highlight then fades instead of breaking into dots. */
vec3 mirror(vec3 d, vec3 across, vec3 down) {
  vec3 sum = room(d);
  for (int i = zero; i < 3; i++) {
    Panel q = panelAt(i);
    float t = dot(d, q.dir);
    if (t <= 0.) continue;
    vec2 at = abs(vec2(dot(d, q.u), dot(d, q.v)))/t/q.half_;
    vec2 arc = abs(vec2(dot(across, q.u), dot(across, q.v))) + abs(vec2(dot(down, q.u), dot(down, q.v)));
    vec2 soft = max(.5*arc/t/q.half_, .09);
    vec2 f = clamp((min(at + soft, .91) - max(at - soft, -.91))/(2.*soft), 0., 1.);
    sum += q.power*f.x*f.y;
  }
  return sum;
}
/* What a reflection finds: another part or the studio. */
vec3 seen(vec3 p, vec3 d, vec3 across, vec3 down) {
  float t = .02;
  for (int i = zero; i < 32; i++) {
    vec3 q = p + d*t;
    vec2 s = scene(q);
    if (s.x < .003) {
      Mat m = material(q, s.y);
      if (m.kind == GLASS) break;
      vec3 n = normalAt(q), away = world(reflect(d, n));
      if (m.kind == METAL) return m.color*room(away);
      return m.color*lit(q, n, .75, vec3(.4), false) + .06*studio(away);
    }
    t += s.x;
    if (t > 2.6) break;
  }
  return min(mirror(world(d), world(across), world(down)), vec3(14));
}
/* The light a surface sends back along d. */
vec3 look(vec3 p, vec3 d, float part, float fine) {
  vec3 n = normalAt(p), r = reflect(d, n), sum, turns[2];
  p -= n*scene(p).x;
  // How far the surface and its reflection turn from this pixel to the next.
  float bend = 0.;
  for (int i = zero; i < 2; i++) {
    vec3 side = pose*(i == 0 ? vec3(1, 0, 0) : vec3(0, 1, 0));
    side += d*clamp(-dot(side, n)/min(dot(d, n), -.12), -5., 5.);
    vec3 next = normalAt(p + side*fine);
    turns[i] = reflect(d, next) - r;
    bend = max(bend, length(next - n));
  }
  Mat m = material(p, part);
  // One look is enough for a sheen. A mirror needs a few across the pixel.
  int looks = m.kind == METAL ? 4 : 1;
  vec3 back = vec3(0);
  for (int i = zero; i < looks; i++) {
    vec2 at = looks == 1 ? vec2(0) : vec2(i % 2 == 0 ? -.25 : .25, i < 2 ? -.25 : .25);
    float part = looks == 1 ? 1. : .5;
    back += seen(p + n*.012, normalize(r + turns[0]*at.x + turns[1]*at.y), turns[0]*part, turns[1]*part)/float(looks);
  }
  // A surface seen edge-on mirrors everything, but only over a sliver of the pixel.
  float f = pow(1. - clamp(max(-dot(n, d), bend*.7), 0., 1.), 5.);
  if (m.kind == METAL) sum = (m.color + (1. - m.color)*f)*back;
  else {
    shining = true;
    float shut = 0., weight = 1.;
    for (int i = zero + 1; i < 6; i++) {
      float h = .019*float(i*i) + .012;
      shut += max(h - scene(p + n*h).x, 0.)*weight/h;
      weight *= .72;
    }
    float coat = mix(.04 + .96*f, .04 + .5*f, smoothstep(.1, .4, m.rough));
    if (m.rough > .2) back = mix(back, ambient(world(r))*1.2, .75);
    vec3 q = p + n*.2;
    sum = coat*back + (1. - coat)*m.color*lit(p, n, clamp(1. - shut*.36, 0., 1.), material(q, scene(q).y).color*.8, true);
    shining = false;
  }
  return min(sum, vec3(12))*SCALE*exposure;
}
#ifdef CLEAR_PARTS
/* Follows a ray through a clear part and on to what lies behind. Adds what the part
   mirrors, leaves in weight the share that passes, and returns how much of the pixel
   the next part covers. */
float pass(inout vec3 p, inout vec3 d, inout float part, inout vec3 weight, inout vec3 glow, float fine) {
  vec3 n = normalAt(p), r = reflect(d, n);
  float f = .04 + .96*pow(1. - clamp(-dot(n, d), 0., 1.), 5.), path = 0.;
  glow += weight*f*seen(p + n*.012, r, vec3(fine), vec3(0))*SCALE*exposure;
  Mat m = material(p, part);
  d = refract(d, n, 1./1.42);
  p -= n*.006;
  for (int i = zero; i < 24; i++) {
    float h = -scene(p).x;
    if (h < .0008) break;
    p += d*h; path += h;
  }
  n = -normalAt(p);
  vec3 out_ = refract(d, n, 1.42);
  d = dot(out_, out_) > 0. ? out_ : reflect(d, n);
  weight *= (1. - f)*exp(-(1. - m.color)*path*2.6);
  p -= n*.012;
  // The side it leaves is close as well, so a near miss counts from where it comes closer.
  float t = 0., before = 0.;
  bool nearing = false;
  vec3 miss = vec3(0, 1e3, 0);
  for (int i = zero; i < 64; i++) {
    vec2 s = scene(p + d*t);
    if (s.x < .001) { p += d*t; part = s.y; return 1.; }
    nearing = nearing || s.x < before;
    if (nearing && s.x < miss.y) miss = vec3(t, s);
    before = s.x;
    t += s.x;
    if (t > bound*2.5) break;
  }
  p += d*miss.x; part = miss.z;
  return max(1. - miss.y/fine, 0.);
}
#endif
/* The picture's colour for a ray that meets a part at p, with its own cover. */
vec4 finish(vec3 p, vec3 d, float part, float fine) {
  // Shapes are drawn half a pixel smaller, which leaves a ray at the middle of a thin wall
  // or past it. What shows is the face it came through.
  for (int i = zero; i < 16; i++) {
    float h = scene(p).x;
    if (h > -.0008) break;
    p += d*h;
  }
#ifdef CLEAR_PARTS
  vec3 weight = vec3(1), glow = vec3(0);
  float met = 1.;
  bool through = false;
  for (int i = zero; i < 3; i++) {
    if (met < 1. || material(p, part).kind != GLASS) break;
    through = true;
    met = pass(p, d, part, weight, glow, fine);
  }
  if (through) {
    // Where only the card is left, the glass gets the transparency that is right on it.
    // Over white that follows from the color it leaves. Over a dark page it adds its shine.
    vec3 shine = encode(min(glow, 1.)), card = encode(min(glow + weight, 1.)) - shine;
    float veil = clamp(1. - min(card.r, min(card.g, card.b)), 0., 1.);
    vec4 open = vec4(clamp(shine + card - 1. + veil, 0., veil), veil);
    if (night > .5) {
      vec3 held = max(shine, 1. - weight);
      open = vec4(shine, max(held.r, max(held.g, held.b)));
    }
    if (met < .01) return open;
    return mix(open, vec4(encode(min(glow + weight*look(p, d, part, fine), 1.)), 1), met);
  }
#endif
  return vec4(encode(neutral(look(p, d, part, fine))), 1);
}
vec4 picture(vec3 ro, vec3 rd) {
  float b = dot(ro - shift, rd), h = b*b - dot(ro - shift, ro - shift) + bound*bound;
  if (h < 0.) return vec4(0);
  h = sqrt(h);
  vec3 o = pose*(ro - shift), d = pose*rd;
  float fine = 2.*zoom/size.y, t = -b - h, far = -b + h;
  // The pixel shows an edge the ray only just misses, then what the ray hits. That soft
  // edge adds a pixel, so the shape itself is drawn half a pixel smaller.
  vec3 edge = vec3(0), last = vec3(0, 1e3, 0);
  vec2 s;
  bool hit = false;
  for (int i = zero; i < 96; i++) {
    s = scene(o + d*t);
    s.x += fine*.5;
    if (s.x < fine*.2) { hit = true; break; }
    if ((s.x > last.y || s.y != last.z) && last.y < fine && edge.y == 0.) edge = vec3(last.x, (1. - last.y/fine)/.8, last.z);
    last = vec3(t, s);
    t += s.x;
    if (t > far) break;
  }
  // A ray that runs out of steps along a surface has found it. A miss would leave a hole.
  if (t < far && s.x < fine*2.) hit = true;
  vec4 sum = vec4(0);
  for (int k = zero; k < 2; k++) {
    vec3 at = k == 0 ? edge : vec3(t, hit ? 1. - edge.y : 0., s.y);
    if (at.y > .01) sum += finish(o + d*at.x, d, at.z, fine)*at.y;
  }
  return sum;
}
/* The shadow on the card behind. Light that reaches the card off the object keeps the
   object's colour. */
vec4 shadowOn(vec3 card, vec2 spot) {
  vec3 p = pose*(card - shift), cut;
  Panel q = shadowPanel();
  vec3 lost = vec3(0);
  // The light is wide, so loose parts blur into one shadow. Its corners show that.
  for (int i = zero; i < 4; i++) {
    vec2 at = vec2(i % 2 == 0 ? -.55 : .55, i < 2 ? -.55 : .55)*q.half_;
    lost += .135*(1. - clear(p, pose*normalize(q.dir + q.u*at.x + q.v*at.y), .3, 3.2, cut));
  }
  for (int i = zero; i < 5; i++) {
    float a = float(i)*TAU/4.;
    vec3 d = pose*(i == 4 ? vec3(0, 0, 1) : normalize(vec3(cos(a), sin(a), .8)));
    float shut = 1. - clear(p, d, .7, 2.6, cut);
    if (shut > .01) lost += .092*shut*(1. - .69*material(cut, scene(cut).y).color);
  }
  vec2 rim = 1. - smoothstep(.5, .98, abs(spot));
  float deep = max(lost.r, max(lost.g, lost.b));
  lost *= deep/(deep + .09)*rim.x*rim.y*shade;
  vec3 left = encode(1. - lost);
  float veil = 1. - min(left.r, min(left.g, left.b));
  return vec4(left - 1. + veil, veil);
}
void main() {
  move(phase);
  shining = shadowOnly;
  vec2 spot = gl_FragCoord.xy/size*2. - 1.;
  vec3 ro = vec3(0, 0, 11), rd = normalize(vec3(spot*zoom, -11));
  pixel = shadowOnly ? shadowOn(ro + rd*(-wall - ro.z)/rd.z, spot) : picture(ro, rd);
}`

/** A WebGL context that draws objects, or null. Browsers that would draw in software
 * are left with the stills unless `software` accepts them. */
export function easel(software = false) {
  // Square from the start: a new canvas is 300 by 150, which cuts small pictures.
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = 1
  const gl = canvas.getContext("webgl2", {
    antialias: false,
    depth: false,
    failIfMajorPerformanceCaveat: !software,
  })
  if (!gl) return null
  const parallel = gl.getExtension("KHR_parallel_shader_compile")
  const programs = new Map()
  const compile = (type, source) => {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    return shader
  }
  return {
    canvas,
    get lost() {
      return gl.isContextLost()
    },
    /** Starts compiling an object, and tells when it can be drawn. Asking a program
     * anything before the browser says it is done would hold the page up. */
    ready(name, scene) {
      let entry = programs.get(name)
      if (!entry) {
        const program = gl.createProgram()
        const shaders = [
          compile(gl.VERTEX_SHADER, vertex),
          compile(gl.FRAGMENT_SHADER, fragment(scene.glsl)),
        ]
        for (const shader of shaders) gl.attachShader(program, shader)
        gl.linkProgram(program)
        entry = { program, shaders, scene, at: null }
        programs.set(name, entry)
      }
      if (entry.at) return true
      if (parallel && !gl.getProgramParameter(entry.program, parallel.COMPLETION_STATUS_KHR))
        return false
      if (!gl.getProgramParameter(entry.program, gl.LINK_STATUS))
        throw new Error(
          `Ornament "${name}": ${gl.getShaderInfoLog(entry.shaders[1]) || gl.getProgramInfoLog(entry.program)}`
        )
      for (const shader of entry.shaders) gl.deleteShader(shader)
      const known = new Map()
      entry.at = (uniform) => {
        if (!known.has(uniform)) known.set(uniform, gl.getUniformLocation(entry.program, uniform))
        return known.get(uniform)
      }
      return true
    },
    /** Draws a picture `size` pixels wide and returns where, for drawImage(). `frame` is
     * how much it shows, in widths of the still. */
    draw(name, { size, at = 0, lean, night = false, shadow = false, frame }) {
      const { program, scene, at: place } = programs.get(name)
      if (canvas.width < size) canvas.width = canvas.height = size
      const { shift, zoom, ...rest } = settings(scene)
      // biome-ignore lint/correctness/useHookAtTopLevel: a WebGL call, not a React hook.
      gl.useProgram(program)
      gl.viewport(0, 0, size, size)
      gl.uniform2f(place("size"), size, size)
      gl.uniform1i(place("shadowOnly"), shadow ? 1 : 0)
      gl.uniform1f(place("zoom"), zoom * (frame ?? (shadow ? SHADE_FRAME : LIVE_FRAME)))
      gl.uniform1f(place("night"), night ? 1 : 0)
      gl.uniform1f(place("phase"), at)
      gl.uniform3fv(place("shift"), shift)
      gl.uniformMatrix3fv(place("pose"), false, pose(scene.tilt, lean))
      for (const [key, value] of Object.entries(rest)) gl.uniform1f(place(key), value)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      return [canvas, 0, canvas.height - size, size, size]
    },
    /** Draws an object for the first time and doesn't wait: drawn() tells when that is done. */
    begin(name) {
      this.draw(name, { size: 32 })
      const mark = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
      gl.flush()
      return mark
    },
    drawn(mark) {
      if (gl.getSyncParameter(mark, gl.SYNC_STATUS) !== gl.SIGNALED) return false
      gl.deleteSync(mark)
      return true
    },
    /** Waits for the drawing to finish and returns how long that took, in milliseconds. */
    time(...drawing) {
      const start = performance.now()
      this.draw(...drawing)
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
      return performance.now() - start
    },
  }
}
