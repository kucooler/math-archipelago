import {imageHeader} from '../scripts/image-header.js'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {JSDOM} from 'jsdom'
import * as T from '../dist/three.min.js'
import {fresh} from '../dist/learning.js'
import {canWalk,step,location,floor,boom} from '../dist/v7/path.js'
import {experience} from '../dist/v7/world.js'
import {interfaceFor} from '../dist/v7/interface.js'
import {family,constellation} from '../dist/v7/family.js'

const read=name=>readFileSync(new URL('../dist/v7/'+name,import.meta.url))
async function assets(lite=false){
  const data={cloud:new T.Texture(),dawn:read('dawn.bin')}
  globalThis.self=globalThis
  globalThis.createImageBitmap=imageHeader
  let length=0,setTriangles=0
  for(const name of ['Prince','Princess','Lingxiao','Nantian','Yaochi','Tiantai']){
    const reduced=lite&&!name.startsWith('Prince')
    const raw=read((reduced?'lite/':'')+name+'.glb')
    if(reduced)assert.ok(raw.length<read(name+'.glb').length)
    length+=raw.length
    data[name]=await new T.GLTFLoader().parseAsync(new Uint8Array(raw).buffer,'')
    const model=data[name]
    let bones=0,maps=0,meshes=0,triangles=0
    const expressions=new Set()
    model.scene.traverse(o=>{
      if(o.isBone)bones++
      if(!o.isMesh)return
      if(o.material.map?.image?.width>=1024)maps++
      if(o.material.name==='Hair Ink'){
        const {color,uv}=o.geometry.attributes
        assert.ok(color.normalized&&color.array instanceof Uint8Array)
        assert.ok(uv.count===color.count&&o.material.color.r===.125)
      }
      if(o.material.name==='Apricot'){
        const {position,uv}=o.geometry.attributes
        for(const name of ['SmirkL','SmirkR']){
          const i=o.morphTargetDictionary[name]
          assert.ok(o.geometry.morphAttributes.position[i].array.some(x=>Math.abs(x)>.00015))
        }
        assert.equal(uv.count,position.count)
        assert.ok(uv.array.every(c=>c>=0&&c<=1))
        let min=1,max=0
        for(let i=0;i<uv.count;i++){
          min=Math.min(min,uv.getX(i));max=Math.max(max,uv.getX(i))
        }
        assert.ok(max-min>.12,'light path lengths must vary across skin')
      }
      for(const key in o.morphTargetDictionary)expressions.add(key)
      triangles+=o.geometry.index.count/3
      meshes++
      assert.ok(o.geometry.attributes.position.array.every(Number.isFinite))
    })
    if(!name.startsWith('Prince'))setTriangles+=triangles
    if(name.startsWith('Prince')){
      assert.ok(triangles<=(name==='Prince'?210000:258000),name+' triangle budget')
      assert.equal(model.animations.length,11)
      assert.ok(model.animations.some(a=>a.name==="Welcome"&&a.duration>2))
      assert.ok(meshes<=20&&bones>=(name==="Prince"?66:74)&&maps>=2)
      assert.equal(expressions.size,41)
      const required=['SweepL','SweepR','Nape','TrainL','Silk2R','HemFrontL','HemFrontR','HemTrainL','HemTrainR']
      if(name==='Princess')required.push('Ponytail','Plume1','Plume2','Plume3')
      for(const bone of required)assert.ok(model.scene.getObjectByName(bone)?.isBone,bone)
    }else if(name==='Yaochi'){
      for(let i=1;i<=7;i++)assert.ok(model.scene.getObjectByName('Koi_'+i))
    }else if(name==='Nantian'){
      assert.ok(meshes<=6&&model.scene.children.some(o=>o.name.startsWith('Gate_')))
    }else assert.ok(meshes<=5)
  }
  assert.ok(length+data.dawn.length<(lite?16:21)*1024**2)
  if(lite)assert.ok(setTriangles<400000)
  return data
}

