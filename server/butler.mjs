// The household clock is UTC+8 throughout. No OS location, message body or
// online/offline state is used as evidence of contact or of adult presence.
import { randomUUID } from 'node:crypto'
import { date, day, clock, kids, ids, adult, roles, tasks } from '../shared/core.js'
import { suggest } from './planner.mjs'

const minute = 60000
const at = (d, t) => Date.parse(d + 'T' + t + ':00+08:00')
const weekday = (d) => new Date(d + 'T00:00Z').getUTCDay()
const workday = (d) => ![0, 6].includes(weekday(d))
const active = (j) => ['offered', 'started', 'waiting'].includes(j.state)
const allowed = (j, k) => k === j.to || k === j.by || (adult(k) && kids.includes(j.to))
const validate = (ok, message = '这一步需要本人或家长确认') => {
  if (!ok) throw Error(message)
}
const hhmm = (t) => typeof t === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(t)
const theme = [
  ['纸笔、12 个小物件', '先摆一组，剩下的交给孩子。', '只摆两组，看看每组够不够。'],
  ['纸笔、两张卡片', '先拍两段节奏，请孩子选一种。', '用两个手势代替声音。'],
  ['两张蓝纸条', '把纸条当水流，先只移动一条。', '用手指比出水量，不接触真实水闸。'],
  ['纸笔、两片落叶或照片', '比一比边缘，换个方法再分一次。', '在家看两张图，找一处不同。'],
  ['一根短绳、方格纸', '围一个长方形，再换一种围法。', '只画两个小方格。'],
  ['两张手写价签', '先演示一次只看单价的误会。', '指一指哪张价签写了数量。'],
  ['纸笔、两张便签', '照着孩子的手势走两步，请孩子来纠正。', '坐着用手势表达停和走。'],
  ['两件玩具、纸和笔', '家长先扮顾客，提出一个小要求。', '只给小店取个名字。'],
]
const step = {
  plan: ['先挑两样材料。', '把顺序讲给家人听。', '如果少一样材料，怎么改？', '说说计划和实际哪里不同。'],
  check: ['猜一次结果。', '只改一个条件再看。', '找一个不一样的例子。', '还有哪一步需要验证？'],
  number: ['先分组再数。', '用另一种摆法核对。', '改一个数量再试。', '给家人看你的检查方法。'],
  express: ['先听对方说完。', '换个手势或图案试试。', '请另一位家人试读。', '说说哪种表达更自在。'],
}

