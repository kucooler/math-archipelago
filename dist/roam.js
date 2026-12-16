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
export function canWalk(x,z){
  const u=Math.abs(x)
  if(Math.hypot(x,z)<12.38){
    if(z<-.48&&z>-8.48&&u<4.76){
      // Walk between the open doors into the reading hall.
      if(z<-7.08||u>(z>-2.4?1.29:1.45))return false
    }
    return ![[1.77,.62,.49],[4.62,-1.92,1.7],[6.27,1.68,1.25],[7.19,-3.85,2.05],
      [9.95,-1.33,.54],[9.11,-3.63,.53],[2.71,.91,.52],[4.5,3.51,.52],[2.85,8.61,.52],
      [5,11.41,1.88],[4.01,-7.48,1.38],[6.04,-6.43,.96]].some(([a,b,r])=>inside(u,z,a,b,r))
  }
  const i=area(x,z)
  if(i>=0){
    const [a,b]=ports[i],dx=x-a,dz=z-b
    if(i===0&&inside(dx,dz,0,-2,2.26))return false
    if(i===1&&(inside(dx,dz,0,-1.65,2.22)||inside(dx,dz,-3.3,.84,1.35)||inside(dx,dz,3.72,-1.8,1.35)))return false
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
// The native loader is shared with Three.js. Inline bytes are only used in the offline build.
export async function model(name,signal){
  const inline=globalThis.academyModels?.[name]
  let ab
  if(inline)ab=Uint8Array.from(atob(inline),c=>c.charCodeAt(0)).buffer
  else{
    const res=await fetch('models/'+name+'.glb',{signal})
    if(!res.ok)throw Error('模型读取失败 '+name)
    ab=await res.arrayBuffer()
  }
  return new T.GLTFLoader().parseAsync(ab,'')
}
export function setUp(campus,student,night,style){
  const scene=new T.Scene(),avatar=student.scene
  const camera=new T.PerspectiveCamera(52,1,.052,136)
  const mixer=new T.AnimationMixer(avatar)
  const actions=Object.fromEntries(student.animations.map(clip=>[clip.name,mixer.clipAction(clip)]))
  const sun=new T.DirectionalLight(night?0xffdda7:0xffedd6,night?2.14:2.52)
  sun.position.set(-11,18,8)
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-15,right:15,top:15,bottom:-15,near:.2,far:62})
  sun.shadow.mapSize.set(1024,1024)
  sun.shadow.bias=-.00032
  sun.shadow.normalBias=.023
  const warm=new T.PointLight(0xffbf71,38,9)
  warm.position.set(0,3,-4)
  const sky=new T.HemisphereLight(night?0xbac9ff:0xfff6ec,night?0x977bdc:0xbcccf6,night?1.42:1.82)
  scene.fog=new T.Fog(night?0x7860c0:0xd1f1ff,22,68)
  scene.add(campus.scene,avatar,sun,sun.target,sky,warm)
  const swatches=[null,0x13aa78,0x8254e7,0xd22e4b,0x28cae1]
  campus.scene.traverse(o=>{
    if(o.isMesh){o.receiveShadow=true;o.castShadow=true}
  })
  avatar.traverse(o=>{
    if(!o.isMesh)return
    o.frustumCulled=false
    o.castShadow=true
    if(style&&['Blue','Plum','Violet'].includes(o.material.name))o.material.color.setHex(swatches[style])
  })
  return {scene,camera,avatar,actions,mixer,sun}
}

