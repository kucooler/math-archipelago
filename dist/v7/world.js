import * as T from '../three.min.js'
import {garden} from './scene.js'
import {twins} from './royals.js'
import {clamp,boom,location} from './path.js'

const V=T.Vector3,blend=(rate,dt)=>1-Math.exp(-rate*dt)
const sweep=points=>new T.CatmullRomCurve3(points.map(p=>new V(...p)))
const motion=sweep([[-23,7.1,29],[-14,8.3,30],[-5,12.2,25],[2,15.2,17],
  [6,13.7,12],[7,10.4,23],[2,5.2,32],[0,.99,33.65]])
const focus=sweep([[-13,6.3,20],[-7,6.8,20],[1,7.3,15],[0,7.1,-7],
  [-1,6,-8],[0,4.2,5],[0,2.15,23],[0,1.19,30]])
export const filmLength=9
export function experience(renderer,assets,lite){
  const {scene,animals,update}=garden(renderer,assets,lite)
  const pair=twins(scene,assets)
  const camera=new T.PerspectiveCamera(48,1,.055,370)
  const pivot=new V(0,1.19,30),want=new V(),arm=new V(),mid=new V(),look=new V()
  let yaw=0,pitch=-.056,distance=3.65,reach=3.65,angle=0,tilt=pitch
  let opening=true,time=0,t=0,portrait=0,pose=0,magic=0,both=false
  let widen=0,switched=0,walking=false,greeted=false
  const fit=()=>clamp(1.16/camera.aspect,1,2.4)
  function resize(w,h){
    camera.aspect=w/h
    camera.updateProjectionMatrix()
  }
  function orbit(dx,dy,scale=1){
    yaw-=dx
    pitch=clamp(pitch+dy,-.32,1.21)
    distance=clamp(distance*scale,.75,7.8)
  }
  function frame(mode){
    portrait=mode
    distance=mode===1?2.4:mode===2?.91:3.65
    pitch=mode?0:walking?.204:-.056
    if(mode)pose=.67
    else yaw=2*Math.PI*Math.round(yaw/(2*Math.PI))
  }
  function swap(){
    switched=1
    pair.swap()
    if(portrait)pose=1.2
    return pair.active
  }
  function skip(){
    opening=false
    time=filmLength
    pair.actors.forEach((a,i)=>{a.body.rotation.y=i?-.19:.23})
    pivot.set(0,1.19,30)
    reach=distance*fit()
    follow(.001,0)
  }
  function action(name){
    const hero=pair.hero
    if(opening||hero.player.name==='Jump'&&hero.player.locked)return false
    const duo=name==='Duo'
    if(name==='Cast'||duo){
      if(magic>.1)return false
      if(portrait)frame(0)
      both=duo;magic=duo?5:3.72;pose=magic
      if(duo){
        mid.copy(hero.body.position).lerp(pair.friend.body.position,.5)
        animals.duo(mid)
        pair.friend.player.play('Cast',true)
      }else animals.cast(pair.active,hero.body.position)
      hero.player.play('Cast',true)
    }else{
      if(name!=='Jump')pose=2.45
      hero.player.play(name,true)
    }
    return true
  }
  function film(dt){
    time=Math.min(time+dt,filmLength)
    const f=Math.min(1,time/(filmLength-.43))
    const k=(f-.8)*5
    // Slow the final descent and leave a still beat for the greeting.
    const u=f<.8?f:.8+.2*(k+k*k-k*k*k)
    motion.getPoint(u,camera.position)
    focus.getPoint(u,look)
    const end=T.MathUtils.smoothstep(f,.74,.964)
    const desired=fit()*3.65
    if(desired>4.62){
      camera.position.y+=end*(.20+desired*.296)
      camera.position.z+=end*(desired*.955-3.65)
    }else camera.position.z+=(desired-3.65)*end
    camera.lookAt(look)
    if(time>=8.27&&!greeted){
      greeted=true
      pair.actors[0].player.play('Wave',true)
      pair.actors[1].player.play('Smile',true)
    }
    if(time>=filmLength)skip()
  }
  function follow(dt,motion){
    const hero=pair.hero.body.position,friend=pair.friend.body.position
    mid.copy(hero).lerp(friend,.5)
    const casting=magic>0
    const tight=portrait===2||distance<1.52
    const side=portrait||tight||casting&&!both?0:casting||!walking?.5:camera.aspect<1?.45:.28
    want.copy(hero)
    if(hero.distanceToSquared(friend)<12)want.lerp(friend,side)
    want.y=hero.y+(tight?(pair.active?1.32:1.15):portrait?.86:casting?1.49:1.19)
    pivot.lerp(want,blend(switched>0?6.2:13,dt))
    if(motion&&!portrait&&!walking){
      walking=true
      pitch=.219;distance=4.18
    }
    tilt+=(pitch-tilt)*blend(7,dt)
    angle+=(yaw-angle)*blend(21,dt)
    arm.set(Math.sin(angle)*Math.cos(tilt),Math.sin(tilt),Math.cos(angle)*Math.cos(tilt))
    const desired=(casting?Math.max(distance,4.48):distance)*(tight||portrait?1:fit())
    if(pivot.z>26&&desired>4.62&&Math.hypot(pivot.x,pivot.z-30)<2.7&&arm.y<.29){
      arm.y=.31
      arm.normalize()
    }
    const hit=boom(pivot,arm,desired)
    reach=Math.min(hit,reach+(hit-reach)*blend(8,dt))
    camera.position.copy(pivot).addScaledVector(arm,reach)
    // Raise the eye over low rails and the lamp behind the spawn point.
    if(camera.position.z>30&&Math.hypot(camera.position.x,camera.position.z-30)>4.7)
      camera.position.y=Math.max(camera.position.y,2.31)
    camera.lookAt(pivot)
    const lens=casting?10:motion>2.8?4:0
    widen+=(lens-widen)*blend(6,dt)
    if(Math.abs(camera.fov-48-widen)>.015){camera.fov=48+widen;camera.updateProjectionMatrix()}
  }
  function tick(dt,x=0,z=0){
    if(dt<=0)return
    t+=dt
    const moving=Math.hypot(x,z)
    if(moving){
      if(opening)skip()
      if(portrait)frame(0)
      pose=0
    }
    magic=Math.max(0,magic-dt)
    switched=Math.max(0,switched-dt)
    pose=Math.max(0,pose-dt)
    const steps=Math.ceil(dt/.032)
    for(let k=0;k<steps;k++)pair.tick(dt/steps,x,z,yaw,pose>0?yaw:null)
    if(opening)film(dt)
    else follow(dt,moving)
    update(t,dt,opening?look:pivot)
  }
  return {scene,camera,pair,resize,tick,swap,orbit,action,frame,skip,
    get portrait(){return portrait},
    get opening(){return opening},
    get elapsed(){return time},
    get magic(){return magic},
    get area(){const p=pair.hero.body.position;return location(p.x,p.z)}
  }
}
