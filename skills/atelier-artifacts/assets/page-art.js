// Call with a stable, authored GLSL surface and material. See references/3d-artwork.md.
function sculpture(canvas, { surface, material, parts = 1, rows = 192, cols = 64 }) {
  const gl = canvas.getContext("webgl", {
    alpha: true,
    antialias: true,
    premultipliedAlpha: true,
    preserveDrawingBuffer: true,
  })
  if (!gl) return null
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
 precision highp float;
 varying vec3 normal,point;
 varying vec2 tex;
 uniform float phase;
 uniform float part;
 float band(float x,float m,float w){float a=(x-m)/w;return exp(-a*a);}
 void main(){
  vec3 n=normalize(normal);
  vec3 view=normalize(vec3(-point.xy*.032,1.));
  float fres=1.-abs(dot(n,view));
  vec3 r=reflect(-view,n);
  float u=tex.x,v=tex.y;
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
      time = gl.getUniformLocation(program, "phase")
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
      const fit = new ResizeObserver(() => obj.draw(t, x, y))
      fit.observe(canvas)
      const watcher = new IntersectionObserver(([e]) => {
        seen = e.isIntersecting
        kick()
      })
      watcher.observe(host)
      const ac = new AbortController(),
        opt = { signal: ac.signal }
      host.addEventListener("pointermove", follow, opt)
      host.addEventListener("pointerleave", reset, opt)
      document.addEventListener("visibilitychange", kick, opt)
      motion.addEventListener("change", kick, opt)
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
