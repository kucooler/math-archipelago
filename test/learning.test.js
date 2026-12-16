import {test} from 'node:test'
import assert from 'node:assert/strict'
import {people,questions,multiplication,fresh,claim,order,decide,remaining,rollover,winStars,mark,hashPin} from '../dist/learning.js'
import {explorer,island} from '../dist/world.js'
import {Scene,Mesh,Vector3} from '../dist/three.min.js'

test('all 9,801 products, including 1 and 99, have 3 distinct choices and a unique solution',()=>{
  for(let i=1;i<100;i++)for(let j=1;j<100;j++){
    const q=multiplication(i,j)
    assert.equal(q.value,i*j)
    assert.equal(new Set(q.choices).size,3)
    assert.ok(q.choices.includes(q.value))
    assert.ok(q.hint&&q.why)
  }
})
test('5 different questions, correct expressions, bounds and numbers for three levels and three subjects',()=>{
  for(const game of [0,2,3])for(let level=0;level<3;level++){
    for(let round=0;round<75;round++){
      const list=questions(game,level)
      assert.equal(new Set(list.map(q=>q.expr)).size,5)
      for(const q of list){
        assert.ok(q.choices.every(n=>Number.isInteger(n)&&n>0))
        assert.equal(new Set(q.choices).size,3)
        assert.ok(q.choices.includes(q.value))
        const [a,b,c,d]=q.expr.match(/\d+/g).map(Number)
        if(game===0){
          assert.ok(Math.max(a,b)<=[9,19,99][level])
          assert.equal(q.value,a*b)
        }else if(game===3){
          assert.equal(q.value,level===2?a+(q.expr.includes('÷')?b/c:b*c):q.expr.includes('−')?a-b:a+b)
        }else{
          const add=level===1?c-b:b-a
          assert.equal(q.value,level===2?d+(d-c)*(c-b)/(b-a):d+add)
        }
      }
    }
  }
})
test('profiles, wrong problem cleanup, claims, pending spending, approval, rejection and midnight',()=>{
  const data=fresh(),[p,other]=data.profiles
  assert.equal(people.length,2)
  const q=questions(0,1)[0]
  mark(p,q,false);mark(p,q,false)
  assert.equal(p.wrong.length,1)
  mark(p,q,true)
  assert.equal(p.wrong.length,0)
  assert.equal(other.total,0)
  assert.equal(claim(p,0),false)
  p.day.rounds=1
  assert.ok(claim(p,0))
  assert.equal(claim(p,0),false)
  assert.equal(p.stars,3)
  winStars(p,7)
  assert.ok(order(p,data.prizes[0]))
  assert.equal(order(p,data.prizes[0]),false)
  assert.ok(decide(p,0,false))
  assert.equal(decide(p,0,false),false)
  assert.equal(p.stars,10)
  order(p,data.prizes[0]);decide(p,0,true)
  assert.equal(p.stars,0)
  assert.equal(p.earned,10)
  p.day.ms=1800001
  assert.equal(remaining(p),0)
  p.day.extra=5
  assert.equal(remaining(p),299999)
  p.day.date='2000-1-1'
  rollover(p)
  assert.equal(remaining(p),1800000)
  assert.ok(!claim(p,0))
  assert.equal(p.earned,10)
  assert.equal(p.orders.length,2)
  assert.equal(other.orders.length,0)
})
test('parent PIN uses salted non-plaintext derivation',async()=>{
  const h=await hashPin('1122','salt')
  assert.notEqual(h,'1122')
  assert.equal(h,await hashPin('1122','salt'))
  assert.notEqual(h,await hashPin('1122','other'))
  assert.notEqual(h,await hashPin('2222','salt'))
})
test('real Three.js island geometry is finite in both worlds',()=>{
  for(const night of [true,false]){
    const scene=new Scene()
    explorer(scene,night)
    for(let i=0;i<3;i++)island(scene,i,night)
    scene.updateMatrixWorld()
    let meshes=0
    scene.traverse(o=>{
      if(!(o instanceof Mesh))return
      o.geometry.computeBoundingSphere()
      assert.ok(Number.isFinite(o.geometry.boundingSphere.radius))
      assert.ok(new Vector3().setFromMatrixPosition(o.matrixWorld).length()<4)
      meshes++
    })
    assert.ok(meshes>70)
  }
})
