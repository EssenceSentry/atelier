/* A shorthand for writing an object. It takes the fields of any other, and in place of
   `glsl` its parts:

     globals   constants, functions, and what `move` sets for the rest to read
     move      the body of move(t)
     scene     the body of scene(p), where ADD(distance, part) adds a part to the object
               and LIMIT(distance) shortens a ray's step
     paint     a surface for each part that isn't a plain colour, chosen by `part`

   A part numbered with a letter is painted in its colour: I indigo, V violet, O rose,
   C coral, L lilac, N navy, W cream, G gold, A clear glass and T rose glass. Number
   the others from 20. src/ornaments.glsl.js has the shapes and the timing. */
const letters = "const float I = 0., V = 1., O = 2., C = 3., L = 4., N = 5., W = 6., G = 7."
// Glass costs more to draw, and the renderer looks for it, so only objects with some name it.
const clear = `, A = 8., T = 9.;
Mat swatch(float k) {
  if (k > 7.5) return glass(k < 8.5 ? vec3(.96, .96, 1.) : vec3(1., .80, .78));
  return plain(k);
}`

const hasGlass = (text) => /\b[AT]\b/.test(text.replace(/\/\/.*/g, ""))

export const piece = ({ globals = "", move, scene, paint = "", ...fields }) => ({
  ...fields,
  glsl: `${letters}${hasGlass(`${scene}\n${paint}`) ? clear : ";\nMat swatch(float k) { return plain(k); }"}
${globals.trim()}
void move(float t) {
  ${move.trim()}
}
vec2 scene(vec3 p) {
  vec2 r = vec2(1e3, 0.);
  ${scene.trim()}
  return r;
}
Mat material(vec3 p, float part) {
  ${[paint.trim(), "return swatch(part);"].filter(Boolean).join("\n  ")}
}`,
})
