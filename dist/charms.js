import * as T from './three.min.js'
const tau=Math.PI*2
import {bake,box,cyl,group,hoop,jewel,star} from './studio.js'

// Small objects that would cost dozens of draw calls if left unbatched.
function artifact(book){
  const body=group(),gold=0xffc240,brass=0xac531d,teal=0x4ef7ff,blue=0x253d92
  if(book){
    for(const side of [-1,1]){
      const page=group(body,0,.03,0)
      page.rotation.z=side*.35
      box(page,blue,.165*side,-.025,0,.34,.065,.431,.015)
      box(page,gold,.16*side,.012,0,.336,.017,.413,.004)
      box(page,0xffe6ad,.156*side,.033,0,.321,.041,.391,.007)
      box(page,0xfff1cb,.16*side,.055,0,.32,.01,.38)
      for(let k=0;k<8;k++)box(page,0x9e553d,.153*side,.062,(k-3.5)*.036,.214-((k*7)%5)*.018,.004,.007)
      star(page,gold,.164*side,-.063,0,.105).rotation.x=Math.PI*.5
      for(const z of [-.16,.16])box(page,gold,.295*side,-.023,z,.075,.089,.075,.012)
    }
    cyl(body,brass,0,0,0,.026,.422,.026,12).rotation.x=1.571
    box(body,0xbd3368,.037,.064,.19,.039,.008,.23)
  }else{
    cyl(body,brass,0,0,0,.238,.09,.222,32)
    cyl(body,blue,0,.05,0,.212,.016,.214,32)
    hoop(body,gold,0,.059,0,.229,.018)
    hoop(body,gold,0,-.033,0,.232,.012)
    const lid=group(body,0,.06,-.212)
    lid.rotation.x=1.27
    cyl(lid,gold,0,0,-.225,.226,.046,.227,32)
    cyl(lid,0x368cb0,0,.022,-.225,.194,.017,.195,32)
    star(lid,gold,0,.038,-.225,.124).rotation.x=-1.571
    for(let n=0;n<24;n++){
      const a=n*tau/24,r=.18
      box(body,gold,r*Math.sin(a),.064,r*Math.cos(a),.009,.007,n%3?.024:.059).rotation.y=a
    }
    for(let i=0;i<4;i++){
      const needle=group(body)
      needle.rotation.y=i*1.571
      jewel(needle,i%2?gold:teal,0,.081,.08,.03,.097).rotation.x=1.571
    }
  }
  const icon=bake(body)
  const orbits=group()
  for(let k=0;k<3;k++){
    const ring=group(orbits,0,.43,0)
    ring.rotation.set(k*.49,0,k*.75-.7)
    hoop(ring,k===0?teal:gold,0,0,0,.237+k*.044,.0038)
    jewel(ring,gold,.237+k*.044,0,0,.026,.045)
  }
  jewel(orbits,teal,0,.43,0,.057,.159)
  jewel(orbits,0xffffff,0,.43,0,.042,.136).rotation.z=1.571
  return [icon,bake(orbits)]
}

// A navigational wisp threading through the physical gateway.
export function guide(scene){
  const g=group()
  const starColor=0xb5fbff
  for(let i=0;i<110;i++){
    const v=i/110
    const x=Math.sin(v*10)*.43
    const y=.19+.84*v+.133*Math.sin(v*12)
    jewel(g,i%4?0xffcf42:starColor,x+.104*Math.sin(v*207),y+.112*Math.cos(v*329),5.94-6.01*v,.011+(i%9)*.0016)
  }
  const trail=bake(g),marker=group()
  jewel(marker,starColor,0,0,0,.051,.244)
  jewel(marker,starColor,0,0,0,.055,.198).rotation.z=1.571
  hoop(marker,0xffd458,0,0,0,.132,.008,true)
  const point=bake(marker)
  scene.add(trail,point)
  return (now,p)=>{
    point.visible=trail.visible=Math.abs(p.x)<3.8&&p.z>1.6&&p.z<10
    const t=now*.001
    point.position.set(-.22,1.22+.096*Math.sin(t*2),-.07)
    point.rotation.set(0,.14*Math.cos(t),t*.39)
    trail.position.y=.04*Math.sin(2.1*t)
  }
}


