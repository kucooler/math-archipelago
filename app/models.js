// The site intentionally disallows runtime Wasm compilation via its CSP.
import { MeshoptDecoder } from 'meshoptimizer/meshopt_decoder_reference.js'
import { irradianceGLSL } from './irradiance.js'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const rigs = new Map(),
  library = new Map(),
  textures = new Map()
export const paintMap = (key) => textures.get(key)
const maps = ['atlas', 'grain', 'field', 'bounce', 'probes', 'gouache']
async function loadAssets() {
  const loader = new T.TextureLoader()
  const [model, ...images] = await Promise.all([
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/assets/summer.glb'),
    ...maps.map((k) => loader.loadAsync('/assets/' + k + '.webp')),
  ])
  for (const [i, name] of maps.entries()) {
    const tex = images[i]
    if (['atlas', 'field', 'gouache'].includes(name)) tex.colorSpace = T.SRGBColorSpace
    if (['atlas', 'probes', 'gouache'].includes(name)) tex.flipY = false
    if (name === 'grain') tex.wrapS = tex.wrapT = T.RepeatWrapping
    if (name === 'gouache') tex.anisotropy = 4
    if (name === 'probes') {
      tex.generateMipmaps = false
      tex.minFilter = T.LinearFilter
    }
    tex.userData.shared = true
    textures.set(name, tex)
  }
  return model
}
let pending
export async function loadSummer() {
  if (library.size) return
  pending ??= loadAssets()
  try {
    const { scene } = await pending
    registerGeometry(scene)
  } finally {
    pending = null
  }
}
export function shape(name) {
  const g = library.get(name)
  if (!g) throw new Error('模型资源不完整 · ' + name)
  return g
}
export function disposeSummer() {
  for (const g of library.values()) g.dispose()
  library.clear()
  rigs.clear()
  for (const tex of textures.values()) tex.dispose()
  textures.clear()
}
export function painted(part, dye = false) {
  const isFace = /Skin|Grin|Laugh|Eyes|Blink/.test(part)
  const isHair = /Locks|Braid/.test(part)
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    uniforms: {
      probes: { value: paintMap('probes') },
      outside: { value: 0 },
      lid: { value: 0 },
      gust: { value: new T.Vector2() },

      drape: { value: new T.Vector2() },
      ink: { value: isFace ? 0 : isHair ? 1 : 2 },
      dye: { value: dye ? 1 : 0 },
    },
    vertexShader: `${irradianceGLSL}
    varying vec3 ambient;
    uniform float outside;
    varying vec3 pigment;
    varying vec3 n;
    varying vec3 eye;
    uniform vec2 drape;
    #include <skinning_pars_vertex>
    uniform vec2 gust;
    uniform float lid;
    varying vec3 local;
    void main(){
     vec3 p=position;
     ${isHair || isFace ? 'p.y-=1.744;' : ''}
     local=p;
     ${
       part === 'Eyes'
         ? `
       float target=-.046+.006*sin(34.*(abs(p.x)-.044));
       p.z+=.007*lid;
       p.y=mix(p.y,target,lid);
     `
         : part === 'Laugh'
           ? `
       p.z+=.003*(1.-lid);
       p.y=mix(-.117-.008*cos(p.x*34.),p.y,lid);
     `
           : part === 'Locks'
             ? `
       float tip=smoothstep(.1,.276,length(p.xz))*(1.-smoothstep(-.072,.188,p.y));
       p.x+=gust.y*tip*sin(gust.x+14.*p.z);
       p.y+=gust.y*tip*cos(gust.x+p.x*18.)*.7;
     `
             : part === 'Braid'
               ? `
       float tip=smoothstep(.16,.788,-p.y);
       p.x+=tip*gust.y*sin(gust.x+p.y*6.);
       p.z+=tip*gust.y*cos(gust.x*.822+p.y*4.);
     `
               : ''
     }
     ${
       part === 'Skirt'
         ? `float hem=clamp((1.04-p.y)*1.86,0.,1.);
       // Unfold the decorated hem before bending it over seated knees.
       if(drape.y>.001){
         float a=atan(p.x,p.z/.88);
         float bias=.026*sin(5.*a+hem)+.029*cos(a)+.014*(sin(13.*a+.58*hem)+.37*sin(22.*a+hem)+.21*cos(7.*a-2.*hem));
         hem=mix(hem,(1.042-p.y)/(.534-bias),drape.y);
       }
       float front=smoothstep(-.18,.29,p.z);
       float seat=smoothstep(-.072,.102,p.z)*drape.y;
       float rear=1.-smoothstep(-.19,0.,p.z);
       p.z+=(drape.x*(front*.82-rear*.883)+seat*.304)*hem;
       p.y+=drape.x*.6*hem*front;
       p.y=mix(p.y,.988+.052*(1.-hem)-.286*smoothstep(.71,1.066,hem),seat);`
         : ''
     }
     ${
       part === 'Skirt'
         ? `
       float fabric=smoothstep(.06,.492,1.329-p.y);
       float ripple=sin(p.x*16.+p.z*9.+gust.x);
       p.y+=fabric*ripple*gust.y;
       p.z+=fabric*gust.y*.74*cos(p.x*21.+gust.x);`
         : ''
     }
     ${isHair || isFace ? 'p.y+=1.744;' : ''}
     vec3 transformed=p;
     vec3 objectNormal=normal;
     #include <skinbase_vertex>
     #include <skinnormal_vertex>
     #include <skinning_vertex>
     p=transformed;
     vec4 mv=modelViewMatrix*vec4(p,1.);
     vec3 world=(modelMatrix*vec4(p,1.)).xyz;
     ambient=outside>.5 ? clamp(.456+.587*probe(world*.5),.536,1.196):vec3(1.);
     n=normalMatrix*objectNormal;
     eye=-mv.xyz;
     pigment=color.rgb;
     gl_Position=projectionMatrix*mv;
    }`,
    fragmentShader: `
   varying vec3 ambient;
   uniform int ink;
   uniform int dye;
   varying vec3 local;
   varying vec3 pigment;
   varying vec3 n;
   varying vec3 eye;
   void main(){
    vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);
    vec3 v=normalize(eye);
    float edge=1.-max(0.,dot(v,N));
    float l=dot(N,normalize(vec3(-.46,.73,.44)));
    float key=smoothstep(-.124,.21,l);
    vec3 c=pigment;
    if(dye==1&&c.b>c.r*1.35)c=c.b*vec3(2.3,.342,.14);
    vec3 light=mix(vec3(.54,.48,.54),vec3(1.07,1.,.952),key);
    if(ink==0){
       light=mix(vec3(.927,.748,.726),vec3(1.049,1.015,1.),smoothstep(-.623,.45,l));
       c+=vec3(.073,.036,.019)*smoothstep(.55,1.,edge)*smoothstep(.13,.61,c.r);
    }
    else{
      light*=.89+.24*max(l,0.);
      float rim=smoothstep(.65,1.,edge)*max(0.,l+.21);
      c+=vec3(.57,.335,.137)*rim*(ink==1?1.02:.478);
      if(ink==2){
        float thread=sin(local.x*481.+local.z*208.)*sin(local.y*410.);
        c*=1.+.029*thread;
        c+=vec3(.042,.037,.028)*smoothstep(.64,.922,l)*(.5+.5*edge);
      }
      if(ink==1){
        float band=abs(dot(N,normalize(vec3(-.39,.443,.789)))-.876);
        c+=vec3(.154,.061,.017)*(1.-smoothstep(.007,.084,band))*max(l,0.);
        c*=.921+.086*smoothstep(-.123,.23,local.y);
      }
      c*=1.-.62*smoothstep(.58,.97,edge);
    }
    gl_FragColor=vec4(c*light*ambient,1.);
    #include <colorspace_fragment>
   }`,
  })
}
export function contact(parent, radius = 0.37, strength = 0.45) {
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      soles: { value: [new T.Vector3(), new T.Vector3()] },
      strength: { value: strength },
      outdoors: { value: false },
    },
    vertexShader: `
 varying vec2 loc, footprint;
 uniform bool outdoors;
 float ground(float z){
    z*=.5;
    if(z>2.&&z<6.)return .68*sin((z-2.)*.7854);
    return 2.*min(2.9,pow(max(-z-12.,0.),1.5)*.08);
 }
 void main(){
   loc=uv*2.-1.;footprint=vec2(0.);
   vec4 p=modelMatrix*vec4(position,1.);
   if(outdoors){
     // Extend the footprint along the light axis and conform to the bridge.
     loc=loc*vec2(1.77,2.99)+vec2(0.,1.18);
     vec2 direction=normalize(vec2(-9.,-7.));
     vec2 side=vec2(-direction.y,direction.x);
     vec2 offset=(direction*loc.y+side*loc.x);
     footprint=vec2(dot(offset,normalize(modelMatrix[0].xz)),dot(offset,normalize(modelMatrix[2].xz)))*.405;
     p.xz=modelMatrix[3].xz+offset*length(modelMatrix[0].xyz)*.45;
     p.y+=ground(p.z)-ground(modelMatrix[3].z);
   }
   gl_Position=projectionMatrix*viewMatrix*p;
 }`,
    fragmentShader: `varying vec2 loc, footprint;uniform float strength;uniform bool outdoors;
 float sole(vec3 foot){
   return foot.z*(1.-smoothstep(.2,1.,length((footprint-foot.xy)*vec2(5.49,3.98))));
 }
 uniform vec3 soles[2];
 void main(){
   float a=strength*(1.-smoothstep(.08,1.,length(loc)));
   if(outdoors){
     float body=length((loc-vec2(0.,1.52))*vec2(1.33,.705));
     float head=length((loc-vec2(0.,3.03))*vec2(1.17,1.14));
     a=max(a,.61*max(sole(soles[0]),sole(soles[1])));
     a=max(a,.395*(1.-smoothstep(.7,1.16,min(body,head))));
   }
   gl_FragColor=vec4(.104,.102,.18,a);
 }`,
  })
  const m = new T.Mesh(new T.PlaneGeometry(radius * 2, radius * 2), mat)
  m.rotation.x = -Math.PI * 0.5
  m.position.y = 0.033
  parent.add(m)
  return m
}

