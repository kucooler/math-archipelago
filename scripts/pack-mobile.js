// Build just the set pieces at reduced detail. Both modes share the exact
// same characters, morph targets and clips. Preserve animated scene nodes.
import {NodeIO} from '@gltf-transform/core'
import {ALL_EXTENSIONS,EXTMeshoptCompression} from '@gltf-transform/extensions'
import {MeshoptEncoder,MeshoptDecoder,MeshoptSimplifier} from 'meshoptimizer'
import {mkdir} from 'node:fs/promises'

const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder
})
await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready,MeshoptSimplifier.ready])
const dir='dist/v7'
await mkdir(dir+'/lite',{recursive:true})
for(const [name,ratio,limit] of [['Nantian',.48,.04],['Yaochi',.42,.085],['Tiantai',.26,.22],['Lingxiao',.44,.052]]){
  const doc=await io.read(dir+'/'+name+'.glb'),root=doc.getRoot()
  let before=0,after=0
  for(const mesh of root.listMeshes())for(const p of mesh.listPrimitives()){
    const idx=p.getIndices(),pos=p.getAttribute('POSITION')
    const n=idx.getCount()/3
    before+=n
    after+=n
    if(n<220||p.listTargets().length)continue
    const [indices]=MeshoptSimplifier.simplify(new Uint32Array(idx.getArray()),pos.getArray(),3,
      Math.floor(n*ratio)*3,limit,['ErrorAbsolute','Prune'])
    if(!indices.length||indices.length>=n*3)continue
    const [remap,size]=MeshoptSimplifier.compactMesh(indices)
    for(const semantic of p.listSemantics()){
      const a=p.getAttribute(semantic)
      const src=a.getArray(),width=a.getElementSize(),out=new src.constructor(width*size)
      for(let i=0;i<remap.length;i++)if(remap[i]<size){
        for(let j=0;j<width;j++)out[remap[i]*width+j]=src[i*width+j]
      }
      p.setAttribute(semantic,a.clone().setArray(out))
    }
    p.setIndices(idx.clone().setArray(size<65535?new Uint16Array(indices):indices))
    after+=indices.length/3-n
  }
  for(const a of root.listAccessors())if(a.listParents().every(p=>p===root))a.dispose()
  doc.createExtension(EXTMeshoptCompression).setRequired(true)
    .setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.FILTER})
  await io.write(dir+'/lite/'+name+'.glb',doc)
  console.log(name,before,'->',after)
}