// Rasterize posed vertices with the map's depth buffer when WebGL2 is unavailable.
function software(ctx,scene){
  const canvas=ctx.canvas
  const projected=new T.Scene(),v=new T.Vector3(),light=new T.Vector3(-.43,.74,.5).normalize()
  const sources=[]
  scene.updateMatrixWorld(true)
  scene.traverse(o=>{
    if(!o.isMesh)return
    const pos=o.geometry.attributes.position, normal=o.geometry.attributes.normal
    const geom=new T.BufferGeometry()
    geom.setIndex(o.geometry.index)
    geom.setAttribute('position',o.isSkinnedMesh?pos.clone():pos)
    const colors=new Float32Array(pos.count*3)
    const c=o.material.color
    for(let i=0;i<pos.count;i++){
      const shade=.54+.67*Math.max(0,v.fromBufferAttribute(normal,i).dot(light))
      colors[i*3]=c.r*shade;colors[i*3+1]=c.g*shade;colors[i*3+2]=c.b*shade+.014
    }
    geom.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    const mesh=new T.Mesh(geom)
    mesh.matrixAutoUpdate=false
    mesh.matrix.copy(o.matrixWorld)
    projected.add(mesh);sources.push([o,mesh])
  })
  let buffer
  return cam=>{
    scene.updateMatrixWorld(true)
    cam.updateMatrixWorld()
    for(const [o,m] of sources){
      if(o.isSkinnedMesh){
        m.matrix.copy(o.matrixWorld)
        const pos=m.geometry.attributes.position
        for(let i=0;i<pos.count;i++){
          o.getVertexPosition(i,v)
          pos.setXYZ(i,v.x,v.y,v.z)
        }
      }else{
        if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere()
        m.visible=cam.position.distanceTo(o.geometry.boundingSphere.center.clone().applyMatrix4(o.matrixWorld))<36+o.geometry.boundingSphere.radius
      }
    }
    if(!buffer||buffer.width!==canvas.width||buffer.height!==canvas.height)buffer=ctx.createImageData(canvas.width,canvas.height)
    raster(projected,cam,canvas.width,canvas.height,buffer.data)
    ctx.putImageData(buffer,0,0)
  }
}