// One instanced draw for a moving comet, rings and the trail of each player.
export function charm(scene,player,violet){
  const sparkle=new T.InstancedMesh(new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.97,depthWrite:false}),72)
  sparkle.frustumCulled=false
  sparkle.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const hue=new T.Color(),dummy=new T.Object3D()
  const palette=violet?[0xffde77,0xf3c6ff,0xd780ff,0x98f7ff]:[0xffd24d,0x79faff,0xfff7d0,0xffa744]
  for(let i=0;i<72;i++)sparkle.setColorAt(i,hue.setHex(palette[i%4]))
  const [relic,crown]=artifact(violet)
  scene.add(relic,crown)
  const rune=new T.Group()
  const gold=new T.MeshBasicMaterial({color:0xffdf59,side:T.DoubleSide,transparent:true,depthWrite:false})
  const circle=new T.Mesh(new T.TorusGeometry(1,.012,5,56),gold)
  rune.add(circle)
  const path=[]
  for(let i=0;i<=16;i++){
    const a=i*Math.PI/8,r=i%2?.44:.98
    path.push(new T.Vector3(r*Math.cos(a),r*Math.sin(a),0))
  }
  rune.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(path,false,'catmullrom',.06),96,.009,4,true),gold))
  const shadow=new T.Mesh(new T.CircleGeometry(.27,24),
    new T.ShaderMaterial({depthWrite:false,transparent:true,vertexShader:`
      varying vec2 uv0; void main(){uv0=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 uv0;void main(){
        float f=1.-smoothstep(.04,.49,length(uv0-.5));gl_FragColor=vec4(.106,.045,.21,.56*f);
      }`}))
  shadow.rotation.x=-Math.PI/2
  scene.add(sparkle,rune,shadow)
  const trail=Array.from({length:16},()=>new T.Vector3())
  let last=0
  const place=(i,x,y,z,s,h)=>{
    dummy.position.set(x,y,z);dummy.scale.set(s,h,s)
    dummy.rotation.y=i;dummy.updateMatrix();sparkle.setMatrixAt(i,dummy.matrix)
  }
  return function update(now,duo=false){
    const actor=player.avatar,p=actor.position,a=player.name,phase=player.phase
    const special=a==='Cast'||a==='Cheer'||a==='Dance'||duo
    const running=a==='Run'||a==='Walk'
    shadow.visible=actor.visible
    shadow.position.copy(p);shadow.position.y+=.031
    shadow.scale.setScalar(a==='Jump'?1-.39*Math.sin(Math.PI*phase):1)
    const t=now*.001
    sparkle.visible=actor.visible&&(special||running||a==='Jump')
    rune.visible=actor.visible&&special
    if(!running||!actor.visible)last=0
    relic.visible=crown.visible=actor.visible&&(a==='Cast'||duo)
    if(relic.visible){
      const side=actor.rotation.y+(violet?-1:1)
      relic.position.set(p.x+.72*Math.sin(side),p.y+1.12+.092*Math.sin(t*5),p.z+.72*Math.cos(side))
      relic.rotation.set(.06*Math.sin(t*5),actor.rotation.y+t*.65,0)
      crown.position.copy(relic.position)
      crown.rotation.y=t*2.8
      const zoom=duo?1.24:Math.max(.01,Math.sin(phase*Math.PI))**.4
      relic.scale.setScalar(zoom);crown.scale.setScalar(zoom)
    }
    if(!sparkle.visible)return
    if(special){
      const gain=duo?1.6:Math.max(.001,Math.sin(phase*Math.PI)**.5)
      rune.position.copy(p);rune.position.y+=.07+.04*Math.sin(t*4)
      rune.rotation.set(-1.571,0,t*1.28);rune.scale.setScalar(gain*1.04)
      gold.opacity=Math.min(1,gain*1.6)
      sparkle.count=72
      for(let i=0;i<72;i++){
        const turn=(i%24)/24,band=Math.floor(i/24)
        const u=t*3.44+turn*tau+band*2.094
        const r=(1.16-turn*.73)*gain
        const s=(.009+.033*(turn**2))*gain
        place(i,p.x+r*Math.sin(u),p.y+.08+turn*1.85+.18*Math.sin(u*2+t),p.z+r*Math.cos(u),s,s*1.86)
      }
    }else{
      if(!last||p.distanceToSquared(trail[0])>2)trail.forEach(q=>q.copy(p))
      if(now-last>27){last=now;trail.unshift(trail.pop().copy(p))}
      sparkle.count=trail.length
      for(let i=0;i<trail.length;i++){
        const q=trail[i],s=(.032-i*.00195)*(a==='Walk'?.56:1)
        place(i,q.x+.112*Math.sin(i*2),q.y+.14+i*.016,q.z+.1*Math.cos(i*3),s,s*1.7)
      }
    }
    sparkle.instanceMatrix.needsUpdate=true
  }
}

// Pair distinct visuals with the star shop's five swatches. The decoration
// shares a single instanced material and floats just behind the shoulders.
export function regalia(avatar,girl){
  const detail=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshStandardMaterial({roughness:.29,metalness:.15}),30)
  detail.frustumCulled=false
  avatar.add(detail)
  const o=new T.Object3D(),tone=new T.Color()
  const palettes=[[0,0],[0x7bff9e,0x139d70],[0xffc14c,0xb683ff],[0xffda59,0xe43858],[0x00ebff,0xd1f7ff]]
  return style=>{
    detail.visible=!!style
    if(!style)return
    let n=0
    const piece=(x,y,z,w,h,d,rot,i)=>{
      o.position.set(x,y+(girl?.15:0),z);o.rotation.z=rot;o.scale.set(w,h,d)
      o.updateMatrix();detail.setMatrixAt(n,o.matrix);detail.setColorAt(n++,tone.setHex(palettes[style][i]))
    }
    for(const s of [-1,1]){
      if(style===1)for(let i=0;i<3;i++)piece(s*(.37-i*.043),.99-i*.12,-.19,.061,.24-i*.034,.027,-s*(1+i*.37),i%2)
      if(style===2)for(let i=0;i<7;i++){
        const a=i*.385
        piece(s*(.29+.13*Math.sin(a)),.93+.21*Math.cos(a),-.23,.025,.056,.025,.13,i%2)
      }
      if(style===3)for(let i=0;i<4;i++)piece(s*(.17+i*.04),.876-i*.036,-.068,.092,.076,.097,-s*.43,i%2)
      if(style===4)for(let i=0;i<3;i++)piece(s*(.366-i*.031),1.055-i*.139,-.28,.079,.32-i*.044,.038,-s*(.72+i*.22),i%2)
    }
    detail.count=n;detail.instanceMatrix.needsUpdate=true;detail.instanceColor.needsUpdate=true
  }
}
