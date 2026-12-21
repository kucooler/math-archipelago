import { uplands } from './uplands.js'
import { crownPrototype } from './crown.js'
import * as T from 'three'
import { kit, group, rng, discard } from './mesh.js'
import { height, bridges, metres } from './places.js'
import { colors, ids } from '../shared/core.js'
import { shape } from './models.js'
import { pasture, stream, timber } from './summer.js'
import { trail } from './trails.js'
import { meadow, villageBatches, staticCells } from './batches.js'
import { air, breeze, canopy, cottages, horizon, verge } from './valley.js'

const wood = 0x86472b,
  oak = 0xb56936,
  ash = 0xffe0a4,
  trim = 0x573334,
  cream = 0xfff4cc,
  leafy = 0x488937,
  red = 0xef5342,
  blue = 0x3283a5,
  gold = 0xffb829
const PI = Math.PI,
  { sin, cos } = Math
const tau = PI * 2
export function village(root, house, block) {
  root.scale.setScalar(metres)
  const R = rng(8149),
    pick = (a) => a[Math.floor(R() * a.length)]
  const A = kit(),
    { box, line, ball, leaf } = A
  const mat = timber(),
    batches = villageBatches(root, mat)
  function put(name, x, y, z, size = 1, angle = 0, cast = true) {
    if (['Cottage', 'Home', 'Bridge', 'HillFarm'].includes(name))
      return batches.place(name, x, y, z, size, angle)
    const o = new T.Mesh(shape('hamlet_' + name), name === 'Oak' ? timber(true) : mat)
    o.name = name
    o.position.set(x, y, z)
    o.rotation.y = angle
    o.scale.setScalar(size)
    o.castShadow = cast
    o.receiveShadow = true
    root.add(o)
    return o
  }
  pasture(root)
  const water = stream(root),
    { bunch, finish, time, detail } = meadow(root)
  const ridges = staticCells(horizon(root, bunch), 16)
  const rotor = breeze(root, A),
    particles = air(root, time)
  cottages(bunch, A, -6.676, 7.126, 1, 0.41, true)
  cottages(bunch, A, 9.56, -2.706, 1.112, -0.068, false)
  verge(bunch, A)
  put('Home', -6.676, 0, 7.126, 1, 0.41)
  block(-6.78, 7.15, 6.348, 4.746, 0.41)
  put('Home', 9.56, 0, -2.706, 1.112, -0.068)
  block(9.53, -2.74, 7.02, 5.52, -0.068)
  put('Cottage', 14.47, 0, -2.94, 0.736, -0.46)
  block(14.47, -2.94, 4.89, 3.93, -0.46)
  for (const [x, z, s, a] of [
    [-17, 0.038, 0.746, 1.44],
    [-16, 14, 0.921, 2.56],
    [16, 15, 1, -2.67],
    [-12, -18, 0.864, 0.28],
    [9, -19, 0.765, -0.67],
    [19, -16, 1, -0.738],
    [-19, -12, 0.726, 0.63],
    [-6, 20, 0.7, PI],
    [8, 21, 0.69, PI],
  ]) {
    put('Cottage', x, height(x, z) - 0.21, z, s, a, false)
    block(x, z, 5.96 * s, 4.43 * s, a)
  }
  for (let i = 0; i < 8; i++) {
    let x = -23 + i * 6.4 + R() * 1.348
    const z = -25 - R() * 1.9
    const scale = 0.607 + R() * 0.21
    if (trail(x, z) > 2.3 && Math.abs(x + 17) > 4) {
      const yaw = R() * 0.9 - 0.43
      put('HillFarm', x, 2.88, z, scale, yaw, false)
      block(x, z, scale * 6, scale * 4.55, yaw)
    }
  }
  const hills = uplands(root, bunch, batches, mat, block)
  const wheel = put('Wheel', 10.51, 1.917, 1.24, 1, 0, false)
  block(10.51, 1.04, 4.047, 1.579)
  box(wood, 10.52, 3.993, 0.309, 0.181, 0.085, 2.76)
  for (let j = 0; j < 5; j++) {
    box(oak, 10.153 + j * 0.181, 3.967, 0.355, 0.175, 0.084, 2.784)
  }
  for (const s of [-1, 1]) box(wood, 10.493 + s * 0.484, 4.021, 0.355, 0.142, 0.178, 2.84)
  for (const x of bridges) put('Bridge', x, 0, 4)
  for (let s of [-1, 1]) {
    const gate = put('Gate', 0, 0, 12.386)
    gate.scale.x = s
    block(s * 4.736, 12.386, 6.371, 0.255)
  }
  put('Market', -3.31, 0, -5.82, 1, 0.116)
  block(-3.31, -5.82, 3.34, 1.887, 0.116)
  put('Fruit', 3.744, 0, -6.044, 1, -0.25)
  block(3.744, -6.044, 3.39, 1.98, -0.25)
  const crownAsset = crownPrototype(time)
  function crown(x, y, z, r, angle) {
    batches.place('Crown', x, y, z, r, angle, crownAsset)
  }
  function tree(x, z, size, apple = false, full = false) {
    const y = height(x, z)
    if (full) put('Oak', x, y, z, size, 0, false)
    else {
      line(0x684226, x, y - 0.12, z, x + 0.177, y + 5 * size, z, 0.557 * size, 0.42)
      for (let i = 0; i < 6; i++) {
        const a = (i * tau) / 6
        line(
          wood,
          x,
          y + 1.926 * size,
          z,
          x + 2.382 * size * sin(a),
          y + 4.91 * size,
          z + 2.667 * size * cos(a),
          0.237 * size,
          0.4,
          5,
        )
      }
    }
    block(x, z, size * 1.84, size * 1.84)
    canopy(bunch, x, y, z, size, full, apple, A, R, crown)
  }
  tree(0.323, -12.861, 0.976, false, true)
  for (const [x, z, s] of [
    [11, -10.79, 0.671],
    [15, -9.67, 0.557],
    [13, -13.92, 0.737],
    [18.8, -7.78, 0.539],
    [9, -14.26, 0.43],
  ])
    tree(x, z, s, true)
  for (const [x, z, s] of [
    [-14.1, -3, 0.639],
    [-9.94, -1.36, 0.536],
    [-18.6, 8, 0.648],
    [-9.14, 15, 0.986],
    [9.78, 14.71, 0.774],
    [-4.4, 17.5, 0.786],
    [-5, -14, 0.376],
    [19, 9, 0.764],
    [18, 17, 0.514],
    [-19.8, 18, 0.748],
    [-19, -15, 0.843],
  ])
    tree(x, z, s)
  // Tufts are densest next to the banks. Keep every arrival, footbridge and trail readable.
  for (let j = 0; j < 6400; j++) {
    let x = R() * 44 - 22,
      z = R() * 40 - 20
    if (Math.abs(z - 4) < 2.013) continue
    let d = trail(x, z)
    if (d < -0.25 || (d < 0.15 && R() < 0.5)) continue
    let lush = Math.abs(z - 4) < 3.08 || Math.abs(z - 12.81) < 0.71
    if (x < -7.1 && x > -17 && z < -5 && z > -13) continue
    let h = (lush ? 0.37 : 0.17) + R() * 0.36
    bunch(
      R() < (lush ? 0.561 : 0.153) ? pick([4, 4, 5, 5, 6]) : 3,
      x,
      height(x, z) - 0.023,
      z,
      h * (1.1 + R() * 0.71),
      h,
    )
  }
  for (let j = 0; j < 931; j++) {
    let x = -7.4 - R() * 9.403,
      z = -5.348 - R() * 7.88
    if (trail(x, z) < 0.07) continue
    bunch(2, x, height(x, z) - 0.051, z, 0.684, 0.761 + R() * 0.403)
  }
  for (const [x, z, count, dx, dz] of [
    [-13, -3.92, 5, 1.313, 0],
    [-19, 11, 5, 1.33, 0],
    [10, 8, 6, 1.35, 0],
    [9, -12.71, 7, 1.31, 0],
    [-8.8, -11, 4, 1.343, 0],
    [-10.141, 9.87, 3, 1.488, 0],
  ]) {
    for (let j = 0; j <= count; j++) {
      let X = x + j * dx,
        Z = z + j * dz,
        Y = height(X, Z)
      box(wood, X, Y + 0.474, Z, 0.128, 0.958, 0.147)
      if (j < count)
        for (let h of [0.361, 0.8]) line(0xb07b4b, X, Y + h, Z, X + dx, Y + h, Z + dz, 0.068, 1, 4)
    }
    block(x + (dx * count) / 2, z + (dz * count) / 2, dx * count + 0.08, dz * count + 0.08)
  }
  for (let i = 0; i < 4; i++) {
    const x = 4.3 + (i % 2) * 1.46,
      z = 8.25 + Math.floor(i / 2) * 2.92
    box(wood, x, 0.128, z, 1.305, 0.256, 1.257)
    for (let s of [-1, 1]) {
      box(rawWood, x + s * 0.639, 0.185, z, 0.068, 0.37, 1.39)
      box(rawWood, x, 0.185, z + s * 0.653, 1.261, 0.37, 0.094)
    }
    for (let a of [-1, 1]) {
      for (let b of [-1, 1]) box(wood, x + 0.592 * a, 0.231, z + 0.603 * b, 0.128, 0.467, 0.125)
      box(0xd39d67, x, 0.227, z + 0.689 * a, 1.277, 0.04, 0.032)
    }
    if (i < 2) {
      for (let a of [-1, 1])
        line(oak, x + 0.536 * a, 0.25, z - 0.39, x + 0.425 * a, 1.394, z - 0.485, 0.029)
      line(oak, x - 0.623, 1.242, z - 0.482, x + 0.617, 1.242, z - 0.482, 0.043)
      for (let a = 0; a < 5; a++) {
        const X = x - 0.42 + 0.195 * a
        line(0x598725, X, 0.277, z - 0.43, X + 0.039, 1.239, z - 0.397, 0.018)
        bunch(8, X, 0.321, z - 0.423, 0.397, 0.683 + a * 0.058, 0x88bd45)
        for (let j = 0; j < 4; j++)
          leaf(
            j % 2 ? 0x5a9e28 : 0x85b536,
            X + 0.071 * (j % 2 ? 1 : -1),
            0.451 + j * 0.194,
            z - 0.367,
            0.14,
            0.068,
            0.092,
            0,
            0,
            j % 2 ? 0.359 : -0.443,
          )
        if (a % 2) {
          ball(red, X, 0.877, z - 0.297, 0.078, 0.084, 0.083)
          leaf(0xf78322, X + 0.097, 0.725, z - 0.278, 0.065, 0.079, 0.063)
        }
      }
    }
    block(x, z, 1.338, 1.393)
    for (let j = 0; j < 6; j++) {
      let X = x + ((j % 2) - 0.5) * 0.557,
        Z = z + (Math.floor(j / 2) - 1) * 0.357
      bunch(3, X, 0.212, Z, 0.562, 0.38)
    }
  }
  let produce
  function garden(state) {
    if (produce) discard(produce)
    const tools = kit(),
      { leaf, line, ball } = tools
    state.beds.forEach((kind, i) => {
      if (!kind) return
      const x = 4.3 + (i % 2) * 1.46,
        z = 8.25 + Math.floor(i / 2) * 2.92
      for (let j = 0; j < 6; j++) {
        const X = x + ((j % 2) - 0.5) * 0.557,
          Z = z + (Math.floor(j / 2) - 1) * 0.357
        line(leafy, X, 0.31, Z, X, 0.802, Z, 0.018, 1, 5)
        for (let m = 0; m < 5; m++) {
          const a = (m * tau) / 5
          leaf(
            [gold, red, cream, blue, 0xf57ac3][kind],
            X + 0.083 * sin(a),
            0.761 + 0.09 * cos(a),
            Z,
            0.076,
            0.106,
            0.055,
            0,
            0,
            -a,
          )
        }
        leaf(gold, X, 0.761, Z + 0.041, 0.079, 0.078, 0.069)
      }
    })
    if (state.lamps)
      for (let i = -3; i < 4; i++) {
        line(wood, i * 1.3, 3.5, 10, i * 1.3, 3, 10, 0.03)
        ball(gold, i * 1.3, 2.8, 10, 0.24, 0.32, 0.24)
      }

    produce = tools.finish(root, false)
  }
  garden(house)
  for (let i = 0; i < 46; i++) {
    let x = R() * 45 - 22,
      z = R() > 0.5 ? -19 : 19
    if (trail(x, z) > 0.63) bunch(1, x, height(x, z) - 0.167, z, 2.72, 1.65, 0x74a734)
  }
  for (let i = 0; i < 39; i++) {
    const a = (tau * i) / 39
    bunch(i % 4 === 0 ? 4 : 10, 0.273 + 1.5 * sin(a), 0.045, -12.72 + 1.521 * cos(a), 0.914, 0.693)
  }
  const details = staticCells(A.finish(root, true, mat), 5)
  finish()
  batches.finish()
  let lastBake, lastQuality
  const vp = new T.Matrix4(),
    lastVP = new T.Matrix4(),
    gridPosition = new T.Vector3()
  function animate(t, flow = 5, dt, reduced, camera, bake = false) {
    camera.updateMatrixWorld()
    root.updateWorldMatrix(true, false)
    vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(root.matrixWorld)
    if (bake !== lastBake || reduced !== lastQuality || !vp.equals(lastVP)) {
      if (reduced !== lastQuality) crownAsset.quality(reduced)
      gridPosition.copy(camera.position).divideScalar(metres)
      const frustum = batches.update(vp, bake, gridPosition)
      details(frustum, bake)
      ridges(frustum, bake === true)
      detail(reduced, gridPosition, frustum)
      lastVP.copy(vp)
      lastQuality = reduced
      lastBake = bake
    }
    hills(t)
    rotor(t)
    particles(flow)
    wheel.rotation.z += flow * 0.12 * dt
    water(t, flow)
    time.value = t
  }
  animate.garden = garden
  return animate
}
const rawWood = 0xb67943
export function indoor(parent, zone, color, block) {
  const k = kit(),
    { box, cyl, ball, rock, line } = k,
    ac = colors[color || 0],
    living = zone === 'living'
  for (let j = -12; j <= 12; j++) box(j % 2 ? 0xdca466 : 0xe6ae76, 0, -0.05, j * 0.46, 14, 0.1, 0.45)
  box(cream, 0, 2.2, -5.54, 14, 4.4, 0.14)
  for (let y of [0.28, 3.87]) box(oak, 0, y, -5.41, 14, 0.21, 0.18)
  for (let s of [-1, 1]) {
    box(0xe3c897, 6.8 * s, 2.1, 0, 0.12, 4.2, 11)
    box(oak, 6.68 * s, 0.27, 0, 0.14, 0.34, 11)
    box(ash, s * 4.72, 2.25, -5.38, 2.5, 2.39, 0.15)
    box(0x85d6ef, s * 4.72, 2.25, -5.27, 2.24, 2.16, 0.15)
    box(cream, s * 4.72, 2.25, -5.15, 0.1, 2.33, 0.1)
    box(cream, s * 4.72, 2.25, -5.15, 2.35, 0.09, 0.1)
    for (let d of [-1, 1]) box(ac, s * 4.72 + d * 1.14, 2.25, -5.08, 0.49, 2.66, 0.26)
  }
  cyl(ac, 0, 0.02, 0, 3.14, 0.04, 1, 38)
  cyl(ash, 0, 0.047, 0, 2.86, 0.03, 1, 38)
  cyl(ac, 0, 0.068, 0, 2.72, 0.02, 1, 38)
  if (zone === 'mill') {
    const cog = group(parent, 0, 2, -4.48)
    const m = kit()
    for (let j = 0; j < 24; j++) {
      const t = (PI * j) / 12
      m.box(oak, 1.39 * cos(t), 1.39 * sin(t), 0, 0.52, 0.25, 0.48, 0, 0, t)
      if (j % 3 === 0) m.line(wood, 0, 0, 0.27, 1.27 * cos(t), 1.27 * sin(t), 0.27, 0.11)
    }
    m.cyl(wood, 0, 0, 0, 1.35, 0.22, 1, 32, PI / 2)
    m.cyl(0xdd914a, 0, 0, 0.15, 1.16, 0.16, 1, 32, PI / 2)
    m.cyl(wood, 0, 0, 0.28, 0.28, 0.86, 1, 16, PI / 2)
    m.finish(cog)
    for (const s of [-1, 1]) {
      box(wood, s * 1.6, 1.89, -4.92, 0.24, 3.78, 0.34)
      box(oak, s * 4, 0.51, -3.74, 2.9, 1, 1.68)
      for (let i = 0; i < 5; i++) {
        const x = s * (2.94 + 0.53 * i)
        ball(ash, x, 1.52, -3.87, 0.27, 0.57, 0.34)
        cyl(wood, x, 1.96, -3.87, 0.174, 0.085)
        cyl(cream, x, 2.05, -3.87, 0.14, 0.155, 1.4)
      }
      block(s * 4, -3.84, 2.9, 1.82)
      cyl(wood, s * 4, 0.65, 1.23, 0.64, 1.3)
      for (const y of [0.16, 1.11]) cyl(trim, s * 4, y, 1.23, 0.66, 0.12)
      block(s * 4, 1.23, 1.4, 1.4)
    }
    box(wood, 0, 0.38, -3.76, 3.12, 0.76, 1.11)
    for (let i = 0; i < 7; i++) box(gold, (i - 3) * 0.37, 0.85, -3.48, 0.27, 0.17, 0.33)
    block(0, -4, 3.74, 2.28)
    k.finish(parent)
    return (t, flow, dt) => (cog.rotation.z -= flow * 0.21 * dt)
  }
  if (living) {
    for (let i = 0; i < 4; i++) {
      let s = i < 2 ? -1 : 1,
        z = i % 2 ? 2.6 : -2.6,
        x = s * 6.58
      box(trim, x, 1.55, z, 0.28, 3.1, 2.18)
      box(colors[i], x - 0.18 * s, 1.47, z, 0.16, 2.94, 1.93)
      ball(gold, x - 0.31 * s, 1.2, z + 0.71, 0.11, 0.11, 0.11)
      cyl(ash, x - 0.293 * s, 2.14, z, 0.41, 0.1, 1, i + 4, 0, 0, PI / 2)
    }
    box(trim, 0, 2.4, -5.18, 4.56, 2.39, 0.16)
    box(blue, 0, 2.4, -5.07, 4.36, 2.18, 0.096)
    ball(gold, 1.34, 2.95, -5, 0.33, 0.33, 0.12)
    for (let i = -2; i <= 2; i++)
      rock(0x77bf7a, i * 0.71, 1.61, -5, 0.84, 0.42 + 0.23 * cos(i * 3), 0.18)
    box(oak, 0, 0.45, -4.87, 5.38, 0.91, 0.87)
    cyl(cream, 2, 1.2, -4.87, 0.29, 0.58)
    cyl(blue, 2, 1.51, -4.87, 0.24, 0.06)
    box(ac, -2, 0.41, 1.91, 4, 0.77, 1.4)
    box(ac, -2, 1, 2.54, 4, 1.07, 0.44)
    for (let i of [-1, 1]) box(gold, -2 + i * 1.22, 1, 2, 0.88, 0.77, 0.27, -0.25, 0, i * 0.2)
    block(-2, 1.91, 4, 1.37)
    cyl(wood, -1, 0.36, -0.44, 0.43, 0.64)
    cyl(oak, -1, 0.73, -0.44, 1.04, 0.12, 1, 30)
    block(-1, -0.44, 1.9, 1.9)
  } else {
    box(oak, -4, 0.48, -0.8, 3, 0.88, 4.4)
    box(cream, -4, 1, -0.8, 3, 0.39, 4.31)
    box(ac, -4, 1.16, -0.17, 3.12, 0.33, 3.08)
    ball(ash, -4, 1.41, -2.4, 0.99, 0.21, 0.43)
    block(-4, -0.8, 3, 4.4)
    // A different small collection on each resident's worktable.
    if (zone === 'iz')
      for (let i = 0; i < 5; i++)
        box(colors[i], 0.95 + 0.22 * (i % 2), 1.39 + 0.27 * Math.floor(i / 2), -4.46, 0.25, 0.25, 0.25)
    if (zone === 'mq') {
      box(cream, 1.05, 1.82, -4.57, 1.29, 1.06, 0.08, -0.16)
      ball(0xffb018, 1.18, 1.92, -4.49, 0.24, 0.24, 0.044)
      for (let j = 0; j < 3; j++) rock(colors[j], 0.7 + j * 0.31, 1.57, -4.4, 0.3, 0.19, 0.066)
    }
    if (zone === 'pa') {
      cyl(blue, 1.06, 1.29, -4.49, 0.41, 0.12)
      ball(0xd29948, 1.06, 1.66, -4.49, 0.35, 0.35, 0.35)
      for (let j = 0; j < 5; j++)
        line(wood, 0.73, 1.66 + 0.16 * cos(j), -4.4, 1.34, 1.68 + 0.16 * sin(j), -4.4, 0.03)
    }
    if (zone === 'ma') {
      cyl(ac, 1.1, 1.53, -4.48, 0.26, 0.62, 0.76)
      for (let j = -2; j <= 2; j++) {
        line(leafy, 1.1, 1.7, -4.5, 1.1 + 0.21 * j, 2.2 + 0.11 * cos(j), -4.49, 0.03)
        ball(j % 2 ? cream : red, 1.1 + 0.21 * j, 2.2 + 0.11 * cos(j), -4.49, 0.14, 0.16, 0.11)
      }
    }
    box(wood, 4, 1.68, -4.4, 2.94, 3.36, 1.38)
    for (let s of [-1, 1]) {
      box(oak, 4 + s * 0.699, 1.68, -3.7, 1.32, 3.14, 0.16)
      ball(gold, 4 + s * 0.23, 1.55, -3.55, 0.09, 0.09, 0.09)
    }
    box(wood, 0, 0.6, -4.65, 4, 1.24, 1)
    for (let j = 0; j < 11; j++)
      box(colors[j % 5], -1.65 + j * 0.18, 1.54, -4.56, 0.15, 0.55 + 0.2 * sin(j), 0.41)
    box(oak, 0, 2.94, -5.29, 2, 1.51, 0.16)
    box(ac, 0, 2.94, -5.18, 1.8, 1.3, 0.14)
    ball(gold, 0, 2.94, -5.06, 0.47, 0.47, 0.085)
  }
  k.finish(parent)
  return () => {}
}
