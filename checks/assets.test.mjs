import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Box3 } from 'three'
import { height } from '../app/places.js'

const data = readFileSync('public/assets/summer.glb')
const { scene } = await new GLTFLoader().parseAsync(
  data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength),
  '',
)
test('夏日模型可独立载入，每个部件都保留了顶点色和有限坐标', () => {
  assert.ok(gzipSync(data).length < 2.5 * 1024 * 1024)
  let tris = 0
  scene.traverse((o) => {
    if (!o.isMesh) return
    let g = o.geometry
    assert.ok(g.attributes.color && g.attributes.normal, o.name)
    assert.equal(g.attributes.color.count, g.attributes.position.count)
    for (const v of Object.values(g.attributes)) assert.ok(v.array.every(Number.isFinite), o.name)
    tris += g.index.count / 3
  })
  assert.ok(tris < 165000)
})
test('伊泽、麦琪及村庄需要的网格均存在，动作可单独驱动', () => {
  let ids = ['Home', 'Cottage', 'Wheel', 'Bridge', 'Market', 'Fruit', 'Gate', 'Oak'].map(
    (n) => 'hamlet_' + n,
  )
  for (const k of ['iz', 'mq']) {
    const parts = [
      'Skin',
      'SkinFar',
      'LocksFar',
      'Eyes',
      'Blink',
      'Grin',
      'Laugh',
      'Locks',
      'Jacket',
      'Satchel',
      ...(k === 'mq' ? ['Braid', 'Skirt'] : ['Cape']),
    ]
    for (const part of ['Thigh', 'Knee', 'Boot', 'Arm', 'Fore']) parts.push(part + 'L', part + 'R')
    ids.push(...parts.map((n) => k + '_' + n))
  }
  for (const name of ids) assert.ok(scene.getObjectByName(name)?.isMesh, name)
})
test('主桥中心线与行走高度一致，水轮以轴心旋转', () => {
  const get = (k) => scene.getObjectByName('hamlet_' + k).geometry
  const wheel = new Box3().setFromBufferAttribute(get('Wheel').attributes.position)
  assert.ok(Math.abs(wheel.max.x + wheel.min.x) < 0.01 && Math.abs(wheel.max.y + wheel.min.y) < 0.01)
  const p = get('Bridge').attributes.position
  for (let i = 0; i < 19; i++) {
    const z = (i - 9) * 0.24
    let y = -Infinity
    for (let j = 0; j < p.count; j++) {
      if (Math.abs(p.getZ(j) - z) < 0.14 && Math.abs(p.getX(j)) > 1.48) y = Math.max(y, p.getY(j))
    }
    assert.ok(Math.abs(y - height(0, z + 4)) < 0.065, 'z=' + z)
  }
})