test('a continuous route across the white bridge, through the gates and back',()=>{
  const p={x:0,y:0,z:30}
  const seen=new Set()
  for(let k=0;k<1450;k++){
    const y=p.y
    step(p,0,-.05)
    assert.ok(Math.abs(p.y-y)<.15)
    seen.add(location(p.x,p.z))
  }
  assert.equal(p.y,12)
  assert.ok(p.z>=-37.66&&p.z< -37.5)
  assert.equal(seen.size,7)
  step(p,0,67)
  assert.equal(location(p.x,p.z),'莲华台')
  assert.ok(!canWalk(3.18,12)&&!canWalk(11,5)&&!canWalk(4,-31.4)&&!canWalk(1.41,11)&&!canWalk(2,12.46)&&!canWalk(2.21,18))
  assert.equal(floor(-9,4),.17)
  const arm=boom({x:4,y:13.4,z:-33},{x:0,y:0,z:1},5)
  assert.ok(arm>.4&&arm<1.2)
  // The terrace railing has an opening where it joins the bridge.
  assert.equal(boom({x:0,y:1.15,z:23},{x:0,y:0,z:1},4.2),4.2)
})

test('constellation never credits retries or skipped questions, difficulty progress is independent',()=>{
  const chart=constellation()
  for(const [i,limit] of [9,19,99].entries()){
    for(let j=0;j<7;j++){
      chart.next(i)
      assert.equal(chart.count,j)
      const q=chart.next()
      assert.ok(q.expr.split(' × ').every(n=>Number(n)<=limit))
      assert.equal(chart.answer(-1),false)
      assert.equal(chart.count,j)
      assert.equal(chart.answer(q.value),true)
      assert.equal(chart.answer(q.value),undefined)
      assert.equal(chart.count,j+1)
    }
  }
  chart.restart()
  assert.equal(chart.count,0)
})

test('family accounting honours pauses and limits, preserves stars and the selected child',()=>{
  let state=fresh()
  const store={getItem:()=>JSON.stringify(state),setItem:(k,v)=>{state=JSON.parse(v)}}
  state.profiles[0].day.ms=1799000
  const b=family(store)
  b.advance(520)
  state.profiles[0].stars=80
  state.profiles[0].paused=true
  assert.match(b.advance(800).blocked,/暂停/)
  state.profiles[0].paused=false
  assert.match(b.advance(650).blocked,/用完/)
  assert.equal(state.profiles[0].stars,80)
  assert.equal(state.profiles[0].day.ms,1800000)
  state.current=1
  assert.match(b.advance(10,true).blocked,/切换/)
  assert.equal(state.profiles[1].day.ms,0)
})

