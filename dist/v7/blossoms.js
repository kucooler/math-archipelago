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
      const target=xyz(s*(k===0?(s<0?1.29:1.96):2.8+r()*3.6),k===0?2.13:2.36+.98*r(),k===0?31.13:29.4+r()*3.4)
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
