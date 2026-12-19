// A 1024-pixel shadow spanning 20 metres cannot resolve individual hairs.
// Cluster vertices into cells at load time. The retained indices still use
// the original skin, animation and blend shapes. Keep different joints apart.
export function clusteredIndex(geometry,cell){
  const {position,skinIndex}=geometry.attributes,index=geometry.index
  if(!index||index.count<1800)return null
  const scale=1/cell,vertices=position.array,bones=skinIndex?.array
  const heads=new Uint32Array(position.count)
  const bins=new Map()
  for(let i=0;i<position.count;i++){
    const x=Math.round(vertices[3*i]*scale)
    const y=Math.round(vertices[3*i+1]*scale)
    const z=Math.round(vertices[3*i+2]*scale)
    // Coordinates fit in signed 14-bit cells for the authored sets.
    const tag=bones?bones[i*4]:0
    const key=x+16384*(y+16384*(z+16384*tag))
    let first=bins.get(key)
    if(first===undefined){first=i;bins.set(key,i)}
    heads[i]=first
  }
  const original=index.array
  const compact=new original.constructor(original.length)
  let end=0
  for(let i=0;i<original.length;i+=3){
    const a=heads[original[i]],b=heads[original[i+1]],c=heads[original[i+2]]
    if(a===b||a===c||b===c)continue
    compact[end++]=a
    compact[end++]=b
    compact[end++]=c
  }
  if(end<3||end>.85*original.length)return null
  return new index.constructor(compact.slice(0,end),1)
}

export function simplifyPasses(mesh,lite){
  if(!mesh.castShadow&&!(lite&&mesh.isSkinnedMesh&&!mesh.morphTargetDictionary))return
  const g=mesh.geometry
  const trim=mesh.material.name==='Filigree'
  const cell=mesh.isSkinnedMesh?(lite?.023:.014):(lite?(trim?.162:.106):.057)
  const projected=clusteredIndex(g,cell)
  if(!projected)return
  const full=g.index
  mesh.onBeforeShadow=()=>g.setIndex(projected)
  mesh.onAfterShadow=()=>g.setIndex(full)
  // Reflections are filtered at 256 or 512 pixels. Retain the full silk
  // UV seams and facial details even in this pass.
  if(!mesh.material.map&&!mesh.morphTargetDictionary){
    mesh.onBeforeRender=(_r,_s,camera)=>{
      if(camera.userData.jadeReflection)g.setIndex(projected)
    }
    mesh.onAfterRender=()=>g.setIndex(full)
  }
}
