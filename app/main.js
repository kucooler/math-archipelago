import './main.css'
import { $, toast, avatar, icon, btn, music, note, close, modal, card, options, esc } from './ui.js'
import { session as S, api, boot, ensure } from './store.js'
import { roles, adult, ids } from '../shared/core.js'
import { family, connect, familyAction, checkNotices } from './family.js'
import { interact, gameAction, syncGates } from './games.js'
import { gameUI, hudClick } from './hud.js'
document.querySelectorAll('[data-i]').forEach((el) => (el.outerHTML = icon(el.dataset.i)))
music()
function intro() {
  $('#chooser').innerHTML = (
    S.data && !S.data.demo ? [S.selected] : [...new Set(['iz', 'mq', S.selected])]
  )
    .map(
      (k) =>
        '<button data-a="pick" data-id="' +
        k +
        '" class="pick ' +
        (k === S.selected ? 'active' : '') +
        '" aria-pressed="' +
        (k === S.selected) +
        '">' +
        avatar(k) +
        roles[k] +
        (k === S.selected ? '<span class="badge">' + icon('Check', 15) + '</span>' : '') +
        '</button>',
    )
    .join('')
  $('#sessionFlag').innerHTML =
    icon(S.data && !S.data.demo ? 'Lock' : 'Leaf', 14) +
    (S.data && !S.data.demo ? '我的家庭' : '体验模式')
}
setInterval(checkNotices, 15000)
S.notify = () => {
  syncGates()
  checkNotices()
}
S.update = () => {
  intro()
  if (S.game) gameUI()
}
S.open = async (name, ...args) => {
  if (name === 'family') return family(...args)
  if (name === 'connect') return connect()
  return interact(name, ...args)
}
function guide() {
  modal(
    '冒险指南',
    'BookOpen',
    card(
      '<h3>从向日葵小院出发</h3><p>选伊泽或麦琪，点「进入村庄」。过桥是苹果摊，右手边的水车会转，蓝门通往客厅。可以直接点地图上的地标自动走过去。</p>',
      'soft',
    ) +
      card(
        '<h3>怎么操作</h3><p>键盘 WASD / 方向键移动，Shift 跑动，空格跳跃，E 互动，M 打开地图。拖动画面转向，滚轮或双指缩放。手机使用左下摇杆。</p><p>进客厅后靠近房门可以回到自己的房间。星星可换装扮与伙伴，答题可以随时切到下一题。</p>',
      ) +
      card(
        '<h3>一起玩</h3><p>体验模式能切换四种身份，数据属于这份体验家庭。请勿在体验模式填写真实隐私。建立正式家庭后，可将一次性邀请码交给家人在另一台设备上使用。</p>' +
          btn('connect', '家庭与联机', 'Users', 'primary'),
      ),
  )
}
async function enter() {
  await ensure()
  if (S.data.locked) {
    family('today')
    return toast('已到约定的休息时间，可联系家长')
  }
  $('#loading').hidden = false
  try {
    const { createWorld } = await import('./world.js')
    $('#game').hidden = false
    $('#start').hidden = true
    S.game = await createWorld($('#viewport'))
    close()
    gameUI()
  } catch (e) {
    console.error(e)
    exitGame()
    modal(
      '无法启动三维场景',
      'TriangleAlert',
      card('请确认浏览器已开启硬件加速与 WebGL 2，更新浏览器后重试。' + esc(e.message)),
    )
  } finally {
    $('#loading').hidden = true
  }
}
export function exitGame() {
  S.game?.dispose()
  S.game = null
  $('#hud').innerHTML = ''
  $('#viewport').innerHTML = ''
  $('#game').hidden = true
  $('#start').hidden = false
  intro()
}
S.exit = exitGame
S.enter = enter
async function action(el) {
  const a = el.dataset.a
  if (a === 'close') {
    close()
    return
  }
  if (a === 'pick') {
    S.selected = el.dataset.id
    note(S.selected === 'iz' ? 580 : 730)
    intro()
    if (S.data) await ensure()
    return
  }
  if (a === 'audio') return music(true)
  if (a === 'full') {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      toast('请使用浏览器的全屏功能')
    }
    return
  }
  if (a === 'guide') return guide()
  if (a === 'options') {
    modal(
      '游戏设置',
      'Settings',
      card(
        '<h3>画面细节</h3><div class="row">' +
          [
            ['auto', '自适应'],
            ['low', '流畅'],
            ['high', '精细'],
          ]
            .map(([k, t]) =>
              btn(
                'quality',
                t,
                '',
                (localStorage.quality || 'auto') === k ? 'current' : '',
                'data-id="' + k + '"',
              ),
            )
            .join('') +
          '</div><p class="spaced">选择画质不会改变地图和可玩的内容。</p>' +
          btn('audio', '音乐', 'Music') +
          (S.game ? btn('debug', S.game.debug.enabled ? '隐藏 FPS' : '显示 FPS', 'Settings') : ''),
      ) +
        card(
          '<div class="row">' +
            btn('family', '家庭管家', 'BookOpen') +
            btn('connect', '身份和设备', 'Users') +
            btn('guide', '操作帮助', 'CircleHelp') +
            '</div>',
        ),
    )
    return
  }
  if (a === 'debug' && S.game) {
    S.game.debug.toggle()
    return close()
  }
  if (a === 'quality') {
    localStorage.quality = el.dataset.id
    S.game?.quality()
    toast('已应用画质设置')
    return close()
  }
  if (a === 'enter') return enter()
  if (a === 'connect') return connect()
  if (a === 'family') {
    await ensure()
    return family()
  }
  if (a === 'exit') {
    close()
    exitGame()
    return
  }
  if (a.startsWith('f:')) return familyAction(a.slice(2), el)
  if (a.startsWith('g:')) return gameAction(a.slice(2), el)
  if (a.startsWith('h:')) return hudClick(a.slice(2), el)
}
let busy = false
document.addEventListener('click', async (e) => {
  if (e.target.id === 'overlay') {
    close()
    return
  }
  const el = e.target.closest('button[data-a]')
  if (!el || busy) return
  busy = true
  try {
    await action(el)
  } catch (error) {
    console.warn(error.stack)
  } finally {
    busy = false
  }
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!$('#overlay').hidden) close()
    else if (S.game) hudClick('pause')
  }
})
intro()
boot()
