import { $, btn, card, close, esc, icon, modal, note, options, toast, title } from './ui.js'
import { api, session as S } from './store.js'
import { question, games, shops, roles, ids, colors, tasks } from '../shared/core.js'
const sym = {
  math: 'Apple',
  buy: 'ShoppingBasket',
  water: 'Waves',
  garden: 'Sprout',
  nature: 'TreePine',
  sound: 'Music',
}
const tool = (a, t, v, c = '', i = '') => btn('g:' + a, t, i, c, 'data-v="' + esc(v) + '"')
const marks = ['麦浪', '鸟鸣', '流水'],
  icons = ['Leaf', 'Feather', 'Waves']
const showMap = (s) =>
  [...s].map((v) => '<span class="tag">' + icon(icons[v], 15) + marks[v] + '</span>').join(' ')
function sing(s) {
  ;[...s].forEach((x, i) => note([392, 660, 523][x], 0.37, 0.13, i * 0.42))
}
function wardrobe() {
  const { p, house } = S.data
  modal(
    '旅人衣橱',
    'Shirt',
    card(
      '<div class="row between"><strong>我的星星 ✦ ' +
        p.stars +
        '</strong><span>家庭星星 ✦ ' +
        house.stars +
        '</span></div><p>独立答对得 3 颗星，看提示后答对得 2 颗星。每次答对也给全家添 1 颗星。</p>',
      'amber',
    ) +
      shops
        .map(([key, name, cost], j) => {
          const shared = key === 'lantern',
            owned = shared ? house.bought : p.own.includes(key),
            on = shared ? house.lamps : p.wear.includes(key)
          return card(
            '<div class="row between">' +
              title(['Shirt', 'Sun', 'Feather', 'Flame', 'Cat'][j], name) +
              (shared ? '<small>全家共享</small>' : '') +
              tool(
                'item',
                owned ? (on ? '收起' : '使用') : '兑换 ✦ ' + cost,
                key,
                on ? 'current' : 'gold',
              ) +
              '</div>',
          )
        })
        .join(''),
  )
}
function tv() {
  const { house, plans } = S.data
  modal(
    '客厅大屏',
    'Monitor',
    card(
      title('Calendar', '全家已同意展示的约定') +
        (plans
          .filter((a) => a.public)
          .map(
            (a) =>
              '<p>' +
              tasks[a.index][0] +
              ' · ' +
              new Date(a.at).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' }) +
              '</p>',
          )
          .join('') || '<p>暂无公开活动</p>'),
      'soft',
    ) +
      card(
        title('Music', '声音地图') +
          (house.photo
            ? '<p>' +
              roles[house.photo.by] +
              ' 的作品</p><div class="row">' +
              showMap(house.photo.map) +
              tool('listen', '听听看', house.photo.map, 'primary', 'Play') +
              '</div>'
            : '<p>在麦田录下三种符号，再选择是否分享。</p>'),
      ) +
      card(title('Star', '家庭星星 · ' + house.stars) + btn('family', '查看管家', 'BookOpen')),
  )
}
function decorate() {
  const own = S.game.zone === S.selected
  modal(
    '个人房间',
    'House',
    !own
      ? card('只展示主人邀请你看的布置。')
      : card(
          title('Paintbrush', '地毯和床品') +
            '<div class="row">' +
            colors
              .map((c, j) =>
                tool(
                  'room',
                  '<span style="background:' + c + ';width:24px;height:24px;border-radius:100%"></span>',
                  j,
                  j === S.data.p.room ? 'current' : '',
                ),
              )
              .join('') +
            '</div>',
        ) +
          card(
            title('KeyRound', '邀请一位家人参观') +
              '<select id="guest">' +
              options(
                {
                  '': '仅我自己',
                  ...Object.fromEntries(ids.filter((x) => x !== S.selected).map((x) => [x, roles[x]])),
                },
                S.data.p.guest || '',
              ) +
              '</select>' +
              btn('g:guest', '保存权限', 'Check', 'primary spaced'),
          ),
  )
}
let G, Q, D, r
const round = () => S.data.p.games[G] || { n: 0, level: 9 }
function start(g) {
  G = g
  r = round()
  Q = question(g, r.level, r.n)
  D = { a: 0, b: 0, swap: false, v: '', plates: null }
  if (r.draft)
    try {
      let v = JSON.parse(r.draft)
      if (typeof v === 'object' && v) {
        for (const key of ['a', 'b']) {
          if (Number.isInteger(v[key]) && v[key] >= 0 && v[key] <= 19) D[key] = v[key]
        }
        if (typeof v.v === 'string' && /^\d{0,6}$/.test(v.v)) D.v = v.v
        if (Array.isArray(v.plates)) D.plates = v.plates
        D.swap = v.swap === true
      }
    } catch {}
  if (G === 'water') {
    D.a = S.data.house.gates?.[0] || 0
    D.b = S.data.house.gates?.[1] || 0
    S.game?.flow(D.a + D.b)
  }
  render()
}
export function interact(name) {
  if (name === 'flour') return flour()
  if (name === 'shop') return wardrobe()
  if (name === 'room') return decorate()
  if (name === 'screen') return tv()
  if (name === 'speaker')
    return modal(
      '客厅里的小爱',
      'Volume2',
      card(
        title('Music', '游戏内试听') +
          '<p>“今天的家庭活动准备好了，欢迎到客厅集合。”</p><p>只通过当前浏览器播放。真实音箱需要家长授权和设备验证。</p>' +
          btn('g:speak', '试听', 'Play', 'gold'),
      ),
    )
  if (games[name]) start(name)
}
function input() {
  return (
    '<input id="guess" type="text" inputmode="numeric" autocomplete="off" maxlength="6" aria-label="我的答案" placeholder="写下你的答案" value="' +
    esc(D.v) +
    '">'
  )
}
function math() {
  const [a, b] = D.swap ? [Q.b, Q.a] : [Q.a, Q.b]
  let board = '<p>按十位拆开计算，可以先算整箱。</p>'
  if (Q.answer <= 81) {
    if (
      !Array.isArray(D.plates) ||
      D.plates.length !== a ||
      !D.plates.every((n) => Number.isInteger(n) && n >= 0 && n <= 81) ||
      D.plates.reduce((a, b) => a + b, 0) !== Q.answer
    )
      D.plates = Array(a).fill(b)
    board =
      '<div class="plates">' +
      D.plates
        .map(
          (n, i) =>
            '<div class="plate" data-bin="' +
            i +
            '">' +
            Array.from({ length: n }, () => '<i class="fruit" data-src="' + i + '"></i>').join('') +
            '</div>',
        )
        .join('') +
      '</div><p>把苹果拖到另一个竹盘试试。算式以最初的 ' +
      a +
      ' 盘、每盘 ' +
      b +
      ' 个为准。</p>'
  } else board += card(a + ' 组 ×（' + Math.floor(b / 10) + ' 整排 × 10 + ' + (b % 10) + ' 个）', 'soft')
  return (
    '<div class="row between"><label>乘法上限 <select id="difficulty">' +
    options(Object.fromEntries([9, 19, 20, 99, 100].map((l) => [l, l + ' 以内'])), String(r.level)) +
    '</select></label>' +
    btn('g:swap', '换种摆法', 'RotateCcw') +
    '</div>' +
    board +
    '<h2 class="equation">' +
    a +
    ' × ' +
    b +
    ' = ?</h2>' +
    input()
  )
}
function counter(key, name) {
  return (
    '<div class="row between spaced"><b>' +
    name +
    '</b><div class="row">' +
    tool('count', '−', key + '-') +
    '<b>' +
    D[key] +
    '</b>' +
    tool('count', '＋', key + '+') +
    '</div></div>'
  )
}
const board = {
  math,
  buy: () =>
    title('Apple', '刚好买到 ' + Q.a + ' 个苹果') +
    '<p>单个 2 币，每袋 5 个卖 8 币。用最少的币买齐，预算 ' +
    Q.answer +
    ' 币。</p>' +
    counter('a', '整袋') +
    counter('b', '散装') +
    card(
      '已装 ' +
        (5 * D.a + D.b) +
        ' 个　共 ' +
        (8 * D.a + 2 * D.b) +
        ' 币　剩 ' +
        (Q.answer - 8 * D.a - 2 * D.b) +
        ' 币',
      'amber',
    ),
  garden: () =>
    title('Flower', '把 ' + Q.a + ' 株花平均分给 ' + Q.b + ' 垄') +
    '<div class="row spaced">' +
    Array.from({ length: Q.a }, () => icon('Flower2', 24)).join('') +
    '</div><p>每垄种几株？</p>' +
    input(),
  nature: () =>
    '<h3>' +
    Q.a +
    '</h3><div class="stack">' +
    Q.options
      .map((t, j) => tool('pick', t, j, 'block ' + (String(j) === D.v ? 'current' : '')))
      .join('') +
    '</div>',
  water: () =>
    title('Waves', '让水量达到 ' + Q.a + ' 格') +
    '<p>两道闸门各有 0–5 格开度。同一家人可以同时操作两个闸门。</p>' +
    counter('a', '左边水闸') +
    counter('b', '右边水闸') +
    '<div class="row">' +
    icon('Waves') +
    '<progress max="10" value="' +
    (D.a + D.b) +
    '"></progress>  ' +
    (D.a + D.b) +
    ' 格</div>',
  sound: () =>
    title('Music', '听一听，再按顺序点三种声音') +
    tool('listen', '播放题目', Q.a, 'gold', 'Play') +
    '<div class="row spaced">' +
    marks.map((m, i) => tool('tone', m, i, '', icons[i])).join('') +
    '</div><div class="row">' +
    showMap(String(D.v)) +
    btn('g:clear', '重来', 'RotateCcw') +
    '</div>',
}
function render() {
  let hint = {
    math: '试着先算 ' + Q.a + ' × ' + Math.max(0, Q.b - 1) + '，再加上一个 ' + Q.a + '。',
    buy: '每买够 5 个，整袋比散装少花 2 币。',
    water: '先打开一道闸门。用目标数减去开度，剩下的交给另一道。',
    garden: '把每一垄当作一个盘子，一轮给每盘放一株。',
    nature: Q.explain,
    sound: '第一声是' + marks[String(Q.a)[0]] + '。从第一声开始分段听。',
  }[G]
  let reward = r.solved
    ? card(
        title('Check', '完成啦！') +
          '<p>' +
          {
            nature: Q.explain,
            sound: G === 'sound' ? showMap(Q.a) : '',
            buy: '最低花费 ' + Q.answer + ' 枚',
            water: '两边的水合在一起刚好 ' + Q.a + ' 格',
            garden: '每垄 ' + Q.answer + ' 株',
            math: Q.a + ' × ' + Q.b + ' = ' + Q.answer,
          }[G] +
          '</p><div class="row">' +
          ['自己完成', '一起完成', '有帮助', '想休息'].map((v) => tool('feedback', v, v)).join('') +
          '</div>',
        'soft',
      )
    : ''
  let extra =
    G === 'garden'
      ? card(
          title('Sprout', '种在自家的花圃里') +
            '<div class="row">' +
            ['清空', '番茄', '雏菊', '蓝铃', '蔷薇']
              .map((v, i) =>
                tool('seed', v, i, S.data.house.beds[ids.indexOf(S.selected)] === i ? 'current' : ''),
              )
              .join('') +
            '</div>',
        )
      : G === 'sound'
        ? card(
            title('Music', '自由创作') +
              '<p>选 3 到 9 个声音符号。作品默认只给自己看。</p><div class="row">' +
              btn('g:compose', '画声音地图', 'Pencil') +
              (S.data.p.map
                ? btn(
                    'g:show',
                    S.data.house.photo?.by === S.selected ? '从大屏撤回' : '放到客厅大屏',
                    'Monitor',
                  )
                : '') +
              '</div>',
          )
        : ''
  if (G === 'water' && S.game.zone === 'village')
    extra = btn('g:mill', '进入磨坊里间', 'DoorOpen', 'block')
  modal(
    games[G] + ' · 第 ' + (r.n + 1) + ' 题',
    sym[G],
    '<div class="stack">' +
      (G === 'math' || G === 'buy'
        ? '<div class="row">' +
          ['math', 'buy']
            .map((g) => tool('switch', games[g], g, g === G ? 'current' : '', sym[g]))
            .join('') +
          '</div>'
        : '') +
      card(
        (r.solved ? '' : board[G]()) +
          (r.hint && !r.solved ? '<p class="spaced">' + hint + '</p>' : '') +
          '<div class="row spaced">' +
          (r.solved
            ? ''
            : btn('g:submit', '验证答案', 'Check', 'primary') + btn('g:hint', '提示', 'Lightbulb')) +
          btn('g:next', '下一题', 'SkipForward', 'gold') +
          btn('g:save', '保存离开', 'LogOut') +
          '</div>',
      ) +
      reward +
      extra +
      '</div>',
  )
  const input = $('#guess')
  if (input) {
    input.oninput = () => (D.v = input.value)
    input.onkeydown = (e) => {
      if (e.key === 'Enter') $('[data-a="g:submit"]')?.click()
    }
  }
  if ($('#difficulty'))
    $('#difficulty').onchange = (e) => roundOp('level', +e.target.value).catch(() => {})
  if ($('.plates')) {
    let p = $('.plates')
    p.onpointerdown = (e) => {
      let a = e.target.closest('.fruit')
      if (!a || r.solved) return
      a.setPointerCapture(e.pointerId)
      a.onpointermove = (t) =>
        (a.style.transform =
          'translate(' + (t.clientX - e.clientX) + 'px,' + (t.clientY - e.clientY) + 'px)')
      a.onpointerup = (t) => {
        a.style.transform = ''
        a.onpointermove = null
        const b = document.elementFromPoint(t.clientX, t.clientY)?.closest('.plate')
        if (b) {
          D.plates[a.dataset.src]--
          D.plates[b.dataset.bin]++
          note(560)
          render()
        }
      }
    }
  }
}
async function roundOp(op, value) {
  const { result } = await api({ op, value, n: r.n, level: r.level, game: G, arr: [D.a, D.b] })
  if (op === 'draft') return
  if (op === 'answer') {
    if (!result.correct) {
      note(246)
      toast('再试一次，或者看看提示')
      return
    }
    note(660)
    note(880, 0.32, 0.09, 0.12)
    if (result.reward) toast('得到 ' + result.reward + ' 颗星星')
  }
  if (['level', 'next'].includes(op)) start(G)
  else {
    r = round()
    render()
  }
}
let song = ''
function compose() {
  modal(
    '画声音地图',
    'Music',
    card(
      '<div class="row">' +
        marks.map((m, i) => tool('add', m, i, '', icons[i])).join('') +
        '</div><div class="row spaced">' +
        showMap(song) +
        '</div><div class="row">' +
        tool('listen', '播放', song) +
        btn('g:undo', '撤销', 'RotateCcw') +
        btn('g:map', '保存', 'Check', 'gold') +
        '</div>',
    ),
  )
}
let sack = 0
function flour() {
  modal(
    '面粉分装台',
    'ShoppingBasket',
    card(
      title('Package', '24 斤面粉要平均分装') +
        '<p>每袋装几斤能正好分完？试试找到不同的装法。</p><div class="row">' +
        [2, 3, 4, 5, 6, 7, 8, 9, 10, 12]
          .map((i) => tool('sack', i + ' 斤', i, sack === i ? 'current' : ''))
          .join('') +
        '</div>',
    ) +
      (sack
        ? card(
            '装了 ' +
              Math.floor(24 / sack) +
              ' 袋，余下 ' +
              (24 % sack) +
              ' 斤。' +
              (24 % sack ? '试试换一种袋子。' : '恰好分完！'),
            'soft',
          )
        : ''),
  )
}
export async function gameAction(a, el) {
  const v = el.dataset.v
  if (a === 'mill') {
    close()
    S.game.change('mill')
    return
  }
  if (a === 'sack') {
    sack = +v
    note(24 % sack ? 330 : 660)
    return flour()
  }
  if (a === 'speak') {
    if (!window.speechSynthesis) return toast('浏览器未提供语音合成')
    const u = new SpeechSynthesisUtterance('今天的家庭活动准备好了，欢迎到客厅集合。')
    u.lang = 'zh-CN'
    speechSynthesis.speak(u)
    return
  }
  if (a === 'item') {
    await api({ op: a, item: v })
    note(880)
    return wardrobe()
  }
  if (a === 'room' || a === 'guest') {
    await api({ op: a, value: a === 'guest' ? $('#guest').value : +v })
    toast('已更新')
    return decorate()
  }
  if (a === 'compose') {
    song = S.data.p.map || ''
    return compose()
  }
  if (a === 'listen') return sing(v)
  if (a === 'add') {
    if (song.length < 9) {
      song += v
      sing(v)
    }
    return compose()
  }
  if (a === 'undo') {
    song = song.slice(0, -1)
    return compose()
  }
  if (a === 'map') {
    if (song.length < 3) return toast('至少需要三个符号')
    await api({ op: a, value: song })
    return start('sound')
  }
  if (a === 'show') {
    await api({ op: a, value: S.data.house.photo?.by !== S.selected })
    toast('大屏已更新')
    return render()
  }
  if (a === 'switch') {
    await roundOp('draft', JSON.stringify(D))
    return start(v)
  }
  if (a === 'feedback') {
    await api({ op: a, game: G, detail: v })
    toast(v === '想休息' ? '已暂停新邀请' : '已记录，可以在周报里删除')
    return close()
  }
  if (a === 'seed') {
    await api({ op: a, value: +v })
    toast('花圃已更新')
  }
  if (a === 'submit') return roundOp('answer', String(D.v).trim())
  if (a === 'save') {
    await roundOp('draft', JSON.stringify(D))
    toast('进度已保存')
    return close()
  }
  if (a === 'next' || a === 'hint') return roundOp(a)
  if (a === 'swap') {
    D.swap = !D.swap
    D.plates = null
  }
  if (a === 'pick') D.v = v
  if (a === 'tone') {
    if (D.v.length < 3) {
      D.v += v
      sing(v)
    }
  }
  if (a === 'clear') D.v = ''
  if (a === 'count') {
    const k = v[0]
    D[k] = Math.min(G === 'water' ? 5 : 19, Math.max(0, D[k] + (v[1] === '+' ? 1 : -1)))
    if (G === 'water') {
      await api({ op: 'gate', key: k, value: D[k] })
      syncGates()
    }
  }
  render()
}
export function syncGates() {
  const gates = S.data.house.gates || [0, 0]
  // Run the demonstration wheel until a family starts its first water puzzle.
  if (S.data.house.gates || G === 'water') S.game?.flow(gates[0] + gates[1])
  if (G === 'water' && $('#overlay progress')) {
    ;[D.a, D.b] = gates
    render()
  }
}
