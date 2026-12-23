import { advance, applyButler, trimButler } from './butler.mjs'
import { randomUUID } from 'node:crypto'
import {
  tasks,
  goals,
  kids,
  day,
  ids,
  adult,
  shops,
  question,
  games,
  roles,
  date,
  clock,
  zones,
  devices,
} from '../shared/core.js'
import { suggest, review, prune, roadmap } from './planner.mjs'
export function requireThat(ok, message = '此操作需要对应的家庭权限') {
  if (!ok) throw new Error(message)
}
const assert = requireThat
const short = (s, max = 150) => {
  assert(typeof s === 'string' && s.trim().length > 0 && s.trim().length <= max, '请检查内容和长度')
  return s.trim()
}
const validTime = (s) => typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s)
const byId = (arr, id) => {
  const x = arr.find((v) => v.id === id)
  assert(x, '内容已过期，请刷新')
  return x
}
const person = () => ({
  stars: 0,
  own: [],
  wear: [],
  experience: {},
  paused: false,
  long: false,
  room: 0,
  guest: null,
  games: {},
  used: 0,
  extra: 0,
  day: date(),
  seed: 0,
})
export function newFamily(demo = false) {
  return {
    demo,
    people: Object.fromEntries(ids.map((k) => [k, person()])),
    goal: null,
    plans: [],
    letters: [],
    events: [],
    log: [],
    alerts: [],
    signals: [],
    settings: {
      limit: 45,
      from: demo ? '00:00' : '07:30',
      to: demo ? '23:59' : '21:00',
      voice: false,
      rev: 0,
    },
    care: null,
    pledge: null,
    house: { beds: [0, 0, 0, 0], stars: 0, lamps: false, photo: null },
    last: {},
    version: 1,
  }
}
export function resetToday(p) {
  if (p.day !== date()) {
    p.day = date()
    p.used = 0
    p.extra = 0
  }
}
export function locked(f, k) {
  if (!kids.includes(k)) return false
  let p = f.people[k]
  resetToday(p)
  return (
    p.used >= f.settings.limit * 60 + p.extra || clock() < f.settings.from || clock() >= f.settings.to
  )
}
export const canEnter = (f, k, zone) =>
  zones.includes(zone) && (!ids.includes(zone) || zone === k || f.people[zone].guest === k)
