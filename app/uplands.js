import * as T from 'three'
import { kit, group, rng } from './mesh.js'
import { height } from './places.js'
import { trail } from './trails.js'

// The horizontal layout grid is in two metre cells. Keep towers, garden gates
// and paths in that grid. The party and its movement controller use metres.
export function uplands(root, bunch, batches, mat, block) {
  const R = rng(37651),
    tau = Math.PI * 2
  const oak = 0x78472f,
    pine = 0x9b6446,
    linen = 0xffefc8,
    tile = 0xb9472f,
    stone = 0xcebe97
  const tower = kit(),
    rotor = kit()
  const X = -17.3,
    Z = -29.6,
    Y = height(X, Z)
  const { box, line, cyl } = tower
  const base = group(root, X, Y, Z)
  block(X, Z, 4, 4)
  cyl(stone, 0, 0.256, 0, 2.125, 0.529, 0.97, 24)
  cyl(linen, 0, 3.52, 0, 2, 6.36, 0.672, 24)
  for (const h of [0.51, 1.7, 4.33, 5.74, 6.67]) {
    const r = 2.09 - h * 0.096
    cyl(oak, 0, h, 0, r, 0.143, 1, 24)
    cyl(0xd69755, 0, h + 0.06, 0, r + 0.012, 0.045, 1, 24)
  }
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12,
      s = Math.sin(a),
      c = Math.cos(a)
    line(oak, 1.928 * s, 0.3, 1.928 * c, 1.352 * s, 6.62, 1.352 * c, 0.059, 1, 5)
    line(oak, 1.77 * s, 3.4, 1.77 * c, 2.291 * s, 4.32, 2.291 * c, 0.064)
    line(oak, 2.328 * s, 4.32, 2.328 * c, 2.328 * s, 4.962, 2.328 * c, 0.04)
    const b = a + tau / 12
    for (const h of [4.63, 4.94])
      line(pine, s * 2.328, h, c * 2.328, Math.sin(b) * 2.328, h, Math.cos(b) * 2.328, 0.03, 1, 4)
    const f = a + tau / 24
    for (const y of [2.91, 5.226]) {
      const r = 2.059 - y * 0.105
      box(pine, Math.sin(f) * r, y, Math.cos(f) * r, 0.575, 0.862, 0.106, 0, f)
      box(0x3f687d, Math.sin(f) * (r + 0.05), y, Math.cos(f) * (r + 0.05), 0.478, 0.752, 0.084, 0, f)
      box(linen, Math.sin(f) * (r + 0.101), y, Math.cos(f) * (r + 0.101), 0.041, 0.742, 0.042, 0, f)
    }
  }
  cyl(pine, 0, 4.304, 0, 2.453, 0.144, 1, 24)
  cyl(0x64352b, 0, 6.726, 0, 1.9, 0.217, 1, 24)
  for (let i = 0; i < 8; i++) {
    const r = 1.92 - i * 0.215
    cyl(i % 2 ? 0xe06439 : tile, 0, 6.925 + i * 0.237, 0, r, 0.293, 1 - 0.275 / r, 16)
  }
  cyl(oak, 0, 9.09, 0, 0.067, 1.42)
  box(0xe95c39, 0.574, 9.382, 0, 1.124, 0.411, 0.044)
  box(0x305877, 0, 0.626, 2.011, 0.654, 1.252, 0.156)
  for (const s of [-1, 1]) box(pine, s * 0.378, 0.674, 2.036, 0.099, 1.346, 0.221)
  box(oak, 0, 1.365, 2.059, 1.011, 0.154, 0.364)
  tower.finish(base, true, mat)
  const pivot = group(base, 0, 5.897, 2.72)
  for (let i = 0; i < 4; i++) {
    const a = (i * tau) / 4,
      c = Math.cos(a),
      s = Math.sin(a)
    const slat = (color, x, y, w, h, d, z) =>
      rotor.box(color, x * c - y * s, x * s + y * c, z, w, h, d, 0, 0, a)
    slat(oak, 0, 2.418, 0.116, 5.136, 0.18, 0)
    slat(pine, 0.841, 3.361, 0.06, 3.199, 0.086, 0)
    slat(linen, 0.46, 3.287, 0.792, 3.162, 0.04, 0)
    slat(tile, 0.46, 4.665, 0.818, 0.288, 0.066, 0.028)
    for (let k = 0; k < 9; k++) slat(pine, 0.399, 1.742 + k * 0.392, 1.05, 0.041, 0.091, 0.037)
  }
  rotor.cyl(0xc37b35, 0, 0, 0.018, 0.317, 0.732, 0.96, 16, Math.PI / 2)
  rotor.finish(pivot, false, mat).name = 'Sails'
  const asset = evergreen(mat, false),
    silhouette = evergreen(mat, true),
    fronds = rng(834)
  for (let i = 0; i < 345; i++) {
    const x = R() * 85 - 42.5,
      z = R() * 85 - 42.5
    if (
      Math.max(Math.abs(x), Math.abs(z)) < 23.5 ||
      Math.abs(z - 4) < 2.6 ||
      trail(x, z) < 0.965 ||
      Math.hypot(x - X, z - Z) < 6
    )
      continue
    if (x > 12 && z > 19 && z < 37 && x < 37) continue
    if (x < -19 && z < -12 && R() < 0.76) continue
    let scale = 0.457 + R() * 0.769
    const yaw = R() * tau
    if (Math.hypot(x - 31, z + 23) < 4.2) continue
    for (let j = 0; j < 6; j++) {
      const a = yaw + j * 2.37
      const radius = (1.36 - j * 0.155) * scale
      const h = scale * (1.027 + fronds() * 0.36)
      bunch(
        0,
        x + Math.sin(a) * radius,
        height(x, z) + (0.93 + j * 0.956) * scale,
        z + Math.cos(a) * radius,
        h * 1.42,
        h,
        [0x20604a, 0x276747, 0x377e37, 0x5e9030, 0x689f3c, 0x87a935][j],
      )
    }
    batches.place('Fir', x, height(x, z) - 0.08, z, scale, yaw, asset)
    batches.place('FirFar', x, height(x, z) - 0.08, z, scale, yaw, silhouette)
    block(x, z, 0.44 * scale, 0.44 * scale)
  }
  // Archway and timber lookout on the cedar trail.
  const grove = kit()
  for (const face of [-1, 1]) {
    for (let j = 0; j < 5; j++)
      grove.box(j % 2 ? stone : 0xb59974, 31 + face * 1.475, 3.157 + j * 0.486, -23, 0.573, 0.476, 0.596)
    grove.box(oak, 31 + face * 1.475, 5.42, -23, 0.736, 0.242, 0.788)
    const foot = 31 + face * 1.475
    for (const [y, w, h] of [
      [3.062, 0.81, 0.345],
      [3.321, 0.718, 0.16],
      [5.165, 0.652, 0.106],
      [5.613, 0.78, 0.126],
    ]) {
      grove.box(0xd3c39a, foot, y, -23, w, h, w)
    }
    for (let j = 0; j < 15; j++) {
      const x = foot + 0.17 * Math.sin(j * 1.58)
      const y = 5.62 - j * 0.113
      grove.blade(
        j % 2 ? 0x547a2b : 0x85ab35,
        x,
        y,
        -22.668,
        0.12,
        0.16,
        0.062,
        -0.38,
        j * 0.21,
        0.43 * Math.cos(j * 2),
      )
      if (j % 4 === 0) bunch(4, x, y - 0.032, -22.576, 0.287, 0.274)
    }
    for (let j = 0; j < 18; j++) {
      const x = foot + 0.658 * Math.cos(j),
        z = -23 + 0.614 * Math.sin(j)
      bunch(j % 3 ? 3 : 5, x, 2.89, z, 0.75, 0.65)
    }
    block(foot, -23, 0.81, 0.81)
  }
  for (let j = 0; j < 15; j++) {
    const a = (Math.PI * (j + 0.5)) / 15
    grove.box(
      j === 7 ? 0xf4c179 : stone,
      31 + 1.476 * Math.cos(a),
      5.52 + 1.476 * Math.sin(a),
      -23,
      0.32,
      0.56,
      0.593,
      0,
      0,
      a - Math.PI / 2,
    )
  }
  for (let i = 0; i < 17; i++) {
    const a = (Math.PI * (i + 0.3)) / 16.6
    const x = 31 + 1.774 * Math.cos(a),
      y = 5.52 + 1.77 * Math.sin(a)
    grove.box(i === 8 ? 0xb16d34 : 0xd9ba85, x, y, -23, 0.341, 0.114, 0.628, 0, 0, a - Math.PI / 2)
    if (i !== 8) bunch(1, x, y - 0.088, -22.837, 0.495, 0.375, i % 2 ? 0x92b62d : 0x418336)
  }
  for (const s of [-1, 1]) {
    const x = 31 + s * 1.475
    grove.line(oak, x, 5.53, -22.89, x, 5.53, -22.214, 0.047)
    grove.line(oak, x, 5.53, -22.253, x, 5.197, -22.253, 0.019)
    grove.cyl(0xffd363, x, 5.043, -22.253, 0.14, 0.29, 1, 6)
    for (const y of [4.871, 5.216]) grove.cyl(oak, x, y, -22.253, 0.185, 0.066, 0.88, 6)
  }
  for (let i = 0; i < 27; i++) {
    const x = 14 + i * 0.807
    grove.box(oak, x, 0.459, 35, 0.074, 0.919, 0.085)
    if (i < 26) for (const h of [0.335, 0.785]) grove.box(pine, x + 0.404, h, 35, 0.86, 0.05, 0.05)
  }
  block(24.5, 35, 21, 0.1)
  grove.finish(root, true, mat)
  // Plant by cell so distant flowers cost no draws when outside the view.
  for (let i = 0; i < 18520; i++) {
    const x = R() * 85 - 42.5,
      z = R() * 85 - 42.5
    if (
      Math.max(Math.abs(x), Math.abs(z)) < 21.8 ||
      Math.abs(z - 4) < 2.051 ||
      trail(x, z) < -0.114 ||
      Math.hypot(x - X, z - Z) < 2.1
    )
      continue
    const field = x > 13 && x < 36 && z > 21 && z < 35
    const k = field
      ? Math.sin(0.81 * x + 0.143 * z) > 0
        ? 6
        : 4
      : R() < 0.754
        ? 3
        : R() < 0.612
          ? 4
          : 5
    const h = (field ? 0.59 : 0.21) + R() * 0.413
    bunch(k, x, height(x, z) - 0.023, z, h * 1.44, h)
  }
  return (t) => {
    pivot.rotation.z = 0.31 - t * 0.285
  }
}