// A private installation can override the generic example for new households.
function initialRoutine() {
  const { CREEK_CONTACT: start, CREEK_ETA_MA: ma, CREEK_ETA_PA: pa } = process.env
  const config =
    [start, ma, pa].every(hhmm) && start < ma && start < pa
      ? { start, ma, pa }
      : { start: '18:00', ma: '19:00', pa: '19:30' }
  return { ...config, primary: 'ma', rev: 0 }
}
export function init(f) {
  return (f.butler ??= { config: initialRoutine(), jobs: [], daily: {}, reflections: [] })
}
const latest = (s, d) => s.daily[d] || {}
const current = (s, d) => (s.daily[d] ??= {})
function timing(f, d) {
  const s = init(f),
    c = s.config,
    today = latest(s, d)
  const care = f.care?.day === d ? f.care : null
  const primary = care?.duty || c.primary
  return {
    workday: workday(d),
    start: c.start,
    ma: today.ma || c.ma,
    pa: today.pa || c.pa,
    primary,
    backup: primary === 'ma' ? 'pa' : 'ma',
    dutySet: !!care,
    seen: !!care?.seen,
    onsite: !!care?.onsite,
    handedBy: care?.seen ? care.by : null,
    rev: care?.rev || 0,
  }
}
function held(f, k, t, now) {
  if (!kids.includes(k)) return ''
  const d = date(t),
    p = f.people[k],
    r = timing(f, d)
  if (p.paused) return '已暂停邀请'
  if (latest(init(f), d)[k]?.energy === 'rest') return '今天先休息'
  if (clock(t) < f.settings.from || clock(t) >= f.settings.to) return '静默时段'
  if (date(now) === d && workday(d) && clock(now) >= r.start && !r.seen && !r.onsite)
    return '等待大人确认现场照看'
  return ''
}
const weekStart = (t) => date(t - ((weekday(date(t)) + 6) % 7) * day)
function advice(f, k, now) {
  const s = init(f),
    p = f.people[k],
    d = date(now),
    energy = latest(s, d)[k]?.energy
  const recent = f.events.filter(
    (e) => e.by === k && e.goal === f.goal?.id && now - e.at < (p.long ? 28 : 7) * day,
  )
  const note = s.reflections.find(
    (v) => v.by === k && v.goal === f.goal?.id && now - v.at < (p.long ? 28 : 7) * day,
  )
  const candidates = suggest(f, k, now)
  if (!candidates.length || energy === 'rest') return []
  const fresh = f.signals.filter(
    (v) => v.by === k && v.minutes !== null && date(v.at) === d && now - v.at <= 5 * minute,
  )
  const screen = p.useTime && fresh.some((v) => v.minutes >= 45)
  const independent = recent.filter((e) => e.kind === 'feedback' && e.detail === '自己完成')
  const variety =
    new Set(independent.map((e) => e.game)).size >= 2 &&
    new Set(independent.map((e) => date(e.at))).size >= 2
  const last = f.plans.find(
    (a) => a.status === 'missed' && a.goal === f.goal.id && k in a.rsvp && now - a.at < 7 * day,
  )
  const lastJob = s.jobs.find(
    (j) =>
      j.to === k && j.goal === f.goal.id && j.source === 'auto' && j.day < d && now - j.due < 7 * day,
  )
  const score = (a) =>
    a.score -
    (a.index === lastJob?.index ? 6 : 0) +
    (note?.value === 'change' && !p.experience[a.index] ? 6 : 0)
  candidates.sort((a, b) => score(b) - score(a) || a.index - b.index)
  const primary = candidates[0],
    alternative =
      candidates.slice(1).find((c) => c.unseen.length || p.experience[c.index] === 'new') ||
      candidates[1]
  return [primary, alternative].filter(Boolean).map((a) => {
    const i = a.index,
      [name, field, game] = tasks[i],
      [materials, demo, easy] = theme[i]
    const trials = recent.filter((e) => e.game === game && ['miss', 'pass'].includes(e.kind)).slice(0, 2)
    const needs =
      (trials.length === 2 && trials.every((e) => e.kind === 'miss')) ||
      recent.filter((e) => e.game === game && e.kind === 'feedback')[0]?.detail === '有帮助'
    const light = energy === 'light' || note?.value === 'less' || needs || last || screen
    const phase = Math.max(0, Math.min(3, Math.floor((now - f.goal.start) / day / 7)))
    const why = [a.why]
    if (energy === 'light') why.push('今天想轻松些')
    if (note?.value === 'less') why.push('本人希望减少任务')
    if (note?.value === 'change') why.push('本人想换个方向')
    if (last) why.push('先由大人补上陪伴')
    if (needs) why.push('先示范一次，再决定是否继续')
    if (screen) why.push('本人同意参考的当日用时达到 45 分钟，建议离屏')
    if (!light && variety) why.push('两天、两个场景有独立反馈，试着少提示一步')
    return {
      index: i,
      name,
      field,
      materials,
      why: why.join(' · '),
      minutes: light ? 3 : k === 'iz' ? 5 : 10,
      action: step[f.goal.type][phase] + (light ? easy : tasks[i][k === 'iz' ? 4 : 5]),
      example:
        note?.value === 'lead'
          ? '由孩子选材料和顺序，大人跟着做。'
          : variety && !light
            ? '先等孩子选方法，需要时再示范。'
            : demo,
      unknown: a.unseen.includes(k),
    }
  })
}
function autoTime(f, d, k) {
  const c = timing(f, d),
    w = weekday(d)
  const start = at(d, c.start)
  const offset = k === 'iz' ? 0 : 10 * minute
  if (!workday(d)) return at(d, w === 6 ? '10:00' : '16:00') + offset
  return Math.max(start, Math.min(at(d, c.ma), at(d, c.pa))) + 10 * minute + offset
}
function autoAllowed(f, d, k, due, now) {
  const g = f.goal,
    s = init(f)
  return !!(
    date(due) === d &&
    g?.auto &&
    g.end > due &&
    g.end > now &&
    g.start <= due &&
    weekday(d) !== 3 &&
    !held(f, k, due, now) &&
    !s.jobs.some((j) => j.day === d && j.to === k) &&
    !f.plans.some((a) => a.status === 'open' && date(a.at) === d && k in a.rsvp && a.rsvp[k] !== 'no')
  )
}
function makeJob(by, to, title, due, minutes, created, other = {}) {
  return {
    id: randomUUID(),
    by,
    to,
    title,
    due,
    minutes,
    day: date(due),
    created,
    state: 'offered',
    rev: 0,
    ...other,
  }
}
function retire(j, now, state = 'cancelled') {
  j.state = state
  j.closed = now
  j.rev++
}
function autoStop(f, j, now) {
  if (!j.goal) return false
  return (
    !f.goal?.auto ||
    j.goal !== f.goal.id ||
    f.goal.end <= now ||
    f.people[j.to].experience[j.index] === 'later' ||
    (j.state === 'offered' &&
      f.plans.some(
        (a) => a.status === 'open' && date(a.at) === j.day && j.to in a.rsvp && a.rsvp[j.to] !== 'no',
      ))
  )
}
// Idempotent across reads, timer ticks, double clicks and service restarts.
// A missed window never creates catch-up work for a child.
export function advance(f, now = Date.now()) {
  const s = init(f),
    d = date(now)
  let changed = false
  for (const j of s.jobs) {
    if (!active(j)) continue
    if (j.day < d) {
      retire(j, now, 'expired')
      changed = true
    } else if (
      autoStop(f, j, now) ||
      f.people[j.to].paused ||
      latest(s, j.day)[j.to]?.energy === 'rest'
    ) {
      retire(j, now)
      changed = true
    } else if (
      j.source === 'auto' &&
      j.state === 'offered' &&
      latest(s, d)[j.to]?.energy === 'light' &&
      j.minutes > 3
    ) {
      const next = advice(f, j.to, now).find((a) => a.index === j.index)
      if (next) {
        j.minutes = next.minutes
        j.action = next.action
        j.rev++
        changed = true
      }
    }
  }
  for (const k of kids) {
    const due = autoTime(f, d, k)
    if (
      now < due ||
      now >= due + 30 * minute ||
      !autoAllowed(f, d, k, due, now) ||
      clock(now) >= f.settings.to
    )
      continue
    const a = advice(f, k, now)[0]
    if (!a) continue
    s.jobs.unshift(
      makeJob(f.goal.by, k, a.name, due, a.minutes, now, {
        source: 'auto',
        goal: f.goal.id,
        index: a.index,
        action: a.action,
      }),
    )
    changed = true
  }
  return changed
}
export function trimButler(f, now) {
  const s = f.butler
  if (!s) return
  for (const d in s.daily) if (d !== date(now)) delete s.daily[d]
  s.jobs = s.jobs.filter((j) => j.due > now - 7 * day)
  s.reflections = s.reflections.filter((v) => v.at > now - (f.people[v.by]?.long ? 84 : 7) * day)
}
export function applyButler(f, k, b, record, audit, now = Date.now()) {
  const s = init(f),
    d = date(now),
    parent = adult(k),
    r = timing(f, d)
  const log = (text) => audit(f, roles[k] + ' · ' + text)
  const checkDay = () => validate(b.day === d, '已经跨天，请刷新后确认')
  switch (b.op) {
    case 'routine': {
      validate(parent && b.rev === s.config.rev, '安排已变更，请刷新确认')
      const { start, ma, pa, primary } = b
      validate(
        [start, ma, pa].every(hhmm) && start < ma && start < pa && adult(primary),
        '请核对联系和到家时间',
      )
      s.config = { start, ma, pa, primary, rev: b.rev + 1 }
      log('更新工作日晚间安排')
      break
    }
    case 'coverage': {
      checkDay()
      validate(parent && adult(b.duty) && ['assign', 'onsite', 'handover', 'reopen'].includes(b.mode))
      validate(r.rev === b.rev, '另一位家长刚更新了安排，请核对后再确认')
      validate(r.seen ? b.mode === 'reopen' : b.mode !== 'reopen' || r.onsite, '请先核对当前接手状态')
      if (b.eta) {
        validate(hhmm(b.eta) && b.eta > r.start, '请填写今天联系时间之后的预计到家时间')
        current(s, d)[k] = b.eta
      }
      f.care = {
        day: d,
        at: now,
        by: k,
        duty: b.duty,
        rev: r.rev + 1,
        seen: b.mode === 'handover',
        onsite: b.mode === 'onsite' || (b.mode === 'assign' && r.onsite),
      }
      log(
        {
          assign: '更新今日联系安排',
          onsite: '确认可信成年人在场',
          handover: '确认本人现场接手',
          reopen: '更正接手状态，恢复跟进',
        }[b.mode],
      )
      break
    }
    case 'pulse': {
      checkDay()
      validate(!parent && ['ready', 'light', 'rest'].includes(b.energy))
      const v = current(s, d)
      v[k] = { ...v[k], energy: b.energy, at: now }
      break
    }
    case 'contact': {
      checkDay()
      validate(!parent && workday(d) && clock(now) >= r.start && !r.seen)
      const v = current(s, d)
      v[k] = { ...v[k], contact: now }
      break
    }
    case 'verifyContact': {
      checkDay()
      validate(parent && kids.includes(b.kid) && workday(d) && clock(now) >= r.start && !r.seen)
      const v = current(s, d)
      v[b.kid] = { ...v[b.kid], verified: now, verifiedBy: k }
      break
    }
    case 'referenceTime':
      validate(!parent && typeof b.value === 'boolean')
      f.people[k].useTime = b.value
      break
    case 'auto':
      validate(
        parent && f.goal && f.goal.id === b.goal && f.goal.end > now && typeof b.value === 'boolean',
      )
      validate((f.goal.autoRev || 0) === b.rev, '授权已更新，请先刷新')
      f.goal.auto = b.value
      f.goal.autoRev = b.rev + 1
      log(b.value ? '允许本轮每日最多一次自主邀请' : '停止本轮自主邀请')
      break
    case 'job': {
      validate(parent && ids.includes(b.to))
      validate(
        typeof b.title === 'string' && b.title.trim() && b.title.trim().length <= 60,
        '请写下 1 至 60 字的小任务',
      )
      validate(
        [3, 5, 10, 15, 20, 30].includes(b.minutes) &&
          Number.isSafeInteger(b.due) &&
          b.due >= now - 30000 &&
          b.due <= now + 14 * day,
        '请选择未来两周内的时间和时长',
      )
      validate(
        clock(b.due) >= f.settings.from &&
          clock(b.due + b.minutes * minute) < f.settings.to &&
          date(b.due + b.minutes * minute) === date(b.due),
        '请避开家庭静默时段',
      )
      validate(
        !f.people[b.to].paused && latest(s, date(b.due))[b.to]?.energy !== 'rest',
        '对方已暂停邀请或今天想休息',
      )
      const same = s.jobs.filter(
        (j) => j.day === date(b.due) && j.to === b.to && j.state !== 'cancelled',
      )
      validate(
        same.length < 3 &&
          !same.some((j) => Math.abs(j.due - b.due) < 30 * minute) &&
          !f.plans.some(
            (a) =>
              a.status === 'open' &&
              b.to in a.rsvp &&
              a.rsvp[b.to] !== 'no' &&
              b.due < a.end &&
              b.due + b.minutes * minute > a.at,
          ),
        '时间冲突或当天已有三项任务，留点空白吧',
      )
      s.jobs.unshift(makeJob(k, b.to, b.title.trim(), b.due, b.minutes, now, { source: 'parent' }))
      break
    }
    case 'jobAction': {
      const j = s.jobs.find((j) => j.id === b.id)
      validate(
        j && allowed(j, k) && j.rev === b.rev && active(j) && j.day >= d,
        '任务状态已变化，请刷新',
      )
      const a = b.action
      if (a === 'cancel') {
        validate(parent && (k === j.by || kids.includes(j.to)))
        retire(j, now)
        break
      }
      if (a === 'support') {
        validate(parent && j.state === 'waiting')
        j.supportedBy = k
        j.state = 'started'
        j.started = now
        j.rev++
        break
      }
      validate(k === j.to)
      if (a === 'skip') {
        retire(j, now, 'skipped')
        break
      }
      validate(
        j.day === d &&
          now >= j.due &&
          !held(f, k, j.due, now) &&
          clock(now) >= f.settings.from &&
          clock(now) < f.settings.to,
        '请在约定时间和现场照看确认后再开始',
      )
      if (a === 'later') {
        const due = now + 10 * minute,
          end = due + j.minutes * minute
        validate(
          j.state === 'offered' &&
            !j.deferred &&
            date(end) === d &&
            clock(end) < f.settings.to &&
            !s.jobs.some(
              (x) => x.id !== j.id && active(x) && x.to === k && Math.abs(x.due - due) < 30 * minute,
            ) &&
            !f.plans.some(
              (x) =>
                x.status === 'open' && k in x.rsvp && x.rsvp[k] !== 'no' && due < x.end && end > x.at,
            ),
          '这次不能再推迟了，可以选择跳过',
        )
        j.due = now + 10 * minute
        j.deferred = true
      } else if (a === 'start') {
        validate(j.state === 'offered')
        j.started = now
        j.state = 'started'
      } else if (a === 'assist') {
        validate(!parent && ['started', 'offered'].includes(j.state))
        j.state = 'waiting'
      } else if (a === 'finish') {
        validate(j.state === 'started' && ['自己完成', '一起完成', '有帮助'].includes(b.detail))
        retire(j, now, 'done')
        if (j.goal)
          record(f, k, { kind: 'feedback', game: tasks[j.index][2], detail: b.detail, activity: j.id })
        break
      } else validate(false)
      j.rev++
      break
    }
    case 'reflect': {
      validate(
        f.goal &&
          f.goal.id === b.goal &&
          b.week === weekStart(now) &&
          ['keep', 'less', 'change', 'lead', ''].includes(b.value),
      )
      s.reflections = s.reflections.filter(
        (v) => !(v.by === k && v.week === b.week && v.goal === b.goal),
      )
      if (b.value) s.reflections.unshift({ by: k, week: b.week, at: now, value: b.value, goal: b.goal })
      break
    }
    default:
      throw Error('不支持的管家操作')
  }
}

