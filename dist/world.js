import {createJourney} from './journey.js'
import * as T from './three.min.js'

const tau=2*Math.PI
const colors=[0x148dff,0x9b60fa,0xff833c]
const v=(x,y,z=0)=>new T.Vector3(x,y,z)
const mesh=(parent,geo,color,x=0,y=0,z=0)=>{
  const item=new T.Mesh(geo,color?.isMaterial?color:new T.MeshStandardMaterial({color,roughness:.52}))
  item.position.set(x,y,z)
  parent.add(item)
  return item
}
function group(parent,x=0,y=0,z=0){
  const g=new T.Group()
  g.position.set(x,y,z)
  parent.add(g)
  return g
}
function ball(g,c,x,y,z,r,sy=1,sz=1) {
  const b=mesh(g,new T.SphereGeometry(r,24,16),c,x,y,z)
  b.scale.set(1,sy,sz)
  return b
}
function starShape(points=5){
  const shape=new T.Shape()
  for(let i=0;i<points*2;i++){
    const a=i*Math.PI/points, r=i%2?(points===4?.25:.55):1
    const x=r*Math.sin(a), y=r*Math.cos(a)
    if(i===0)shape.moveTo(x,y)
    else shape.lineTo(x,y)
  }
  shape.closePath()
  return shape
}
function shinyStar(g,r,x,y,z){
  const s=mesh(g,new T.ExtrudeGeometry(starShape(),{depth:.22,bevelEnabled:true,bevelThickness:.1,bevelSize:.085,bevelSegments:3}),0xffc327,x,y,z)
  s.scale.setScalar(r)
  return s
}
// Little explorer in a saucer. All pieces rotate together as it banks.
export function explorer(parent,night) {
  const craft=group(parent), c=night?0x9551ed:0x1593ff
  ball(craft,c,0,-.25,0,.73,.43,1)
  mesh(craft,new T.TorusGeometry(.66,.085,10,48),0xffc32c,0,-.19).rotation.x=Math.PI*.5
  ball(craft,0xfff7de,0,.23,0,.52,.93,.96)
  ball(craft,0x163062,0,.23,.31,.448,.76,.55)
  for(const s of [-1,1]){
    ball(craft,0x43ebff,s*.17,.27,.544,.055,1.64,.55)
    ball(craft,c,s*.51,.25,0,.135,1.48,1.1)
    ball(craft,0xffbb31,s*.5,.56,0,.145)
    ball(craft,0xfffcdd,s*.33,-.34,.58,.067)
    ball(craft,0x70f8fe,s*.33,-.47,0,.13,1.4)
  }
  mesh(craft,new T.TorusGeometry(.083,.018,8,16,Math.PI),0x60efff,0,.175,.564).rotation.z=Math.PI
  mesh(craft,new T.CylinderGeometry(.02,.02,.25,8),0xffae14,0,.78)
  shinyStar(craft,.145,0,.963,0)
  return craft
}
export function island(parent,i,night){
  const g=group(parent)
  // The tapered basalt underneath, crystal outcrops and grassy ledge.
  mesh(g,new T.CylinderGeometry(.97,.36,.65,9),night?0x7461be:0xb97548,0,-1.05)
  mesh(g,new T.CylinderGeometry(1.02,.92,.19,32),night?0xb38bff:0x8ee244,0,-.68)
  for(let k=0;k<10;k++){
    const a=tau*k/10
    const stone=mesh(g,new T.IcosahedronGeometry(.23),[0xa46f5c,0xe6a25f,0x815558][k%3],Math.sin(a)*.65,-1,Math.cos(a)*.65)
    stone.scale.y=1+(k%3)*.4
  }
  for(const s of [-1,1]){
    ball(g,night?0xc580ff:0x39bc57,.76*s,-.51,.12,.19,1.3)
    ball(g,night?0xf4a2d2:0xa9ec49,.69*s,-.52,.32,.15)
    const crystal=mesh(g,new T.ConeGeometry(.125,.49,5),0x27edfc,.76*s,-.97,.37)
    crystal.rotation.z=s*.34
  }
  const badge=mesh(g,new T.CylinderGeometry(.82,.82,.22,64),colors[i],0,.08)
  badge.rotation.x=Math.PI/2
  const ring=mesh(g,new T.TorusGeometry(.76,.056,12,64),0xfffcdf,0,.08,.11)
  const face=mesh(g,new T.CircleGeometry(.71,64),new T.MeshBasicMaterial({color:colors[i]}),0,.08,.12)
  const reward=shinyStar(g,.225,0,1.17,.02)
  return {g,face,ring,reward}
}
function texture(kind){
  const c=document.createElement('canvas')
  c.width=c.height=256
  const ctx=c.getContext('2d')
  ctx.fillStyle=kind<0?'#e1f6ff':'#fff'
  ctx.fillRect(0,0,256,256)
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  ctx.fillStyle=kind<0?'#3268df':['#f49b09','#8146eb','#ec4769','#08aab5','#2884ed','#36a34b','#ee5e13','#b23cb3'][kind]
  ctx.font='900 156px sans-serif'
  ctx.fillText(kind<0?'?':symbols[kind],128,138)
  const tex=new T.CanvasTexture(c)
  tex.colorSpace=T.SRGBColorSpace
  return new T.MeshBasicMaterial({map:tex})
}
export const symbols=['★','☾','♥','◆','●','♣','▲','♫']
function card(parent,kind){
  const g=group(parent)
  const rim=mesh(g,new T.BoxGeometry(1.88,1.88,.16),0x669afa)
  const front=mesh(g,new T.BoxGeometry(1.73,1.73,.01),texture(kind),0,0,-.09)
  front.rotation.y=Math.PI
  mesh(g,new T.BoxGeometry(1.73,1.73,.01),texture(-1),0,0,.09)
  return {g,rim,turn:0}
}
function dispose(parent) {
  const items=new Set()
  parent.traverse(o=>{
    if(o.geometry)items.add(o.geometry)
    if(o.material){items.add(o.material);if(o.material.map)items.add(o.material.map)}
  })
  items.forEach(x=>x.dispose())
  parent.clear()
}
export function createWorld(host){
  let renderer
  try{
    renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'})
  }catch{
    document.body.classList.add('flat')
    const tour=createJourney(host,null)
    return {tour,show(mode='map'){tour.setActive(mode==='map')},choose(){},flip(){},freeze(){}}
  }
  renderer.setPixelRatio(Math.min(1.75,window.devicePixelRatio||1))
  host.appendChild(renderer.domElement)
  const tour=createJourney(host,renderer)
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(40,1,.1,100)
  camera.position.z=10
  const light=new T.DirectionalLight(0xfff3cd,2.2)
  light.position.set(-4,8,7)
  scene.add(light,new T.HemisphereLight(0xfffcff,0xbfe0ff,2))
  const stage=group(scene),particles=group(scene),confetti=group(scene)
  const beam=new T.ExtrudeGeometry(starShape(4),{depth:.025,bevelEnabled:false})
  for(let i=0;i<53;i++){
    const spr=mesh(particles,beam,new T.MeshBasicMaterial({color:i%3?0xffffff:0xffef9d,transparent:true}))
    spr.userData={u:Math.random(),v:Math.random(),size:.009+Math.random()*.038}
  }
  let mode='map',player,models=[],elements=[],W,H,ratio,hover=-1,last=0,travel=null,paused=false
  const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const point=(x,y)=>v((x-.5)*W,(.5-y)*H)
  function resize(){
    const width=host.clientWidth,height=host.clientHeight
    if(!width||!height)return
    renderer.setSize(width,height,false)
    camera.aspect=width/height
    camera.updateProjectionMatrix()
    H=20*Math.tan(camera.fov*Math.PI/360)
    W=H*camera.aspect
    ratio=H/height
    models.forEach((m,i)=>{
      const rect=elements[i].getBoundingClientRect()
      const center=point((rect.left+rect.width/2)/width,(rect.top+rect.height/2)/height)
      m.scale=rect.width*ratio/(mode==='memory'?2:1.62)
      if(mode==='quiz')center.y-=.08*m.scale
      m.center=center
      m.g.position.copy(center)
      m.g.scale.setScalar(m.scale)
      if(mode==='quiz')m.g.rotation.x=.12
    })
    if(player){
      player.scale.setScalar(Math.min(W*.105,H*.071))
      player.position.copy(point(.5,.365))
    }
  }
  const obs=new ResizeObserver(resize)
  obs.observe(host)
  function show(next='map',night=false,buttons=[],deck=[]){
    dispose(stage);dispose(confetti)
    mode=next;hover=-1;travel=null;paused=false
    tour.setActive(mode==='map')
    player=mode==='quiz'?explorer(stage,night):null
    elements=Array.from(buttons)
    models=elements.map((el,i)=>{
      el.addEventListener('pointerenter',()=>hover=i)
      el.addEventListener('pointerleave',()=>hover=-1)
      return mode==='quiz'?island(stage,i,night):card(stage,deck[i])
    })
    resize()
  }
  function burst(m){
    for(let j=0;j<26;j++){
      const dot=mesh(confetti,new T.BoxGeometry(.055,.10,.03),[0xffe031,0x65ffcc,0xff6693,0xffffff][j%4])
      dot.position.copy(m.center)
      dot.userData.vel=v((Math.random()-.5)*5,Math.random()*4+.7,Math.random()*1.6)
    }
  }
  function choose(i,correct){
    models.forEach((m,j)=>{
      if(j===correct||j===i){
        m.face.material.color.setHex(j===correct?0x12b68b:0xe24759)
        m.ring.material.color.setHex(j===correct?0xafff92:0xffae9c)
      }
    })
    travel={i:correct,start:performance.now()}
    if(correct===i && !reduce)burst(models[i])
  }
  function flip(indices,matched){
    models.forEach((m,i)=>{
      m.turn=indices.includes(i)||matched.includes(i)?Math.PI:0
      m.rim.material.color.setHex(matched.includes(i)?0x08cb8b:0x669afa)
    })
  }
  function frame(now){
    requestAnimationFrame(frame)
    if(mode==='map'||mode==='roam'||document.hidden||paused||now-last<24)return
    const dt=Math.min(.06,(now-last)/1000), t=reduce?0:now/1000
    last=now
    particles.children.forEach(({userData:d,position,material,scale},i)=>{
      position.copy(point(d.u,(d.v-t*.013%1+1)%1))
      const a=(1+Math.sin(t*2.3+i*17))*.5
      scale.setScalar(d.size*(.4+a))
      material.opacity=a*.86
    })
    if(player){
      const p=point(.5,.365)
      p.y+=Math.sin(t*2.2)*.042
      player.rotation.y=Math.sin(t*1.7)*.32
      player.rotation.z=-.07*Math.sin(t*1.3)
      if(travel){
        const m=models[travel.i], f=reduce?1:Math.min(1,(now-travel.start)/640)
        const goal=m.center.clone().add(v(0,m.scale*1.12+player.scale.x*.38,.28))
        p.lerp(goal,f*f*(3-2*f))
        p.y+=Math.sin(f*Math.PI)*.44
        player.rotation.z+=Math.sin(f*Math.PI)*(1-travel.i)*.48

      }
      player.position.copy(p)
    }
    models.forEach((m,i)=>{
      if(mode==='quiz'){
        m.reward.visible = Boolean(travel) ? (i!==travel.i || now-travel.start<470) : i!==1
        m.reward.rotation.y=Math.sin(t*2+i)*.65
        m.reward.position.y=1.13+Math.sin(t*3+i)*.048
        m.g.rotation.y=Math.sin(t+i)*.038
      }else{
        m.g.rotation.y=reduce?m.turn:T.MathUtils.damp(m.g.rotation.y,m.turn,17,dt)
      }
      const s=hover===i&&!travel?1.045:1
      m.g.scale.setScalar(T.MathUtils.damp(m.g.scale.x,m.scale*s,15,dt))
    })
    confetti.children.forEach(o=>{
      o.userData.vel.y-=6*dt
      o.position.addScaledVector(o.userData.vel,dt)
      o.rotation.x+=dt*6;o.rotation.y+=dt*4
    })
    if(confetti.children.length&&now-travel.start>1800)dispose(confetti)
    renderer.render(scene,camera)
  }
  show()
  requestAnimationFrame(frame)
  return {renderer,tour,show,choose,flip,freeze(value){paused=value}}
}
