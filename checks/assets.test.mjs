import { MeshoptDecoder } from 'meshoptimizer/meshopt_decoder_reference.js'
import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Box3, Group, Vector3 } from 'three'
import { hero } from '../app/hero.js'
import { registerGeometry, disposeSummer } from '../app/models.js'
import { height } from '../app/places.js'

const data = readFileSync('public/assets/summer.glb')
const { scene } = await new GLTFLoader()
  .setMeshoptDecoder(MeshoptDecoder)
  .parseAsync(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength), '')
test('夏日模型可独立载入，每个部件都保留了顶点色和有限坐标', () => {
  assert.ok(gzipSync(data).length < 1.5 * 1024 * 1024)
  let tris = 0
  scene.traverse((o) => {
    if (!o.isMesh) return
    let g = o.geometry
    assert.ok(g.attributes.color && g.attributes.normal, o.name)
    assert.equal(g.attributes.color.count, g.attributes.position.count)
    for (const v of Object.values(g.attributes)) assert.ok(v.array.every(Number.isFinite), o.name)
    tris += g.index.count / 3
  })
  // Both resolutions and alternate expressions coexist in the download.
  assert.ok(tris < 300000)
})
test('双主角按距离选用独立几何，远处模型至少减少三分之二的三角形', () => {
  for (const k of ['iz_', 'mq_']) {
    let near = 0,
      far = 0
    scene.traverse((o) => {
      if (!o.isMesh || !o.name.startsWith(k) || o.name.endsWith('Far')) return
      const reduced = scene.getObjectByName(o.name + 'Far')
      if (!/Eyes|Grin|Laugh|Blink/.test(o.name)) assert.ok(reduced, o.name)
      near += o.geometry.index.count / 3
      far += (reduced ?? o).geometry.index.count / 3
    })
    assert.ok(near > 90000 && near < 112000 && far < 33000 && far * 3 < near, k + [near, far])
  }
})
test('伊泽、麦琪及村庄需要的网格均存在，动作可单独驱动', () => {
  let ids = ['Home', 'Cottage', 'HillFarm', 'Wheel', 'Bridge', 'Market', 'Fruit', 'Gate', 'Oak'].map(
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
      ...(k === 'mq' ? ['Braid', 'Skirt'] : []),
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

test('远坡农舍保留屋脊和烟囱轮廓，面数低于近处农舍四分之一', () => {
  const get = (name) => scene.getObjectByName('hamlet_' + name).geometry
  const farm = get('HillFarm'),
    house = get('Cottage')
  assert.ok(farm.index.count * 4 < house.index.count)
  for (const g of [farm, house]) g.computeBoundingBox()
  assert.ok(Math.abs(farm.boundingBox.max.y - house.boundingBox.max.y) < 0.3)
})
test('户外六张 WebP 贴图的传输预算不超过 2.875 MiB', () => {
  let sum = 0
  for (const name of ['atlas', 'field', 'grain', 'gouache', 'probes', 'bounce']) {
    const data = readFileSync('public/assets/' + name + '.webp')
    assert.equal(data.toString('ascii', 8, 12), 'WEBP')
    sum += data.length
  }
  assert.ok(sum <= 2.875 * 1024 * 1024)
})

test('真实装配后的身高、远近切换及鞋底离地精度', (t) => {
  registerGeometry(scene)
  t.after(disposeSummer)
  const pos = new Vector3()
  for (const [id, expected] of [
    ['iz', 1.54],
    ['mq', 1.7],
  ]) {
    const a = hero(new Group(), id)
    a.root.updateMatrixWorld(true)
    const y = new Box3().setFromObject(a.root, true).max.y
    assert.ok(Math.abs(y - expected) < 0.03, id + ' ' + y)
    const hair = a.root.getObjectByName(id + '_Locks')
    const dense = hair.geometry
    a.detail(7.9, true)
    assert.notEqual(hair.geometry, dense)
    a.detail(2.21, true)
    assert.equal(hair.geometry, dense)
    const body = a.root.getObjectByName(id + '_Body')
    const vertices = body.geometry.attributes.position
    const soles = []
    for (let i = 0; i < vertices.count; i++) if (vertices.getY(i) < 0.095) soles.push(i)
    assert.ok(soles.length > 200)
    // Sample the actual exported vertices including sole and toe, after all
    // parent twists, scale, walk→run transition and procedural IK.
    for (const speed of [1.86, 4.24]) {
      let highest = -Infinity
      for (let frame = 0; frame < 105; frame++) {
        a.animate(frame / 60, 1 / 60, speed, '')
        a.root.updateMatrixWorld(true)
        let bottom = Infinity
        for (const i of soles) {
          body.getVertexPosition(i, pos).applyMatrix4(body.matrixWorld)
          bottom = Math.min(bottom, pos.y)
        }
        assert.ok(bottom > -0.008, id + ' ' + speed + ' ' + bottom)
        highest = Math.max(highest, bottom)
      }
      assert.ok(speed < 2 ? highest < 0.008 : highest > 0.07, id + ' ' + highest)
    }
  }
})

test('双人骨架与蒙皮随 GLB 导出，肩、腕、足趾有连续权重且无披风', () => {
  for (const id of ['iz', 'mq']) {
    const find = (part) => scene.getObjectByName(id + '_' + part)
    assert.ok(!find('Cape') && !find('CapeFar'))
    const bones = find('Jacket').skeleton.bones
    assert.equal(bones.length, id === 'iz' ? 24 : 28)
    let blended = 0
    const weighted = new Set()
    scene.traverse((o) => {
      if (!o.isMesh || !o.name.startsWith(id + '_')) return
      assert.ok(o.isSkinnedMesh)
      assert.deepEqual(
        o.skeleton.bones.map((b) => b.name),
        bones.map((b) => b.name),
      )
      const { skinWeight: w, skinIndex: idx } = o.geometry.attributes
      for (let j = 0; j < w.count; j++) {
        let sum = 0,
          count = 0
        for (let k = 0; k < w.itemSize; k++) {
          const v = w.getComponent(j, k)
          if (!v) continue
          weighted.add(bones[idx.getComponent(j, k)].name.slice(3))
          sum += v
          count++
        }
        if (count > 1) blended++
        assert.ok(Math.abs(sum - 1) < 0.005, o.name)
      }
    })
    assert.ok(blended > 1000)
    for (const k of ['Upper', 'Wrist', 'Fingers', 'Elbow', 'Foot', 'Toe', 'Shin'])
      for (const s of ['L', 'R']) assert.ok(weighted.has(k + s), k + s)
  }
})