// The offline light baker assembles the same transforms without a browser.
export function registerGeometry(scene) {
  scene.updateMatrixWorld(true)
  scene.traverse((node) => {
    if (node.isSkinnedMesh) {
      const key = node.name.slice(0, 3)
      if (!rigs.has(key)) {
        const bones = node.skeleton.bones
        rigs.set(
          key,
          bones.map((b) => ({
            name: b.name.slice(3),
            parent: bones.indexOf(b.parent),
            rest: b.getWorldPosition(new T.Vector3()),
          })),
        )
      }
    }
    if (!node.isMesh) return
    const geometry = node.geometry
    geometry.userData.shared = true
    library.set(node.name, geometry)
    node.material.dispose()
  })
  // Body, trousers, hands and boots share one skeleton and pigment shader.
  // Merge once per tier, keeping face, hair and flapping cloth independent.
  for (const key of rigs.keys())
    for (const suffix of ['', 'Far']) {
      const names = [
        'Jacket',
        ...['L', 'R'].flatMap((s) => ['Arm', 'Fore', 'Thigh', 'Knee', 'Boot'].map((n) => n + s)),
      ]
      const ids = names.map((n) => key + n + suffix)
      const geometry = mergeGeometries(ids.map(shape))
      geometry.userData.shared = true
      library.set(key + 'Body' + suffix, geometry)
      for (const id of ids) {
        library.get(id).dispose()
        library.delete(id)
      }
    }
}

// Bake Blender bone axes into a common Y-up rest basis. Skin joint indices,
// hierarchy, pivot positions and vertex weights come from the exported GLB.
export function bindRig(root, key) {
  const layout = rigs.get(key)
  const joints = {},
    bones = layout.map((j) => {
      const b = new T.Bone()
      b.name = j.name
      b.position.copy(j.rest)
      joints[j.name] = b
      return b
    })
  layout.forEach(({ parent }, i) => {
    if (parent < 0) root.add(bones[i])
    else {
      bones[i].position.sub(layout[parent].rest)
      bones[parent].add(bones[i])
    }
  })
  const inverses = layout.map(({ rest }) => new T.Matrix4().makeTranslation(-rest.x, -rest.y, -rest.z))
  return { joints, skeleton: new T.Skeleton(bones, inverses) }
}
