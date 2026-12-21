// Distances are expressed in the rest rig's metres. +Z is forward. A stance
// foot moves back at the exact speed of the pelvis while its sole rolls.
const { sin, cos, acos, atan2, sqrt, max, min, PI } = Math
export const tau = 2 * PI
export const mix = (a, b, t) => a + (b - a) * t
const clamp = (t) => min(1, max(0, t))
export function smooth(a, b, x) {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export function strideLength(run) {
  return mix(1.327, 2.62, run)
}
export function hipCurve(phase, run) {
  // Peak over the supporting foot when walking, during flight when running.
  const bounce = 0.5 - 0.5 * cos(phase * 2 * tau - run * 1.46)
  return mix(0.776, 0.738, run) + mix(0.086, 0.105, run) * bounce
}
export function footfall(phase, run, out) {
  const stride = strideLength(run),
    stance = 0.695 / stride
  const reach = stance * stride * 0.5
  let lift = 0,
    pitch,
    z
  if (phase <= stance) {
    const u = phase / stance
    z = reach - stride * phase
    const heel = mix(0.155, 0.046, run)
    pitch = -heel * (1 - smooth(0, 0.27, u)) + mix(0.32, 0.521, run) * smooth(0.61, 1, u)
  } else {
    // Swing recovery with matched takeoff and landing velocities. The heel
    // lifts behind the hip before knee drive, then the foot reaches forward.
    const u = (phase - stance) / (1 - stance)
    const s = sin(PI * u)
    z =
      mix(-reach, reach, smooth(0, 1, u)) -
      stride * (1 - stance) * u * (1 - u) * (1 - 2 * u) * (1 - 2.8 * u * (1 - u))
    lift =
      s * s * mix(0.084, 0.271, run) +
      s * s * sin(tau * u) * mix(0.055, 0.139, run) +
      sin(tau * u) ** 2 * mix(0.011, 0.088, run) +
      run * 0.071 * smooth(0.65, 0.867, u) * (1 - smooth(0.934, 1, u))
    pitch =
      mix(0.32, 0.521, run) * (1 - smooth(0, 0.65, u)) +
      s * s * mix(0.18, 0.73, run) -
      mix(0.155, 0.046, run) * smooth(0.44, 0.88, u)
  }
  out.pitch = pitch
  out.z = z
  out.y = 0.16 * cos(pitch) + max(-0.082 * sin(pitch), 0.181 * sin(pitch)) + lift
}
const thigh = 0.425,
  shin = 0.3
export function maxHip(ankle) {
  return ankle.y + sqrt(max(0.001, (thigh + shin - 0.001) ** 2 - ankle.z ** 2))
}
export function solveLeg(ankle, hip, out) {
  const drop = hip - ankle.y,
    z = ankle.z
  const r2 = drop * drop + z * z
  const knee = acos(min(1, max(-1, (r2 - thigh * thigh - shin * shin) / (2 * thigh * shin))))
  const angle = -atan2(z, drop) - atan2(shin * sin(knee), thigh + shin * cos(knee))
  out.thigh = angle
  out.shin = knee
  out.foot = ankle.pitch - knee - angle
}
