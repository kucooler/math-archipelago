import * as T from 'three'
import { loadSummer } from '../app/models.js'
import { hero } from '../app/hero.js'
await loadSummer()
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(27, 1.75, 0.05, 200)
const ren = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
document.body.append(ren.domElement)
ren.setSize(1260, 720)
const sun = new T.DirectionalLight(0xffecd3, 2.674)
sun.position.set(9, 16, 7)
scene.add(sun, new T.HemisphereLight(0xfffeff, 0xf5dfd4, 1.775))
scene.background = new T.Color(0x8cbaba)
let a = hero(scene, 'iz'),
  b = hero(scene, 'mq'),
  actors = [a, b]
window.pose = ({ frame = 'portrait', angle = 0, time = 0.88, activity = '', speed = 0, steps = 20 }) => {
  const close = frame === 'portrait'
  let y = close ? 1.374 : activity === 'sit' ? 0.759 : 0.911
  for (let i = 0; i < 2; i++) {
    let h = actors[i]
    h.root.position.x = (close ? 0.294 : 0.573) * (i ? 1 : -1)
    h.root.position.y = close ? (i ? -0.107 : 0.082) : 0
    h.root.rotation.y = angle + (i ? -0.14 : 0.14)
    for (let j = 0; j < steps; j++)
      h.animate(time + j * 0.023, 0.023, speed, activity, 0, i === 0 ? -1 : 1)
  }
  cam.position.set(0, y + (close ? 0 : 0.112), close ? 1.488 : 4.283)
  cam.lookAt(0, y, 0)
  ren.render(scene, cam)
  return ren.info.render
}
window.pose({})

// Two tracking cameras share a tiled floor so that a sliding shoe is visible.
// Render a deterministic timeline independently of the test host's GPU speed.
window.motion = () => {
  const size = 480,
    h = 540
  cam.aspect = size / h
  cam.updateProjectionMatrix()
  ren.setSize(size * 2, h)
  ren.setScissorTest(true)
  scene.background = new T.Color(0x8cbaba)
  const mat = new T.ShaderMaterial({
    vertexShader: `
      varying vec3 pos;
      void main(){
        pos=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
      }`,
    fragmentShader: `
      varying vec3 pos;
      void main(){
        float haze = smoothstep(4.,9.,length(cameraPosition-pos));
        vec2 uv=abs(fract(pos.xz*2.)-.5);
        float seam = smoothstep(.465,.499,max(uv.x,uv.y));
        vec3 tile=mix(vec3(.544,.713,.685),vec3(.348,.541,.514),seam);
        gl_FragColor=vec4(mix(tile,vec3(.262,.491,.491),haze),1.);
        #include <colorspace_fragment>
      }`,
  })
  const floor = new T.Mesh(new T.PlaneGeometry(100, 100), mat)
  floor.rotation.x = -Math.PI / 2
  scene.add(floor)
  let distance = 0
  for (const a of actors) {
    a.root.position.set(0, 0, 0)
    a.root.rotation.y = 0
  }
  window.motionFrame = ({ frame, fps }) => {
    const t = frame / fps,
      dt = 1 / fps
    const ramp = (a, b) => T.MathUtils.smoothstep(t, a, b)
    const speed = (1.86 * ramp(0.15, 0.52) + 2.38 * ramp(2.22, 2.62)) * (1 - ramp(5.36, 5.83))
    distance += dt * speed
    const angle = 0.18 + 1.36 * ramp(0.05, 1.94) + 1.22 * ramp(2.55, 4.18) - 2.76 * ramp(4.22, 6.27)
    cam.position.set(-4.2 * Math.sin(angle), 1.32, distance + 4.2 * Math.cos(angle))
    cam.lookAt(0, 0.871, distance)
    for (let i = 0; i < 2; i++) {
      const a = actors[i]
      actors[1 - i].root.visible = false
      a.root.visible = true
      a.root.position.z = distance
      a.animate(t, dt, speed, t > 6.1 ? 'hi' : '', 0, i === 0 ? -1 : 1)
      ren.setViewport(i * size, 0, size, h)
      ren.setScissor(i * size, 0, size, h)
      ren.render(scene, cam)
    }
    return ren.domElement.toDataURL('image/jpeg', 0.946).split(',')[1]
  }
}
