import {improveMap,improveRoom} from './gallery.js'
import {software} from './software.js'
import {releaseScene,warmRoom} from './stage.js'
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
export function islands(night=false,lite=false){
  const scene=new T.Scene()
  const sites=Array.from({length:5},(_,id)=>{
    // A hidden picking volume is enough. Never construct a low-detail
    // landmark in the normal path, even temporarily.
    const root=group(scene),model=lite?land(id,night):new T.Mesh(new T.CylinderGeometry(2.66,3.02,5.5,12))
    if(!lite){model.position.y=.27;model.visible=false}
    model.userData.site=id
    root.add(model)
    return {root,model,id,anchor:xyz()}
  })
  const wheel=lite?blades(night):new T.Group()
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
    if(lite)for(const {root} of sites.slice(0,4)){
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
  const curtain=document.getElementById('arrival')
  const nav=document.getElementById('map')
  if(!renderer&&!ctx){curtain?.classList.add('done');return inert}
  if(ctx)host.append(canvas)
  const camera=new T.PerspectiveCamera(fov,1,.065,130)
  const ray=new T.Raycaster(), cursor=new T.Vector2()
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches
  let outdoor,indoor,landId=-1,kid=-1,look=-1,visible=true
  let w=0,h=0,pose=defaultPose(),move=null,inside=false,dirty=true,zoom=1,reference=distance
  let touched=false,drag=false,hover=false,buffer,prevTime=0,spin=0
  const pointers=new Map()
  let waiting=false,portrait=false,samplePose=false
  function reveal(){
    if(!waiting)return
    waiting=false
    curtain?.classList.add('done')
    if(nav)nav.inert=false
    host.setAttribute('aria-busy','false')
  }
  function loading(view){
    const castle=view===indoor
    if(!visible||!(castle?inside:!inside))return
    waiting=true
    host.setAttribute('aria-busy','true')
    if(nav)nav.inert=true
    if(!curtain)return
    curtain.classList.remove('done')
    curtain.querySelector('p').textContent=view.failed?'没有加载成功，再试一次吧':castle?'正在打开魔法衣橱…':'正在加载星趣群岛…'
    curtain.querySelector('.loadOptions').hidden=!view.failed
  }
  function ready(view){
    view.ready=true;dirty=true
    if(view===indoor&&inside)present()
  }
  function failed(view,error){
    if(view!==outdoor&&view!==indoor)return
    view.failed=true
    console.warn('Scene unavailable',error.message)
    loading(view)
  }
  function loadMap(lite=false){
    if(outdoor)releaseScene(outdoor.scene)
    const view=outdoor=islands(!!kid,lite)
    view.layout(camera.aspect)
    if(lite){ready(view);return}
    loading(view)
    improveMap(view,kid,!!renderer,()=>{
      view.align?.()
      ready(view)
    },()=>outdoor===view).catch(e=>failed(view,e))
  }
  function loadRoom(lite=false){
    if(indoor)releaseScene(indoor.scene)
    const view=indoor=lite?room(kid,look):{scene:new T.Scene()}
    view.style=look
    if(lite){ready(view);return}
    loading(view)
    improveRoom(view,kid,()=>{
      if(ctx)view.repaint=()=>{view.draw=software(ctx,view.scene)}
      view.repaint?.()
      ready(view)
    },()=>indoor===view).catch(e=>failed(view,e))
  }
  function retry(lite){
    if(inside)loadRoom(lite)
    else loadMap(lite)
    present()
  }
  document.getElementById('retryScene')?.addEventListener('click',()=>retry(false))
  document.getElementById('liteScene')?.addEventListener('click',()=>retry(true))
  function desired(id){
    if(id===-1)return defaultPose()
    if(id===4&&inside){
      if(portrait)return {pivot:xyz(0,kid?2.73:2.65,0),radius:2.54/Math.min(1,camera.aspect*1.55),yaw:0,pitch:.025}
      return {pivot:xyz(0,1.68,0),radius:7.36/Math.min(1,camera.aspect*1.39),yaw:0,pitch:.104}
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
    host.classList.toggle('hasPortrait',inside&&!!indoor.player)
    if(inside&&!indoor.ready)loading(indoor)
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
    if(id!==landId||replace)portrait=samplePose=false
    if(replace){
      if(indoor)releaseScene(indoor.scene)
      indoor=null;inside=false
      kid=child
      loadMap()
      pose=defaultPose()
      touched=false
    }
    if(id===4){
      const changed=look!==style
      look=style
      if(!indoor)loadRoom()
      else if(changed){
        if(portrait)control('portrait','')
        indoor.style=style
        if(indoor.choose)indoor.choose(style)
        else if(indoor.actor){
          indoor.scene.remove(indoor.actor)
          indoor.actor.geometry.dispose()
          indoor.actor=hero(kid,style)
          indoor.scene.add(indoor.actor)
        }
      }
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
    if(action==='portrait'){
      if(!indoor?.player||!inside)return
      portrait=!!amount
      samplePose=true
      if(portrait)indoor.player.play(amount,true)
      else indoor.player.play('Idle')
      destination(desired(4),330,present)
      return
    }
    if(action==='center'){
      destination(desired(landId),350,present)
      return
    }
    if(move){
      pose=move.target;move=null;present()
    }
    if(action==='zoom'){
      zoom=clamp(zoom*amount,portrait?.68:inside?.46:landId<0?.71:.55,inside?1.035:landId<0?1.26:1.65)
      pose.radius=zoom*reference
    }else if(action==='rotate')pose.yaw+=amount
    else if(action==='tilt')pose.pitch=clamp(pose.pitch+amount,inside?.025:landId<0?.09:-.16,inside?.52:1.23)
    dirty=true
  }
  function hit(x,y){
    if(landId!==-1||!outdoor||move||waiting)return -1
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
    if(!visible||waiting||e.button!==0)return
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
    if(!inside&&!outdoor.ready||inside&&!indoor.ready)return
    const animate=(renderer||inside&&indoor.player)&&!reduced&&!document.querySelector('dialog[open]')
    if(!dirty&&!move&&(!animate||document.hidden))return
    const interval=renderer?24:!dirty&&!move&&!indoor?.player?.locked?110:35
    if(t-prevTime<interval)return
    const dt=Math.min(renderer?65:120,t-prevTime)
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
      if(inside&&indoor.actor){
        indoor.actor.rotation.y=Math.sin(spin*1.45)*.077
        indoor.actor.scale.y=1+Math.sin(spin*2.8)*.007
      }
    }
    outdoor.sky?.(reduced?0:t,kid)
    if(outdoor.light)outdoor.light.position.copy(outdoor.sites[4].root.position).add(xyz(0,.83,-.77))
    if(animate&&outdoor.rotor)outdoor.rotor.rotation.z=spin*.53
    if(animate&&outdoor.brass)outdoor.brass.rotation.y=spin*.55
    if(inside){
      if(!indoor.ready)return
      if(indoor.player)indoor.player.tick(reduced?(samplePose?.51:0):dt*.001)
      samplePose=false
      const slim=w<=730||w/h<=1.15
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
    else if(inside&&indoor.draw)indoor.draw(camera)
    else{raster(scene,camera,canvas.width,canvas.height,buffer.data);ctx.putImageData(buffer,0,0)}
    if(!inside&&!outdoor.warmed&&outdoor.detail){
      outdoor.warmed=true
      warmRoom(kid)
    }
    reveal()
    dirty=false
  }
  requestAnimationFrame(frame)
  return {visit,control,setActive(value){
    visible=value
    if(value){
      dirty=true
      if(renderer)renderer.setSize(w,h,false);else if(ctx)resize()
      const view=inside?indoor:outdoor
      if(view&&!view.ready)loading(view)
    }else{
      reveal()
      if(ctx)ctx.clearRect(0,0,canvas.width,canvas.height)
    }
  }}
}
