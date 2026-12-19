// Offline only. Feed the tracer the exact transformed, full-detail GLBs.
import {readFileSync,mkdtempSync,openSync,writeSync,closeSync,rmSync,copyFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import * as T from '../dist/three.min.js'
import {imageHeader} from './image-header.js'
import {placePalace} from '../dist/v7/placement.js'
import {sunrise} from '../dist/v7/heaven.js'
globalThis.self=globalThis
globalThis.createImageBitmap=imageHeader
const temp=mkdtempSync(join(tmpdir(),'dawn-'))
const geo=join(temp,'geo'),output=join(temp,'dawn.bin'),baker=join(temp,'baker')
try{
  const file=openSync(geo,'w')
  for(const name of ['Nantian','Yaochi','Tiantai','Lingxiao']){
    const bytes=readFileSync('dist/v7/'+name+'.glb')
    const {scene}=await new T.GLTFLoader().parseAsync(new Uint8Array(bytes).buffer,'')
    placePalace(scene,name)
    scene.updateMatrixWorld(true)
    scene.traverse(o=>{
      if(!o.isMesh||o.name.startsWith('Koi_'))return
      const {index,attributes:{position,color}}=o.geometry,m=o.material
      const tri=new Float32Array(index.count/3*13)
      const point=new T.Vector3(),tint=new T.Color()
      let offset=0
      for(let i=0;i<index.count;i+=3){
        tint.setRGB(0,0,0)
        for(let j=0;j<3;j++){
          const id=index.getX(i+j)
          point.fromBufferAttribute(position,id).applyMatrix4(o.matrixWorld).toArray(tri,offset)
          offset+=3
          if(color){tint.r+=color.getX(id);tint.g+=color.getY(id);tint.b+=color.getZ(id)}
        }
        if(color)tint.multiplyScalar(1/3)
        else tint.setRGB(1,1,1)
        tint.multiply(m.color).multiplyScalar(m.map ? .63 : 1).toArray(tri,offset)
        offset+=3
        tri[offset++]=m.name==='Crystal'?1:0
      }
      writeSync(file,tri)
    })
  }
  closeSync(file)
  // Apple Clang ships without OpenMP. The serial bake has the same
  // sample sequence, only the schedule changes.
  const flags=process.platform==='linux'?['-fopenmp']:[]
  execFileSync(process.env.CXX||'c++',['-std=c++17',...flags,'-O3','art/tools/dawn.cpp','-o',baker],{stdio:'inherit'})
  const sun=sunrise.clone().setY(.71).normalize().toArray().map(String)
  execFileSync(baker,[geo,output,...sun],{stdio:'inherit'})
  copyFileSync(output,'dist/v7/dawn.bin')
}finally{
  rmSync(temp,{recursive:true,force:true})
}
