// The studio every scene is lit in: a pale room, or a dark one at night, with a key
// panel, a side light and a top light. A material sets its color with lacquer(paint),
// matte(paint) or gold(), and house(0..1) runs through the cover's colours.
const studio = `
 uniform float night;
 vec3 N,V,R,Rx,Ry;
 const vec3 INDIGO=vec3(.38,.36,.98),VIOLET=vec3(.62,.44,.98),ROSE=vec3(.97,.48,.64),CORAL=vec3(1.,.47,.33);
 const vec3 NAVY=vec3(.19,.20,.52),LILAC=vec3(.86,.84,1.),CREAM=vec3(1.,.95,.91);
 vec3 house(float t){
  t=clamp(t,0.,1.);
  vec3 c=mix(INDIGO,VIOLET,smoothstep(0.,.42,t));
  c=mix(c,ROSE,smoothstep(.42,.74,t));
  return mix(c,CORAL,smoothstep(.74,1.,t));
 }
 // A panel's light, averaged over the pixel. A reflection thinner than a pixel, as on
 // the edge of a thin rod, then grows faint there. Sampled, it breaks into dots.
 float softbox(vec3 d,vec3 to,vec2 size){
  to=normalize(to);
  float t=dot(d,to);
  if(t<=0.)return 0.;
  vec3 a=normalize(cross(vec3(0.,1.,.001),to)),b=cross(to,a);
  vec2 q=abs(vec2(dot(d,a),dot(d,b)))/t/size;
  vec2 h=max(.8*(abs(vec2(dot(Rx,a),dot(Rx,b)))+abs(vec2(dot(Ry,a),dot(Ry,b))))/t/size,.14);
  vec2 s=clamp((min(q+h,.86)-max(q-h,-.86))/(2.*h),0.,1.);
  return s.x*s.y;
 }
 vec3 room(vec3 d){
  float up=smoothstep(-.7,.8,d.y);
  vec3 warm=vec3(.95,.42,.30)*smoothstep(.1,1.,dot(d,normalize(vec3(.7,-.55,.45))));
  vec3 cool=vec3(.35,.32,.95)*smoothstep(.1,1.,dot(d,normalize(vec3(-.9,-.35,.2))));
  vec3 day=mix(vec3(.52,.50,.72),vec3(1.,1.,1.06),up)+warm*.30+cool*.24;
  vec3 dusk=mix(vec3(.24,.21,.43),vec3(.80,.78,1.06),up)+warm*.36+cool*.36;
  float back=smoothstep(-.05,-.4,d.z);
  return mix(mix(day,vec3(1.1),back),mix(dusk,vec3(.19,.18,.34),back),night);
 }
 vec3 panels(vec3 d){
  return softbox(d,vec3(-.62,.82,.66),vec2(.46,.36))*vec3(13.,12.7,12.3)
   +softbox(d,mix(vec3(.98,.12,.30),vec3(1.,-.10,-.22),night),vec2(.13,.62))*mix(vec3(8.,6.8,6.3),vec3(12.,7.6,7.),night)
   +softbox(d,mix(vec3(.15,.98,-.35),vec3(-.80,.55,-.55),night),mix(vec2(.75,.16),vec2(.22,.6),night))*mix(vec3(6.7,6.9,8.),vec3(7.,6.8,11.),night);
 }
 vec3 mirror(vec3 d){return room(d)+panels(d);}
 vec3 develop(vec3 c){
  c*=.66;
  float peak=max(c.r,max(c.g,c.b)),start=.72;
  if(peak>start){float top=1.-(1.-start)*(1.-start)/(peak+1.-2.*start);c=mix(c*top/peak,vec3(top),1.-1./(.15*(peak-top)+1.));}
  return pow(max(c,0.),vec3(1./2.2));
 }
 vec3 coat(vec3 paint,float shine,float open){
  vec3 key=normalize(vec3(-.62,.82,.66));
  vec3 light=room(N)*.72+vec3(1.62,1.58,1.52)*max(dot(N,key),0.)+vec3(.62,.5,.46)*max(dot(N,normalize(vec3(.98,.12,.30))),0.);
  float f=.045+.955*pow(1.-max(dot(N,V),0.),5.);
  return develop((pow(paint,vec3(2.2))*light*(1.-f)+mirror(R)*f*shine)*open);
 }
 vec3 lacquer(vec3 paint){return coat(paint,1.,1.);}
 vec3 lacquer(vec3 paint,float open){return coat(paint,1.,open);}
 vec3 matte(vec3 paint){return coat(paint,.35,1.);}
 vec3 matte(vec3 paint,float open){return coat(paint,.35,open);}
 // Metal shows nothing but what is around it, and an even room leaves it looking like
 // wax. It gets a dark floor, a bright horizon and a sky that dims overhead.
 vec3 gold(){
  float f=pow(1.-max(dot(N,V),0.),5.),y=R.y-.2*R.x;
  vec3 ground=mix(vec3(.17,.085,.055),vec3(.86,.56,.38),smoothstep(-1.05,.05,y));
  vec3 sky=mix(vec3(1.42,1.32,1.24),vec3(.80,.66,.56),smoothstep(.1,1.05,y));
  vec3 around=mix(ground,sky,smoothstep(-.3,.24,y))*mix(1.,.84,night);
  return develop((around+panels(R))*mix(pow(vec3(1.,.82,.45),vec3(2.2)),vec3(1.),f)*1.2);
 }
`

