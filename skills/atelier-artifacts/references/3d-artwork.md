# Build a subject-specific 3D illustration

Pick a noun and an action from the page before writing the scene. A price
comparison separates into machined layers. A signal resonates through a
pleated shell. Forecast paths fan out from a shared origin. A routing
system can send beads through branching channels. Choose the idea anew.
If swapping the title leaves the illustration equally plausible on the
last page, change its silhouette, construction and motion.

## Compose the opening

- Design one recognizable object in negative space near the title. Give it
  a strong still pose, highlights along the edges, one surface detail at
  close range and a soft contact shadow. Echo a small detail in the page
  mark. Pick material colors that work against both theme surfaces.
- Keep the art separate from text and controls. A 45% column with a square
  canvas works on wide screens. Stack below the opening on phones. Reserve
  space before drawing. Keep dense screens compact.
- The art can be purely decorative. Keep the real quantities, uncertainty
  and labels in accessible HTML or charts. Avoid implying that arbitrary
  lengths, angles or particle counts are measured. Keep pointer response
  confined to the object. Never add pause, play or replay controls to
  decorative artwork, including on hover or focus.

## Reuse the renderer and design the surface

Copy [page-art.js](../assets/page-art.js) and [page-art.css](../assets/page-art.css)
into the recipe's JS and CSS entries before packing. Remove the single
`export` keyword for a plain-script recipe. In React apps import
`createPageArt` as a named export and pass the project's React namespace.
Create the component and scene once outside render. This helper has no
network or Three.js dependency. A native scene in an existing Three.js
app can follow the same composition and lifecycle.

The helper draws a depth-tested UV mesh per part. Both angles run from
0 to 2π. Supply trusted GLSL ES 1.00 strings. The vertex function returns
a position with the viewer on +Z. Keep it within roughly ±3.6 units in X
and Y through all poses. It has `part` (zero-based float), `phase`, eased
`tilt.xy` and `rot(angle)`. The fragment code sets `vec3 color`. It has
angles `u,v`, `point`, normal `n`, reflection `r`, grazing term `fres`,
`part`, `phase` and Gaussian highlight `band(value, center, width)`.

This example is for acoustics. Replace both strings for a different subject.

```js
const Art = createPageArt(Atelier.React)
const sound = {
  surface: `
    vec3 surface(float u, float v) {
      float a = .001 + .4996*v;
      float ripple = .32*sin(12.*a-2.*phase)*sin(a);
      float d = 2.93+ripple+.13*cos(24.*u)*sin(a);
      vec3 p = d*vec3(sin(a)*cos(u),cos(a),sin(a)*sin(u));
      p.yz = rot(-.35+tilt.y)*p.yz;
      p.xy = rot(.52+tilt.x+.1*sin(phase))*p.xy;
      return p;
    }`,
  material: `
    float light = .5+.5*dot(n,normalize(vec3(-.4,.7,.6)));
    vec3 color = mix(vec3(.13,.07,.52),vec3(.67,.55,1.),light);
    color = mix(color,vec3(1.,.65,.42),smoothstep(.2,2.8,point.y));
    color += .49*band(r.y+.35*r.x,.43,.13)+.34*pow(fres,3.);
    color += .035*cos(v*180.);
  `
}
const poster = "" // Embed the captured still here before delivery.
const art = Atelier.React.createElement(Art, {scene: sound, poster})
// Return art beside the title in a composition render callback.
```

For a continuous path such as a feedback loop, sweep a profile around
a centerline. Compute a unit tangent from neighboring points, cross it
with a stable nonparallel axis for the first normal and cross those two
for the second. Offset the centerline by `a*cos(v)*normal1 + b*sin(v)*normal2`.
A trefoil centerline is `vec3(sin(u)+2.*sin(2.*u), cos(u)-2.*cos(2.*u), -1.16*sin(3.*u))`.
Use a smaller radius than the tightest bend. For machined parts, revolve
a rounded profile instead. Use `parts` to assemble separate pieces,
offset by `part`, with phase controlling their spacing. Combine broad
reflections with a narrow specular band and a subtle groove frequency
tied to UVs so detail moves with the material.

## Capture and check

1. Render a local draft in a WebGL-capable browser with reduced motion for
   the resting pose. In a local Playwright test, wait for the visible
   `.page-art canvas`, then capture the transparent still with
   `await page.locator(".page-art canvas").evaluate(c => c.toDataURL("image/webp", .92))`.
   Embed the returned data URL in the source as `poster` and repack. Regenerate
   it whenever the shape or lighting changes. Keep portable pages offline.
2. Inspect the actual result in both themes, desktop and phone. Verify the
   silhouette, breathing room, mobile scroll, pointer tilt and absence
   of playback controls. Make sure the scene looks good before any movement.
3. Test with WebGL disabled and after context loss. Check the matching
   poster appears with no dead controls. With reduced motion the renderer
   draws a static pose. It suspends offscreen and while hidden, and cleans
   up on unmount. Preserve these behaviors when adapting it.
