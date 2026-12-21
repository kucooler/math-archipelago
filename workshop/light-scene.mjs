import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
// Build the actual Three.js village headlessly, including every placement.
import { readFileSync, writeFileSync } from 'node:fs'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import * as T from 'three'
import { registerGeometry } from '../app/models.js'
import { village } from '../app/land.js'
const glb = readFileSync('public/assets/summer.glb')
registerGeometry(
  (
    await new GLTFLoader()
      .setMeshoptDecoder(MeshoptDecoder)
      .parseAsync(glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.length), '')
  ).scene,
)
const map = new T.Group()
const tick = village(map, { beds: [], lamps: false }, () => {})
tick(0, 5, 0, false, new T.PerspectiveCamera(), true)
// Light field coordinates match the map grid, prior to the metres transform.
map.scale.setScalar(1)
map.updateMatrixWorld()
const records = [],
  p = new T.Vector3(),
  m = new T.Matrix4(),
  c = new T.Color()
map.traverse((o) => {
  if (!o.isMesh) return
  const canopy = o.name === 'Crown'
  const g = o.geometry,
    pAttr = g.attributes.position,
    paint = g.attributes.color
  // Only opaque static surfaces. Omit water, sky, particles and the moving wheel.
  if (['Wheel', 'Sails'].includes(o.name) || (!o.material.isMeshLambertMaterial && !canopy)) return
  const ground = !paint && !canopy
  for (let i = 0; i < (o.isInstancedMesh ? o.count : 1); i++) {
    if (o.isInstancedMesh) {
      o.getMatrixAt(i, m)
      m.premultiply(o.matrixWorld)
    } else m.copy(o.matrixWorld)
    for (let j = 0; j < (g.userData.bakeCount ?? g.index.count); j += 3) {
      c.setRGB(0, 0, 0)
      for (let q = j; q < j + 3; q++) {
        const ix = g.index.getX(q)
        p.fromBufferAttribute(pAttr, ix).applyMatrix4(m)
        records.push(p.x, p.y, p.z)
        if (paint) c.add(new T.Color().fromBufferAttribute(paint, ix))
      }
      c.multiplyScalar(1 / 3)
      if (canopy) c.setRGB(0.175, 0.432, 0.046)
      if (ground) c.setRGB(0.37, 0.48, 0.11)
      records.push(c.r, c.g, c.b, ground ? 1 : canopy ? 2 : 0)
    }
  }
})
writeFileSync('.run/village.f32', new Uint8Array(new Float32Array(records).buffer))
console.log(records.length / 13, 'static triangles')