// Call with a stable, authored GLSL surface and material. See references/3d-artwork.md.
export function sculpture(canvas, { surface, material, parts = 1, rows = 192, cols = 64 }) {
  const gl = canvas.getContext("webgl", {
    alpha: true,
    antialias: true,
    premultipliedAlpha: true,
    preserveDrawingBuffer: true,
  })
  if (!gl) return null
  gl.getExtension("OES_standard_derivatives")
  const program = gl.createProgram()
  try {
    function shader(type, source) {
      const s = gl.createShader(type)
      gl.shaderSource(s, source)
      gl.compileShader(s)
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s))
      gl.attachShader(program, s)
      gl.deleteShader(s)
    }
    shader(
      gl.VERTEX_SHADER,
      `
 precision highp float;
 attribute vec2 uv;
 uniform float part;
 uniform vec2 tilt;
 uniform float phase;
 varying vec3 normal,point;
 varying vec2 tex;
 mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
 ${surface}
 void main(){
  vec3 p = surface(uv.x,uv.y);
  vec3 du = surface(uv.x+.001,uv.y)-p;
  vec3 dv = surface(uv.x,uv.y+.001)-p;
  normal=normalize(cross(du,dv));
  point=p;
  tex=uv;
  gl_Position=vec4(point.xy*.232,-point.z*.16,1.-point.z*.032);
 }`
    )
    shader(
      gl.FRAGMENT_SHADER,
      `
#ifdef GL_OES_standard_derivatives
#extension GL_OES_standard_derivatives:enable
#endif
 precision highp float;
 varying vec3 normal,point;
 varying vec2 tex;
 uniform float phase;
 uniform float part;
 ${studio}
 float band(float x,float m,float w){float a=(x-m)/w;return exp(-a*a);}
 void main(){
  vec3 n=normalize(normal);
  vec3 view=normalize(vec3(-point.xy*.032,1.));
  float fres=1.-abs(dot(n,view));
  vec3 r=reflect(-view,n);
  float u=tex.x,v=tex.y;
  N=faceforward(n,-view,n);V=view;R=r;Rx=Ry=vec3(0.);
#ifdef GL_OES_standard_derivatives
  Rx=dFdx(r);Ry=dFdy(r);
#endif
  ${material}
  gl_FragColor=vec4(color,1.);
 }`
    )
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
    gl.useProgram(program)
    const data = [],
      tau = Math.PI * 2
    // Degenerate connectors keep separate strips from bridging open surfaces.
    for (let i = 0; i < rows; i++) {
      const u = (i * tau) / rows,
        next = ((i + 1) * tau) / rows
      if (i) data.push(u, tau, u, 0)
      for (let j = 0; j <= cols; j++) data.push(u, (j * tau) / cols, next, (j * tau) / cols)
    }
    const part = gl.getUniformLocation(program, "part")
    const buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW)
    const attr = gl.getAttribLocation(program, "uv")
    gl.enableVertexAttribArray(attr)
    gl.vertexAttribPointer(attr, 2, gl.FLOAT, false, 0, 0)
    const tilt = gl.getUniformLocation(program, "tilt"),
      time = gl.getUniformLocation(program, "phase"),
      night = gl.getUniformLocation(program, "night")
    gl.enable(gl.DEPTH_TEST)
    return {
      draw(t, x, y) {
        const size = Math.min(1100, Math.round(canvas.clientWidth * 2))
        if (canvas.width !== size) {
          canvas.width = canvas.height = size
          gl.viewport(0, 0, size, size)
        }
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
        gl.uniform2f(tilt, x, y)
        gl.uniform1f(time, t)
        gl.uniform1f(night, isNight(canvas) ? 1 : 0)
        for (let i = 0; i < parts; i++) {
          gl.uniform1f(part, i)
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, data.length / 2)
        }
      },
      destroy() {
        gl.deleteBuffer(buffer)
        gl.useProgram(null)
        gl.deleteProgram(program)
      },
    }
  } catch (error) {
    gl.deleteProgram(program)
    console.warn("3D artwork unavailable", error)
    return null
  }
}

