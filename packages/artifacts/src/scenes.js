/* Ready-made live 3D scenes for a cover: artwork(view, "layers"). Each is one
   silhouette with one slow movement, in the same light and finish as the small
   objects. The packer embeds a scene's still for viewers without WebGL.
   A surface maps two angles to a point, with x and y within about 3.4. */
const shapes = `
 const float TAU=6.2831853;
 vec3 orb(float u,float v){float a=.004+v*.49873;return vec3(sin(a)*cos(u),cos(a),sin(a)*sin(u));}
 vec3 block(float u,float v,float k){vec3 q=orb(u,v);return q/pow(dot(pow(abs(q),vec3(k)),vec3(1.)),1./k);}
 // How far along a rod a step is, and how thick the rod is there. A seventh of the
 // steps go to each end, where a rounded tip needs them.
 vec2 rod(float t,float start,float end){
  const float TURN=7.*1.5707963;
  if(t<1./7.)return vec2(start*(1.-cos(t*TURN)),max(sin(t*TURN),.012));
  if(t>6./7.)return vec2(1.-end*(1.-cos((1.-t)*TURN)),max(sin((1.-t)*TURN),.012));
  return vec2(mix(start,1.-end,(7.*t-1.)/5.),1.);
 }
 vec3 ring(float u,float v,float wide,float thick){return vec3((wide+thick*cos(v))*cos(u),(wide+thick*cos(v))*sin(u),thick*sin(v));}
 vec3 pose(vec3 p,float x,float y){p.xz=rot(y+tilt.x)*p.xz;p.yz=rot(x-tilt.y)*p.yz;return p;}
`
export const scenes = {
  paths: {
    about:
      "Seven rods that bend upward with a gold bead rolling along them: forecasts, a rising curve, a trade-off that turns",
    parts: 8,
    surface: `
 float bend(float x,float k){return -1.35+.56*log(1.+exp((x-.35-.1*k)*3.2));}
 vec3 surface(float u,float v){
  vec3 p;
  if(part>6.5){
   float x=-.75+1.75*sin(phase*.9);
   float s=.56*3.2/(1.+exp(-(x-.35)*3.2));
   p=vec3(x,bend(x,0.),0.)+normalize(vec3(-s,1.,0.))*.5+.38*orb(u,v);
  }else{
   vec2 at=rod(u/TAU,.04,.02);
   float k=part-3.,x=-2.75+5.2*at.x,cap=at.y;
   vec3 up=normalize(vec3(-.56*3.2/(1.+exp(-(x-.35-.1*k)*3.2)),1.,0.));
   p=vec3(x,bend(x,k)+.05*sin(phase*1.2+k*.9),k*.58)+cap*(.1*cos(v)*up+.235*sin(v)*vec3(0.,0.,1.));
  }
  return pose(1.02*(p+vec3(.1,-.02,0.)),.42,-.5);
 }`,
    material: `
  vec3 color=part>6.5?gold():lacquer(house(smoothstep(.26,.88,u/6.2831853)));`,
  },
  layers: {
    about: "Rounded plates that part and close under a gold bead: a breakdown, tiers, a stack",
    parts: 7,
    rows: 96,
    surface: `
 vec3 surface(float u,float v){
  float open=.6+.1*sin(phase);
  vec3 p;
  if(part>5.5)p=.36*orb(u,v)+vec3(0.,3.*open+.12,0.);
  else{
   p=block(u,v,5.)*vec3(1.72-.05*part,.21,1.72-.05*part);
   p.xz=rot(.24*part+.2*sin(phase*.8+part*.55))*p.xz;
   p.y+=(part-2.5)*open;
  }
  return pose(p*1.24+vec3(0.,-.2,0.),.5,.36+.18*sin(phase*.5));
 }`,
    material: `
  float open=mix(.72,1.,smoothstep(-.2,.16,n.y*sign(dot(n,view))));
  vec3 color=part>5.5?gold():part<.5?lacquer(NAVY,open):part<1.5?lacquer(INDIGO,open):part<2.5?matte(LILAC,open):part<3.5?lacquer(VIOLET,open):part<4.5?lacquer(ROSE,open):lacquer(CORAL,open);`,
  },
  towers: {
    about: "A field of pillars rising and falling in turn: amounts, markets, a comparison",
    parts: 26,
    rows: 64,
    cols: 40,
    surface: `
 float tall(vec2 at){return .42+1.5*exp(-.42*dot(at-vec2(.8,-.7),at-vec2(.8,-.7)))+.3*sin(phase*1.6+at.x*1.1+at.y*.8);}
 vec3 surface(float u,float v){
  vec2 at=vec2(mod(part,5.)-2.,floor(part/5.)-2.);
  vec3 p;
  if(part>24.5){at=vec2(-1.,1.);p=.33*orb(u,v)+vec3(0.,2.*tall(at)+.3,0.);}
  else{float h=tall(at);p=block(u,v,6.)*vec3(.39,h,.39)+vec3(0.,h,0.);}
  p.xz+=at*.88;
  return pose((p+vec3(0.,-1.2,0.))*1.17,.62,.72);
 }`,
    material: `
  vec2 at=vec2(mod(part,5.)-2.,floor(part/5.)-2.);
  float rise=exp(-.42*dot(at-vec2(.8,-.7),at-vec2(.8,-.7)));
  float open=mix(.6,1.,smoothstep(-2.4,.6,point.y));
  vec3 color=part>24.5?gold():rise<.16?matte(LILAC,open):lacquer(house(.08+.95*rise),open);`,
  },
  knot: {
    about:
      "A closed knot with a gold ring sliding along it: a feedback loop, dependencies, one connected system",
    parts: 2,
    rows: 320,
    cols: 56,
    surface: `
 vec3 path(float t){return vec3(sin(t)+2.*sin(2.*t),cos(t)-2.*cos(2.*t),-1.16*sin(3.*t));}
 vec3 surface(float u,float v){
  float t=part>.5?phase*.8:u;
  vec3 c=path(t),d=normalize(path(t+.01)-path(t-.01));
  vec3 a=normalize(cross(d,vec3(.13,.21,1.))),b=cross(d,a);
  vec3 p;
  if(part>.5)p=c+(.66+.15*cos(v))*(a*cos(u)+b*sin(u))+.2*sin(v)*d;
  else p=c+.5*(a*cos(v)+b*sin(v));
  return pose(p*.94,.16*sin(phase*.6),.24*sin(phase*.45));
 }`,
    material: `
  float open=mix(.66,1.,smoothstep(-1.4,.9,point.z));
  vec3 color=part>.5?gold():lacquer(house(.5-.5*cos(u*1.)),open);`,
  },
  gyro: {
    about: "Three rings turning around a gold core: balance, moving parts, uncertainty",
    parts: 4,
    rows: 224,
    cols: 40,
    surface: `
 vec3 surface(float u,float v){
  vec3 p;
  if(part<.5)p=.72*orb(u,v);
  else{
   float k=part-1.;
   p=ring(u,v,3.05-.82*k,.25);
   p.yz=rot(.5+phase*(.62+.2*k)+k*1.1)*p.yz;
   p.xz=rot(phase*(.44-.16*k)+k*.9)*p.xz;
  }
  return pose(p,.28,.3);
 }`,
    material: `
  vec3 color=part<.5?gold():part<1.5?lacquer(INDIGO):part<2.5?matte(LILAC):lacquer(CORAL);`,
  },
  waves: {
    about: "Parallel strands that carry a slow wave: signals, seasons, repeated measures",
    parts: 13,
    rows: 200,
    cols: 32,
    surface: `
 vec3 surface(float u,float v){
  vec2 at=rod(u/TAU,.02,.02);
  float k=part-6.,x=-3.05+6.1*at.x,cap=at.y;
  float y=.72*sin(x*1.25+phase*1.5+k*.34)*(.5+.5*cos(k*.36))+.2*sin(x*2.3-phase+k*.2);
  vec3 p=vec3(x,y,k*.4)+cap*.15*vec3(0.,cos(v),sin(v));
  return pose(p,.62,-.42);
 }`,
    material: `
  float open=mix(.68,1.,smoothstep(-1.1,.7,point.y));
  vec3 color=lacquer(house(u/6.2831853*.72+abs(part-6.)*.045),open);`,
  },
  bloom: {
    about: "Petals opening around a gold centre: growth, parts of a whole, a good result",
    parts: 25,
    rows: 72,
    cols: 40,
    surface: `
 vec3 surface(float u,float v){
  if(part>23.5)return pose(.56*orb(u,v)+vec3(0.,.44,0.),1.02,.2*sin(phase*.5));
  float tier=floor(part/8.),t=(mod(part,8.)+.5*mod(tier,2.))*TAU/8.;
  float open=.06+.38*tier+.13*sin(phase+tier*.8);
  // Inner petals are slimmer, or they would cut through each other as they close.
  vec3 p=orb(u,v)*vec3(.62-.13*tier,.1,1.12-.17*tier);
  p.z+=1.18-.18*tier;
  p.y+=.16*p.z*p.z*(1.-.2*tier);
  p.yz=rot(-open)*p.yz;
  p.xz=rot(t+phase*.12)*p.xz;
  p.y+=.1*tier-.5;
  return pose(p*1.42,1.02,.2*sin(phase*.5));
 }`,
    material: `
  float tier=floor(part/8.);
  float out_=smoothstep(.4,3.,length(point.xy));
  vec3 color=part>23.5?gold():lacquer(tier<.5?mix(INDIGO,VIOLET,out_):tier<1.5?mix(VIOLET,ROSE,out_):mix(ROSE,CORAL,out_),mix(.66,1.,out_));`,
  },
  steps: {
    about: "A spiral stair with a gold bead on its way up: a process, progress, stages",
    parts: 21,
    rows: 64,
    cols: 36,
    surface: `
 vec3 surface(float u,float v){
  float k=part>19.5?mod(phase*2.2,20.):part;
  float t=-k*.4+phase*.14,y=(k-9.5)*.27;
  vec3 p;
  if(part>19.5){
   float hop=fract(k),go=floor(k)+smoothstep(0.,1.,hop);
   // It shrinks away past the last step and grows back at the first.
   p=.32*smoothstep(0.,.5,k)*(1.-smoothstep(19.,19.6,k))*orb(u,v)+vec3(1.95,.45+2.*hop*(1.-hop),0.);
   t=-go*.4+phase*.14;
   y=(go-9.5)*.27;
  }else p=block(u,v,6.)*vec3(1.12,.12,.44)+vec3(1.5,0.,0.);
  p.xz=rot(t)*p.xz;
  p.y+=y;
  return pose(p,.42,.2);
 }`,
    material: `
  float open=mix(.62,1.,smoothstep(-2.,1.2,point.z));
  vec3 color=part>19.5?gold():lacquer(house(part/19.),open);`,
  },
  swatches: {
    about: "A wheel of folding leaves: options, scenarios, variants of one idea",
    parts: 32,
    rows: 40,
    cols: 26,
    surface: `
 vec3 surface(float u,float v){
  float t=part*TAU/32.;
  vec3 q=block(u,v,3.)*vec3(1.03,.129,1.13);
  q.yz=rot(.47+.23*sin(3.*t+phase))*q.yz;
  q.xz=rot(.55*sin(2.*t+phase))*q.xz;
  q.x+=2.02;
  q.z+=.52*cos(3.*t+phase);
  q.xy=rot(t+.18*phase)*q.xy;
  return pose(q,-.46+.17*cos(phase),.31+.17*sin(phase));
 }`,
    material: `
  float t=part*.19634954;
  float open=mix(.6,1.,smoothstep(-1.7,1.1,point.z));
  vec3 color=lacquer(house(.5+.5*cos(t+phase*.12-.8)),open);`,
  },
  ripples: {
    about: "Rings that rise and fall around a gold bead: reach, response, an effect that spreads",
    parts: 10,
    rows: 200,
    cols: 32,
    surface: `
 float lift(float k){return .5*sin(phase*2.2-k*.82)*(1.-.05*k);}
 vec3 surface(float u,float v){
  vec3 p=part<.5?.46*orb(u,v)+vec3(0.,lift(0.)+.3,0.):ring(u,v,.36+.325*part,.135).xzy+vec3(0.,lift(part),0.);
  return pose(p,.66,.2*sin(phase*.5));
 }`,
    material: `
  float open=mix(.7,1.,smoothstep(-1.4,.9,point.y));
  vec3 color=part<.5?gold():lacquer(house(1.08-part/9.),open);`,
  },
}
for (const scene of Object.values(scenes)) scene.surface = shapes + scene.surface
