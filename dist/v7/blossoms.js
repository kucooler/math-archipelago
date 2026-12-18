import * as T from '../three.min.js'
import {group,oval,rod,rock,bake,xyz,part} from '../studio.js'

// A pair of peach trees growing over the lip of the lotus terrace.
// Model even the foreground buds in 3D so the camera can turn under them.
export function blossom(scene,lite){
  let n=814
  const r=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
  const wood=group()
  const flowers=[],bloom=group(),leaf=group()
  // Each flower uses 33 facets even when a branch sits right by the lens.
  const disk=new T.CircleGeometry(1,5)
  for(let i=0;i<5;i++){
    const a=i*Math.PI*.4
    const p=part(bloom,disk,i%2?0xffb8ba:0xff8597,.029*Math.cos(a),.029*Math.sin(a),.01,.031,.021,1)
    p.rotation.set(.24,-.26,a)
  }
  part(bloom,new T.CircleGeometry(1,8),0xffd152,0,0,.023,.012,.012,1)
  part(leaf,disk,0x41804e,0,.037,0,.018,.061,1)
  const a=xyz(),b=xyz()
  for(const s of [-1,1]){
    const x=s*5.52,z=31.25
    rock(wood,0x536574,x,-.74,z,.92,1.23,1.12)
    rock(wood,0x87957d,x+.22,-.28,z+.31,.68,.77,.74)
    const twig=(p,q,w)=>{
      rod(wood,0x532035,p,q,w)
      oval(wood,0x592138,q.x,q.y,q.z,w*1.06,w*1.13,w,6)
    }
    const joint=xyz(x+s*.08,1.6,z),base=xyz(x,.26,z)
    twig(base,joint,.136)
    for(let k=0;k<7;k++){
      let prev=joint
      const target=xyz(s*(k===0?(s<0?2.81:3.16):2.8+r()*3.6),k===0?3.09:2.36+.98*r(),k===0?30.21:29.4+r()*3.4)
      for(let i=1;i<=7;i++){
        const end=joint.clone().lerp(target,i/7)
        end.y+=.35*Math.sin(i*.5)+.19*(r()-.5)
        end.z+=r()*.22
        twig(prev,end,.012+.072*(1-i/7))
        if(i>2)for(let j=0;j<2;j++){
          a.copy(end)
          b.copy(a).add(xyz(r()*.72-.36,r()*.78-.37,r()*.57-.28))
          twig(a,b,.009)
          for(let l=0;l<(lite?4:8);l++){
            const o=new T.Object3D()
            o.position.copy(a).lerp(b,r()*.72+.35)
            o.position.x+=.143*(r()-.5)
            o.position.y+=.15*(r()-.5)
            o.rotation.set(1.79*(r()-.5),1.95*(r()-.5),r()*Math.PI*2)
            o.scale.setScalar(.39+r()*.87)
            o.updateMatrix()
            flowers.push(o.matrix)
          }
        }
        prev=end
      }
    }
  }
  scene.add(bake(wood))
  for(const [parts,isLeaf] of [[bloom,false],[leaf,true]]){
    const m=bake(parts),transforms=flowers.filter((_,i)=>(i%7===0)===isLeaf)
    const mat=m.material.clone()
    mat.side=T.DoubleSide
    const mesh=new T.InstancedMesh(m.geometry,mat,transforms.length)
    transforms.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix))
    scene.add(mesh)
  }
}

