import { goals, tasks, clock } from '../shared/core.js'

// Only predefined task titles and the chosen goal category leave the server.
// The returned text has no tool permissions.
export async function draftAdvice(env, goalType, ideas) {
  const titles = ideas.map((t) => tasks[t.index][0])
  const res = await fetch(env.AI_ENDPOINT, {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.timeout(12000),
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + env.AI_TOKEN },
    body: JSON.stringify({
      model: env.AI_MODEL,
      messages: [
        {
          role: 'user',
          content:
            '用中文给家长一条可选的线下活动和示范问法，150字以内，避免火电、外出和隐私采集。方向 ' +
            goals[goalType] +
            '。参考活动 ' +
            titles.join('、'),
        },
      ],
      max_tokens: 400,
    }),
  })
  if (!res.ok) throw Error('模型暂不可用，仍可使用本地建议')
  const text = (await res.json()).choices?.[0]?.message?.content
  if (typeof text !== 'string' || !text.trim()) throw Error('模型未给出建议，请稍后再试')
  return { text: text.slice(0, 650) }
}
export function connected(env, id) {
  return id === env.HA_FAMILY && !!(env.HA_URL && env.HA_TOKEN && env.HA_ENTITY)
}
export async function deliver(env, id, f, t, persist, now = Date.now()) {
  if (t.status !== 'waiting' || t.due > now) return
  const pl = f.plans.find((a) => a.id === t.plan)
  if (
    !pl?.public ||
    pl.status !== 'open' ||
    pl.at !== t.due ||
    !f.settings.voice ||
    pl.goal !== f.goal?.id ||
    f.goal.end <= now ||
    clock(now) < f.settings.from ||
    clock(now) >= f.settings.to ||
    now - t.due > 60000
  )
    t.status = 'expired'
  else if (f.demo || !connected(env, id)) t.status = 'card'
  else {
    // Save an at-most-once marker before touching the external gateway.
    t.status = 'unknown'
    persist(id)
    try {
      const res = await fetch(env.HA_URL + '/api/services/notify/send_message', {
        method: 'POST',
        redirect: 'error',
        signal: AbortSignal.timeout(5000),
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + env.HA_TOKEN },
        body: JSON.stringify({
          entity_id: env.HA_ENTITY,
          message: '今天的家庭活动准备好了，欢迎到客厅集合。',
        }),
      })
      t.status = res.ok ? 'submitted' : 'failed'
    } catch {}
  }
  persist(id)
}
