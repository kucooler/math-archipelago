import * as T from './three.min.js'

export async function model(name,signal){
  const source=globalThis.academyModels?.[name]
  let bytes
  if(source){
    if(Uint8Array.fromBase64)bytes=Uint8Array.fromBase64(source).buffer
    else{
      const str=atob(source),data=new Uint8Array(str.length)
      for(let i=0;i<str.length;i++)data[i]=str.charCodeAt(i)
      bytes=data.buffer
    }
  }else{
    const res=await fetch('models/'+name+'.glb',{signal})
    if(!res.ok)throw Error('模型读取失败 '+name)
    bytes=await res.arrayBuffer()
  }
  signal?.throwIfAborted?.()
  return new T.GLTFLoader().parseAsync(bytes,'')
}

const swatches=[null,0x0c9f6e,0x7653d9,0xd22e4b,0x20bdce]
export function dress(actor,style){
  actor.traverse(o=>{
    if(!o.isMesh||!['Blue','Plum','Violet'].includes(o.material.name))return
    const m=o.material
    m.userData.base??=m.color.getHex()
    m.color.setHex(swatches[style]||m.userData.base)
  })
}

export const poses=[
  ['Wave','挥手'],['Cheer','欢呼'],['Dance','跳舞'],['Think','思考'],['Bow','鞠躬'],
  ['Smile','大笑'],['Wink','眨眼'],['Wonder','惊讶']
]
export const motions=['Idle','Walk','Run','Jump','Cast',...poses.map(p=>p[0])]
export function performer(student,style=0){
  const avatar=student.scene,face=[]
  const mixer=new T.AnimationMixer(avatar)
  const actions=Object.fromEntries(student.animations.map(clip=>[clip.name,mixer.clipAction(clip)]))
  avatar.traverse(o=>{
    if(o.isMesh){o.frustumCulled=false;o.castShadow=true;o.receiveShadow=false}
    if(o.morphTargetDictionary)face.push(o)
  })
  dress(avatar,style)
  // The two movement tracks share foot contact phases. Evaluate both at
  // the same normalized distance while blending through a change of gait.
  const longLegs=!!avatar.getObjectByName('Ponytail')
  const stepLength=longLegs?[1.16,2.19]:[1.02,1.94]
  const {Idle,Walk,Run}=actions
  const layers=Object.values(actions)
  let ready=false
  function startMixer(){
    if(ready)return
    ready=true
    for(const clip of layers)clip.setEffectiveWeight(clip===Idle?1:0)
    Idle.play()
    Walk.setEffectiveTimeScale(0).play()
    Run.setEffectiveTimeScale(0).play()
  }
  let animation='Idle',locked=0,life=0,blinkAt=2.2,time=0,period=1.96
  let stride=.17,pace=0,blend=0,solo=null
  function play(name,single=false){
    startMixer()
    if(!single&&!locked&&name===animation)return
    animation=name;time=0
    solo=single?actions[name]:null
    if(solo){
      solo.reset().setLoop(T.LoopOnce,1).play()
      solo.clampWhenFinished=true
    }
    period=solo?Math.max(.1,solo.getClip().duration-.1):1.96
    locked=single?period:0
  }
  function tick(dt,base='Idle',speed=base==='Run'?4.1:base==='Walk'?1.66:0){
    startMixer()
    life+=dt;time+=dt;locked=Math.max(0,locked-dt)
    if(!locked)play(base)
    const actual=Math.min(5.6,Math.max(0,speed))
    pace+=(actual-pace)*(1-Math.exp(-23*dt))
    const walk=T.MathUtils.smoothstep(pace,.015,.6)
    const run=T.MathUtils.smoothstep(pace,1.69,2.84)
    blend+=(run-blend)*(1-Math.exp(-17*dt))
    const meters=stepLength[0]+(stepLength[1]-stepLength[0])*blend
    // Freeze when blocked. Partial stick pressure shortens the steps by
    // mixing in the standing pose rather than letting the feet slide.
    if(actual>.012)stride=(stride+dt*Math.min(2.53,Math.max(.54,actual/meters)))%1
    Walk.time=stride*Walk.getClip().duration
    Run.time=stride*Run.getClip().duration
    const f=1-Math.exp(-(solo?23:28)*dt)
    for(const clip of layers){
      const target=solo?Number(clip===solo):clip===Walk?walk*(1-blend):clip===Run?walk*blend:clip===Idle?1-walk:0
      const w=clip.weight+(target-clip.weight)*f
      clip.setEffectiveWeight(w<.0001?0:w)
      if(!target&&w<.0001&&clip!==Idle&&clip!==Walk&&clip!==Run&&clip.isScheduled())clip.stop()
    }
    mixer.update(dt)
    if(life>blinkAt+.18)blinkAt=life+2.6+.98*Math.sin(life*2.7)
    const blink=Math.max(0,1-Math.abs(life-blinkAt-.08)/.081)
    const weight=locked?Math.min(1,time*5.5,locked*4):0
    let left=blink,right=blink,smile=.08,think=0,wonder=0
    switch(animation){
      case 'Smile':left=right=weight;smile=weight;break
      case 'Wink':left=weight;smile=.74*weight;break
      case 'Think':think=weight;break
      case 'Wonder':case 'Cast':wonder=weight;break
      case 'Cheer':case 'Dance':case 'Wave':smile=.95*weight;break
      case 'Bow':left=right=weight;smile=.35;break
      case 'Run':case 'Jump':smile=.44;break
    }
    const target={BlinkL:left,BlinkR:right,Smile:smile,Think:think,Wonder:wonder}
    for(const m of face)for(const [key,i] of Object.entries(m.morphTargetDictionary)){
      if(key in target)m.morphTargetInfluences[i]=target[key]
    }
  }
  return {avatar,mixer,actions,play,tick,get speed(){return pace},get stride(){return stride},get name(){return animation},get locked(){return locked},get phase(){return Math.min(1,time/period)}}
}

