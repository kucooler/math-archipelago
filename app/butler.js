import './main.css'
import './butler.css'
import { $, esc, btn, modal, close, icon, avatar, toast, options } from './ui.js'
import { session as S, api, boot, ensure } from './store.js'
import { familyAction, connect, panelContent } from './family.js'
import { roles, adult, kids, goals, date, day, clock, local } from '../shared/core.js'
const tabs = {
  today: ['今日安排', 'House'],
  care: ['晚间联系', 'Phone'],
  grow: ['成长方向', 'Sprout'],
  plans: ['家庭约定', 'Calendar'],
  letters: ['心愿信箱', 'MessageCircleHeart'],
  report: ['成长周报', 'ChartNoAxesColumn'],
  devices: ['家庭设备', 'Monitor'],
}
const energy = { ready: '想试一试', light: '轻松一点', rest: '今天想休息' }
const feelings = { keep: '继续这样', less: '少一点', change: '换个领域', lead: '我来带一次' }
const states = {
  offered: '待回应',
  started: '进行中',
  waiting: '需要协助',
  done: '已完成',
  cancelled: '已取消',
  skipped: '已跳过',
  expired: '未收到回应',
}
let B,
  D,
  K,
  parent,
  page = 'today',
  offset = 0,
  busy = false,
  serial = 0,
  refreshPending = false,
  notified = new Set()
const action = (a, text, i = '', c = '', v = '', extra = '') =>
  btn('b:' + a, esc(text), i, c, 'data-v="' + esc(v) + '" ' + extra)
const nav = (to, text, i = '', c = '') => action('nav', text, i, c, to)
const select = (id, values, v) => '<select id="' + id + '">' + options(values, v) + '</select>'
const field = (text, html) => '<label>' + text + html + '</label>'
const time = (id, value) => '<input id="' + id + '" type="time" value="' + esc(value) + '">'
const row = (content) => '<div class="row">' + content + '</div>'
const chip = (text, c = '') => '<span class="tag ' + c + '">' + esc(text) + '</span>'
const card = (title, body, extra = '', c = '') =>
  '<article class="card ' +
  c +
  '"><div class="cap"><h3>' +
  title +
  '</h3>' +
  extra +
  '</div>' +
  body +
  '</article>'
const face = (id) => '<span class="portrait ' + id + '">' + avatar(id) + '</span>'
const small = (t) => '<small>' + esc(t) + '</small>'
const dateText = (w) => Number(w.slice(5, 7)) + ' 月 ' + Number(w.slice(8)) + ' 日'
const which = () => B.days[offset] || B.days[0]
const F = (name, text, i = '', c = '') => btn('f:' + name, text, i, c)
const tel = () =>
  ['ma', 'pa']
    .map((k) => {
      const no = localStorage['tel-' + k]
      return no && /^\+?[0-9 -]{3,22}$/.test(no)
        ? '<a class="btn primary" href="tel:' +
            esc(no) +
            '">' +
            icon('Phone', 15) +
            '拨给' +
            roles[k] +
            '</a>'
        : ''
    })
    .join('')
const get = (id) => $('#' + id).value.trim()
const emergency = () =>
  row(tel() + (!parent ? F('help', '向爸妈求助', 'Bell', 'warn') : '') + nav('devices', '设置快捷拨号'))
const confirmContact = () =>
  !parent && B.after && !B.members[0].pulse.contact && !B.members[0].verified
    ? action('contact', '我已和家长通话', 'Check', 'primary')
    : ''
