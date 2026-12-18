import {wings} from "./aura.js"
import * as T from '../three.min.js'
import {performer} from '../stage.js'
import {relic} from './relics.js'
import {shade} from './silk.js'
import {gait,turn,escort} from '../movement.js'
import {step,canWalk} from './path.js'

const {sin,cos,PI}=Math
const smooth=T.MathUtils.smoothstep
export const silk=['本色','碧水','绯霞','月白']

function shadow(){
  const plane=new T.Mesh(new T.PlaneGeometry(1.14,.76),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 st;
      void main(){st=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 st;
      void main(){gl_FragColor=vec4(.14,.09,.24,.49*pow(max(0.,1.-dot(st,st)),2.));}`
  }))
  plane.rotation.x=-PI/2
  return plane
}

function prince(scene,asset,girl){
  const player=performer(asset),body=player.avatar
  const flutter=wings(scene,girl)
  const prop=relic(girl),pool=shadow(),hand=body.getObjectByName(girl?'HandR':'HandL'),anchor=new T.Vector3()
  const faces=[],fabrics=new Map()
  const themed=new Set()
  scene.add(body,pool,prop)
  body.position.set(girl?1.061:-.975,0,30)
  body.rotation.y=girl?-.596:.592
  body.traverse(o=>{
    if(!o.isMesh)return
    if(o.morphTargetDictionary)faces.push(o)
    const m=o.material
    if(m.name==='Hair Ink')o.geometry.computeTangents()
    if(themed.has(m))return
    themed.add(m)
    shade(m)
    if(m.name==='Gossamer'){m.depthWrite=false;m.side=T.DoubleSide;o.castShadow=false}
    if(/^(Blue|Plum|Violet|Brocade|Satin|Jacquard)$/.test(m.name)){
      fabrics.set(m,m.color.clone())
      if(m.map)m.map.anisotropy=4
    }
  })
  function dye(id){
    for(const [mat,base] of fabrics){
      mat.color.copy(base)
      mat.userData.tint=id
      if(!mat.userData.dye){
        mat.userData.dye={value:new T.Vector3()}
        const baseShader=mat.onBeforeCompile
        mat.onBeforeCompile=s=>{
          baseShader(s)
          s.uniforms.silkTint=mat.userData.dye
          s.fragmentShader='uniform vec3 silkTint;\n'+s.fragmentShader.replace('#include <map_fragment>',`
            #include <map_fragment>
            if(silkTint.x>0.){
              vec3 b=diffuseColor.rgb;
              float intensity=max(max(b.x,b.y),b.z);
              diffuseColor.rgb=mix(b,silkTint*intensity,(1.-smoothstep(.05,.28,b.r-b.b))*smoothstep(.04,.23,intensity-min(min(b.x,b.y),b.z)));
            }`)
        }
        mat.customProgramCacheKey=()=> 'royal-silk'
        mat.needsUpdate=true
      }
      const tint=new T.Color([0,0x24cbb7,0xe34b62,0xe3edff][id])
      mat.userData.dye.value.set(tint.r,tint.g,tint.b)
    }
  }
  dye(0)
  let clock=0,state='Idle',fringe=0,presentation=1
  const extra={}
  function tick(dt,speed,enter){
    const welcome=enter&&!player.locked
    presentation+=((welcome?1:0)-presentation)*(1-Math.exp(-13*dt))
    player.welcome=presentation
    clock+=dt
    state=gait(speed,state)
    player.tick(dt,state,speed)
    const a=player.name
    const gesture=smooth(player.phase,0,.17)*(1-smooth(player.phase,.72,1))
    const cast=a==='Cast'?gesture:0
    const joy=a==='Smile'||a==='Cheer'||a==='Wave'
    const idle=a==='Idle'
    const blink=idle?.4+.24*sin(clock*(girl?1.82:1.47)):0
    const speak=a==='Wave'?gesture*(.5+.5*sin(clock*14)):0
    const values={
      SoftSmile:idle?.56:0,Grin:idle?.35*blink:0,SmirkR:a==='Wink'?.19*gesture:0,
      InnerUpR:(a==='Think'?.55:.06)*gesture,InnerUpL:a==='Wonder'?.38*gesture:0,
      BrowArchL:cast*.33+blink*.31,BrowArchR:a==='Wink'?.38*gesture:blink*.17,
      SquintR:joy?.2*gesture:0,SquintL:joy?.19*gesture:0,
      VowelA:speak*.11,VowelU:cast*.1,VowelE:a==='Dance'?.09*gesture:0
    }
    for(const key in values)extra[key]=(extra[key]||0)+(values[key]-(extra[key]||0))*(1-Math.exp(-14*dt))
    for(const mesh of faces){
      const dict=mesh.morphTargetDictionary,f=mesh.morphTargetInfluences
      const open=1-(f[dict.BlinkL]||f[dict.BlinkR]||0)
      if(presentation>.001){
        const wave=.94+.05*Math.sin(clock*(girl?3.52:3))
        if(dict.Smile!=null)f[dict.Smile]+=(open*wave-f[dict.Smile])*presentation
        if(dict.LookLeft!=null){
          f[dict.LookLeft]*=1-presentation
          f[dict.LookRight]*=1-presentation
          f[dict.LookUp]*=1-presentation
          f[dict.LookDown]*=1-presentation
          f[dict[girl?'LookRight':'LookLeft']]+=.11*open*presentation
        }
      }
      for(const key in extra)if(dict[key]!=null)f[dict[key]]=extra[key]*open*(1-presentation)
    }
    fringe+=(cast-fringe)*(1-Math.exp(-20*dt))
    flutter(body,clock,player.speed,fringe)
    const amount=Math.max(fringe,presentation)
    prop.visible=amount>.012
    if(prop.visible&&hand){
      anchor.set(0,.054,0)
      prop.position.copy(hand.localToWorld(anchor))
      prop.position.y+=girl?.0:.141+.011*sin(clock*3.8)
      if(girl)prop.position.z+=.019
      prop.rotation.set(girl?.354:.10,body.rotation.y+(girl?.47:-1.33+.28*sin(clock*1.65)),girl?-.59:.04,'YXZ')
      prop.scale.setScalar(amount*(girl?.74:.94))
      prop.userData.tick(clock)
    }
    const p=body.position
    pool.position.set(p.x,p.y+(p.z<0?.054:.014),p.z)
    pool.visible=p.z>0||p.z< -28
  }
  return {body,player,tick,dye}
}
export function twins(scene,assets){
  const actors=[prince(scene,assets.Prince,false),prince(scene,assets.Princess,true)]
  let active=0,vx=0,vz=0,follow,moving=false,grace=0
  function connect(direction){
    const leader=actors[active].body,mate=actors[1-active].body
    const x=mate.position.x-leader.position.x,z=mate.position.z-leader.position.z
    const heading=direction??leader.rotation.y
    const side=x*cos(heading)-z*sin(heading)<0?-1:1
    follow=escort(side,step,canWalk,{...leader.position,heading})
    grace=.06
    vx=vz=0
  }
  connect()
  function swap(){
    moving=false
    active=1-active
    connect()
    return active
  }
  function tick(dt,ix,iz,angle,pose=null,atRest=false){
    const lead=actors[active],mate=actors[1-active],p=lead.body.position
    const pressing=ix||iz
    if(pressing&&lead.player.locked&&lead.player.name!=='Jump')lead.player.play('Idle')
    if(pressing&&!moving)connect(Math.atan2(ix,iz)+angle)
    const amount=1-Math.exp(-dt*(pressing?14:19))
    vx+=((ix*cos(angle)+iz*sin(angle))-vx)*amount
    vz+=((iz*cos(angle)-ix*sin(angle))-vz)*amount
    if(Math.hypot(vx,vz)<.014)vx=vz=0
    const ox=p.x,oz=p.z
    step(p,vx*dt,vz*dt)
    const speed=Math.hypot(p.x-ox,p.z-oz)/dt
    if(!moving&&!pressing&&atRest){
      for(const [i,actor] of actors.entries())actor.body.rotation.y=turn(actor.body.rotation.y,i?-.596:.592,dt,7)
    }
    if(speed>.09)lead.body.rotation.y=turn(lead.body.rotation.y,Math.atan2(vx,vz),dt)
    lead.tick(dt,speed,!moving&&!pressing&&atRest)
    grace-=dt
    if(pressing)moving=true
    const trail=moving&&grace<=0?follow(mate.body,lead.body,dt,false,!!mate.player.locked||pose!==null):0
    if(pose!==null&&!pressing){
      lead.body.rotation.y=turn(lead.body.rotation.y,pose,dt,7)
      mate.body.rotation.y=turn(mate.body.rotation.y,pose,dt,7)
    }
    mate.tick(dt,trail,!moving&&atRest)
  }
  return {actors,tick,swap,get active(){return active},get hero(){return actors[active]},get friend(){return actors[1-active]}}
}
