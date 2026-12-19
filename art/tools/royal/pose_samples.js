import * as T from '../../../dist/three.min.js'
import {imageHeader} from '../../../scripts/image-header.js'
import {twins} from '../../../dist/v7/royals.js'
import {readFileSync,writeFileSync,createWriteStream} from 'node:fs'
import {once} from 'node:events'
import {finished} from 'node:stream/promises'
import {join} from 'node:path'

// Called by runtime_probe.py in a fresh temporary directory. Export the
// indexed, posed triangles actually used by the game, including spring motion.
const folder=process.argv[2]
if(!folder)throw Error('Use runtime_probe.py to capture and check the two rigs.')
globalThis.self=globalThis
globalThis.createImageBitmap=imageHeader
const file=name=>readFileSync(new URL('../../../dist/v7/'+name,import.meta.url))
const load=async name=>new T.GLTFLoader().parseAsync(new Uint8Array(file(name+'.glb')).buffer,'')
const {actors}=twins(new T.Scene(),{Prince:await load("Prince"),Princess:await load("Princess"),dawn:file("dawn.bin")},true)
for(const [which,actor] of actors.entries()){
  const {body}=actor
  // Classify vertices by weighted joints because packing merges mesh names.
  // Exclude the shared waistband, which intentionally contacts the torso.
  const regions=[[],[]]
  body.traverse(mesh=>{
    if(!mesh.isSkinnedMesh||mesh.morphTargetDictionary)return
    const {skinIndex,skinWeight,position}=mesh.geometry.attributes
    const count=position.count,list=mesh.skeleton.bones.map(b=>b.name)
    const kind=new Int8Array(count).fill(-1)
    for(let i=0;i<count;i++){
      const labels=[]
      for(let j=0;j<4;j++)if(skinWeight.array[i*4+j]>.00001)labels.push(list[skinIndex.array[i*4+j]])
      if(labels.some(n=>/^(Hem)?(Train|Front)/.test(n)))kind[i]=0
      if(labels.some(n=>/^(Thigh|Shin|Foot)/.test(n)))kind[i]=1
    }
    const indices=mesh.geometry.index.array
    for(let k=0;k<2;k++){
      const used=[],tri=[],lookup=new Map()
      for(let j=0;j<indices.length;j+=3){
        if([0,1,2].every(z=>kind[indices[j+z]]===k)){
          for(let z=0;z<3;z++){
            const i=indices[j+z]
            if(!lookup.has(i)){lookup.set(i,used.length);used.push(i)}
            tri.push(lookup.get(i))
          }
        }
      }
      if(tri.length)regions[k].push({mesh,used,tri})
    }
  })
  const topo=regions.map(group=>{
    const n=[];let start=0
    for(const {used,tri} of group){
      for(let v of tri)n.push(start+v)
      start+=used.length
    }
    return {count:start,tri:n}
  })
  if(topo.some(t=>!t.tri.length))throw Error('Missing geometry on actor '+which)
  writeFileSync(join(folder,'topo'+which+'.json'),JSON.stringify(topo))
  const out=createWriteStream(join(folder,'pose'+which+'.bin'))
  const v=new T.Vector3()
  const data=new Float32Array(3*(topo[0].count+topo[1].count))
  for(let f=0;f<252;f++){
    // Idle, walk, sprint with two turns, brake, then step off again.
    // Simulate at 60 Hz and keep every second pose.
    const speed=f<20?0:f<72?1.88:f<161?4.15:f<218?0:1.88
    body.rotation.y+=f>=81&&f<=114?.053:f>120&&f<152?-.059:0
    actor.tick(1/60,speed,false)
    if(f%2)continue
    body.updateMatrixWorld(true)
    let offset=0
    for(const group of regions)for(const {mesh,used} of group){
      for(const index of used){
        mesh.getVertexPosition(index,v).applyMatrix4(mesh.matrixWorld)
        v.toArray(data,offset)
        offset+=3
      }
    }
    if(!out.write(Buffer.from(new Uint8Array(data.buffer))))await once(out,'drain')
  }
  out.end()
  await finished(out)
}
