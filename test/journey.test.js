import {test} from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Raycaster,Vector2} from '../dist/three.min.js'
import {xyz,raster} from '../dist/studio.js'
import {islands,room,aim} from '../dist/journey.js'
import {outfits,hero,equip,wardrobe} from '../dist/wardrobe.js'

test('five independent landmarks are hit by the camera rays in portrait and landscape',()=>{
  const world=islands()
  for(const aspect of [1.6,.465,2.1,1]){
    const cam=new PerspectiveCamera(35,aspect,.065,130)
    aim(cam,{pivot:xyz(),radius:14/(2*Math.tan(35*Math.PI/360)),yaw:0,pitch:.303})
    world.layout(aspect)
    world.scene.updateMatrixWorld()
    for(const {root,id} of world.sites){
      const pixel=root.position.clone().add(xyz(0,root.scale.x*.87,0)).project(cam)
      assert.ok(Math.abs(pixel.x)<.95&&Math.abs(pixel.y)<.87)
      const ray=new Raycaster()
      ray.setFromCamera(new Vector2(pixel.x,pixel.y),cam)
      const hits=ray.intersectObjects(world.sites.map(x=>x.model),false)
      assert.equal(hits[0]?.object.userData.site,id,'landmark '+id+' on aspect ratio '+aspect)
    }
  }
})
test('rotating 3D room shows a different angle, all costumes have valid geometry',()=>{
  const camera=new PerspectiveCamera(41,1.4,.065,130)
  const {scene}=room(1,2)
  const render=yaw=>{
    aim(camera,{pivot:xyz(0,1.68,0),radius:7.36,yaw,pitch:.104})
    return raster(scene,camera,210,150)
  }
  const a=render(0),b=render(1.3)
  assert.ok(a.filter((x,i)=>i%4===3&&x===255).length>30000)
  assert.notDeepEqual(a,b)
  for(let p=0;p<2;p++)for(let i=0;i<outfits.length;i++){
    const g=hero(p,i).geometry
    assert.ok(g.index.count>20000)
    assert.ok(Number.isFinite(g.boundingSphere.radius))
  }
})
test('wardrobe migration and spending stay local to each profile',()=>{
  const first={stars:5},second={stars:0}
  assert.equal(wardrobe(first).look,0)
  assert.equal(equip(first,2),false)
  assert.equal(first.stars,5)
  assert.ok(equip(first,1));assert.equal(first.stars,0)
  assert.ok(equip(first,0));assert.ok(equip(first,1))
  assert.equal(first.stars,0)
  assert.equal(equip(second,1),false)
  assert.deepEqual(second.owned,[0])
})
