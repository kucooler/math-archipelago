import * as T from 'three'
import { kit, group, rng } from './mesh.js'
import { height, bridges } from './places.js'
import { colors, ids } from '../shared/core.js'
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
export function village(root, house, block) {
  const A = kit(),
    B = kit(),
    F = kit(),
    G = kit(),
    W = kit(),
    R = rng(8149),
    pick = (a) => a[Math.floor(R() * a.length)]
  const { box, rock, line, ball, cyl, leaf } = A
  // Atmospheric perspective behind the playable valley
  for (let i = 0; i < 40; i++) {
    let a = i * 2.4,
      r = 55 + R() * 20,
      h = 8 + R() * 15
    B.rock(pick([0x5497af, 0x6095b1, 0x488ca4]), sin(a) * r, -4, cos(a) * r, 19, h + 6, 17)
    B.rock(pick([0x78b555, 0x55a169, 0x68a869]), sin(a) * 40, -4, cos(a) * 40, 13, h * 0.49 + 3, 15)
  }
  for (let i = 0; i < 40; i++) {
    const a = i * 2.4,
      x = sin(a) * 58,
      z = cos(a) * 58,
      y = 10 + R() * 13
    for (let j = 0; j < 6; j++)
      B.rock(0xffffff, x + R() * 8 - 4, y + R() * 2, z + R() * 5, 2 + R() * 5, 1 + R() * 3, 3 + R() * 2)
  }
  for (let i = 0; i < 174; i++) {
    const a = i * 2.4,
      r = 26 + R() * 11,
      x = sin(a) * r,
      z = cos(a) * r,
      h = 2.5 + R() * 5
    for (let j = 0; j < 2; j++)
      B.cyl(
        pick([0x276954, 0x519243, 0x458357]),
        x,
        h * (0.32 + j * 0.29) + height(x, z),
        z,
        h * (0.22 - j * 0.048),
        h * 0.78,
        0,
        7,
      )
  }
  B.finish(root, false)
  // Background ridge lines, misty foothills and flecks of leaves
  for (let j = 0; j < 100; j++) {
    let x = R() * 40 - 20,
      z = R() * 42 - 21
    if (Math.abs(x) < 3 || Math.abs(z - 4) < 3 || Math.abs(z - 10) < 2 || Math.abs(z + 3) < 2) continue
    for (let i = 0; i < 4; i++)
      leaf(
        pick([0x5aa741, 0x85ba40, 0x4f9239]),
        x + R(),
        height(x, z) + 0.15,
        z + R(),
        0.24 + R() * 0.22,
        0.21 + R() * 0.16,
        0.32,
      )
  }
  const ground = new T.PlaneGeometry(70, 66, 38, 83)
  ground.rotateX(-PI / 2)
  const p = ground.attributes.position,
    cs = []
  for (let j = 0; j < p.count; j++) {
    const x = p.getX(j),
      z = p.getZ(j)
    p.setY(j, height(x, z) - (z > 1.9 && z < 6.1 ? 1.15 : 0.015))
    const color = new T.Color().setHSL(
      0.214 + sin(x * 0.62) * 0.018,
      0.52,
      0.45 + sin(z * 1.2 + x) * 0.04 + R() * 0.055,
      T.SRGBColorSpace,
    )
    cs.push(...color.toArray())
  }
  ground.setAttribute('color', new T.Float32BufferAttribute(cs, 3))
  ground.computeVertexNormals()
  const lawn = new T.Mesh(ground, new T.MeshLambertMaterial({ vertexColors: true }))
  lawn.receiveShadow = true
  root.add(lawn)
  A.box(0x2fbbb6, 0, -0.24, 4, 68, 0.1, 6)
  for (let i = 0; i < 189; i++)
    W.blade(
      pick([0x92f7dc, 0x58d7cb, 0xefffff]),
      R() * 52 - 26,
      -0.177 + R() * 0.018,
      1.8 + R() * 4.4,
      0.07 + R() * 0.48,
      0.012,
      0.025 + R() * 0.042,
    )
  const ripples = W.finish(root, false)
  for (let s of [-1, 1])
    for (let i = 0; i < 100; i++) {
      const x = R() * 50 - 25
      if (bridges.some((v) => Math.abs(x - v) < 1.8)) continue
      const z = 4 + s * (1.94 + R() * 0.45)
      rock(
        pick([0xbebc99, 0x8d998b, 0xadb29b, 0x777e74]),
        x,
        -0.08,
        z,
        0.18 + R() * 0.5,
        0.11 + R() * 0.36,
        0.18 + R() * 0.41,
      )
      if (R() > 0.49)
        for (let j = -1; j < 2; j++)
          F.blade(leafy, x, 0.24, z + s * 0.32, 0.055, 0.32, 0.068, 0, 0, j * 0.48)
    }
  function path(x, z, X, Z, w = 1.45) {
    const n = Math.ceil(Math.hypot(X - x, Z - z) * 1.9)
    for (let i = 0; i <= n; i++) {
      const a = x + ((X - x) * i) / n,
        b = z + ((Z - z) * i) / n,
        h = height(a, b)
      A.cyl(
        pick([0xe6be83, 0xeac98e, 0xeac78e]),
        a,
        h + 0.001 + R() * 0.006,
        b,
        w * (0.9 + R() * 0.16),
        0.015,
        1,
        11,
      )
      for (let j = 0; j < 5; j++) {
        const t = R() * 6.28,
          r = R() * w
        A.leaf(
          pick([0xf3daaa, 0xe0b47d, 0xd7aa72]),
          a + r * sin(t),
          h + 0.014,
          b + r * cos(t),
          0.14 + R() * 0.18,
          0.014,
          0.07 + R() * 0.13,
          0,
          t,
        )
      }
    }
  }
  path(0, 19, 0, 7.4)
  path(0, 1, 0, -10)
  path(-5, 10, 5, 10, 1.1)
  path(-15, -3, 15, -3, 1.16)
  path(0, -5, -11, -8)
  path(0, -6, 12, -10, 1)
  path(4, -3, 8, 1, 1)
  for (const x of bridges) {
    for (let j = 0; j <= 16; j++) {
      const z = 2 + j * 0.25,
        h = height(x, z)
      box(j % 2 ? 0xbd7942 : 0xcb8a4c, x, h - 0.055, z, 3.07, 0.135, 0.242, 0.24 * cos((PI * j) / 16))
      for (const s of [-1, 1]) {
        const X = x + s * 1.42
        if (j % 4 === 0) {
          box(wood, X, h + 0.36, z, 0.155, 1.2, 0.155)
          box(ash, X, h + 1, z, 0.19, 0.09, 0.19)
        }
        if (j < 16)
          for (const y of [0.36, 0.8]) line(oak, X, h + y, z, X, height(x, z + 0.25) + y, z + 0.25, 0.08)
      }
    }
  }
  function windowAt(x, y, z) {
    box(wood, x, y, z, 1.28, 1.58, 0.15)
    box(0x42889a, x, y, z + 0.07, 1.04, 1.34, 0.1)
    box(ash, x, y, z + 0.15, 0.07, 1.33, 0.1)
    box(ash, x, y, z + 0.15, 1.08, 0.08, 0.1)
    for (let s of [-1, 1]) box(0x438783, x + 0.88 * s, y, z, 0.39, 1.42, 0.14)
    box(oak, x, y - 0.79, z + 0.24, 1.62, 0.3, 0.54)
    for (let i = 0; i < 11; i++) {
      let a = x + R() * 1.33 - 0.66
      leaf(leafy, a, y - 0.55, z + 0.35, 0.22, 0.21, 0.22)
      rock(pick([red, 0xff9ab1, cream]), a, y - 0.38 + R() * 0.1, z + 0.45, 0.096, 0.1, 0.1)
    }
  }
  function houseAt(x, z, w = 7, d = 5, h = 4, home = false) {
    const y = height(x, z),
      front = z + d / 2
    block(x, z, w + 0.5, d + 0.58)
    box(0xffe4b7, x, y + h / 2, z, w, h, d)
    for (let a of [-1, 1]) {
      for (let b of [-1, 1]) box(wood, x + (a * w) / 2, y + h / 2, z + (b * d) / 2, 0.26, h, 0.26)
      box(trim, x, y + h - 0.12, z + (d / 2) * a, w + 0.25, 0.25, 0.29)
      box(wood, x + (a * w) / 2, y + h - 0.14, z, 0.26, 0.28, d + 0.5)
      box(0x9f8774, x, y + 0.26, z + (a * d) / 2, w + 0.28, 0.52, 0.34)
    }
    let roof = h + y + w * 0.303
    for (let i = 0; i < 14; i++) box(cream, x, y + h + i * w * 0.021, z, w * (1 - i / 14), w * 0.024, d)
    for (const s of [-1, 1]) {
      for (let i = 0; i < 10; i++) {
        const a = (i * (w + 0.9)) / 20
        box(
          [0xac4532, 0xca5033, 0xde6439, 0xe47743][(i + 1) % 4],
          x + s * a,
          roof + 0.05 - a * 0.6,
          z,
          (w + 1) * 0.083,
          0.2,
          d + 1,
          0,
          0,
          -s * 0.53,
        )
      }
      for (let j = -1; j <= 1; j += 2)
        line(
          trim,
          x,
          roof,
          z + j * (d / 2 + 0.48),
          x + s * (w * 0.53),
          y + h - 0.15,
          z + j * (d / 2 + 0.48),
          0.19,
        )
      box(trim, x + s * w * 0.193, y + h / 2, front, 0.15, h, 0.16)
      line(wood, x + s * w * 0.5, y + h - 1.1, front, x + s * (w * 0.5 - 0.93), y + h, front, 0.105)
      if (w >= 6) windowAt(x + s * w * 0.34, y + 1.79, front + 0.02)
    }
    box(wood, x, y + h + w * 0.15, front, 0.21, w * 0.3, 0.18)
    box(0x9b7766, x - w * 0.31, roof - 0.5, z - 0.6, 0.79, 2.6, 0.85)
    box(0x77433b, x - w * 0.31, roof + 0.89, z - 0.6, 1, 0.22, 1)
    box(trim, x, y + 1.34, front, 1.87, 2.68, 0.28)
    for (let i = -2; i <= 2; i++)
      box(home ? blue : oak, x + i * 0.307, y + 1.25, front + 0.156, 0.295, 2.5, 0.14)
    for (let j of [0.35, 1.94]) box(home ? 0x285373 : wood, x, y + j, front + 0.24, 1.57, 0.12, 0.08)
    ball(gold, x + 0.52, y + 1.18, front + 0.34, 0.095, 0.1, 0.09)
    box(0xbfa182, x, y + 0.06, front + 0.32, 2, 0.13, 0.66)
  }
  houseAt(-6.4, 7.5, 6.4, 3.8, 4, true)
  houseAt(9, -2.5, 7, 5.25, 4.4)
  for (const [x, z] of [
    [-15, -15],
    [-8, -21],
    [13, -20],
    [20, -12],
    [21, 8],
    [-19, 12],
    [7, 23],
  ])
    houseAt(x, z, 6, 4.6, 3.4)
  const wheel = group(root, 10.3, 1.86, 1.32)
  for (let i = 0; i < 18; i++) {
    const t = (i * PI) / 9,
      v = ((i + 1) * PI) / 9
    for (let a of [-0.54, 0.54]) {
      W.line(wood, 2 * sin(t), 2 * cos(t), a, 2 * sin(v), 2 * cos(v), a, 0.14, 1, 8)
      if (i % 2 === 0) W.line(oak, 0, 0, a, 2 * sin(t), 2 * cos(t), a, 0.104)
    }
    W.box(0xbf7a3f, 2 * sin(t), 2 * cos(t), 0, 0.12, 0.48, 1.38, 0, 0, -t)
  }
  W.cyl(trim, 0, 0, 0, 0.38, 1.94, 1, 14, PI / 2)
  W.cyl(ash, 0, 0, 1, 0.23, 0.12, 1, 12, PI / 2)
  W.finish(wheel)
  function fence(x, z, n, step = 1.4) {
    for (let i = 0; i <= n; i++) {
      let X = x + i * step
      box(wood, X, 0.51, z, 0.16, 1.07, 0.16)
      box(oak, X, 1.07, z, 0.212, 0.14, 0.212)
      if (i < n) for (let y of [0.34, 0.816]) box(oak, X + step / 2, y, z, step, 0.134, 0.096)
    }
    block(x + (n * step) / 2, z, n * step + 0.28, 0.3)
  }
  for (let s of [-1, 1]) {
    fence(s * 2, 12, 5, s * 1.32)
    for (let j = 0; j < 5; j++) flower((2.26 + j * 1.3) * s, 11.55 + R() * 0.2, 0.95 + R() * 0.65)
  }
  fence(-14, -5, 3)
  fence(9, -5, 3)
  fence(-6, -14, 8)
  function flower(x, z, h) {
    line(leafy, x, 0, z, x, h, z, 0.029)
    for (let s of [-1, 1]) leaf(leafy, x + s * 0.13, h * 0.62, z, 0.11, 0.26, 0.101, 0, 0, -s * 0.99)
    for (let i = 0; i < 10; i++) {
      let t = (PI * i) / 5
      leaf(gold, x + 0.16 * sin(t), h + 0.16 * cos(t), z, 0.07, 0.14, 0.06, 0, 0, -t)
    }
    rock(0x7b3923, x, h, z + 0.04, 0.152, 0.15, 0.096)
  }
  function tree(x, z, h = 1, apple = false) {
    const y = height(x, z)
    block(x, z, 1.04 * h, 1.04 * h)
    cyl(wood, x, y + 1.69 * h, z, 0.49 * h, h * 3.47, 0.55, 9)
    for (let i = 0; i < 9; i++) {
      let t = i * 2.4,
        r = i < 6 ? 1.38 : 0.69,
        dx = x + r * h * sin(t),
        dz = z + r * h * cos(t),
        dy = y + (3.2 + R() * 0.57 + (i >= 6 ? 0.99 : 0)) * h
      line(wood, x, y + 1.55 * h, z, dx, dy, dz, 0.24 * h, 0.42)
      line(wood, x + 0.78 * h * sin(t), y, z + 0.78 * h * cos(t), x, y + 0.83 * h, z, 0.14 * h, 1.8)
      for (let j = 0; j < 3; j++) {
        let c = j > 1 ? pick([0x9fc943, 0x7fb837, 0xb7d744]) : pick([0x388843, 0x509937, 0x5da431])
        rock(
          c,
          dx + (R() - 0.5) * h,
          dy + j * 0.21 * h,
          dz + (R() - 0.5) * h,
          (1.06 + R() * 0.39) * h,
          h * 0.88,
          h * 1.32,
        )
      }
      if (apple)
        for (let j = 0; j < 4; j++)
          ball(red, dx + R() - 0.5, dy - 0.69 * h, dz + R() - 0.4, 0.115, 0.126, 0.116)
    }
  }
  tree(0, -12, 1.68)
  for (const [x, z] of [
    [-10, 3 - 4],
    [-10, 11],
    [10, 9],
    [6, -10],
    [16, 10],
    [-16, -10],
    [-9, -12],
    [-5, 17],
    [7, 18],
    [-5, -6],
    [-14, 15],
    [17, 16],
    [2, -20],
  ])
    tree(x, z, 0.86 + R() * 0.55)
  for (let x = 10; x < 18; x += 3.5) for (let z = -12; z < -5; z += 5) tree(x, z, 0.8, true)
  function stall(x, z, c) {
    block(x, z, 3.5, 2)
    for (let s of [-1, 1]) for (let t of [-1, 1]) cyl(wood, x + s * 1.54, 1.34, z + t * 0.8, 0.072, 2.7)
    box(oak, x, 0.54, z, 3.23, 1, 1.51)
    box(wood, x, 1.02, z, 3.48, 0.105, 1.73)
    for (let i = -4; i <= 4; i++) {
      let C = i % 2 ? cream : c
      box(C, x + i * 0.41, 2.72, z, 0.408, 0.11, 2.58, 0.27)
      box(C, x + i * 0.41, 2.27, z + 1.22, 0.408, 0.25, 0.1)
      rock(C, x + i * 0.41, 2.13, z + 1.22, 0.205, 0.14, 0.05)
    }
    for (let i = 0; i < 4; i++) {
      let a = x + (i - 1.5) * 0.785
      cyl(ash, a, 1.14, z + 0.23, 0.27, 0.146, 1.29)
      for (let j = 0; j < 3; j++) {
        let X = a + 0.147 * sin(j * 2.1),
          Z = z + 0.23 + 0.147 * cos(j * 2.1)
        ball(i < 3 ? red : gold, X, 1.32, Z, 0.153, 0.152, 0.15)
        leaf(leafy, X + 0.03, 1.49, Z, 0.08, 0.035, 0.034)
      }
    }
  }
  stall(-3, -5.52, 0xf4952d)
  stall(3, -5.86, 0x3aa594)
  for (let i = 0; i < 4; i++) {
    const x = 4.3 + (i % 2) * 1.46,
      z = 8.25 + Math.floor(i / 2) * 2.92
    box(oak, x, 0.16, z, 1.33, 0.32, 1.27)
    box(wood, x, 0.31, z, 1.2, 0.08, 1.16)
    let kind = house.beds[i]
    for (let j = 0; j < 5; j++) {
      const X = x + (R() - 0.5) * 0.9,
        Z = z + R() - 0.5
      leaf(leafy, X, 0.45, Z, 0.18, kind ? 0.36 : 0.14, 0.2)
      if (kind) rock([gold, red, cream, blue, 0xf57ac3][kind], X, 0.76, Z, 0.138, 0.13, 0.15)
    }
  }
  if (house.lamps)
    for (let i = -3; i < 4; i++) {
      line(wood, i * 1.3, 3.5, 10, i * 1.3, 3, 10, 0.03)
      ball(gold, i * 1.3, 2.8, 10, 0.24, 0.32, 0.24)
    }
  for (let i = 0; i < 660; i++) {
    let x = -17 + R() * 9,
      z = -13 + R() * 7
    if (Math.abs(x + 11) < 1 && Math.abs(z + 8) < 1) continue
    let y = height(x, z)
    G.blade(pick([0xffce54, 0xe5ad37, 0xffe581]), x, y + 0.51, z, 0.074, 0.66, 0.067, 0, 0, R() * 0.36)
  }
  for (let i = 0; i < 2400; i++) {
    let x = R() * 42 - 21,
      z = R() * 39 - 20
    if (
      Math.abs(x) < 1.48 ||
      (z > 1.68 && z < 6.3) ||
      (Math.abs(z - 10) < 1.22 && Math.abs(x) < 6) ||
      Math.abs(z + 3) < 1.24
    )
      continue
    let y = height(x, z),
      h = 0.08 + R() * 0.22
    for (let j = 0; j < 2; j++)
      F.blade(
        pick([0x85ac35, 0x629735, 0xb2c93f]),
        x + j * 0.065,
        y + 0.06,
        z,
        0.042,
        h,
        0.044,
        0,
        0,
        (j - 0.5) * 1.03,
      )
    if (i % 3 === 0)
      F.blade(
        pick([cream, 0xfffceb, 0xffce25, 0xffbd35, 0xb394ff]),
        x,
        y + h + 0.056,
        z,
        0.086,
        0.061,
        0.082,
      )
  }
  const wheat = G.finish(root, false),
    grass = F.finish(root, false)
  // Keep transparent pollen in a single draw, simulate drifting in the vertex shader.
  const pts = new T.BufferGeometry()
  const dust = []
  for (let i = 0; i < 370; i++) dust.push(36 * R() - 18, 4.5 * R() + 0.4, 36 * R() - 18)
  pts.setAttribute('position', new T.Float32BufferAttribute(dust, 3))
  const motes = new T.Points(
    pts,
    new T.PointsMaterial({
      size: 0.041,
      color: 0xfff9ba,
      transparent: true,
      opacity: 0.86,
      depthWrite: false,
    }),
  )
  root.add(motes)
  const pin = group(root, 2.06, 1.85, 12)
  line(wood, 2.06, 0.97, 12, 2.06, 1.91, 12, 0.038)
  for (let i = 0; i < 6; i++)
    W.leaf(
      i % 2 ? blue : gold,
      0.26 * cos((i * PI) / 3),
      0.26 * sin((i * PI) / 3),
      0,
      0.12,
      0.22,
      0.061,
      0,
      0,
      (i * PI) / 3 + 0.94,
    )
  W.ball(0xffd877, 0, 0, 0.061, 0.096, 0.096, 0.086)
  W.finish(pin)
  A.finish(root)
  return (t, flow = 5, dt) => {
    motes.position.set(sin(t * 0.45), sin(t * 0.67) * 0.28, cos(t * 0.32))
    pin.rotation.z = t * 1.38
    wheel.rotation.z += flow * 0.12 * dt
    ripples.position.x = 0.66 * sin(t)
    wheat.position.x = 0.113 * sin(t * 1.97)
    grass.position.x = 0.03 * sin(t * 2.1)
  }
}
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