// Twisted boughs at the edge of the opening shot. The corolla is a
// sculpted cup with a notched tip, five vein ridges and eight anthers.
export function peachFrame(scene){
  const {sin,cos,PI}=Math,tau=2*PI
  let seed=57
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const pos=[],rgb=[],idx=[]
  const color=n=>new T.Color(n)
  function vertex(x,y,z,c){
    pos.push(x,y,z)
    rgb.push(c.r,c.g,c.b)
    return pos.length/3-1
  }
  for(let i=0;i<5;i++){
    const theta=i*tau/5
    for(let j=0;j<=6;j++)for(let l=0;l<=6;l++){
      const u=j/6,v=l/3-1
      const a=theta+.74*v+.11*u
      const radius=.052*u*(1-.236*v*v-.087*Math.exp(-44*v*v))
      const depth=.012*u*u+.006*u*(v*v+.18*cos(v*11)+sin(theta+v))
      const c=color(0xd91d54).lerp(color(i%2?0xff93ab:0xffafbc),u)
      c.lerp(color(0xffefd6),u**4*.97).multiplyScalar(.82+.19*sin(6*v+i)+.25*u)
      const k=vertex(cos(a)*radius,sin(a)*radius,depth,c)
      if(j&&l)idx.push(k,k-1,k-7,k-1,k-8,k-7)
    }
  }
  for(let j=0;j<9;j++){
    const a=j*tau/9
    const x=.013*cos(a),y=.013*sin(a),z=.016+.004*sin(a*3)
    let k=vertex(x,y,z,color(0xffce41))
    vertex(.0015*sin(a),-.0015*cos(a),.001,color(0xff6c3a))
    vertex(-.0015*sin(a),.0015*cos(a),.001,color(0xff9952))
    idx.push(k,k+1,k+2)
    for(let u=0;u<6;u++){
      const t=u*tau/6
      vertex(x+.003*cos(t),y+.003*sin(t),z,color(u<3?0xfff395:0xffbd20))
      idx.push(k,k+u+3,k+3+(u+1)%6)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geo.setIndex(idx)
  const wood=group(),blooms=[],canopy=group(scene)
  const twig=(a,b,w)=>{
    rod(wood,0x69211c,a,b,w)
    oval(wood,0x812f23,b.x,b.y,b.z,w,w,w,6)
  }
  for(const side of [-1,1]){
    const top=side<0
    const points=top?[[5.55,1.64,31.26],[3.66,2.32,30.6],[1.77,1.435,30.17],[1.27,1.594,30.19],[.91,1.701,30.14],[.56,1.647,30.14]]:
      [[5.56,1.6,31.21],[3.94,.26,31.65],[1.63,.13,30.92],[.97,.407,30.88],[.90,.416,30.97],[.75,.423,31.03]]
    let prev
    for(let i=0;i<points.length;i++){
      const [x,y,z]=points[i],p=xyz(side*x,y,z)
      if(prev)twig(prev,p,.005+.009*(5-i))
      if(i>=3)for(let j=0;j<5;j++){
        const start=prev.clone().lerp(p,j/5)
        const q=start.clone().add(xyz(rand()*.23-.115,(rand()-.5)*(top?.33:.17),rand()*.135-.054))
        if(top&&q.x> -1.2)q.y=Math.max(1.578,q.y)
        twig(start,q,.006)
        for(let k=0;k<5;k++){
          const o=new T.Object3D()
          o.position.copy(start).lerp(q,.14+rand()*1.17)
          o.position.x+=.11*(rand()-.5)
          o.position.y+=.08*(rand()-.5)
          o.position.z+=.02+.05*rand()
          o.rotation.set((rand()-.5)*2.52,(rand()-.5)*2.76,rand()*tau)
          o.scale.setScalar((.39+.69*rand())*(top?1:.88))
          o.updateMatrix()
          blooms.push(o.matrix)
        }
        const leaf=oval(wood,0x688237,q.x,q.y,q.z,.014,.038,.007,6)
        leaf.rotation.set(rand(),rand(),rand()*tau)
      }
      prev=p
    }
  }
  const flowers=new T.InstancedMesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),blooms.length)
  blooms.forEach((matrix,i)=>flowers.setMatrixAt(i,matrix))
  canopy.add(bake(wood),flowers)
  canopy.userData.skipReflection=true
  return (t,k)=>{
    canopy.visible=k>.005
    canopy.position.y=.008*Math.sin(1.67*t)
    canopy.scale.x=1+3*(1-k)
  }
}