// A shell around the camera. The upper sky and two cloud decks have different
// parallax. One mipmapped noise texture is shared by all five octaves.
function skyDome(){
  let seed=27
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296
  const bytes=new Uint8Array(128*128*4)
  for(let i=0;i<bytes.length;i++)bytes[i]=random()*256
  const field=new T.DataTexture(bytes,128,128,T.RGBAFormat)
  field.wrapS=field.wrapT=T.RepeatWrapping;field.magFilter=T.LinearFilter
  field.minFilter=T.LinearMipmapLinearFilter;field.generateMipmaps=true;field.needsUpdate=true
  const material=new T.ShaderMaterial({depthWrite:false,side:T.BackSide,uniforms:{
    noiseTex:{value:field},night:{value:0},clock:{value:0}},
    vertexShader:`varying vec3 vRay;
    void main(){
      vRay=position;
      vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
      gl_Position=p.xyww;
    }`,
    fragmentShader:`varying vec3 vRay;
    uniform sampler2D noiseTex;
    uniform float clock,night;
    float clouds(vec2 p){
      p*=.0078125;
      return texture2D(noiseTex,p).x*.49+texture2D(noiseTex,p*2.31).y*.26+
        texture2D(noiseTex,p*4.73).z*.14+texture2D(noiseTex,p*9.5).w*.075+
        texture2D(noiseTex,p*21.9).r*.035;
    }
    void main(){
      vec3 d=normalize(vRay);
      float el=d.y;
      float warm=pow(max(dot(d,normalize(vec3(-.62,.28,-.78))),0.),5.);
      vec3 blue=mix(vec3(.035,.27,.84),vec3(.043,.02,.24),night);
      vec3 haze=mix(vec3(.73,.82,1.),vec3(.32,.17,.7),night);
      vec3 color=mix(haze,blue,smoothstep(-.24,.52,el));
      color+=vec3(.92,.36,.1)*warm*(1.-.7*night);
      float star=texture2D(noiseTex,d.xy*2.3+d.z*.4).g;
      color+=night*vec3(.81,.89,1.)*smoothstep(.921,1.,star)*2.4;
      vec2 uv=d.xz/(.19+abs(el))*4.5+cameraPosition.xz*.021;
      uv.x+=clock*.022;
      float density=clouds(uv);
      float edge=smoothstep(.41,.56,density-el*.48);
      float bright=smoothstep(.38,.72,clouds(uv+vec2(-.19,.072)));
      vec3 flank=mix(vec3(.32,.49,.92),vec3(.146,.095,.45),night);
      vec3 cloud=mix(flank,mix(vec3(1.,.98,.97),vec3(.89,.57,.96),night),bright);
      cloud+=vec3(.4,.16,.045)*warm;
      color=mix(color,cloud,edge*.92);
      color+=vec3(1.,.83,.56)*pow(warm,31.)*(1.-night*.74);
      gl_FragColor=vec4(color,1.);
      #include <colorspace_fragment>
    }`})
  const sky=new T.Mesh(new T.SphereGeometry(1,24,14),material)
  sky.frustumCulled=false;sky.renderOrder=50
  material.addEventListener('dispose',()=>field.dispose())
  return sky
}
function pinpoints(count,radius){
  const data=new Float32Array(count*3),geometry=new T.BufferGeometry()
  for(let i=0;i<count;i++){
    data[3*i]=Math.sin(i*31.77)*radius
    data[3*i+1]=(i*3.05)%12-2
    data[3*i+2]=Math.cos(i*7.29)*radius
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(data,3))
  const material=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{clock:{value:0},size:{value:116}},
    vertexShader:`uniform float clock,size; varying float glow;
      void main(){
        float i=position.x*6.4;
        glow=.5+.5*sin(i+clock*2.);
        vec3 p=position+vec3(sin(clock*.42+i)*.22,cos(i+clock*.55)*.66,sin(i+clock*.52)*.44);
        vec4 v=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp(size*(.6+glow)/max(1.,-v.z),2.,26.);
      }`,
    fragmentShader:`varying float glow;
      void main(){
        vec2 p=abs(gl_PointCoord-.5)*2.;
        float g=pow(max(0.,1.-length(p)),2.);
        float s=pow(max(0.,1.-min(p.x,p.y)),18.)*(1.-max(p.x,p.y));
        gl_FragColor=vec4(1.,.87,.54,(g+s)*glow);
      }`})
  return new T.Points(geometry,material)
}
export function atmosphere(scene,map=false){
  const sky=skyDome(),dust=pinpoints(map?210:500,map?9:24)
  const rim=new T.DirectionalLight(0xffce91,1.52)
  rim.position.set(4,5,-8)
  scene.add(sky,dust,rim)
  return (now,night)=>{
    sky.material.uniforms.clock.value=now*.001
    sky.material.uniforms.night.value=night?1:0
    dust.material.uniforms.clock.value=now*.001
    rim.color.setHex(night?0xc1b6ff:0xffd1a0)
    rim.intensity=night?1.75:1.18
  }
}
export function placeLighting(scene,night,shadow=false){
  const sun=new T.DirectionalLight(night?0xffdaa5:0xffebd6,night?1.93:2.42)
  sun.position.set(-11,18,8)
  sun.castShadow=shadow
  Object.assign(sun.shadow.camera,{left:-15,right:15,top:15,bottom:-15,near:.2,far:62})
  sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.00032;sun.shadow.normalBias=.023
  const fill=new T.HemisphereLight(night?0xbac9ff:0xfff5f0,night?0xbd91ed:0xbacaf3,night?1.19:1.56)
  const warm=new T.PointLight(0xffb55e,50,9)
  warm.position.set(0,3,-4)
  scene.add(sun,sun.target,fill,warm)
  return {sun,fill,warm}
}
export function releaseScene(scene){
  const resources=new Set()
  scene.traverse(o=>{
    if(o.geometry)resources.add(o.geometry)
    if(o.material)resources.add(o.material)
    if(o.skeleton)resources.add(o.skeleton)
    if(o.isInstancedMesh)resources.add(o)
    if(o.shadow)resources.add(o.shadow)
  })
  resources.forEach(r=>r.dispose())
}
