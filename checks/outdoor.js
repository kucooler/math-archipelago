// Camera repeatability for outdoor art and geometry budget checks.
import * as T from 'three'
import { village } from '../app/land.js'
import { loadSummer, disposeSummer } from '../app/models.js'
import { summerSky } from '../app/summer.js'
import { discard, group } from '../app/mesh.js'
await loadSummer()
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(49, 1.75, 0.05, 320)
scene.fog = new T.FogExp2(0xb4dff7, 0.0073)
const ren = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
ren.setSize(1260, 720)
document.body.append(ren.domElement)
const sky = summerSky(),
  sun = new T.DirectionalLight(0xffecd3, 2.674)
scene.background = new T.Color(0xbbddf4)
scene.add(sky, sun, sun.target, new T.HemisphereLight(0xfffeff, 0xf5dfd4, 1.775))
const house = { beds: [0, 0, 0, 0], lamps: false }
const views = {
  windhill: [-16.22, 7.14, -13.21, -17.29, 8.41, -29.6],
  cedars: [30.8, 4.48, -16.8, 31, 5.38, -23],
  wildflowers: [24.85, 1.24, 27.87, 27, 1.2, 34.7],
  gate: [0.447, 3.136, 17.273, 0.447, 1.985, 9.717],
  creek: [1.1, 1.88, 5.94, 7.42, 1.874, 0.09],
  lane: [-0.23, 1.93, 12.522, -5.84, 1.951, 9.05],
  tree: [0.3, 1.856, 0.62, 0.3, 3.282, -11.87],
  village: [-10, 8.2, 18.25, 1.25, 1.31, -3],
  field: [-7, 2.03, -3.47, -12.44, 1.67, -10.72],
  reverse: [0.447, 1.994, 8, 0.447, 1.67, 10],
}
const map = group(scene),
  blocks = []
let begin = performance.now()
const tick = village(map, house, (...a) => blocks.push(a))
const buildMs = Math.round(performance.now() - begin)
const foliage = map.children.find((m) => m.geometry?.isInstancedBufferGeometry).geometry
const crowns = map.getObjectByName('Crown')
const batches = map.children.filter(
  (m) => m.isInstancedMesh && m !== crowns && !m.name.startsWith('Fir'),
)
window.view = ({ key, low = false, t = 0.61, flow = 5, bake = false }) => {
  let [x, y, z, a, b, c] = views[key]
  cam.position.set(2 * x, 2 * y, 2 * z)
  cam.lookAt(2 * a, 2 * b, 2 * c)
  cam.updateMatrixWorld()
  sky.position.copy(cam.position)
  sun.position.set(72, 128, 56)
  sun.target.position.set(0, 0, 0)
  tick(t, flow, 0.02, low, cam, bake)
  ren.render(scene, cam)
  return {
    ...ren.info.render,
    buildMs,
    ...ren.info.memory,
    plants: foliage.instanceCount,
    crowns: crowns.count,
    structures: batches.reduce((n, m) => n + m.count, 0),
  }
}
window.verify = () => {
  const versions = () =>
    [
      foliage.getAttribute('anchor').data.version,
      crowns.instanceMatrix.version,
      ...batches.map((m) => m.instanceMatrix.version),
    ].join()
  const assert = (v, label) => {
    if (!v) throw new Error(label)
  }
  const gate = window.view({ key: 'gate' })
  const still = versions()
  const dry = window.view({ key: 'gate', t: 4, flow: 0 })
  assert(gate.calls === dry.calls + 1, 'closed gates must stop the flume')
  assert(versions() === still, 'static camera rewrote instance buffers')
  const low = window.view({ key: 'gate', low: true })
  const bake = window.view({ key: 'gate', bake: true })
  const back = window.view({ key: 'reverse' })
  assert(gate.triangles - low.triangles >= 40 * gate.crowns, 'low tier must trim folded leaves')
  assert(low.plants < gate.plants, 'low tier must reduce vegetation submissions')
  assert(batches.length === 4 && bake.structures === 17, 'missing shadow casters')
  assert(
    back.structures < gate.structures && gate.structures < bake.structures,
    'per-instance frustum culling',
  )
  assert(crowns.geometry.userData.bakeCount === 60 && bake.crowns === 251, 'canopy baking proxies')
  assert(gate.crowns > back.crowns && gate.crowns < bake.crowns, 'per-cluster culling')
  const stable = window.view({ key: 'gate' })
  assert(stable.triangles === gate.triangles, 'non-repeatable draw count after rotating')
  const base = versions()
  const beds = [1, 2, 3, 4]
  for (let i = 0; i < 3; i++) {
    tick.garden({ beds, lamps: true })
    const planted = window.view({ key: 'gate' })
    assert(planted.geometries === stable.geometries + 1, 'unexpected garden allocation')
    tick.garden(house)
    const empty = window.view({ key: 'gate' })
    assert(empty.geometries === stable.geometries, 'leaked garden geometry')
  }
  assert(versions() === base, 'garden rebuilt static instances')
  return {
    gate: gate.plants,
    low: low.plants,
    crowns: [gate.crowns, back.crowns, bake.crowns],
    structures: [gate.structures, back.structures, bake.structures],
  }
}
window.disposeView = () => {
  discard(scene)
  disposeSummer()
  const memory = { ...ren.info.memory }
  ren.dispose()
  return memory
}
