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
  const shimmer=wingLight(scene,player,violet)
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
    shimmer?.(now,duo)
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

// The painted wing facets are part of the rig. Recolour those facets along
// with the outfit instead of putting a second rigid accessory on the back.
export function regalia(avatar,girl){
  const crystals=[]
  avatar.traverse(o=>{
    if(o.isMesh&&o.material.name==='Aurora')crystals.push(o.material)
  })
  const hues=[0xffffff,0x82ffae,0xd698ff,0xff8674,0x85faff]
  const glints=[girl?0xd467ff:0x59dcff,0x37ff91,0x995bff,0xff8523,0x18edff]
  return style=>{
    for(const mat of crystals){
      mat.color.setHex(hues[style])
      mat.emissive.setHex(glints[style])
      mat.emissiveIntensity=.17
      mat.userData.glint=glints[style]
    }
  }
}

// Two draws per actor: a textured strip for both trails, a point batch for
// the two tip flares and detached stardust. All history is in world space.
export function wingLight(scene,player,girl){
  const tips=['TipL','TipR'].map(name=>player.avatar.getObjectByName(name))
  if(!tips.every(Boolean))return
  let prism
  player.avatar.traverse(o=>{if(o.isMesh&&o.material.name==='Aurora')prism=o.material})
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const n=20,samples=n*2
  const ribbons=new T.BufferGeometry(),dust=new T.BufferGeometry(),indices=[]
  const attr=(size,count)=>new T.Float32BufferAttribute(new Float32Array(size*count),size)
  const ends=attr(3,samples*2),uv=attr(2,samples*2),stars=attr(3,samples),age=attr(1,samples)
  const paths=tips.map(()=>Array.from({length:n},()=>new T.Vector3()))
  ends.setUsage(T.DynamicDrawUsage);stars.setUsage(T.DynamicDrawUsage)
  for(let k=0;k<samples;k++){
    const i=k%n,u=i/(n-1),v=k*2
    uv.setXY(v,u,-1);uv.setXY(v+1,u,1)
    if(i)indices.push(v-2,v-1,v,v-1,v+1,v)
    age.setX(k,u)
  }
  ribbons.setIndex(indices)
  ribbons.setAttribute('position',ends);ribbons.setAttribute('uv',uv)
  dust.setAttribute('position',stars);dust.setAttribute('age',age)
  const uniforms={tint:{value:new T.Color()},gain:{value:0},clock:{value:0}}
  const ribbon=new T.Mesh(ribbons,new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,transparent:true,depthWrite:false,
    vertexShader:`varying vec2 vUv;
      void main(){
        vUv=uv;
        vec4 v=modelViewMatrix*vec4(position,1.);
        v.y+=uv.y*(.064-.053*uv.x);
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`varying vec2 vUv; uniform vec3 tint; uniform float gain;
      void main(){
        float x=abs(vUv.y);
        float core=1.-smoothstep(.01,.23,x);
        float halo=1.-smoothstep(.0,1.,x);
        vec3 col=mix(tint,vec3(1.),core*.83);
        gl_FragColor=vec4(col,gain*(.58*halo+.41*core)*(1.-vUv.x));
        #include <colorspace_fragment>
      }`
  }))
  ribbon.material.forceSinglePass=true
  const embers=new T.Points(dust,new T.ShaderMaterial({
    uniforms,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`attribute float age; varying float fade;
      uniform float clock,gain;
      void main(){
        vec4 v=modelViewMatrix*vec4(position,1.);
        float flicker=.58+.42*sin(clock*4.+age*73.);
        fade=age==0.?1.:gain*(1.-age)*flicker;
        gl_PointSize=clamp((age==0.?184.+52.*gain:48.*flicker)/max(1.,-v.z),2.,92.);
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`varying float fade; uniform vec3 tint;
      void main(){
        vec2 xy=abs(gl_PointCoord-.5)*2.;
        float h=pow(max(0.,1.-length(xy)),3.);
        float glint=pow(max(0.,1.-min(xy.x,xy.y)),22.)*(1.-max(xy.x,xy.y));
        gl_FragColor=vec4(tint*h+vec3(glint),fade);
        #include <colorspace_fragment>
      }`
  }))
  ribbon.name='Wing wake';embers.name='Wing stars'
  ribbon.frustumCulled=embers.frustumCulled=false
  scene.add(ribbon,embers)
  const point=new T.Vector3()
  let stamp=-1,previous=0,power=0
  return (now,duo)=>{
    const elapsed=Math.max(0,now-previous)
    previous=now
    const active=player.avatar.visible
    if(!active){stamp=-1;power=0;ribbon.visible=embers.visible=false;return}
    const burst=duo||['Cast','Cheer','Dance','Jump'].includes(player.name)
    const target=burst?1:T.MathUtils.smoothstep(player.speed,.48,3.45)
    power+=(target-power)*(1-Math.exp(-.012*elapsed))
    uniforms.tint.value.setHex(prism?.userData.glint??(girl?0xe190ff:0x65f3ff))
    uniforms.gain.value=power;uniforms.clock.value=now*.001
    if(prism)prism.emissiveIntensity=reduced?.15:.144+.04*Math.sin(now*.003)+.27*power
    ribbon.visible=!reduced&&power>.025
    embers.visible=!reduced
    if(reduced)return
    const save=now-stamp>=20
    for(let side=0;side<2;side++){
      tips[side].getWorldPosition(point)
      const row=paths[side]
      if(stamp<0||elapsed>190||row[0].distanceToSquared(point)>1.44)row.forEach(v=>v.copy(point))
      if(save)row.unshift(row.pop())
      row[0].copy(point)
      for(let i=0;i<n;i++){
        const p=row[i],j=side*n+i,a=j*3.621+now*.0014,r=i*.006
        stars.setXYZ(j,p.x+r*Math.sin(a),p.y+r*Math.cos(2*a)-.00058*i*i,p.z+r*Math.cos(a))
        ends.setXYZ(j*2,p.x,p.y,p.z);ends.setXYZ(j*2+1,p.x,p.y,p.z)
      }
    }
    if(save||stamp<0)stamp=now
    stars.needsUpdate=ends.needsUpdate=true
  }
}
