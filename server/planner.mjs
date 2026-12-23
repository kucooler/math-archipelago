import { tasks, goals, kids, day, date, local, ids, adult } from '../shared/core.js'
export function suggest(f, who, now = Date.now()) {
  const goal = f.goal
  if (!goal || goal.end <= now) return []
  const allowed = kids.filter((k) => who === k || adult(who))
  const recent = f.events.filter(
    (x) =>
      allowed.includes(x.by) &&
      x.at >= now - (f.people[x.by]?.long ? 28 : 7) * day &&
      x.goal === goal.id,
  )
  const plans = f.plans.filter(
    (p) =>
      p.goal === goal.id &&
      (p.owner === who || who in p.rsvp) &&
      p.status !== 'cancel' &&
      now - p.at < (f.people[who].long ? 28 : 7) * day,
  )
  return tasks
    .map(([name, field, game, match], index) => {
      const relevant = match.includes(goal.type),
        unseen = allowed.filter(
          (k) => !f.people[k].experience[index] && !recent.some((x) => x.by === k && x.game === game),
        )
      const keep = allowed.filter(
        (k) => !f.people[k].paused && f.people[k].experience[index] !== 'later',
      )
      const interest = keep.filter((k) => f.people[k].experience[index] === 'again')
      const curious = keep.some((k) => f.people[k].experience[index] === 'new')
      const recentDifficulty = keep.some(
        (k) =>
          recent
            .filter((e) => e.by === k && e.game === game && ['pass', 'miss'].includes(e.kind))
            .slice(0, 2)
            .filter((e) => e.kind === 'miss').length === 2,
      )
      const score =
        (relevant ? 10 : 0) +
        unseen.length * 2 +
        interest.length * 2 +
        (curious ? 5 : 0) -
        (recentDifficulty ? 2 : 0) -
        plans.filter((p) => p.index === index).length * 6
      return {
        index,
        score,
        unseen,
        keep,
        interest,
        relevant,
        why:
          (relevant ? '练习「' + goals[goal.type] + '」' : '换一个角度试试') +
          (unseen.length ? ' · ' + field + '经历待核对' : ' · 从熟悉的经验延伸') +
          (interest.length ? ' · 有人愿意再试' : '') +
          (curious ? ' · 本人想了解新领域' : '') +
          (recentDifficulty ? ' · 先请家长示范' : ''),
      }
    })
    .filter((x) => x.keep.length)
    .sort((a, b) => b.score - a.score || a.index - b.index)
}
// Child-specific observations, never infer capability from raw time or absence.
export function review(f, k, now = Date.now()) {
  const p = f.people[k],
    events = f.events.filter((e) => e.by === k && e.at >= now - (p.long ? 84 : 7) * day)
  const recent = events.filter((e) => e.at >= now - 7 * day)
  const correct = recent.filter((e) => e.kind === 'pass')
  const tries = recent.filter((e) => ['pass', 'miss'].includes(e.kind))
  const notes = events.filter((e) => e.kind === 'feedback')
  const independent = notes.filter((e) => e.detail === '自己完成' && e.goal && e.goal === f.goal?.id)
  const active = events.filter((e) => e.game === tries[0]?.game && ['pass', 'miss'].includes(e.kind))
  let next = '没有足够的尝试记录。可以先请家长做个示范。'
  if (tries.length) next = '保留当前提示，用纸笔或实物再试一次。'
  if (active.slice(0, 2).filter((x) => x.kind === 'miss').length === 2)
    next = '同类挑战连续遇到困难，下一题先拆小一步，无需加量。'
  if (
    new Set(independent.map((e) => e.game)).size >= 2 &&
    new Set(independent.map((e) => date(e.at))).size >= 2
  )
    next = '两个不同场景、不同日期都有本人独立完成的反馈。可少给一次开场提示，保留求助。'
  if (p.paused) next = '本人想休息，暂停普通邀请。下次由本人选择何时恢复。'
  const missed = f.plans.filter(
    (pl) =>
      pl.owner && (pl.owner === k || k in pl.rsvp) && pl.status === 'missed' && pl.end >= now - 7 * day,
  ).length
  if (missed) next += ' 大人有未赴约的记录，请先协调家长时间。'
  const weeks = Array.from({ length: p.long ? 12 : 1 }, (_, i) => {
    const w = events.filter((e) => e.at > now - (i + 1) * 7 * day && e.at <= now - i * 7 * day)
    return {
      tried: w.filter((e) => e.kind === 'pass' || e.kind === 'miss').length,
      help: w.filter((e) => e.kind === 'hint').length,
      own: w.filter((e) => e.kind === 'feedback' && e.detail === '自己完成').length,
    }
  })
  return {
    next,
    correct: correct.length,
    tried: tries.length,
    days: new Set(recent.map((e) => date(e.at))).size,
    weeks,
    records: events.slice(0, 60),
  }
}
export function prune(f, now = Date.now()) {
  f.events = f.events
    .filter((e) => e.at >= now - (e.kind === 'feedback' && f.people[e.by]?.long ? 84 : 28) * day)
    .slice(0, 1800)
  f.letters = f.letters.filter((e) => (e.closed ? e.closed > now - 7 * day : e.at > now - 28 * day))
  if (f.care && f.care.day !== date(now)) f.care = null
  for (const a of f.plans) {
    if (a.end < now || a.goal !== f.goal?.id || f.goal.end <= now) a.public = false
  }
  f.plans = f.plans.filter((p) => p.end > now - 84 * day)
  f.log = f.log.filter((e) => e.at >= now - 28 * day).slice(0, 120)
  f.alerts = f.alerts.filter((e) => e.due > now - day * 7)
  f.signals = f.signals.filter((e) => e.at > now - day * 7)
}

