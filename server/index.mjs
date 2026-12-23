import { connected, deliver, draftAdvice } from './integrations.mjs'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { mkdirSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { randomBytes, createHash, randomUUID } from 'node:crypto'
import { WebSocketServer } from 'ws'
import { ids, adult, day } from '../shared/core.js'
import {
  newFamily,
  view,
  perform,
  locked,
  requireThat as check,
  canEnter,
  resetToday,
} from './domain.mjs'
import { advance, desk, trimButler } from './butler.mjs'
import { prune } from './planner.mjs'

process.umask(0o077)
const dir = process.env.DATA_DIR || '.run'
mkdirSync(dir, { recursive: true })
const db = new DatabaseSync(dir + '/family.sqlite')
db.exec(`pragma journal_mode=WAL;
create table if not exists homes(id text primary key, data text not null);
create table if not exists keys(hash text primary key, home text, member text, type text, expires integer);
create table if not exists sensors(hash text primary key,home text,member text,slot integer,expires integer,unique(home,member,slot));
create index if not exists exp on keys(expires);`)
const lookup = db.prepare('select * from keys where hash=? and expires>?')
const del = db.prepare('delete from keys where hash=?')
const sha = (t) => createHash('sha256').update(t).digest('hex')
const random = () => randomBytes(32).toString('base64url')
function issue(home, member, type = 'session') {
  const key = type === 'session' ? random() : randomBytes(8).toString('hex')
  db.prepare('insert into keys values(?,?,?,?,?)').run(
    sha(key),
    home,
    member,
    type,
    Date.now() + (type === 'session' ? 30 * day : 600000),
  )
  return key
}
const families = new Map()
const save = db.prepare('insert or replace into homes values(?,?)')
function persist(id) {
  save.run(id, JSON.stringify(families.get(id)))
}
for (const row of db.prepare('select * from homes').all()) families.set(row.id, JSON.parse(row.data))
const clients = new Set()
function disconnect(hash) {
  for (const c of clients) if (c.session.hash === hash) c.close(4001)
}
const say = (c, data) => {
  if (c.readyState === 1 && c.bufferedAmount < 65536) c.send(JSON.stringify(data))
}
function changed(id) {
  for (const c of clients) if (c.session.home === id) say(c, { type: 'change' })
}
function detail(id, member) {
  const f = families.get(id)
  prune(f)
  const data = view(f, member)
  data.speaker = !f.demo && connected(process.env, id)
  data.smart = !f.demo && !!(process.env.AI_ENDPOINT && process.env.AI_TOKEN && process.env.AI_MODEL)
  data.paired = db
    .prepare('select slot,expires from sensors where home=? and member=? and expires>?')
    .all(id, member, Date.now())
  if (adult(member)) data.family = id
  return data
}
function session(key, type = 'session') {
  check(typeof key === 'string' && key.length < 100)
  const s = lookup.get(sha(key), Date.now())
  check(s?.type === type && families.has(s.home), type === 'session' ? '请重新登录' : '邀请已使用或过期')
  return s
}
function login(home, member) {
  return { session: issue(home, member), state: detail(home, member) }
}
async function command(b, key) {
  if (b.op === 'signal') {
    check(typeof key === 'string' && key.length < 100)
    const sensor = db
      .prepare('select * from sensors where hash=? and expires>?')
      .get(sha(key), Date.now())
    check(sensor, '设备授权已过期')
    const { home, member, slot } = sensor,
      f = families.get(home)
    const at = Date.now(),
      last = f.signals.find((v) => v.by === member && v.slot === slot)
    check(Number.isSafeInteger(b.at) && b.at >= at - 120000 && b.at <= at + 5000, '时间不在有效范围内')
    if (last && last.at >= b.at) return { accepted: false }
    perform(f, member, {
      op: 'device',
      slot,
      minutes: b.minutes ?? null,
      lock: b.lock || '未知',
      net: b.net || '未知',
    })
    const entry = f.signals.at(-1)
    entry.source = '设备'
    entry.at = b.at
    persist(home)
    changed(home)
    return { accepted: true }
  }
  if (b.op === 'open' || b.op === 'create') {
    const demo = b.op === 'open'
    check(ids.includes(b.member) && (demo || adult(b.member)))
    const id = randomUUID()
    families.set(id, newFamily(demo))
    persist(id)
    return login(id, b.member)
  }
  if (b.op === 'join') {
    const s = session(b.code, 'invite')
    del.run(s.hash)
    return login(s.home, s.member)
  }
  const s = session(key),
    id = s.home,
    k = s.member,
    f = families.get(id)
  prune(f)
  if (b.op === 'pair' || b.op === 'unpair') {
    check(!f.demo && Number.isInteger(b.slot) && b.slot >= 0 && b.slot < 8)
    db.prepare('delete from sensors where home=? and member=? and slot=?').run(id, k, b.slot)
    let token
    if (b.op === 'pair') {
      token = random()
      db.prepare('insert into sensors values(?,?,?,?,?)').run(
        sha(token),
        id,
        k,
        b.slot,
        Date.now() + 30 * day,
      )
    }
    changed(id)
    return { state: detail(id, k), token }
  }
  if (b.op === 'sync') {
    const m = b.pos
    let c = pollers.get(s.hash)
    if (!c) {
      c = {
        session: s,
        close() {
          pollers.delete(s.hash)
          clients.delete(c)
        },
      }
      pollers.set(s.hash, c)
      clients.add(c)
    }
    position(c, m)
    if (!c.pos) c.close()
    return { members: c.pos ? groupFor(c) : {}, version: f.version, locked: locked(f, k) }
  }
  if (b.op === 'leave') {
    del.run(s.hash)
    setTimeout(() => disconnect(s.hash), 500)
    return {}
  }
  if (b.op === 'switch') {
    check(f.demo && ids.includes(b.member))
    del.run(s.hash)
    setTimeout(() => disconnect(s.hash), 500)
    return login(id, b.member)
  }
  if (b.op === 'invite') {
    check(ids.includes(b.member) && (adult(k) || k === b.member))
    return { code: issue(id, b.member, 'invite') }
  }
  if (b.op === 'revoke') {
    check(adult(k) && ids.includes(b.member) && b.member !== k)
    for (const v of db.prepare('select hash from keys where home=? and member=?').all(id, b.member))
      disconnect(v.hash)
    db.prepare('delete from keys where home=? and member=?').run(id, b.member)
    db.prepare('delete from sensors where home=? and member=?').run(id, b.member)
    return { ok: true }
  }
  if (b.op === 'coach') {
    check(adult(k) && !f.demo && f.goal?.end > Date.now() && detail(id, k).smart && b.consent === true)
    return draftAdvice(process.env, f.goal.type, view(f, k).ideas)
  }
  if (b.op === 'desk') {
    const now = Date.now()
    trimButler(f, now)
    if (advance(f, now)) {
      f.version++
      persist(id)
      changed(id)
    }
    return { state: detail(id, k), board: desk(f, k, now) }
  }
  if (b.op === 'read') return { state: detail(id, k) }
  const result = perform(f, k, b)
  persist(id)
  changed(id)
  return { state: detail(id, k), result }
}
const mimes = {
  html: 'text/html;charset=utf-8',
  css: 'text/css',
  js: 'text/javascript',
  webp: 'image/webp',
  glb: 'model/gltf-binary',
  svg: 'image/svg+xml',
  ttf: 'font/ttf',
  txt: 'text/plain',
}
const limits = new Map()
const server = createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' ws: wss:; media-src 'self' blob:; object-src 'none'; base-uri 'none'",
  )
  res.setHeader('Referrer-Policy', 'no-referrer')
  res.setHeader('Cache-Control', 'no-cache')
  const path = req.url.split('?')[0]
  if (path === '/api' && req.method === 'POST') {
    res.setHeader('Content-Type', 'application/json;charset=utf-8')
    res.setHeader('Cache-Control', 'no-store')
    try {
      check(req.headers['content-type'] === 'application/json')
      let raw = ''
      req.setEncoding('utf8')
      for await (const chunk of req) {
        raw += chunk
        check(raw.length < 8192)
      }
      const b = JSON.parse(raw)
      if (['create', 'open', 'join', 'coach', 'signal'].includes(b.op)) {
        const ip = req.socket.remoteAddress + b.op
        limits.set(ip, (limits.get(ip) || 0) + 1)
        check(limits.get(ip) < (b.op === 'signal' ? 180 : 35), '操作太快，请稍后再试')
      }
      res.end(JSON.stringify(await command(b, req.headers.authorization?.slice(7))))
    } catch (err) {
      res.statusCode = 400
      res.end(
        JSON.stringify({
          error: /[\u4e00-\u9fa5]/.test(err.message) ? err.message : '请求失败，请检查网络或设置',
        }),
      )
    }
    return
  }
  const file =
    path === '/'
      ? 'index.html'
      : path === '/family' || path === '/family/'
        ? 'family.html'
        : path.slice(1)
  if (/^(assets\/)?[a-zA-Z0-9_.-]+$/.test(file) && Object.hasOwn(mimes, file.split('.').at(-1))) {
    try {
      const compressed = file.endsWith('.glb') && /\bgzip\b/.test(req.headers['accept-encoding'] || '')
      const buf = await readFile('dist/' + file + (compressed ? '.gz' : ''))
      if (file.endsWith('.glb')) res.setHeader('Vary', 'Accept-Encoding')
      if (compressed) res.setHeader('Content-Encoding', 'gzip')
      res.setHeader('Content-Type', mimes[file.split('.').at(-1)])
      res.end(buf)
      return
    } catch {}
  }
  res.writeHead(404)
  res.end()
})
const pollers = new Map()
function groupFor(c) {
  const { home, member: k } = c.session,
    f = families.get(home)
  const group = {}
  for (const o of clients)
    if (
      o.session.home === home &&
      o.pos?.zone === c.pos.zone &&
      o.pos.id !== k &&
      canEnter(f, o.pos.id, o.pos.zone)
    )
      group[o.pos.id] = { ...o.pos, wear: f.people[o.pos.id].wear }
  return group
}
function position(c, b) {
  const { member: k, home } = c.session,
    f = families.get(home)
  if (b.type === 'stop') {
    c.pos = null
    return
  }
  if (b.type !== 'pos' || Date.now() - (c.updated || 0) < 45) return
  const { x, z, angle, zone, run, emote } = b
  if (
    !canEnter(f, k, zone) ||
    locked(f, k) ||
    ![x, z, angle].every((v) => Number.isFinite(v) && Math.abs(v) < 100)
  ) {
    c.pos = null
    return
  }
  c.updated = Date.now()
  c.pos = {
    x,
    z,
    angle,
    zone,
    run: !!run,
    emote: ['hi', 'yay', 'sit', 'heart'].includes(emote) ? emote : '',
    id: k,
  }
  f.last[k] = { x, z, zone, angle }
}
const wss = new WebSocketServer({ server, path: '/party', maxPayload: 2048 })
wss.on('connection', (c) => {
  let timer = setTimeout(() => c.close(), 5000)
  c.on('error', () => c.terminate())
  c.on('close', () => {
    clearTimeout(timer)
    clients.delete(c)
  })
  c.on('message', (raw) => {
    try {
      const b = JSON.parse(raw)
      if (!c.session) {
        c.session = session(b.key)
        clearTimeout(timer)
        clients.add(c)
        say(c, { type: 'ready' })
        return
      }
      position(c, b)
    } catch {
      c.close(4001)
    }
  })
})
setInterval(() => {
  const now = Date.now()
  for (const c of clients) {
    if (c.session.expires < now) {
      c.close(4001)
      continue
    }
    if (!c.pos) {
      if (!c.send) c.close()
      continue
    }
    const { member: k, home } = c.session,
      f = families.get(home)
    if (!canEnter(f, k, c.pos.zone) || now - c.updated > 3500 || locked(f, k)) {
      c.pos = null
      say(c, { type: 'change' })
      continue
    }
    const group = groupFor(c)
    say(c, { type: 'group', members: group })
  }
}, 100)
const dirty = new Set()
setInterval(() => {
  const charged = new Set()
  for (const c of clients)
    if (c.pos) {
      const { home, member: k } = c.session
      if (charged.has(home + k)) continue
      charged.add(home + k)
      const f = families.get(home),
        p = f.people[k]
      resetToday(p)
      p.used++
      dirty.add(home)
      if (locked(f, k)) changed(home)
    }
}, 1000)
async function dispatch(id, f, t) {
  await deliver(process.env, id, f, t, persist)
  changed(id)
}
setInterval(() => {
  for (const id of dirty) persist(id)
  dirty.clear()
  for (const [id, f] of families)
    for (const t of f.alerts) if (t.status === 'waiting' && t.due <= Date.now()) void dispatch(id, f, t)
}, 5000)
setInterval(() => {
  const now = Date.now()
  for (const [id, f] of families) {
    if (!f.butler && !f.goal?.auto) continue
    trimButler(f, now)
    if (advance(f, now)) {
      f.version++
      persist(id)
      changed(id)
    }
  }
  limits.clear()
  db.prepare('delete from sensors where expires<?').run(Date.now())
  db.prepare('delete from keys where expires<?').run(Date.now())
}, 60000)
setInterval(() => {
  for (const [id, f] of families) {
    prune(f)
    persist(id)
  }
}, 3600000)
function shutdown() {
  for (const id of dirty) persist(id)
  db.close()
  process.exit(0)
}
process.once('SIGTERM', shutdown)
process.once('SIGINT', shutdown)
server.listen(Number(process.env.PORT || 3000), process.env.HOST || '0.0.0.0', () =>
  console.log('Creekwind listening', server.address().port),
)
