import { SkeletonHelper } from 'three'

// Never block on the GPU. Skip samples if the device is behind and drop
// outstanding results on a disjoint event, tab suspension or context loss.
export function gpuSampler(gl) {
  const ext = gl.getExtension('EXT_disjoint_timer_query_webgl2')
  const pending = []
  let active = null,
    last = -Infinity,
    ms
  function reset() {
    if (active) {
      gl.endQuery(ext.TIME_ELAPSED_EXT)
      gl.deleteQuery(active)
      active = null
    }
    for (const q of pending) gl.deleteQuery(q)
    pending.length = 0
    ms = undefined
    last = -Infinity
  }
  function begin(now) {
    if (!ext || now - last < 200 || gl.isContextLost()) return
    last = now
    if (gl.getParameter(ext.GPU_DISJOINT_EXT)) {
      reset()
      return
    }
    while (pending.length && gl.getQueryParameter(pending[0], gl.QUERY_RESULT_AVAILABLE)) {
      const q = pending.shift()
      ms = gl.getQueryParameter(q, gl.QUERY_RESULT) * 1e-6
      gl.deleteQuery(q)
    }
    if (pending.length === 3 || gl.getQuery(ext.TIME_ELAPSED_EXT, gl.CURRENT_QUERY)) return
    active = gl.createQuery()
    if (active) gl.beginQuery(ext.TIME_ELAPSED_EXT, active)
  }
  function end() {
    if (!active) return
    gl.endQuery(ext.TIME_ELAPSED_EXT)
    pending.push(active)
    active = null
  }
  return {
    begin,
    end,
    reset,
    supported: !!ext,
    get ms() {
      return ms
    },
  }
}

export function diagnostics(renderer, scene, actors) {
  const gl = renderer.getContext()
  const timer = gpuSampler(gl)
  const debugInfo = gl.getExtension('WEBGL_debug_renderer_info')
  const software =
    debugInfo &&
    /swiftshader|llvmpipe|software rasterizer/i.test(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL))
  const panel = document.createElement('aside')
  panel.className = 'perf'
  panel.innerHTML =
    '<button class="perfToggle" aria-label="展开性能面板"><i></i><strong>— FPS</strong><span>GPU —</span></button><section hidden><div></div><button class="bones">显示骨骼</button><button class="dismiss">隐藏面板</button></section>'
  const detail = panel.querySelector('section'),
    toggle = panel.querySelector('.perfToggle'),
    bones = panel.querySelector('.bones')
  const lines = new Map()
  let enabled = localStorage.gpuDebug !== 'off',
    skeletons = false,
    started = 0,
    count = 0
  function reset() {
    started = count = 0
    timer.reset()
  }
  function expand(v) {
    detail.hidden = !v
    toggle.setAttribute('aria-expanded', String(v))
    toggle.setAttribute('aria-label', v ? '收起性能面板' : '展开性能面板')
  }
  function show(v) {
    enabled = v
    panel.hidden = !v
    if (!v) rig(false)
    localStorage.gpuDebug = v ? 'on' : 'off'
    reset()
  }
  function rig(v = !skeletons) {
    if (skeletons !== v) bones.textContent = v ? '隐藏骨骼' : '显示骨骼'
    skeletons = v
    for (const [root, helper] of lines)
      if (!v || !root.parent) {
        helper.removeFromParent()
        helper.dispose()
        lines.delete(root)
      }
  }
  toggle.onclick = () => expand(detail.hidden)
  bones.onclick = () => rig()
  panel.querySelector('.dismiss').onclick = () => show(false)
  panel.hidden = !enabled
  expand(false)
  function render(now, camera) {
    if (skeletons) {
      rig(true)
      for (const { root } of Object.values(actors)) {
        if (!lines.has(root)) {
          const h = new SkeletonHelper(root)
          h.material.depthTest = false
          h.renderOrder = 10
          scene.add(h)
          lines.set(root, h)
        }
        lines.get(root).visible = root.visible
      }
    }
    if (!enabled) {
      renderer.render(scene, camera)
      return
    }
    timer.begin(now)
    try {
      renderer.render(scene, camera)
    } finally {
      timer.end()
    }
    if (!started) {
      started = now
      return
    }
    ++count
    if (now - started < 600) return
    const fps = (count * 1000) / (now - started)
    panel.querySelector('strong').textContent = (fps < 10 ? fps.toFixed(1) : Math.round(fps)) + ' FPS'
    panel.querySelector('span').textContent = timer.supported
      ? 'GPU ' + (timer.ms == null ? '…' : timer.ms.toFixed(1) + ' ms')
      : 'GPU N/A'
    const { render, memory } = renderer.info
    detail.querySelector('div').textContent = [
      (software ? 'WebGL 2 · 软件渲染\n分辨率     ' : 'WebGL 2   ') +
        renderer.domElement.width +
        ' × ' +
        renderer.domElement.height,
      '帧间隔     ' + (1000 / fps).toFixed(1) + ' ms',
      '绘制调用   ' + render.calls,
      '三角形     ' + render.triangles.toLocaleString('en-US'),
      '几何 / 纹理  ' + memory.geometries + ' / ' + memory.textures,
      timer.supported ? 'GPU 异步计时' : '当前浏览器未提供 GPU 计时',
    ].join('\n')
    started = now
    count = 0
  }
  return {
    panel,
    render,
    reset,
    rig,
    toggle: () => show(!enabled),
    get enabled() {
      return enabled
    },
    dispose() {
      rig(false)
      reset()
      panel.remove()
    },
  }
}
