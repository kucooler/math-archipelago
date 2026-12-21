import { metres, bridges } from './places.js'
// Exterior navigation lives in metres, while map icons and saved positions
// use two-metre cells. A sparse spatial index avoids scanning the whole forest.
export function obstacles(out) {
  const cells = new Map(),
    sizes = out ? metres : 1
  const key = (x, z) => Math.floor(x / 6) * 128 + Math.floor(z / 6)
  function add(x, z, w, d, angle = 0) {
    x *= sizes
    z *= sizes
    w *= sizes
    d *= sizes
    const c = Math.cos(angle),
      s = Math.sin(angle)
    const rect = [x, z, w, d, c, s]
    const width = Math.abs(c) * w + Math.abs(s) * d
    d = Math.abs(c) * d + Math.abs(s) * w
    w = width
    for (let i = Math.floor((x - w / 2 - 1) / 6); i <= Math.floor((x + w / 2 + 1) / 6); i++)
      for (let j = Math.floor((z - d / 2 - 1) / 6); j <= Math.floor((z + d / 2 + 1) / 6); j++) {
        const id = i * 128 + j
        if (!cells.has(id)) cells.set(id, [])
        cells.get(id).push(rect)
      }
  }
  function blocked(x, z, camera = false) {
    const nearby = cells.get(key(x, z))
    if (!nearby) return false
    const radius = camera ? 0.34 : 0.193
    for (const [a, b, w, d, c, s] of nearby)
      if (
        (!camera || d > 2 || (w < 1 && d < 1)) &&
        Math.abs(c * (x - a) - s * (z - b)) < w / 2 + radius &&
        Math.abs(s * (x - a) + c * (z - b)) < d / 2 + radius
      )
        return true
    return false
  }
  function free(x, z) {
    if (out) {
      if (Math.max(Math.abs(x), Math.abs(z)) > 80) return false
      if (
        z > 1.83 * metres &&
        z < 6.17 * metres &&
        !bridges.some((b) => Math.abs(b * metres - x) < 1.101 * metres)
      )
        return false
    } else if (Math.abs(x) > 6 || Math.abs(z) > 4.65) return false
    return !blocked(x, z)
  }
  // A free midpoint can still cut a corner of a rotated house. Test the
  // whole step on both box axes and the segment normal (separating axes).
  // Steps span at most 1.28 m per axis, so the centre cell has all candidates.
  function clear(x, z, u, v) {
    const mx = (x + u) * 0.5,
      mz = (z + v) * 0.5,
      nearby = cells.get(key(mx, mz))
    if (!nearby) return true
    const dx = (u - x) * 0.5,
      dz = (v - z) * 0.5
    for (const [a, b, w, d, c, s] of nearby) {
      const hx = w / 2 + 0.193,
        hz = d / 2 + 0.193
      const tx = c * (mx - a) - s * (mz - b),
        vx = c * dx - s * dz
      if (Math.abs(tx) >= hx + Math.abs(vx)) continue
      const tz = s * (mx - a) + c * (mz - b),
        vz = s * dx + c * dz
      if (Math.abs(tz) >= hz + Math.abs(vz)) continue
      if (Math.abs(tx * vz - tz * vx) <= hx * Math.abs(vz) + hz * Math.abs(vx)) return false
    }
    return true
  }
  return { add, blocked, free, clear }
}

// A* with parent links. The grid is anchored at the player's exact start,
// so resuming at a fractional location never teleports the first step.
export function route(x, z, X, Z, { free, clear }, out = true) {
  const stride = out ? 1 : 0.5
  const stepCost = (dx, dz) => Math.max(dx, dz) + 0.414214 * Math.min(dx, dz)
  const open = [],
    best = new Map()
  function visit(a, b, g, prev) {
    const k = Math.round(a * 2) * 1024 + Math.round(b * 2)
    if (best.get(k)?.g <= g) return
    const score = g + stepCost(Math.abs(a - X), Math.abs(b - Z)) / stride
    const n = { a, b, g, score, prev, k }
    best.set(k, n)
    let l = 0,
      r = open.length
    while (l < r) {
      const i = (l + r) >> 1
      if (open[i].score >= score) l = i + 1
      else r = i
    }
    open.splice(l, 0, n)
  }
  visit(x, z, 0, null)
  while (open.length) {
    let n = open.pop()
    if (best.get(n.k) !== n) continue
    const { a, b } = n
    if (Math.hypot(a - X, b - Z) < stride * 1.09) {
      const points = []
      for (; n; n = n.prev) points.push([n.a, n.b])
      return points.reverse()
    }
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        if (!i && !j) continue
        const u = a + i * stride,
          v = b + j * stride
        if (!free(u, v) || !free((a + u) * 0.5, (b + v) * 0.5)) continue
        if (i && j && (!free(a, v) || !free(u, b))) continue
        if (!clear(a, b, u, v)) continue
        visit(u, v, n.g + (i && j ? Math.SQRT2 : 1), n)
      }
  }
  return []
}
