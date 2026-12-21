import test from 'node:test'
import assert from 'node:assert/strict'
import { footfall, hipCurve, maxHip, solveLeg, strideLength } from '../app/gait.js'
const { abs, cos, sin, min, max } = Math
function close(a, b, tol = 1e-6) {
  assert.ok(abs(a - b) < tol, `${a} differs from ${b}`)
}
function sample(phase, run) {
  const foot = {}
  footfall(phase, run, foot)
  return foot
}
function clearance(foot) {
  return foot.y - 0.16 * cos(foot.pitch) - max(-0.082 * sin(foot.pitch), 0.181 * sin(foot.pitch))
}
test('脚跟着地和脚尖离地期间，支撑脚跟随实际行进距离后移，步态首尾连续', () => {
  for (const run of [0, 0.25, 0.5, 0.75, 1]) {
    const stride = strideLength(run)
    const start = sample(0, run),
      end = sample(1, run)
    for (const key of ['y', 'z', 'pitch']) close(start[key], end[key])
    for (let i = 1; i <= 100; i++) {
      const t = ((0.695 / stride) * i) / 100
      const foot = sample(t, run)
      close(start.z - foot.z, stride * t)
      close(clearance(foot), 0)
    }
    const eps = 1e-5
    close((end.z - sample(1 - eps, run).z) / eps, -stride, 0.002)
  }
})
test('平地双腿逆向求解还原靴底的高度和朝向，走跑混合时避免骨盆突降', () => {
  for (let i = 0; i <= 20; i++) {
    const run = i / 20
    let flight = 0
    for (let t = 0; t < 1000; t++) {
      const phase = t / 1000
      const legs = [sample(phase, run), sample((phase + 0.5) % 1, run)]
      const goal = hipCurve(phase, run)
      const y = min(goal, ...legs.map(maxHip))
      assert.ok(goal - y < 0.014, `hip drop ${goal - y} at ${phase}, ${run}`)
      if (legs.every((f) => clearance(f) > 0.001)) flight++
      for (const foot of legs) {
        const pose = {}
        solveLeg(foot, y, pose)
        const a = pose.thigh,
          b = a + pose.shin
        close(foot.z, -0.425 * sin(a) - 0.3 * sin(b))
        close(foot.y, y - 0.425 * cos(a) - 0.3 * cos(b))
        close(foot.pitch, b + pose.foot)
        assert.ok(clearance(foot) > -1e-6)
      }
    }
    if (i === 0) assert.equal(flight, 0)
    if (i === 20) assert.ok(flight > 200)
  }
})
