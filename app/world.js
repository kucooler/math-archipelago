import * as T from 'three'
import { session as S, api, transmit } from './store.js'
import { hero } from './hero.js'
import { village, indoor } from './land.js'
import { height, locations, bridges, zoneName } from './places.js'
import { group, discard } from './mesh.js'
import { toast, $, close, note } from './ui.js'
import { roles, ids } from '../shared/core.js'
import { hudClick } from './hud.js'
const { abs, sin, cos, hypot, atan2, PI } = Math,
  clamp = T.MathUtils.clamp
const blend = (a, b, s) => a + atan2(sin(b - a), cos(b - a)) * s
function route(x, z, X, Z, free) {
  const grid = (a, b) => Math.round(a * 2) * 200 + Math.round(b * 2)
  const start = grid(x, z),
    seen = new Set([start]),
    q = [[x, z, []]]
  for (let i = 0; i < q.length; i++) {
    let [a, b, path] = q[i]
    if (hypot(a - X, b - Z) < 0.51) return [...path, [a, b]]
    for (const [da, db] of [
      [0, -1],
      [1, 0],
      [-1, 0],
      [0, 1],
      [1, 1],
      [-1, -1],
      [-1, 1],
      [1, -1],
    ]) {
      let u = a + da * 0.5,
        v = b + db * 0.5,
        id = grid(u, v)
      if (seen.has(id) || !free(u, v)) continue
      seen.add(id)
      q.push([u, v, [...path, [u, v]]])
    }
  }
  return []
}
export function createWorld(el) {
  const renderer = new T.WebGLRenderer({
      antialias: localStorage.quality !== 'low',
      powerPreference: 'high-performance',
    }),
    canvas = renderer.domElement
  renderer.shadowMap.type = T.PCFShadowMap
  el.appendChild(canvas)
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(49, 1, 0.05, 160),
    sun = new T.DirectionalLight(0xffecd3, 2.16)
  scene.add(sun, sun.target, new T.HemisphereLight(0xfffeff, 0xffddc1, 1.65))
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -14, right: 14, bottom: -14, top: 14, near: 0.2, far: 64 })
  sun.shadow.mapSize.set(1024, 1024)
  sun.shadow.normalBias = 0.026
  sun.shadow.bias = -0.00022
  const sky = new T.Mesh(
    new T.SphereGeometry(117, 24, 16),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader:
        'varying vec3 p;void main(){p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec3 p;void main(){float k=clamp(normalize(p).y,0.,1.);gl_FragColor=vec4(mix(vec3(.88,.972,1.),vec3(.08,.53,.97),smoothstep(-.11,.55,k)),1.);}',
    }),
  )
  scene.add(sky)
  const ctrl = new AbortController(),
    on = (e, k, f) => e.addEventListener(k, f, { signal: ctrl.signal })
  let id = S.data.id,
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
    water = 5
  const actors = {},
    obj = () => actors[id].root
  let low = matchMedia('(pointer:coarse)').matches
  function resize() {
    camera.aspect = el.clientWidth / el.clientHeight
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(qualityScale)
    renderer.setSize(el.clientWidth, el.clientHeight)
  }
  function quality() {
    const q = localStorage.quality || 'auto'
    qualityScale = q === 'low' ? 0.77 : Math.min(devicePixelRatio, q === 'high' ? 1.7 : low ? 1.1 : 1.3)
    renderer.shadowMap.enabled = q !== 'low'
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
    a.root.visible = true
    return a
  }
  function free(x, z) {
    if (
      out
        ? abs(x) > 21 ||
          z > 19 ||
          z < -19 ||
          (z > 1.83 && z < 6.17 && !bridges.some((b) => abs(b - x) < 1.13))
        : abs(x) > 6 || abs(z) > 4.65
    )
      return false
    return !blocks.some(([a, b, w, d]) => abs(a - x) < w / 2 + 0.18 && abs(b - z) < d / 2 + 0.18)
  }
  function change(name, x, z) {
    if (ids.includes(name) && S.data.roster[name].room === null) {
      toast('请先让房间主人邀请你')
      return
    }
    const same = name === zone
    zone = name
    out = name === 'village'
    placeList = locations(zone)
    if (map) discard(map)
    map = group(scene)
    blocks = []
    skin = JSON.stringify([S.data.house.beds, S.data.house.lamps, S.data.roster[zone]?.room])
    const block = (...a) => blocks.push(a)
    tick = out ? village(map, S.data.house, block) : indoor(map, zone, S.data.roster[zone]?.room, block)
    scene.fog = out ? new T.FogExp2(0xd5eff7, 0.022) : null
    sky.visible = out
    scene.background = new T.Color(out ? 0xbbddf4 : 0xfae1b3)
    const p = actor(id).root.position
    if (!same) {
      if (!free(x ?? 0, z ?? 0) || !Number.isFinite(x + z)) {
        x = 0
        z = out ? 10 : 3.3
      }
      p.set(x, 0, z)
      for (const k in actors) if (k !== id) actors[k].root.visible = false
      yaw = 0
      pitch = out ? 0.128 : 0.36
      range = out ? 6.45 : 5.4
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
    if (skin !== JSON.stringify([S.data.house.beds, S.data.house.lamps, S.data.roster[zone]?.room]))
      change(zone)
  }
  function go(key) {
    if (!out && !placeList.some((p) => p[0] === key) && locations('village').some((p) => p[0] === key))
      change('village', -6.4, 10.9)
    let dest = placeList.find((d) => d[0] === key)
    if (!dest) return
    const p = obj().position
    path = route(p.x, p.z, dest[3], dest[4], free)
    if (!path.length) return toast('前方有障碍，试试绕过去')
    target = key
    close()
    toast('前往' + dest[1] + ' · 移动即可停止')
  }
  function use() {
    if (!target) return hudClick('map')
    path = []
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
    if (document.hidden) transmit({ type: 'stop' })
    else api({ op: 'read' }, true).catch(() => {})
  })
  on(canvas, 'wheel', (e) => (range = clamp(range + e.deltaY * 0.004, 2.3, 8)))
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
      range = clamp(range + (d(m) - d(e)) * 0.014, 2.3, 8)
    } else {
      yaw -= (e.clientX - m.clientX) * 0.006
      pitch = clamp(pitch + (e.clientY - m.clientY) * 0.005, -0.035, 1.04)
    }
    pressed[e.pointerId] = e
  })
  on(canvas, 'lostpointercapture', (e) => delete pressed[e.pointerId])
  on(window, 'resize', resize)
  function controls(el) {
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
    while (path.length && hypot(path[0][0] - p.x, path[0][1] - p.z) < 0.28) path.shift()
    if (path.length) {
      mx = path[0][0] - p.x
      mz = path[0][1] - p.z
    }
    const speed = paused ? 0 : run || keys.ShiftLeft || keys.ShiftRight || path.length ? 5.3 : 2.82
    let m = hypot(mx, mz) || 1
    velocity.lerp(
      new T.Vector2((mx * speed) / m, (mz * speed) / m),
      1 - Math.exp(-dt * (path.length ? 28 : 17)),
    )
    if (path.length && !paused) velocity.set(mx, mz).multiplyScalar(Math.min(1 / dt, speed / m))
    let x = p.x + velocity.x * dt,
      z = p.z + velocity.y * dt
    if (free(x, p.z)) p.x = x
    if (free(p.x, z)) p.z = z
    const sp = velocity.length(),
      ease = 1 - Math.exp(-dt * 14)
    if (sp > 0.2) {
      obj().rotation.y = blend(obj().rotation.y, atan2(velocity.x, velocity.y), ease)
      action = ''
    }
    if (clock > until) action = ''
    if (jump > 0 || vy > 0) {
      jump = Math.max(0, jump + dt * (vy - 5 * dt))
      vy = jump ? vy - 10 * dt : 0
    }
    p.y = out ? height(p.x, p.z) : 0
    actors[id].animate(clock, dt, sp, action, jump)
    if (now - last >= 95) {
      last = now
      transmit({
        type: 'pos',
        zone,
        x: p.x,
        z: p.z,
        angle: obj().rotation.y,
        run: sp > 4,
        emote: action,
      })
    }
    for (const k of ids) {
      if (k === id) continue
      let r = S.party[k]
      const remote = r?.zone === zone
      if (!remote) {
        if (!(out && !Object.keys(S.party).length && k === (id === 'iz' ? 'mq' : 'iz'))) {
          if (actors[k]) actors[k].root.visible = false
          continue
        }
        r = { x: p.x + (p.x > 19 ? -1 : 1), z: p.z - 0.62, angle: obj().rotation.y }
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
      let angle = step > 0.4 && !remote ? atan2(r.x - v.x, r.z - v.z) : r.angle
      v.x += (r.x - v.x) * d
      v.z += (r.z - v.z) * d
      v.y = out ? height(v.x, v.z) : 0
      a.root.rotation.y = blend(a.root.rotation.y, angle, ease)
      a.animate(clock + 0.27, dt, step, r.emote || (!remote && action))
    }
    const d = range * (camera.aspect < 0.85 ? 1.24 : 1),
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
          blocks.some(
            ([x, z, w, h]) =>
              h > 2 && abs(p.x + cx * t - x) < w / 2 + 0.06 && abs(p.z + cz * t - z) < h / 2 + 0.06,
          )
        ) {
          cam = t
          break
        }
    const focus = out ? 1.92 : 1.28
    camera.position.set(p.x + cam * cx, p.y + focus + cam * sin(pitch), p.z + cam * cz)
    camera.lookAt(p.x, p.y + focus, p.z)
    sky.position.copy(camera.position)
    sun.position.set(p.x + 9, 16, p.z + 7)
    sun.target.position.copy(p)
    tick(clock, water, dt)
    if (!path.length)
      target = placeList
        .filter((a) => hypot(p.x - a[3], p.z - a[4]) < (out ? 2.04 : 1.6))
        .sort((a, b) => hypot(p.x - a[3], p.z - a[4]) - hypot(p.x - b[3], p.z - b[4]))[0]?.[0]
    let prompt = $('#prompt'),
      text = target
        ? (path.length ? '前往 ' : '') + placeList.find((a) => a[0] === target)[1]
        : '村庄地图'
    if (prompt && prompt.textContent !== text) prompt.textContent = text
    const dot = $('#marker'),
      factor = (innerWidth < 790 || innerHeight < 530 ? 0.94 : 1.65) * (out ? 1 : 2.9)
    if (dot)
      dot.style.transform =
        'translate(' +
        p.x * factor +
        'px,' +
        p.z * factor +
        'px) rotate(' +
        (PI - obj().rotation.y) +
        'rad)'
    const people = $('#party')
    if (people)
      people.textContent =
        Object.keys(S.party)
          .map((k) => roles[k])
          .join('、') || (!out ? '室内' : '伙伴随行')
    if (!paused || ($('#overlay [data-a="g:count"]') && now % 200 < dt * 1000))
      renderer.render(scene, camera)
    count++
    period += dt
    if (period > 2) {
      if (
        (!localStorage.quality || localStorage.quality === 'auto') &&
        count / period < 27 &&
        qualityScale > 0.7
      ) {
        qualityScale = Math.max(0.66, qualityScale * 0.8)
        resize()
      }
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
      yaw += PI
    },
    dispose() {
      ctrl.abort()
      transmit({ type: 'stop' })
      renderer.setAnimationLoop(null)
      discard(scene)
      sun.shadow.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
