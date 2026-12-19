import {imageHeader} from './image-header.js'
import {occlusion} from './bake-ao.js'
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
const royal=['Prince','Princess'],palace=['Lingxiao','Nantian','Yaochi','Tiantai']
globalThis.self??=globalThis
globalThis.createImageBitmap??=imageHeader
for(const name of select.length?select:['Yize','Maiqi','Archipelago']){
  if(!['Yize','Maiqi','Archipelago',...royal,...palace].includes(name))throw Error('Unknown project: '+name)
  const path=(!process.env.ASSET_DIR&&(palace.includes(name)||royal.includes(name))?'dist/v7':dir)+'/'+name+'.glb'
  const src=await readFile(path),doc=await io.readBinary(src),root=doc.getRoot()
  if(root.getExtras().academyPacked){console.log(name+' already packed');continue}
  if(name==='Archipelago'){
    // Build the dressing room directly from the full Blender source. Exclude
    // "Mushroom reading rooms" on the memory island and keep the campus intact.
    const room=await io.readBinary(src),assets=room.getRoot()
    for(const node of assets.listNodes()){
      if(!/^(?:Masonry wings|Reading • )/i.test(node.getName()))node.dispose()
    }
    for(const mesh of assets.listMeshes()){
      if(mesh.listParents().some(parent=>parent!==assets))continue
      for(const primitive of mesh.listPrimitives())primitive.dispose()
      mesh.dispose()
    }
    await pack(room,'Library',dir+'/Library.glb',src.length)
  }
  await pack(doc,name,path,src.length)
}

