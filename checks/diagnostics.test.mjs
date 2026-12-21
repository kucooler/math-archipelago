import { test } from 'node:test'
import assert from 'node:assert/strict'
import { gpuSampler } from '../app/diagnostics.js'

test('设备无计时扩展时保留 FPS，不能用 CPU 的结果冒充 GPU', () => {
  const s = gpuSampler({ getExtension: () => null })
  assert.equal(s.supported, false)
  s.begin(10)
  s.end()
  s.reset()
  assert.equal(s.ms, undefined)
})
test('GPU 计时异步轮询、限制队列、弃置无效读数并让出占用中的计时器', () => {
  let disjoint = false,
    active = null,
    serial = 0,
    deleted = 0,
    available = false
  const gl = {
    getExtension: (name) =>
      name === 'EXT_disjoint_timer_query_webgl2' ? { TIME_ELAPSED_EXT: 1, GPU_DISJOINT_EXT: 2 } : null,
    QUERY_RESULT_AVAILABLE: 3,
    QUERY_RESULT: 4,
    CURRENT_QUERY: 5,
    getParameter: (key) => key === 2 && disjoint,
    isContextLost: () => false,
    getQuery: (key, p) => key === 1 && p === 5 && active,
    createQuery: () => ++serial,
    deleteQuery: () => deleted++,
    beginQuery: (key, q) => {
      assert.equal(active, null)
      active = q
    },
    endQuery: () => {
      assert.ok(active)
      active = null
    },
    getQueryParameter: (q, key) => {
      if (key === 3) return available
      assert.ok(available, 'sync read would stall on slow GPUs')
      assert.equal(key, 4)
      return 1250000 * q
    },
  }
  const s = gpuSampler(gl),
    draw = (t) => {
      s.begin(t)
      s.end()
    }
  for (let i = 0; i <= 1000; i += 50) draw(i)
  assert.equal(serial, 3)
  assert.equal(s.ms, undefined)
  available = true
  draw(1200)
  assert.equal(s.ms, 3.75)
  assert.equal(deleted, 3)
  disjoint = true
  draw(1400)
  assert.equal(s.ms, undefined)
  assert.equal(deleted, 4)
  disjoint = false
  active = 99
  draw(1600)
  assert.equal(active, 99)
  active = null
  draw(1800)
  s.reset()
  assert.equal(deleted, serial)
})
