// Shared geometry and baked lighting for both hardware and CPU projection.
import * as T from './three.min.js'
export const pi=Math.PI, tau=2*pi
export const xyz=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export function group(parent,x=0,y=0,z=0){
  const o=new T.Group()
  o.position.set(x,y,z)
  parent?.add(o)
  return o
}
const shapes=new Map()
const paint=new T.MeshBasicMaterial({vertexColors:true})
export function part(g,geometry,c,x,y,z,w=1,h=1,d=1){
  const o=new T.Mesh(geometry,paint)
  o.userData.tint=c
  o.scale.set(w,h,d)
  o.position.set(x,y,z)
  g.add(o)
  return o
}
function cached(k,f){
  if(!shapes.has(k))shapes.set(k,f())
  return shapes.get(k)
}
export function oval(g,c,x,y,z,w,h=w,d=w,n=10){
  return part(g,cached('s'+n,()=>new T.SphereGeometry(1,n,Math.max(5,n*.65|0))),c,x,y,z,w,h,d)
}
export function rock(g,c,x,y,z,w,h=w,d=w){
  return part(g,cached('d',()=>new T.DodecahedronGeometry()),c,x,y,z,w,h,d)
}
export function box(g,c,x,y,z,w,h,d,r=0){
  const geo=r?cached([w,h,d,r].join(':'),()=>new T.RoundedBoxGeometry(w,h,d,1,r)):cached('box',()=>new T.BoxGeometry())
  return r?part(g,geo,c,x,y,z):part(g,geo,c,x,y,z,w,h,d)
}
export function cyl(g,c,x,y,z,r,h,top=r,n=18){
  const t=top/r
  return part(g,cached('c'+n+'|'+t,()=>new T.CylinderGeometry(t,1,1,n)),c,x,y,z,r,h,r)
}
export function hoop(g,c,x,y,z,r,width,vertical=false){
  const o=part(g,cached('t'+width/r,()=>new T.TorusGeometry(1,width/r,7,28)),c,x,y,z,r,r,r)
  if(!vertical)o.rotation.x=pi/2
  return o
}
export function jewel(g,c,x,y,z,r,h=r){
  return part(g,cached('j',()=>new T.OctahedronGeometry()),c,x,y,z,r,h,r)
}
export function star(g,c,x,y,z,r){
  const geo=cached('star',()=>{
    const s=new T.Shape()
    for(let i=0;i<10;i++){
      const a=i*pi/5,rad=i%2?.49:1
      s[i?'lineTo':'moveTo'](Math.sin(a)*rad,Math.cos(a)*rad)
    }
    s.closePath()
    return new T.ExtrudeGeometry(s,{depth:.2,bevelSize:.08,bevelThickness:.075,bevelSegments:2})
  })
  return part(g,geo,c,x,y,z,r,r,r)
}
const Y=xyz(0,1,0)
export function rod(g,c,a,b,r,n=7){
  const mid=a.clone().lerp(b,.5)
  const o=cyl(g,c,mid.x,mid.y,mid.z,r,a.distanceTo(b),r,n)
  o.quaternion.setFromUnitVectors(Y,b.clone().sub(a).normalize())
  return o
}
// Bake a warm key, soft sky fill, colored bounce and edge highlights once.
// Each independently animated object then needs a single draw call.
export function bake(model,night=false){
  model.updateMatrixWorld(true)
  const normalMatrix=new T.Matrix3(),p=xyz(),n=xyz(),color=new T.Color()
  const light=xyz(-.52,.83,.55).normalize()
  const pos=[],rgb=[],indices=[]
  model.traverse(o=>{
    if(!o.isMesh)return
    const {position,normal}=o.geometry.attributes
    const base=pos.length/3
    normalMatrix.getNormalMatrix(o.matrixWorld)
    color.setHex(o.userData.tint)
    const warm=color.r>.8&&color.g>.35&&color.b<.14
    for(let i=0;i<position.count;i++){
      p.fromBufferAttribute(position,i).applyMatrix4(o.matrixWorld)
      n.fromBufferAttribute(normal,i).applyNormalMatrix(normalMatrix)
      const key=Math.max(0,n.dot(light))
      const sky=Math.max(0,n.y)*.25
      const front=Math.max(0,n.z)
      const rim=Math.pow(Math.max(0,n.x*.64+n.y*.68-n.z*.33),4)
      const gloss=Math.pow(Math.max(0,-.26*n.x+.52*n.y+.81*n.z),20)*.24
      const l=.43+sky+key*.68+.09*front
      const glow=night&&warm?.48:0
      const r=color.r*(l*(night?.76:1)+glow)+rim*.29+gloss
      const gr=color.g*(l*(night?.78:1)+glow)+rim*.35+gloss
      const b=color.b*(l*(night?1.27:1.02)+.13*(1-key))+rim*.52+gloss+.02*(1-key)
      pos.push(p.x,p.y,p.z)
      rgb.push(r,gr,b)
    }
    const ix=o.geometry.index
    for(let j=0;j<(ix?.count||position.count);j++)indices.push(base+(ix?ix.array[j]:j))
  })
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geometry.setIndex(indices)
  geometry.computeBoundingSphere()
  return new T.Mesh(geometry,paint)
}