// Alternating shoots arch down from the leader. Each fan has a shaded under-
// side and upturned tips. Far trees keep the uneven outline of the whorls.
function evergreen(mat, far) {
  const R = rng(813),
    P = [],
    C = [],
    I = [],
    color = new T.Color(),
    tau = 2 * Math.PI
  const point = (angle, r, y, tint, gain = 1) => {
    const id = P.length / 3
    P.push(Math.sin(angle) * r, y, Math.cos(angle) * r)
    color.set(tint).multiplyScalar(gain)
    C.push(color.r, color.g, color.b)
    return id
  }
  const ring = (h, r, n, shade) => {
    const pts = []
    for (let i = 0; i < n; i++) pts.push(point((tau * i) / n, r, h, shade, i % 2 ? 0.78 : 1))
    return pts
  }
  const trunk = ring(-0.2, 0.208, 6, 0x724733),
    stem = ring(5.8, 0.061, 6, 0x805130)
  for (let i = 0; i < 6; i++) {
    const j = (i + 1) % 6
    I.push(trunk[i], trunk[j], stem[i], stem[i], trunk[j], stem[j])
  }
  for (let j = 0; j < 7; j++) {
    const h = 1.52 + j * 0.901,
      r = 1.724 - 0.156 * j - 0.007 * j * j
    const c = [0x164f44, 0x16664e, 0x247654, 0x39884e, 0x51a04f, 0x70ae4a, 0x98ba4a][j]
    const leader = point(j, 0.076, h + 1.84 - 0.1 * j, c, 1.37)
    const count = 10 - Math.floor(j * 0.76),
      half = Math.PI / count
    const shoots = []
    for (let i = 0; i < count; i++) {
      const a = (tau * i) / count + j * 1.784,
        H = h + 0.55 * (R() - 0.52),
        w = r * (0.825 + 0.343 * R()),
        g = 0.78 + 0.43 * R()
      const edge = point(a - half, w * 0.613, H + 0.21, c, 0.56 * g)
      const tip = point(a, w, H, c, g * 1.26)
      const spine = point(a + 0.057, w * 0.576, H + 0.65, c, g)
      const side = point(a - half * 0.64, w * 0.871, H - 0.113, c, g * 0.7)
      const inner = point(a + 0.12, w * 0.341, H + 0.35, c, g * 0.52)
      shoots.push({ edge, tip, spine, side, inner })
    }
    for (let i = 0; i < count; i++) {
      const { edge, tip, spine, side, inner } = shoots[i]
      const next = shoots[(i + 1) % count].edge
      if (far) I.push(leader, edge, tip, leader, tip, next)
      else
        I.push(
          leader,
          edge,
          spine,
          leader,
          spine,
          next,
          edge,
          side,
          spine,
          side,
          tip,
          spine,
          spine,
          tip,
          next,
          inner,
          tip,
          side,
          inner,
          side,
          edge,
          inner,
          next,
          tip,
        )
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(P, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(C, 3))
  geo.setIndex(I)
  geo.computeVertexNormals()
  return { geometry: geo, material: mat }
}
