import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../dist/three.min.js'
import {advance,canWalk,ports} from '../dist/roam.js'
import {escort,gait,remotePath} from '../dist/movement.js'
import {performer,releaseScene} from '../dist/stage.js'
import {charm,regalia} from '../dist/charms.js'

const actor=()=>({position:new T.Vector3(0,0,7.19),rotation:{y:Math.PI}})
const load=async name=>{
  const file=readFileSync(new URL('../dist/models/'+name+'.glb',import.meta.url))
  return performer(await new T.GLTFLoader().parseAsync(new Uint8Array(file).buffer,''))
}

test('companion settles into a walk, matches a sprint and brakes without stop-start jitter',()=>{
  for(const fps of [24,60,120]){
    const lead=actor(),other=actor(),tick=escort(1,(p,x,z)=>{p.x+=x;p.z+=z},()=>true)
    const dt=1/fps
    tick(other,lead,dt,true)
    let base='Idle'
    for(const [velocity,label] of [[1.66,'Walk'],[4.1,'Run'],[0,'Idle']]){
      const samples=[]
      for(let i=0;i<2*fps;i++){
        lead.position.z-=velocity*dt
        const speed=tick(other,lead,dt,false)
        base=gait(speed,base)
        if(i>fps){
          assert.equal(base,label)
          samples.push(speed)
        }
      }
      assert.ok(Math.max(...samples)-Math.min(...samples)<.016)
      assert.ok(Math.abs(samples.at(-1)-velocity)<.01)
    }
  }
})

test('companion can turn around on all four bridges and pass the library door, without teleporting',()=>{
  for(const side of [-1,1])for(const [x,z] of [[0,-7],...ports]){
    const leader=actor(),other=actor(),tick=escort(side,advance,canWalk),dt=1/60
    tick(other,leader,dt,true)
    const a=Math.sign(x),b=Math.sign(z)
    const route=[[0,7.19],...(x?[[0,4.54],[7.69*a,4.74],[10.82*a,2.1],[10.81*a,5.9*b],[10.81*a,7.21*b],[20*a,13.33*b]]:[[0,-6.7]])]
    const p=leader.position,q=other.position
    for(const [u,v] of [...route,...route.reverse()]){
      const dx=u-p.x,dz=v-p.z,count=Math.ceil(Math.hypot(dx,dz)/dt/4.1)
      if(count)leader.rotation.y=Math.atan2(dx,dz)
      for(let i=0;i<count;i++){
        advance(p,dx/count,dz/count)
        const angle=other.rotation.y
        assert.ok(tick(other,leader,dt,false)<5.37)
        assert.ok(Math.abs(other.rotation.y-angle)<.58)
        assert.ok(canWalk(q.x,q.z))
        assert.ok(p.distanceTo(q)>.71 && p.distanceTo(q)<2.94)
      }
    }
  }
})

test('remote samples use the short yaw arc, interpolate, hold on dropout and clear when leaving',()=>{
  const actor0=actor(),history=remotePath(100)
  history.push({x:0,z:0,yaw:3.13,action:'Walk'},0)
  history.push({x:.14,z:0,yaw:-3.13,action:'Run'},80)
  history.push({x:.35,z:0,yaw:-3,action:'Wave'},171)
  history.sample(actor0,100,1/60,true)
  const motion=history.sample(actor0,140,1/60,false)
  assert.equal(motion.pose.action,'Walk')
  assert.ok(actor0.position.x>0&&actor0.position.x<.07)
  assert.ok(Math.abs(actor0.rotation.y-Math.PI)<.04)
  let state
  for(let i=0;i<90;i++)state=history.sample(actor0,150+16*i,.016,false)
  assert.equal(state.pose.action,'Wave')
  assert.ok(state.speed<.01&&Math.abs(actor0.position.x-.35)<.001)
  history.clear()
  assert.equal(history.sample(actor0,1800,.016,false),undefined)
})

test('foot contacts stay planted in the packed game rigs and gait changes retain stride phase',async()=>{
  for(const name of ['Yize','Maiqi']){
    const p=await load(name),hip=p.avatar.getObjectByName('Hips'),foot=p.avatar.getObjectByName('FootL')
    let skeleton
    p.avatar.traverse(o=>{if(o.isSkinnedMesh)skeleton=o.skeleton})
    const inverse=skeleton.boneInverses[skeleton.bones.indexOf(foot)]
    for(const [label,speed] of [['Walk',1.66],['Run',4.1]]){
      const stride=(label==='Walk'?[1.02,1.16]:[1.94,2.19])[Number(name==='Maiqi')]
      const dt=stride/speed/100
      const clip=p.actions[label].getClip()
      assert.ok(clip.tracks.every(t=>Math.abs(t.times[0])<.00001))
      const flat=[],roll=[]
      let peak=0,lowest=10
      for(let i=0;i<350;i++){
        const phase=p.stride
        p.tick(dt,label,speed)
        assert.ok((p.stride-phase+1)%1<.023)
        if(i<249)continue
        p.avatar.updateMatrixWorld()
        const matrix=new T.Matrix4().multiplyMatrices(foot.matrixWorld,inverse)
        const heel=new T.Vector3(.086,.002,-.055).applyMatrix4(matrix)
        const toe=new T.Vector3(.086,.002,.146).applyMatrix4(matrix)
        const floor=Math.min(heel.y,toe.y)
        peak=Math.max(peak,floor);lowest=Math.min(lowest,floor)
        if(p.stride<.14)flat.push(heel.z+p.stride*stride)
        if(p.stride>.105&&p.stride<(label==='Walk'?.54:.30))roll.push(toe.z+p.stride*stride)
        assert.ok(Number.isFinite(hip.position.y))
      }
      for(const contact of [flat,roll]){
        assert.ok(contact.length>=12)
        assert.ok(Math.max(...contact)-Math.min(...contact)<.006)
      }
      assert.ok(peak>(label==='Walk'?.025:.12)&&lowest>-.007)
    }
    const phase=p.stride
    for(let i=0;i<60;i++)p.tick(1/60,'Idle',0)
    assert.equal(p.stride,phase)
    assert.ok(p.actions.Idle.weight>.99)
    releaseScene(p.avatar)
  }
})

test('both wings move with the skeleton and trails reset when a companion leaves',async()=>{
  for(const name of ['Yize','Maiqi']){
    const p=await load(name),scene=new T.Scene(),girl=name==='Maiqi'
    scene.add(p.avatar)
    const sparkle=charm(scene,p,girl),dress=regalia(p.avatar,girl)
    dress(3)
    const tip=p.avatar.getObjectByName('TipL')
    const trail=scene.getObjectByName('Wing wake'),dust=scene.getObjectByName('Wing stars')
    const start=tip.getWorldPosition(new T.Vector3())
    for(let i=1;i<=48;i++){
      p.tick(1/60,'Run',4.1)
      p.avatar.position.z+=4.1/60
      sparkle(i*1000/60)
    }
    assert.ok(trail.visible&&dust.visible)
    const point=tip.getWorldPosition(new T.Vector3())
    assert.ok(Math.abs(point.y-start.y)>.005)
    const attr=trail.geometry.attributes.position
    assert.ok(point.distanceTo(new T.Vector3().fromBufferAttribute(attr,0))<.0001)
    assert.ok(attr.getZ(0)-attr.getZ(38)>.55)
    p.avatar.visible=false;sparkle(850)
    assert.ok(!trail.visible&&!dust.visible)
    releaseScene(scene)
  }
})
