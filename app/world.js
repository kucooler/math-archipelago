import { summerSky } from './summer.js'
import * as T from 'three'
import { session as S, api, transmit } from './store.js'
import { hero } from './hero.js'
import { village, indoor } from './land.js'
import { surface, locations, metres, outings, zoneName } from './places.js'
import { group, discard } from './mesh.js'
import { toast, $, close, note } from './ui.js'
import { roles, ids } from '../shared/core.js'
import { diagnostics } from './diagnostics.js'
import { route, obstacles } from './navigation.js'
import { hudClick } from './hud.js'
const { abs, sin, cos, hypot, atan2, PI } = Math,
  clamp = T.MathUtils.clamp
const blend = (a, b, s) => a + atan2(sin(b - a), cos(b - a)) * s
import { loadSummer, disposeSummer } from './models.js'
export async function createWorld(el) {
  await loadSummer()
  const renderer = new T.WebGLRenderer({
      antialias: localStorage.quality !== 'low',
      powerPreference: 'high-performance',
    }),
    canvas = renderer.domElement
  renderer.shadowMap.type = T.PCFShadowMap
  el.appendChild(canvas)
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(49, 1, 0.05, 320),
    sun = new T.DirectionalLight(0xffecd3, 2.674)
  scene.add(sun, sun.target, new T.HemisphereLight(0xfffeff, 0xf5dfd4, 1.775))
  sun.castShadow = true
  sun.shadow.camera.near = 0.2
  sun.shadow.mapSize.set(1024, 1024)
  sun.shadow.normalBias = 0.026
  sun.shadow.bias = -0.00022
  const sky = summerSky()
  scene.add(sky)
  const ctrl = new AbortController(),
    on = (e, k, f) => e.addEventListener(k, f, { signal: ctrl.signal })
  let id = S.data.id,
    exterior,
    map,
    zone = '',
    out,
    blocks,
    tick,
    placeList,
    target,
    path = [],
    yaw = 0,
    pitch = 0.126,
    range = 6.5,
    velocity = new T.Vector2(),
    jump = 0,
    vy = 0,
    action = '',
    until = 0,
    clock = 0,
    portrait = false,
    closeup = 0,
    qualityScale,
    skin
  let joyX = 0,
    joyY = 0,
    run = false,
    keys = {},
    pressed = {},
    prev = performance.now(),
    last = 0,
    check = 0,
    count = 0,
    period = 0,
    water = S.data.house.gates?.reduce((a, b) => a + b, 0) ?? 5
  const actors = {},
    obj = () => actors[id].root,
    debug = diagnostics(renderer, scene, actors)
  let low = matchMedia('(pointer:coarse)').matches
  function resize() {
    camera.aspect = el.clientWidth / el.clientHeight
    camera.updateProjectionMatrix()
    const area = el.clientWidth * el.clientHeight
    const budget = localStorage.quality === 'high' ? 3200000 : low ? 1180000 : 2060000
    renderer.setPixelRatio(Math.min(qualityScale, Math.sqrt(budget / Math.max(1, area))))
    renderer.setSize(el.clientWidth, el.clientHeight)
  }
  function quality() {
    const q = localStorage.quality || 'auto'
    qualityScale = q === 'low' ? 0.77 : Math.min(devicePixelRatio, q === 'high' ? 1.7 : low ? 1.1 : 1.3)
    renderer.shadowMap.enabled = q !== 'low' && (!low || q === 'high')
    renderer.shadowMap.autoUpdate = false
    renderer.shadowMap.needsUpdate = true
    resize()
  }
  function actor(k) {
    let w = S.data.roster[k].wear,
      a = actors[k]
    if (!a || a.wear !== w.join()) {
      const position = a?.root.position.clone(),
        angle = a?.root.rotation.y
      if (a) discard(a.root)
      a = actors[k] = hero(scene, k, w)
      if (position) a.root.position.copy(position)
      a.root.rotation.y = angle ?? PI
    }
    if (a.outside !== out) {
      a.outside = out
      a.shadow.material.uniforms.outdoors.value = out
      a.root.traverse((m) => {
        if (!m.isMesh) return
        const outdoorLight = m.material.uniforms?.outside
        if (outdoorLight) outdoorLight.value = out ? 1 : 0
        m.userData.originalCast ??= m.castShadow
        m.castShadow = !out && m.userData.originalCast
      })
    }
    a.root.visible = true
    return a
  }
  const free = (x, z) => blocks.free(x, z)
  function appearance() {
    return out ? JSON.stringify([S.data.house.beds, S.data.house.lamps]) : S.data.roster[zone]?.room
  }
  function syncGarden() {
    const next = appearance()
    if (exterior.skin !== next) {
      tick.garden(S.data.house)
      exterior.skin = next
    }
  }
  function change(name, x, z) {
    if (ids.includes(name) && S.data.roster[name].room === null) {
      toast('请先让房间主人邀请你')
      return
    }
    const same = name === zone
    portrait = false
    closeup = 0
    zone = name
    out = name === 'village'
    placeList = locations(zone).map(([key, t, i, x, z]) => [
      key,
      t,
      i,
      out ? x * metres : x,
      out ? z * metres : z,
    ])
    if (map && map !== exterior?.map) discard(map)
    if (exterior) exterior.map.visible = out
    skin = appearance()
    if (out && exterior) {
      ;({ map, blocks, tick } = exterior)
      syncGarden()
    } else {
      map = group(scene)
      blocks = obstacles(out)
      const block = blocks.add
      tick = out ? village(map, S.data.house, block) : indoor(map, zone, skin, block)
      if (out) exterior = { map, tick, blocks, skin }
    }
    const radius = out ? 79 : 14
    Object.assign(sun.shadow.camera, {
      left: -radius,
      right: radius,
      top: radius,
      bottom: -radius,
      far: out ? 293 : 75,
    })
    sun.shadow.camera.updateProjectionMatrix()
    renderer.shadowMap.needsUpdate = true
    scene.fog = out ? new T.FogExp2(0xb4dff7, 0.0073) : null
    sky.visible = out
    scene.background = new T.Color(out ? 0xbbddf4 : 0xfae1b3)
    const p = actor(id).root.position
    if (!same) {
      if (out) {
        x *= metres
        z *= metres
      }
      if (!Number.isFinite(x + z) || !free(x, z)) {
        x = 0
        z = out ? 10 * metres : 3.3
      }
      p.set(x, 0, z)
      for (const k in actors) if (k !== id) actors[k].root.visible = false
      yaw = 0
      pitch = out ? 0.067 : 0.298
      range = out ? 5.88 : 4.86
      obj().rotation.y = PI
      path = []
      target = ''
      S.party = {}
      velocity.set(0, 0)
      jump = vy = 0
    }
    S.update()
  }
  function refresh() {
    if (S.data.locked) {
      S.exit()
      S.open('family', 'today')
      toast('今天先玩到这里吧')
      return
    }
    if (ids.includes(zone) && S.data.roster[zone].room === null) {
      change('living')
      toast('房间已恢复私密')
      return
    }
    if (S.data.house.gates) water = S.data.house.gates.reduce((a, b) => a + b, 0)
    if (out) syncGarden()
    else if (skin !== appearance()) change(zone)
  }
  function go(key) {
    if (!out && !placeList.some((p) => p[0] === key) && locations('village').some((p) => p[0] === key))
      change('village', -6.4, 10.9)
    let dest = placeList.find((d) => d[0] === key)
    if (!dest) return
    const p = obj().position
    portrait = false
    path = route(p.x, p.z, dest[3], dest[4], blocks, out)
    if (!path.length) return toast('前方有障碍，试试绕过去')
    target = key
    close()
    toast('前往' + dest[1] + ' · 移动即可停止')
  }
  function use() {
    if (!target) return hudClick('map')
    path = []
    if (outings.some((o) => o[0] === target)) return hudClick('outing', target)
    if (target === 'millExit') return change('village', 7.6, 1.28)
    if (target === 'gates') return S.open('water')
    if (target === 'grain') return S.open('flour')
    if (['home', 'living', 'outside', ...ids].includes(target)) {
      if (target === 'home' || target === 'living') change('living')
      else if (target === 'outside') change('village', -6.4, 10.9)
      else change(target)
    } else S.open(target)
  }
  function pose(a) {
    action = a
    until = clock + (a === 'sit' ? 60 : 2.3)
    note(660)
  }
  function leap() {
    if (jump === 0) {
      vy = 4.1
      action = ''
      note(440, 0.08, 0.045)
    }
  }
  function reset() {
    keys = {}
    pressed = {}
    joyX = joyY = 0
  }
  on(window, 'keydown', (e) => {
    if (!$('#overlay').hidden || e.repeat) return
    keys[e.code] = true
    if (e.code === 'F3' || e.code === 'F4') {
      e.preventDefault()
      if (e.code === 'F3') debug.toggle()
      else {
        if (!debug.enabled) debug.toggle()
        debug.rig()
      }
      return
    }
    if (e.code === 'KeyE') use()
    if (e.code === 'KeyM') hudClick('map')
    if (e.code === 'Space') {
      e.preventDefault()
      leap()
    }
  })
  on(window, 'keyup', (e) => delete keys[e.code])
  on(window, 'blur', reset)
  on(document, 'visibilitychange', () => {
    reset()
    debug.reset()
    if (document.hidden) transmit({ type: 'stop' })
    else api({ op: 'read' }, true).catch(() => {})
  })
  function zoom(delta) {
    if (portrait) {
      range = camera.aspect < 0.81 ? 2.81 : 1.61
      portrait = false
    }
    range = clamp(range + delta, 1.35, out ? 16 : 9)
  }
  on(canvas, 'wheel', (e) => zoom(e.deltaY * 0.004))
  on(canvas, 'pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId)
    pressed[e.pointerId] = e
  })
  on(canvas, 'pointermove', (e) => {
    const m = pressed[e.pointerId]
    if (!m) return
    const other = Object.values(pressed).find((a) => a !== m)
    if (other) {
      let d = (a) => hypot(a.clientX - other.clientX, a.clientY - other.clientY)
      zoom((d(m) - d(e)) * 0.014)
    } else {
      yaw -= (e.clientX - m.clientX) * 0.006
      pitch = clamp(pitch + (e.clientY - m.clientY) * 0.005, -0.035, 1.04)
    }
    pressed[e.pointerId] = e
  })
  on(canvas, 'lostpointercapture', (e) => delete pressed[e.pointerId])
  on(window, 'resize', resize)
  function controls(el) {
    el.parentElement.append(debug.panel)
    function stick(e) {
      const b = el.getBoundingClientRect(),
        x = e.clientX - b.left - b.width / 2,
        y = e.clientY - b.top - b.height / 2,
        k = Math.max(b.width * 0.32, hypot(x, y))
      joyX = x / k
      joyY = y / k
      el.firstChild.style.transform = 'translate(' + joyX * 32 + '%,' + joyY * 32 + '%) scale(1.2)'
    }
    on(el, 'pointerdown', (e) => {
      el.setPointerCapture(e.pointerId)
      stick(e)
    })
    on(el, 'pointermove', (e) => {
      if (el.hasPointerCapture(e.pointerId)) stick(e)
    })
    on(el, 'lostpointercapture', () => {
      joyX = joyY = 0
      el.firstChild.style.transform = ''
    })
  }
  function frame(now) {
    if (document.hidden) {
      prev = now
      return
    }
    // A frame timestamp can precede initial scene construction on a slow device.
    // A negative step would invert the damping and inject energy into jump physics.
    const dt = clamp((now - prev) / 1000, 0, 0.14)
    prev = now
    clock += dt
    const paused = !$('#overlay').hidden
    if (paused) reset()
    if (now - check > 12000) {
      check = now
      api({ op: 'read' }, true).catch(() => {})
    }
    let p = actor(id).root.position
    const key = (a, b) => +!!(keys[a] || keys[b])
    let dx = joyX + key('KeyD', 'ArrowRight') - key('KeyA', 'ArrowLeft'),
      dz = joyY + key('KeyS', 'ArrowDown') - key('KeyW', 'ArrowUp')
    let mx = dx * cos(yaw) + dz * sin(yaw),
      mz = dz * cos(yaw) - dx * sin(yaw)
    if (mx || mz) path = []
    while (path.length && hypot(path[0][0] - p.x, path[0][1] - p.z) < 0.28) {
      if (
        path.length > 1 &&
        (!blocks.clear(p.x, p.z, ...path[1]) || !free(p.x, path[1][1]) || !free(path[1][0], p.z))
      )
        break
      path.shift()
    }
    if (path.length) {
      mx = path[0][0] - p.x
      mz = path[0][1] - p.z
    }
    const speed = paused ? 0 : run || keys.ShiftLeft || keys.ShiftRight || path.length ? 4.24 : 1.86
    let m = hypot(mx, mz) || 1
    velocity.lerp(
      new T.Vector2((mx * speed) / m, (mz * speed) / m),
      1 - Math.exp(-dt * (path.length ? 28 : 17)),
    )
    if (path.length && !paused) velocity.set(mx, mz).multiplyScalar(Math.min(1 / dt, speed / m))
    const px = p.x,
      pz = p.z
    let x = p.x + velocity.x * dt,
      z = p.z + velocity.y * dt
    if (free(x, z) && blocks.clear(p.x, p.z, x, z)) {
      p.x = x
      p.z = z
    } else {
      if (free(x, p.z) && blocks.clear(p.x, p.z, x, p.z)) p.x = x
      if (free(p.x, z) && blocks.clear(p.x, p.z, p.x, z)) p.z = z
    }
    const sp = dt > 0 ? hypot(p.x - px, p.z - pz) / dt : 0,
      ease = 1 - Math.exp(-dt * 14)
    if (sp > 0.2) {
      portrait = false
      obj().rotation.y = blend(obj().rotation.y, atan2(velocity.x, velocity.y), ease)
      action = ''
    }
    if (clock > until) action = ''
    if (jump > 0 || vy > 0) {
      jump = Math.max(0, jump + dt * (vy - 5 * dt))
      vy = jump ? vy - 10 * dt : 0
    }
    p.y = out ? surface(p.x, p.z) : 0
    actors[id].animate(clock, dt, sp, action, jump)
    if (now - last >= 95) {
      last = now
      transmit({
        type: 'pos',
        zone,
        x: out ? p.x / metres : p.x,
        z: out ? p.z / metres : p.z,
        angle: obj().rotation.y,
        run: sp > 4,
        emote: action,
      })
    }
    for (const k of ids) {
      if (k === id) continue
      let r = S.party[k]
      const remote = r?.zone === zone
      if (remote && out) r = { ...r, x: r.x * metres, z: r.z * metres }
      if (!remote) {
        if (!(out && !Object.keys(S.party).length && k === (id === 'iz' ? 'mq' : 'iz'))) {
          if (actors[k]) actors[k].root.visible = false
          continue
        }
        r = {
          x: p.x + (p.x > 78 ? -0.81 : 0.81),
          z: p.z - 0.41 * (1 - closeup),
          angle: obj().rotation.y,
        }
        if (!free(r.x, r.z)) {
          r.x = p.x
          r.z = p.z + 0.85
        }
      }
      let init = !actors[k]?.root.visible
      const a = actor(k),
        v = a.root.position
      const dist = hypot(r.x - v.x, r.z - v.z)
      let d = init || dist > 8 ? 1 : 1 - Math.exp(-dt * (remote ? 10 : 5))
      let step = d === 1 ? 0 : (dist * d) / Math.max(dt, 0.001)
      // A companion sliding sideways into a portrait should keep facing the lens.
      if (portrait && !remote) step = 0
      let angle = step > 0.4 && !remote ? atan2(r.x - v.x, r.z - v.z) : r.angle
      v.x += (r.x - v.x) * d
      v.z += (r.z - v.z) * d
      v.y = out ? surface(v.x, v.z) : 0
      a.root.rotation.y = blend(a.root.rotation.y, angle, ease)
      a.animate(clock + 0.27, dt, step, r.emote || (!remote && action), 0, remote ? 1 : -1)
    }
    closeup += ((portrait ? 1 : 0) - closeup) * (1 - Math.exp(-dt * 10))
    const companion = out && !Object.keys(S.party).length
    const buddy = actors[id === 'iz' ? 'mq' : 'iz']?.root.position
    const fx = p.x + (companion && buddy ? clamp(buddy.x - p.x, -1, 1) * 0.447 : 0)
    const fz = p.z + (companion && buddy ? clamp(buddy.z - p.z, -1, 1) * 0.457 : 0)
    const stature = obj().scale.x
    const near =
      camera.aspect < 0.81 ? (companion ? 2.81 : 2.44 * stature) : companion ? 1.61 : 1.52 * stature
    const d = range * (camera.aspect < 0.85 ? 1.24 : 1) * (1 - closeup) + near * closeup,
      cx = sin(yaw) * cos(pitch),
      cz = cos(yaw) * cos(pitch)
    let cam = d
    if (!out)
      for (let t = 0.6; t < d; t += 0.1)
        if (abs(p.x + cx * t) > 6.34 || p.z + cz * t < -5.08) {
          cam = t
          break
        }
    if (out)
      for (let t = 0.7; t < d; t += 0.16)
        if (
          blocks.blocked(fx + cx * t, fz + cz * t, true) ||
          surface(fx + cx * t, fz + cz * t) > p.y + 1.21 + t * sin(pitch)
        ) {
          cam = Math.max(0.65, t - 0.21)
          break
        }
    const focus =
      (out ? 1.69 : 1.113) * (1 - closeup) +
      (companion ? (stature > 0.9 ? 1.469 : 1.317) : 1.648 * stature) * closeup
    camera.position.set(fx + cam * cx, p.y + focus + cam * sin(pitch), fz + cam * cz)
    camera.lookAt(fx, p.y + focus, fz)
    const reduced = qualityScale < 0.95 || (low && localStorage.quality !== 'high')
    for (const a of Object.values(actors))
      if (a.root.visible) {
        a.detail(camera.position.distanceTo(a.root.position), reduced)
      }
    sky.position.copy(camera.position)
    // Hold a single sun-space depth texture for the static village. Actors
    // use projected contact shadows. Moving casters still work indoors.
    if (out) {
      sun.position.set(72, 128, 56)
      sun.target.position.set(0, 0, 0)
    } else {
      sun.position.set(p.x + 9, 16, p.z + 7)
      sun.target.position.copy(p)
      renderer.shadowMap.needsUpdate = true
    }
    tick(
      clock,
      water,
      dt,
      reduced,
      camera,
      renderer.shadowMap.enabled && renderer.shadowMap.needsUpdate ? 'shadow' : false,
    )
    if (!path.length)
      target = placeList
        .filter((a) => hypot(p.x - a[3], p.z - a[4]) < (out ? 3.52 : 1.6))
        .sort((a, b) => hypot(p.x - a[3], p.z - a[4]) - hypot(p.x - b[3], p.z - b[4]))[0]?.[0]
    let prompt = $('#prompt'),
      text = target
        ? (path.length ? '前往 ' : '') + placeList.find((a) => a[0] === target)[1]
        : '村庄地图'
    if (prompt && prompt.textContent !== text) prompt.textContent = text
    const dot = $('#marker'),
      factor = (innerWidth < 790 || innerHeight < 530 ? 0.94 : 1.65) * (out ? 1 / metres : 2.9)
    const length = out ? Math.max(1, hypot(p.x, p.z) / 43) : 1
    if (dot)
      dot.style.transform =
        'translate(' +
        (p.x * factor) / length +
        'px,' +
        (p.z * factor) / length +
        'px) rotate(' +
        (PI - obj().rotation.y) +
        'rad)'
    const people = $('#party')
    if (people)
      people.textContent =
        Object.keys(S.party)
          .map((k) => roles[k])
          .join('、') || (!out ? '室内' : '伙伴随行')
    if (!paused) debug.render(now, camera)
    else {
      if ($('#overlay [data-a="g:count"]') && now % 200 < dt * 1000) renderer.render(scene, camera)
      debug.reset()
    }
    if (!paused && dt > 0) {
      count++
      period += dt
    }
    if (period > 2) {
      if (
        (!localStorage.quality || localStorage.quality === 'auto') &&
        count / period < 27 &&
        qualityScale > 0.7
      ) {
        qualityScale = Math.max(0.66, qualityScale * 0.8)
        resize()
      }
      if (qualityScale <= 0.72 && count / period < 23 && localStorage.quality !== 'high')
        renderer.shadowMap.enabled = false
      period = count = 0
    }
  }
  quality()
  const pos = S.data.last
  change(
    pos && (!ids.includes(pos.zone) || S.data.roster[pos.zone].room !== null) ? pos.zone : 'village',
    pos?.x,
    pos?.z,
  )
  renderer.setAnimationLoop(frame)
  return {
    quality,
    debug,
    go,
    change,
    use,
    pose,
    leap,
    controls,
    refresh,
    get zone() {
      return zone
    },
    get name() {
      return zoneName(zone)
    },
    get places() {
      return placeList
    },
    flow(v) {
      water = v
    },
    run() {
      return (run = !run)
    },
    turn() {
      portrait = !portrait
      if (portrait) yaw = obj().rotation.y
      else yaw = obj().rotation.y + PI
    },
    dispose() {
      ctrl.abort()
      debug.dispose()
      transmit({ type: 'stop' })
      renderer.setAnimationLoop(null)
      discard(scene)
      disposeSummer()
      sun.shadow.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
