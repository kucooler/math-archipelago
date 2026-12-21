import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const library = new Map(),
  textures = new Map()
export const paintMap = (key) => textures.get(key)
async function loadAssets() {
  const loader = new T.TextureLoader()
  const [model, ...images] = await Promise.all([
    new GLTFLoader().loadAsync('/assets/summer.glb'),
    ...['atlas', 'grain', 'field'].map((k) => loader.loadAsync('/assets/' + k + '.webp')),
  ])
  for (const [i, name] of ['atlas', 'grain', 'field'].entries()) {
    const tex = images[i]
    if (name !== 'grain') tex.colorSpace = T.SRGBColorSpace
    if (name === 'atlas') tex.flipY = false
    if (name === 'grain') tex.wrapS = tex.wrapT = T.RepeatWrapping
    if (name === 'field') tex.anisotropy = 4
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
    scene.traverse((node) => {
      if (!node.isMesh) return
      const geometry = node.geometry
      geometry.userData.shared = true
      library.set(node.name, geometry)
      node.material.dispose()
    })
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
      gust: { value: new T.Vector2() },
      drape: { value: new T.Vector2() },
      ink: { value: isFace ? 0 : isHair ? 1 : 2 },
      dye: { value: dye ? 1 : 0 },
    },
    vertexShader: `varying vec3 pigment;
    varying vec3 n;
    varying vec3 eye;
    uniform vec2 drape;
    uniform vec2 gust;
    void main(){
     vec3 p=position;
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
       part === 'Cape' || part === 'Skirt'
         ? `
       float fabric=smoothstep(.06,.492,1.329-p.y);
       float ripple=sin(p.x*16.+p.z*9.+gust.x);
       p.y+=fabric*ripple*gust.y;
       p.z+=fabric*gust.y*.74*cos(p.x*21.+gust.x);`
         : ''
     }
     ${
       part === 'Cape'
         ? `
       float shoulders=smoothstep(.196,.328,abs(p.x))*(1.-smoothstep(1.405,1.49,p.y));
       p.x+=sign(p.x)*(.026+drape.x*.104)*shoulders;
       p.z-=smoothstep(.01,.146,p.z)*shoulders*drape.y*.128;`
         : ''
     }
     vec4 mv=modelViewMatrix*vec4(p,1.);
     n=normalMatrix*normal;
     eye=-mv.xyz;
     pigment=color.rgb;
     gl_Position=projectionMatrix*mv;
    }`,
    fragmentShader: `
   uniform int ink;
   uniform int dye;
   varying vec3 pigment;
   varying vec3 n;
   varying vec3 eye;
   void main(){
    vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);
    vec3 v=normalize(eye);
    float edge=1.-max(0.,dot(v,N));
    float l=dot(N,normalize(vec3(-.46,.73,.44)));
    float key=smoothstep(-.17,.07,l);
    vec3 c=pigment;
    if(dye==1&&c.b>c.r*1.35)c=c.b*vec3(2.3,.342,.14);
    vec3 light=mix(vec3(.54,.48,.54),vec3(1.07,1.,.952),key);
    if(ink==0)light=mix(vec3(.96,.83,.79),vec3(1.04,1.,1.),smoothstep(-.61,.26,l));
    else{
      light*=.89+.24*max(l,0.);
      float rim=smoothstep(.65,1.,edge)*max(0.,l+.21);
      c+=vec3(.538,.355,.139)*rim*(ink==1?1.64:.68);
      if(ink==1)c+=vec3(.159,.069,.026)*smoothstep(.894,.954,dot(N,normalize(vec3(-.42,.46,.8))));
      c*=1.-.62*smoothstep(.58,.97,edge);
    }
    gl_FragColor=vec4(c*light,1.);
    #include <colorspace_fragment>
   }`,
  })
}
export function contact(parent, radius = 0.37, strength = 0.45) {
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { strength: { value: strength }, outdoors: { value: false } },
    vertexShader: `
 varying vec2 loc;
 uniform bool outdoors;
 float ground(float z){
    if(z>2.&&z<6.)return .34*sin((z-2.)*.7854);
    return min(2.9,pow(max(-z-12.,0.),1.5)*.08);
 }
 void main(){
   loc=uv*2.-1.;
   vec4 p=modelMatrix*vec4(position,1.);
   if(outdoors){
     // Extend the footprint along the light axis and conform to the bridge.
     loc=loc*vec2(1.16,2.58)+vec2(0.,1.54);
     vec2 direction=normalize(vec2(-9.,-7.));
     vec2 side=vec2(-direction.y,direction.x);
     p.xz=modelMatrix[3].xz+(direction*loc.y+side*loc.x)*length(modelMatrix[0].xyz)*.45;
     p.y+=ground(p.z)-ground(modelMatrix[3].z);
   }
   gl_Position=projectionMatrix*viewMatrix*p;
 }`,
    fragmentShader: `varying vec2 loc;uniform float strength;uniform bool outdoors;
 void main(){
   float a=strength*(1.-smoothstep(.08,1.,length(loc)));
   if(outdoors){
     float body=length((loc-vec2(0.,1.52))*vec2(1.33,.705));
     float head=length((loc-vec2(0.,3.03))*vec2(1.17,1.14));
     a=max(a,.327*(1.-smoothstep(.7,1.16,min(body,head))));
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
