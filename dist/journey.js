import {improveMap,improveRoom} from './gallery.js'
import {releaseScene} from './stage.js'
import * as T from './three.min.js'
import {xyz,group,raster} from './studio.js'
import {land,blades,bridge,cloud,balloon} from './landmarks.js'
import {hero,hall} from './wardrobe.js'

const clamp=T.MathUtils.clamp
const pitch=.303, fov=35, frustum=2*Math.tan(fov*Math.PI/360), distance=14/frustum
const defaultPose=()=>({pivot:xyz(),radius:distance,yaw:0,pitch})
export function aim(camera,{pivot,radius,yaw,pitch}){
  camera.position.setFromSphericalCoords(radius,Math.PI/2-pitch,yaw).add(pivot)
  camera.lookAt(pivot)
  camera.updateMatrixWorld(true)
}
function release(root){
  const meshes=new Set()
  root.traverse(o=>{if(o.geometry)meshes.add(o.geometry)})
  meshes.forEach(m=>m.dispose())
  root.clear()
}
export function islands(night=false){
  const scene=new T.Scene()
  const sites=Array.from({length:5},(_,id)=>{
    const root=group(scene),model=land(id,night)
    model.userData.site=id
    root.add(model)
    return {root,model,id,anchor:xyz()}
  })
  const wheel=blades(night)
  wheel.rotation.z=Math.PI*.19
  sites[0].root.add(wheel)
  const backdrop=group(scene),paths=group(backdrop)
  const clouds=[],puff=cloud(night)
  const air=balloon(night)
  backdrop.add(air)
  for(let i=0;i<24;i++){
    const c=puff.clone()
    backdrop.add(c)
    clouds.push(c)
  }
  function layout(aspect){
    const tall=aspect<1.15
    function locate(x,y,d){
      const h=frustum*d
      return xyz((x-.5)*h*aspect,(.5-y)*h,distance-d).applyAxisAngle(xyz(1,0,0),-pitch)
    }
    const table=tall?
      [[.248,.729],[.238,.303],[.765,.303],[.753,.729],[.50,.516]]:
      [[.213,.717],[.175,.338],[.822,.332],[.793,.716],[.5,.54]]
    for(const {id,root,anchor} of sites){
      const center=id===4, rear=id===1||id===2
      const depth=distance+(center?0:rear?4:-2.8)
      const radius=center?(tall?Math.min(.179,.304*aspect):Math.min(.233,.161*aspect)):
        (tall?Math.min(.124,.203*aspect):Math.min(.16,.105*aspect))
      root.position.copy(locate(...table[id],depth))
      root.scale.setScalar(radius*frustum*depth/3)
      root.rotation.y=[.18,.22,-.08,-.26,0][id]
      anchor.copy(root.position).add(xyz(0,center?-.86:-1.02,1.12).multiplyScalar(root.scale.x))
    }
    release(paths)
    const castle=sites[4].root
    for(const {root} of sites.slice(0,4)){
      const line=root.position.clone().sub(castle.position)
      line.y=0;line.normalize()
      const start=castle.position.clone().addScaledVector(line,castle.scale.x*2.73)
      const end=root.position.clone().addScaledVector(line,-root.scale.x*2.73)
      if(end.clone().sub(start).dot(line)>.17)paths.add(bridge(start,end,night))
    }
    clouds.forEach((c,i)=>{
      const x=i<10?i/8-.055:i%2?.003+Math.sin(i*13)*.074:1+Math.cos(i*3)*.077
      const y=i<10?.99+Math.sin(i*72)*.048:.18+(i-10)/16
      c.position.copy(locate(x,y,distance+9+.4*i))
      c.scale.setScalar((tall?.95:1.45)*(.87+.43*Math.sin(i*18)))
    })
    air.position.copy(locate(tall?.13:.327,tall?.163:.192,distance+2))
    air.scale.setScalar(tall?.7:1.16)
    air.userData.y=air.position.y
  }
  return {scene,sites,wheel,backdrop,air,layout}
}
export function room(kid,look){
  const scene=new T.Scene()
  const shell=hall(!!kid)
  const actor=hero(kid,look)
  scene.add(shell,actor)
  return {scene,shell,actor}
}
export function createJourney(host,renderer){
  const canvas=renderer?.domElement||document.createElement('canvas')
  const ctx=renderer?null:canvas.getContext('2d')
  const inert={visit(){},setActive(){},control(){},reset(){}}
  if(!renderer&&!ctx)return inert
  if(ctx)host.append(canvas)
  const camera=new T.PerspectiveCamera(fov,1,.065,130)
  const ray=new T.Raycaster(), cursor=new T.Vector2()
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches
  let outdoor,indoor,landId=-1,kid=-1,look=-1,visible=true
  let w=0,h=0,pose=defaultPose(),move=null,inside=false,dirty=true,zoom=1,reference=distance
  let touched=false,drag=false,hover=false,buffer,prevTime=0,spin=0
  const pointers=new Map()
  function desired(id){
    if(id===-1)return defaultPose()
    if(id===4&&inside){
      return {pivot:xyz(0,1.68,0),radius:7.36,yaw:0,pitch:.104}
    }
    const {root}=outdoor.sites[id]
    const extent=id===4?8.7:9.3
    const radius=extent*root.scale.x/(frustum*Math.min(1,camera.aspect*1.19))
    const pivot=root.position.clone()
    pivot.y+=root.scale.x*(id===4?.89:-.18)
    return {pivot,radius,yaw:0,pitch:.294}
  }
  function destination(target,duration=610,done){
    reference=target.radius;zoom=1
    const shortest=pose.yaw%(Math.PI*2)
    pose.yaw=shortest>Math.PI?shortest-Math.PI*2:shortest<-Math.PI?shortest+Math.PI*2:shortest
    if(reduced||!visible){
      pose=target;move=null;done?.()
    }else move={start:performance.now(),duration,source:pose,target,done}
    dirty=true
  }
  function present(){
    outdoor.backdrop.visible=landId<0||!!move
    for(const {root,id} of outdoor.sites)root.visible=landId<0||landId===id||!!move
    host.classList.toggle('indoors',inside)
  }
  function resize(){
    w=host.clientWidth;h=host.clientHeight
    if(!w||!h)return
    if(renderer)renderer.setSize(w,h,false)
    else{
      const scale=Math.min(1.5,Math.sqrt(1300000/(w*h)))
      canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale)
      buffer=ctx.createImageData(canvas.width,canvas.height)
    }
    camera.aspect=w/h
    camera.updateProjectionMatrix()
    if(outdoor){
      outdoor.layout(camera.aspect);outdoor.align?.()
      if(landId===4)inside=true
      const target=desired(landId)
      reference=target.radius
      pose={...target,radius:target.radius*zoom,yaw:pose.yaw,pitch:pose.pitch}
      move=null;present()
    }
    dirty=true
  }
  new ResizeObserver(resize).observe(host)
  resize()
  function visit(id,child,style){
    const replace=kid!==child
    if(replace){
      if(outdoor)releaseScene(outdoor.scene)
      if(indoor)releaseScene(indoor.scene)
      indoor=null
      kid=child
      outdoor=islands(!!kid)
      const current=outdoor
      improveMap(current,kid,!!renderer,()=>dirty=true,()=>outdoor===current).catch(e=>console.warn('Atlas unavailable',e.message))
      outdoor.layout(camera.aspect);outdoor.align?.()
      pose=defaultPose()
      touched=false
    }
    if(id===4){
      if(!indoor){
        indoor=room(kid,style);indoor.style=style
        const current=indoor
        if(renderer)improveRoom(current,kid,()=>dirty=true,()=>indoor===current).catch(e=>console.warn('Portrait unavailable',e.message))
      }
      else if(look!==style){
        indoor.style=style
        if(indoor.choose)indoor.choose(style)
        else{
        indoor.scene.remove(indoor.actor)
        indoor.actor.geometry.dispose()
        indoor.actor=hero(kid,style)
        indoor.scene.add(indoor.actor)
        }
      }
      look=style
    }
    if(!replace&&id===landId){dirty=true;return}
    const wasInside=inside
    landId=id;inside=false;move=null;spin=0
    if(id===4){
      const target=desired(4)
      target.radius*=.53
      destination(target,640,()=>{
        inside=true
        pose=desired(4);reference=pose.radius
        present();dirty=true
      })
    }else if(wasInside||replace){
      pose=desired(id);reference=pose.radius;zoom=1
    }else destination(desired(id),590,present)
    present();dirty=true
  }
  function control(action,amount){
    if(landId===4&&!inside)return
    if(action==='center'){
      destination(desired(landId),350,present)
      return
    }
    if(move){
      pose=move.target;move=null;present()
    }
    if(action==='zoom'){
      zoom=clamp(zoom*amount,inside?.46:landId<0?.71:.55,inside?1.035:landId<0?1.26:1.65)
      pose.radius=zoom*reference
    }else if(action==='rotate')pose.yaw+=amount
    else if(action==='tilt')pose.pitch=clamp(pose.pitch+amount,inside?.025:landId<0?.09:-.16,inside?.52:1.23)
    dirty=true
  }
  function hit(x,y){
    if(landId!==-1||!outdoor||move)return -1
    const rect=canvas.getBoundingClientRect()
    cursor.set((x-rect.left)/w*2-1,1-(y-rect.top)/h*2)
    ray.setFromCamera(cursor,camera)
    const found=ray.intersectObjects(outdoor.sites.map(s=>s.model),false)[0]
    return found?.object.userData.site??-1
  }
  function spread(){
    const [a,b]=pointers.values()
    return b?Math.hypot(a.x-b.x,a.y-b.y):0
  }
  canvas.style.touchAction='none'
  canvas.addEventListener('pointerdown',e=>{
    if(!visible||e.button!==0)return
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,ox:e.clientX,oy:e.clientY})
    drag=pointers.size>1;touched=true
    canvas.style.cursor='grabbing'
  })
  canvas.addEventListener('pointermove',e=>{
    if(!visible)return
    const p=pointers.get(e.pointerId)
    if(!p){
      if(!hover){
        hover=true
        requestAnimationFrame(()=>{hover=false;canvas.style.cursor=hit(e.clientX,e.clientY)>=0?'pointer':'grab'})
      }
      return
    }
    const before=spread(),dx=e.clientX-p.x,dy=e.clientY-p.y
    p.x=e.clientX;p.y=e.clientY
    if(before&&spread())control('zoom',before/spread())
    else if(drag||Math.hypot(p.x-p.ox,p.y-p.oy)>5){
      drag=true
      control('rotate',-dx*5.3/w)
      control('tilt',dy*2.8/h)
    }
  })
  function lift(e){
    if(!pointers.has(e.pointerId))return
    pointers.delete(e.pointerId)
    if(!drag&&e.type==='pointerup'){
      const id=hit(e.clientX,e.clientY)
      if(id>=0)document.querySelector('[data-act="visit"][data-n="'+id+'"]')?.click()
    }
    if(!pointers.size){drag=false;touched=false;canvas.style.cursor='grab'}
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,lift)
  canvas.addEventListener('wheel',e=>{
    if(!visible)return
    e.preventDefault()
    control('zoom',Math.exp(clamp(e.deltaY,-140,140)*.00165))
  },{passive:false})
  const point=xyz()
  function labels(){
    if(landId!==-1)return
    for(const el of document.querySelectorAll('#spots [data-act=visit]')){
      const target=outdoor.sites[+el.dataset.n]
      point.copy(target.anchor).project(camera)
      el.style.left=(point.x+1)*50+'%'
      el.style.top=(1-point.y)*50+'%'
      el.hidden=point.z>=1||Math.abs(point.x)>1.12||Math.abs(point.y)>.9
    }
  }
  function frame(t){
    requestAnimationFrame(frame)
    if(!visible||document.hidden||!outdoor||!w||!h)return
    const animate=renderer&&!reduced&&!document.querySelector('dialog[open]')
    if(!dirty&&!move&&(!animate||document.hidden))return
    if(t-prevTime<(renderer?24:35))return
    const dt=Math.min(65,t-prevTime)
    prevTime=t
    if(move){
      dirty=true
      const {source,target,start,duration,done}=move
      const f=clamp((t-start)/duration,0,1),u=f*f*(3-2*f)
      pose={pivot:source.pivot.clone().lerp(target.pivot,u)}
      for(const name of ['radius','yaw','pitch'])pose[name]=T.MathUtils.lerp(source[name],target[name],u)
      if(f>=1){move=null;done?.()}
    }
    if(animate&&!touched){
      spin+=dt*.001
      outdoor.wheel.rotation.z=.59+spin*.53
      outdoor.air.position.y=outdoor.air.userData.y+Math.sin(spin*1.2)*.13
      if(inside){
        indoor.actor.rotation.y=Math.sin(spin*1.45)*.077
        indoor.actor.scale.y=1+Math.sin(spin*2.8)*.007
      }
    }
    outdoor.sky?.(reduced?0:t,kid)
    if(outdoor.light)outdoor.light.position.copy(outdoor.sites[4].root.position).add(xyz(0,.83,-.77))
    if(animate&&outdoor.rotor)outdoor.rotor.rotation.z=spin*.53
    if(animate&&outdoor.brass)outdoor.brass.rotation.y=spin*.55
    if(inside){
      if(indoor.player)indoor.player.tick(reduced?0:dt*.001)
      const slim=w<730||w/h<1.12
      camera.fov=slim?45:41
      camera.setViewOffset(w,h,slim?0:w*.14,slim?h*.094:-h*.022,w,h)
    }else if(camera.view?.enabled){
      camera.fov=fov
      camera.clearViewOffset()
    }
    aim(camera,pose)
    const scene=inside?indoor.scene:outdoor.scene
    if(inside&&indoor.player){
      // Orbit the student even where bookshelves would occlude a rear view.
      indoor.player.avatar.rotation.y=-pose.yaw
      aim(camera,{...pose,yaw:0})
    }
    if(dirty||move)labels()
    if(renderer)renderer.render(scene,camera)
    else{raster(scene,camera,canvas.width,canvas.height,buffer.data);ctx.putImageData(buffer,0,0)}
    dirty=false
  }
  requestAnimationFrame(frame)
  return {visit,control,setActive(value){
    visible=value
    if(value){dirty=true;if(renderer)renderer.setSize(w,h,false);else if(ctx)resize()}
    else if(ctx)ctx.clearRect(0,0,canvas.width,canvas.height)
  }}
}
