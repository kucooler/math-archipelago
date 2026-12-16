import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {EventEmitter} from 'node:events'
import {JSDOM} from 'jsdom'
import * as T from '../dist/three.min.js'
import {performer,poses,motions,releaseScene} from '../dist/stage.js'
import {pair,readPose,snapshot,roomAddress} from '../dist/link.js'
import {socialUI,social} from '../dist/social.js'
import {advance,canWalk} from '../dist/roam.js'
import {improveMap,improveRoom} from '../dist/gallery.js'
import {islands,room} from '../dist/journey.js'

const bytes=name=>readFileSync(new URL('../dist/models/'+name+'.glb',import.meta.url))
const parse=name=>new T.GLTFLoader().parseAsync(new Uint8Array(bytes(name)).buffer,'')
const pause=()=>new Promise(resolve=>setImmediate(resolve))
const embedded=()=>Object.fromEntries(['Atlas','Archipelago','Yize','Maiqi'].map(n=>[n,bytes(n).toString('base64')]))

test('packed avatars preserve ten clips, five face controls and composable expressions',async()=>{
  for(const name of ['Yize','Maiqi']){
    const data=await parse(name)
    const player=performer(data),face=[]
    assert.equal(data.animations.length,10)
    let parts=0
    player.avatar.traverse(o=>{if(o.isMesh)parts++;if(o.morphTargetDictionary)face.push(o)})
    assert.ok(parts<=16)
    const expression=key=>Math.max(...face.map(o=>o.morphTargetInfluences[o.morphTargetDictionary[key]]??0))
    assert.equal(face.length,5)
    for(const [motion] of poses){
      player.play(motion,true);player.tick(.52)
      assert.equal(player.name,motion)
      if(motion==='Smile'){assert.ok(expression('BlinkL')>.9);assert.ok(expression('BlinkR')>.9)}
      if(motion==='Wink'){assert.ok(expression('BlinkL')>.9);assert.equal(expression('BlinkR'),0)}
      if(['Smile','Wonder','Think'].includes(motion))assert.ok(expression(motion)>.9)
      player.tick(5)
      assert.equal(player.name,'Idle')
    }
    assert.deepEqual(Object.keys(player.actions).sort(),motions.slice(0,10).sort())
    assert.ok(bytes(name).length<1000000)
  }
})

test('distant and full models load, resize, animate and change the detailed wardrobe',async t=>{
  globalThis.academyModels=embedded()
  t.after(()=>delete globalThis.academyModels)
  const atlas=islands(false)
  atlas.layout(1.6)
  await improveMap(atlas,0,true,()=>{},()=>true)
  assert.ok(atlas.detail&&atlas.brass&&atlas.rotor)
  for(const aspect of [1.6,.62,1.3]){
    atlas.layout(aspect);atlas.align();atlas.sky(500,1)
    atlas.scene.updateMatrixWorld()
    atlas.scene.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)))
  }
  const closet=room(1,2)
  await improveRoom(closet,1,()=>{},()=>true)
  assert.ok(!closet.shell.visible&&closet.player)
  closet.choose(4);closet.player.tick(.3)
  assert.equal(closet.player.name,'Wave')
  assert.ok(bytes('Atlas').length<bytes('Archipelago').length*.6)
  releaseScene(closet.scene);releaseScene(atlas.scene)
})

test('same-device companion, emotes and cooperative spell work with device pairing turned off',async t=>{
  globalThis.academyModels=embedded()
  const {window}=new JSDOM('<main>'+socialUI(true)+'</main>'),ui=window.document.querySelector('main')
  const player=performer(await parse('Yize')),scene=new T.Scene()
  scene.add(player.avatar)
  player.avatar.position.set(0,.1,7)
  const ctrl=new window.AbortController(),messages=[],events=[]
  t.after(()=>{ctrl.abort();window.close();delete globalThis.academyModels;releaseScene(scene)})
  const session=social({scene,player,hero:0,style:0,ui,signal:ctrl.signal,renderer:true,
    notify:text=>messages.push(text),step:advance,walkable:canWalk,level:()=>.13,gesture:key=>events.push(key)})
  assert.equal(ui.querySelector('[data-fun=join]'),null)
  ui.querySelector('[data-fun=room]').click()
  ui.querySelector('[data-fun=follow]').click()
  for(let i=0;i<90&&!messages.length;i++)await new Promise(resolve=>setTimeout(resolve,15))
  assert.ok(messages[0]?.includes('麦琪'))
  let now=performance.now()-2250
  session.tick(now,.1)
  const buddy=scene.getObjectByName('Maiqi')
  const knee=buddy.getObjectByName('ShinL'),start=knee.quaternion.clone()
  const footAngles=[]
  for(let i=0;i<75;i++){
    player.avatar.position.z+=1.66/60
    session.tick(now+=1000/60,1/60)
    footAngles.push(knee.quaternion.angleTo(start))
  }
  assert.ok(Math.max(...footAngles)-Math.min(...footAngles)>.32)
  assert.ok(buddy.parent.position.distanceTo(player.avatar.position)<2.4)
  for(let i=0;i<60;i++)session.tick(now+=1000/60,1/60)
  assert.ok(!session.moving)
  ui.querySelector('[data-motion=Dance]').click()
  assert.deepEqual(events,['Dance'])
  session.act('Cast')
  assert.equal(session.tick(performance.now()+400,.1),true)
  assert.ok(messages.at(-1).includes('共鸣'))
  ui.querySelector('[data-fun=leave]').click()
  assert.equal(session.tick(performance.now(),.1),false)
})

test('room handshake admits two different profiles, quantizes poses and stops after abort',async t=>{
  const ctrl=new AbortController()
  t.after(()=>ctrl.abort())
  let code,ready=0
  const received=[]
  const params={signal:ctrl.signal,status:(s,n)=>{if(s==='invite')code=n;if(s==='ready')ready++},receive:p=>received.push(p)}
  const c=()=>Object.assign(new EventEmitter(),{open:true,close(){},destroy(){}})
  const one=c(),two=c(),a=c(),b=c()
  a.send=m=>queueMicrotask(()=>b.emit('data',m))
  b.send=m=>queueMicrotask(()=>a.emit('data',m))
  two.connect=()=>b
  const first=await pair({...params,role:0},()=>one)
  one.emit('open')
  assert.match(code,/^\d{10}$/)
  assert.match(await roomAddress(code),/^star-[0-9a-f]{32}$/)
  const second=await pair({...params,role:1,join:code},()=>two)
  one.emit('connection',a);two.emit('open')
  a.emit('open');b.emit('open');await pause()
  assert.equal(ready,2)
  first.send(snapshot({x:1.791,z:3},.711,'Cheer',1,0),100)
  second.send(snapshot({x:-7,z:15},2.21,'Wonder',3,2),100)
  await pause()
  assert.deepEqual(received.map(p=>p.action),['Cheer','Wonder'])
  assert.equal(received[0].x,1.79)
  assert.equal(readPose([0,0,0,0,-3,1]),undefined)
  assert.equal(readPose([0,0,0,999,1,2]),undefined)
  assert.equal(readPose({pin:'private'}),undefined)
  ctrl.abort()
  second.send(snapshot({x:-7,z:15},.7,'Wave',4,2),300)
  await pause()
  assert.equal(received.length,2)
})
