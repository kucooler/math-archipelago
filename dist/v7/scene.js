import {simplifyPasses} from './shadows.js'
import {stonework} from './nephrite.js?v=10'
import {lanterns} from "./aura.js?v=10"
import {blossom,peachFrame} from "./blossoms.js"
import * as T from '../three.min.js'
import {heaven,sunrise} from './heaven.js?v=10'
import {hallOffset,hallRise,gateWidth,gateHeight} from './path.js'
import {spirits} from './spirits.js'

function illumination(scene,renderer,reduced){
  scene.fog=new T.Fog(0xffecd2,16,131)
  scene.add(new T.HemisphereLight(0xfff5ed,0xc5cdf3,1.58))
  const sun=new T.DirectionalLight(0xffdcaa,2.9)
  const fill=new T.DirectionalLight(0xfff1e6,1.45)
  fill.position.set(3,3,5)
  const glow=new T.PointLight(0xffcd87,25,12,2)
  glow.position.set(0,6.35+hallRise,-12.86-hallOffset)
  scene.add(sun,sun.target,fill,glow)
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=reduced?T.PCFShadowMap:T.PCFSoftShadowMap
  sun.castShadow=true
  const span=reduced?10:15
  sun.shadow.mapSize.setScalar(reduced?1024:2048)
  Object.assign(sun.shadow.camera,{left:-span,right:span,bottom:-span,top:span,near:.25,far:85})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias=-.00018;sun.shadow.normalBias=.016
  const offset=sunrise.clone().setY(.71).normalize().multiplyScalar(41)
  return target=>{
    sun.target.position.set(Math.round(target.x),Math.round(target.y),Math.round(target.z))
    sun.position.copy(sun.target.position).add(offset)
  }
}
function water(scene,model){
  const fish=Array.from({length:7},(_,i)=>model.getObjectByName('Koi_'+(i+1)))
  const clock={value:0}
  const pond=new T.Mesh(new T.CircleGeometry(3.18,84),new T.ShaderMaterial({
    uniforms:{clock},transparent:true,depthWrite:false,
    vertexShader:`
      varying vec3 world;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        world=p.xyz;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 world;
      uniform float clock;
      void main(){
        vec2 p=world.xz-vec2(9.7,4.4);
        float f=.5+.5*sin(12.*p.x+cos(p.y*7.-clock)+clock*2.7);
        float g=sin(28.*p.y+f*3.4+clock*1.47);
        float d=length(p-vec2(1.45,-1.));
        float ring=pow(max(cos(d*21.-clock*6.),0.),14.)*max(1.-d*.51,0.);
        float a=pow(max(g*f,0.),6.)+ring;
        float fresnel=pow(1.-normalize(cameraPosition-world).y,3.);
        vec3 c=mix(vec3(.06,.69,.74),vec3(.72,.92,1.),fresnel);
        gl_FragColor=vec4(c+a,clamp(.28+fresnel*.35+a*.7,.0,.91));
        gl_FragColor=linearToOutputTexel(sRGBTransferEOTF(max(gl_FragColor,vec4(0.))));
      }`
  }))
  pond.rotation.x=-Math.PI/2
  pond.position.set(9.7,.035,4.4)
  scene.add(pond)
  return t=>{
    clock.value=t
    fish.forEach((o,i)=>{if(o)o.rotation.y=t*(i%3===0?-1:1)*(.54/(.59+.303*i))+.045*Math.sin(i+t*2)})
  }
}

function petals(scene,reduced){
  const n=reduced?90:220
  const geo=new T.SphereGeometry(1,6,4)
  const mesh=new T.InstancedMesh(geo,new T.MeshLambertMaterial({side:T.DoubleSide}),n)
  const o=new T.Object3D()
  for(let i=0;i<n;i++)mesh.setColorAt(i,new T.Color([0xff8b9b,0xffd4da,0xff648e,0xffacb8][i%4]))
  mesh.frustumCulled=false
  scene.add(mesh)
  return t=>{
    for(let i=0;i<n;i++){
      const a=i*1.46+t*.75
      const z=(i*7.548%45)-8+Math.cos(a*.7)*.83
      const w=z>15?8:16
      const s=.024+.026*(i%7)/6
      o.scale.set(s,.17*s,s*1.45)
      o.position.set((i*15.28+t*.84)%(2*w)-w+Math.sin(a),8-(i*1.65+t*.55)%9+.15*Math.cos(a*2),z)
      o.rotation.set(a*1.62,i+.8*t,a*2.16)
      o.updateMatrix()
      mesh.setMatrixAt(i,o.matrix)
    }
    mesh.instanceMatrix.needsUpdate=true
  }
}

export function garden(renderer,assets,reduced=false){
  const scene=new T.Scene()
  const light=illumination(scene,renderer,reduced)
  const stone=stonework(scene,reduced)
  const sky=heaven(scene,assets.cloud,reduced)
  blossom(scene,reduced)
  const boughs=peachFrame(scene)
  lanterns(scene)
  for(const name of ['Yaochi','Nantian','Lingxiao','Tiantai']){
    const model=assets[name].scene
    // The gate stands on its own footings, with open sightlines up to
    // the imperial hall. Transform its parts together about their centre.
    for(const part of model.children)if(part.name.startsWith('Gate_')){
      part.scale.set(gateWidth,gateHeight,.82)
      part.position.z=11*(1-.82)
    }
    if(name==='Lingxiao')model.position.set(0,hallRise,-hallOffset)
    if(name==='Tiantai')model.position.set(0,4.38,-12)
    model.traverse(o=>{
      if(!o.isMesh)return
      o.castShadow=name!=='Tiantai'
      o.receiveShadow=name!=='Tiantai'
      simplifyPasses(o,reduced)
      const m=o.material
      stone.finish(m,name==='Nantian')
      if(m.name==='Filigree'){m.metalness=.3;m.roughness=.34}
      if(m.name==='Crystal'){m.emissive.set(0xffbe46);m.emissiveIntensity=.44}
    })
    model.userData.skipReflection=name!=='Nantian'
    scene.add(model)
  }
  const ripple=water(scene,assets.Yaochi.scene),drift=petals(scene,reduced)
  const animals=spirits(scene,reduced)
  let shadowAt=-1
  renderer.shadowMap.autoUpdate=!reduced
  function update(t,dt,target,greeting,portrait){
    boughs(t,greeting)
    stone.tick(t,portrait)
    if(!reduced||t>=shadowAt){
      light(target)
      if(reduced){
        renderer.shadowMap.needsUpdate=true
        shadowAt=t+1/30-.00001
      }
    }
    sky(t);ripple(t);drift(t);animals.update(t,dt)
  }
  return {scene,animals,update}
}