test('packed cast and courtyard, touch, switching, expressions, outfits and the seven stars',async t=>{
  const renderer={shadowMap:{}}
  const models=await assets(true)
  const game=experience(renderer,models,true)
  const {window}=new JSDOM(read('index.html'),{pretendToBeVisual:true,url:'https://example.org/v7/'})
  const {document}=window
  Object.assign(globalThis,{window,document,innerWidth:1024,innerHeight:768,matchMedia:()=>({matches:false})})
  const $=q=>document.querySelector(q),click=q=>$(q).click()
  const sheet=$('#sheet')
  sheet.showModal=()=>sheet.open=true
  sheet.close=()=>sheet.open=false
  const saved=new Map([['film',true]])
  const ui=interfaceFor(game,family(window.localStorage),{
    get:(id,fallback)=>saved.get(id)??fallback,
    set:(id,v)=>saved.set(id,v)
  })
  t.after(()=>window.close())
  game.resize(768,1024)
  const tick=()=>{game.tick(1/30,...ui.axes());ui.refresh()}
  for(let i=0;i<51;i++)tick()
  assert.ok(game.opening&&$('#hud').hidden)
  for(let n=0;n<215;n++)tick()
  assert.ok(game.camera.position.y<1.22&&game.camera.position.z<34&&game.camera.fov>60)
  click('#skip')
  assert.ok(game.camera.position.y<1.22&&game.camera.position.z<34&&game.camera.fov>60)
  game.resize(1024,768)
  assert.ok(!game.opening&&!$('#hud').hidden)
  assert.ok($('#hud').classList.contains('welcome'))
  click('#depart')
  assert.ok(!$('#hud').classList.contains('welcome'))
  const stick=$('#stick')
  stick.setPointerCapture=()=>{}
  stick.getBoundingClientRect=()=>({width:110,height:110,left:0,top:0})
  stick.onpointerdown({pointerId:3,clientX:55,clientY:0})
  assert.ok(ui.axes()[1]< -4)
  for(let i=0;i<60;i++)tick()
  assert.equal(game.pair.hero.player.name,'Run')
  assert.equal(game.pair.friend.player.name,'Run')
  const position=game.pair.friend.body.position.clone()
  click('[data-hero="1"]')
  assert.equal(game.pair.active,1)
  tick()
  assert.ok(game.pair.hero.body.position.distanceTo(position)<.17)
  const last=game.pair.friend.body.position.clone()
  for(let i=0;i<430;i++){
    tick()
    const q=game.pair.friend.body.position
    assert.ok(last.distanceTo(q)<.25)
    assert.ok(canWalk(q.x,q.z))
    last.copy(q)
  }
  stick.onpointerup({pointerId:3})
  for(let i=0;i<22;i++)tick()
  assert.equal(game.area,'凌霄宝殿')
  assert.ok(!$('#hall').hidden)
  assert.equal(game.pair.friend.body.position.y,12)
  assert.ok(Math.abs(game.pair.hero.body.position.x-game.pair.friend.body.position.x)>1.24)
  click('#silks');click('#swatches button:nth-child(3)')
  assert.equal(saved.get('silk1'),2)
  click('#mood');click('#express button:nth-child(7)')
  for(let i=0;i<12;i++)tick()
  assert.equal(game.pair.hero.player.name,'Wink')
  assert.equal(game.portrait,2)
  click('#back')
  click('#skyMap')
  assert.ok(sheet.open&&!ui.paused)
  click('#next')
  for(let i=0;i<7;i++){
    const [a,b]=$('#sum').textContent.split(' = ')[0].split(' × ').map(Number)
    const answer=[...document.querySelectorAll('#answers button')].find(o=>Number(o.textContent)===a*b)
    answer.click()
    assert.equal(document.querySelectorAll('#chart .lit').length,i+1)
    if(i<6)click('#next')
  }
  click('#finish')
  assert.ok(game.magic>4&&game.pair.actors.every(o=>o.player.name==='Cast'))
  click('#menu')
  assert.ok(sheet.open&&ui.paused)
  click('#resume')
  assert.ok(!sheet.open&&!ui.paused)
  game.resize(768,1024)
  for(let i=0;i<184;i++)tick()
  assert.equal(game.magic,0)
  assert.ok(game.camera.position.toArray().every(Number.isFinite))
  window.dispatchEvent(new window.KeyboardEvent('keydown',{code:'KeyS'}))
  assert.ok(ui.axes()[1]>1)
  window.dispatchEvent(new window.Event('blur'))
  assert.deepEqual(ui.axes(),[0,0])
})

