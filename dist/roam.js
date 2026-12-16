import {gait,turn} from './movement.js'
import {atmosphere,model,performer,placeLighting,poses,releaseScene} from './stage.js'
import {charm,regalia,guide} from './charms.js'
import {social} from './social.js'
export {model}
import * as T from './three.min.js'
import {raster} from './studio.js'

// Coordinates after glTF conversion: Y is up, north is -Z.
export const ports=[[-24,16],[-24,-16],[24,-16],[24,16]]
const radius=Math.hypot(24,16)
const clamp=T.MathUtils.clamp
const inside=(x,z,cx,cz,r)=>Math.hypot(x-cx,z-cz)<r
export function area(x,z){
  return ports.findIndex(([cx,cz])=>inside(x,z,cx,cz,7.1))
}
const obstacles=[[1.76,-.74,.34],[2.28,-.136,.38],[2.72,.47,.36],[9.1,-1.33,.39],[7.27,-1.33,.39],[5.45,-1.33,.39],[4.62,-1.92,1.7],[6.27,1.68,1.25],[7.19,-3.85,2.05],
      [9.95,-1.33,.54],[9.11,-3.63,.53],[2.71,.91,.52],[4.5,3.51,.52],[2.85,8.61,.52],
  [5,11.41,1.88],[4.01,-7.48,1.38],[6.04,-6.43,.96]]
export function canWalk(x,z){
  const u=Math.abs(x)
  if(Math.hypot(x,z)<12.38){
    if(u>2.53&&u<3.71&&z>8.5)return false
    if(z<-.48&&z>-8.48&&u<4.76){
      // Walk between the open doors into the reading hall.
      if(z<-7.08||u>(z>-2.4?1.29:1.45))return false
    }
    return !obstacles.some(([a,b,r])=>inside(u,z,a,b,r))
  }
  const i=area(x,z)
  if(i>=0){
    const [a,b]=ports[i],dx=x-a,dz=z-b
    if(i===0&&(inside(dx,dz,0,-2,2.26)||inside(dx,dz,-3.11,-.42,1.67)))return false
    if(i===1&&(inside(dx,dz,2.218,2.056,.87)||inside(dx,dz,0,-1.65,2.22)||inside(dx,dz,-3.3,.84,1.35)||inside(dx,dz,3.72,-1.8,1.35)))return false
    if(i===2&&inside(dx,dz,0,-1,3.28))return false
    if(i===3&&((Math.abs(dx)<2.91&&Math.abs(dz+1.47)<2.91)||inside(dx,dz,-3.56,1.43,1.59)))return false
    if(Math.hypot(dx,dz)<6.58)return true
  }
  const v=Math.abs(z)
  return Math.abs(u*16-v*24)/radius<1.245&&(u*24+v*16)/radius<22.8
}
export function advance(position,dx,dz){
  const count=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.083))
  for(let i=0;i<count;i++){
    const {x,z}=position,a=dx/count,b=dz/count
    if(canWalk(x+a,z+b)){position.x+=a;position.z+=b;continue}
    if(canWalk(x+a,z))position.x+=a
    else if(canWalk(x,z+b))position.z+=b
  }
}
export function setUp(campus,student,night,style){
  const scene=new T.Scene(),player=performer(student,style)
  const camera=new T.PerspectiveCamera(55,1,.045,135)
  const {sun}=placeLighting(scene,night,true)
  scene.fog=new T.Fog(night?0x8570bd:0xd1efff,21,64)
  scene.add(campus.scene,player.avatar)
  campus.scene.traverse(o=>{
    if(o.isMesh){o.receiveShadow=true;o.castShadow=true}
  })
  return {scene,camera,...player,player,sun}
}
function level(p){
  const ramp=T.MathUtils.smoothstep
  const gate=ramp(-p.z,.3,.67)*(1-ramp(Math.abs(p.x),1.45,1.73))
  const square=1-ramp(Math.hypot(p.x,p.z-3.22),3.74,4.09)
  const bridge=ramp(Math.hypot(p.x,p.z),10.85,11.19)
  return .052+Math.max(.093*gate,.083*square,.031*bridge)
}

