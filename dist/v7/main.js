import * as T from '../three.min.js'
import {lens} from './lens.js?v=12.1'
import {experience} from './world.js?v=12.1'
import {interfaceFor} from './interface.js?v=12.1'
import {family} from './family.js'

const $=s=>document.querySelector(s)
let storage
try{storage=window.localStorage}catch{}
const budget=family(storage)
const prefs={
  get(id,fallback){
    try{return JSON.parse(storage?.getItem('tiangong-'+id))??fallback}catch{return fallback}
  },
  set(id,value){
    try{storage?.setItem('tiangong-'+id,JSON.stringify(value))}catch{}
  }
}
prefs.lite=prefs.get('lite',navigator.maxTouchPoints>1||navigator.hardwareConcurrency<=4)
const canvas=$('#world')
let stopped=false
function fail(message){
  stopped=true
  $('#loading').hidden=false
  $('#meter').hidden=true
  $('#loadText').textContent=message
  $('#recovery').hidden=false
  $('#retry').onclick=()=>location.reload()
  $('#sheet').close()
}
async function assets(){
  const files=['dawn','cloud','Prince','Princess','Nantian','Tiantai','Yaochi','Lingxiao']
  const gltf=new T.GLTFLoader(),abort=new AbortController()
  const timer=setTimeout(()=>abort.abort(),90000)
  let done=0
  async function load(name){
    const reduced=prefs.lite&&!name.startsWith('Prince')
    const url=name==='dawn'?'dawn.bin':name==='cloud'?'cumulus.webp':(reduced?'lite/':'')+name+'.glb'
    const response=await fetch(new URL(url+"?v=12.1",import.meta.url),{signal:abort.signal})
    if(!response.ok)throw Error(url+' '+response.status)
    let model
    if(name==='dawn')model=new Uint8Array(await response.arrayBuffer())
    else if(name==='cloud'){
      const img=new Image()
      img.src=URL.createObjectURL(await response.blob())
      try{await img.decode();model=new T.Texture(img)}
      finally{URL.revokeObjectURL(img.src)}
    }else model=await gltf.parseAsync(await response.arrayBuffer(),'')
    $('#meter').value=5+78*++done/files.length
    return [name,model]
  }
  try{return Object.fromEntries(await Promise.all(files.map(load)))}
  finally{clearTimeout(timer)}
}
const paint=()=>new Promise(resolve=>requestAnimationFrame(resolve))
async function enter(){
  if(budget.status.blocked){
    $('#loading').hidden=true
    $('#pausePanel').hidden=true
    $('#blocked').hidden=false
    $('#reason').textContent=budget.status.blocked
    $('#sheet').oncancel=e=>e.preventDefault()
    $('#sheet').showModal()
    return
  }
  let renderer
  try{
    renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance'})
  }catch{
    fail('此设备未能启动 WebGL 2，请开启硬件加速或更新浏览器。')
    return
  }
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault()
    fail('画面已中断，请重新加载')
  })
  const data=await assets()
  if(stopped)return
  $('#loadText').textContent='正在点亮云桥与宫灯'
  const game=experience(renderer,data,prefs.lite)
  const film=lens(renderer,prefs.lite)
  let factor=1
  function resize(){
    const w=innerWidth,h=innerHeight
    const ratio=Math.min(devicePixelRatio||1,prefs.lite?1.4:2,Math.sqrt((prefs.lite?1250000:2400000)/(w*h)))
    renderer.setPixelRatio(ratio*factor)
    renderer.setSize(w,h,false)
    game.resize(w,h)
  }
  resize()
  window.addEventListener('resize',resize)
  const ui=interfaceFor(game,budget,prefs)
  game.tick(1/120)
  await paint()
  await film.prepare(game.scene,game.camera)
  $('#meter').value=95
  film.render(game.scene,game.camera,game.focalDistance)
  await paint()
  $('#meter').value=100
  await paint()
  if(stopped)return
  $('#loading').hidden=true
  let last=performance.now(),frames=0,span=0
  function limit(){
    if(budget.advance(0,true).blocked)ui.block()
  }
  window.addEventListener('storage',limit)
  window.addEventListener('pagehide',limit)
  window.addEventListener('pageshow',limit)
  document.addEventListener('visibilitychange',()=>{
    last=performance.now()
    ui.clear()
    limit()
  })
  function loop(now){
    if(stopped)return
    requestAnimationFrame(loop)
    const ms=Math.max(0,now-last)
    last=now
    if(document.hidden||ui.paused||!ms)return
    if(budget.advance(ms).blocked){ui.block();return}
    const [x,z]=ui.axes()
    game.tick(Math.min(ms*.001,.09),x,z)
    ui.refresh()
    film.render(game.scene,game.camera,game.focalDistance)
    span+=ms;frames++
    if(span>2600){
      const fps=frames*1000/span
      const next=fps<29?Math.max(.64,factor-.12):fps>54?Math.min(1,factor+.06):factor
      if(factor!==next){factor=next;resize()}
      frames=span=0
    }
  }
  requestAnimationFrame(loop)
}
enter().catch(error=>{
  console.error(error)
  fail('天宫未能完整加载，请检查网络后重试。')
})