// This view is recalculated from current permissions and source events on each read.
// It never promotes an inference to a goal, a device action or a meeting.
export function roadmap(f, who, now = Date.now()) {
  const g = f.goal,
    parent = adult(who)
  if (!g) return null
  const n = Math.min(3, Math.floor(Math.max(0, now - g.start) / (7 * day)))
  const week = Math.max(0, n)
  const themes = {
    plan: [
      '写出一件想做的事和两样材料',
      '先排步骤，再分配角色',
      '换一个预算，找出需要调整的步骤',
      '画下计划与实际的一个差别',
    ],
    check: [
      '大人先说一个可以验证的猜想',
      '只改变一项，保留其他条件',
      '换一处地点重试，找一个例外',
      '一起说说哪些证据还缺失',
    ],
    express: [
      '听完对方的想法再复述',
      '分别用图和手势传达同一个意思',
      '换一位家人试读，允许用自己喜欢的方式表达',
      '先问哪里有趣，再问哪里有打扰',
    ],
    number: [
      '用手边的物件分成几组',
      '比较两种摆法，自己选算法',
      '去另一个摊位试算不同单价',
      '和家人分享一种容易核对的办法',
    ],
  }
  const stages = themes[g.type].map((text, i) => ({
    start: date(g.start + i * day * 7),
    text,
    current: i === week && g.end > now,
  }))
  const steps = []
  for (let i = 0; i < 7; i++) {
    const at = now + i * day,
      when = date(at)
    if (when >= date(g.end)) break
    const dow = new Date(when + 'T12:00:00Z').getUTCDay()
    const plan = f.plans.find(
      (p) =>
        p.goal === g.id &&
        date(p.at) === when &&
        p.status === 'open' &&
        p.end >= now &&
        who in p.rsvp &&
        p.rsvp[who] !== 'no',
    )
    const text = [
      '聊一件喜欢的事。下周可以少做什么？',
      '听听每个人的心愿',
      '用五分钟试试本周的小步骤',
      '不排新任务，留给自由活动',
      '大人准备一份材料，孩子可以旁观',
      '核对周末的时间，没回复就留白',
      '留一段家长陪伴时间，一起选活动',
    ][dow]
    steps.push({
      when,
      day: '日一二三四五六'[dow],
      text: plan
        ? local(plan.at).slice(11) + ' ' + tasks[plan.index][0]
        : f.people[who].paused
          ? '暂缓新邀请'
          : text,
      booked: !!plan,
    })
  }
  const analysis = []
  for (const k of kids.filter((k) => parent || k === who)) {
    const days = f.people[k].long ? 28 : 7
    const records = f.events.filter((e) => e.goal === g.id && e.by === k && now - e.at < days * day)
    const self = records.filter((e) => e.kind === 'feedback' && e.detail === '自己完成')
    const evidence =
      new Set(self.map((e) => e.game)).size >= 2 && new Set(self.map((e) => date(e.at))).size >= 2
    const help = records.filter((e) => e.kind === 'hint' || e.detail === '想休息').length
    const selfCount = self.length
    const change = f.people[k].paused
      ? '先暂停邀请，由本人决定恢复。'
      : help
        ? '下次先问要不要示范，保留自己尝试的选择。'
        : evidence
          ? '可在同一目标下少给一次提示，遇到困难随时恢复。'
          : '保留原来的帮助，先补一个不同场景的观察。'
    analysis.push({ k, days, selfCount, help, evidence, change })
  }
  return { stages, steps, analysis, expired: now >= g.end }
}