// Software depth buffer for devices without WebGL 2. Uses the same camera,
// mesh vertices and triangle indices as the GPU path. No scene bitmaps.
const srgb=Float32Array.from({length:1025},(_,i)=>255*(i<3.206?12.92*i/1024:1.055*Math.pow(i/1024,1/2.4)-.055))
const projections=new WeakMap(),depths=new WeakMap()
export function raster(scene,camera,width,height,output=new Uint8ClampedArray(width*height*4)){
  output.fill(0)
  let depth=depths.get(output)
  if(!depth||depth.length!==width*height){depth=new Float32Array(width*height);depths.set(output,depth)}
  depth.fill(Infinity)
  camera.updateMatrixWorld()
  scene.updateMatrixWorld()
  const vp=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  const m=new T.Matrix4()
  scene.traverseVisible(o=>{
    if(!o.isMesh)return
    const geom=o.geometry,ids=geom.index.array
    const coord=geom.attributes.position.array,colors=geom.attributes.color.array
    let verts=projections.get(geom)
    if(!verts||verts.length!==coord.length){verts=new Float32Array(coord.length);projections.set(geom,verts)}
    const a=m.multiplyMatrices(vp,o.matrixWorld).elements
    for(let i=0;i<coord.length;i+=3){
      const x=coord[i],y=coord[i+1],z=coord[i+2]
      const w=a[3]*x+a[7]*y+a[11]*z+a[15]
      verts[i]=((a[0]*x+a[4]*y+a[8]*z+a[12])/w+1)*width*.5
      verts[i+1]=(1-(a[1]*x+a[5]*y+a[9]*z+a[13])/w)*height*.5
      verts[i+2]=w<=.05?2:(a[2]*x+a[6]*y+a[10]*z+a[14])/w
    }
    for(let f=0;f<ids.length;f+=3){
      const i=ids[f]*3,j=ids[f+1]*3,k=ids[f+2]*3
      const u=verts[i],v=verts[i+1],z=verts[i+2]
      if(z>1||verts[j+2]>1||verts[k+2]>1)continue
      const x1=verts[j],y1=verts[j+1],x2=verts[k],y2=verts[k+1]
      const dx=x1-u,dy=y1-v,ex=x2-u,ey=y2-v
      const area=dx*ey-dy*ex
      if(area>=-.00001)continue
      const xMin=Math.max(0,Math.ceil(Math.min(u,x1,x2))),xMax=Math.min(width-1,Math.floor(Math.max(u,x1,x2)))
      const yMin=Math.max(0,Math.ceil(Math.min(v,y1,y2))),yMax=Math.min(height-1,Math.floor(Math.max(v,y1,y2)))
      if(xMin>xMax||yMin>yMax)continue
      for(let y=yMin;y<=yMax;y++)for(let x=xMin;x<=xMax;x++){
        const l=((x-u)*ey-(y-v)*ex)/area
        if(l<-.0001)continue
        const h=((y-v)*dx-(x-u)*dy)/area
        const b=1-l-h
        if(h<-.0001||b<-.0001)continue
        const index=y*width+x,d=z*b+verts[j+2]*l+verts[k+2]*h
        if(depth[index]<d)continue
        depth[index]=d
        for(let c=0;c<3;c++){
          const val=colors[i+c]*b+colors[j+c]*l+colors[k+c]*h
          output[4*index+c]=srgb[Math.min(1024,Math.max(0,1024*val|0))]
        }
        output[4*index+3]=255
      }
    }
  })
  return output
}
