import * as React from "react"
import { createPageArt } from "../../../skills/atelier-artifacts/assets/page-art.js"
import "../../../skills/atelier-artifacts/assets/page-art.css"
import poster from "./previews/palette.webp"

const Art = createPageArt(React)

// A wheel of folded colour swatches. Each leaf has a rounded edge and
// turns a little further than its neighbour as the wheel opens.
const palette = {
  parts: 32,
  rows: 40,
  cols: 26,
  surface: `
 vec3 surface(float u,float v){
   float t = part * .19634954;
   float turn = t + .18*phase;
   float a = .001+v*.49968;
   vec3 q = vec3(cos(a),sin(a)*cos(u),sin(a)*sin(u));
   q /= pow(dot(pow(abs(q),vec3(3.)),pow(abs(q),vec3(3.))),1./6.);
   q*=vec3(1.03,.129,1.13);
   q.yz=rot(.47+.23*sin(3.*t+phase))*q.yz;
   q.xz=rot(.55*sin(2.*t+phase))*q.xz;
   q.x+=2.02;
   q.z+=.52*cos(3.*t+phase);
   q.xy=rot(turn)*q.xy;
   q.yz=rot(-.46+tilt.y+.17*cos(phase))*q.yz;
   q.xz=rot(.31+tilt.x+.17*sin(phase))*q.xz;
   return q;
 }`,
  material: `
   float t=part*.19634954;
   float d=dot(n,normalize(vec3(-.42,.78,.47)))*.5+.5;
   float l=smoothstep(.12,.99,d);
   float hue=cos(t+phase*.12-.8)*.5+.5;
   vec3 base=mix(vec3(.235,.18,.91),vec3(.735,.475,1.),smoothstep(.04,.64,hue));
   base=mix(base,vec3(1.,.395,.17),smoothstep(.55,.98,hue));
   vec3 pearl=mix(vec3(.78,.835,1.),vec3(1.,.89,.64),hue);
   vec3 color=mix(base*.53,base,.45+.55*l);
   color=mix(color,pearl,.74*l);
   float shine=r.y*.74+r.x*.47+point.z*.088;
   color*=.76+.24*smoothstep(-1.7,1.,point.z);
   color+=.43*band(shine,.48,.18)+.21*band(shine,-.43,.075);
   color+=.23*band(shine,.21,.025)+.19*band(r.x,-.75,.09);
   color=mix(color,pearl,.65*pow(fres,3.));
 `,
}

export function Palette() {
  return (
    <div className="catalog-art">
      <Art scene={palette} poster={poster} />
    </div>
  )
}