export async function explore({host,renderer,hero,style,signal,ui,location,exitTo}){
  const [campus,student]=await Promise.all([model('Archipelago',signal),model(hero?'Maiqi':'Yize',signal)])
  if(signal.aborted)return
  const {scene,camera,avatar,actions,mixer,sun}=setUp(campus,student,hero,style)
  scene.updateMatrixWorld(true)
  const canvas=host.querySelector('canvas')
  const drawCPU=renderer?null:software(canvas.getContext('2d'),scene)
  const keys=new Set(),stick={x:0,y:0}
  const fingers=new Map()
  let stickId,paused=false,animation,locked=0,previous=0,raf=0,yaw=0,pitch=.235,distance=5.15,where=-99
  const pos=avatar.position
  pos.set(0,.125,7.19)
  avatar.rotation.y=Math.PI
  const aim=new T.Vector3(),dir=new T.Vector3(),ray=new T.Raycaster()
  const pointer=ui.querySelector('.thumb'),knob=pointer.firstElementChild
  const clouds=new T.Group()
  if(renderer){
    renderer.shadowMap.enabled=true
    renderer.shadowMap.type=T.PCFSoftShadowMap
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.45))
    const geo=new T.SphereGeometry(1,12,8)
    const mat=new T.MeshLambertMaterial({color:hero?0xa49be7:0xffffff})
    for(let j=0;j<66;j++){
      const a=j*2.4, r=8+(j*13%34)
      const c=new T.Mesh(geo,mat)
      c.position.set(r*Math.sin(a),-9+3*Math.sin(j*3.1),r*Math.cos(a))
      c.scale.set(4+j%5,3.55,4+j%3);clouds.add(c)
    }
    scene.add(clouds)
  }
  const magic=new T.Group()
  if(renderer){
    const geo=new T.OctahedronGeometry(.058)
    const mat=new T.MeshBasicMaterial({color:0xffdf55})
    for(let i=0;i<20;i++)magic.add(new T.Mesh(geo,mat))
    scene.add(magic)
  }
  function change(name,oneshot=false){
    if(animation===name&&!oneshot)return
    if(animation)actions[animation].fadeOut(.136)
    const a=actions[name]
    animation=name
    a.reset().fadeIn(.136)
    if(oneshot){a.setLoop(T.LoopOnce,1);a.clampWhenFinished=true;locked=a.getClip().duration-.11}
    a.play()
  }
  function gesture(name){if(!locked&&!paused)change(name,true)}
  function listen(el,type,fn,options={}){el.addEventListener(type,fn,{...options,signal})}
  listen(window,'keydown',e=>{
    if(paused||e.repeat)return
    if(e.code==='Space'){e.preventDefault();gesture('Jump')}
    if(e.code==='KeyF')gesture('Cast')
    if(e.code==='KeyE'&&where>=0)exitTo(where)
    keys.add(e.code)
  })
  listen(window,'keyup',e=>keys.delete(e.code))
  function release(){keys.clear();fingers.clear();stickId=null;stick.x=0;stick.y=0;knob.style.transform='none'}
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
    if(renderer)renderer.setSize(w,h,false)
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
    if(paused||document.hidden||now-previous<(renderer?16:45))return
    const dt=Math.min((now-previous)/1000,.1)
    previous=now
    const right=pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft')+stick.x
    const forward=pressed('KeyW','ArrowUp')-pressed('KeyS','ArrowDown')-stick.y
    const length=Math.hypot(right,forward)
    const run=pressed('ShiftLeft','ShiftRight')||Math.hypot(stick.x,stick.y)>.85
    const moving=length>.08&&animation!=='Cast'
    locked=Math.max(0,locked-dt)
    if(!locked)change(moving?(run?'Run':'Walk'):'Idle')
    if(moving){
      const dx=right*Math.cos(yaw)-forward*Math.sin(yaw)
      const dz=-right*Math.sin(yaw)-forward*Math.cos(yaw)
      const speed=(run?4.1:2.26)*dt/Math.max(1,length)
      advance(pos,dx*speed,dz*speed)
      const a=Math.atan2(dx,dz)-avatar.rotation.y
      avatar.rotation.y+=Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*15)
    }
    pos.y=pos.z<-.5&&Math.abs(pos.x)<1.6 ? .121 : Math.hypot(pos.x,pos.z-3.22)<3.93 ? .135 : Math.hypot(pos.x,pos.z)>11 ? .083 : .042
    const next=area(pos.x,pos.z)
    const site=next>=0?next:Math.abs(pos.x)<1.45&&pos.z<1.4&&pos.z>-7.2?4:-1
    if(where!==site){where=site;location(site)}
    mixer.update(dt)
    magic.visible=animation==='Cast'
    if(magic.visible)magic.children.forEach((o,i)=>{
      const a=now*.005+i*2.39
      o.position.set(pos.x+Math.sin(a)*.79,.44+((i*.13+now*.001)%1.65),pos.z+Math.cos(a)*.79)
    })
    aim.copy(pos);aim.y+=1.11
    dir.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
    ray.set(aim,dir);ray.far=distance
    const hit=ray.intersectObject(campus.scene,true)[0]
    const arm=hit?Math.max(.64,hit.distance-.26):distance
    camera.position.copy(aim).addScaledVector(dir,arm)
    avatar.visible=arm>1
    camera.lookAt(aim)
    if(renderer){
      sun.target.position.copy(pos);sun.position.set(-11,18,8).add(pos)
      renderer.render(scene,camera)
    }else drawCPU(camera)
  }
  change('Idle')
  frame(performance.now())
  signal.addEventListener('abort',()=>{
    cancelAnimationFrame(raf);observer.disconnect()
    mixer.stopAllAction();mixer.uncacheRoot(avatar)
    const resources=new Set()
    scene.traverse(o=>{if(o.isMesh){resources.add(o.geometry);resources.add(o.material);if(o.skeleton)resources.add(o.skeleton)}})
    resources.forEach(r=>r.dispose())
    sun.shadow.dispose()
    if(renderer){renderer.shadowMap.enabled=false;renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.75))}
  },{once:true})
  return {gesture,freeze(v){paused=v;release();previous=performance.now()},home(){pos.set(0,.1,7.19);yaw=0;pitch=.235;distance=5.15;avatar.rotation.y=Math.PI}}
}
