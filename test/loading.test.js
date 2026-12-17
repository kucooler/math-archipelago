import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {JSDOM} from 'jsdom'
import {createJourney} from '../dist/journey.js'

const dist=path=>new URL('../dist/'+path,import.meta.url)
const pause=()=>new Promise(resolve=>setImmediate(resolve))

// Hold actual GLB responses at the network boundary. Record every scene
// handed to render(), including frames before a download completes.
test('no temporary landmarks or portraits while loading, swapping profiles or retrying',async t=>{
  const {window}=new JSDOM(readFileSync(dist('index.html')),{pretendToBeVisual:true})
  const {document}=window
  const host=document.querySelector('#scene'),curtain=document.querySelector('#arrival')
  const map=document.querySelector('#map'),pending=new Map(),requests=[],frames=[]
  const before=globalThis.fetch
  let tick,now=performance.now()+5000
  Object.assign(globalThis,{window,document,ResizeObserver:class{observe(){}},
    requestAnimationFrame(cb){tick=cb},
    fetch(url){
      const key=url.split('/').at(-1).split('.')[0]
      requests.push(url)
      return new Promise(resolve=>pending.set(key,(ok=true)=>{
        pending.delete(key)
        resolve({ok,arrayBuffer:async()=>new Uint8Array(readFileSync(dist('models/'+key+'.glb'))).buffer})
      }))
    }
  })
  t.after(()=>{
    window.close()
    globalThis.fetch=before
    for(const key of ['window','document','ResizeObserver','requestAnimationFrame'])delete globalThis[key]
  })
  Object.defineProperties(host,{clientWidth:{value:1024},clientHeight:{value:768}})
  window.matchMedia=()=>({matches:false})
  const tour=createJourney(host,{
    domElement:document.createElement('canvas'),setSize(){},
    render(scene,camera){
      scene.updateMatrixWorld()
      let atlas=false,body='',cloth,library=false,meshes=0
      scene.traverseVisible(o=>{
        if(o.isMesh)meshes++
        if(/celestial_orrery/i.test(o.name))atlas=true
        if(/Reading/i.test(o.name))library=true
        if(o.name==='Yize'||o.name==='Maiqi')body=o.name
        if(o.material?.name==='Blue')cloth=o.material.color.getHex()
      })
      frames.push({atlas,body,cloth,library,meshes,distance:camera.position.z,curtain:!curtain.classList.contains('done')})
    }
  })
  const advance=()=>tick(now+=100)
  const wait=async predicate=>{
    for(let i=0;i<120;i++){
      await pause();advance()
      if(predicate())return
    }
    assert.fail('Scene never ready '+JSON.stringify(frames.slice(-1)))
  }
  const busy=()=>host.getAttribute('aria-busy')==='true'
  tour.visit(-1,0,0)
  // 3 seconds of delayed network. No geometry may reach the renderer.
  for(let i=0;i<30;i++)advance()
  assert.equal(frames.length,0)
  assert.ok(busy()&&map.inert)
  pending.get('Atlas')()
  await wait(()=>!busy())
  assert.ok(frames[0].atlas&&frames[0].curtain)
  assert.ok(!map.inert&&curtain.classList.contains('done'))
  assert.deepEqual([...pending.keys()].sort(),['Library','Yize'])
  tour.visit(4,0,0)
  advance()
  tour.visit(4,0,2)
  pending.get('Library')()
  for(let i=0;i<25;i++){await pause();advance()}
  assert.ok(busy())
  assert.ok(frames.every(f=>f.atlas))
  pending.get('Yize')()
  await wait(()=>!busy())
  const full=frames.at(-1)
  assert.ok(full.curtain&&full.library)
  assert.equal(full.body,'Yize')
  assert.equal(full.cloth,0x7653d9)
  assert.equal(requests.filter(u=>u.includes('Yize')).length,1)
  assert.ok(!requests.some(u=>u.includes('Archipelago')))
  tour.control('portrait','Smile');advance()
  assert.ok(frames.at(-1).distance<full.distance*.45)
  tour.control('portrait','');advance()
  assert.ok(Math.abs(frames.at(-1).distance-full.distance)<.01)

  const count=frames.length
  tour.visit(4,1,0)
  await pause()
  pending.get('Maiqi')(false)
  await wait(()=>!curtain.querySelector('.loadOptions').hidden)
  assert.ok(busy())
  assert.equal(frames.length,count)
  document.querySelector('#retryScene').click()
  assert.ok(curtain.querySelector('.loadOptions').hidden)
  pending.get('Maiqi')()
  await wait(()=>!busy())
  assert.equal(frames[count].body,'Maiqi')
  assert.ok(frames[count].library)
  assert.ok(requests.filter(u=>u.includes('Maiqi')).every(u=>u.includes('?v=6')))
  tour.visit(4,0,0)
  tour.visit(4,1,0)
  const start=frames.length
  await wait(()=>!busy())
  await pause();advance()
  assert.ok(frames.slice(start).every(f=>f.body==='Maiqi'))
})
