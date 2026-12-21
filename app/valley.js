import * as T from 'three'
import { rng, group } from './mesh.js'
import { paintMap } from './models.js'
import { bridges, height } from './places.js'
const { sin, cos, PI, abs, floor, min } = Math
const tau = 2 * PI
export function horizon(root, bunch) {
  const R = rng(317),
    P = [],
    C = [],
    I = [],
    color = new T.Color()
  const cols = 219
  for (let layer = 0; layer < 4; layer++) {
    for (let j = 0; j <= 7; j++)
      for (let i = 0; i <= cols; i++) {
        const u = (tau * (i % cols)) / cols,
          v = j / 7
        const r = 56 + layer * 12 + v * 18 + sin(u * 8 + layer) * 1.392
        const high =
          11.35 +
          layer * 5.963 +
          1.249 * sin(u * 6 + layer * 2.78) +
          0.711 * cos(u * 17 - layer) +
          0.324 * sin(u * 28 + layer * 5) +
          0.219 * sin(u * 83 + v * 8)
        let y = -2.63 + high * min(v * 1.39, (1 - v) * 4.25)
        if (layer === 0) y += 1.43 * sin(u * 5)
        const x = sin(u) * r,
          z = cos(u) * r,
          k = P.length / 3
        P.push(x, y, z)
        const c = [0x94b844, 0x549d57, 0x268286, 0x24659b][layer]
        color.set(c).multiplyScalar(0.69 + R() * 0.49 + 0.47 * sin(u * 14 + v * 5))
        if (j === 5) color.multiplyScalar(1.14)
        if (layer < 2 && sin(u * 13 + v * 8) > 0.4)
          color.lerp(new T.Color(layer ? 0x7eaf51 : 0xffce52), 0.76)
        C.push(color.r, color.g, color.b)
        if (i && j) I.push(k - cols - 2, k - 1, k, k - cols - 2, k, k - cols - 1)
        if (j > 2 && j <= 5 && layer < 3) {
          const h = 1.272 + R() ** 2 * 3.126
          if (R() < 0.863)
            bunch(R() < 0.66 ? 1 : 0, x, y - 0.63, z, h * 0.812, h, layer ? 0x37755b : 0x4b8736)
          if (j === 5) bunch(0, x + 0.46, y - 0.42, z, h * 1.47, h * 0.87, layer ? 0x489766 : 0x8abd37)
        }
      }
  }
  // Knit the square playable meadow to the circular hills. The small
  // overlap is below the walkable surface, outside the player boundary.
  const border = rng(733)
  for (let side = 0; side < 4; side++) {
    for (let i = 0; i <= 88; i++) {
      const edge = i - 44
      const X = side % 2 ? edge : side === 0 ? -44 : 44
      const Z = side % 2 === 0 ? edge : side === 1 ? -44 : 44
      const base = Math.abs(Z - 4) < 2 ? -0.41 : height(X, Z)
      const k = P.length / 3
      for (let d = 0; d <= 3; d++) {
        const m = [0.974, 1.033, 1.213, 1.67][d]
        const a = border() * 1.93 + 1
        P.push(X * m, base + [-0.74, -0.04, a, -1][d], Z * m)
        color.set([0x548739, 0x89b63d, 0x729f39, 0x628443][d]).multiplyScalar(0.81 + 0.34 * border())
        C.push(color.r, color.g, color.b)
        if (i && d) I.push(k + d - 5, k + d - 1, k + d, k + d - 5, k + d, k + d - 4)
      }
      if (Math.abs(Z - 4) > 2.35) {
        const h = 1.45 + border() * 2.26
        bunch(1, X * 0.959, base - 0.19, Z * 0.959, h * 1.31, h, border() > 0.47 ? 0x68a332 : 0x55873f)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(C, 3))
  g.setIndex(I)
  const mat = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
  mat.onBeforeCompile = (s) => {
    s.uniforms.stipple = { value: paintMap('grain') }
    s.vertexShader =
      'varying vec3 pHill;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\npHill=position;')
    s.fragmentShader =
      'varying vec3 pHill; uniform sampler2D stipple;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
    #include <color_fragment>
    vec2 uv=pHill.xz+pHill.y*.31;
    vec3 field=texture2D(stipple,uv*.094).rgb;
    float furrow=sin(3.44*pHill.y+pHill.x*.53+1.01*sin(pHill.z*.376));
    diffuseColor.rgb*=.523+1.04*field.b+.824*(field.r-.5)+.19*furrow;
   `,
      )
  }
  const hills = new T.Mesh(g, mat)
  root.add(hills)
  // Layered rounded cloud banks along the horizon. The sky and clouds follow
  // the camera while the four ridges have independent parallax.
  for (let j = 0; j < 36; j++) {
    let a = (tau * j) / 36,
      r = 88 + R() * 5,
      w = 24 + R() * 25,
      h = w * (0.49 + R() * 0.39)
    const base = 2 + R() * 7 - h * 0.186
    if (j !== 16) bunch(j % 3 ? 13 : 14, sin(a) * r, base, cos(a) * r, w, h)
  }
  for (let j = 0; j < 13; j++) {
    const a = (tau * j) / 13,
      r = 93
    if (j === 6) continue
    bunch(j % 2 ? 13 : 14, sin(a) * r, 10 + R() * 25, cos(a) * r, 27 + R() * 24, 24 + R() * 19)
  }
  return hills
}
export function canopy(bunch, x, y, z, size, full, apples, A, R, crown) {
  const count = full ? 43 : 13
  for (let i = 0; i < count; i++) {
    const u = i * 2.39996,
      v = Math.sqrt((i + 0.357) / count)
    const r = (full ? 6.728 : 3.054) * v
    const X = x + sin(u) * r * size,
      Z = z + cos(u) * r * size
    const Y = y + (8.167 - 4.101 * v * v + R() * 1.24 - (full ? 0 : 1.344)) * size
    const w = size * (1.12 + R() * 0.734)
    // Small sprays at the edges, deeper blue-green boughs underneath.
    crown(X, Y - 0.077 * w, Z, (full ? 0.937 : 1.036) * w, u)
    const n = full ? 11 : 7
    for (let j = 0; j < n; j++) {
      let t = j * 2.398 + u,
        h = (2 * (j + 0.422)) / n - 1
      const ref = Math.sqrt(1 - h * h)
      const light = h * 0.842 + sin(t) * ref * 0.333 + cos(t) * ref * 0.266 + R() * 0.178
      const c =
        light > 0.84
          ? 0xfff663
          : light > 0.55
            ? 0xdaf53d
            : light > 0.234
              ? 0x9bc72a
              : light > -0.124
                ? 0x629d29
                : light > -0.474
                  ? 0x38852b
                  : 0x22503e
      const s = w * (1.136 + R() * 0.731)
      const dx = sin(t) * ref * w,
        dz = cos(t) * ref * w
      const height = s * (0.63 + 0.316 * R())
      if (full || j % 2 === 0)
        bunch(0, X + dx, Y + w * h * 0.66 - s * 0.314, Z + dz, s * 0.812, height * 0.838, c)
      if (full && light > 0.06) {
        for (let m = 0; m < 2; m++) {
          let a = R() * tau
          bunch(
            0,
            X + dx + 0.567 * cos(a),
            Y + w * h * 0.706 - 0.225,
            Z + dz + 0.497 * sin(a),
            0.948,
            0.736,
            light > 0.52 ? 0xfff566 : 0xaacc28,
          )
        }
      }
    }
    if (apples)
      for (let j = 0; j < 4; j++) {
        const a = R() * tau
        A.leaf(0xe94126, X + w * sin(a), Y - w * 0.504, Z + w * cos(a), 0.128, 0.14, 0.132)
      }
  }
}
export function verge(bunch, A) {
  const R = rng(989),
    pick = (a) => a[floor(R() * a.length)]
  for (const side of [-1, 1]) {
    for (let i = 0; i < 107; i++) {
      const x = -23 + R() * 46,
        z = 4 + side * (1.876 + R() * 0.37)
      if (bridges.some((b) => abs(x - b) < 1.564)) continue
      const r = 0.11 + R() ** 3 * 0.572
      const h = r * (0.46 + R() * 0.506)
      const color = pick([0x849099, 0xb5ae98, 0xd1c6ac, 0x957d6c, 0x787e7b])
      if (r > 0.31) A.rock(color, x, -0.132, z, r, h, r * 0.772, 0.4 * R(), R(), R() * 0.5)
      else A.leaf(color, x, -0.091, z, r, h, r * 0.74, 0.43, R(), 0.21)
      if (r > 0.26) {
        A.leaf(
          0x8ca043,
          x - 0.045,
          h * 0.696 - 0.112,
          z,
          r * 0.685,
          h * 0.268,
          r * 0.586,
          0.09,
          R(),
          0.116,
        )
        bunch(10, x + 0.213, 0.023, 4 + side * 2.304, 0.994, 0.56 + R() * 0.251)
      }
      for (let k = 0; k < 2; k++) {
        const f = pick([3, 4, 5, 6, 10, 11])
        bunch(
          f,
          x + R() * 0.61,
          -0.042,
          4 + side * (2.241 + R() * 0.571),
          0.451 + R() * 0.65,
          0.283 + R() * (f === 11 ? 0.661 : 0.352),
        )
      }
    }
    for (let i = 0; i < 77; i++) {
      let x = side * (1.68 + R() * 5.4),
        z = 12.226 + R() * 1.334
      let h = 0.23 + R() ** 2 * 0.571
      bunch(pick([10, 4, 4, 3, 3, 5, 6]), x, -0.031, z, h * 1.053, h * 0.893)
    }
    // Close foreground spring flowers and mossy stones at the carved gates.
    for (let i = 0; i < 14; i++) {
      let x = side * (2.99 + R() * 1.721),
        z = 12.639 + R() * 0.98
      bunch(i % 2 ? 12 : 10, x, -0.064, z, 0.711 + R() * 0.593, 0.411 + R() * 0.701)
    }
    for (let i = 0; i < 6; i++) {
      const x = side * (3.455 + R() * 1.326),
        z = 12.04 + R() * 0.328
      bunch(7, x, 0, z, 0.884 + R() * 0.217, 0.837 + R() * (side === 1 ? 0.469 : 0.738))
    }
    for (let i = 0; i < 4; i++)
      A.rock(
        i % 2 ? 0x979a92 : 0x838798,
        side * (2.684 + R() * 0.66),
        -0.066,
        13.76 + R() * 0.48,
        0.35 + R() * 0.381,
        0.274 + R() * 0.272,
        0.363,
        R(),
        R(),
        R(),
      )
  }
  for (let j = 0; j < 5; j++) {
    const x = -4.664 + j * 0.241
    bunch(7, x, 0, 10.426 + 0.18 * sin(j * 4.78), 1.01 + R() * 0.165, 1.192 + R() * 0.537)
  }
  // Rough granite footing flanking the wheel. The central gap is the spillway.
  for (let i = 0; i < 19; i++) {
    let x = 5.79 + i * 0.433
    if (abs(x - 8.1) < 0.55 || (x > 8.2 && x < 12.6)) continue
    for (let j = 0; j < 2; j++) {
      A.rock(
        pick([0x8c9393, 0xa3a3a6, 0x9c9185]),
        x + 0.154 * j,
        0.055 + j * 0.287,
        1.798 - R() * 0.184,
        0.342,
        0.286,
        0.355,
        0.274,
        R(),
        R() * 0.42,
      )
    }
    if (i % 2 === 0) bunch(9, x, 0.228, 2.014, 0.723, 0.61, 0xd4e6a3, 0)
  }
  // Reeds, low shrubs and flowering vines break up the open grass.
  for (const [x, z, r] of [
    [-4.59, -1.18, 1.27],
    [-5.71, -2.32, 1.5],
    [5.76, -2.73, 0.79],
    [7.17, 6.92, 0.982],
    [-10.11, 8.2, 1.1],
    [2.62, -10.79, 0.8],
    [-2.69, -11.91, 0.92],
  ]) {
    for (let i = 0; i < 17; i++) {
      const a = i * 2.4,
        d = Math.sqrt(i / 17),
        h = (1.29 - 0.8 * d * d) * r
      const X = x + r * d * cos(a),
        Z = z + r * d * sin(a)
      bunch(0, X, -0.085, Z, h * 1.439, h + 0.19, pick([0x5f9a26, 0x85b833, 0x498529, 0x82a72a]))
      if (i > 7) bunch(i % 2 ? 4 : 5, X, 0.031, Z, 0.706, 0.42 + 0.22 * R())
    }
  }
  // Overhanging boughs frame the view above the gate, leaving the route clear.
  A.line(0x482f25, -9.06, 2.61, 15, -5.47, 3.76, 13.111, 0.288, 0.622)
  A.line(0x50322a, -5.47, 3.76, 13.111, -2.06, 4.05, 13.524, 0.185, 0.48)
  A.line(0x695331, -2.06, 4.05, 13.524, 0.92, 4.39, 13.875, 0.094, 0.09)
  for (let i = 0; i < 24; i++) {
    const x = -5.53 + i * 0.246,
      y = 3.767 + (x + 5.47) * 0.133,
      z = 13.144 + (x + 5.47) * 0.116
    const t = i % 2 ? 1 : -1
    A.line(0x583424, x, y, z, x + 0.29, y - 0.117, z + t * 0.59, 0.039, 0.13, 5)
    for (let j = 0; j < 2; j++)
      bunch(
        15,
        x + 0.176 * j,
        y + R() * 0.379 - 0.543,
        z + t * 0.363 * j,
        0.612 + R() * 0.374,
        0.499 + R() * 0.378,
        j ? 0xc7d479 : 0x679463,
      )
    if (i % 3 === 0) bunch(15, x + 0.41, y - 0.511 - 0.109 * R(), z - 0.42, 0.634, 0.487, 0xfaffb2)
  }
}
export function cottages(bunch, A, x, z, scale, yaw, home) {
  const R = rng(home ? 989 : 55)
  const X = (u, w) => x + (u * cos(yaw) + w * sin(yaw)) * scale
  const Z = (u, w) => z + (w * cos(yaw) - u * sin(yaw)) * scale
  function box(c, u, h, w, a, b, d) {
    A.box(c, X(u, w), h * scale, Z(u, w), a * scale, b * scale, d * scale, 0, yaw)
  }
  // Flower boxes wrap around the side wall facing the stream.
  for (let [u, h] of [
    [-2.09, 1.74],
    [2.09, 1.74],
    [0, 4.257],
  ]) {
    for (let j of [-1, 1]) {
      const U = u + j * 0.292
      bunch(
        9,
        X(U, 2.736),
        (h - 1.127) * scale,
        Z(U, 2.736),
        1.047 * scale,
        0.832 * scale,
        0xffffff,
        yaw,
      )
    }
  }
  for (const side of [-1, 1]) {
    for (let t of [-0.65, 0.651]) {
      box(0x875430, 3.188 * side, 1.12, t, 0.389, 0.23, 1.159)
      bunch(
        9,
        X(3.425 * side, t),
        0.62 * scale,
        Z(3.425 * side, t),
        1.389 * scale,
        0.917 * scale,
        0xffffff,
        yaw + (side * PI) / 2,
      )
    }
    for (let i = 0; i < 8; i++) {
      const w = -1.776 + i * 0.509
      box(i % 2 ? 0xb8a98c : 0x9a8876, 3.043 * side, 0.17, w, 0.206, 0.309, 0.486)
    }
    for (let i = 0; i < 5; i++) {
      const u = side * (2.972 - R() * 0.39)
      bunch(
        8,
        X(u, 2.273 + i * 0.037),
        (2.183 + R() * 0.779) * scale,
        Z(u, 2.273 + i * 0.037),
        0.613 * scale,
        1.183 * scale,
        0xffffff,
        yaw,
      )
    }
  }
  if (home) {
    for (let j = 0; j < 9; j++) {
      const u = -1.331 - j * 0.195
      bunch(
        8,
        X(u, 2.541),
        2.18 + R() * 0.637,
        Z(u, 2.541),
        0.42 + R() * 0.628,
        0.795 + R() * 0.701,
        0xd3dc89,
        yaw,
      )
    }
  }
  // Shutter ironwork, lintels and irregular dressed chimney stones.
  for (let j = 0; j < 8; j++)
    for (let k = 0; k < 2; k++) {
      const w = 0.321 + R() * 0.043
      box(j % 3 ? 0xd8c4a5 : 0xb79572, 1.768 + k * 0.339, 4.585 + j * 0.218, -0.085, w, 0.206, 0.052)
    }
  for (let i = 0; i < 12; i++) box(0x885437, -2.89 + i * 0.513, 3.342, 2.156, 0.093, 0.269, 0.214)
  for (let j = 0; j < 22; j++)
    bunch(
      j % 3 === 0 ? 6 : 10,
      X(-3.219 + R() * 6.435, 2.366),
      0.006,
      Z(0, 2.687) + R() * 0.401,
      0.453,
      0.308 + R() * 0.327,
    )
}
// A light flexible pinwheel on a bamboo stake; angular velocity tracks the breeze.
export function breeze(root, A) {
  const x = 4.136,
    z = 11.5273
  A.line(0xab6836, x, 0.01, z, x, 1.663, z, 0.036, 0.64)
  A.line(0xfac350, x, 1.527, z, x, 1.527, z + 0.212, 0.065)
  const rotor = group(root, x, 1.527, z + 0.159)
  rotor.scale.setScalar(0.651)
  const pos = [],
    col = []
  for (let j = 0; j < 5; j++) {
    const a = (tau * j) / 5
    for (const [p, c] of [
      [
        [
          [0, 0, 0],
          [0.14, 0.464, 0],
          [-0.179, 0.402, 0.026],
        ],
        j % 2 ? 0x1679c9 : 0xffb81d,
      ],
      [
        [
          [0, 0, 0.002],
          [0.14, 0.464, 0],
          [0.178, 0.186, 0.123],
        ],
        j % 2 ? 0x6adaff : 0xffee78,
      ],
    ]) {
      const color = new T.Color(c)
      for (const [x, y, z] of p) {
        pos.push(x * cos(a) - y * sin(a), x * sin(a) + y * cos(a), z)
        col.push(color.r, color.g, color.b)
      }
    }
  }
  const geom = new T.BufferGeometry()
  geom.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geom.setAttribute('color', new T.Float32BufferAttribute(col, 3))
  rotor.add(new T.Mesh(geom, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })))
  A.ball(0xe9a42f, x, 1.527, z + 0.232, 0.051, 0.051, 0.054)
  return (t) => {
    rotor.rotation.z = -t * 1.118 + 0.274 * sin(1.544 * t)
  }
}

// One moving mesh for pale swifts above the ridge, drifting pollen and the
// droplets under the flume. Only two scalar uniforms change during play.
export function air(root, time) {
  const geom = new T.BufferGeometry(),
    pos = [],
    motion = [],
    index = [],
    R = rng(278)
  const flow = { value: 1 }
  function vert(x, y, z, kind, a, b, c) {
    pos.push(x, y, z)
    motion.push(kind, a, b, c)
  }
  for (let i = 0; i < 11; i++) {
    const a = (i < 5 ? 0.26 : 3.592) + i * 0.042
    const y = 14.58 + 2.29 * R(),
      span = 0.483 + 0.497 * R()
    for (const s of [-1, 1])
      for (let j = 0; j <= 4; j++) {
        const k = pos.length / 3,
          t = j * 0.25
        const h = 0.18 * Math.sin(PI * t) + 0.252 * t
        vert(s * t, h, 0, 0, a, y, span)
        vert(s * t, h - (1 - t) * 0.172, 0.099, 0, a, y, span)
        if (j) index.push(k - 2, k - 1, k, k, k - 1, k + 1)
      }
  }
  for (let j = 0; j < 263; j++) {
    const k = pos.length / 3,
      splash = j < 101
    let x = splash ? R() * tau : -14 + R() * 28,
      z = splash ? 0.231 + 0.739 * R() : -15 + R() * 29,
      seed = R()
    for (let p = 0; p < 4; p++)
      vert(p === 0 ? -1 : p === 2 ? 1 : 0, p === 1 ? 1 : p === 3 ? -1 : 0, 0, splash ? 1 : 2, x, z, seed)
    index.push(k, k + 1, k + 2, k + 2, k + 3, k)
  }
  geom.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geom.setAttribute('motion', new T.Float32BufferAttribute(motion, 4))
  geom.setIndex(index)
  const mat = new T.ShaderMaterial({
    uniforms: { time, flow },
    side: T.DoubleSide,
    vertexShader: `
   uniform float time,flow;
   attribute vec4 motion;
   varying vec3 c;
   void main(){
     float a=motion.y,b=motion.z,u=motion.w;
     vec3 p;
     vec2 scale;
     if(motion.x==0.){
       float h=a+time*.037;
       p=vec3(63.*sin(h),b+.73*sin(2.*h+u*8.),-63.*cos(h));
       float flap=sin(3.4*time+u*34.)*.257*abs(position.x);
       p.y+=flap;
       c=vec3(1.,.989,.911);
       scale=vec2(u);
     }else if(motion.x==1.){
       float f=fract(u+time*(1.23+u));
       p=vec3(8.083+cos(a)*b*f,-.087+4.*b*f*(1.-f)*.692,2.263+sin(a)*b*f*.714);
       c=vec3(.911,.988,1.);
       scale=vec2(.013,.029)*(.5+u)*flow;
     }else{
       p=vec3(a+.672*sin(.38*time+u*8.),.822+.43*sin(time+4.*a)+.963*u,b+.37*cos(time*.7+a));
       c=vec3(1.,.925,.58);
       scale=vec2(.013,.016)*(.74+.56*sin(time*1.4+a));
     }
     vec4 view=modelViewMatrix*vec4(p,1.);
     view.xy+=1.69*scale*position.xy;
     gl_Position=projectionMatrix*view;
   }`,
    fragmentShader: 'varying vec3 c;void main(){gl_FragColor=vec4(c,1.);}',
  })
  const mesh = new T.Mesh(geom, mat)
  mesh.frustumCulled = false
  mesh.name = 'Swifts, summer pollen and spray'
  root.add(mesh)
  return (f) => {
    flow.value = Math.min(f / 5, 1)
  }
}