/** Whether art here is lit for a dark surface: a dark page or a night section. */
export const isNight = (node) => {
  const mode = document.documentElement.dataset.theme
  if (node.closest('[data-tone="night"]') || mode === "dark") return true
  return mode !== "light" && matchMedia("(prefers-color-scheme: dark)").matches
}

// Works with Atelier.React in a notebook or an imported React namespace in an app.
export function createPageArt(React) {
  const { createElement: h, useState, useEffect, useRef } = React
  return function PageArt({ scene, poster }) {
    const motion = matchMedia("(prefers-reduced-motion: reduce)")
    const ref = useRef(null),
      [live, setLive] = useState(false)
    useEffect(() => {
      const canvas = ref.current,
        host = canvas.parentElement
      setLive(false)
      const obj = sculpture(canvas, scene)
      if (!obj) return
      let raf = 0,
        seen = false,
        then = 0,
        t = 0,
        x = 0,
        y = 0,
        dx = 0,
        dy = 0
      const follow = (e) => {
        if (e.pointerType === "touch") return
        const r = host.getBoundingClientRect()
        dx = ((e.clientX - r.left) / r.width - 0.5) * 0.52
        dy = ((e.clientY - r.top) / r.height - 0.5) * 0.48
      }
      const reset = () => {
        dx = dy = 0
      }
      const draw = (now) => {
        if (!seen || document.hidden || motion.matches) {
          raf = 0
          return
        }
        if (now - then >= 32) {
          t += Math.min(60, now - then) * 0.00039
          then = now
          x += (dx - x) * 0.09
          y += (dy - y) * 0.09
          obj.draw(t, x, y)
        }
        raf = requestAnimationFrame(draw)
      }
      const kick = () => {
        if (!raf) raf = requestAnimationFrame(draw)
      }
      const redraw = () => obj.draw(t, x, y)
      const fit = new ResizeObserver(redraw)
      fit.observe(canvas)
      const mode = new MutationObserver(redraw)
      mode.observe(document.documentElement, { attributeFilter: ["data-theme"] })
      // After a jump down the page several reports arrive at once, and the last one is true.
      const watcher = new IntersectionObserver((entries) => {
        seen = entries.at(-1).isIntersecting
        kick()
      })
      watcher.observe(host)
      const ac = new AbortController(),
        opt = { signal: ac.signal }
      host.addEventListener("pointermove", follow, opt)
      host.addEventListener("pointerleave", reset, opt)
      document.addEventListener("visibilitychange", kick, opt)
      motion.addEventListener("change", kick, opt)
      matchMedia("(prefers-color-scheme: dark)").addEventListener("change", redraw, opt)
      canvas.addEventListener(
        "webglcontextlost",
        () => {
          seen = false
          dispose()
          setLive(false)
        },
        opt
      )
      obj.draw(0, 0, 0)
      setLive(true)
      function dispose() {
        ac.abort()
        fit.disconnect()
        mode.disconnect()
        watcher.disconnect()
        cancelAnimationFrame(raf)
        obj.destroy()
      }
      return dispose
    }, [scene])

    return h(
      "div",
      { className: "page-art" },
      !live && poster && h("img", { alt: "", src: poster }),
      h("canvas", { ref, "aria-hidden": true, style: { visibility: live ? "visible" : "hidden" } })
    )
  }
}
