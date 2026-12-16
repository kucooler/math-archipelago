import {regalia} from './charms.js'
import * as T from './three.min.js'
import {atmosphere,dress,model,performer,placeLighting,releaseScene} from './stage.js'

const centers=[[-24,16],[-24,-16],[24,-16],[24,16],[0,0]]
const day=new T.Vector3(-.42,.74,.51).normalize()

// The overview has independent portrait and widescreen layouts. Keep the
// original hit volumes in place while progressively swapping in the models.
export async function improveMap(world,kid,gpu,changed,valid){
  const {scene}=await model('Atlas')
  if(!valid()){releaseScene(scene);return}
  const groups=centers.map(([x,z],i)=>{
    const shell=new T.Group(),offset=new T.Group()
    offset.position.set(-x,0,-z);shell.add(offset)
    shell.scale.setScalar(i===4?.239:.418)
    world.sites[i].root.add(shell)
    return offset
  })
  const align=[],arches=new Set()
  for(const part of [...scene.children]){
    const box=new T.Box3().setFromObject(part)
    const pos=box.getCenter(new T.Vector3())
    const distances=centers.map(([x,z])=>Math.hypot(pos.x-x,pos.z-z))
    const i=distances.indexOf(Math.min(...distances))
    if(/causeway/i.test(part.name)){
      const port=['Wind','Memory','Stars','Desert'].findIndex(tag=>part.name.startsWith(tag))
      if(port<0)continue
      const girder=new T.Group()
      const [x,z]=centers[port]
      part.position.set(-2.565,0,0);part.rotation.y=Math.atan2(z,x)
      girder.add(part);arches.add(girder);world.backdrop.add(girder)
      align.push(()=>{
        const home=world.sites[4].root,to=world.sites[port].root
        const axis=to.position.clone().sub(home.position).setY(0).normalize()
        const start=home.position.clone().addScaledVector(axis,2.8*home.scale.x)
        const end=to.position.clone().addScaledVector(axis,-2.75*to.scale.x)
        const span=end.clone().sub(start)
        girder.visible=span.dot(axis)>0
        girder.position.copy(start).lerp(end,.5)
        // Align the bridge deck with world-up even when its axis points west.
        girder.rotation.order='YXZ'
        girder.rotation.set(0,-Math.atan2(span.z,span.x),Math.atan2(span.y,Math.hypot(span.x,span.z)),'YXZ')
        const width=.295*Math.min(home.scale.x,to.scale.x)
        girder.scale.set(span.length()/11.41,width,width)
      })
    }else groups[i].add(part)
    if(/windmill.*pivot/i.test(part.name))world.rotor=part
    if(/celestial_orrery/i.test(part.name))world.brass=part
    part.traverse(o=>{
      if(!o.isMesh)return
      o.userData.site=i
      if(!gpu){
        const g=o.geometry,attr=g.attributes.color,norm=g.attributes.normal
        const values=new Float32Array(norm.count*3),v=new T.Vector3(),col=o.material.color
        for(let n=0;n<norm.count;n++){
          const dot=Math.max(0,v.fromBufferAttribute(norm,n).dot(day))
          const light=(kid?.46:.63)+dot*.73
          values[n*3]=(attr?attr.getX(n):1)*light*col.r
          values[n*3+1]=(attr?attr.getY(n):1)*light*col.g
          values[n*3+2]=(attr?attr.getZ(n):1)*(light+(kid?.23:.04))*col.b+.014
        }
        g.setAttribute('color',new T.Float32BufferAttribute(values,3))
      }
    })
  }
  for(const {model} of world.sites)model.visible=false
  world.wheel.visible=false
  if(gpu){
    const {warm}=placeLighting(world.scene,kid)
    warm.intensity=1;warm.distance=2.3
    world.light=warm
    world.sky=atmosphere(world.scene,true)
  }
  for(const group of world.backdrop.children){
    if(group===world.air||group===world.backdrop.children[0])continue
    if(gpu&&!arches.has(group))group.visible=false
  }
  if(align.length===4){
    world.backdrop.children[0].visible=false
    world.align=()=>align.forEach(fn=>fn())
    world.align()
  }
  world.detail=true
  changed()
}
export async function improveRoom(room,kid,changed,valid){
  const [student,building]=await Promise.all([model(kid?'Maiqi':'Yize'),model('Archipelago')])
  if(!valid()){releaseScene(student.scene);releaseScene(building.scene);return}
  const library=new T.Group()
  for(const part of [...building.scene.children]){
    if(/reading|library|books|skylight|chandelier|masonry_wings/i.test(part.name))library.add(part)
  }
  if(library.children.length){
    library.scale.setScalar(3.8)
    library.position.set(0,-.55,17.44)
    room.scene.add(library)
    room.shell.visible=false
  }
  room.actor.visible=false
  room.player=performer(student,room.style)
  room.player.avatar.scale.setScalar(kid?2.05:2.25)
  room.player.avatar.position.y=.025
  room.scene.add(room.player.avatar)
  const {sun,warm}=placeLighting(room.scene,kid)
  sun.position.set(-3,6,6);warm.position.set(1,3.5,2.2);warm.intensity=17
  const rim=new T.DirectionalLight(0xffdeac,2.1)
  rim.position.set(3,6,-4)
  room.scene.add(rim)
  const decorate=regalia(room.player.avatar,kid)
  decorate(room.style)
  room.choose=style=>{
    decorate(style)
    dress(room.player.avatar,style)
    room.player.play('Wave',true)
  }
  changed()
}
