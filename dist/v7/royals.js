import {wings} from "./aura.js"
import * as T from '../three.min.js'
import {performer} from '../stage.js'
import {group,box,hoop,oval,bake,jewel} from '../studio.js'
import {gait,turn,escort} from '../movement.js'
import {step,canWalk} from './path.js'

const {sin,cos,PI}=Math
const smooth=T.MathUtils.smoothstep
export const silk=['本色','碧水','绯霞','月白']

function relic(girl){
  const g=group(),gold=0xffc653
  if(girl){
    for(let i=-6;i<=6;i++){
      const a=i*.158,b=group(g)
      b.rotation.z=a
      box(b,gold,0,.147,0,.009,.318,.009)
      oval(b,i%2?0xff7598:0xffb288,0,.235,0,.028,.105,.009)
      oval(b,0xe33a6d,0,.302,.006,.018,.028,.007)
      jewel(b,gold,0,.296,.017,.011,.022)
    }
    jewel(g,0xb91843,0,0,.016,.021)
  }else{
    box(g,0x51ebc3,0,0,0,.189,.09,.18,.011)
    for(const y of [-.037,.04])box(g,gold,0,y,0,.192,.012,.185)
    hoop(g,gold,0,.08,0,.043,.012,true)
    jewel(g,0x8afece,0,.08,0,.028)
    for(let i=0;i<4;i++){
      const b=group(g);b.rotation.y=i*PI/2
      box(b,0x007068,0,0,.091,.046,.046,.003).rotation.z=.785
      jewel(b,gold,0,0,.093,.015)
    }
  }
  return bake(g)
}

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
  const prop=relic(girl),pool=shadow(),hand=body.getObjectByName('HandR')||body.getObjectByName('Hand.R')
  const faces=[],fabrics=new Map()
  const themed=new Set()
  scene.add(body,pool,prop)
  body.position.set(girl?.94:-.94,0,30)
  body.rotation.y=girl?-.23:.26
  body.traverse(o=>{
    if(!o.isMesh)return
    if(o.morphTargetDictionary)faces.push(o)
    const m=o.material
    if(themed.has(m))return
    themed.add(m)
    const skin=['Apricot','Skin','Expression','Iris Enamel'].includes(m.name)
    const hair=/Hair|Lock/.test(m.name)
    if(m.name==='Gossamer'){m.depthWrite=false;o.castShadow=false}
    if(/^(Blue|Plum|Violet|Brocade|Satin|Jacquard)$/.test(m.name)){
      fabrics.set(m,m.color.clone())
      if(m.map)m.map.anisotropy=4
    }
    if(m.name==='Filigree'){m.metalness=.29;m.roughness=.3}
    // Soft portrait bounce and grazing silk highlights. Keep the eye catchlights
    // sharp and protect very fair skin from the directional sun.
    m.customProgramCacheKey=()=>skin?'skin':hair?'hair':'fabric'
    m.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.65);
        outgoingLight+=vec3(1.,.64,.34)*rim*${hair?'.52':skin?'.2':'.26'};
        ${skin?'outgoingLight=outgoingLight*.71+diffuseColor.rgb*vec3(.515,.52,.55);':''}
        outgoingLight/=1.+max(outgoingLight-.62,0.)*.52;
        #include <opaque_fragment>
      `)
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
              diffuseColor.rgb=mix(b,silkTint*intensity,smoothstep(.04,.28,intensity-min(min(b.x,b.y),b.z)));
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
  let clock=0,state='Idle',fringe=0
  const extra={}
  function tick(dt,speed){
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
      for(const key in extra)if(dict[key]!=null)f[dict[key]]=extra[key]*open
    }
    fringe+=(cast-fringe)*(1-Math.exp(-20*dt))
    flutter(body,clock,player.speed,fringe)
    prop.visible=fringe>.02
    if(prop.visible&&hand){
      hand.getWorldPosition(prop.position)
      prop.position.y+=girl?.03:.19+.025*sin(clock*9)
      prop.rotation.set(girl?-.28:.14,body.rotation.y+(girl?0:clock*2.63),girl?-.45:.04)
      prop.scale.setScalar(fringe)
    }
    const p=body.position
    pool.position.set(p.x,p.y+(p.z< -4?.032:.014),p.z)
    pool.visible=p.z>0||p.z< -4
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
  function tick(dt,ix,iz,angle,pose=null){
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
    if(speed>.09)lead.body.rotation.y=turn(lead.body.rotation.y,Math.atan2(vx,vz),dt)
    lead.tick(dt,speed)
    grace-=dt
    if(pressing)moving=true
    const trail=moving&&grace<=0?follow(mate.body,lead.body,dt,false,!!mate.player.locked||pose!==null):0
    if(pose!==null&&!pressing){
      lead.body.rotation.y=turn(lead.body.rotation.y,pose,dt,7)
      mate.body.rotation.y=turn(mate.body.rotation.y,pose,dt,7)
    }
    mate.tick(dt,trail)
  }
  return {actors,tick,swap,get active(){return active},get hero(){return actors[active]},get friend(){return actors[1-active]}}
}
