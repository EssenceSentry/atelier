import * as chance from "./families/chance.js"
import * as charts from "./families/charts.js"
import * as data from "./families/data.js"
import * as doing from "./families/doing.js"
import * as general from "./families/general.js"
import * as judging from "./families/judging.js"
import * as learning from "./families/learning.js"
import * as thinking from "./families/thinking.js"
import * as time from "./families/time.js"
import * as together from "./families/together.js"
import * as trust from "./families/trust.js"

/* The objects, by the subject they suit. Each is one signed distance field. Coordinates
   run from about -1 to 1. `tilt` turns the object towards the camera, in degrees. move(t)
   poses it for a moment of its loop, which lasts `every` seconds. `zoom` is half the width
   its picture shows, `shift` moves it to the middle, and `bound` is the ball it stays in.
   src/ornaments.glsl.js has the shapes, colours and materials, and says what the three
   functions owe. piece.js has a shorthand for them. */
export const families = {
  general,
  data,
  chance,
  charts,
  learning,
  judging,
  time,
  thinking,
  doing,
  together,
  trust,
}
export const scenes = Object.assign({}, ...Object.values(families).map((family) => family.scenes))
