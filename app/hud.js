import { session as S } from './store.js'
import { btn, $, icon, modal, close, avatar, card, toast } from './ui.js'
import { roles, adult } from '../shared/core.js'
import { locations, outings } from './places.js'
const tool = (a, i, t) =>
  '<button class="orb" aria-label="' +
  t +
  '" title="' +
  t +
  '" data-a="' +
  a +
  '">' +
  icon(i, 23) +
  '</button>'
export function gameUI() {
  const g = S.game,
    d = S.data
  g.refresh()
  if (!S.game) return
  if (!$('#joy')) {
    $('#hud').innerHTML =
      '<div class="hudTop"><button data-a="h:map" aria-label="打开地图" class="map" style="background-image:url(/assets/map.svg);background-size:100% 100%"><i id="marker">▲</i></button><div class="badgebar"><button id="place" data-a="h:map"></button><button id="funds" data-a="h:shop"></button><small id="party"></small></div></div><div class="hudTools">' +
      tool('family', 'BookOpen', '家庭管家') +
      tool('connect', 'Users', '联机同行') +
      tool('h:shop', 'Shirt', '换装') +
      tool('h:pause', 'Menu', '菜单') +
      '</div><div id="joy"><i></i></div><div class="motions">' +
      tool('h:turn', 'Camera', '人物近景 · 再按返回') +
      tool('h:emote', 'Smile', '动作') +
      tool('h:run', 'Footprints', '跑步') +
      tool('h:jump', 'ArrowUp', '跳跃') +
      '</div><button class="prompt" data-a="h:use">' +
      icon('Compass') +
      '<span id="prompt"></span></button>'
    g.controls($('#joy'))
  }
  $('.map').style.backgroundImage =
    g.zone === 'village'
      ? 'url(/assets/map.svg)'
      : 'linear-gradient(90deg,#bc8763 25%,#f6d69c 25%,#f6d69c 75%,#bc8763 75%)'
  $('#place').textContent = g.name
  $('#funds').innerHTML =
    icon('Star', 16) +
    d.p.stars +
    ' · ' +
    (!['sync', 'online'].includes(S.status)
      ? '重连中'
      : adult(d.id)
        ? roles[d.id]
        : Math.ceil(d.settings.limit + (d.p.extra - d.p.used) / 60) + ' 分钟')
}
function illustratedMap(g) {
  const spots = [
    [25, 81],
    [34, 38],
    [64, 38],
    [78, 53],
    [69, 82],
    [16, 23],
    [85, 19],
    [50, 14],
  ]
  return (
    '<div class="villageGuide">' +
    g.places
      .slice(0, spots.length)
      .map(
        ([key, t, i], j) =>
          '<button data-a="h:walk" class="landmark" data-id="' +
          key +
          '" style="left:' +
          spots[j][0] +
          '%;top:' +
          spots[j][1] +
          '%">' +
          icon(i, 17) +
          t +
          '</button>',
      )
      .join('') +
    '</div>'
  )
}
export function hudClick(a, el) {
  const g = S.game
  if (!g) return
  if (a === 'use') return g.use()
  if (a === 'map') {
    const links = (list) =>
      '<div class="placegrid">' +
      list.map(([key, t, i]) => btn('h:walk', t, i, '', 'data-id="' + key + '"')).join('') +
      '</div>'
    modal(
      g.name + ' · 地图',
      'Map',
      card(
        '<p>轻点地点，沿小路自动前往。到达后点屏幕下方的地点名互动。</p>' +
          (g.zone === 'village'
            ? illustratedMap(g) + '<h3 class="spaced">郊野步道</h3>' + links(outings)
            : links(g.places)),
        'soft',
      ) + (g.zone !== 'village' ? card('<h3>出门到村里</h3>' + links(locations('village'))) : ''),
    )
  }
  if (a === 'outing') {
    const [, title, symbol] = outings.find((o) => o[0] === el)
    const activity = {
      windhill: '找一片带红条纹的风帆，观察它转过四分之一圈，再想一想，四片风帆一起转过了多少度？',
      cedars: '从石拱下仰望，找出最顶端的楔形石。猜猜拱顶的重量会怎样传到两侧石柱上。',
      wildflowers: '站在小路边找两种不同的花。转动视角，看看从低处和高处看，哪种颜色更显眼。',
    }[el]
    return modal(
      title,
      symbol,
      card('<h3>一起观察</h3><p>' + activity + '</p>') +
        btn('close', '继续探索', 'Compass', 'gold block'),
    )
  }
  if (a === 'walk') return g.go(el.dataset.id)
  if (a === 'turn') g.turn()
  if (a === 'run') el.classList.toggle('active', g.run())
  if (a === 'jump') g.leap()
  if (a === 'shop') S.open('shop')
  if (a === 'emote')
    modal(
      '做个动作',
      'Smile',
      '<div class="row">' +
        [
          ['hi', '挥手', 'Hand'],
          ['yay', '欢呼', 'Sparkles'],
          ['heart', '抱抱', 'Heart'],
          ['sit', '坐下', 'Armchair'],
        ]
          .map(([k, t, i]) => btn('h:act', t, i, '', 'data-id="' + k + '"'))
          .join('') +
        '</div>',
    )
  if (a === 'act') {
    close()
    g.pose(el.dataset.id)
  }
  if (a === 'pause')
    modal(
      '旅行手册',
      'Compass',
      card(
        '<div class="row">' +
          avatar(S.selected) +
          roles[S.selected] +
          ' · ' +
          g.name +
          '</div><div class="placegrid spaced">' +
          btn('h:map', '地点导航', 'Map') +
          btn('options', '游戏设置', 'Settings') +
          btn('family', '家庭管家', 'BookOpen') +
          btn('connect', '联机同行', 'Users') +
          btn('guide', '冒险指南', 'CircleHelp') +
          btn('exit', '返回首页', 'LogOut') +
          '</div>' +
          btn('close', '继续探索', 'Play', 'gold block'),
      ),
    )
}
