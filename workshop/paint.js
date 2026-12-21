// Offline illustrations for the game. Draw with Canvas paths at authoring time,
// then use a small set of mipmapped images on every browser, including Safari.
import { trails, trail } from '../app/trails.js'
const { PI, cos, sin, floor, sqrt, min, max, abs } = Math
const tau = PI * 2
let seed
const R = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
const random = (a, b) => a + (b - a) * R()
const pick = (a) => a[floor(R() * a.length)]
let g
function begin(size) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  g = canvas.getContext('2d', { willReadFrequently: true })
}
function oval(x, y, w, h, a, c) {
  g.beginPath()
  g.ellipse(x, y, w, h, a, 0, tau)
  g.fillStyle = c
  g.fill()
}
function path(pts, c, width) {
  g.beginPath()
  g.moveTo(...pts[0])
  for (const p of pts.slice(1)) {
    if (p.length === 2) g.lineTo(...p)
    else if (p.length === 4) g.quadraticCurveTo(...p)
    else g.bezierCurveTo(...p)
  }
  if (width) {
    g.lineWidth = width
    g.strokeStyle = c
    g.stroke()
  } else {
    g.fillStyle = c
    g.fill()
  }
}
function shade(x, y, a, b, colors) {
  const gr = g.createLinearGradient(x, y, a, b)
  colors.forEach((c, i) => gr.addColorStop(i / (colors.length - 1), c))
  return gr
}
function around(x, y, a, fn) {
  g.save()
  g.translate(x, y)
  g.rotate(a)
  fn()
  g.restore()
}
function leaf(x, y, l, w, a, c, vein = false) {
  around(x, y, a, () => {
    path(
      [
        [0, 0],
        [-w, -l * 0.36, -w * 0.442, -l * 0.76, 0, -l],
        [0.14 * w, -l * 0.68, 1.3 * w, -l * 0.56, 0, 0],
      ],
      c,
    )
    path(
      [
        [0, 0],
        [-w, -l * 0.36, -w * 0.442, -l * 0.76, 0, -l],
        [-0.13 * w, -l * 0.35, 0, 0],
      ],
      '#fffbce38',
    )
    if (vein) {
      path(
        [
          [0, 0],
          [-0.15 * w, -l * 0.39, 0, -l * 0.876],
        ],
        '#ffef958f',
        l * 0.019,
      )
      for (let j of [-1, 1])
        for (let t of [0.23, 0.42, 0.63])
          path(
            [
              [0, -l * t],
              [j * w * 0.31, -l * (t + 0.15)],
            ],
            '#f7e89359',
            l * 0.012,
          )
    }
  })
}
function gray(v) {
  v = floor(min(255, max(60, v)))
  return 'rgb(' + v + ',' + v + ',' + v + ')'
}
function oak(pine) {
  // Broken silhouettes with cool, dense cores and lemon sunlit blades.
  const stems = []
  for (let j = 0; j < (pine ? 17 : 12); j++) {
    const a = (j / 12) * tau + 0.1 * R(),
      r = random(79, 174)
    const y = pine ? 438 - j * 22 : 232 + r * sin(a) * 0.89
    const x = pine ? 250 + random(-1, 1) * (0.34 * y + 8) : 251 + r * cos(a)
    path(
      [
        [252, pine ? 492 : 413],
        [(252 + x) / 2, 325, x, y],
      ],
      gray(113),
      pine ? 5 : 3,
    )
    stems.push([x, y])
  }
  for (let j = 0; j < 21; j++) stems.push([random(205, 308), random(96, 394)])
  stems.sort((a, b) => b[1] - a[1])
  for (const [x, y] of stems) {
    const brightness = random(-14, 16)
    for (let k = 0; k < 26; k++) {
      let a = R() * tau,
        r = random(7, pine ? 41 : 59)
      let X = x + r * sin(a),
        Y = y + r * cos(a)
      const size = random(13, 39)
      const lit = 174 + (276 - Y) * 0.289 + brightness + random(-41, 43)
      leaf(X, Y, size, size * random(0.43, 0.8), a + (pine ? PI : 0), gray(lit))
    }
  }
}
const greens = ['#346430', '#46823c', '#7da02c', '#598925', '#86b92e', '#99ba37']
function grass(wheat = false) {
  for (let i = 0; i < (wheat ? 51 : 61); i++) {
    const x = random(59, 453),
      X = x + random(-66, 66)
    const y = random(99, 413) + abs(x - 256) * 0.297
    const w = random(3, 16),
      base = 501 - abs(x - 256) * 0.34 - 51 * Math.sin(i * 78) ** 2
    let c = pick(greens)
    path(
      [
        [x - w * 0.48, base],
        [x - w * 0.81, y + 79, X, y],
        [x + 17, y + 134, x + w * 0.43, base],
      ],
      shade(
        x,
        520,
        x,
        y,
        wheat
          ? ['#a76020', '#d78a31', '#ffe265']
          : ['#849534', c, pick(['#ffed72', '#dded63', '#a6d43b'])],
      ),
    )
  }
  if (wheat)
    for (let i = 0; i < 29; i++) {
      let x = random(35, 465),
        y = random(13, 234),
        a = random(-0.42, 0.21)
      path(
        [
          [x + 45, 512],
          [x + 64, y + 115, x, y],
        ],
        '#d68c37',
        4.2,
      )
      around(x, y, a, () => {
        for (let j = 0; j < 7; j++) {
          let side = j % 2 ? 1 : -1
          leaf(0, j * 12, 36, 14, 0.51 * side, shade(0, 76, 0, 0, ['#aa5926', '#eaa735', '#ffdf6e']))
          path(
            [
              [0, j * 12],
              [side * 27, j * 12 - 52],
            ],
            '#f3c35d',
            1.8,
          )
        }
      })
    }
}
function daisy(x, y, r, kind) {
  const sunflower = kind === 7
  const tones = sunflower
    ? ['#c76a17', '#ffb31b', '#ffd554', '#fff595']
    : kind === 4
      ? ['#bfbfdf', '#fff2d4', '#fff', '#fff']
      : kind === 5
        ? ['#f69314', '#ffd82a', '#ffff8e', '#fffabd']
        : ['#6550a6', '#927de2', '#cab4ff', '#e5ceff']
  around(x, y, random(-0.48, 0.51), () => {
    g.scale(random(0.78, 1), random(0.72, 1))
    for (let ring of [1, 0]) {
      const n = sunflower ? 15 : kind === 6 ? 5 : 9
      for (let i = 0; i < n; i++) {
        const a = (tau * (i + 0.55 * ring)) / n + R() * 0.16
        const l = r * random(0.82, 1.098)
        around(0, 0, a, () => {
          const w = r * (sunflower ? 0.237 : kind === 6 ? 0.694 : 0.352)
          path(
            [
              [0, 0],
              [-w, -0.48 * l, -w * 0.76, -0.876 * l, 0, -l],
              [w * 0.81, -l, w * 0.87, -0.48 * l, 0, 0],
            ],
            shade(0, -r * 0.14, 0, -l, tones.slice(0, ring ? 3 : 4)),
          )
          path(
            [
              [0, -0.27 * l],
              [-0.07 * w, -0.48 * l, 0.016 * w, -0.84 * l],
            ],
            '#fff4bb78',
            r * 0.016,
          )
        })
      }
    }
    const k = r * (sunflower ? 0.441 : 0.258)
    oval(
      0,
      0,
      k,
      k,
      0,
      shade(
        0,
        -k,
        0,
        k,
        sunflower ? ['#774421', '#552719', '#ae4e15'] : ['#fff395', '#ffb221', '#d96912'],
      ),
    )
    for (let j = 0; j < (sunflower ? 166 : 26); j++) {
      const r = sqrt(R()) * k,
        a = j * 2.4
      oval(
        r * cos(a),
        r * sin(a),
        k * 0.052,
        k * 0.065,
        a,
        pick(sunflower ? ['#d58a2b', '#60371e', '#ae5a17'] : ['#ffe36c', '#d88317']),
      )
    }
  })
}
function flowers(k) {
  const big = k === 7
  if (!big) grass()
  for (let j = 0; j < (big ? 1 : 13); j++) {
    let x = big ? 259 : random(55, 454),
      y = big ? 131 : random(75, 333),
      r = big ? 108 : random(19, 53)
    const z = big ? 239 : random(139, 370)
    path(
      [
        [x, y],
        [(x + z) * 0.5 - 13, y + 112, z, 512],
      ],
      big ? '#47672b' : '#558327',
      big ? 18 : 4,
    )
    path(
      [
        [x - 4, y],
        [(x + z) * 0.5 - 19, y + 112, z - 7, 512],
      ],
      '#97b837',
      big ? 6 : 1.2,
    )
    for (let h = 0; h < 4; h++) {
      const q = 0.29 + 0.176 * h
      leaf(
        x + (z - x) * q,
        y + q * (514 - y),
        big ? random(113, 165) : random(55, 122),
        big ? 78 : 46,
        (h % 2 ? 1 : -1) * random(0.71, 1.896),
        pick(greens),
        big,
      )
    }
    daisy(x, y, r, k)
  }
}
function ivy(k) {
  if (k === 8 || k === 9) {
    for (let j = 0; j < 11; j++) {
      const x = random(55, 457),
        d = random(146, 452)
      path(
        [
          [x, 37],
          [x + 39, 141, x, d],
        ],
        '#5e7934',
        7,
      )
      for (let h = d; h > 16; h -= random(16, 42)) {
        let l = random(39, k === 9 ? 74 : 106)
        leaf(
          x + 17 * sin((PI * h) / d),
          h,
          l,
          l * 0.77,
          (R() > 0.5 ? -1 : 1) * random(1.34, 2.98),
          pick(greens),
          k === 8,
        )
      }
    }
    if (k === 9)
      for (let i = 0; i < 41; i++)
        daisy(random(34, 471), random(46, 203), random(16, 49), pick([4, 4, 4, 5, 6]))
  } else if (k === 12) {
    for (let i = 0; i < 68; i++)
      leaf(
        random(74, 446),
        random(194, 507),
        random(93, 159),
        94,
        random(-1.62, 1.67),
        pick(greens),
        true,
      )
    for (let j = 0; j < 7; j++) {
      const X = random(122, 391),
        Y = random(134, 332)
      for (let p = 0; p < 51; p++) {
        let a = p * 2.4,
          r = sqrt(R()) * 101,
          x = X + r * sin(a),
          y = Y + r * cos(a)
        for (let k = 0; k < 4; k++)
          oval(
            x + sin(a + k * 1.571) * 11,
            y + cos(a + k * 1.571) * 11,
            11,
            13,
            -a - k * 1.571,
            pick(y < Y ? ['#c1ccff', '#a09aee', '#879eef'] : ['#615bb4', '#7164c5', '#575fb4']),
          )
        oval(x, y, 3, 3, 0, '#ffefbd')
      }
    }
  } else {
    for (let j = 0; j < 31; j++) {
      let a = random(-1.387, 1.38),
        l = random(211, 491)
      let w = k === 11 ? random(6, 29) : random(24, 50)
      leaf(256 + random(-71, 71), 528, l, w, a, pick(greens), true)
      if (j % 4 === 1 && k === 11) {
        let x = 244 + random(-105, 95),
          y = random(93, 272)
        path(
          [
            [267, 524],
            [x + 27, 299, x, y - 77],
          ],
          '#759929',
          4,
        )
        oval(x, y, 11, 52, -0.14, '#954923')
      }
    }
  }
}
function cloud(alt) {
  g.translate(60, 13)
  g.scale(0.765, 0.935)
  const lobes = []
  function puff(x, y, r, k) {
    lobes.push({ x, y, r })
    if (k > 0)
      for (let j = 0; j < 6; j++) {
        const a = ((j + R()) * tau) / 6
        puff(x + 0.86 * r * cos(a), y + 0.81 * r * sin(a), r * random(0.241, 0.435), k - 1)
      }
  }
  for (let j = 0; j < 8; j++) {
    const x = 84 + j * 49,
      y = 321 - abs(sin(j * 0.433)) ** 2 * (alt ? 111 : 58)
    puff(x, y + random(-17, 14), random(44, 65) + (j === 4 ? 14 : 0), 3)
  }
  lobes.sort((a, b) => a.y - b.y)
  for (let { x, y, r } of lobes) {
    let h = min(1, max(0, (y - 159) / 275))
    oval(
      x,
      y,
      r,
      r * 0.935,
      0,
      shade(x, y - r, x, y + r, [
        '#fffffa',
        h < 0.52 ? '#fffdf6' : '#d6e6fc',
        h < 0.52 ? '#cbdff5' : '#a3bfed',
      ]),
    )
  }
}
function atlas() {
  begin(2048)
  for (let k = 0; k < 16; k++) {
    g.save()
    g.translate((k % 4) * 512, floor(k / 4) * 512)
    g.beginPath()
    g.rect(7, 7, 498, 498)
    g.clip()
    if (k < 2) oak(k === 1)
    else if (k < 4) grass(k === 2)
    else if (k <= 7) flowers(k)
    else if (k <= 12) ivy(k)
    else if (k <= 14) cloud(k === 13)
    else {
      for (let i = 0; i < 66; i++)
        leaf(
          random(98, 412),
          random(99, 391),
          random(58, 126),
          random(47, 87),
          random(0.601, 5.72),
          pick(['#8bae2d', '#588126', '#638921', '#59872f', '#92b32c', '#d4df49']),
          true,
        )
    }
    g.restore()
  }
}
function field() {
  begin(1024)
  g.scale(1024 / 48, 1024 / 48)
  g.translate(24, 24)
  g.fillStyle = '#97bd42'
  g.fillRect(-24, -24, 48, 48)
  for (let i = 0; i < 19700; i++)
    oval(
      R() * 48 - 24,
      R() * 48 - 24,
      R() ** 3 * 1.672 + 0.112,
      R() * 0.53 + 0.05,
      R() * PI,
      pick(['#c8dc602e', '#f6e56541', '#59843836', '#34773f36', '#6584392e']),
    )
  for (let j = 0; j < 32000; j++) {
    let x = R() * 48 - 24,
      z = R() * 48 - 24
    oval(
      x,
      z,
      random(0.036, 0.19),
      0.026,
      R() * 4,
      pick(['#e9fc7e7c', '#97bc3985', '#51872e6a', '#587f2162']),
    )
  }
  for (const [x, z, X, Z, w] of trails) {
    const count = Math.ceil(Math.hypot(X - x, Z - z) * 24)
    for (let i = 0; i <= count; i++) {
      let t = i / count,
        r = w * random(0.76, 0.975)
      let a = x + (X - x) * t,
        b = z + (Z - z) * t
      oval(a, b, r, r, 0, '#c9a777')
      for (let k = 0; k < 10; k++) {
        let f = R() * tau,
          u = r * random(0.968, 1.178)
        oval(a + u * sin(f), b + u * cos(f), R() * 0.166, 0.057, f, '#e5cb9291')
      }
    }
  }
  const used = new Map()
  for (const [x, z, X, Z, w] of trails) {
    const len = Math.hypot(x - X, z - Z)
    const dir = Math.atan2(X - x, Z - z)
    for (let i = 0; i < len * 67; i++) {
      const t = R(),
        side = random(-w, w),
        a = x + (X - x) * t + cos(dir) * side,
        b = z + (Z - z) * t - sin(dir) * side
      const r = random(0.088, 0.43) * (1 - (0.51 * abs(side)) / w)
      const key = (x, z) => floor(x * 2) * 1000 + floor(z * 2)
      let blocked = false
      for (let k = -2; k <= 2; k++)
        for (let h = -2; h <= 2; h++) {
          const others = used.get(key(a + k * 0.5, b + h * 0.5))
          if (others?.some(([p, q, s]) => Math.hypot(a - p, (b - q) * 1.28) < (r + s) * 0.881))
            blocked = true
        }
      if (blocked) continue
      const cell = key(a, b)
      if (!used.has(cell)) used.set(cell, [])
      used.get(cell).push([a, b, r])
      const pts = Array.from({ length: 9 }, (_, i) => {
        const f = (tau * i) / 9
        return [a + cos(f) * r * random(0.84, 1.21), b + sin(f) * r * random(0.602, 0.874)]
      })
      const c = pick(['#d7b591', '#e4c89c', '#ccab87', '#eed1a6', '#ebd4b9', '#d1b89f', '#b49885'])
      path(
        pts.map(([x, z]) => [x - 0.016, z + 0.041]),
        '#75433282',
      )
      path(
        pts.map(([x, z]) => [x + 0.012, z - 0.021]),
        '#fff2cb',
      )
      path(pts, shade(a - r, b + r, a + r, b - r, ['#c8916866', c, c, '#ffe4bd']))
      if (r > 0.231 && R() > 0.6)
        path(
          [pts[1], [a + 0.11, b + 0.08], [a + 0.057, b + 0.062], [a + 0.065, b - 0.02]],
          '#72493370',
          0.014,
        )
    }
  }
  for (let j = 0; j < 47354; j++)
    oval(
      R() * 48 - 24,
      R() * 48 - 24,
      R() * 0.089 + 0.014,
      0.017 + R() * 0.02,
      R() * 2,
      pick(['#fffacf87', '#5d67223e', '#8b623d39', '#ffff8b66']),
    )
  function occlusion(x, z, w, h, d) {
    g.save()
    g.translate(x, z)
    g.scale(w, h)
    let grad = g.createRadialGradient(0, 0, 0.09, 0, 0, 1)
    grad.addColorStop(0, 'rgba(25,38,74,' + d + ')')
    grad.addColorStop(0.68, 'rgba(29,47,88,' + d * 0.66 + ')')
    grad.addColorStop(1, '#29406300')
    g.fillStyle = grad
    g.fillRect(-1, -1, 2, 2)
    g.restore()
  }
  for (const [x, z, w, h, d] of [
    [0.2, -12.5, 6, 4, 0.35],
    [0, -12, 2.34, 2.02, 0.57],
    [9.862, -2.52, 6.28, 4.31, 0.699],
    [-6.5, 7.16, 4.85, 3.53, 0.66],
    [-3.31, -5.82, 2.741, 1.85, 0.539],
    [3.744, -6.044, 2.808, 2.117, 0.516],
    [5, 8.22, 2.24, 1.16, 0.441],
    [5, 11.199, 2.24, 1.26, 0.394],
    [-13.86, -3.85, 3.62, 2.22, 0.37],
    [10, -11, 6.8, 3.94, 0.33],
    [-9.245, 14.98, 4.124, 3.521, 0.43],
    [9.781, 14.861, 5.241, 4.1, 0.36],
  ])
    occlusion(x, z, w, h, d)
  for (let s of [-1, 1]) {
    occlusion(s * 3.65, 12.17, 2.58, 0.36, 0.514)
    for (let j = 0; j < 5; j++) occlusion(s * (1.71 + j * 1.53), 12.379, 0.372, 0.353, 0.481)
    for (let j = 0; j < 140; j++) {
      const x = s * (1.2 + R() * 6.1),
        z = 12.26 + R() * 0.91
      occlusion(x, z, 0.255, 0.298, 0.32)
    }
    for (let i = 0; i < 240; i++) {
      let x = random(-24, 24),
        z = 4 + 2.053 * s
      occlusion(x, z, 0.199 + R() * 0.363, 0.215 + R() * 0.44, 0.349)
    }
  }
  // Distinct leaves and occasional unbroken patches of sun within canopy shade.
  for (const [cx, cz, w, h, d] of [
    [-2.94, 14.11, 6.169, 2.721, 0.555],
    [3.296, 15.86, 3.87, 3.32, 0.53],
    [-2.84, 9.56, 2.024, 2.719, 0.374],
    [0.22, -13.8, 6, 5, 0.42],
    [-10, -2.536, 3.643, 2.89, 0.44],
    [11.8, -10.34, 5.115, 4.76, 0.37],
    [7.93, 13.82, 4.941, 2.815, 0.39],
    [-14.1, -3, 3.123, 3.21, 0.42],
  ]) {
    occlusion(cx, cz, w, h, d * 0.848)
    for (let j = 0; j < w * h * 7.66; j++) {
      const a = R() * tau,
        r = sqrt(R()),
        x = cx + r * cos(a) * w,
        z = cz + r * sin(a) * h
      for (let l = 0; l < 19; l++) {
        let f = R() * tau
        const r = 0.33 * sqrt(R())
        leaf(x + r * cos(f), z + r * sin(f), random(0.078, 0.309), 0.117, f, '#23314c39')
      }
    }
  }
}
function grain() {
  begin(512)
  const data = g.createImageData(512, 512)
  const tile = Float32Array.from({ length: 65536 }, () => R())
  function noise(x, y, n) {
    x *= n
    y *= n
    let i = floor(x),
      j = floor(y),
      u = x - i,
      v = y - j
    u = u * u * (3 - 2 * u)
    v = v * v * (3 - 2 * v)
    const at = (a, b) => tile[(a & (n - 1)) + (b & (n - 1)) * 256]
    return (
      (1 - v) * ((1 - u) * at(i, j) + u * at(i + 1, j)) +
      v * ((1 - u) * at(i, j + 1) + u * at(i + 1, j + 1))
    )
  }
  for (let j = 0; j < 512; j++)
    for (let i = 0; i < 512; i++) {
      let u = i / 512,
        v = j / 512,
        k = (j * 512 + i) * 4
      let w = noise(u, v, 4),
        a = noise(u, v, 16),
        b = noise(u, v, 64),
        c = noise(u, v, 256)
      const h = v + 0.077 * w + 0.024 * noise(u * 0.5, v, 8) + 0.008 * b
      data.data[k] = 255 * (w * 0.18 + a * 0.289 + b * 0.269 + c * 0.172 + R() * 0.09)
      data.data[k + 1] =
        172 +
        sin(h * tau * 23) * 26 +
        sin(h * tau * 57) * 24 +
        sin(h * tau * 108) * 17 -
        71 * sin(h * tau * 9) ** 16 +
        c * 22
      data.data[k + 2] = 255 * min(1, 0.065 + w * 0.385 + a * 0.267 + b * 0.294)
      data.data[k + 3] = 255
    }
  g.putImageData(data, 0, 0)
}
window.bake = (name) => {
  seed = 6512
  ;({ atlas, field, grain })[name]()
  return g.canvas.toDataURL('image/webp', name === 'field' ? 0.89 : 0.93).split(',')[1]
}
