import * as T from '../three.min.js'
import {garden} from './scene.js?v=12.1'
import {twins} from './royals.js?v=12.1'
import {clamp,boom,location} from './path.js'

const V=T.Vector3,blend=(rate,dt)=>1-Math.exp(-rate*dt)
const sweep=points=>new T.CatmullRomCurve3(points.map(p=>new V(...p)))
const motion=sweep([[-23,7.1,29],[-14,8.3,30],[-5,13.2,25],[2,15.2,17],
  [6,13.7,12],[7,10.4,23],[2,5.2,32],[0,.902,32.192]])
const focus=sweep([[-13,6.3,20],[-7,6.8,20],[1,7.3,15],[0,14.1,-21],
  [-1,10,-16],[0,4.2,5],[0,2.15,23],[0,.855,30]])
export const filmLength=9
export function experience(renderer,assets,lite){
  const {scene,animals,update}=garden(renderer,assets,lite)
  const pair=twins(scene,assets,lite)
  const camera=new T.PerspectiveCamera(49,1,.055,370)
  const pivot=new V(0,.855,30),want=new V(),arm=new V(),mid=new V(),look=new V()
  let yaw=0,pitch=.022,distance=2.192,reach=2.192,angle=0,tilt=pitch
  let opening=true,time=0,t=0,portrait=0,pose=0,magic=0,both=false
  let widen=0,switched=0,walking=false,departing=false,greeting=0
  let closeup=null
  const picker=new T.Raycaster()
  const fit=()=>clamp(1.74/camera.aspect,1,1.63)
  // Keep a low horizon on a vertical screen. Widen the lens before
  // the camera would hit the lantern behind the terrace.
  const openingLens=()=>Math.max(0,360/Math.PI*Math.atan(
    Math.tan(49*Math.PI/360)*clamp(1.74/camera.aspect,1,3.7)/fit())-49)
  function resize(w,h){
    camera.aspect=w/h
    if(!opening&&!portrait&&!walking&&!magic&&!closeup){
      reach=distance*fit()
      widen=openingLens()
      camera.fov=49+widen
      greeting=reach<2.55?1:0
    }
    camera.updateProjectionMatrix()
  }
  function compose(index=null){
    closeup=index===null?null:pair.actors[index]
    yaw=closeup?(index?-.444:.444):0
    pitch=closeup?-.093:.022
    distance=closeup?.803:2.192
  }
  function inspect(x,y){
    if(opening||walking)return
    if(closeup){compose();return}
    camera.updateMatrixWorld()
    picker.setFromCamera({x,y},camera)
    let hit=null,best=.41
    pair.actors.forEach((actor,i)=>{
      const point=actor.body.position.clone()
      for(let k=1;k<=7;k++){
        point.y=k*(i?.207:.196)
        const d=picker.ray.distanceToPoint(point)
        if(d<best){best=d;hit=i}
      }
    })
    if(hit!==null)compose(hit)
  }
  function explore(){
    if(opening)skip()
    if(walking)return
    compose()
    walking=departing=true
    pitch=.173;distance=3.63
  }
  function orbit(dx,dy,scale=1){
    departing=false
    yaw-=dx
    pitch=clamp(pitch+dy,-.32,1.21)
    distance=clamp(distance*scale,.75,7.8)
  }
  function frame(mode){
    departing=false
    portrait=mode
    distance=mode===1?2.4:mode===2?.755:walking?4.18:2.192
    pitch=mode?0:walking?.204:.022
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
    widen=openingLens()
    camera.fov=49+widen
    camera.updateProjectionMatrix()
    greeting=fit()*distance<2.55?1:0
    pair.actors.forEach((a,i)=>{a.body.rotation.y=i?-.596:.592})
    pivot.set(.018,.855,30)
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
    const desired=fit()*2.192
    camera.position.z+=(desired-2.192)*end
    camera.fov=49+end*openingLens()
    camera.updateProjectionMatrix()
    camera.lookAt(look)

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
    if(!walking&&!portrait&&!casting)want.x=.018
    want.y=hero.y+(tight?(pair.active?1.366:1.231):portrait?.86:casting?1.49:walking?1.19:.855)
    // At a low side angle keep the ankles and the crown in the frame together.
    if(walking&&!portrait&&!casting&&!tight){
      const sideView=(1-T.MathUtils.smoothstep(Math.abs(pitch),.06,.26))*
                     (1-T.MathUtils.smoothstep(distance,2.9,4.18))
      want.y-=.32*sideView
    }
    if(closeup){
      want.copy(closeup.body.position)
      want.y+=closeup===pair.actors[1]?1.40:1.278
    }
    pivot.lerp(want,blend(switched>0?6.2:13,dt))
    if(motion&&!portrait&&(!walking||departing)){
      walking=true;departing=false
      pitch=.219;distance=4.18
    }
    tilt+=(pitch-tilt)*blend(7,dt)
    angle+=(yaw-angle)*blend(21,dt)
    arm.set(Math.sin(angle)*Math.cos(tilt),Math.sin(tilt),Math.cos(angle)*Math.cos(tilt))
    const desired=(casting?Math.max(distance,4.48):distance)*(tight||portrait||closeup?1:walking||casting?clamp(1.22/camera.aspect,1,2.4):fit())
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
    // Follow low orbit shots over the lanterns without snapping the camera
    // back and forth at every post. Fade the clearance at both bridge ends.
    const end=camera.position
    const overBridge=T.MathUtils.smoothstep(end.z,10.5,12.5)*(1-T.MathUtils.smoothstep(end.z,25.8,28.5))
    const across=T.MathUtils.smoothstep(Math.abs(end.x),1.32,1.96)
    end.y+=Math.max(0,2.31-end.y)*across*overBridge
    camera.lookAt(pivot)
    const lens=casting?10:!walking&&!portrait&&!closeup?openingLens():motion>2.8?4:0
    widen+=(lens-widen)*blend(6,dt)
    if(Math.abs(camera.fov-49-widen)>.015){camera.fov=49+widen;camera.updateProjectionMatrix()}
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
    for(const actor of pair.actors){
      actor.express.focus(angle-actor.body.rotation.y,tilt,actor===closeup||portrait===2&&pair.hero===actor)
    }
    const steps=Math.ceil(dt/.032)
    for(let k=0;k<steps;k++)pair.tick(dt/steps,x,z,yaw,pose>0?yaw:null,!walking&&!portrait&&!magic&&!pose)
    if(opening)film(dt)
    else follow(dt,moving)
    const front=!walking&&!closeup&&!portrait&&!magic&&!pose&&(!opening||time>filmLength-.59)&&Math.cos(angle)>.984&&reach<2.55
    greeting+=((front?1:0)-greeting)*blend(16,dt)
    update(t,dt,opening?look:pivot,greeting,!!closeup||portrait===2)
  }
  return {scene,camera,pair,resize,tick,swap,orbit,action,frame,skip,explore,compose,inspect,
    get focalDistance(){return opening?camera.position.distanceTo(look):camera.position.distanceTo(pivot)},
    get closeup(){return !!closeup},
    get portrait(){return portrait},
    get opening(){return opening},
    get elapsed(){return time},
    get magic(){return magic},
    get area(){const p=pair.hero.body.position;return location(p.x,p.z)}
  }
}
