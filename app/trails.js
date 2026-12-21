import { bridges } from './places.js'
const { max, min } = Math
export const trails = [
  [0, 20, 0, -11, 1.29],
  [-7, 10.743, 5, 9.9, 1],
  [0, -3.11, 12, 1.11, 0.96],
  [0, -3.11, -16, -8, 0.89],
  [5, -2, 13, -11, 0.86],
  [0, -8, 6, -14, 0.84],
  ...bridges.slice(1).map((x) => [x, 11, x, -9, 0.93]),
]
export function trail(x, z) {
  let d = 100
  for (const [a, b, c, e, w] of trails) {
    const u = c - a,
      v = e - b,
      t = max(0, min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v)))
    d = min(d, Math.hypot(a + u * t - x, b + v * t - z) - w)
  }
  return d
}