function notices() {
  if (!B.prompts.length) return ''
  const first = B.prompts[0]
  return (
    '<aside class="promptBox ' +
    (first.urgent ? 'hot' : '') +
    '">' +
    icon(first.urgent ? 'TriangleAlert' : 'Bell', 19) +
    '<strong>' +
    esc(first.text) +
    '</strong>' +
    nav(first.tab, '去处理', 'ChevronRight', 'link') +
    (B.prompts.length > 1 ? action('inbox', '另有 ' + (B.prompts.length - 1) + ' 项', '', 'link') : '') +
    '</aside>'
  )
}
function banner() {
  const hour = +clock(B.now).slice(0, 2)
  const greeting =
    hour < 6 ? '夜深了' : hour < 11 ? '早上好' : hour < 14 ? '中午好' : hour < 18 ? '下午好' : '晚上好'
  const r = B.coverage
  const message = parent
    ? r.seen
      ? '今天已由' + roles[r.handedBy] + '确认接手。留一点时间，听听孩子今天最想分享的事。'
      : r.workday
        ? r.onsite
          ? '已有大人在场，等家长实际接手后再确认。'
          : B.after
            ? '请先跟两个孩子取得联系，确认有大人在场。'
            : r.start +
              ' 前先落实今晚的照看。' +
              roles[r.primary] +
              '优先接听，' +
              roles[r.backup] +
              '可以接力。'
        : '今天是休息日，留一段全家都有空的时间。'
    : B.after
      ? '先和爸妈直接联系，确认有大人在身边。'
      : B.members[0].pulse.energy === 'rest'
        ? '今天先休息。想和爸妈聊聊，随时可以给他们写心愿。'
        : '今天想怎样度过？告诉我你的想法，我们一起安排。'
  const buttons = parent
    ? nav(
        r.workday ? 'care' : 'plans',
        r.workday ? '查看晚间安排' : '看看周末约定',
        r.workday ? 'Phone' : 'Calendar',
        'primary',
      ) + action('new', '添加任务', 'Plus', 'glass')
    : (confirmContact() || nav('letters', '写下心愿', 'MessageCircleHeart', 'primary')) +
      nav('care', '联系家长', 'Phone', 'glass')
  return (
    '<section class="welcome"><div><span class="dateline">' +
    dateText(B.day) +
    '　星期' +
    '日一二三四五六'[B.days[0].weekday] +
    '　·　北京时间</span><h1>' +
    greeting +
    '，' +
    roles[K] +
    '</h1><p>' +
    esc(message) +
    '</p>' +
    row(buttons) +
    '</div></section>'
  )
}
function jobButtons(j) {
  const ctl = (name, t, c = '', detail = '') =>
    action(
      'jobAction',
      t,
      '',
      c,
      name,
      'data-id="' + j.id + '" data-rev="' + j.rev + '" data-detail="' + detail + '"',
    )
  const active = ['offered', 'started', 'waiting'].includes(j.state),
    mine = j.to === K
  const ready = j.due <= B.now && !j.hold && B.inHours && j.day === B.day
  let html = ''
  if (mine && ready && j.state === 'offered')
    html += ctl('start', '开始', 'primary') + (j.deferred ? '' : ctl('later', '推迟 10 分钟'))
  if (mine && ready && j.state === 'started')
    for (const d of ['自己完成', '一起完成', '有帮助'])
      html += ctl('finish', d === '有帮助' ? '请教后完成' : d, d === '自己完成' ? 'primary' : '', d)
  if (parent && j.state === 'waiting') html += ctl('support', '我已联系，陪着做', 'primary')
  if (mine && active)
    html +=
      (!parent && ready && j.state !== 'waiting' ? ctl('assist', '请大人一起做') : '') +
      ctl('skip', '跳过')
  if (parent && active && (j.by === K || kids.includes(j.to))) html += ctl('cancel', '取消任务')
  return html ? row(html) : ''
}
function timeline() {
  const selected = which()
  const days =
    '<div class="days">' +
    B.days
      .map(
        (w, i) =>
          '<button data-a="b:day" data-v="' +
          i +
          '" aria-pressed="' +
          (i === offset) +
          '"><span>' +
          (i === 0 ? '今天' : '周' + '日一二三四五六'[w.weekday]) +
          '</span><b>' +
          Number(w.day.slice(-2)) +
          '</b><i class="' +
          (w.rows.some((a) => ['plans', 'job'].includes(a.kind) && a.status !== '建议')
            ? 'planned'
            : '') +
          '"></i></button>',
      )
      .join('') +
    '</div>'
  const rows = selected.rows
    .map((a) => {
      const j = B.jobs.find((j) => j.id === a.id)
      const more = j ? jobButtons(j) : nav(a.kind, '查看', 'ChevronRight', 'link')
      const status = j ? states[j.state] : a.status
      const desc = j
        ? roles[j.to] +
          ' · ' +
          j.minutes +
          ' 分钟 · ' +
          (j.source === 'auto' ? '管家建议' : roles[j.by] + '安排') +
          (a.body ? '　' + a.body : '')
        : a.body
      return (
        '<div class="moment"><time>' +
        a.time +
        '</time><span class="track ' +
        a.kind +
        '">' +
        icon(j ? 'ClipboardList' : tabs[a.kind][1], 17) +
        '</span><div class="details"><b>' +
        esc(a.label) +
        '</b> ' +
        chip(status, ['已接手', '已完成', '已确认', '已落实'].includes(status) ? 'ok' : '') +
        '<p>' +
        esc(desc) +
        '</p>' +
        (j?.hold ? small(j.hold) : '') +
        (j ? more : '') +
        '</div>' +
        (j ? '' : more) +
        '</div>'
      )
    })
    .join('')
  return card(
    (offset ? dateText(selected.day) : '今天') + '的日程',
    days +
      '<div class="schedule">' +
      (rows || '<p class="blank">这一天还没有约定，留给自由安排。</p>') +
      '</div>',
    parent
      ? action('new', '添加任务', 'Plus', 'link')
      : nav('plans', '查看约定', 'ChevronRight', 'link'),
    'agenda',
  )
}
function laterJobs() {
  const upcoming = B.jobs
    .filter((j) => j.day > B.days[B.days.length - 1].day && j.state !== 'cancelled')
    .sort((a, b) => a.due - b.due)
  if (!upcoming.length) return ''
  return card(
    '之后的小任务',
    upcoming
      .map(
        (j) =>
          '<p>' +
          dateText(j.day) +
          ' ' +
          clock(j.due) +
          '　' +
          roles[j.to] +
          ' · ' +
          esc(j.title) +
          '</p>' +
          jobButtons(j),
      )
      .join(''),
  )
}
function mood() {
  const v = B.members[0].pulse
  return card(
    '今天的状态',
    row(
      Object.entries(energy)
        .map(([id, t]) => action('pulse', t, '', v.energy === id ? 'current' : '', id))
        .join(''),
    ) + '<p>只告诉爸妈和管家。选休息会取消今天还没完成的小任务，不影响求助和已约好的陪伴。</p>',
  )
}
function memberCard() {
  return card(
    '孩子们的今天',
    B.members
      .map((m) => {
        const time = D.roster[m.id].used
        const ratio = Math.min(100, (time / 60 / Math.max(D.settings.limit, 1)) * 100)
        return (
          '<div class="child">' +
          face(m.id) +
          '<div><div class="cap"><b>' +
          roles[m.id] +
          '</b>' +
          chip(m.paused ? '暂停邀请' : energy[m.pulse.energy] || '还没说', 'plain') +
          '</div><div class="meter"><i style="width:' +
          ratio +
          '%"></i></div>' +
          small('游戏 ' + Math.floor(time / 60) + ' 分钟　剩余 ' + m.left + ' 分钟') +
          '</div></div>'
        )
      })
      .join(''),
    nav('devices', '设备', 'ChevronRight', 'link'),
  )
}
function miniGrowth() {
  const active = B.live
  const g = D.goal
  return card(
    icon('Sprout', 21) + ' ' + (active ? '本轮成长方向' : '亲子成长'),
    active
      ? '<b>' +
          goals[g.type] +
          ' · 第 ' +
          (1 + Math.floor((B.now - g.start) / day / 7)) +
          ' 周</b><p>' +
          esc(g.note) +
          '</p>' +
          small('家长承诺 · ' + g.promise) +
          row(nav('grow', '查看成长建议', 'ArrowRight', 'link'))
      : '<p>' +
          (parent
            ? '从一件家里想做得更好的小事开始，我会拆成四周的陪伴计划。'
            : '成长方向由爸妈设定，你可以先说说想尝试的领域。') +
          '</p>' +
          nav('grow', parent ? '设定四周方向' : '选择想试的事', 'ArrowRight', 'link'),
    '',
    'mint',
  )
}
function today() {
  return (
    banner() +
    notices() +
    '<div class="columns"><div>' +
    timeline() +
    laterJobs() +
    '</div><div class="rail">' +
    (parent ? memberCard() : mood()) +
    miniGrowth() +
    (parent
      ? card(
          '需要我帮忙吗？',
          row(action('ask', '问问管家', 'Sparkles') + nav('letters', '查看心愿', 'MessageCircleHeart')),
        )
      : card(
          '随时联系爸妈',
          emergency() +
            '<p>站内求助需要家长在线。遇到危险，先到安全的地方，直接联系可信大人或当地紧急服务。</p>',
        )) +
    '</div></div>'
  )
}
function care() {
  if (!parent)
    return (
      card(
        '先和爸妈直接联系',
        '<p>站内求助不能替代电话。身边有危险时，请先到安全的地方，联系可信的大人和当地紧急服务，不用等管家回应。</p>' +
          emergency() +
          row(confirmContact()) +
          '<p>' +
          (B.members[0].verified
            ? '家长已确认今天联系过你。'
            : B.members[0].pulse.contact
              ? '你已记录通话，等家长核实。'
              : '没有通话时不用确认。') +
          '</p>',
      ) + mood()
    )
  const r = B.coverage,
    c = B.config
  const names = { ma: '妈妈', pa: '爸爸' }
  const status = r.seen
    ? roles[r.handedBy] + '已确认现场接手'
    : r.onsite
      ? '已确认有可信大人在场，等待家长接手'
      : r.workday
        ? '现场照看尚待确认'
        : '周末，今天不自动发起晚间联系'
  const coverage = card(
    '今天的照看',
    '<p>' +
      status +
      '</p><p>请先落实可在场的成年人。家长预计到家、通话和设备在线都无法证实已接手。</p>' +
      (r.seen
        ? action('coverage', '更正，恢复跟进', 'RotateCcw', '', 'reopen')
        : row(
            field('第一联系人', select('duty', names, r.primary)) +
              field('我今天预计到家', time('eta', r[K])),
          ) +
          row(
            action('coverage', '更新今日安排', '', '', 'assign') +
              (!r.onsite
                ? action('coverage', '已确认可信大人在场', 'Check', '', 'onsite')
                : action('coverage', '现场大人已离开', '', '', 'reopen')) +
              action('coverage', '我已在场接手', 'HandHeart', 'primary', 'handover'),
          )),
    '',
    'soft',
  )
  const people = card(
    '逐一确认联系',
    B.members
      .map(
        (m) =>
          '<div class="reach">' +
          face(m.id) +
          '<div><b>' +
          roles[m.id] +
          '</b><p>' +
          (m.verified
            ? roles[m.pulse.verifiedBy] + clock(m.pulse.verified) + ' 已确认'
            : m.pulse.contact
              ? '本人已记录通话，待核实'
              : '还没有通话确认') +
          '</p></div>' +
          (B.after && !m.verified ? action('verifyContact', '我已直接联系', 'Check', '', m.id) : '') +
          '</div>',
      )
      .join('') +
      '<p>工作日开始联系后，超过 15 分钟仍未确认，管家会在两位家长的页面提示接力。需要家长打开页面，管家不会拨打电话。</p>' +
      emergency(),
  )
  return (
    coverage +
    people +
    card(
      '工作日的固定安排',
      row(
        field('开始联系', time('careStart', c.start)) +
          field('妈妈预计到家', time('maETA', c.ma)) +
          field('爸爸预计到家', time('paETA', c.pa)) +
          field('优先接听', select('primary', names, c.primary)),
      ) +
        '<p>使用北京时间。周末默认双休，单日变更只在今天使用。</p>' +
        action('routine', '保存固定安排', 'Check', 'primary'),
    )
  )
}
function focus() {
  if (!B.live) return ''
  const g = D.goal
  const permission = parent
    ? card(
        '每日小任务 · ' + (g.auto ? '已授权' : '未授权'),
        '<p>每天最多一次。周一、二、四、五在较早的预计到家时间后 10 分钟开始，麦琪再晚 10 分钟。需要实际确认现场照看。周六 10 点、周日 16 点可与家人一起做。当天已有安排、休息或错过半小时就留空。</p>' +
          action('auto', g.auto ? '停止并取消未完成的自动任务' : '允许本轮自主邀请', 'Bell', 'primary'),
      )
    : ''
  const suggestions = B.members
    .map((m) =>
      card(
        face(m.id) + ' ' + roles[m.id],
        m.ideas.length
          ? '<div class="grid">' +
              m.ideas
                .map((a, i) => {
                  const choose = parent
                    ? btn(
                        'f:propose',
                        '和' + roles[m.id] + '约时间',
                        'Calendar',
                        'primary',
                        'data-id="' + m.id + '" data-v="' + a.index + '"',
                      )
                    : ''
                  return (
                    '<div class="choice">' +
                    chip((i ? '探索备选' : '优先推荐') + ' · ' + a.field) +
                    '<h3>' +
                    a.name +
                    '　' +
                    small(a.minutes + ' 分钟') +
                    '</h3><p>' +
                    a.action +
                    '</p><p>材料 · ' +
                    a.materials +
                    '</p><p>家长 · ' +
                    a.example +
                    '</p><details><summary>为什么推荐</summary><p>' +
                    esc(a.why) +
                    '</p></details>' +
                    choose +
                    '</div>'
                  )
                })
                .join('') +
              '</div>'
          : '<p>暂时留白。休息、暂停邀请或没有合适方向时，不再加任务。</p>',
      ),
    )
    .join('')
  return permission + suggestions
}
function reflection() {
  const picker = D.goal
    ? card(
        '下周想改变什么？',
        row(
          [...Object.entries(feelings), ['', '撤回选择']]
            .map(([v, t]) => action('reflect', t, '', B.reflection === v && v ? 'current' : '', v))
            .join(''),
        ) + '<p>每周只留一个选择，可以修改或撤回。孩子的选择会给爸妈看，仅用于本轮建议。</p>',
      )
    : ''
  return (
    picker +
    card(
      '近七天的小任务',
      '<div class="grid">' +
        B.members
          .map((m) => {
            const v = m.weekly,
              n = m.refs[0]
            return (
              '<div class="choice"><h3>' +
              face(m.id) +
              roles[m.id] +
              '</h3><p>完成 ' +
              v.done +
              ' · 跳过 ' +
              v.skipped +
              ' · 等协助 ' +
              v.waiting +
              ' · 无回执 ' +
              v.expired +
              '</p><p>' +
              (n ? '本人选择 · ' + feelings[n.value] : '未填写本周感受') +
              '</p>' +
              small(
                n?.value === 'less'
                  ? '下次只安排一个短步骤。'
                  : n?.value === 'change'
                    ? '优先给一次新领域的选择。'
                    : n?.value === 'lead'
                      ? '下一次让孩子选材料和顺序，家长跟着做。'
                      : '跳过与无回执不计作失败。',
              ) +
              '</div>'
            )
          })
          .join('') +
        '</div>' +
        (B.jobs.length
          ? '<details><summary>查看任务记录</summary>' +
            B.jobs
              .filter((j) => j.day <= B.day)
              .map(
                (j) =>
                  '<p>' +
                  j.day +
                  ' · ' +
                  roles[j.to] +
                  ' · ' +
                  esc(j.title) +
                  ' · ' +
                  states[j.state] +
                  '</p>',
              )
              .join('') +
            '</details>'
          : ''),
    ) +
    (!D.goal
      ? ''
      : card(
          '本轮复核',
          '<p>家长承诺 · ' +
            esc(D.goal.promise) +
            '</p>' +
            B.members
              .map((m) => {
                const attended = D.plans.filter(
                  (p) =>
                    p.goal === D.goal.id && m.id in p.rsvp && ['yes', 'share'].includes(p.rsvp[m.id]),
                )
                const missed = attended.filter((p) => p.status === 'missed').length
                return (
                  '<p>' +
                  roles[m.id] +
                  '参与的已完成约定 ' +
                  attended.filter((p) => p.status === 'done').length +
                  ' 次，家长未赴约 ' +
                  missed +
                  ' 次。' +
                  (missed ? '先与大人重约时间，不给孩子补任务。' : '') +
                  '</p>'
                )
              })
              .join('') +
            '<p>计划到期需要家长重新确认，管家不会自行续期或加量。</p>' +
            nav('grow', '复核成长方向', 'ArrowRight'),
        ))
  )
}
function devices() {
  return card(
    '计划可参考的用时',
    B.members
      .map((m) => {
        const sources = D.signals.filter(
          (v) => v.by === m.id && B.now - v.at <= 300000 && date(v.at) === B.day && v.minutes !== null,
        )
        return (
          '<p>' +
          roles[m.id] +
          ' · ' +
          (m.useTime ? '本人已允许' : '未授权用于推荐') +
          ' · ' +
          (sources.length
            ? '单台设备今日最高 ' + Math.max(...sources.map((v) => v.minutes)) + ' 分钟'
            : '没有有效的近期上报') +
          '</p>'
        )
      })
      .join('') +
      '<p>只在本人允许后，取五分钟内上报的单台设备今日最高用时。达到 45 分钟时优先建议短时离屏活动。设备时长不叠加，不判定用途，不自动扣减游戏额度。</p>' +
      (!parent
        ? action('referenceTime', D.p.useTime ? '停止参考我的用时' : '允许参考我的用时', 'Timer')
        : ''),
  )
}
function render() {
  const scroll = $('#desk').scrollTop
  const home = page === 'today'
  const heading = home
    ? ''
    : '<div class="sectionTitle"><h1>' +
      tabs[page][0] +
      '</h1>' +
      small(dateText(B.day) + ' · 北京时间') +
      '</div>'
  let content = home
    ? today()
    : page === 'care'
      ? care()
      : ({ grow: focus, report: reflection, devices }[page]?.() || '') + panelContent(page)
  const links = Object.entries(tabs)
    .map(([id, [text, i]]) => nav(id, text, i, page === id ? 'selected' : ''))
    .join('')
  const count = B.prompts.length
  const profile =
    '<button data-a="connect" class="identity" aria-label="切换与邀请">' +
    face(K) +
    '<span>' +
    roles[K] +
    '<small>' +
    (D.demo ? '体验家庭' : '我的家庭') +
    '</small></span>' +
    icon('ChevronRight', 15) +
    '</button>'
  const top =
    '<header><div class="bar"><button class="logo" data-a="b:nav" data-v="today"><i>' +
    icon('House', 22) +
    '</i>溪风管家</button><nav>' +
    links +
    '</nav><div class="quick"><button data-a="b:inbox" aria-label="待处理事项" class="ring">' +
    icon('Bell', 21) +
    (count ? '<b>' + count + '</b>' : '') +
    '</button>' +
    profile +
    '</div></div></header>'
  const bottom =
    '<footer><a href="/">' +
    icon('Gamepad2', 17) +
    ' 回到溪风村</a>' +
    small(D.demo ? '体验家庭可切换身份，请勿输入真实隐私。' : '当前身份 · ' + roles[K]) +
    '<button data-a="b:refresh">' +
    icon('RotateCcw', 15) +
    ' 刷新</button></footer>'
  $('#desk').innerHTML = top + '<div class="wrap body">' + heading + content + bottom + '</div>'
  $('#desk').setAttribute('aria-busy', 'false')
  $('#desk').scrollTop = scroll
  const tab = $('nav .selected')
  if (tab)
    tab.parentNode.scrollLeft = tab.offsetLeft - (tab.parentNode.clientWidth - tab.offsetWidth) / 2
}
function openJob() {
  let start = Math.ceil((B.now + 60000) / 300000) * 300000
  const { from, to } = D.settings
  if (offset || date(start) !== B.day || clock(start + 300000) >= to) {
    const chosen = offset ? which().day : B.days[1].day
    const when = from <= '10:00' && to > '10:05' ? '10:00' : from
    start = Date.parse(chosen + 'T' + when + ':00+08:00')
  } else if (clock(start) < from) start = Date.parse(B.day + 'T' + from + ':00+08:00')
  modal(
    '添加一件小事',
    'ClipboardList',
    field('请谁来做', select('toJob', roles, 'iz')) +
      field('做什么', '<input id="jobName" maxlength="60" placeholder="例如，一起整理明天的书包">') +
      field(
        '提醒时间 · 北京时间',
        '<input id="jobDue" type="datetime-local" value="' + local(start) + '">',
      ) +
      field(
        '预留时长',
        select('length', Object.fromEntries([3, 5, 10, 15, 20, 30].map((i) => [i, i + ' 分钟'])), '5'),
      ) +
      '<p>仅发站内邀请。孩子可以跳过、推迟或求助，不计入游戏积分。工作日晚间需先有大人确认照看。</p>' +
      action('job', '确认添加', 'Check', 'primary'),
  )
}
function answer(text) {
  const m = B.members.find((v) => text.includes(roles[v.id])) || B.members[0],
    p = B.prompts[0]
  if (/求助|危险|紧急/.test(text))
    return ['不要等站内回信。先到安全的地方，直接打给可信的大人或当地紧急服务。', 'care']
  if (/晚|到家|联系|接手|监护|照看/.test(text)) {
    const r = B.coverage
    return [
      r
        ? r.seen
          ? roles[r.handedBy] + '已确认实际接手。'
          : r.workday
            ? r.start +
              ' 由' +
              roles[r.primary] +
              '优先接听，' +
              roles[r.backup] +
              '备份。妈妈预计 ' +
              r.ma +
              ' 到，爸爸预计 ' +
              r.pa +
              ' 到。请直接确认现场照看。'
            : '周末不发工作日联系提醒，仍可随时联系家人。'
        : '直接给家长打电话，再记录是否已联系。',
      'care',
    ]
  }
  if (/屏幕|用时|设备|游戏|分钟/.test(text))
    return [
      roles[m.id] + '今天游戏额度还剩 ' + m.left + ' 分钟。设备系统用时单独核对，联网不能确认谁在使用。',
      'devices',
    ]
  if (/周报|复盘|上周|进展/.test(text))
    return [
      roles[m.id] +
        '近七天完成 ' +
        m.weekly.done +
        ' 项、跳过 ' +
        m.weekly.skipped +
        ' 项。' +
        D.reports[m.id].next,
      'report',
    ]
  if (/周末|为什么|建议|推荐|方向|规划|伊泽|麦琪/.test(text)) {
    const a = m.ideas[0]
    return [
      a
        ? roles[m.id] + '可以试试「' + a.name + '」。' + a.action + ' ' + a.why + '。' + a.example
        : B.live
          ? '今天先留白，尊重暂停和休息。'
          : '先由家长选定一个方向，写下愿意一起做的事。',
      'grow',
    ]
  }
  if (/今天|安排|现在|任务|提醒/.test(text)) {
    const next = B.days[0].rows.find((a) => a.time >= clock(B.now))
    return [
      p?.text ||
        (next ? next.time + ' ' + next.label + '。' + next.body : '今天没有更多安排，留一点自由时间。'),
      p?.tab || 'today',
    ]
  }
  return ['我可以查今天的安排、接手、设备、成长建议或周报。试试问“麦琪这周怎么样，看看周报”。', 'today']
}
function ask() {
  modal(
    '问问管家',
    'Sparkles',
    '<p>使用本地规则查询，仅读取当前身份可见的安排和授权记录。问题不会保存或发给外部模型。</p>' +
      row(
        ['今天先做什么', '今晚谁接手', '伊泽周末做什么', '麦琪的周报']
          .map((t) => action('question', t, '', '', t))
          .join(''),
      ) +
      field('你的问题', '<input id="ask" maxlength="90" placeholder="例如，为什么推荐这个活动？">') +
      action('question', '查看建议', 'Send', 'primary') +
      '<div id="answer" aria-live="polite"></div>',
  )
  $('#ask').onkeydown = (e) => {
    if (e.key === 'Enter') $('#ask').parentElement.nextElementSibling.click()
  }
}
function inbox(prompts) {
  modal(
    '待处理事项',
    'Bell',
    prompts
      .map((p) =>
        card(esc(p.text), nav(p.tab, '去处理', 'ArrowRight', 'link'), '', p.urgent ? 'amber' : ''),
      )
      .join('') || '<p>现在没有需要处理的事。</p>',
  )
}
async function refresh(to = page, background = false) {
  const n = ++serial
  const res = await api({ op: 'desk' }, background)
  if (n !== serial || res.state.id !== S.data?.id || res.state.version < S.data.version) return
  $('#desk .syncFailure')?.remove()
  const prompts = res.board.prompts
  const old = K
  // Keep the form's original revision until a deliberate reload.
  if (background && old === res.state.id && (!$('#overlay').hidden || page !== 'today')) {
    if ($('.ring'))
      $('.ring').innerHTML = icon('Bell', 21) + (prompts.length ? '<b>' + prompts.length + '</b>' : '')
  } else {
    B = res.board
    D = res.state
    K = D.id
    parent = adult(K)
    if (old !== K) {
      offset = 0
      notified.clear()
      close()
    }
    if (!background) {
      close()
      if (to !== page) {
        offset = 0
        $('#desk').scrollTop = 0
      }
      page = to
      render()
    } else render()
  }
  const notice = prompts.find((p) => !notified.has(p.id))
  if (notice && background) toast(notice.text)
  notified = new Set(prompts.map((p) => p.id))
}
S.desk = refresh
async function automatic() {
  if (document.hidden || !S.data) return
  if (busy) {
    refreshPending = true
    return
  }
  try {
    await refresh(page, true)
  } catch {
    if ($('#desk .syncFailure')) return
    $('#desk').insertAdjacentHTML(
      'afterbegin',
      '<div class="syncFailure">暂时无法同步，页面可能已过期。请直接联系家人。' +
        action('refresh', '重试') +
        '</div>',
    )
  }
}
S.notify = automatic
async function handle(el) {
  const a = el.dataset.a,
    { v, id, rev, detail } = el.dataset
  if (a === 'connect') return connect()
  if (a === 'close') return close()
  if (a.startsWith('f:')) {
    await familyAction(a.slice(2), el)
    if (['f:join', 'f:create'].includes(a)) return refresh('today')
    return
  }
  const op = a.slice(2)
  if (op === 'nav') {
    if (v === 'today') offset = 0
    return refresh(v)
  }
  if (op === 'day') {
    offset = +v
    return render()
  }
  if (op === 'refresh') return refresh()
  if (op === 'new') return openJob()
  if (op === 'inbox') return inbox((await api({ op: 'desk' })).board.prompts)
  if (op === 'ask') return ask()
  if (op === 'question') {
    if (v) $('#ask').value = v
    const [text, to] = answer(get('ask'))
    $('#answer').innerHTML = card(
      '管家建议',
      '<p>' + esc(text) + '</p>' + nav(to, '查看详情', 'ArrowRight', 'link'),
      '',
      'soft',
    )
    return
  }
  const b = { op, day: B.day }
  if (op === 'coverage') {
    if (v === 'handover' && !confirm('请确认你本人已经到场并实际接手。')) return
    Object.assign(b, {
      mode: v,
      duty: $('#duty') ? get('duty') : B.coverage.primary,
      eta: $('#eta') ? get('eta') : '',
      rev: B.coverage.rev,
    })
  } else if (op === 'routine')
    Object.assign(b, {
      start: get('careStart'),
      ma: get('maETA'),
      pa: get('paETA'),
      primary: get('primary'),
      rev: B.config.rev,
    })
  else if (op === 'pulse') b.energy = v
  else if (op === 'verifyContact') b.kid = v
  else if (op === 'referenceTime') b.value = !D.p.useTime
  else if (op === 'auto')
    Object.assign(b, { goal: D.goal.id, rev: D.goal.autoRev || 0, value: !D.goal.auto })
  else if (op === 'reflect') Object.assign(b, { week: B.week, goal: D.goal.id, value: v })
  else if (op === 'job')
    Object.assign(b, {
      title: get('jobName'),
      to: get('toJob'),
      minutes: +get('length'),
      due: Date.parse(get('jobDue') + ':00+08:00'),
    })
  else if (op === 'jobAction') Object.assign(b, { action: v, id, rev: +rev, detail })
  else if (op !== 'contact') return
  await api(b)
  if (op === 'job') offset = B.days.findIndex((w) => w.day === date(b.due))
  if (offset < 0) offset = 0
  await refresh()
  toast(op === 'job' ? '任务已添加，等待对方回应' : '已更新')
}
document.addEventListener('click', async (e) => {
  if (e.target === $('#overlay')) return close()
  const el = e.target.closest('button[data-a]')
  if (!el || busy) return
  busy = true
  try {
    await handle(el)
  } catch (err) {
    toast(err.message)
  } finally {
    busy = false
    if (refreshPending) {
      refreshPending = false
      automatic()
    }
  }
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') close()
})
document.addEventListener('visibilitychange', automatic)
setInterval(automatic, 30000)
async function start() {
  try {
    await boot()
    if (!S.data && S.key) throw Error('家庭服务暂时无法同步')
    if (!S.data) await ensure('pa')
    await refresh()
  } catch (e) {
    $('#desk').innerHTML =
      '<div class="boot">同步未完成，请直接联系家人。<p>' +
      esc(e.message) +
      '</p><a class="btn" href="/family">重新打开</a></div>'
  }
}
start()
