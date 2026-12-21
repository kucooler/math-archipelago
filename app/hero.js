import * as T from 'three'
import { kit, group } from './mesh.js'
import { shape, painted, contact } from './models.js'
const { sin, cos, abs, PI } = Math
const ease = (v, t, k, dt) => v + (t - v) * (1 - Math.exp(-dt * k))
export function hero(parent, id, wear = []) {
  const girl = id === 'mq' || id === 'ma',
    adult = id === 'ma' || id === 'pa'
  const key = girl ? 'mq_' : 'iz_',
    root = group(parent)
  root.scale.setScalar(adult ? 1.27 : girl ? 1.147 : 1)
  function piece(name, node, x = 0, y = 0, z = 0) {
    const m = new T.Mesh(shape(key + name), painted(name, wear.includes('coat')))
    m.castShadow = !['Skin', 'Blink', 'Eyes', 'Laugh', 'Grin'].includes(name)
    m.position.set(-x, -y, -z)
    node.add(m)
    return m
  }
  const hips = group(root, 0, 0.89),
    chest = group(hips)
  piece('Jacket', chest, 0, 0.89)
  const head = group(chest, 0, 0.854, 0)
  head.scale.setScalar(adult ? 0.81 : girl ? 0.983 : 1.04)
  const skin = piece('Skin', head)
  const eyes = piece('Eyes', head),
    blink = piece('Blink', head),
    grin = piece('Grin', head),
    laugh = piece('Laugh', head)
  const hair = piece('Locks', head)
  let far = false
  function detail(distance, reduced) {
    const cut = reduced ? 4.3 : 8.9
    const next = distance > (far ? cut - 0.6 : cut + 0.45)
    if (next === far) return
    far = next
    hair.geometry = shape(key + (far ? 'LocksFar' : 'Locks'))
    skin.geometry = shape(key + (far ? 'SkinFar' : 'Skin'))
  }
  const braid = group(head, 0, -0.112, -0.225)
  if (girl) piece('Braid', braid, 0, -0.112, -0.225)
  const bag = group(chest, 0, 0.29, -0.16)
  piece('Satchel', bag, 0, 1.18, -0.16)
  const cloth = group(girl ? hips : chest, 0, girl ? 0.152 : 0.582, 0)
  const dress = piece(girl ? 'Skirt' : 'Cape', cloth, 0, girl ? 1.042 : 1.472)
  const limbs = [-1, 1].map((s) => {
    const side = s < 0 ? 'L' : 'R'
    const leg = group(hips, 0.109 * s, 0),
      knee = group(leg, 0, -0.425),
      boot = group(knee, 0, -0.3)
    const arm = group(chest, 0.243 * s, 0.483),
      elbow = group(arm, 0, -0.283)
    piece('Thigh' + side, leg, s * 0.109, 0.89)
    piece('Knee' + side, knee, s * 0.109, 0.465)
    piece('Boot' + side, boot, s * 0.109, 0.165)
    piece('Arm' + side, arm, s * 0.243, 1.373)
    piece('Fore' + side, elbow, s * 0.243, 1.09)
    return { leg, knee, boot, arm, elbow, s }
  })
  const shadow = contact(root, 0.45, 0.39)
  const { cyl, ball, leaf, line, finish } = kit()
  if (wear.includes('hat')) {
    cyl(0xf1c068, 0, 0.149, 0, 0.366, 0.021, 1, 32)
    cyl(0xf5cb78, 0, 0.24, 0, 0.263, 0.206, 0.67, 26)
    cyl(girl ? 0x4166a9 : 0x126170, 0, 0.185, 0, 0.259, 0.043, 0.931, 26)
    finish(head)
  }
  const wings = [-1, 1].map((s) => {
    const wing = group(chest, 0, 0.431, -0.422)
    if (wear.includes('wings')) {
      for (let i = 0; i < 6; i++)
        ball(
          i % 2 ? 0xffdf78 : 0x92f5ed,
          s * (0.482 - 0.042 * i),
          0.151 - 0.089 * i,
          0,
          0.43 - 0.042 * i,
          0.077,
          0.036,
          0,
          0,
          s * (0.82 - 0.24 * i),
        )
      finish(wing)
    }
    return wing
  })
  const cat = group(root)
  if (wear.includes('cat')) {
    ball(0xffdfab, 0, 0.21, 0, 0.18, 0.198, 0.263)
    ball(0xffdfab, 0, 0.42, 0.157, 0.213, 0.183, 0.184)
    for (let s of [-1, 1]) {
      cyl(0xff9762, 0.121 * s, 0.589, 0.17, 0.09, 0.17, 0)
      ball(0x321a24, s * 0.086, 0.421, 0.325, 0.021, 0.034, 0.019)
    }
    line(0xeea024, 0, 0.24, -0.177, 0.069, 0.524, -0.399, 0.05)
    finish(cat)
  }
  const stool = group(root)
  cyl(0x815031, 0, 0.333, 0, 0.272, 0.073, 1, 16)
  cyl(0xc78549, 0, 0.372, 0, 0.274, 0.026, 1, 16)
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      line(0x75492c, x * 0.16, 0.005, z * 0.16, x * 0.129, 0.325, z * 0.129, 0.028, 1.33)
    }
  finish(stool)
  let stride = 0,
    move = 0,
    run = 0,
    sit = 0,
    hi = 0,
    yay = 0,
    heart = 0
  function animate(t, dt, speed, action, jump = 0) {
    const phase = t + (girl ? 1.31 : 0)
    run = ease(run, speed > 3.6 ? 1 : 0, 8, dt)
    move = ease(move, Math.min(1, speed / 2.6), 11, dt)
    sit = ease(sit, action === 'sit' ? 1 : 0, 11, dt)
    hi = ease(hi, action === 'hi' ? 1 : 0, 13, dt)
    yay = ease(yay, action === 'yay' ? 1 : 0, 13, dt)
    heart = ease(heart, action === 'heart' ? 1 : 0, 13, dt)
    stride += dt * (8.9 + run * 3.4) * move
    const step = sin(stride) * move,
      breath = sin(phase * 2.25),
      sway = sin(stride - 0.59) * move
    const spring = 0.5 - 0.5 * cos(stride * 2)
    hips.position.y =
      0.89 -
      0.411 * sit +
      move * ((0.061 + run * 0.047) * spring - 0.033) +
      jump +
      yay * 0.106 * abs(sin(t * 7))
    hips.position.x = 0.022 * sway
    hips.rotation.y = step * 0.104
    chest.rotation.set(
      (0.068 + 0.136 * run) * move - 0.07 * sit + 0.012 * breath,
      -0.204 * step,
      0.025 * sway,
    )
    chest.scale.y = 1 + 0.009 * breath
    head.rotation.set(
      0.027 * sin(phase * 2.4) - move * (0.062 + 0.101 * run),
      0.116 * sin(phase * 1.46) + step * 0.09,
      hi * 0.155 + 0.041 * sin(phase * 1.63),
    )
    eyes.visible = abs(sin(phase * 0.89 + 1.06)) > 0.057 && yay < 0.7
    blink.visible = !eyes.visible
    stool.visible = sit > 0.011
    stool.scale.y = Math.min(1, 1.35 * sit)
    grin.visible = hi + yay + heart < 0.26 && (girl || sin(t * 1.76) < 0.38)
    laugh.visible = !grin.visible
    hair.rotation.x = 0.015 * breath + 0.041 * move * sin(stride * 2 - 0.8)
    braid.rotation.x = 0.078 + move * (0.26 + 0.38 * run) + 0.097 * move * sin(stride * 2 - 0.77)
    braid.rotation.z = 0.252 * sway + 0.047 * sin(phase * 2.2)
    bag.position.y = 0.29 + move * (0.018 + 0.023 * run) * sin(stride * 2 - 0.95)
    bag.rotation.z = 0.061 * sway
    bag.rotation.x = girl ? 0.062 * step : 0.28 * move
    if (!girl) bag.position.z = -0.16 - 0.091 * move
    cloth.rotation.x = girl ? 0.026 * step : 0.38 * move + 0.068 * move * sin(2 * stride - 1.1)
    cloth.rotation.z = 0.065 * sway + 0.02 * breath
    cloth.rotation.y = -(girl ? 0.052 : 0.117) * sway
    cloth.scale.z = 1 + (girl ? 0 : move * 0.15)
    dress.material.uniforms.gust.value.set(phase * 2.38 + stride, 0.008 + 0.027 * move + 0.018 * run)
    dress.material.uniforms.drape.value.set(
      abs(step) * (0.109 + run * 0.152) + move * 0.033 + (jump ? 0.127 : 0),
      sit,
    )
    for (const { leg, knee, boot, arm, elbow, s } of limbs) {
      const flex = Math.max(0, s * cos(stride - 0.39))
      leg.rotation.x =
        step * s * (0.59 + run * 0.23) -
        move * (0.115 + 0.15 * run) -
        sit * 1.52 -
        (jump ? 0.48 + 0.29 * s : 0)
      knee.rotation.x = sit * 1.44 + (0.68 + 0.58 * run) * move * flex * flex + (jump ? 0.58 : 0)
      boot.rotation.x = sit * 0.628 - knee.rotation.x * 0.39 - 0.24 * step * s
      arm.rotation.x = -step * s * (0.47 + run * 0.24) - 0.936 * heart - 0.497 * sit
      elbow.rotation.x = -0.212 - (0.31 + 0.72 * run) * move - 0.963 * heart
      arm.rotation.z =
        s *
        (0.22 +
          0.029 * breath +
          yay * 2.36 +
          (s === 1 ? hi * (2.22 + 0.32 * sin(t * 11)) : 0) +
          (jump ? 0.42 : 0))
    }
    wings.forEach((wing, i) => (wing.rotation.y = (i ? 1 : -1) * (0.22 + 0.23 * sin(phase * 5))))
    cat.position.set(0.77, 0.09 * move * spring, -0.64 - 0.081 * sin(t * 3))
    shadow.scale.setScalar(1 - jump * 0.37)
  }
  animate(0, 0, 0, '')
  return { root, animate, detail, shadow, wear: wear.join() }
}