test('the first playable frame has both new rigs, correct hands and complete poses without a model swap',async t=>{
  const {window}=new JSDOM(read('index.html'),{url:'https://example.org/v7/',pretendToBeVisual:true})
  const {document}=window
  Object.assign(globalThis,{window,document,innerWidth:1280,innerHeight:720})
  t.after(()=>window.close())
  const game=experience({shadowMap:{}},await assets(),false)
  game.resize(1280,720)
  const ui=interfaceFor(game,family(window.localStorage),{get:(key,defaultValue)=>defaultValue,set(){}})
  game.tick(1/120)
  assert.ok(!game.opening&&document.querySelector('#hud').classList.contains('welcome'))
  const actors=game.pair.actors.map(o=>o.body)
  for(const actor of game.pair.actors){
    const action=actor.player.actions.Welcome
    assert.equal(action.getEffectiveWeight(),1)
    assert.ok(action.isRunning())
    assert.ok(actor.body.getObjectByName('HandR')&&actor.body.getObjectByName('HandL'))
  }
  for(const name of ['丹凤羽扇','青玉狮钮玺'])assert.ok(game.scene.getObjectByName(name).visible)
  const canvas=document.querySelector('#world')
  canvas.setPointerCapture=()=>{}
  for(const [i,x] of [310,1030].entries()){
    canvas.onpointerdown({button:0,pointerId:2,clientX:x,clientY:220})
    canvas.onpointerup({pointerId:2,clientX:x,clientY:220})
    for(let j=0;j<36;j++)game.tick(1/30)
    ui.refresh()
    assert.ok(game.closeup&&!document.querySelector('#compose').hidden)
    assert.ok(Math.abs(game.camera.position.x-(i?.718:-.632))<.04)
    assert.equal(game.pair.active,0)
    document.querySelector('#compose').click()
    assert.ok(!game.closeup)
    for(let j=0;j<36;j++)game.tick(1/30)
  }
  for(const [width,height] of [[1280,720],[1024,768],[768,1024]]){
    game.resize(width,height)
    for(let j=0;j<36;j++)game.tick(1/30)
    game.camera.updateMatrixWorld()
    for(const body of actors){
      for(const height of [.06,1.53]){
        const screen=body.position.clone().add(new T.Vector3(0,height,0)).project(game.camera)
        assert.ok(Math.abs(screen.x)<.9&&Math.abs(screen.y)<1)
      }
    }
  }
  window.dispatchEvent(new window.KeyboardEvent('keydown',{code:'KeyW'}))
  for(let j=0;j<27;j++)game.tick(1/30,...ui.axes())
  assert.ok(!document.querySelector('#hud').classList.contains('welcome'))
  game.pair.actors.forEach(({body,player},i)=>{
    assert.equal(body,actors[i])
    assert.ok(player.actions.Welcome.getEffectiveWeight()<.001)
  })
  assert.equal(game.scene.getObjectByName('丹凤羽扇').visible,false)
  game.orbit(-1.1,-.22,.8)
  for(let j=0;j<146;j++){
    game.tick(1/30,4.15*Math.sin(1.1),-4.15*Math.cos(1.1))
    const p=game.camera.position
    if(Math.abs(p.x)>1.96&&p.z>12.5&&p.z<25.8)assert.ok(p.y>=2.3)
  }
})

test('the longer approach keeps the camera clear of the gate and the new stair lanterns',()=>{
  assert.ok(!canWalk(3.1,-4.1))
  assert.ok(canWalk(-2.45,-4.1))
  assert.ok(!canWalk(1.93,12.47))
  assert.ok(canWalk(1.12,12.47))
  assert.ok(boom({x:0,y:1.38,z:9.23},{x:0,y:.78,z:.625},4.5)<2.3)
  assert.ok(boom({x:0,y:1.38,z:9.23},{x:0,y:.17,z:.985},4.5)>4)
  const point={x:0,y:0,z:0}
  for(let i=0;i<60;i++){
    step(point,0,-.4)
    assert.ok(Math.abs(point.y-(i+1)*.16)<.12)
  }
})

test('spring motion agrees at 30, 60 and 120 Hz and settles after braking',async()=>{
  const {Spring}=await import('../dist/v7/inertia.js')
  let ref
  for(const hz of [30,60,120]){
    const spring=new Spring(14,.59)
    const out=[]
    for(let i=0;i<hz*2;i++){
      out.push(spring.step(i<hz/2?1:0,1/hz))
      if(ref&&i%(hz/30)===hz/30-1)assert.ok(Math.abs(out[i]-ref[Math.floor(i*30/hz)])<1e-10)
    }
    assert.ok(out[Math.floor(hz/2)]>.74)
    assert.ok(Math.max(...out)<1.11)
    assert.ok(Math.abs(spring.x)<.00001)
    ref??=out
  }
})

test('turn, acceleration and braking affect secondary joints without cumulative rotation drift',async()=>{
  globalThis.self=globalThis
  globalThis.createImageBitmap=imageHeader
  const {inertia}=await import('../dist/v7/inertia.js')
  const {scene:body}=await new T.GLTFLoader().parseAsync(new Uint8Array(read('Princess.glb')).buffer,'')
  const player={speed:0,stride:0},motion=inertia(body,player,true)
  const keys=['Nape','SweepL','Plume1','Plume3','FrontR','TrainL','Silk2L','Ribbon2R','HemFrontL','HemTrainR']
  const joints=keys.map(key=>body.getObjectByName(key))
  const bind=joints.map(j=>j.quaternion.clone().normalize())
  function advance(speed,n,turn=0){
    for(let i=0;i<n;i++){
      motion.restore()
      body.rotation.y+=turn
      player.speed=speed
      player.stride+=speed/100
      motion.update(1/60,0)
      for(const j of joints)assert.ok(Math.abs(1-j.quaternion.length())<.0001)
    }
    return joints.map(j=>j.quaternion.clone().normalize())
  }
  const resting=advance(0,60)
  const run=advance(4.12,42,.053)
  const stop=advance(0,5)
  const still=advance(0,100)
  for(const [i,key] of keys.entries()){
    assert.ok(resting[i].angleTo(run[i])>.012,key)
    assert.ok(stop[i].angleTo(still[i])>.011,key)
  }
  motion.restore()
  for(const [i,q] of bind.entries())assert.ok(q.angleTo(joints[i].quaternion.clone().normalize())<.00001)
})

