import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {JSDOM} from 'jsdom'
import * as T from '../dist/three.min.js'
import {advance,area,canWalk,explore,ports,setUp} from '../dist/roam.js'

const read=name=>readFileSync(new URL('../dist/models/'+name+'.glb',import.meta.url))
const parse=name=>new T.GLTFLoader().parseAsync(new Uint8Array(read(name)).buffer,'')

test('all four bridges can be crossed both ways, and the library and cliffs have solid boundaries',()=>{
  for(const [id,[x,z]] of ports.entries()){
    const a=Math.sign(x),b=Math.sign(z)
    const pos={x:0,z:7.19}
    const route=[[0,7.19],[0,4.54],[7.69*a,4.74],[10.82*a,2.1],[10.81*a,5.9*b],[10.81*a,7.21*b],[20*a,13.33*b]]
    function walk([x,z]){
      advance(pos,x-pos.x,z-pos.z)
      assert.ok(Math.hypot(x-pos.x,z-pos.z)<.01)
    }
    route.forEach(walk)
    assert.equal(area(pos.x,pos.z),id)
    route.reverse().forEach(walk)
    assert.equal(area(pos.x,pos.z),-1)
  }
  const pos={x:0,z:7.19}
  advance(pos,0,-25)
  assert.ok(pos.z< -7&&pos.z>= -7.08)
  advance(pos,22,0)
  assert.ok(pos.x>1.34&&pos.x<1.45)
  assert.ok(!canWalk(0,13)&&!canWalk(16,0)&&!canWalk(20,22))
})

test('both Blender rigs animate in Three.js, with five motions and a changeable uniform',async()=>{
  const campus=await parse('Archipelago')
  const bounds=new T.Box3().setFromObject(campus.scene)
  for(const [x,z] of ports)assert.ok(bounds.containsPoint(new T.Vector3(x,0,z)))
  for(const [i,name] of ['Yize','Maiqi'].entries()){
    const student=await parse(name)
    const {avatar,actions,mixer}=setUp(campus,student,i,3)
    const skins=[],bones=[]
    avatar.traverse(o=>{if(o.isSkinnedMesh)skins.push(o);if(o.isBone)bones.push(o)})
    assert.ok(skins.length>0&&bones.length>=15)
    assert.ok(skins.some(o=>o.material.color.getHex()===0xd22e4b))
    const pose=()=>bones.flatMap(o=>[...o.position.toArray(),...o.quaternion.toArray()])
    for(const label of ['Idle','Walk','Run','Jump','Cast']){
      mixer.stopAllAction()
      const action=actions[label].reset().play()
      mixer.update(0)
      const start=pose()
      mixer.update(action.getClip().duration*.27)
      assert.ok(pose().every(Number.isFinite))
      assert.notDeepEqual(pose(),start,label)
    }
  }
})

test('offline exploration accepts keyboard and touch, pauses, enters the library and releases input',async t=>{
  const {window}=new JSDOM('<main><canvas></canvas><div class="thumb"><i></i></div></main>',{pretendToBeVisual:true})
  const el=window.document.querySelector('main'),thumb=el.querySelector('.thumb')
  thumb.getBoundingClientRect=()=>({width:100,height:100,top:0,left:0})
  thumb.setPointerCapture=()=>{}
  let callback,site,opened,draws=0
  const controller=new window.AbortController()
  const globals={window,document:window.document,ResizeObserver:class{observe(){}disconnect(){}},
    requestAnimationFrame:cb=>{callback=cb;return 5},cancelAnimationFrame:()=>{callback=null},
    academyModels:Object.fromEntries(['Archipelago','Maiqi'].map(n=>[n,read(n).toString('base64')]))}
  Object.assign(globalThis,globals)
  t.after(()=>{controller.abort();window.close();for(const k in globals)delete globalThis[k]})
  const renderer={shadowMap:{},setPixelRatio(){},setSize(){},render(scene,camera){
    draws++;scene.updateMatrixWorld(true);camera.updateMatrixWorld()
    assert.ok(camera.position.toArray().every(Number.isFinite))
  }}
  const walk=await explore({host:el,ui:el,hero:1,style:0,renderer,signal:controller.signal,location:v=>site=v,exitTo:v=>opened=v})
  const key=(type,code)=>window.dispatchEvent(new window.KeyboardEvent(type,{code}))
  let now=performance.now()
  const frame=()=>callback(now+=100)
  frame()
  assert.equal(site,-1)
  walk.freeze(true)
  const before=draws
  frame()
  assert.equal(draws,before)
  walk.freeze(false)
  now=performance.now()
  key('keydown','ShiftLeft');key('keydown','KeyW')
  for(let n=0;n<20;n++)frame()
  assert.equal(site,4)
  key('keydown','KeyE')
  assert.equal(opened,4)
  key('keyup','ShiftLeft');key('keyup','KeyW')
  walk.home();frame()
  assert.equal(site,-1)
  thumb.dispatchEvent(new window.MouseEvent('pointerdown',{clientX:50,clientY:1}))
  for(let n=0;n<20;n++)frame()
  assert.equal(site,4)
  thumb.dispatchEvent(new window.Event('lostpointercapture'))
  walk.gesture('Jump');frame()
  controller.abort()
  assert.equal(callback,null)
  assert.equal(renderer.shadowMap.enabled,false)
})