// Probe only walls near the camera boom. Testing every decorative triangle
// of the campus each frame made camera control expensive on tablets.
export function cameraArm(aim,dir,distance){
  const base=Math.min(distance,.85)
  for(let t=base;t<=distance;t+=.113){
    const x=Math.abs(aim.x+dir.x*t),z=aim.z+dir.z*t,y=aim.y+dir.y*t
    if(y<.22)return t-.12
    if(z<-.58&&z>-8.34&&y<6.4){
      if(x<4.75&&(z<-7.55||x>1.83||z>-1.59&&y>3.5))return Math.max(.74,t-.19)
    }
    if(y<7&&(inside(x,z,4.62,-1.92,1.51)||inside(x,z,7.19,-3.85,1.9)))return Math.max(.74,t-.21)
    if((z>1.2||x>10)&&Math.hypot(x,z)>21&&!canWalk(aim.x+dir.x*t,z)&&area(aim.x+dir.x*t,z)>=0&&y<4.9)return Math.max(.8,t-.15)
  }
  return distance
}

// Rasterize posed vertices with the map's depth buffer when WebGL2 is unavailable.
function software(ctx,scene){
  const canvas=ctx.canvas
  const projected=new T.Scene(),v=new T.Vector3(),light=new T.Vector3(-.43,.74,.5).normalize()
  const sources=[],base=new T.Vector3(),vertex=new T.Vector3()
  scene.updateMatrixWorld(true)
  scene.traverse(o=>{
    if(!o.isMesh)return
    const pos=o.geometry.attributes.position, normal=o.geometry.attributes.normal
    const geom=new T.BufferGeometry()
    geom.setIndex(o.geometry.index)
    geom.setAttribute('position',o.isSkinnedMesh?pos.clone():pos)
    const colors=new Float32Array(pos.count*3)
    const c=o.material.color,attr=o.geometry.attributes.color
    for(let i=0;i<pos.count;i++){
      const shade=.54+.67*Math.max(0,v.fromBufferAttribute(normal,i).dot(light))
      colors[i*3]=c.r*shade*(attr?attr.getX(i):1)
      colors[i*3+1]=c.g*shade*(attr?attr.getY(i):1)
      colors[i*3+2]=c.b*shade*(attr?attr.getZ(i):1)+.014
    }
    geom.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    const mesh=new T.Mesh(geom)
    mesh.matrixAutoUpdate=false
    mesh.matrix.copy(o.matrixWorld)
    // Cache a skinning transform for each joint. Rigid vertices avoid the
    // generic four-weight path while cloth and expressions keep full blending.
    const quick=o.isSkinnedMesh&&!o.morphTargetInfluences&&o.geometry.attributes.skinWeight
    const bones=quick?o.skeleton.bones.map(()=>new T.Matrix4()):null
    projected.add(mesh);sources.push([o,mesh,bones])
  })
  const view=new T.Matrix4(),frustum=new T.Frustum()
  let buffer
  return cam=>{
    scene.updateMatrixWorld(true)
    cam.updateMatrixWorld()
    frustum.setFromProjectionMatrix(view.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
    for(const [o,m,bones] of sources){
      let root=o
      while(root.visible&&root.parent)root=root.parent
      m.visible=root.visible
      if(!m.visible)continue
      if(o.isSkinnedMesh){
        m.matrix.copy(o.matrixWorld)
        const pos=m.geometry.attributes.position,src=o.geometry.attributes
        if(bones)for(let j=0;j<bones.length;j++){
          bones[j].multiplyMatrices(o.skeleton.bones[j].matrixWorld,o.skeleton.boneInverses[j])
            .multiply(o.bindMatrix).premultiply(o.bindMatrixInverse)
        }
        for(let i=0;i<pos.count;i++){
          if(!bones)o.getVertexPosition(i,v)
          else if(src.skinWeight.getX(i)===1)v.fromBufferAttribute(src.position,i).applyMatrix4(bones[src.skinIndex.getX(i)])
          else{
            base.fromBufferAttribute(src.position,i)
            v.set(0,0,0)
            for(let slot=0;slot<4;slot++){
              const weight=src.skinWeight.getComponent(i,slot)
              if(!weight)continue
              const bone=bones[src.skinIndex.getComponent(i,slot)]
              v.addScaledVector(vertex.copy(base).applyMatrix4(bone),weight)
            }
          }
          pos.setXYZ(i,v.x,v.y,v.z)
        }
      }else{
        m.matrix.copy(o.matrixWorld)
        m.visible=frustum.intersectsObject(o)
      }
    }
    if(!buffer||buffer.width!==canvas.width||buffer.height!==canvas.height)buffer=ctx.createImageData(canvas.width,canvas.height)
    raster(projected,cam,canvas.width,canvas.height,buffer.data)
    ctx.putImageData(buffer,0,0)
  }
}

export async function explore({host,renderer,hero,style,signal,ui,location,exitTo,notify}){
  const [campus,student]=await Promise.all([
    renderer?model('Archipelago',signal):model('Atlas',signal).catch(()=>model('Archipelago',signal)),
    model(hero?'Maiqi':'Yize',signal)])
  if(signal.aborted)return
  const {scene,camera,player,sun}=setUp(campus,student,hero,style)
  const {avatar,mixer}=player
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches||false
  const sky=renderer&&atmosphere(scene)
  const flares=renderer&&charm(scene,player,hero)
  const wisp=renderer&&guide(scene)
  if(renderer)regalia(avatar,hero)(style)
  const rotors=[],balloons=[]
  campus.scene.traverse(o=>{
    if(/^(Windmill.*pivot|Waterwheel)$/i.test(o.name))rotors.push(o)
    if(/^Scouting_balloon_(-?1)$/i.test(o.name))balloons.push([o,o.position.y])
  })
  const globe=campus.scene.getObjectByName('Celestial_orrery')
  scene.updateMatrixWorld(true)
  const canvas=host.querySelector('canvas')
  let drawCPU
  function rebuild(){if(!renderer)drawCPU=software(canvas.getContext('2d'),scene)}
  rebuild()
  const keys=new Set(),stick={x:0,y:0},fingers=new Map()
  let stickId,paused=false,previous=0,raf=0,yaw=0,pitch=.065,distance=4.05,where=-99
  let flyIn=reduced?0:1,portrait=false,focus=0,idle=0,lastPaint=0
  const pos=avatar.position
  let vx=0,vz=0
  pos.set(0,.125,7.19)
  avatar.rotation.y=Math.PI
  const aim=new T.Vector3(),dir=new T.Vector3()
  const pointer=ui.querySelector('.thumb'),knob=pointer.firstElementChild
  const pixelCap=()=>Math.min(1.45,window.devicePixelRatio||1,Math.sqrt(2350000/Math.max(1,host.clientWidth*host.clientHeight)))
  let ratio=pixelCap(),slow=0,fast=0
  if(renderer){
    renderer.shadowMap.enabled=true
    renderer.shadowMap.type=T.PCFSoftShadowMap
    renderer.setPixelRatio(ratio)
  }
  const party=social({scene,player,hero,style,ui,signal,renderer,rebuild,notify,step:advance,gesture,level,walkable:canWalk})
  function gesture(name){
    if(paused||signal.aborted||party.editing||player.locked&&['Cast','Jump'].includes(player.name))return
    const pose=poses.some(([id])=>name===id)
    if(pose)avatar.rotation.y=yaw
    if(!reduced)portrait=pose
    player.play(name,true);party.act(name)
  }
  function listen(el,type,fn,options={}){el.addEventListener(type,fn,{...options,signal})}
  listen(window,'keydown',e=>{
    if(paused||party.editing||e.repeat||e.target?.tagName==='INPUT')return
    if(/^Digit[1-8]$/.test(e.code))gesture(poses[Number(e.code.slice(5))-1][0])
    if(e.code==='Space'){e.preventDefault();gesture('Jump')}
    if(e.code==='KeyF')gesture('Cast')
    if(e.code==='KeyE'&&where>=0)exitTo(where)
    keys.add(e.code)
  })
  listen(window,'keyup',e=>keys.delete(e.code))
  function release(){vx=vz=0;keys.clear();fingers.clear();stickId=null;stick.x=0;stick.y=0;knob.style.transform='none'}
  listen(window,'blur',release)
  listen(pointer,'pointerdown',e=>{
    pointer.setPointerCapture(e.pointerId);stickId=e.pointerId;steer(e)
  })
  function steer(e){
    if(e.pointerId!==stickId)return
    const r=pointer.getBoundingClientRect(),limit=r.width*.35
    const x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2
    const len=Math.max(limit,Math.hypot(x,y))
    stick.x=x/len;stick.y=y/len
    knob.style.transform='translate('+stick.x*limit+'px,'+stick.y*limit+'px)'
  }
  listen(pointer,'pointermove',steer)
  listen(pointer,'lostpointercapture',()=>{stickId=null;stick.x=stick.y=0;knob.style.transform='none'})
  listen(ui,'pointerdown',e=>{
    if(e.target!==ui)return
    if(party.close())return
    ui.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  })
  listen(ui,'pointermove',e=>{
    const drag=fingers.get(e.pointerId)
    if(!drag)return
    const other=[...fingers.values()].find(p=>p!==drag)
    if(other){
      const old=Math.hypot(drag.x-other.x,drag.y-other.y)
      const current=Math.hypot(e.clientX-other.x,e.clientY-other.y)
      if(current>5&&old>5)distance=clamp(distance*old/current,2.2,8.2)
    }else{
      yaw-=(e.clientX-drag.x)*.007
      pitch=clamp(pitch+(e.clientY-drag.y)*.005,-.055,.91)
    }
    drag.x=e.clientX;drag.y=e.clientY
  })
  listen(ui,'lostpointercapture',e=>fingers.delete(e.pointerId))
  listen(ui,'wheel',e=>{e.preventDefault();distance=clamp(distance+e.deltaY*.006,2.2,8.2)},{passive:false})
  function resize(){
    const w=host.clientWidth,h=host.clientHeight
    if(!w||!h)return
    camera.aspect=w/h;camera.updateProjectionMatrix()
    if(renderer){
      if(ratio>pixelCap()){ratio=pixelCap();renderer.setPixelRatio(ratio)}
      renderer.setSize(w,h,false)
    }
    else{
      const ratio=Math.min(1,Math.sqrt(490000/(w*h)))
      canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
    }
  }
  const observer=new ResizeObserver(resize);observer.observe(host)
  resize()
  const pressed=(...codes)=>codes.some(k=>keys.has(k))?1:0
  function frame(now){
    if(signal.aborted)return
    raf=requestAnimationFrame(frame)
    if(paused||document.hidden||now-previous<(renderer?8:40))return
    const gap=now-previous,dt=Math.min(gap/1000,.1)
    if(renderer&&gap<170&&gap>0){
      slow=gap>35?slow+1:Math.max(0,slow-.54)
      fast=gap<21?fast+1:0
      if(slow>18){
        slow=0
        if(ratio>.88){ratio=Math.max(.86,ratio*.81);renderer.setPixelRatio(ratio)}
        else renderer.shadowMap.enabled=false
      }else if(fast>200&&ratio<pixelCap()){
        ratio=Math.min(pixelCap(),ratio+.1);renderer.setPixelRatio(ratio);fast=0
      }
    }
    previous=now
    const right=pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft')+stick.x
    const forward=pressed('KeyW','ArrowUp')-pressed('KeyS','ArrowDown')-stick.y
    const length=Math.hypot(right,forward)
    const run=pressed('ShiftLeft','ShiftRight')||Math.hypot(stick.x,stick.y)>.85
    const moving=length>.08&&!party.editing&&player.name!=='Cast'
    if(moving&&player.locked&&player.name!=='Jump')player.play('Walk')
    if(moving||!player.locked)portrait=false
    const target=portrait?(['Wink','Wonder','Smile','Think'].includes(player.name)?1:.39):0
    focus+=(target-focus)*(1-Math.exp(-8*dt))
    const oldX=pos.x,oldZ=pos.z
    const speed=moving?(run?4.1:1.66)/Math.max(1,length):0
    const dx=(right*Math.cos(yaw)-forward*Math.sin(yaw))*speed
    const dz=(-right*Math.sin(yaw)-forward*Math.cos(yaw))*speed
    const f=1-Math.exp(-(moving?18:26)*dt)
    vx+=(dx-vx)*f;vz+=(dz-vz)*f
    if((player.locked&&player.name!=='Jump')||party.editing||Math.hypot(vx,vz)<.015)vx=vz=0
    if(vx||vz){
      advance(pos,vx*dt,vz*dt)
      avatar.rotation.y=turn(avatar.rotation.y,Math.atan2(vx,vz),dt,18)
    }
    const velocity=Math.hypot(pos.x-oldX,pos.z-oldZ)/dt
    pos.y=level(pos)
    const next=area(pos.x,pos.z)
    const site=next>=0?next:Math.abs(pos.x)<1.45&&pos.z<1.4&&pos.z>-7.2?4:-1
    if(where!==site){where=site;location(site)}
    player.tick(dt,gait(velocity,player.name),velocity)
    const duo=party.tick(now,dt)
    if(renderer){
      sky(reduced?0:now,hero)
      flares(now,duo)
      wisp(reduced?0:now,pos)
    }
    if(!reduced){
      if(globe)globe.rotation.y=now*.00057
      for(const rotor of rotors)rotor.rotation.z=now*.00074
      for(const [b,h] of balloons)b.position.y=h+.5*Math.sin(now*.00082+h)
    }
    aim.copy(pos)
    const normalHeight=hero?1.15:1.055
    aim.y+=normalHeight+focus*(hero?.15:.085)
    flyIn=Math.max(0,flyIn-dt*(moving||dragging()||portrait?2.9:.35))
    const reveal=flyIn*flyIn*(3-2*flyIn)
    aim.y+=2.18*reveal
    const tilt=pitch*(1-focus)+focus*.065-.17*reveal
    dir.set(Math.sin(yaw)*Math.cos(tilt),Math.sin(tilt),Math.cos(yaw)*Math.cos(tilt))
    const boom=distance*(1-focus)+focus*1.34+reveal*3.5
    const arm=cameraArm(aim,dir,boom)
    camera.position.copy(aim).addScaledVector(dir,arm)
    avatar.visible=arm>.8||portrait
    camera.lookAt(aim)
    if(renderer){
      sun.target.position.copy(pos);sun.position.set(-11,18,8).add(pos)
      renderer.render(scene,camera)
    }else{
      idle=moving||player.locked||party.moving||dragging()||portrait?0:idle+dt
      if(idle<.33||now-lastPaint>120){drawCPU(camera);lastPaint=now}
    }
  }
  function dragging(){return fingers.size>0}
  frame(performance.now())
  signal.addEventListener('abort',()=>{
    cancelAnimationFrame(raf);observer.disconnect()
    mixer.stopAllAction();mixer.uncacheRoot(avatar)
    releaseScene(scene)
    if(renderer){renderer.shadowMap.enabled=false;renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.75))}
  },{once:true})
  return {gesture,close:party.close,freeze(v){paused=v;release();previous=performance.now()},home(){vx=vz=0;pos.set(0,.1,7.19);yaw=0;pitch=.065;distance=4.05;avatar.rotation.y=Math.PI;flyIn=reduced?0:1}}
}
