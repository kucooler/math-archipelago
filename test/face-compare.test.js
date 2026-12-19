import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {marks} from '../dist/v7/faces/marks.js'
import {compare,distance,similarity} from '../dist/v7/faces/measure.js'

test('Registration follows the pupils alone, preserving lower-face errors',()=>{
  const reference=[[1,1],[3,1],[2,3],[1,4]]
  const model=[[12,2],[12,6],[8,4],[6,2]]
  assert.deepEqual(distance(reference,model),[0,0])
  const transform=similarity(model,reference)
  model[2]=[14,12]
  assert.deepEqual(similarity(model,reference),transform)
  assert.deepEqual(distance(reference,model),[5,0])
})

test('MAE uses just the fixed ellipse and all three colour channels',()=>{
  const frame=()=>({width:24,height:24,data:new Uint8ClampedArray(4*24*24)})
  const src=frame(),dst=frame(),points=[[6,6],[18,6],[12,14]]
  for(let i=0;i<dst.data.length;i+=4)dst.data.set([15,30,45,255],i)
  src.data.set([255,255,255,255],4*(9*24+9))
  const result=compare(points,points,src,dst,[12,12,2,2])
  assert.equal(result.count,9)
  assert.equal(result.mean,0)
  assert.ok(Math.abs(result.mae-30)<1e-6)
  assert.equal(result.error[4*(12*24+12)],30)
})

test('All six comparison crops are present with the annotated resolutions',()=>{
  assert.equal(marks.length,2)
  for(const [id,{points,ellipse}] of marks.entries()){
    assert.equal(ellipse.length,4)
    for(const [i,prefix] of ['art','v12-','fix-'].entries()){
      const raw=readFileSync(new URL('../dist/v7/faces/'+prefix+id+'.png',import.meta.url))
      const size=i?720:200
      assert.deepEqual([raw.readUInt32BE(16),raw.readUInt32BE(20)],[size,size])
      assert.equal(points[i].length,8)
      assert.ok(points[i].flat().every(n=>n>=0&&n<size))
      assert.ok(distance(points[0],points[i]).every(Number.isFinite))
    }
  }
})
