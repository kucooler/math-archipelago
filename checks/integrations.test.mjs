import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { deliver, draftAdvice } from '../server/integrations.mjs'
import { newFamily, perform, view } from '../server/domain.mjs'

async function gateway(t) {
  const received = []
  const server = createServer(async (req, res) => {
    let raw = ''
    for await (const chunk of req) raw += chunk
    received.push({ path: req.url, data: JSON.parse(raw) })
    res.end(JSON.stringify({ choices: [{ message: { content: '用三张卡片试试。' } }] }))
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  const root = 'http://127.0.0.1:' + server.address().port
  return {
    received,
    env: {
      AI_ENDPOINT: root + '/model',
      AI_TOKEN: 'fake',
      AI_MODEL: 'test',
      HA_URL: root,
      HA_TOKEN: 'fake',
      HA_FAMILY: 'test',
      HA_ENTITY: 'notify.living',
    },
  }
}
test('external coach only receives the public goal category and predefined titles', async (t) => {
  const { env, received } = await gateway(t)
  const f = newFamily()
  perform(f, 'pa', { op: 'goal', type: 'number', last: '', note: '不要发送这段话', promise: '家长私事' })
  perform(f, 'iz', { op: 'letter', to: 'pa', text: '我的心愿' })
  const x = await draftAdvice(env, f.goal.type, view(f, 'pa').ideas)
  assert.match(x.text, /卡片/)
  assert.doesNotMatch(JSON.stringify(received), /这段话|家长私事|我的心愿|伊泽|麦琪/)
  assert.match(received[0].data.messages[0].content, /生活中的数学/)
})
test('gateway sends approved generic copy once, never replays expired or private reminders', async (t) => {
  const { env, received } = await gateway(t)
  const f = newFamily()
  const now = Date.parse('2026-05-02T10:00:00+08:00')
  f.settings.voice = true
  f.goal = { id: 'g', end: now + 7200000 }
  const pl = { id: 'p', public: true, status: 'open', goal: 'g', at: now }
  f.plans.push(pl)
  const make = () => ({ plan: 'p', due: now, status: 'waiting' })
  const a = make(),
    states = []
  const run = (entry, time = now, home = 'test') =>
    deliver(env, home, f, entry, () => states.push(entry.status), time)
  await Promise.all([run(a), run(a)])
  assert.deepEqual(states, ['unknown', 'submitted'])
  assert.equal(received[0].path, '/api/services/notify/send_message')
  assert.deepEqual(received[0].data, {
    entity_id: 'notify.living',
    message: '今天的家庭活动准备好了，欢迎到客厅集合。',
  })
  const missed = make(),
    privatePlan = make(),
    other = make()
  await run(missed, now + 61000)
  await run(other, now, 'another')
  pl.public = false
  await run(privatePlan)
  assert.deepEqual([missed.status, other.status, privatePlan.status], ['expired', 'card', 'expired'])
  assert.equal(received.length, 1)
})