test('the depth and reflection passes use a smaller index, leaving the main pass intact',async()=>{
  const {simplifyPasses}=await import('../dist/v7/shadows.js')
  const geometry=new T.SphereGeometry(.31,68,48)
  const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial())
  const main=geometry.index
  mesh.castShadow=true
  simplifyPasses(mesh,true)
  mesh.onBeforeShadow()
  const proxy=geometry.index
  assert.ok(proxy.count<main.count*.85&&proxy.count>0)
  assert.ok(proxy.array.every(i=>i<geometry.attributes.position.count))
  mesh.onAfterShadow()
  assert.equal(geometry.index,main)
  mesh.onBeforeRender(null,null,{userData:{jadeReflection:true}})
  assert.equal(geometry.index,proxy)
  mesh.onAfterRender()
  assert.equal(geometry.index,main)
})

test('folded triangles in the proxy keep one copy per winding and restore the portrait',async()=>{
  const {clusteredIndex,simplifyPasses}=await import('../dist/v7/shadows.js')
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute([0,0,0, 0,1,0, 1,0,0, .001,.001,0],3))
  g.setIndex(Array.from({length:150},()=>[0,1,2,1,2,3,2,0,1,2,1,0,0,2,3]).flat())
  const main=g.index
  assert.deepEqual([...clusteredIndex(g,.023).array],[0,1,2,0,2,1])
  const mesh=new T.Mesh(g,new T.MeshBasicMaterial({name:'Apricot'}))
  mesh.morphTargetDictionary={Smile:0}
  mesh.castShadow=true
  simplifyPasses(mesh,true)
  mesh.onBeforeRender(null,null,{userData:{jadeReflection:true}})
  assert.equal(g.index.count,6)
  mesh.onAfterRender()
  assert.equal(g.index,main)
})

test('optics resize with the drawing buffer, switch precision and restore the previous target',async()=>{
  const {lens}=await import('../dist/v7/lens.js')
  for(const [lite,supported] of [[true,true],[false,false],[false,true]]){
    const previous={},seen=[]
    let current=previous,width=1024,height=768,fail=false
    const renderer={
      extensions:{has:()=>supported},
      getDrawingBufferSize:out=>out.set(width,height),
      getRenderTarget:()=>current,
      setRenderTarget:target=>{current=target},
      compileAsync:async()=>assert.ok(current.depthTexture),
      render(obj){
        if(fail)throw Error('interrupted')
        seen.push([current.width,current.height])
        if(current===previous){
          assert.equal(obj.material.uniforms.focus.value,.79)
          assert.equal(obj.material.uniforms.texel.value.x,1/width)
        }
      }
    }
    const scene=new T.Scene(),camera=new T.PerspectiveCamera()
    const film=lens(renderer,lite)
    assert.equal(film.hdr,supported&&!lite)
    await film.prepare(scene,camera)
    assert.equal(current,previous)
    for(const size of [[1024,768],[768,1024],[579,911]]){
      ;[width,height]=size
      film.render(scene,camera,.79)
      assert.equal(current,previous)
      assert.equal(seen.length,4)
      assert.deepEqual(seen[0],size)
      assert.equal(seen[1][0],Math.ceil(width/(lite?3:2)))
      assert.ok(seen[1][1]>seen[2][1])
      seen.length=0
    }
    fail=true
    assert.throws(()=>film.render(scene,camera,.79),/interrupted/)
    assert.equal(current,previous)
    film.dispose()
  }
})

