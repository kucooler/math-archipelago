import { api, ensure, session as S } from './store.js'
import {
  adult,
  ids,
  kids,
  goals,
  roles,
  games,
  tasks,
  devices,
  day,
  clock,
  local,
  date,
} from '../shared/core.js'
import { btn, card, close, esc, icon, modal, options, title, toast, $, avatar } from './ui.js'
let tab = 'today',
  D,
  K,
  parent,
  proposal,
  inviteKid,
  seen = '',
  until = 0
const tx = (op, t, v = '', i = '', css = '', id = '') =>
  btn('f:' + op, t, i, css, 'data-v="' + esc(v) + '" data-id="' + esc(id) + '"')
const row = (s, c = '') => '<div class="row ' + c + '">' + s + '</div>'
const intro = (i, name, s, c = '') => card(title(i, name) + s, c)
const p = (s) => '<p>' + s + '</p>'
const muted = (t) => '<small>' + t + '</small>'
const field = (t, s) => '<label>' + t + s + '</label>'
const input = (id, placeholder, v = '', type = 'text', attrs = '') =>
  '<input type="' +
  type +
  '" id="' +
  id +
  '" value="' +
  esc(v) +
  '" placeholder="' +
  esc(placeholder) +
  '" ' +
  attrs +
  '>'
const sel = (id, map, x) => '<select id="' + id + '">' + options(map, x) + '</select>'
const checked = (id, b, label) =>
  '<label><input type="checkbox" id="' + id + '" ' + (b ? 'checked' : '') + '> ' + label + '</label>'