async function pack(doc,name,path,sourceSize){
  const root=doc.getRoot()
  const buffer=root.listBuffers()[0],actor=royal.includes(name)||name==='Yize'||name==='Maiqi',batches=new Map(),old=[]
  let primitives=0,triangles=0
  const make=(type,data,norm=false)=>doc.createAccessor().setBuffer(buffer).setType(type).setArray(data).setNormalized(norm)
  for(const node of root.listNodes()){
    const mesh=node.getMesh()
    if(!mesh||mesh.listParents().some(p=>p!==root&&p!==node))continue
    for(const prim of mesh.listPrimitives()){
      primitives++
      triangles+=prim.getIndices().getCount()/3
      const mat=prim.getMaterial(),key=mat?.getName()||''
      if(prim.listTargets().length||prim.getAttribute('COLOR_0')||!mat||mat.getAlphaMode()!=='OPAQUE')continue
      if(prim.getAttribute('TEXCOORD_0')){
        if(!royal.includes(name))continue
        if(!mat.getBaseColorTexture())prim.setAttribute('TEXCOORD_0',null)
      }
      const type=name==='Tiantai'&&/^(Cascade|Spray|Gleam)$/.test(key)?'River':royal.includes(name)&&(mat.getBaseColorTexture()||/^(Hair|Hair Ink|Lock|Skin|Glaze|Jade)$/.test(key))?key:actor&&['Blue','Plum','Violet'].includes(key)?key:
        mat.getMetallicFactor()>.4?'Filigree':mat.getEmissiveFactor().some(c=>c>.01)?'Crystal':'Pigment'
      const rigid=palace.includes(name)&&!/^Koi/.test(node.getName())
      const id=JSON.stringify([node.getName().startsWith('Gate_'),rigid?node.getWorldMatrix():actor?node.getMatrix():node.getName(),root.listSkins().indexOf(node.getSkin()),type,prim.listSemantics().sort()])
      if(!batches.has(id))batches.set(id,{mesh,node,type,parts:[]})
      batches.get(id).parts.push(prim)
      old.push([mesh,prim])
    }
  }
  const mats=new Map(),staticBatches=[]
  for(const {mesh,node,type,parts} of batches.values()){
    const preserve=royal.includes(name)&&!['Filigree','Crystal','Pigment'].includes(type)
    const fabric=preserve||['Blue','Violet','Plum'].includes(type)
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
        const shade=actor?1:palace.includes(name)?Math.min(1,Math.max(.68,.91+.115*(arrays.NORMAL?.[3*i+1]||0)+h*.008)):Math.max(.59,Math.min(1,.81+h*.091))*(.95+.05*Math.sin(pp[i*3]*3.71+pp[i*3+2]*5.3+h*2.6))
        for(let k=0;k<3;k++)rgba[i*4+k]=Math.round(65535*(fabric?1:col[k])*shade)
        rgba[i*4+3]=65535
        const scale=actor?16384:2048
        for(let k=0;k<3;k++)pp[3*i+k]=Math.round(pp[3*i+k]*scale)/scale
      }
      v+=count
    }
    if(!mats.has(type)){
      const m=preserve?parts[0].getMaterial():doc.createMaterial(type).setDoubleSided(true)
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
    if(palace.includes(name)&&!/^Koi/.test(node.getName()))staticBatches.push({p:arrays.POSITION,n:arrays.NORMAL,index,rgba})
  }
  if(staticBatches.length)occlusion(staticBatches)
  for(const [mesh,p] of old){mesh.removePrimitive(p);p.dispose()}
  for(const m of root.listMeshes())if(!m.listPrimitives().length)m.dispose()
  if(royal.includes(name)){
    const rigid=[]
    for(const mesh of root.listMeshes())for(const p of mesh.listPrimitives()){
      const dye=p.getAttribute('COLOR_0')
      if(!dye)continue
      const label=p.getMaterial().getName()
      const amount=label==='Iris Enamel'?.21:label==='Expression'?.23:label==='Hair Ink'?.87:label==='Apricot'?.44:
        /^(Brocade|Satin|Jacquard|Blue|Violet)$/.test(label)?.88:.69
      rigid.push({p:p.getAttribute('POSITION').getArray(),n:p.getAttribute('NORMAL').getArray(),index:p.getIndices().getArray(),
        rgba:dye.getArray(),channels:dye.getElementSize(),amount})
    }
    occlusion(rigid,true)
    // Hair colours occupy only the lowest eighth of the linear range.
    // Store that range as normalized bytes, restoring its gain through
    // the standard glTF baseColorFactor. Keep painted skin at full precision.
    for(const mesh of root.listMeshes())for(const p of mesh.listPrimitives()){
      const dye=p.getAttribute('COLOR_0'),m=p.getMaterial()
      if(!dye)continue
      if(m.getName()==='Hair Ink'){
        const src=dye.getArray(),bytes=new Uint8Array(4*dye.getCount())
        for(let i=0;i<dye.getCount();i++){
          for(let j=0;j<3;j++)bytes[4*i+j]=Math.min(255,Math.round(2040*src[i*3+j]))
          bytes[4*i+3]=255
        }
        m.setBaseColorFactor([.125,.125,.125,1])
        p.setAttribute('COLOR_0',make('VEC4',bytes,true))
      }else if(dye.getArray() instanceof Uint16Array){
        dye.setArray(Uint8Array.from(dye.getArray(),v=>Math.round(v/257)))
      }else if(dye.getArray() instanceof Float32Array){
        // Blender exports linear vertex colours as floats. A 12-bit
        // step remains below a display code for even the dark iris tones.
        const channels=dye.getArray()
        for(let i=0;i<channels.length;i++)channels[i]=Math.round(channels[i]*4096)/4096
      }
    }
  }
  if(actor){
    // Blender's sampled NLA export repeats constant bone scale and translation
    // channels in every action. Keep the transforms on the bind nodes when all
    // samples agree so that blending never has to evaluate redundant tracks.
    for(const animation of root.listAnimations()){
      for(const channel of animation.listChannels()){
        const key=channel.getTargetPath(),node=channel.getTargetNode(),sampler=channel.getSampler()
        const rest=key==='translation'?node.getTranslation():key==='scale'?node.getScale():null
        if(!rest||!sampler.getOutput().getArray().every((v,i)=>Math.abs(v-rest[i%3])<1e-5))continue
        channel.dispose()
        if(!animation.listChannels().some(c=>c.getSampler()===sampler))sampler.dispose()
      }
    }
    // Zeros in sparse facial targets compress well with Meshopt. Leaving
    // these sparse bypasses the encoder and stores raw float/index blocks.
    for(const accessor of root.listAccessors())accessor.setSparse(false)
    // Reorder triangle and vertex streams together, including facial deltas.
    // This improves cache reuse as well as the index compressor's match rate.
    for(const mesh of root.listMeshes())for(const p of mesh.listPrimitives()){
      // Mirrored brows and eyes share an index accessor on import. Isolate
      // it before reordering. Leave any shared vertex streams untouched.
      if(p.getMode()!==4)continue
      if(p.getIndices().listParents().length>2)p.setIndices(p.getIndices().clone())
      const streams=[...p.listAttributes(),...p.listTargets().flatMap(t=>t.listAttributes())]
      if(streams.some(a=>a.listParents().length>2))continue
      const indices=p.getIndices(),next=new Uint32Array(indices.getArray())
      const [remap,count]=MeshoptEncoder.reorderMesh(next,true,true)
      indices.setArray(count<65535?new Uint16Array(next):next)
      for(const item of [p,...p.listTargets()])for(const key of item.listSemantics()){
        const attr=item.getAttribute(key),dim=attr.getElementSize()
        const src=attr.getArray(),out=new src.constructor(count*dim)
        // Rigid garments use ~0.06 mm steps. Keep the face two times
        // finer to preserve the space between the lids and the cornea.
        // Skin path lengths are smooth, bounded scalars. Nine bits of precision
        // preserve sub-millimetre precision over most of the scatter range.
        const field=key==='TEXCOORD_0'&&p.getMaterial()?.getName()==='Apricot'
        // Hair tangents are generated from these UVs on load. Keep enough
        // precision for the short stitched sections and the iris normal map.
        const scale=key==='TEXCOORD_0'&&royal.includes(name)?(field?512:4096):
          key==='POSITION'?(p.listTargets().length&&item===p?32768:16384):
          key==='NORMAL'?(item!==p?128:royal.includes(name)?1024:0):0
        for(let i=0;i<remap.length;i++)if(remap[i]<count){
          for(let j=0;j<dim;j++){
            const v=src[i*dim+j]
            out[remap[i]*dim+j]=scale?Math.round(v*scale)/scale:v
          }
        }
        if(key==='WEIGHTS_0'&&!attr.getNormalized()){
          // Quantize cumulative weights to keep their sum exactly one.
          const w=new Uint8Array(out.length)
          for(let i=0;i<out.length;i+=4){
            let sum=0,prev=0
            for(let k=0;k<4;k++){
              sum+=out[i+k]
              const q=Math.round(sum*255)
              w[i+k]=q-prev;prev=q
            }
          }
          attr.setArray(w).setNormalized(true)
        }else attr.setArray(out)
      }
    }
  }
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
    console.log(file,{before:sourceSize,bytes:bytes.length,primitives,calls,triangles,tris})
    await writeFile(file+'.partial',bytes);await rename(file+'.partial',file)
  }
  await output(path)
  if(name!=='Archipelago')return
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
