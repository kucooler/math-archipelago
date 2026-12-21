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
window.pose = ({ frame = 'portrait', angle = 0, time = 0.88, activity = '', speed = 0 }) => {
  const close = frame === 'portrait'
  let y = close ? 1.846 : activity === 'sit' ? 0.952 : 1.21
  for (let i = 0; i < 2; i++) {
    let h = actors[i]
    h.root.position.x = (close ? 0.376 : 0.716) * (i ? 1 : -1)
    h.root.position.y = close ? (i ? -0.142 : 0.115) : 0
    h.root.rotation.y = angle + (i ? -0.14 : 0.14)
    for (let j = 0; j < 20; j++) h.animate(time + j * 0.023, 0.023, speed, activity)
  }
  cam.position.set(0, y + (close ? 0 : 0.112), close ? 1.94 : 5.68)
  cam.lookAt(0, y, 0)
  ren.render(scene, cam)
  return ren.info.render
}
window.pose({})
