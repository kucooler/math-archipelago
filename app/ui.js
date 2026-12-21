import {
  Volume2,
  VolumeX,
  Settings,
  Maximize,
  BookOpen,
  Users,
  ChevronRight,
  CircleHelp,
  Sun,
  Star,
  X,
  House,
  Shirt,
  Map,
  Compass,
  MessageCircleHeart,
  NotebookPen,
  Package,
  Footprints,
  PersonStanding,
  Smile,
  Heart,
  Hand,
  Armchair,
  ArrowLeft,
  ArrowRight,
  Leaf,
  Sprout,
  Apple,
  Waves,
  Music,
  Paintbrush,
  TreePine,
  Store,
  ShoppingBasket,
  Feather,
  Cat,
  Lightbulb,
  Timer,
  UserRound,
  Shield,
  Monitor,
  Calendar,
  Check,
  Lock,
  Plus,
  Send,
  CloudSun,
  MapPin,
  Flame,
  Award,
  LogOut,
  RotateCcw,
  Play,
  Phone,
  Gift,
  Menu,
  SkipForward,
  Flag,
  Eye,
  ArrowUp,
  Volume1,
  Fullscreen,
  Clock,
  KeyRound,
  Copy,
  Sparkles,
  Flower,
  Pencil,
  Trash2,
  ChevronLeft,
  DoorOpen,
  ClipboardList,
  HandHeart,
  Bell,
  TriangleAlert,
  Flower2,
  Move,
  NotebookTabs,
  ChartNoAxesColumn,
  Camera,
  PanelTop,
  Gamepad2,
} from 'lucide'
const lib = {
  Volume2,
  VolumeX,
  Settings,
  Maximize,
  BookOpen,
  Users,
  ChevronRight,
  CircleHelp,
  Sun,
  Star,
  X,
  House,
  Shirt,
  Map,
  Compass,
  MessageCircleHeart,
  NotebookPen,
  Package,
  Footprints,
  PersonStanding,
  Smile,
  Heart,
  Hand,
  Armchair,
  ArrowLeft,
  ArrowRight,
  Leaf,
  Sprout,
  Apple,
  Waves,
  Music,
  Paintbrush,
  TreePine,
  Store,
  ShoppingBasket,
  Feather,
  Cat,
  Lightbulb,
  Timer,
  UserRound,
  Shield,
  Monitor,
  Calendar,
  Check,
  Lock,
  Plus,
  Send,
  CloudSun,
  MapPin,
  Flame,
  Award,
  LogOut,
  RotateCcw,
  Play,
  Phone,
  Gift,
  Menu,
  SkipForward,
  Flag,
  Eye,
  ArrowUp,
  Volume1,
  Fullscreen,
  Clock,
  KeyRound,
  Copy,
  Sparkles,
  Flower,
  Pencil,
  Trash2,
  ChevronLeft,
  DoorOpen,
  ClipboardList,
  HandHeart,
  Bell,
  TriangleAlert,
  Flower2,
  Move,
  NotebookTabs,
  ChartNoAxesColumn,
  Camera,
  PanelTop,
  Gamepad2,
}
export const $ = (s) => document.querySelector(s)
export const esc = (v) =>
  String(v ?? '').replace(
    /[&<>"']/g,
    (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[m],
  )
export function icon(name, size = 20) {
  const list = (lib[name] || lib.Star)[2]
  return (
    '<svg width="' +
    size +
    '" height="' +
    size +
    '" class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    list
      .map(
        ([t, a]) =>
          '<' +
          t +
          ' ' +
          Object.entries(a)
            .map(([k, v]) => k + '="' + v + '"')
            .join(' ') +
          '/>',
      )
      .join('') +
    '</svg>'
  )
}
export function avatar(k) {
  return (
    '<span class="face ' + k + '">' + (['iz', 'mq'].includes(k) ? '' : icon('UserRound')) + '</span>'
  )
}
export function btn(a, title, i = '', css = '', attr = '') {
  return (
    '<button class="btn ' +
    css +
    '" data-a="' +
    a +
    '" ' +
    attr +
    '>' +
    (i ? icon(i, 17) : '') +
    title +
    '</button>'
  )
}
export const card = (content, c = '') => '<article class="card ' + c + '">' + content + '</article>'
export const title = (i, t) => '<h3>' + icon(i) + ' ' + t + '</h3>'
export const options = (map, current) =>
  Object.entries(map)
    .map(
      ([key, label]) =>
        '<option value="' +
        key +
        '" ' +
        (current === key ? 'selected' : '') +
        '>' +
        esc(label) +
        '</option>',
    )
    .join('')
let clock
export function toast(text) {
  const el = $('#toast')
  el.textContent = text
  el.classList.add('up')
  clearTimeout(clock)
  clock = setTimeout(() => el.classList.remove('up'), 2900)
}
export function modal(name, ico, content, cls = '') {
  const el = $('#overlay')
  el.hidden = false
  el.innerHTML =
    '<section role="dialog" aria-modal="true" aria-label="' +
    esc(name) +
    '" class="panel ' +
    cls +
    '"><div class="panelHead">' +
    icon(ico, 24) +
    '<h2>' +
    esc(name) +
    '</h2><button class="close" aria-label="关闭" data-a="close">' +
    icon('X', 22) +
    '</button></div><div class="body">' +
    content +
    '</div></section>'
}
export function close() {
  $('#overlay').hidden = true
  $('#overlay').innerHTML = ''
}
let ac,
  loop,
  on = false
export function note(hz, len = 0.2, amount = 0.09, lag = 0) {
  try {
    ac ??= new AudioContext()
    ac.resume()
    const osc = ac.createOscillator(),
      vol = ac.createGain(),
      t = ac.currentTime + lag
    osc.type = 'sine'
    osc.frequency.value = hz
    vol.gain.setValueAtTime(0.001, t)
    vol.gain.exponentialRampToValueAtTime(amount, t + 0.025)
    vol.gain.exponentialRampToValueAtTime(0.0001, t + len)
    osc.connect(vol)
    vol.connect(ac.destination)
    osc.start(t)
    osc.stop(t + len + 0.05)
  } catch {}
}
export function music(toggle) {
  if (toggle) {
    on = !on
    clearInterval(loop)
    let i = 0
    if (on) {
      const play = () => {
        let h = [392, 494, 587, 740, 659, 587, 494, 0, 440, 587, 659, 880, 740, 587, 494, 440][i]
        if (h && !document.hidden) note(h, 1.3, 0.03)
        if (i % 4 === 0 && !document.hidden) note([196, 165, 147, 165][i / 4], 2, 0.043)
        i = (i + 1) % 16
      }
      play()
      loop = setInterval(play, 430)
    }
  }
  document.querySelectorAll('[data-a=audio]').forEach((e) => {
    e.innerHTML = icon(on ? 'Volume2' : 'VolumeX')
    e.title = on ? '关闭音乐' : '开启音乐'
  })
}