test('the hair atlas is shared and mipmapped, with independent pigment, tilt, sheen and clump variation',async()=>{
  const {filaments}=await import('../dist/v7/filaments.js')
  const atlas=filaments()
  assert.equal(atlas,filaments())
  assert.equal(atlas.generateMipmaps,true)
  assert.equal(atlas.minFilter,T.LinearMipmapLinearFilter)
  const data=atlas.image.data
  for(let c=0;c<4;c++){
    const values=new Set()
    for(let i=c;i<data.length;i+=4)values.add(data[i])
    assert.ok(values.size>100)
  }
})

test('dawn probes interpolate over the bridge and distinguish the covered hall from the terrace',async()=>{
  const {width,height,depth,probeVolume,sampleProbes}=await import('../dist/v7/radiance.js')
  const data=read('dawn.bin'),size=width*height*depth*4
  assert.equal(data.length,size*2)
  assert.throws(()=>probeVolume(data.subarray(1)),/Incomplete/)
  const map=probeVolume(data)
  for(const tex of [map.radiance.value,map.direction.value]){
    assert.ok(tex.isData3DTexture)
    assert.equal(tex.minFilter,T.LinearFilter)
    assert.equal(tex.image.data.length,size)
  }
  const sample=(x,y,z)=>{
    const color=new T.Vector4(),moment=new T.Vector4()
    sampleProbes(data,x,y,z,color,moment)
    const channels=[...color.toArray(),...moment.toArray()]
    assert.ok(channels.every(v=>v>=0&&v<1.00001))
    return channels
  }
  const terrace=sample(0,1.92,30),hall=sample(0,13.92,-34)
  assert.ok(terrace[3]>.85&&hall[3]<.12)
  assert.ok(terrace[7]>hall[7]+.25)
  assert.ok(terrace[2]>terrace[0]&&hall[0]>hall[2])
  const left=sample(-1,1.92,30),half=sample(-.5,1.92,30)
  for(let i=0;i<8;i++)assert.ok(Math.abs(half[i]-(left[i]+terrace[i])/2)<1e-6)
  for(const z of [0,-24,-28,11,36,-42]){
    const y=floor(0,z)+1.14
    const a=sample(0,y,z-.0001),b=sample(0,y,z+.0001)
    assert.ok(a.every((v,i)=>Math.abs(v-b[i])<.001))
  }
  sample(100,100,-100)
})

test('focus gives one delayed asymmetric smile, with eyelids independent of the mouth',async()=>{
  const {expression}=await import('../dist/v7/expression.js')
  for(const girl of [false,true])for(const fps of [30,60,120]){
    function face(...names){
      return {morphTargetDictionary:Object.fromEntries(names.map((k,i)=>[k,i])),
        morphTargetInfluences:names.map(()=>0)}
    }
    const mouth=face('Smile','SmirkL','SmirkR'),cheek=face('Smile','SmirkL','SmirkR')
    const brow=face('InnerUpR'),eye=face('BlinkL','Smile','SquintL','WideL','LookLeft','LookRight','LookUp','LookDown')
    const express=expression({name:'Idle',speed:0},[mouth,cheek,brow,eye],girl)
    let t=0
    const advance=(frames,watch=true)=>{
      for(let j=0;j<frames;j++){
        express.focus(0,0,watch)
        t+=1/fps
        const head=express(1/fps,t,1,0,0)
        assert.ok(Object.values(head).every(v=>Math.abs(v)<.2))
        assert.deepEqual(mouth.morphTargetInfluences,cheek.morphTargetInfluences)
      }
    }
    advance(.4*fps)
    const start=mouth.morphTargetInfluences[0]
    assert.ok(brow.morphTargetInfluences[0]>.45&&eye.morphTargetInfluences[3]>.55)
    advance(.6*fps)
    assert.ok(mouth.morphTargetInfluences[0]>start+.25)
    assert.ok(mouth.morphTargetInfluences[girl?2:1]>.30)
    eye.morphTargetInfluences[0]=1
    advance(1)
    assert.ok(eye.morphTargetInfluences.slice(1).every(v=>v===0)&&mouth.morphTargetInfluences[0]>.7)
    eye.morphTargetInfluences[0]=0
    advance(3*fps)
    assert.ok(brow.morphTargetInfluences[0]<.15&&eye.morphTargetInfluences[3]<.01)
    advance(.4*fps,false);advance(.4*fps)
    assert.ok(brow.morphTargetInfluences[0]>.45)
  }
})