const grid = (...s) => '<div class="grid">' + s.join('') + '</div>'
const nav = (key, t, ic, cls) => tx('nav', t, key, ic, cls)
const stamp = (t) => local(t).slice(5).replace('T', ' ')
const data = () => {
  D = S.data
  K = D?.id
  parent = adult(K)
}
const tabs = {
  today: '今天',
  grow: '成长',
  plans: '约定',
  letters: '心愿',
  report: '周报',
  devices: '设备',
}
const maps = (arr) => Object.fromEntries(arr.map((k) => [k, roles[k]]))
function loggedIn() {
  return row(
    avatar(K) +
      '<strong>' +
      roles[K] +
      ' · ' +
      (D.demo ? '体验家庭' : '我的家庭') +
      '</strong>' +
      btn('connect', '切换与邀请', 'Users') +
      tx('refresh', '刷新', '', 'RotateCcw'),
    'between',
  )
}
export async function connect() {
  await ensure()
  data()
  let demo = D.demo
    ? intro(
        'Gamepad2',
        '切换体验身份',
        p('体验家庭会记住进度。体验身份可自由切换，请勿录入真实隐私。') +
          row(ids.map((k) => tx('switch', roles[k], k, '', k === K ? 'current' : '')).join('')),
        'soft',
      )
    : ''
  let members = parent ? roles : maps([K])
  modal(
    '联机同行',
    'Users',
    '<div class="stack">' +
      demo +
      intro(
        'KeyRound',
        '邀请家人或在其他设备继续',
        p(
          '当前是' +
            roles[K] +
            '。请选择新设备要使用的身份。邀请码仅用一次，10 分钟内有效，仅交给对应家人。',
        ) +
          row(
            field('新设备身份', sel('member', members, parent ? 'mq' : K)) +
              tx('invite', '生成邀请码', '', 'KeyRound', 'gold'),
          ) +
          '<div id="ticket"></div>',
      ) +
      intro(
        'Users',
        '使用邀请码加入',
        p('在另一台浏览器输入邀请码，会替换此处的身份。') +
          row(
            field('邀请码', input('code', '16 位邀请码')) +
              tx('join', '加入家庭', '', 'Check', 'primary'),
          ),
      ) +
      (D.demo
        ? intro(
            'Shield',
            '由家长建立新家庭',
            p(
              '使用独立存档，孩子不能自行切换家长身份。创建后不会迁移体验进度。家长会话保存在此浏览器，有效期 30 天。请另邀一台家长设备，保留访问途径。',
            ) + row(tx('create', '我是爸爸', 'pa', 'Plus') + tx('create', '我是妈妈', 'ma', 'Plus')),
          )
        : parent
          ? intro(
              'Shield',
              '管理其他设备',
              p('撤销会让该角色的所有设备下线，未用邀请码一并失效。') +
                row(
                  field('选择身份', sel('revokeMember', maps(ids.filter((i) => i !== K)))) +
                    tx('revoke', '撤销登录', '', 'LogOut', 'warn'),
                ),
            )
          : '') +
      tx('leave', '退出此浏览器', '', 'LogOut', 'warn') +
      '</div>',
    'wide',
  )
}
function goalCard() {
  let g = D.goal
  if (!g)
    return intro(
      'Sprout',
      '本月成长方向',
      p(
        parent
          ? '选一个全家都能理解的方向，从家长的一次示范开始。'
          : '爸爸妈妈可以设定成长方向。先把你想做的事写在心愿里吧。',
      ) + nav(parent ? 'grow' : 'letters', parent ? '选择方向' : '写心愿', 'ArrowRight', 'primary'),
      'soft',
    )
  let week = Math.min(4, 1 + Math.floor((Date.now() - g.start) / (7 * day)))
  return intro(
    'Flag',
    goals[g.type],
    p(esc(g.note)) +
      p('家长承诺 · ' + esc(g.promise)) +
      row(
        '<span class="tag">' +
          (g.end > Date.now()
            ? '第 ' + week + ' 周 · ' + ['家长示范', '一起试一遍', '换个场景试', '回顾与选择'][week - 1]
            : '已到期，请家长复核') +
          '</span>' +
          muted('到 ' + date(g.end)),
      ),
    'soft',
  )
}
const chooseTask = (index) => {
  const t = tasks[index]
  return (
    title('Sparkles', t[0]) +
    p(t[parent ? 6 : K === 'iz' ? 4 : 5]) +
    (parent
      ? '<details><summary>查看两个孩子各自的玩法</summary>' +
        p('伊泽 · ' + t[4]) +
        p('麦琪 · ' + t[5]) +
        '</details>'
      : '') +
    (S.desk
      ? '<small>关联活动 · ' + games[t[2]] + '</small>'
      : row(tx('play', '去玩' + games[t[2]], t[2], 'Gamepad2', 'gold'), 'spaced'))
  )
}
function today() {
  const s = D.settings,
    care = D.care?.day === date() ? D.care : null
  const phone = ['ma', 'pa']
    .map((k) => {
      const no = localStorage['tel-' + k]
      return no && /^\+?[0-9 -]{3,22}$/.test(no)
        ? '<a class="btn" href="tel:' + esc(no) + '">拨给' + roles[k] + '</a>'
        : ''
    })
    .join('')
  const msg = D.letters.filter((m) => !m.closed && m.by !== K)
  const pl = D.plans
    .filter((a) => a.end > Date.now() && a.status === 'open')
    .sort((a, b) => a.at - b.at)[0]
  const left = Math.max(0, Math.ceil(s.limit + (D.p.extra - D.p.used) / 60))
  return (
    '<a href="/family" class="btn primary block">打开家庭管家工作台</a>' +
    goalCard() +
    grid(
      intro(
        'Sun',
        '今日小笺',
        p(msg.length ? '有 ' + msg.length + ' 条心愿等你回应。' : '没有待回复的消息。') +
          p(pl ? stamp(pl.at) + '　' + tasks[pl.index][0] : '暂时没有新约定，留一点自由时间。') +
          row(nav('letters', '心愿信箱', 'MessageCircleHeart') + nav('plans', '查看约定', 'Calendar')),
      ),
      intro(
        'Timer',
        D.locked ? '现在是休息时间' : '游戏时间',
        p('每天 ' + s.from + ' – ' + s.to + ' · 北京时间') +
          (parent
            ? kids
                .map((k) => p(roles[k] + ' 已玩 ' + Math.floor(D.roster[k].used / 60) + ' 分钟'))
                .join('') + nav('devices', '设置时长', 'Settings')
            : p('今天剩余 ' + left + ' 分钟') + tx('extend', '向家长申请 10 分钟', '', 'Clock')),
      ),
    ) +
    (parent
      ? intro(
          'HandHeart',
          '晚间照看',
          p(
            '工作日 18 点前落实可信成年人现场照看。爸妈均可联系，到家后手动确认接手。在线状态和 Wi-Fi 无法确认安全。',
          ) +
            p(
              care
                ? '今天由' + roles[care.duty] + '优先接听 · ' + (care.seen ? '已确认接手' : '待实际接手')
                : '今天还没有确认联络安排。',
            ) +
            row(
              field('主联系人', sel('duty', maps(['ma', 'pa']), care?.duty)) +
                tx('care', '更新安排', '0') +
                tx('care', '已实际接手', '1', 'Check', 'primary'),
            ),
          'amber',
        )
      : intro(
          'Phone',
          '需要大人帮忙？',
          p('遇到危险先去安全的地方，直接打给爸妈或当地紧急服务。站内消息需要家长打开应用才能看到。') +
            row(phone + tx('help', '给爸妈发站内求助', '', 'Bell', 'warn')),
          'amber',
        )) +
    (D.ideas[0] && !D.p.paused
      ? card(chooseTask(D.ideas[0].index) + p(D.ideas[0].why) + nav('grow', '看看别的方向', 'Compass'))
      : intro(
          'Leaf',
          '今天想试试什么？',
          p('去苹果摊摆一摆，也可以跟着水声走到磨坊。') +
            row(tx('play', '苹果乘法', 'math', 'Apple') + tx('play', '水车工坊', 'water', 'Waves')),
        ))
  )
}
function month() {
  const m = D.roadmap
  if (!m) return ''
  return intro(
    'Compass',
    '四周小步骤',
    m.stages
      .map((v, i) =>
        row(
          '<span class="tag ' +
            (v.current ? 'gold' : '') +
            '">' +
            v.start.slice(5) +
            ' · 第 ' +
            (i + 1) +
            ' 周</span>' +
            muted(v.text),
          'spaced',
        ),
      )
      .join(''),
  )
}
function week() {
  const m = D.roadmap
  if (!m?.steps.length) return ''
  return intro(
    'Calendar',
    '未来七天',
    p('标为约定的活动已经发出邀请。其余是可选建议，不会自动创建任务。') +
      m.steps
        .map(({ day, when, text, booked }) =>
          row(
            '<span class="tag ' +
              (booked ? 'gold' : '') +
              '">' +
              when.slice(5) +
              ' 周' +
              day +
              '</span>' +
              muted((booked ? '约定 · ' : '') + text),
            'spaced',
          ),
        )
        .join(''),
  )
}
function retrospective() {
  const m = D.roadmap
  if (!m) return ''
  return intro(
    'Compass',
    '阶段复核 · ' + (m.expired ? '已到期' : '到 ' + date(D.goal.end)),
    p('只统计本轮方向内的记录。结论随原始依据更新，由家庭确认是否调整。') +
      m.analysis
        .map((a) =>
          card(
            title('UserRound', roles[a.k] + ' · 近 ' + a.days + ' 天') +
              p('自报独立完成 ' + a.selfCount + ' 次，使用提示或请求休息 ' + a.help + ' 次。') +
              p(a.evidence ? '有跨日期、跨场景的本人反馈。' : '尚缺跨日期或跨场景的本人反馈。') +
              p(a.change),
          ),
        )
        .join('') +
      nav('grow', '回看四周方向', 'Flag'),
  )
}
function grow() {
  let g = D.goal
  const goal = parent
    ? intro(
        'Pencil',
        g ? '复核或更换方向' : '家长设定四周方向',
        field('本月练习', sel('goal', goals, g?.type)) +
          field(
            '希望孩子学会什么',
            input('goalNote', '例如，买东西前先估一下总价', g?.note || '', 'text', 'maxlength="100"'),
          ) +
          field(
            '大人准备做什么',
            input('promise', '例如，周六陪孩子去市场', g?.promise || '', 'text', 'maxlength="80"'),
          ) +
          checked('authorize', false, '允许本轮每天给每个孩子发一份可跳过的小任务') +
          p(
            '工作日安排在预计较早到家的家长抵达后，周三留白，周六上午、周日下午优先。需要实际确认晚间照看。四周后自动停止。',
          ) +
          p('确认后从今天算起四周，旧方向的待办邀请停止。') +
          tx('goal', '确认方向', g?.id || '', 'Flag', 'primary'),
      )
    : ''
  const recommended = D.ideas.length
    ? intro(
        'Compass',
        '管家推荐',
        p('根据方向、本人意愿、近期尝试和已有约定排序。没记录的经历，先问本人。') +
          grid(
            ...D.ideas
              .slice(0, 2)
              .map((a) =>
                card(
                  chooseTask(a.index) +
                    p(a.why) +
                    (parent ? tx('propose', '邀请全家', a.index, 'Calendar', 'primary') : ''),
                ),
              ),
          ),
      )
    : ''
  return (
    goalCard() +
    month() +
    goal +
    recommended +
    (parent && g
      ? intro(
          'Sparkles',
          '补充建议',
          D.smart
            ? p('仅发送目标类别和活动标题，不含姓名或私信。模型只能给建议。') +
                tx('coach', '同意本次生成', '', 'Sparkles') +
                '<p id="advice"></p>'
            : p('当前使用本地规则规划。未配置外部语言模型。'),
        )
      : '') +
    intro(
      'Sprout',
      '我的探索清单',
      p('按自己的实际经历标记。选择暂缓会暂停这项新邀请。') +
        grid(
          ...tasks.map((t, i) =>
            card(
              '<span class="tag">' +
                t[1] +
                '</span>' +
                chooseTask(i) +
                field(
                  '我对它的想法',
                  sel(
                    'experience' + i,
                    {
                      '': '还没说',
                      tried: '接触过',
                      again: '还想再试',
                      new: '没试过，想了解',
                      later: '先不邀请我',
                    },
                    D.p.experience[i],
                  ),
                ) +
                tx('prefer', '保存想法', i, 'Check'),
            ),
          ),
        ),
    )
  )
}
function nextWeekend() {
  let t = Date.now()
  for (let i = 0; i <= 7; i++) {
    const a = Date.parse(date(t + i * day) + 'T10:00:00+08:00')
    if (a > t && [0, 6].includes(new Date(a + 8 * 3600000).getUTCDay())) return local(a)
  }
}
const rsvp = { yes: '参加', no: '不参加', share: '参加并同意展示', waiting: '待回复' }
const statuses = { open: '待进行', done: '已完成', cancel: '已取消', missed: '家长未赴约' }
const notices = {
  waiting: '等待中',
  cancelled: '已撤销',
  expired: '已过期',
  submitted: '已提交，未确认听到',
  unknown: '结果未知，不补播',
  failed: '提交失败',
  card: '仅站内提醒',
}
function planCard(a) {
  let open = a.status === 'open',
    alert = D.alerts.find((v) => v.plan === a.id && v.status !== 'cancelled')
  return card(
    tx('paper', '线下活动卡', a.index, 'NotebookPen') +
      ' <span class="tag">' +
      stamp(a.at) +
      ' · ' +
      (open && Date.now() > a.end ? '待复盘' : statuses[a.status]) +
      '</span>' +
      chooseTask(a.index) +
      p(
        Object.entries(a.rsvp)
          .map(([k, v]) => roles[k] + ' · ' + rsvp[v])
          .join('，'),
      ) +
      (open && Date.now() < a.end && K in a.rsvp
        ? row(
            ['yes', 'no', 'share']
              .map((v) => tx('rsvp', rsvp[v], v, '', a.rsvp[K] === v ? 'current' : '', a.id))
              .join(''),
          )
        : '') +
      (open && a.owner === K
        ? row(
            ['cancel', 'missed', 'done']
              .map((v) =>
                tx(
                  'finish',
                  { done: '确认完成', cancel: '取消约定', missed: '我没赴约' }[v],
                  v,
                  '',
                  '',
                  a.id,
                ),
              )
              .join(''),
            'spaced',
          )
        : '') +
      (parent && a.public && open
        ? alert
          ? p('播报状态 · ' + notices[alert.status]) +
            (alert.status === 'waiting' ? tx('unschedule', '取消播报', alert.id) : '')
          : tx('schedule', '安排到点提醒', a.id, 'Bell')
        : ''),
  )
}
function plans() {
  const g = D.goal,
    live = g?.end > Date.now()
  return (
    (parent && live
      ? intro(
          'Calendar',
          '发起周末邀请',
          p('默认选下一个双休日的上午。建议一起玩 15 分钟，预留一小时响应。只安排未来两周。') +
            row(
              field(
                '邀请谁',
                sel(
                  'participants',
                  { all: '全家', iz: '只邀请伊泽', mq: '只邀请麦琪' },
                  inviteKid || 'all',
                ),
              ) +
                field(
                  '活动',
                  sel(
                    'task',
                    Object.fromEntries(tasks.map((t, i) => [i, t[0]])),
                    String(proposal ?? D.ideas[0]?.index ?? 0),
                  ),
                ) +
                field('北京时间', input('when', '', nextWeekend(), 'datetime-local')),
            ) +
            tx('plan', '发送站内邀请', g.id, 'Send', 'primary'),
          'soft',
        )
      : !live
        ? goalCard()
        : '') +
    week() +
    intro(
      'Users',
      '我的约定',
      p('四人全都同意展示后才会上客厅大屏。撤回展示会停止尚未发送的提醒。') +
        (D.plans.map(planCard).join('') || muted('还没有约定。')),
    )
  )
}
function letters() {
  return (
    intro(
      'MessageCircleHeart',
      '说一件心里话',
      field('发给', sel('to', { parents: '爸妈两人', ...maps(ids.filter((k) => k !== K)) })) +
        field(
          '只有收件人和你能看见',
          '<textarea id="letter" rows="3" maxlength="150" placeholder="想一起做什么？需要怎样的帮助？"></textarea>',
        ) +
        row(tx('letter', '发送心愿', '', 'Send', 'gold') + muted('不会放到客厅大屏或发给模型。')),
      'soft',
    ) +
    (D.letters
      .map((m) =>
        card(
          '<span class="tag">' +
            roles[m.by] +
            ' → ' +
            (roles[m.to] || '爸妈') +
            ' · ' +
            stamp(m.at) +
            '</span><h3>' +
            esc(m.text) +
            '</h3>' +
            (m.closed
              ? p(roles[m.from] + '回复 · ' + esc(m.reply))
              : m.by !== K
                ? m.ext
                  ? m.until > Date.now()
                    ? row(
                        tx('reply', '同意延时', 'yes', 'Check', 'primary', m.id) +
                          tx('reply', '按原约定', 'no', '', '', m.id),
                      )
                    : muted('申请已过期')
                  : row(
                      field('回应', input('rep' + m.id, '写下你的回应')) +
                        tx('reply', '回复', '', 'Send', 'primary', m.id),
                    )
                : muted('等对方打开应用回复')) +
            (m.by === K ? tx('withdraw', '撤回', m.id, 'Trash2') : ''),
          m.help ? 'amber' : '',
        ),
      )
      .join('') || card('暂时没有心愿。'))
  )
}
function report() {
  const x = D.p
  return (
    intro(
      'NotebookPen',
      '我的记忆权限',
      p(
        '原始游戏记录最多保留 28 天，默认查看近一周。开启跨周分析后，本人简短反馈最多保留 12 周。孩子需要和家长一起同意。',
      ) +
        row(
          tx('paused', x.paused ? '恢复邀请' : '暂停邀请', '', 'Bell') +
            tx('long', x.long ? '关闭跨周分析' : '开启跨周分析', '', 'ChartNoAxesColumn') +
            tx('erase', '删除我的探索记录', '', 'Trash2', 'warn'),
        ),
      'soft',
    ) +
    retrospective() +
    Object.entries(D.reports)
      .map(([k, r]) => {
        const t = D.roster[k]
        return intro(
          'ChartNoAxesColumn',
          roles[k] + ' · 最近七天',
          p('有记录的天数 ' + r.days + '　尝试 ' + r.tried + ' 次　完成 ' + r.correct + ' 题') +
            card(r.next, 'amber') +
            (parent && kids.includes(k)
              ? row(
                  tx('allow', t.parentOk ? '撤销家长同意' : '同意孩子开启跨周分析', k, 'Shield') +
                    muted(t.long ? '已启用' : '未启用'),
                  'spaced',
                )
              : '') +
            (t.long
              ? p('近 12 周自主完成的本人反馈次数，从最近一周开始') +
                row(r.weeks.map((w) => '<span class="tag">' + w.own + '</span>').join(''))
              : '') +
            '<details class="spaced"><summary>查看依据与纠错</summary>' +
            r.records
              .map((e) =>
                row(
                  muted(
                    stamp(e.at) +
                      ' · ' +
                      games[e.game] +
                      ' · ' +
                      ({ pass: '完成', skip: '换题', miss: '尝试', hint: '提示' }[e.kind] || e.detail) +
                      (e.hint ? ' · 借助提示' : ''),
                  ) + (k === K ? tx('erase', '删除', e.id, 'Trash2') : ''),
                  'between spaced',
                ),
              )
              .join('') +
            '</details>',
        )
      })
      .join('') +
    (parent
      ? intro(
          'NotebookTabs',
          '家长操作记录',
          D.log
            .slice(0, 15)
            .map((m) => p(stamp(m.at) + ' · ' + m.text))
            .join('') || '暂无记录',
        )
      : '')
  )
}
function deviceTab() {
  const s = D.settings
  const signals = devices.map((name, i) => {
    const list = D.signals.filter((v) => v.slot === i)
    return card(
      title(i === 8 ? 'Volume2' : 'Monitor', name) +
        (i === 8
          ? p(D.speaker ? '已配置网关，等待实机验证' : '未绑定硬件')
          : list.length
            ? list
                .map(
                  (v) =>
                    p(roles[v.by] + ' ' + (v.source || '自报') + ' · ' + stamp(v.at)) +
                    p(
                      (v.at < Date.now() - 300000 ? '当前状态未知' : v.lock + ' · 家庭网络' + v.net) +
                        ' · 当时用时 ' +
                        (v.minutes ?? '未知') +
                        (v.minutes === null ? '' : ' 分钟') +
                        ' · ' +
                        (v.purpose || '未分类'),
                    ) +
                    (v.by === K ? row(tx('editDevice', '修正', i) + tx('remove', '删除', i)) : ''),
                )
                .join('')
            : muted('未上报 · 未知')),
    )
  })
  return (
    (parent
      ? intro(
          'Timer',
          '孩子的游戏时段',
          row(
            field('每日分钟', input('limit', '', s.limit, 'number', 'min="1" max="240"')) +
              field('开始', input('from', '', s.from, 'time')) +
              field('结束', input('to', '', s.to, 'time')),
          ) +
            checked('voice', s.voice, '允许家长为全员同意的约定单独安排播报') +
            p('北京时间。只限制本游戏。离开标签页停止计时，时段外仍可联系家人。') +
            tx('settings', '保存约定', s.rev, 'Check', 'primary'),
          'soft',
        )
      : '') +
    intro(
      'Phone',
      '本机快捷拨号',
      p('号码只存在这个浏览器。需在支持拨号的设备上手动点按。') +
        row(
          field('爸爸', input('pa', '选填', localStorage['tel-pa'] || '', 'tel')) +
            field('妈妈', input('ma', '选填', localStorage['tel-ma'] || '', 'tel')) +
            tx('contacts', '保存到本机'),
        ),
    ) +
    intro(
      'Monitor',
      '家庭设备',
      p(
        '浏览器无法读取系统总时长、锁屏状态或家庭 Wi-Fi 名。这里由本人自报，五分钟后实时状态过期，七天后删除。用途可更正，不用来自动扣时间。',
      ) +
        tx('editDevice', '填报我的设备', 0, 'Plus', 'gold') +
        '<div class="spaced"></div>' +
        grid(...signals),
    ) +
    (!D.demo
      ? intro(
          'KeyRound',
          '自愿接入自己的设备',
          p(
            '需要在设备上另外配置受信任的自动化。只接受锁屏、是否匹配家庭网络和系统用时摘要。授权只写入自己的记录，30 天后过期。',
          ) +
            row(
              field('选择设备', sel('sensor', devices.slice(0, -1))) +
                tx('pair', '生成上报密钥', '', 'KeyRound'),
            ) +
            '<div id="secret"></div>' +
            D.paired
              .map((x) =>
                row(
                  muted(devices[x.slot] + ' · 到 ' + date(x.expires)) +
                    tx('unpair', '停止接入', x.slot, 'LogOut', 'warn'),
                ),
              )
              .join(''),
        )
      : '') +
    (parent
      ? intro(
          'Volume2',
          '小米 AI 音箱第二代',
          p('仅尝试通过已配置的家庭网关提交固定通知。呼叫、送达和家庭音箱兼容性均须另行实机验证。') +
            p('家庭配置 ID · ' + D.family) +
            D.alerts.map((a) => p(stamp(a.due) + ' · ' + notices[a.status])).join(''),
        )
      : '')
  )
}
function deviceForm(idx) {
  let old = D.signals.find((v) => v.slot === idx && v.by === K)
  const opts = (arr) => Object.fromEntries(arr.map((x) => [x, x]))
  modal(
    '设备自报',
    'Monitor',
    field('我的设备', sel('slot', devices.slice(0, -1), String(idx))) +
      row(
        field('锁屏', sel('lock', opts(['未知', '已锁', '未锁']), old?.lock)) +
          field('家庭 Wi-Fi', sel('net', opts(['未知', '匹配', '不匹配']), old?.net)),
      ) +
      field('今天系统总用时，分钟', input('minutes', '留空表示未知', old?.minutes ?? '', 'number')) +
      field('本人说明', sel('purpose', opts(['未分类', '学习', '创作', '娱乐', '其他']), old?.purpose)) +
      tx('device', '保存自报', '', 'Check', 'primary'),
  )
  $('#slot').onchange = (e) => deviceForm(+e.target.value)
}
export function panelContent(t) {
  data()
  tab = t
  return { grow, plans, letters, report, devices: deviceTab }[t]()
}
export function family(t = 'today') {
  if (S.desk) return S.desk(t)
  data()
  tab = t
  modal(
    '家庭管家',
    'BookOpen',
    '<div class="stack">' +
      loggedIn() +
      '<div class="tabs">' +
      Object.entries(tabs)
        .map(([key, val]) => nav(key, val, '', key === tab ? 'current' : ''))
        .join('') +
      '</div><div>' +
      { today, grow, plans, letters, report, devices: deviceTab }[tab]() +
      '</div></div>',
    'wide',
  )
}
const value = (id) => $('#' + id).value.trim()
async function swap(b) {
  if (S.game) S.exit()
  proposal = undefined
  inviteKid = undefined
  await api(b)
  close()
  data()
  toast('已进入' + roles[K] + '的身份')
}
export async function familyAction(a, el) {
  data()
  const { v, id } = el.dataset
  if (a === 'paper') {
    const t = tasks[+v]
    modal(
      '线下活动卡',
      'NotebookPen',
      card(
        '<span class="tag">' +
          t[1] +
          ' · 约 15 分钟</span><h2>' +
          t[0] +
          '</h2>' +
          title('Sun', '一起准备') +
          p(t[6]) +
          title('Leaf', '玩法一') +
          p(t[4]) +
          title('Feather', '玩法二') +
          p(t[5]) +
          title('Heart', '最后聊一聊') +
          p('今天哪里最有趣？有哪一步想换种方法？下次想和谁一起试？') +
          p('需要外出时由成年人全程陪同。随时都可以停下来。'),
        'printcard',
      ) +
        row(
          tx('print', '打印活动卡', '', 'NotebookPen', 'primary') +
            nav('plans', '回到约定', 'ArrowLeft'),
          'spaced',
        ),
    )
    return
  }
  if (a === 'print') return window.print()
  if (a === 'nav') return family(v)
  if (a === 'switch') {
    if (K !== v) await swap({ op: a, member: v })
    return family()
  }
  if (a === 'join' || a === 'create')
    return swap(a === 'join' ? { op: a, code: value('code').toLowerCase() } : { op: a, member: v })
  if (a === 'invite') {
    const member = value('member'),
      { code } = await api({ op: a, member })
    $('#ticket').innerHTML = card(
      '<strong>' + roles[member] + ' · ' + code + '</strong> ' + tx('copy', '复制', code, 'Copy'),
      'amber',
    )
    return
  }
  if (a === 'copy') {
    try {
      await navigator.clipboard.writeText(v)
      toast('已复制')
    } catch {
      toast('请手动选中邀请码复制')
    }
    return
  }
  if (a === 'leave') {
    if (!confirm('退出本机后需要新的邀请码才能返回，确定退出吗？')) return
    await api({ op: a })
    localStorage.removeItem('creek-key')
    location.reload()
    return
  }
  if (a === 'revoke') {
    if (confirm('确认让该身份从所有设备退出吗？')) {
      await api({ op: a, member: value('revokeMember') })
      toast('已撤销')
    }
    return
  }
  if (a === 'play') {
    if (!S.game) await S.enter()
    if (S.game) S.game.go(v)
    return
  }
  if (a === 'propose') {
    proposal = +v
    inviteKid = kids.includes(id) ? id : ''
    return family('plans')
  }
  if (a === 'coach') {
    const x = await api({ op: a, consent: true })
    if ($('#advice')) $('#advice').textContent = x.text
    return
  }
  if (a === 'contacts') {
    for (const k of ['pa', 'ma']) localStorage['tel-' + k] = value(k)
    toast('已保存在本机')
    return
  }
  if (a === 'pair') {
    const slot = +value('sensor')
    if (!confirm('确定为本人设备生成上报密钥？同一设备原来的密钥会失效。')) return
    const { token } = await api({ op: 'pair', slot })
    $('#secret').innerHTML = card(
      p('只显示一次。仅在本人的受信任设备上配置，请勿发送给别人。') +
        '<code>' +
        esc(token) +
        '</code>' +
        tx('copy', '复制密钥', token, 'Copy'),
      'amber',
    )
    return
  }
  if (a === 'unpair') {
    await api({ op: a, slot: +v })
    return family('devices')
  }
  if (a === 'editDevice') return deviceForm(+v)
  let b = { op: a }
  switch (a) {
    case 'refresh':
      b.op = 'read'
      break
    case 'settings':
      Object.assign(b, {
        from: value('from'),
        to: value('to'),
        limit: +value('limit'),
        voice: $('#voice').checked,
        rev: +v,
      })
      break
    case 'device':
      Object.assign(b, {
        slot: +value('slot'),
        lock: value('lock'),
        net: value('net'),
        minutes: value('minutes') === '' ? null : +value('minutes'),
        purpose: value('purpose'),
      })
      break
    case 'remove':
      b = { op: 'device', remove: true, slot: +v }
      break
    case 'goal':
      if (v && !confirm('更换方向会停止原方向未完成的约定，继续吗？')) return
      Object.assign(b, {
        type: value('goal'),
        promise: value('promise'),
        note: value('goalNote'),
        auto: $('#authorize').checked,
        last: v,
      })
      break
    case 'care':
      Object.assign(b, { duty: value('duty'), seen: v === '1' })
      break
    case 'letter':
      Object.assign(b, { text: value('letter'), to: value('to') })
      break
    case 'reply':
      Object.assign(b, { id, text: v ? '' : value('rep' + id), approve: v === 'yes' })
      break
    case 'schedule':
    case 'unschedule':
    case 'withdraw':
      b.id = v
      break
    case 'erase':
      if (!confirm(v ? '删除这条依据？' : '删除我的探索记录和声音地图？星星与答题进度将保留。')) return
      b.id = v
      break
    case 'plan':
      if ($('#participants') && value('participants') !== 'all') b.kid = value('participants')
      Object.assign(b, { index: +value('task'), at: Date.parse(value('when') + ':00+08:00'), goal: v })
      break
    case 'rsvp':
    case 'finish':
      Object.assign(b, { id, value: v })
      break
    case 'paused':
    case 'long':
      b = { op: 'memory', key: a, value: !D.p[a] }
      break
    case 'prefer':
      Object.assign(b, { index: +v, value: value('experience' + v) })
      break
    case 'allow':
      Object.assign(b, { kid: v, value: !D.roster[v].parentOk })
      break
  }
  await api(b)
  if (a === 'plan') {
    proposal = undefined
    inviteKid = undefined
  }
  await family(a === 'help' ? 'letters' : tab)
  toast(
    ['extend', 'letter', 'help', 'plan'].includes(a)
      ? '已写入家庭信箱，等对方打开应用查看'
      : a === 'refresh'
        ? '已刷新'
        : '已更新',
  )
}
export function checkNotices() {
  if (!S.data) return
  const m = S.data.letters.find((v) => v.by !== S.data.id && !v.closed && v.until > Date.now())
  if (m && m.id !== seen) {
    seen = m.id
    toast(m.help ? '有孩子需要帮忙，请立即联系本人' : '收到新消息，请查看家庭管家的心愿信箱')
  }
  const a = S.data.plans.find(
    (a) =>
      a.status === 'open' &&
      a.at <= Date.now() &&
      a.end > Date.now() &&
      ['yes', 'share'].includes(a.rsvp[S.data.id]),
  )
  if (a && until !== a.id && !m) {
    until = a.id
    toast('约定的时间到了 · ' + tasks[a.index][0])
  }
}