// Derive the private inbox from current facts. A resolved condition vanishes
// immediately, rather than surviving in another copy of a message or signal.
export function desk(f, k, now = Date.now()) {
  const s = init(f),
    d = date(now),
    parent = adult(k),
    r = timing(f, d)
  const live = f.goal?.end > now,
    users = parent ? kids : [k],
    today = latest(s, d)
  const jobs = s.jobs
    .filter((j) => allowed(j, k))
    .map((j) => ({ ...j, hold: active(j) ? held(f, j.to, j.due, now) : '' }))
  const inHours = clock(now) >= f.settings.from && clock(now) < f.settings.to
  const after = r.workday && clock(now) >= r.start && !r.seen
  const waiting = after && now >= at(d, r.start) + 15 * minute
  const members = users.map((id) => {
    const p = f.people[id],
      pulse = today[id] || {},
      own = jobs.filter((j) => j.to === id && j.created <= now && j.day <= d && j.due >= now - 7 * day)
    const refs = s.reflections.filter(
      (v) => v.by === id && v.goal === f.goal?.id && v.week === weekStart(now),
    )
    return {
      id,
      pulse,
      paused: p.paused,
      useTime: !!p.useTime,
      ideas: live ? advice(f, id, now) : [],
      refs,
      left: Math.max(0, Math.ceil(f.settings.limit + (p.day === d ? p.extra - p.used : 0) / 60)),
      weekly: {
        done: own.filter((j) => j.state === 'done').length,
        skipped: own.filter((j) => j.state === 'skipped').length,
        waiting: own.filter((j) => j.state === 'waiting').length,
        expired: own.filter((j) => j.state === 'expired').length,
      },
      verified: !!pulse.verified,
    }
  })
  const prompts = []
  const add = (id, text, tab, urgent = false) => prompts.push({ id, text, tab, urgent })
  const messages = f.letters.filter(
    (m) => !m.closed && m.by !== k && (m.to === k || (m.to === 'parents' && parent)),
  )
  for (const m of messages.filter((m) => m.help && m.until > now))
    add(m.id, roles[m.by] + '需要大人帮忙，请立刻直接联系本人。', 'letters', true)
  if (parent && r.workday && !r.seen) {
    const pending = members.filter((v) => !v.verified).map((v) => roles[v.id])
    if (after && waiting && pending.length)
      add(
        'unconfirmed-' + d,
        '请' +
          roles[r.primary] +
          '直接联系' +
          pending.join('、') +
          '，未接通请' +
          roles[r.backup] +
          '接力。',
        'care',
        true,
      )
    if (after && !r.onsite)
      add('coverage-' + d, '尚未确认成年人在场，请爸妈立即落实照看。', 'care', true)
    else if (!after && now >= at(d, r.start) - 30 * minute && !r.onsite)
      add('prepare-' + d, '提前落实今天的主联系人与能到场的成年人。', 'care')
    else if (after && !waiting && pending.length) add('check-' + d, '请直接联系孩子并逐一确认。', 'care')
    if (after && clock(now) >= [r.ma, r.pa].sort()[0])
      add('arrival-' + d, '已过首位家长预计到家时间，实际接手仍待确认。', 'care', true)
  } else if (!parent && after && !members[0].pulse.contact && !members[0].verified) {
    add('contact-' + d, '现在请和家长直接通话，有困难可以随时求助。', 'care', true)
  }
  for (const j of jobs)
    if (j.state === 'waiting' && parent)
      add('assist-' + j.id, roles[j.to] + '想请大人一起做，请先联系本人。', 'today')
  if (inHours) {
    for (const m of messages.filter((m) => !m.help && (!m.ext || m.until > now)))
      add(m.id, m.ext ? '有一份延时申请需要答复。' : '有一条心愿等你回应。', 'letters')
    for (const j of jobs) {
      if (!active(j) || j.hold || j.day !== d) continue
      if (k === j.to && now >= j.due) {
        if (j.state === 'offered')
          add(j.id + '-' + j.rev, '有一项小事到时间了，可以开始、推迟或跳过。', 'today')
        if (j.state === 'started' && now >= j.started + j.minutes * minute)
          add('finish-' + j.id, '这次体验怎么样？可以记下结果或请人帮忙。', 'today')
      } else if (k === j.by && now >= j.due + 30 * minute && j.state === 'offered')
        add('follow-' + j.id, '邀请还没收到回应，可以问问是否需要换时间。', 'today')
    }
    for (const a of f.plans)
      if (a.status === 'open' && k in a.rsvp && a.rsvp[k] !== 'no') {
        if (now >= a.end && a.owner === k)
          add('review-' + a.id, '有一份约定待复盘，请记录是否兑现陪伴。', 'plans')
        else if (now < a.end && a.rsvp[k] === 'waiting')
          add('inv-' + a.id, '家庭活动等你选择是否参加。', 'plans')
        else if (
          now >= a.at - 10 * minute &&
          now < a.end &&
          (!kids.includes(k) || !held(f, k, a.at, now))
        )
          add('plan-' + a.id, '家庭约定快开始了，请和家人核对时间。', 'plans')
      }
    if (parent && !live)
      add(
        'goal-' + (f.goal?.id || 'first'),
        f.goal
          ? '四周方向已到期，请先复盘，再决定是否继续。'
          : '先选一个四周方向，管家就能为两个孩子分别推荐。',
        f.goal ? 'report' : 'grow',
      )
    if (
      live &&
      weekday(d) === 0 &&
      !s.reflections.some((v) => v.by === k && v.goal === f.goal.id && v.week === weekStart(now))
    )
      add('week-' + d, '留两分钟回顾这周，选一件下周想改变的事。', 'report')
    if (
      parent &&
      live &&
      weekday(d) === 5 &&
      !f.plans.some(
        (a) => a.goal === f.goal.id && a.status === 'open' && a.at > now && a.at < now + 3 * day,
      )
    )
      add('weekend-' + d, '周末还留着空白，看看本周的亲子备选。', 'plans')
  }
  const days = Array.from({ length: 7 }, (_, i) => {
    const when = date(now + i * day),
      time = timing(f, when),
      rows = []
    function push(t, label, body, kind, status = '', id = '') {
      rows.push({ time: t, label, body, kind, status, id })
    }
    if (time.workday) {
      if (parent)
        push(
          clock(at(when, time.start) - 30 * minute),
          '落实晚间照看',
          roles[time.primary] + '优先接听，' + roles[time.backup] + '备份。请确认能到场的成年人。',
          'care',
          time.seen || time.onsite ? '已落实' : '待确认',
        )
      push(
        time.start,
        parent ? '分别联系两个孩子' : '和爸妈通话',
        parent ? '逐一确认联系情况，遇到困难请直接联系。' : '先直接给家长打电话，通话后再告诉管家。',
        'care',
        time.seen
          ? '已接手'
          : i === 0 && members.every((m) => m.verified)
            ? '已确认'
            : !parent && i === 0 && members[0].pulse.contact
              ? '已记录'
              : '待联系',
      )
      if (parent)
        for (const a of ['ma', 'pa'])
          push(
            time[a],
            roles[a] + '预计到家',
            time.seen
              ? '由' + roles[time.handedBy] + '确认接手。'
              : '预计时间仅供协调，实际在场后再确认。',
            'care',
            time.seen ? '已接手' : '预计',
          )
    } else {
      if (
        parent &&
        !f.plans.some(
          (a) => a.status === 'open' && date(a.at) === when && k in a.rsvp && a.rsvp[k] !== 'no',
        )
      )
        push(
          '10:00',
          '给亲子时间留个空档',
          live ? '从推荐中选一个周末活动，先征求孩子的意见。' : '一起散散步，聊一件这周的趣事。',
          live ? 'plans' : 'grow',
          '建议',
        )
      if (weekday(when) === 0)
        push('17:00', '一起回顾这一周', '先聊有趣的地方，再选下周要改变的一件事。', 'report', '建议')
    }
    for (const j of jobs.filter((j) => j.day === when && j.state !== 'cancelled'))
      push(clock(j.due), j.title, j.action || '', 'job', '', j.id)
    for (const a of f.plans)
      if (a.status === 'open' && date(a.at) === when && k in a.rsvp && a.rsvp[k] !== 'no')
        push(
          clock(a.at),
          tasks[a.index][0],
          tasks[a.index][parent ? 6 : k === 'iz' ? 4 : 5],
          'plans',
          a.end < now ? '待复盘' : a.rsvp[k] === 'waiting' ? '待回复' : '约定',
        )
    for (const m of members) {
      const due = autoTime(f, when, m.id)
      if (m.ideas.length && due > now && autoAllowed(f, when, m.id, due, now))
        push(
          clock(due),
          roles[m.id] + ' · ' + m.ideas[0].name,
          '候选活动，到时再核对意愿、时间和照看情况。',
          'grow',
          '待评估',
        )
    }
    return { day: when, weekday: weekday(when), rows: rows.sort((a, b) => a.time.localeCompare(b.time)) }
  })
  return {
    now,
    day: d,
    week: weekStart(now),
    live,
    inHours,
    members,
    days,
    jobs,
    prompts,
    after,
    reflection:
      s.reflections.find((v) => v.by === k && v.week === weekStart(now) && v.goal === f.goal?.id)
        ?.value || '',
    ...(parent ? { config: s.config, coverage: r } : {}),
  }
}
