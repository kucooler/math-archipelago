import { kit, group, rng } from './mesh.js'
const { sin, cos, PI } = Math
const ink = 0x381c24,
  skin = 0xffc194,
  porcelain = 0xfff4df,
  brass = 0xffbd39,
  brown = 0x743920
export function hero(parent, id, wear = []) {
  const k = kit(),
    { silk, ball, line, cyl, leaf, rock, box } = k,
    R = rng(64)
  const girl = ['mq', 'ma'].includes(id),
    tall = ['ma', 'pa'].includes(id),
    coat = wear.includes('coat')
      ? 0xe05532
      : { iz: 0x159884, mq: 0x536fc5, ma: 0x974470, pa: 0x344c80 }[id],
    hair = girl ? 0x733124 : 0x573024
  const root = group(parent),
    torso = group(root, 0, 0.69),
    head = group(torso, 0, 0.76),
    face = group(head, 0, -0.015)
  root.scale.setScalar(tall ? 1.32 : girl ? 1.1 : 1)
  // Soft cheeks, fine hairline, light-catching irises and separate blinking eyelids
  silk(skin, 0, 0.016, 0, 0.344, 0.37, 0.319)
  silk(skin, 0, -0.092, 0.068, 0.307, 0.248, 0.268)
  for (let s of [-1, 1]) {
    ball(skin, s * 0.327, -0.045, 0, 0.058, 0.088, 0.064)
    ball(0xff977e, s * 0.32, -0.055, 0.042, 0.037, 0.045, 0.025)
    silk(0xff967b, s * 0.193, -0.127, 0.261, 0.062, 0.02, 0.01, 0, s * 0.56)
    ball(hair, s * 0.132, 0.041, 0.305, 0.067, 0.012, 0.012, 0, s * 0.38, s * 0.1)
    if (girl) ball(brass, s * 0.342, -0.142, 0.02, 0.025, 0.041, 0.025)
  }
  ball(0xf2a073, 0, -0.121, 0.333, 0.014, 0.014, 0.014)
  k.finish(head)
  for (let s of [-1, 1]) {
    const x = s * 0.124
    silk(ink, x, -0.05, 0.311, 0.076, 0.094, 0.017, 0, s * 0.38)
    silk(porcelain, x, -0.058, 0.316, 0.073, 0.088, 0.016, 0, s * 0.38)
    silk(ink, x, -0.058, 0.33, 0.052, 0.082, 0.017, 0, s * 0.38)
    silk(girl ? 0xb15c27 : 0x16816f, x, -0.071, 0.339, 0.044, 0.066, 0.013, 0, s * 0.38)
    silk(0x202536, x, -0.044, 0.35, 0.032, 0.052, 0.008, 0, s * 0.38)
    ball(0xffffff, x - 0.017, -0.02, 0.359 - s * 0.006, 0.017, 0.021, 0.009)
    ball(0xffebb7, x + 0.015, -0.101, 0.352, 0.01, 0.011, 0.007)
  }
  k.finish(face)
  const smile = group(head, 0, -0.19, 0.319)
  for (let i = -4; i < 4; i++)
    line(
      0x892d2e,
      i * 0.014,
      i * i * 0.00089,
      -i * i * 0.00036,
      (i + 1) * 0.014,
      (i + 1) ** 2 * 0.00089,
      -((i + 1) ** 2) * 0.00036,
      0.006,
    )
  ball(0xc7433d, 0, 0.004, 0, 0.042, 0.008, 0.007)
  k.finish(smile)
  const locks = group(head, 0, 0.05)
  silk(hair, 0, 0.113, -0.057, 0.383, 0.366, 0.371)
  silk(hair, 0, -0.035, -0.182, 0.342, 0.316, 0.246)
  for (let i = 0; i < 30; i++) {
    let t = i * 2.4,
      r = 0.3 + R() * 0.052,
      y = (cos(t) > 0.52 ? 0.211 : -0.021) + R() * 0.116
    let c = [hair, girl ? 0x883d26 : 0x683526, girl ? 0x97472d : 0x753922][i % 3]
    ball(
      c,
      r * sin(t),
      y,
      r * cos(t) - 0.047,
      0.117,
      0.182 + R() * 0.09,
      0.087,
      -0.13,
      t,
      0.24 + R() * 0.46,
    )
    if (cos(t) > 0.54)
      ball(c, r * sin(t), y - 0.04, r * cos(t) + 0.005, 0.071, 0.164, 0.061, 0.22, t, 0.36)
  }
  for (let j = 0; j < 8; j++)
    ball(
      hair,
      0.174 * sin(j * 2.4),
      0.318 + R() * 0.024,
      0.178 * cos(j * 2.4),
      0.094,
      0.153,
      0.102,
      0.89,
      j * 2.4,
      0.36,
    )
  if (wear.includes('hat')) {
    cyl(0xf2bf65, 0, 0.31, 0, 0.52, 0.042, 1, 24)
    cyl(0xf7d887, 0, 0.395, 0, 0.378, 0.24, 0.66, 26)
    cyl(coat, 0, 0.36, 0, 0.37, 0.082, 0.86, 24)
  }
  for (let j = 0; j < 7; j++)
    ball(
      brass,
      0.321 + 0.065 * cos(j * 0.898),
      0.105 + 0.065 * sin(j * 0.898),
      0.214,
      0.032,
      0.037,
      0.03,
    )
  ball(brown, 0.32, 0.106, 0.237, 0.049, 0.049, 0.037)
  k.finish(locks)
  const braid = group(head, 0.056, -0.048, -0.32)
  if (girl) {
    for (let i = 0; i < 10; i++)
      ball(
        i % 2 ? hair : 0x8f4224,
        0.036 * cos(i * PI),
        -0.058 * i,
        -0.012 * i,
        0.118 - 0.005 * i,
        0.115 - 0.004 * i,
        0.102 - 0.004 * i,
        0,
        0,
        i % 2 ? 0.74 : -0.74,
      )
    for (let s of [-1, 1]) ball(brass, 0.082 * s, -0.53, -0.131, 0.093, 0.047, 0.049, 0, 0, s * 0.41)
    ball(hair, 0, -0.621, -0.136, 0.072, 0.105, 0.057)
    k.finish(braid)
  }
  cyl(skin, 0, 0.45, 0, 0.095, 0.17)
  ball(porcelain, 0, 0.239, 0, 0.241, 0.319, 0.166)
  cyl(coat, 0, 0.11, 0, 0.247, 0.26, 0.83, 20)
  cyl(brown, 0, 0.054, 0, 0.249, 0.068, 0.991, 20)
  box(brass, 0, 0.055, 0.245, 0.086, 0.073, 0.024)
  ball(coat, 0, 0.433, -0.037, 0.31, 0.101, 0.22)
  ball(brass, 0, 0.4, 0.176, 0.061, 0.061, 0.041)
  for (let s of [-1, 1]) line(brown, s * 0.183, 0.45, 0.089, s * 0.135, 0.084, 0.185, 0.023)
  k.finish(torso)
  const cloak = group(torso, 0, 0.39, -0.168),
    bag = group(torso, 0.08, 0.198, -0.27)
  if (girl) {
    cyl(coat, 0, -0.522, 0.158, 0.37, 0.445, 0.56, 26)
    cyl(porcelain, 0, -0.747, 0.158, 0.376, 0.057, 0.965, 26)
    cyl(brass, 0, -0.68, 0.158, 0.352, 0.025, 0.973, 26)
  } else {
    for (let j = -5; j <= 5; j++) {
      ball(coat, j * 0.052, -0.224, -0.038, 0.104, 0.343, 0.064, 0.21, 0, j * 0.078)
      ball(brass, j * 0.076, -0.529, -0.11, 0.045, 0.018, 0.029)
    }
  }
  if (wear.includes('wings'))
    for (let s of [-1, 1])
      for (let j = 0; j < 4; j++) {
        ball(
          j % 2 ? 0xffdf78 : 0x92f5ed,
          s * (0.61 - 0.042 * j),
          0.151 - 0.12 * j,
          -0.293,
          0.43 - 0.046 * j,
          0.116,
          0.046,
          0,
          0,
          s * (0.79 - 0.29 * j),
        )
      }
  k.finish(cloak)
  box(brown, 0, 0, -0.027, 0.346, 0.302, 0.145)
  box(0xc47835, 0, 0.08, -0.124, 0.364, 0.177, 0.044)
  box(brass, 0, -0.02, -0.15, 0.063, 0.067, 0.018)
  k.finish(bag)
  const limbs = [-1, 1].map((s) => {
    const leg = group(torso, s * 0.121, -0.036, 0),
      foot = group(leg, 0, -0.316),
      arm = group(torso, s * 0.25, 0.368),
      hand = group(arm, 0, -0.256)
    cyl(skin, 0, -0.187, 0, 0.078, 0.3, 1.22)
    if (!girl) cyl(0x483039, 0, -0.107, 0, 0.115, 0.292, 0.95)
    k.finish(leg)
    cyl(porcelain, 0, -0.132, 0, 0.081, 0.259)
    cyl(brown, 0, -0.203, 0, 0.092, 0.171, 1.07)
    ball(brown, 0, -0.262, 0.046, 0.098, 0.072, 0.151)
    ball(ink, 0, -0.308, 0.046, 0.1, 0.026, 0.153)
    k.finish(foot)
    ball(porcelain, 0, -0.089, 0, 0.106, 0.158, 0.116)
    cyl(coat, 0, -0.185, 0, 0.105, 0.056)
    ball(skin, 0, -0.24, 0, 0.072, 0.112, 0.075)
    k.finish(arm)
    cyl(skin, 0, -0.082, 0, 0.056, 0.211, 1.18)
    ball(skin, 0, -0.208, 0, 0.074, 0.095, 0.074)
    cyl(brown, 0, -0.129, 0, 0.065, 0.046)
    k.finish(hand)
    return { leg, foot, arm, hand, s }
  })
  const shadow = group(root)
  cyl(0x696745, 0, 0.023, 0, 0.335, 0.009, 1, 28)
  k.finish(shadow, false)
  const cat = group(root)
  if (wear.includes('cat')) {
    ball(creamCat(), 0, 0.21, 0, 0.18, 0.198, 0.263)
    ball(creamCat(), 0, 0.42, 0.157, 0.213, 0.183, 0.184)
    for (let s of [-1, 1]) {
      cyl(0xff9762, 0.121 * s, 0.589, 0.17, 0.09, 0.17, 0)
      ball(ink, s * 0.086, 0.421, 0.325, 0.021, 0.034, 0.019)
    }
    line(brass, 0, 0.24, -0.177, 0.069, 0.524, -0.399, 0.05)
    k.finish(cat)
  }
  function creamCat() {
    return 0xffdfab
  }
  let stride = 0,
    move = 0
  function animate(t, dt, speed, action, jump = 0) {
    let fast = speed > 3.6
    move += (Math.min(1, speed / 2.3) - move) * (1 - Math.exp(-dt * 12))
    stride += dt * (fast ? 13 : 8.4) * move
    const step = sin(stride) * move,
      bob = Math.abs(sin(stride)) * move,
      sit = action === 'sit',
      yay = action === 'yay',
      hi = action === 'hi'
    torso.position.y =
      0.69 +
      0.012 * sin(t * 3) +
      bob * (fast ? 0.085 : 0.044) +
      jump +
      (sit ? -0.27 : yay ? 0.12 * Math.abs(sin(t * 7)) : 0)
    torso.rotation.set((fast ? 0.22 : 0.085) * move, sin(stride) * move * 0.097, 0.027 * step)
    head.rotation.set(
      0.028 * sin(t * 2.4) - move * 0.06,
      0.11 * sin(t * 1.55) - step * 0.055,
      hi ? 0.14 : 0.044 * sin(t * 1.9),
    )
    face.scale.y = Math.abs(sin(t * 0.92)) < 0.066 ? 0.074 : 1
    smile.scale.y = action ? 2.8 + sin(t * 9) : 1
    braid.rotation.x = 0.16 + move * 0.52 + bob * 0.13
    braid.rotation.z = 0.25 * step + 0.084 * sin(t * 3)
    locks.rotation.x = bob * 0.08
    cloak.rotation.x = (girl ? 0.01 : 0.48) * move + 0.067 * bob
    cloak.rotation.z = step * 0.051
    bag.position.y = 0.16 + bob * 0.078
    for (const { leg, foot, arm, hand, s } of limbs) {
      leg.rotation.x = sit ? -1.45 : step * s * (fast ? 0.98 : 0.61) - 0.065 * move - (jump ? 0.56 : 0)
      foot.rotation.x = sit ? 1.27 : Math.max(0, sin(stride + 0.93) * s) * move * (fast ? 1.22 : 0.64)
      arm.rotation.x = -step * s * (fast ? 0.77 : 0.48) - (action === 'heart' ? 1.09 : 0)
      hand.rotation.x = -0.147 - (fast ? 1.08 : 0.27) * move
      arm.rotation.z =
        s * (yay ? 2.47 : hi && s === 1 ? 2.56 + sin(t * 12) * 0.33 : 0.138 + 0.038 * sin(t * 2))
    }
    cat.position.set(0.84, 0.1 * bob, -0.7 - 0.08 * sin(t * 3))
    cat.rotation.y = -0.22
  }
  return { root, animate, wear: wear.join() }
}
