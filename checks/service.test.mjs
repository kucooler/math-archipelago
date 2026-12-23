import { date, day } from '../shared/core.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { once } from 'node:events'
import { setTimeout as sleep } from 'node:timers/promises'
import { WebSocket } from 'ws'

test(
  'live family service: paired devices, presence isolation, restart and revocation',
  { timeout: 18000 },
  async (t) => {
    const dir = await mkdtemp(tmpdir() + '/creek-test-')
    let server, url
    async function start() {
      server = spawn(process.execPath, ['server/index.mjs'], {
        env: { HOST: '127.0.0.1', PORT: '0', DATA_DIR: dir },
      })
      server.stderr.pipe(process.stderr)
      const [message] = await once(server.stdout, 'data')
      url = 'http://127.0.0.1:' + message.toString().trim().split(' ').at(-1)
    }
    async function stop() {
      server.kill()
      await once(server, 'exit')
    }
    t.after(async () => {
      if (server.exitCode === null && server.signalCode === null) await stop()
      await rm(dir, { recursive: true })
    })
    await start()
    async function call(op, key = '', args = {}) {
      const res = await fetch(url + '/api', {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: 'Bearer ' + key },
        body: JSON.stringify({ op, ...args }),
      })
      return res.json()
    }
    const { session: pa } = await call('create', '', { member: 'pa' })
    async function join(member) {
      const { code } = await call('invite', pa, { member })
      const { session } = await call('join', '', { code })
      assert.ok(session)
      assert.ok((await call('join', '', { code })).error)
      return session
    }
    const ma = await join('ma'),
      iz = await join('iz')
    assert.ok((await call('switch', iz, { member: 'pa' })).error)
    assert.ok((await call('invite', iz, { member: 'pa' })).error)
    assert.ok((await call('leave', 'bad')).error)
    const { token } = await call('pair', iz, { slot: 3 })
    const signal = { net: '匹配', lock: '已锁', minutes: 18, at: Date.now() }
    assert.equal((await call('signal', token, signal)).accepted, true)
    assert.equal((await call('signal', token, signal)).accepted, false)
    assert.ok((await call('read', token)).error)
    assert.equal((await call('read', pa)).state.signals[0].by, 'iz')
    await call('unpair', iz, { slot: 3 })
    assert.ok((await call('signal', token, signal)).error)
    const other = (await call('create', '', { member: 'pa' })).session
    async function connect(key) {
      const ws = new WebSocket(url.replace('http', 'ws') + '/party')
      await once(ws, 'open')
      const send = (obj) => ws.send(JSON.stringify(obj))
      send({ key })
      assert.equal(JSON.parse((await once(ws, 'message'))[0]).type, 'ready')
      send({ type: 'pos', x: 1, z: 3, angle: 1, zone: 'living', emote: 'hi' })
      return ws
    }
    const a = await connect(pa),
      b = await connect(ma),
      c = await connect(other)
    await sleep(180)
    const party = async (w) => JSON.parse((await once(w, 'message'))[0]).members
    assert.equal((await party(a)).ma.emote, 'hi')
    assert.deepEqual(await party(c), {})
    const { members } = await call('sync', pa, {
      pos: { type: 'pos', zone: 'living', x: 2, z: 4, angle: 1 },
    })
    assert.equal(members.ma.emote, 'hi')
    await call('sync', pa, { pos: { type: 'stop' } })
    const closed = once(b, 'close')
    await call('revoke', pa, { member: 'ma' })
    assert.equal((await closed)[0], 4001)
    assert.ok((await call('read', ma)).error)
    a.close()
    c.close()
    const mq = await join('mq')
    const due = Date.parse(date(Date.now() + day) + 'T10:00:00+08:00')
    const task = { to: 'iz', title: '一起收拾材料', due, minutes: 5 }
    assert.ok((await call('job', iz, task)).error)
    assert.ok((await call('job', pa, task)).state)
    assert.equal((await call('desk', mq)).board.jobs.length, 0)
    await call('letter', iz, { to: 'pa', text: '我想去公园' })
    await stop()
    await start()
    assert.equal((await call('desk', iz)).board.jobs[0].title, task.title)
    assert.equal((await call('desk', other)).board.jobs.length, 0)
    assert.equal((await call('read', pa)).state.letters[0].text, '我想去公园')
    assert.equal((await call('read', other)).state.letters.length, 0)
  },
)
