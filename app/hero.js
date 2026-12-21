import { footfall, hipCurve, maxHip, solveLeg, smooth, strideLength, tau, mix } from './gait.js'
import { surface } from './places.js'
import * as T from 'three'
import { kit, group } from './mesh.js'
import { shape, painted, contact, bindRig } from './models.js'
const { sin, cos, abs } = Math
const ease = (v, t, k, dt) => v + (t - v) * (1 - Math.exp(-dt * k))
export function hero(parent, id, wear = []) {
  const girl = id === 'mq' || id === 'ma',
    adult = id === 'ma' || id === 'pa'
  const key = girl ? 'mq_' : 'iz_',
    root = group(parent)
  const stature = adult ? (girl ? 0.958 : 1.018) : girl ? 0.835 : 0.726
  root.scale.setScalar(stature)
  const levels = []
  const { joints, skeleton } = bindRig(root, key)
  function piece(name) {
    const m = new T.SkinnedMesh(shape(key + name), painted(name, wear.includes('coat')))
    m.bind(skeleton, new T.Matrix4())
    // Animated sections share a conservative bound. Avoid rebuilding a posed
    // bounding sphere per vertex every frame and cull the party by root.
    m.boundingSphere = new T.Sphere(new T.Vector3(0, 1.18, 0), 1.75)
    root.add(m)
    m.name = key + name
    m.castShadow = !['Skin', 'Blink', 'Eyes', 'Laugh', 'Grin'].includes(name)
    if (!['Grin', 'Laugh', 'Blink', 'Eyes'].includes(name))
      levels.push({
        mesh: m,
        dense: m.geometry,
        light: shape(key + name + 'Far'),
        head: name === 'Skin' || name === 'Locks',
      })
    return m
  }
  const {
    Pelvis: hips,
    Spine: spine,
    Chest: chest,
    Neck: neck,
    Head: head,
    Pack: bag,
    Hem: cloth,
  } = joints
  head.scale.setScalar(adult ? 0.824 : girl ? 0.936 : 0.987)
  piece('Body')
  piece('Skin')
  const eyes = piece('Eyes'),
    blink = piece('Blink'),
    grin = piece('Grin'),
    laugh = piece('Laugh'),
    hair = piece('Locks')
  const dress = girl && piece('Skirt'),
    plait = girl && piece('Braid')
  piece('Satchel')
  let tier = 0
  function detail(distance, reduced) {
    const d = distance / stature
    const near = reduced ? 3.62 : 5.6
    const next =
      d < near + (tier === 0 ? 0.3 : -0.28) ? 0 : !reduced && d < (tier <= 1 ? 12.1 : 11.5) ? 1 : 2
    if (tier === next) return
    tier = next
    for (const part of levels)
      part.mesh.geometry = tier === 2 || (tier === 1 && part.head) ? part.light : part.dense
  }
  const limbs = [-1, 1].map((s) => {
    const side = s < 0 ? 'L' : 'R'
    return {
      s,
      leg: joints['Hip' + side],
      knee: joints['Shin' + side],
      boot: joints['Foot' + side],
      toe: joints['Toe' + side],
      arm: joints['Upper' + side],
      elbow: joints['Elbow' + side],
      shoulder: joints['Collar' + side],
      wrist: joints['Wrist' + side],
      fingers: joints['Fingers' + side],
      ankle: {},
      pose: {},
    }
  })
  const shadow = contact(root, 0.45, 0.39)
  const { cyl, ball, leaf, line, finish } = kit()
  if (wear.includes('hat')) {
    cyl(0xf1c068, 0, 0.149, 0, 0.366, 0.021, 1, 32)
    cyl(0xf5cb78, 0, 0.24, 0, 0.263, 0.206, 0.67, 26)
    cyl(girl ? 0x4166a9 : 0x126170, 0, 0.185, 0, 0.259, 0.043, 0.931, 26)
    finish(group(head, 0, 0.142))
  }
  const wings = [-1, 1].map((s) => {
    const wing = group(chest, 0, 0.128, -0.334)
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
  let cycle = girl ? 0.16 : 0,
    move = 0,
    run = 0,
    sit = 0,
    hi = 0,
    yay = 0,
    heart = 0,
    flight = 0,
    lag = 0
  function animate(t, dt, speed, action, jump = 0, waveSide = 1) {
    const phase = t + (girl ? 1.31 : 0)
    const locomotion = action === 'sit' ? 0 : Math.min(speed, 4.58)
    run = ease(run, smooth(2.18, 3.9, locomotion), 10, dt)
    move = ease(move, smooth(0.01, 1.44, locomotion), 13, dt)
    lag = ease(lag, move, 6, dt)
    sit = ease(sit, action === 'sit' ? 1 : 0, 11, dt)
    hi = ease(hi, action === 'hi' ? 1 : 0, 13, dt)
    yay = ease(yay, action === 'yay' ? 1 : 0, 13, dt)
    heart = ease(heart, action === 'heart' ? 1 : 0, 13, dt)
    flight = ease(flight, smooth(0, 0.39, jump), 21, dt)
    cycle = (cycle + (dt * locomotion) / (stature * strideLength(run))) % 1
    const stride = cycle * tau,
      step = cos(stride - 0.397) * move,
      sway = sin(stride - 0.136) * move
    const breath = sin(phase * 2.18),
      spring = 0.5 - 0.5 * cos(2 * stride - run * 1.63)
    let pelvis = mix(0.883, hipCurve(cycle, run), move)
    for (const { s, ankle } of limbs) {
      footfall((cycle + (s < 0 ? 0.5 : 0)) % 1, run, ankle)
      ankle.z *= move
      ankle.pitch *= move
      ankle.y = mix(0.16, ankle.y, move)
      if (shadow.material.uniforms.outdoors.value) {
        // Two planted contact lobes share the projected body shadow's single draw.
        shadow.material.uniforms.soles.value[s < 0 ? 0 : 1].set(
          s * 0.109,
          ankle.z + 0.046,
          (1 - smooth(0.169, 0.291, ankle.y)) * (1 - flight) * (1 - sit),
        )
        const a = root.rotation.y
        const z = root.position.z + (ankle.z * cos(a) - s * 0.109 * sin(a)) * stature
        ankle.y += (surface(root.position.x, z) - root.position.y) / stature
      }
      pelvis = Math.min(pelvis, maxHip(ankle))
    }
    hips.position.y = mix(pelvis, 0.479, sit) + jump / stature + yay * 0.115 * Math.abs(sin(t * 6.6))
    hips.position.x = 0.022 * sway
    hips.rotation.set(0, -step * 0.079, 0.033 * step)
    const lean = 0.013 * breath + move * (0.06 + 0.164 * run) - 0.088 * sit + 0.094 * flight
    spine.rotation.set(lean * 0.54, 0.105 * step, -0.044 * step)
    chest.rotation.set(
      lean * 0.46,
      0.122 * step - 0.032 * sin(phase * 1.53),
      -0.041 * step + 0.018 * breath,
    )
    chest.scale.y = 1 + 0.008 * breath
    neck.rotation.set(-lean * 0.36, -0.05 * step + 0.028 * sin(phase * 1.27), 0.016 * sway)
    head.rotation.set(
      0.024 * sin(phase * 2.4) - move * (0.026 + 0.089 * run) + 0.014 * sin(2 * stride - 0.85) * move,
      0.09 * sin(phase * 1.24) - 0.111 * step,
      0.096 * hi * waveSide + 0.029 * sin(phase * 1.71) - 0.016 * sway,
    )
    const lid = Math.max(
      1 - smooth(0.025, 0.114, abs(sin(phase * 0.89 + 1.06))),
      smooth(0.38, 0.78, yay),
    )
    eyes.material.uniforms.lid.value = lid
    eyes.visible = lid < 0.862
    blink.visible = !eyes.visible
    stool.visible = sit > 0.011
    stool.scale.y = Math.min(1, 1.35 * sit)
    const smile = Math.max(hi, yay, heart, girl ? 0 : smooth(0.05, 0.62, sin(phase * 1.64)))
    grin.visible = smile < 0.125
    laugh.visible = !grin.visible
    laugh.material.uniforms.lid.value = smile
    hair.material.uniforms.gust.value.set(2.2 * phase + stride, 0.0022 + run * 0.011 + move * 0.005)
    if (plait) plait.material.uniforms.gust.value.set(phase * 1.9 + stride, 0.011 + lag * 0.041)
    if (girl) {
      for (let j = 0; j < 3; j++) {
        const joint = joints['Plait' + j]
        joint.rotation.x =
          0.026 + lag * (0.071 + 0.122 * run) + (0.078 * lag + 0.012) * sin(2 * stride - 1.06 - j * 0.74)
        joint.rotation.z =
          0.112 * lag * sin(stride - 0.813 - j * 0.473) + 0.023 * sin(phase * 1.87 - j * 0.38)
      }
      cloth.rotation.x = 0.034 * step
      cloth.rotation.z = 0.041 * sway + 0.013 * breath
      cloth.rotation.y = -0.052 * sway
      dress.material.uniforms.gust.value.set(phase * 2.38 + stride, 0.007 + 0.018 * lag + 0.012 * run)
      dress.material.uniforms.drape.value.set(
        move * (0.137 + 0.123 * run) + abs(step) * 0.039 + 0.113 * flight,
        sit,
      )
    }
    bag.position.y = 0.081 + move * (0.011 + 0.014 * run) * sin(stride * 2 - 1.22)
    bag.rotation.z = 0.056 * sway
    bag.rotation.x = girl ? 0.051 * step : 0.042 * lag
    for (const { leg, knee, boot, toe, arm, elbow, shoulder, wrist, fingers, s, ankle, pose } of limbs) {
      solveLeg(ankle, pelvis, pose)
      leg.rotation.x = mix(mix(pose.thigh, -0.586 - 0.398 * s, flight), -1.52, sit)
      knee.rotation.x = mix(mix(pose.shin, 0.958 - 0.256 * s, flight), 1.44, sit)
      boot.rotation.x = mix(mix(pose.foot, 0.069, flight), 0.628, sit)
      toe.rotation.x = -0.18 * move * smooth(0.16, 0.495, ankle.pitch) * (1 - flight)
      const swing = cos(stride - 0.34) * s * move
      const wave = s === waveSide ? hi : 0
      const raise = 2.03 * yay + wave * (1.341 + 0.043 * sin(t * 5.6))
      shoulder.rotation.set(0, -0.086 * swing, s * (0.031 * move + 0.047 * sway + 0.104 * raise))
      arm.rotation.x =
        (0.375 + 0.39 * run) * swing +
        0.24 * run -
        0.769 * heart -
        (girl ? 0.537 : 0.466) * sit -
        0.32 * wave
      arm.rotation.y = -s * (0.042 + 0.156 * move + 0.288 * heart)
      arm.rotation.z = s * (0.14 + 0.024 * breath + 0.06 * move + raise + 0.42 * flight + 0.076 * sit)
      elbow.rotation.set(
        -0.144 -
          (0.27 + 0.79 * run) * move +
          0.171 * swing -
          0.95 * heart -
          0.22 * wave -
          (girl ? 0.617 : 0.541) * sit,
        0,
        s * (0.19 * yay + wave * (1.043 + 0.226 * sin(t * 9.8)) - 0.394 * heart - 0.324 * sit),
      )
      wrist.rotation.set(
        0.093 * lag * sin(stride - 0.75) * s + 0.12 * heart,
        s * 0.126 * lag,
        s * (0.033 * breath + 0.043 * lag * sin(stride - 0.92) + wave * 0.294 * sin(t * 9.8 - 0.6)),
      )
      fingers.rotation.x = -0.07 - 0.217 * lag - 0.154 * run + 0.146 * wave
    }
    wings.forEach((wing, i) => (wing.rotation.y = (i ? 1 : -1) * (0.22 + 0.23 * sin(phase * 5))))
    cat.position.set(0.77, 0.09 * move * spring, -0.64 - 0.081 * sin(t * 3))
    shadow.scale.setScalar(Math.max(0.4, 1 - jump * 0.31 - flight * 0.072))
  }
  animate(0, 0, 0, '')
  return { root, animate, detail, shadow, joints, skeleton, wear: wear.join() }
}
