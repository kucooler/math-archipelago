// Convert the Blender GLBs in place. Keep the editable .blend files unchanged.
// Preserve animation channels, morph targets and named fabric swatches. Merge
// rigid submeshes only when they share transform, skin and surface properties.
import {NodeIO} from '@gltf-transform/core'
import {ALL_EXTENSIONS,EXTMeshoptCompression} from '@gltf-transform/extensions'
import {MeshoptEncoder,MeshoptDecoder,MeshoptSimplifier} from 'meshoptimizer'
import {readFile,writeFile,rename} from 'node:fs/promises'
import {GLTFLoader} from '../dist/three.min.js'
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder})
await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready,MeshoptSimplifier.ready])
const dir=process.env.ASSET_DIR||'dist/models'
const select=process.argv.slice(2)
for(const name of select.length?select:['Yize','Maiqi','Archipelago']){
  if(!['Yize','Maiqi','Archipelago'].includes(name))throw Error('Unknown project: '+name)
  const path=dir+'/'+name+'.glb'
  const src=await readFile(path),doc=await io.readBinary(src),root=doc.getRoot()
  if(root.getExtras().academyPacked){console.log(name+' already packed');continue}
  const buffer=root.listBuffers()[0],actor=name!=='Archipelago',batches=new Map(),old=[]
  let primitives=0,triangles=0
  const make=(type,data,norm=false)=>doc.createAccessor().setBuffer(buffer).setType(type).setArray(data).setNormalized(norm)
  for(const node of root.listNodes()){
    const mesh=node.getMesh()
    if(!mesh||mesh.listParents().some(p=>p!==root&&p!==node))continue
    for(const prim of mesh.listPrimitives()){
      primitives++
      triangles+=prim.getIndices().getCount()/3
      const mat=prim.getMaterial(),key=mat?.getName()||''
      if(prim.listTargets().length||prim.getAttribute('COLOR_0')||prim.getAttribute('TEXCOORD_0')||!mat)continue
      const type=actor&&['Blue','Plum','Violet'].includes(key)?key:
        mat.getMetallicFactor()>.4?'Filigree':mat.getEmissiveFactor().some(c=>c>.01)?'Crystal':'Pigment'
      const id=JSON.stringify([actor?node.getMatrix():node.getName(),root.listSkins().indexOf(node.getSkin()),type,prim.listSemantics().sort()])
      if(!batches.has(id))batches.set(id,{mesh,node,type,parts:[]})
      batches.get(id).parts.push(prim)
      old.push([mesh,prim])
    }
  }
  const mats=new Map()
  for(const {mesh,node,type,parts} of batches.values()){
    const fabric=['Blue','Violet','Plum'].includes(type)
    const total=parts.reduce((s,p)=>s+p.getAttribute('POSITION').getCount(),0)
    const index=new Uint32Array(parts.reduce((s,p)=>s+p.getIndices().getCount(),0))
    const arrays={},dims={},rgba=new Uint16Array(total*4)
    for(const att of parts[0].listSemantics()){
      const src=parts[0].getAttribute(att)
      dims[att]=src.getElementSize()
      arrays[att]=new (src.getArray().constructor)(total*dims[att])
    }
    let v=0,j=0
    for(const p of parts){
      const col=p.getMaterial().getBaseColorFactor()
      const count=p.getAttribute('POSITION').getCount()
      for(const att of p.listSemantics())arrays[att].set(p.getAttribute(att).getArray(),v*dims[att])
      for(const i of p.getIndices().getArray())index[j++]=i+v
      const pp=arrays.POSITION,worldY=node.getTranslation()[1]
      for(let i=v;i<v+count;i++){
        const h=worldY+pp[i*3+1]
        const shade=actor?1:Math.max(.59,Math.min(1,.81+h*.091))*(.95+.05*Math.sin(pp[i*3]*3.71+pp[i*3+2]*5.3+h*2.6))
        for(let k=0;k<3;k++)rgba[i*4+k]=Math.round(65535*(fabric?1:col[k])*shade)
        rgba[i*4+3]=65535
        const scale=actor?32768:2048
        for(let k=0;k<3;k++)pp[3*i+k]=Math.round(pp[3*i+k]*scale)/scale
      }
      v+=count
    }
    if(!mats.has(type)){
      const m=doc.createMaterial(type).setDoubleSided(true)
        .setMetallicFactor(type==='Filigree'?.46:0).setRoughnessFactor(type==='Filigree'?.28:type==='Crystal'?.25:.68)
      if(fabric)m.setBaseColorFactor(parts[0].getMaterial().getBaseColorFactor())
      mats.set(type,m)
    }
    const prim=doc.createPrimitive().setMaterial(mats.get(type))
    for(const [att,data] of Object.entries(arrays)){
      prim.setAttribute(att,make('VEC'+dims[att],data,parts[0].getAttribute(att).getNormalized()))
    }
    prim.setAttribute('COLOR_0',make('VEC4',rgba,true))
    prim.setIndices(make('SCALAR',total<65535?new Uint16Array(index):index))
    mesh.addPrimitive(prim)
  }
  for(const [mesh,p] of old){mesh.removePrimitive(p);p.dispose()}
  for(const m of root.listMeshes())if(!m.listPrimitives().length)m.dispose()
  const unreferenced=item=>item.listParents().every(p=>p===root)
  for(const m of root.listMaterials())if(unreferenced(m))m.dispose()
  for(const a of root.listAccessors())if(unreferenced(a))a.dispose()
  root.setExtras({...root.getExtras(),academyPacked:1})
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.FILTER})
  async function output(file){
    const bytes=await io.writeBinary(doc)
    const gltf=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
    let calls=0,tris=0
    gltf.scene.traverse(o=>{if(o.isMesh){calls++;tris+=o.geometry.index.count/3}})
    if(!calls||actor&&!gltf.animations.length)throw Error('Unusable output')
    console.log(file,{before:src.length,bytes:bytes.length,primitives,calls,triangles,tris})
    await writeFile(file+'.partial',bytes);await rename(file+'.partial',file)
  }
  await output(path)
  if(actor)continue
  // A separate distant view retains the interactive island groups and animated parts.
  for(const m of root.listMeshes())for(const p of m.listPrimitives()){
    const idx=p.getIndices(),verts=p.getAttribute('POSITION')
    if(idx.getCount()<300)continue
    const [simple]=MeshoptSimplifier.simplify(new Uint32Array(idx.getArray()),verts.getArray(),3,
      3*Math.floor(idx.getCount()*.32/3),.009,['Prune'])
    if(!simple.length)continue
    const [remap,size]=MeshoptSimplifier.compactMesh(simple)
    for(const a of p.listAttributes()){
      const source=a.getArray(),n=a.getElementSize(),out=new source.constructor(n*size)
      for(let i=0;i<remap.length;i++)if(remap[i]<size)for(let j=0;j<n;j++)out[remap[i]*n+j]=source[i*n+j]
      a.setArray(out)
    }
    idx.setArray(size<65535?new Uint16Array(simple):simple)
  }
  await output(dir+'/Atlas.glb')
}