export function audit(f, text) {
  f.log.unshift({ at: Date.now(), text })
}
function record(f, k, a) {
  f.events.unshift({
    id: randomUUID(),
    by: k,
    at: Date.now(),
    goal: f.goal?.end > Date.now() ? f.goal.id : null,
    ...a,
  })
}
export function view(f, k) {
  const p = f.people[k],
    parent = adult(k)
  resetToday(p)
  const allowed = ids.filter((v) => v === k || (parent && kids.includes(v)))
  const plans = f.plans.filter((t) => t.public || t.owner === k || k in t.rsvp)
  const roster = Object.fromEntries(
    ids.map((id) => [
      id,
      {
        wear: f.people[id].wear,
        room: canEnter(f, k, id) ? f.people[id].room : null,
        ...(allowed.includes(id)
          ? {
              used: f.people[id].day === date() ? f.people[id].used : 0,
              paused: f.people[id].paused,
              parentOk: !!f.people[id].parentOk,
              long: f.people[id].long,
              experience: f.people[id].experience,
            }
          : {}),
      },
    ]),
  )
  return {
    id: k,
    demo: f.demo,
    p,
    roster,
    goal: f.goal,
    plans,
    locked: locked(f, k),
    settings: f.settings,
    care: parent ? f.care : null,
    alerts: f.alerts.filter((v) => v.by === k || parent),
    log: parent ? f.log : [],
    signals: f.signals.filter((v) => v.by === k || (parent && kids.includes(v.by))),
    house: f.house,
    version: f.version,
    letters: f.letters.filter((x) => x.by === k || x.to === k || (x.to === 'parents' && parent)),
    roadmap: roadmap(f, k),
    ideas: suggest(f, k).slice(0, 4),
    reports: Object.fromEntries(allowed.map((id) => [id, review(f, id)])),
    last: f.last[k],
  }
}
function round(p, g) {
  return (p.games[g] ??= { n: 0, level: 9, hint: false, solved: false })
}
export function perform(f, k, b) {
  const p = f.people[k],
    parent = adult(k),
    now = Date.now()
  resetToday(p)
  prune(f)
  trimButler(f, now)
  const guard = () => assert(!locked(f, k), '已到家庭约定的休息时间')
  let result = {}
  switch (b.op) {
    case 'answer':
    case 'hint':
    case 'next':
    case 'level':
    case 'draft': {
      guard()
      const g = b.game
      assert(Object.hasOwn(games, g))
      const r = round(p, g)
      assert(r.n === b.n && r.level === b.level, '已在其他页面操作，请刷新进度')
      const q = question(g, r.level, r.n)
      if (b.op === 'level') {
        assert(g === 'math' && [9, 19, 20, 99, 100].includes(b.value))
        r.level = b.value
      }
      if (['level', 'next'].includes(b.op)) {
        if (!r.solved) record(f, k, { kind: 'skip', game: g })
        r.n++
        r.hint = r.solved = false
        delete r.draft
      } else if (b.op === 'draft') {
        assert(typeof b.value === 'string' && b.value.length < 180)
        r.draft = b.value
      } else if (b.op === 'hint') {
        if (!r.hint && !r.solved) record(f, k, { kind: 'hint', game: g })
        r.hint = true
      } else if (!r.solved) {
        let right = String(b.value) === String(q.answer)
        if (g === 'buy') {
          const [bags, loose] = b.arr || []
          right =
            [bags, loose].every((x) => Number.isInteger(x) && x >= 0) &&
            bags * 5 + loose === q.a &&
            bags * 8 + loose * 2 === q.answer
        }
        if (g === 'water') {
          const [a, c] = b.arr || []
          right = [a, c].every((x) => Number.isInteger(x) && x >= 0 && x <= 5) && a + c === q.a
        }
        record(f, k, { kind: right ? 'pass' : 'miss', game: g, hint: r.hint })
        if (right) {
          r.solved = true
          result.reward = r.hint ? 2 : 3
          p.stars += result.reward
          f.house.stars++
        }
        result.correct = right
      } else result.correct = true
      break
    }
    case 'item': {
      guard()
      const it = shops.find((i) => i[0] === b.item)
      assert(it)
      if (b.item === 'lantern') {
        if (!f.house.bought) {
          assert(f.house.stars >= it[2], '共同星星还不够')
          f.house.stars -= it[2]
          f.house.bought = true
        }
        f.house.lamps = !f.house.lamps
        break
      }
      if (!p.own.includes(b.item)) {
        assert(p.stars >= it[2], '星星还不够')
        p.stars -= it[2]
        p.own.push(b.item)
      }
      p.wear = p.wear.includes(b.item) ? p.wear.filter((x) => x !== b.item) : [...p.wear, b.item]
      break
    }
    case 'gate':
      guard()
      assert(['a', 'b'].includes(b.key) && Number.isInteger(b.value) && b.value >= 0 && b.value <= 5)
      ;(f.house.gates ??= [0, 0])[b.key === 'a' ? 0 : 1] = b.value
      break
    case 'seed':
      guard()
      assert(Number.isInteger(b.value) && b.value >= 0 && b.value <= 4)
      f.house.beds[ids.indexOf(k)] = b.value
      break
    case 'room':
      guard()
      assert(Number.isInteger(b.value) && b.value >= 0 && b.value < 5)
      p.room = b.value
      break
    case 'guest':
      assert(!b.value || ids.includes(b.value))
      p.guest = b.value || null
      break
    case 'map':
      guard()
      assert(typeof b.value === 'string' && /^[012]{3,9}$/.test(b.value))
      p.map = b.value
      break
    case 'show':
      assert(b.value === false || p.map)
      if (b.value) f.house.photo = { by: k, map: p.map }
      else if (f.house.photo?.by === k) f.house.photo = null
      break
    case 'memory':
      assert(['long', 'paused'].includes(b.key) && typeof b.value === 'boolean')
      if (b.key === 'long' && kids.includes(k) && b.value) assert(p.parentOk, '请家长先同意跨周分析')
      p[b.key] = b.value
      trimButler(f, now)
      if (!p.long) prune(f)
      break
    case 'allow':
      assert(parent && kids.includes(b.kid))
      f.people[b.kid].parentOk = !!b.value
      if (!b.value) f.people[b.kid].long = false
      trimButler(f, now)
      prune(f)
      break
    case 'erase':
      f.events = f.events.filter((e) => e.by !== k || (b.id && e.id !== b.id))
      if (!b.id) {
        p.experience = {}
        if (f.butler) {
          f.butler.reflections = f.butler.reflections.filter((v) => v.by !== k)
          if (f.butler.daily[date()]?.[k]) delete f.butler.daily[date()][k].energy
        }
        p.map = ''
        if (f.house.photo?.by === k) f.house.photo = null
      }
      break
    case 'prefer':
      assert(
        Number.isInteger(b.index) &&
          tasks[b.index] &&
          ['again', 'later', 'tried', 'new', ''].includes(b.value),
      )
      p.experience[b.index] = b.value
      break
    case 'feedback':
      assert(
        Object.hasOwn(games, b.game) &&
          ['自己完成', '有帮助', '想休息', '只看过', '一起完成'].includes(b.detail),
      )
      record(f, k, { kind: 'feedback', game: b.game, detail: b.detail })
      if (b.detail === '想休息') p.paused = true
      break
    case 'goal': {
      assert(parent && Object.hasOwn(goals, b.type))
      assert((f.goal?.id || '') === b.last, '目标已变更，请重新确认')
      const note = short(b.note, 100),
        promise = short(b.promise, 80)
      for (const t of f.plans)
        if (t.status === 'open') {
          t.status = 'cancel'
          t.public = false
        }
      for (const t of f.alerts) if (t.status === 'waiting') t.status = 'cancelled'
      f.goal = {
        id: randomUUID(),
        by: k,
        type: b.type,
        auto: b.auto === true,
        autoRev: 0,
        note,
        promise,
        start: now,
        end: now + 28 * day,
      }
      audit(f, '确认了四周方向 · ' + goals[b.type])
      break
    }
    case 'plan': {
      assert(
        parent &&
          Number.isInteger(b.index) &&
          tasks[b.index] &&
          f.goal?.end > now &&
          f.goal.id === b.goal,
      )
      assert(
        Number.isFinite(b.at) && b.at >= now - 30000 && b.at <= Math.min(f.goal.end, now + 14 * day),
        '只能约未来两周内、目标到期前的时间',
      )
      assert(b.kid === undefined || kids.includes(b.kid), '请选择孩子')
      if (b.kid)
        assert(
          !f.people[b.kid].paused && f.people[b.kid].experience[b.index] !== 'later',
          '孩子已选择暂缓这项邀请',
        )
      const rsvp = Object.fromEntries(
        ids
          .filter(
            (v) =>
              v === k ||
              ((!b.kid || b.kid === v) &&
                !f.people[v].paused &&
                f.people[v].experience[b.index] !== 'later'),
          )
          .map((id) => [id, id === k ? 'yes' : 'waiting']),
      )
      assert(
        !f.plans.some((a) => a.status === 'open' && Math.abs(a.at - b.at) < 3600000),
        '和已有家庭约定冲突，请换一个时间',
      )
      assert(
        !f.butler?.jobs.some(
          (j) =>
            j.to in rsvp &&
            ['offered', 'started', 'waiting'].includes(j.state) &&
            j.due < b.at + 3600000 &&
            j.due + j.minutes * 60000 > b.at,
        ),
        '与已有小任务冲突，请换一个时间',
      )
      f.plans.unshift({
        id: randomUUID(),
        owner: k,
        goal: b.goal,
        at: b.at,
        end: b.at + 3600000,
        index: b.index,
        status: 'open',
        rsvp,
        public: false,
      })
      audit(f, b.kid ? '发起一对一陪伴邀请' : '发起家庭邀请 · ' + tasks[b.index][0])
      break
    }
    case 'rsvp': {
      const a = byId(f.plans, b.id)
      assert(k in a.rsvp && a.status === 'open' && a.end > now)
      assert(['yes', 'no', 'share'].includes(b.value))
      a.rsvp[k] = b.value
      a.public =
        Object.keys(a.rsvp).length === ids.length && Object.values(a.rsvp).every((v) => v === 'share')
      if (!a.public)
        for (const t of f.alerts) if (t.plan === a.id && t.status === 'waiting') t.status = 'cancelled'
      break
    }
    case 'finish': {
      const a = byId(f.plans, b.id)
      assert(k === a.owner && a.status === 'open' && ['done', 'cancel', 'missed'].includes(b.value))
      assert(b.value !== 'done' || now >= a.at, '活动还未开始')
      a.status = b.value
      a.public = false
      for (const t of f.alerts) if (t.plan === a.id && t.status === 'waiting') t.status = 'cancelled'
      if (
        b.value === 'done' &&
        Object.values(a.rsvp).filter((v) => ['yes', 'share'].includes(v)).length >= 2
      )
        f.house.stars += 3
      audit(f, Object.keys(a.rsvp).length < 4 ? '更新了陪伴约定' : '更新活动 · ' + tasks[a.index][0])
      break
    }
    case 'letter':
    case 'extend':
    case 'help': {
      const ext = b.op === 'extend',
        help = b.op === 'help'
      if (ext) {
        assert(
          !parent &&
            p.extra === 0 &&
            !f.letters.some((m) => m.by === k && m.ext && m.until > now && !m.closed),
          '今天已申请或获准过延时',
        )
      }
      const to = ext || help ? 'parents' : b.to
      assert(ids.includes(to) || to === 'parents')
      f.letters.unshift({
        id: randomUUID(),
        by: k,
        to,
        at: now,
        ext,
        help,
        until: now + (ext ? 10 * 60000 : day),
        text: help ? '我需要大人帮忙，请直接联系我。' : ext ? '申请今天多玩 10 分钟' : short(b.text),
      })
      break
    }
    case 'reply': {
      const e = byId(f.letters, b.id)
      assert(!e.closed && (e.to === k || (e.to === 'parents' && parent)))
      if (e.ext && b.approve) {
        assert(parent && now < e.until && date(e.at) === date(), '这次申请已到期')
        const to = f.people[e.by]
        resetToday(to)
        to.extra = 600
        audit(f, '批准一次额外 10 分钟，仍遵守静默时段')
      }
      e.reply = e.ext ? (b.approve ? '已加 10 分钟' : '今天按原约定') : short(b.text)
      e.closed = now
      e.from = k
      break
    }
    case 'withdraw':
      assert(byId(f.letters, b.id).by === k)
      f.letters = f.letters.filter((x) => x.id !== b.id)
      break
    case 'settings':
      assert(parent && b.rev === f.settings.rev, '设置已改变，请核对当前规则')
      assert(
        Number.isInteger(b.limit) &&
          b.limit >= 1 &&
          b.limit <= 240 &&
          validTime(b.from) &&
          validTime(b.to) &&
          b.from < b.to,
        '请检查时段和分钟数',
      )
      f.settings = { from: b.from, to: b.to, limit: b.limit, voice: !!b.voice, rev: b.rev + 1 }
      audit(f, '更新家庭游戏时段和设备授权')
      if (!b.voice) for (const t of f.alerts) if (t.status === 'waiting') t.status = 'cancelled'
      break
    case 'care':
      assert(parent && adult(b.duty))
      assert(!f.care?.seen || b.seen, '请在管家页更正接手状态')
      f.care = {
        day: date(),
        by: k,
        duty: b.duty,
        seen: !!b.seen,
        at: now,
        rev: (f.care?.rev || 0) + 1,
        onsite: !!f.care?.onsite,
      }
      audit(f, b.seen ? '家长确认实际接手' : '更新今日联络安排')
      break
    case 'schedule': {
      const a = byId(f.plans, b.id)
      assert(
        parent && a.public && a.status === 'open' && f.settings.voice && a.at > now,
        '需全部同意公开，且已允许播报',
      )
      assert(!f.alerts.some((x) => x.plan === a.id && x.status !== 'cancelled'), '这项活动已经安排播报')
      f.alerts.push({ id: randomUUID(), by: k, plan: a.id, due: a.at, status: 'waiting' })
      break
    }
    case 'unschedule': {
      const t = byId(f.alerts, b.id)
      assert(parent && t.status === 'waiting')
      t.status = 'cancelled'
      break
    }
    case 'device': {
      assert(Number.isInteger(b.slot) && devices[b.slot] && b.slot !== 8)
      f.signals = f.signals.filter((t) => t.by !== k || t.slot !== b.slot)
      if (!b.remove) {
        assert(['未知', '已锁', '未锁'].includes(b.lock) && ['未知', '匹配', '不匹配'].includes(b.net))
        assert(
          b.minutes === null || (Number.isInteger(b.minutes) && b.minutes >= 0 && b.minutes <= 1440),
        )
        f.signals.push({
          slot: b.slot,
          purpose: ['学习', '创作', '娱乐', '其他'].includes(b.purpose) ? b.purpose : '未分类',
          lock: b.lock,
          net: b.net,
          minutes: b.minutes,
          at: now,
          by: k,
        })
      }
      break
    }
    case 'playtime':
      guard()
      break
    default:
      applyButler(f, k, b, record, audit, now)
  }
  if (f.butler || f.goal?.auto) advance(f, now)
  f.version++
  return result
}
