import { toast } from './ui.js'
export const session = {
  data: null,
  socket: null,
  party: {},
  status: '',
  key: localStorage.getItem('creek-key') || '',
  selected: localStorage.getItem('creek-player') || 'iz',
  game: null,
}
const S = session
let t
export async function api(b, quiet = false) {
  const key = S.key
  try {
    const r = await fetch('/api', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
      body: JSON.stringify(b),
    })
    const x = await r.json()
    if (!r.ok) throw Error(x.error)
    if (S.key !== key) throw Error('身份已变更')
    if (x.session) {
      S.key = x.session
      localStorage.setItem('creek-key', x.session)
      S.data = null
      socket()
    }
    if (x.state && (!S.data || S.data.version <= x.state.version)) {
      S.data = x.state
      S.selected = S.data.id
      localStorage.setItem('creek-player', S.selected)
      S.update?.()
    }
    return x
  } catch (e) {
    if (!quiet) toast(e.message)
    throw e
  }
}
export async function ensure(player = S.selected) {
  if (!S.data && S.key) {
    await api({ op: 'read' })
    if (!S.socket) socket()
    return
  }
  if (!S.data) return api({ op: 'open', member: player })
  if (S.data.demo && S.data.id !== player) return api({ op: 'switch', member: player })
}
export function socket() {
  if (S.status !== 'sync') S.status = 'connecting'
  const ws = new WebSocket(
    (location.protocol === 'https:' ? 'wss' : 'ws') + '://' + location.host + '/party',
  )
  if (S.socket) {
    S.socket.onclose = null
    S.socket.close()
  }
  S.socket = ws
  S.party = {}
  ws.onopen = () => ws.send(JSON.stringify({ key: S.key }))
  ws.onmessage = (e) => {
    const b = JSON.parse(e.data)
    if (b.type === 'group') S.party = b.members
    if (b.type === 'ready') {
      S.status = 'online'
      S.update?.()
    }
    if (b.type === 'change') {
      clearTimeout(t)
      t = setTimeout(
        () =>
          api({ op: 'read' }, true)
            .then(() => S.notify?.())
            .catch(() => {}),
        150,
      )
    }
  }
  ws.onclose = (e) => {
    if (S.socket !== ws) return
    if (S.status !== 'sync') {
      S.status = 'offline'
      S.party = {}
      S.update?.()
    }
    if (e.code === 4001) {
      S.status = 'expired'
      toast('本机已退出家庭')
      setTimeout(() => location.reload(), 850)
      return
    }
    setTimeout(() => {
      if (S.socket === ws && S.key) socket()
    }, 2800)
  }
}
export function transmit(obj) {
  if (S.socket?.readyState === 1 && S.status === 'online') S.socket.send(JSON.stringify(obj))
  else fallback(obj)
}
export async function boot() {
  if (S.key)
    try {
      await api({ op: 'read' }, true)
      socket()
    } catch (e) {
      if (e.message === '请重新登录') {
        localStorage.removeItem('creek-key')
        S.key = ''
      } else toast('暂时无法同步，稍后重试')
    }
}

// A few reverse proxies block upgrades. Keep the same server checks and presence
// stream over HTTP on those networks.
let lastSync = 0,
  inFlight = false,
  failedAt = 0
async function fallback(pos) {
  if (pos.type !== 'stop' && (inFlight || Date.now() - lastSync < 240)) return
  if (!S.key) return
  lastSync = Date.now()
  inFlight = true
  try {
    const result = await api({ op: 'sync', pos }, true)
    failedAt = 0
    if (S.status !== 'online') {
      S.party = result.members
      if (S.status !== 'sync') {
        S.status = 'sync'
        S.update?.()
      }
    }
    if (result.version > S.data.version || result.locked !== S.data.locked) {
      await api({ op: 'read' }, true)
      S.notify?.()
    }
  } catch (e) {
    failedAt ||= Date.now()
    if (e.message === '请重新登录' || Date.now() - failedAt > 5500) {
      S.exit()
      toast('请重新连接家庭服务')
      failedAt = 0
    }
  } finally {
    inFlight = false
  }
}
