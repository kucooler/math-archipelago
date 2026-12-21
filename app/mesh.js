import * as T from 'three'
// Share vertices across smooth facets. UVs aren't sampled by the color shader.
function indexed(g) {
  const positions = [],
    indices = [],
    ids = new Map(),
    a = g.attributes.position
  for (let j = 0; j < a.count; j++) {
    const x = a.getX(j),
      y = a.getY(j),
      z = a.getZ(j)
    const key = [x, y, z].map((v) => Math.round(v * 1e5)).join(',')
    if (!ids.has(key)) {
      ids.set(key, positions.length / 3)
      positions.push(x, y, z)
    }
    indices.push(ids.get(key))
  }
  const mesh = new T.BufferGeometry()
  mesh.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  mesh.setIndex(indices)
  mesh.computeVertexNormals()
  return mesh
}
const base = {
  cube: new T.BoxGeometry(),
  leaf: indexed(new T.IcosahedronGeometry(1, 0)),
  rock: indexed(new T.IcosahedronGeometry(1, 1)),
  blade: indexed(new T.OctahedronGeometry(1)),
  ball: new T.SphereGeometry(1, 10, 7),
  silk: new T.SphereGeometry(1, 18, 13),
}
const c = new T.Color(),
  m = new T.Matrix4(),
  e = new T.Euler(),
  q = new T.Quaternion(),
  v = new T.Vector3(),
  u = new T.Vector3(),
  normal = new T.Matrix3()
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  parent.add(g)
  return g
}
// Bake repeated pieces into a single colored mesh per moving part.
export function kit() {
  let P = [],
    C = [],
    N = [],
    I = []
  function put(g, col, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0, rotation = null) {
    c.set(col)
    m.compose(v.set(x, y, z), rotation || q.setFromEuler(e.set(rx, ry, rz, 'YXZ')), u.set(w, h, d))
    normal.getNormalMatrix(m)
    const a = g.attributes,
      off = P.length / 3
    for (let j = 0; j < a.position.count; j++) {
      v.fromBufferAttribute(a.position, j).applyMatrix4(m)
      P.push(v.x, v.y, v.z)
      v.fromBufferAttribute(a.normal, j).applyNormalMatrix(normal)
      N.push(v.x, v.y, v.z)
      C.push(c.r, c.g, c.b)
    }
    if (g.index) for (const i of g.index.array) I.push(i + off)
    else for (let j = 0; j < a.position.count; j++) I.push(j + off)
  }
  const box = (...a) => put(base.cube, ...a)
  const ball = (...a) => put(base.ball, ...a)
  const silk = (...a) => put(base.silk, ...a)
  const rock = (...a) => put(base.rock, ...a)
  const leaf = (...a) => put(base.leaf, ...a)
  const blade = (...a) => put(base.blade, ...a)
  function cyl(col, x, y, z, r, h, ratio = 1, sides = 10, ...angles) {
    let id = ratio + '-' + sides
    put((base[id] ??= new T.CylinderGeometry(ratio, 1, 1, sides)), col, x, y, z, r, h, r, ...angles)
  }
  function line(col, x, y, z, X, Y, Z, r = 0.05, taper = 1, sides = 7) {
    const len = v.set(X - x, Y - y, Z - z).length()
    q.setFromUnitVectors(u.set(0, 1, 0), v.normalize())
    cyl(col, (x + X) / 2, (y + Y) / 2, (z + Z) / 2, r, len, taper, sides, 0, 0, 0, q)
  }
  function finish(parent, cast = true, mat = null) {
    if (!P.length) return
    const g = new T.BufferGeometry()
    for (const [key, val] of [
      ['position', P],
      ['normal', N],
      ['color', C],
    ])
      g.setAttribute(key, new T.Float32BufferAttribute(val, 3))
    g.setIndex(I)
    P = []
    N = []
    C = []
    I = []
    const mesh = new T.Mesh(g, mat || new T.MeshLambertMaterial({ vertexColors: true }))
    mesh.castShadow = cast
    mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }
  return { box, ball, silk, rock, leaf, blade, cyl, line, finish }
}
export function discard(g) {
  const skeletons = new Set()
  g.traverse((o) => {
    if (o.isSkinnedMesh) skeletons.add(o.skeleton)
    if (!o.geometry?.userData.shared) o.geometry?.dispose()
    if (o.isInstancedMesh) o.dispose()
    if (!o.material?.map?.userData.shared) o.material?.map?.dispose()
    o.material?.dispose()
  })
  for (const sk of skeletons) sk.dispose()
  g.removeFromParent()
}
export function rng(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
