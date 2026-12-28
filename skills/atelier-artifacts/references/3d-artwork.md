# 3D artwork

## Start from a ready-made scene

Ten live scenes work by name, and [each has a picture and a line on what it
suits](objects.md):

```js
book.cell({id:"overview", title:"Finding a signal in noise", cover:true, artwork:"waves"})
```

They share one light and finish, follow light and dark, lean toward the pointer, hold
still under reduced motion and come with a matching still for viewers without WebGL.
For most pages, choosing the right one is the better use of your time. Sections take
smaller objects from the same list, which move and lean in the same way.

Compose your own when the subject has a shape of its own and you can look at the
result on screen. Pick a noun and an action from the page first. A price comparison
separates into machined layers. Forecast paths fan out from a shared origin. A
routing system sends beads through branching channels. If swapping the title leaves
the illustration equally plausible, change its silhouette, construction and motion.

## Compose the opening

- Design one recognizable object in negative space near the title. Give it a strong
  still pose, highlights along the edges and one surface detail at close range.
- Keep the art separate from text and controls. `cover: true` gives it its own column
  on wide screens and stacks it below the title on phones. Keep dense screens compact.
- The art can be purely decorative. Keep the real quantities, uncertainty and labels
  in accessible HTML or charts, and avoid implying that arbitrary lengths, angles or
  particle counts are measured. Keep pointer response confined to the object. Never
  add pause, play or replay controls to it, including on hover or focus.

## Write the surface and the finish

`Atelier.artwork(cover.view, {surface, material, parts, rows, cols, poster})` draws a
depth-tested mesh per part with no network or Three.js dependency. `surface` and
`material` are trusted GLSL ES 1.00 strings.

`surface` defines `vec3 surface(float u, float v)`. Both angles run from 0 to 2π, and
it returns a position with the viewer on +Z. Keep it within roughly ±3.6 units in X
and Y through all poses. It has `part` (zero-based float), `phase`, eased `tilt.xy`
and `rot(angle)`.

`material` sets `vec3 color`. Use the studio finish, so the object matches the
page's other pieces and is lit for a light or a dark surface without more work:

| Finish | Result |
|---|---|
| `lacquer(paint)` | Glossy paint with the studio's reflections |
| `matte(paint)` | The same paint with a soft sheen |
| `gold()` | Polished metal, for one small accent |
| `house(t)` | The page's own colours, from indigo at 0 through rose to coral at 1 |

Paints also have names: `INDIGO`, `VIOLET`, `ROSE`, `CORAL`, `NAVY`, `LILAC`, `CREAM`.
A second argument such as `lacquer(paint, .7)` darkens folds and deep parts, which gives
the object its depth. For a finish of your own there are `u`, `v`, `point`, the normal
`n`, the reflection `r`, grazing light `fres`, `part`, `phase`, the highlight
`band(value, center, width)` and `night`, which is 1 on a dark surface.

This example is for acoustics. Replace both strings for a different subject.

```js
Atelier.artwork(cover.view, {
  rows: 320,
  cols: 128,
  surface: `
    vec3 surface(float u, float v) {
      float a = .001 + .4996*v;
      float ripple = .32*sin(12.*a-2.*phase)*sin(a);
      float d = 2.86+ripple+.13*cos(24.*u)*sin(a);
      vec3 p = d*vec3(sin(a)*cos(u),cos(a),sin(a)*sin(u));
      p.yz = rot(-.35+tilt.y)*p.yz;
      p.xy = rot(.52+tilt.x+.1*sin(phase))*p.xy;
      return p;
    }`,
  material: `
    float open = mix(.7, 1., .5+.5*cos(24.*u));
    vec3 color = lacquer(house(smoothstep(-2.6,2.8,point.y)), open);`,
  poster: "" // Embed the captured still here before delivery.
})
```

For a continuous path such as a feedback loop, sweep a profile around
a centerline. Compute a unit tangent from neighboring points, cross it
with a stable nonparallel axis for the first normal and cross those two
for the second. Offset the centerline by `a*cos(v)*normal1 + b*sin(v)*normal2`.
A trefoil centerline is `vec3(sin(u)+2.*sin(2.*u), cos(u)-2.*cos(2.*u), -1.16*sin(3.*u))`.
Use a smaller radius than the tightest bend. For machined parts, revolve
a rounded profile instead. Use `parts` to assemble separate pieces,
offset by `part`, with phase controlling their spacing. The scenes in
`packages/artifacts/src/scenes.js` are short, worked examples of each approach.

In a React app, copy [page-art.js](../assets/page-art.js) and
[page-art.css](../assets/page-art.css), import `createPageArt` as a named export and
pass the project's React namespace. Create the component and scene once outside
render: `const Art = createPageArt(React)`, then `<Art scene={scene} poster={still} />`.
A ready-made scene works there too: copy its entry and the shared shapes from
`packages/artifacts/src/scenes.js`. A native scene in an existing Three.js app can
follow the same composition and lifecycle.

## Capture and check

1. Render a local draft in a WebGL-capable browser with reduced motion for
   the resting pose. In a local Playwright test, wait for the visible
   `.page-art canvas`, then capture the transparent still with
   `await page.locator(".page-art canvas").evaluate(c => c.toDataURL("image/webp", .92))`.
   Embed the returned data URL in the source as `poster` and repack. Regenerate
   it whenever the shape or lighting changes. Keep portable pages offline.
2. Inspect the actual result in both modes, desktop and phone. Verify the
   silhouette, breathing room, mobile scroll, pointer tilt and absence
   of playback controls. Make sure the scene looks good before any movement.
3. Test with WebGL disabled and after context loss. Check the matching
   poster appears with no dead controls. With reduced motion the renderer
   draws a static pose. It suspends offscreen and while hidden, and cleans
   up on unmount. Preserve these behaviors when adapting it.
