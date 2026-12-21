import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { MeshoptDecoder } from 'meshoptimizer/meshopt_decoder_reference.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Group, PerspectiveCamera } from 'three'
import { village } from '../app/land.js'
import { metres, locations, surface } from '../app/places.js'
import { obstacles, route } from '../app/navigation.js'
import { registerGeometry, disposeSummer } from '../app/models.js'
import { discard } from '../app/mesh.js'

test('真实村庄全区域互通，过河必须走桥，郊野与村中心的路线全程可走', async (t) => {
  const data = readFileSync('public/assets/summer.glb')
  const { scene } = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength), '')
  registerGeometry(scene)
  const nav = obstacles(true),
    map = new Group()
  t.after(() => {
    discard(map)
    disposeSummer()
  })
  const tick = village(map, { beds: [], lamps: false }, nav.add)
  assert.equal(map.scale.x, 2)
  assert.equal(surface(0, 8), 0.68)
  assert.ok(nav.free(0, 8) && !nav.free(6, 8) && !nav.free(0, 80.01))
  const loc = [['start', '', '', 0, 10], ...locations('village')]
  assert.equal(loc.length, 12)
  for (const [key, , , x, z] of loc) {
    assert.ok(nav.free(x * metres, z * metres), key)
    for (const [to, , , a, b] of loc) {
      if (key === to) continue
      const path = route(x * metres, z * metres, a * metres, b * metres, nav)
      assert.ok(path.length, key + ' → ' + to)
      for (let i = 1; i < path.length; i++) {
        const [u, v] = path[i - 1],
          [q, r] = path[i]
        for (let j = 1; j < 10; j++)
          assert.ok(
            nav.free(u + ((q - u) * j) / 10, v + ((r - v) * j) / 10),
            key + ' → ' + to + ' ' + [u, v, q, r],
          )
      }
      const [X, Z] = path.at(-1)
      assert.ok(Math.hypot(X - a * metres, Z - b * metres) < 1.1)
    }
  }
  const cam = new PerspectiveCamera(49, 1.75, 0.05, 320)
  cam.position.set(0, 2, 26)
  tick(1, 5, 0.016, false, cam, true)
  const fir = map.getObjectByName('Fir'),
    far = map.getObjectByName('FirFar')
  assert.ok(fir.count > 140 && far.count === 0)
  const total = fir.count
  tick(1, 5, 0.016, false, cam, 'shadow')
  assert.equal(fir.count + far.count, total)
  assert.ok(far.count > total * 0.7)
  tick(2, 5, 0.016, false, cam, false)
  assert.ok(far.count > 0 && far.count + fir.count < total)
  assert.ok(far.geometry.index.count * 3 < fir.geometry.index.count)
})

test('房屋碰撞范围随朝向旋转，室内和室外单位独立', () => {
  for (const out of [true, false]) {
    const nav = obstacles(out)
    nav.add(0, 0, 3, 1, Math.PI / 2)
    const d = out ? 2 : 1
    assert.ok(nav.free(d, 0))
    assert.ok(!nav.free(0, d))
  }
})
