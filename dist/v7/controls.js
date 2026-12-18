import {clamp} from './path.js'

export function controls(element,stick,callbacks){
  const keys=new Set(),fingers=new Map()
  let pointer=null,axisX=0,axisY=0,tap=null
  function clear(){
    pointer=tap=null
    keys.clear()
    fingers.clear()
    axisX=axisY=0
    stick.lastElementChild.style.transform=''
  }
  function drag(e){
    if(e.pointerId!==pointer)return
    const rect=stick.getBoundingClientRect()
    const x=e.clientX-rect.left-rect.width*.5,y=e.clientY-rect.top-rect.height*.5
    const range=Math.max(rect.width*.39,Math.hypot(x,y))
    axisX=x/range;axisY=y/range
    stick.lastElementChild.style.transform='translate('+axisX*66+'%,'+axisY*66+'%)'
  }
  function release(e){
    if(e.pointerId!==pointer)return
    pointer=null
    axisX=axisY=0
    stick.lastElementChild.style.transform=''
  }
  stick.onpointerdown=e=>{
    if(pointer!==null)return
    stick.setPointerCapture(e.pointerId);pointer=e.pointerId;drag(e)
  }
  stick.onpointermove=drag
  stick.onlostpointercapture=stick.onpointerup=stick.onpointercancel=release
  element.onpointerdown=e=>{
    if(e.button!==0||fingers.size>=2)return
    callbacks.dismiss()
    element.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId,e)
    tap=fingers.size===1?e:null
  }
  const distance=()=>{
    const [a,b]=fingers.values()
    return Math.max(10,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))
  }
  element.onpointermove=e=>{
    const prev=fingers.get(e.pointerId)
    if(!prev)return
    if(tap&&Math.hypot(tap.clientX-e.clientX,tap.clientY-e.clientY)>8)tap=null
    if(fingers.size===2){
      const before=distance()
      fingers.set(e.pointerId,e)
      callbacks.look(0,0,clamp(before/distance(),.8,1.25))
    }else{
      const k=3.45/Math.max(460,Math.min(innerHeight,innerWidth))
      callbacks.look((e.clientX-prev.clientX)*k,(e.clientY-prev.clientY)*k)
      fingers.set(e.pointerId,e)
    }
  }
  element.onpointerup=e=>{
    if(tap?.pointerId===e.pointerId)callbacks.tap(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2)
    fingers.delete(e.pointerId)
    tap=null
  }
  element.onlostpointercapture=element.onpointercancel=e=>{tap=null;fingers.delete(e.pointerId)}
  element.addEventListener('wheel',e=>{
    e.preventDefault()
    callbacks.look(0,0,Math.exp(clamp(e.deltaY*.001,-.22,.22)))
  },{passive:false})
  const arrows=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight']
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]'))return
    if(arrows.includes(e.code)){
      e.preventDefault();keys.add(e.code)
    }else if(!e.repeat&&callbacks.shortcut(e.code))e.preventDefault()
  })
  window.addEventListener('keyup',e=>keys.delete(e.code))
  window.addEventListener('blur',clear)
  function axes(){
    const down=(k,d)=>Number(keys.has(k)||keys.has(d))
    const x=down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')
    const z=down('KeyS','ArrowDown')-down('KeyW','ArrowUp')
    if(x||z){
      const k=(down('ShiftLeft','ShiftRight')?4.15:1.88)/Math.hypot(x,z)
      return [x*k,z*k]
    }
    const length=Math.hypot(axisX,axisY)
    if(length<.08)return [0,0]
    const k=(Math.min(.7,length)*2.65+Math.max(0,length-.7)*7.65)/length
    return [axisX*k,axisY*k]
  }
  return {axes,clear}
}
