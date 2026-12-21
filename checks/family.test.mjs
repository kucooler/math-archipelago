import test from 'node:test'
import assert from 'node:assert/strict'
import { newFamily, perform, view, canEnter, locked } from '../server/domain.mjs'
import { suggest, review, prune } from '../server/planner.mjs'
import { ids, day, question, games } from '../shared/core.js'
const make = () => {
  const f = newFamily(true)
  f.settings.to = '24:00'
  const send = (k, op, params = {}) => perform(f, k, { op, ...params })
  const goal = () =>
    send('pa', 'goal', { last: f.goal?.id || '', type: 'plan', note: '提前准备', promise: '周末一起玩' })
  const plan = () => {
    send('pa', 'plan', { index: 2, at: Date.now() + 155000, goal: f.goal.id })
    return f.plans[0].id
  }
  return { f, send, goal, plan }
}
test('6 activities, score deduplication, hints, independent player progress', () => {
  const { send, f } = make()
  for (const game of Object.keys(games)) {
    const params = {
      game,
      n: 0,
      level: 9,
      value: question(game).answer,
      arr: game === 'water' ? [2, 3] : [2, 2],
    }
    send('iz', 'hint', params)
    assert.equal(send('iz', 'answer', params).reward, 2)
    assert.equal(send('iz', 'answer', params).reward, undefined)
    send('iz', 'next', params)
    assert.throws(() => send('iz', 'answer', params))
  }
  assert.equal(f.people.iz.stars, 12)
  assert.equal(f.people.mq.stars, 0)
  assert.equal(f.house.stars, 6)
  send('iz', 'item', { item: 'cat' })
  assert.equal(f.people.iz.stars, 0)
  send('iz', 'item', { item: 'cat' })
  assert.throws(() => send('iz', 'item', { item: 'hat' }))
})
test('level bounds, stale round rejection, skipping, saved drafts, invalid purchases', () => {
  const { send, f } = make()
  for (const level of [9, 19, 20, 99, 100]) {
    for (let n = 0; n < 250; n++) {
      const { a, b, answer } = question('math', level, n)
      assert.ok(a >= 1 && a <= level && b >= 1 && b <= level)
      assert.equal(a * b, answer)
    }
  }
  const q = { game: 'math', n: 0, level: 9 }
  send('iz', 'draft', { ...q, value: '12' })
  assert.equal(view(f, 'iz').p.games.math.draft, '12')
  send('iz', 'level', { ...q, value: 100 })
  assert.equal(f.people.iz.games.math.level, 100)
  assert.equal(f.people.iz.stars, 0)
  assert.equal(send('iz', 'answer', { ...q, game: 'buy', arr: [0, 12] }).correct, false)
  assert.equal(send('iz', 'answer', { ...q, game: 'buy', arr: [2, 2] }).correct, true)
})
test('server isolates rooms, private letters, child signals and feedback', () => {
  const { send, f } = make()
  send('iz', 'room', { value: 1 })
  send('iz', 'letter', { to: 'pa', text: '只给爸爸' })
  send('iz', 'device', { slot: 2, lock: '未知', net: '未知', minutes: 25, purpose: '创作' })
  assert.equal(view(f, 'pa').letters.length, 1)
  assert.equal(view(f, 'ma').letters.length, 0)
  assert.equal(view(f, 'mq').signals.length, 0)
  assert.equal(view(f, 'pa').roster.iz.room, null)
  assert.equal(canEnter(f, 'mq', 'iz'), false)
  send('iz', 'guest', { value: 'mq' })
  assert.equal(canEnter(f, 'mq', 'iz'), true)
  send('iz', 'guest', { value: null })
  assert.equal(canEnter(f, 'mq', 'iz'), false)
  assert.throws(() => send('iz', 'goal'))
  assert.throws(() => send('iz', 'settings'))
  assert.throws(() => send('iz', 'schedule'))
})
test('family votes, withdrawal, reminder cancellation, revoking goals', () => {
  const { f, send, goal, plan } = make()
  goal()
  const id = plan()
  send('pa', 'settings', { limit: 30, from: '07:00', to: '21:00', rev: 0, voice: true })
  assert.throws(() => send('pa', 'schedule', { id }))
  for (const k of ids) send(k, 'rsvp', { id, value: 'share' })
  assert.equal(f.plans[0].public, true)
  send('pa', 'schedule', { id })
  send('iz', 'rsvp', { id, value: 'yes' })
  assert.equal(f.alerts[0].status, 'cancelled')
  assert.equal(f.plans[0].public, false)
  assert.throws(() => send('iz', 'finish', { id, value: 'done' }))
  goal()
  assert.equal(f.plans[0].status, 'cancel')
})
test('allowances and game time enforced independently of help requests', () => {
  const { send, f } = make()
  f.people.iz.used = 45 * 60
  assert.ok(locked(f, 'iz'))
  assert.throws(() => send('iz', 'next', { game: 'math', n: 0, level: 9 }))
  send('iz', 'help')
  send('iz', 'extend')
  const id = f.letters[0].id
  assert.throws(() => send('mq', 'reply', { id, approve: true }))
  send('ma', 'reply', { id, approve: true })
  assert.equal(locked(f, 'iz'), false)
  assert.throws(() => send('pa', 'reply', { id, approve: true }))
  f.people.iz.used += 600
  assert.ok(locked(f, 'iz'))
})
test('planning respects pauses, refusal, two approvals and purging', () => {
  const { f, send, goal, plan } = make()
  goal()
  const first = suggest(f, 'iz')[0]
  send('iz', 'prefer', { index: first.index, value: 'later' })
  assert.ok(!suggest(f, 'iz').some((x) => x.index === first.index))
  send('iz', 'feedback', { game: 'water', detail: '想休息' })
  plan()
  assert.equal(f.plans[0].rsvp.iz, undefined)
  assert.match(review(f, 'iz').next, /休息/)
  assert.throws(() => send('iz', 'memory', { key: 'long', value: true }))
  send('pa', 'allow', { kid: 'iz', value: true })
  send('iz', 'memory', { key: 'long', value: true })
  f.events[0].at -= 44 * day
  prune(f)
  assert.equal(f.events.length, 1)
  send('pa', 'allow', { kid: 'iz', value: false })
  assert.equal(f.events.length, 0)
  assert.equal(review(f, 'iz').weeks.length, 1)
})
