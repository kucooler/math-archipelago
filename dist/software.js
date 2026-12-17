import * as T from './three.min.js'
import {raster} from './studio.js'

// Rasterize posed vertices with the map's depth buffer when WebGL2 is unavailable.
export function software(ctx,scene){
  const canvas=ctx.canvas
  const projected=new T.Scene(),v=new T.Vector3(),light=new T.Vector3(-.43,.74,.5).normalize()
  const sources=[],base=new T.Vector3(),vertex=new T.Vector3()
  scene.updateMatrixWorld(true)
  scene.traverse(o=>{
    if(!o.isMesh)return
    const pos=o.geometry.attributes.position, normal=o.geometry.attributes.normal
    if(o.isInstancedMesh)return
    const geom=new T.BufferGeometry()
    geom.setIndex(o.geometry.index)
    geom.setAttribute('position',o.isSkinnedMesh?pos.clone():pos)
    const colors=new Float32Array(pos.count*3)
    const c=o.material.color,attr=o.geometry.attributes.color
    for(let i=0;i<pos.count;i++){
      const shade=.54+.67*Math.max(0,v.fromBufferAttribute(normal,i).dot(light))
      colors[i*3]=c.r*shade*(attr?attr.getX(i):1)
      colors[i*3+1]=c.g*shade*(attr?attr.getY(i):1)
      colors[i*3+2]=c.b*shade*(attr?attr.getZ(i):1)+.014
    }
    geom.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    const mesh=new T.Mesh(geom)
    mesh.matrixAutoUpdate=false
    mesh.matrix.copy(o.matrixWorld)
    // Cache a skinning transform for each joint. Rigid vertices avoid the
    // generic four-weight path while cloth and expressions keep full blending.
    const quick=o.isSkinnedMesh&&o.geometry.attributes.skinWeight
    const bones=quick?o.skeleton.bones.map(()=>new T.Matrix4()):null
    projected.add(mesh);sources.push([o,mesh,bones])
  })
  const view=new T.Matrix4(),frustum=new T.Frustum()
  const normal=new T.Vector3(),delta=new T.Vector3(),localLight=new T.Vector3()
  const headMatrix=new T.Matrix4()
  let buffer
  return cam=>{
    scene.updateMatrixWorld(true)
    cam.updateMatrixWorld()
    frustum.setFromProjectionMatrix(view.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
    for(const [o,m,bones] of sources){
      let root=o
      while(root.visible&&root.parent)root=root.parent
      m.visible=root.visible
      if(!m.visible)continue
      if(o.isSkinnedMesh){
        m.matrix.copy(o.matrixWorld)
        const pos=m.geometry.attributes.position,src=o.geometry.attributes
        if(bones)for(let j=0;j<bones.length;j++){
          bones[j].multiplyMatrices(o.skeleton.bones[j].matrixWorld,o.skeleton.boneInverses[j])
            .multiply(o.bindMatrix).premultiply(o.bindMatrixInverse)
        }
        // The seven face meshes are rigidly bound to the head. Apply the
        // same morph weights to positions and normals before skinning.
        const weights=o.morphTargetInfluences,morph=o.geometry.morphAttributes
        const facial=weights&&bones&&morph.normal&&src.color&&o.geometry.morphTargetsRelative
        if(facial){
          headMatrix.multiplyMatrices(o.matrixWorld,bones[src.skinIndex.getX(0)]).invert()
          localLight.copy(light).transformDirection(headMatrix)
        }
        for(let i=0;i<pos.count;i++){
          if(facial){
            v.fromBufferAttribute(src.position,i)
            normal.fromBufferAttribute(src.normal,i)
            for(let j=0;j<weights.length;j++){
              if(weights[j]<.0001)continue
              v.addScaledVector(delta.fromBufferAttribute(morph.position[j],i),weights[j])
              normal.addScaledVector(delta.fromBufferAttribute(morph.normal[j],i),weights[j])
            }
            const shade=.74+.42*Math.max(0,normal.normalize().dot(localLight))
            m.geometry.attributes.color.setXYZ(i,src.color.getX(i)*shade,src.color.getY(i)*shade,src.color.getZ(i)*shade+.008)
            v.applyMatrix4(bones[src.skinIndex.getX(i)])
          }else if(!bones||weights)o.getVertexPosition(i,v)
          else if(src.skinWeight.getX(i)===1)v.fromBufferAttribute(src.position,i).applyMatrix4(bones[src.skinIndex.getX(i)])
          else{
            base.fromBufferAttribute(src.position,i)
            v.set(0,0,0)
            for(let slot=0;slot<4;slot++){
              const weight=src.skinWeight.getComponent(i,slot)
              if(!weight)continue
              const bone=bones[src.skinIndex.getComponent(i,slot)]
              v.addScaledVector(vertex.copy(base).applyMatrix4(bone),weight)
            }
          }
          pos.setXYZ(i,v.x,v.y,v.z)
        }
      }else{
        m.matrix.copy(o.matrixWorld)
        m.visible=frustum.intersectsObject(o)
      }
    }
    if(!buffer||buffer.width!==canvas.width||buffer.height!==canvas.height)buffer=ctx.createImageData(canvas.width,canvas.height)
    raster(projected,cam,canvas.width,canvas.height,buffer.data)
    ctx.putImageData(buffer,0,0)
  }
}
