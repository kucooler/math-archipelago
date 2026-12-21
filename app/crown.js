import * as T from 'three'
import { rng } from './mesh.js'
import { irradianceGLSL } from './irradiance.js'
import { paintMap } from './models.js'

// One solid centre and folded leaf sprays pointing in different directions.
// Nothing in the cluster turns to follow the viewer. The first 20 faces are
// also the proxy used when tracing diffuse bounces in the lighting workshop.
export function crownPrototype(time) {
  const P = [],
    UV = [],
    N = [],
    indices = [],
    R = rng(887)
  const corners = new Map()
  const core = new T.IcosahedronGeometry(1, 0)
  const put = (p, u, v, n) => {
    P.push(p.x, p.y, p.z)
    UV.push(u, v)
    N.push(n.x, n.y, n.z)
  }
  for (let i = 0; i < core.attributes.position.count; i++) {
    const n = new T.Vector3().fromBufferAttribute(core.attributes.position, i)
    const key = n.toArray().join()
    if (!corners.has(key)) {
      corners.set(key, P.length / 3)
      put(n.clone().multiplyScalar(0.689), -1, -1, n)
    }
    indices.push(corners.get(key))
  }
  core.dispose()
  // Even sprays cover the whole volume on their own. Draw only this
  // prefix on touch devices, avoiding both vertex work and alpha overdraw.
  const solid = indices.length,
    accents = []
  for (let j = 0; j < 20; j++) {
    const a = j * 2.39996,
      h = (j + 0.5) * 0.1 - 1,
      r = Math.sqrt(1 - h * h)
    const n = new T.Vector3(Math.sin(a) * r, h, Math.cos(a) * r)
    const right = new T.Vector3(Math.cos(a), 0, -Math.sin(a))
    const up = new T.Vector3().crossVectors(n, right)
    const k = P.length / 3
    const reach = 0.527 + 0.286 * R(),
      depth = 0.741 + R() * 0.424
    for (const [u, v] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
      [0, 0],
    ]) {
      const p = n
        .clone()
        .multiplyScalar(u ? depth - 0.212 : depth + 0.125)
        .addScaledVector(right, reach * u)
        .addScaledVector(up, v * (0.585 + 0.283 * R()))
      put(p, 0.5 + 0.483 * u, 0.5 - 0.483 * v, p.clone().normalize())
    }
    const target = j % 2 === 0 ? indices : accents
    for (let i = 0; i < 4; i++) target.push(k + i, k + ((i + 1) % 4), k + 4)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(P, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(UV, 2))
  geometry.setAttribute('normal', new T.Float32BufferAttribute(N, 3))
  geometry.setIndex(indices.concat(accents))
  geometry.computeBoundingSphere()
  geometry.boundingSphere.radius += 0.25
  geometry.userData.bakeCount = solid
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: {
      probes: { value: paintMap('probes') },
      leaves: { value: paintMap('atlas') },
      noiseTex: { value: paintMap('grain') },
      time,
    },
    vertexShader: `${irradianceGLSL}
   uniform float time;
   varying vec3 indirect;varying vec2 leafUV;varying vec3 world;varying vec2 lightHaze;
   void main(){
    leafUV=uv;
    vec3 n=normalize(mat3(instanceMatrix)*normal);
    world=(instanceMatrix*vec4(position,1.)).xyz;
    indirect=clamp(.73+.317*probe(world),.785,1.1);
    vec3 warp=sin(world.yzx*3.41+world.zxy*1.77);
    world+=warp*vec3(.15,.206,.174);
    float gust=sin(time*1.63+.743*world.x+.67*world.z);
    world.x+=.052*gust*(.7+.34*position.y);
    world.y+=.022*sin(world.z*3.+time*2.16);
    vec4 mv=modelViewMatrix*vec4(world,1.);
    float d=length(instanceMatrix[3].xyz-cameraPosition*.5);
    float light=dot(n,normalize(vec3(.63,.88,.38)))+.23*sin(1.3*instanceMatrix[3].x)+.118*position.y;
    light+=.19*warp.y+.27*clamp((world.y-6.)*.584,-1.,1.);
    lightHaze=vec2(light,1.-exp(-.0000435*mv.z*mv.z));
    if(d<mix(1.7,5.6,smoothstep(6.,14.,cameraPosition.y)))mv=vec4(0.,0.,1.,1.);
    gl_Position=projectionMatrix*mv;
   }`,
    fragmentShader: `
   uniform sampler2D leaves,noiseTex;
   varying vec3 indirect;varying vec2 leafUV;varying vec3 world;varying vec2 lightHaze;
   void main(){
    vec4 spray=texture2D(leaves,leafUV*.25);
    if(leafUV.x>=0.&&spray.a<.51)discard;
    vec3 grain=texture2D(noiseTex,(world.xy+world.z*vec2(.57,.4))*.42).rgb;
    float speck=leafUV.x<0.?grain.r*.6:spray.r;
    float light=lightHaze.x+1.04*(speck-.48)+.68*(grain.b-.49);
    vec3 c=mix(vec3(.011,.068,.059),vec3(.058,.264,.038),smoothstep(-.63,.31,light));
    c=mix(c,vec3(.273,.526,.015),smoothstep(.224,.746,light));
    c=mix(c,vec3(.95,.96,.154),smoothstep(.72,1.23,light));
    c*=indirect;
    c*=.69+.533*speck+.166*grain.r;
    gl_FragColor=vec4(mix(c,vec3(.452,.73,.974),lightHaze.y),1.);
    #include <colorspace_fragment>
   }`,
  })
  return {
    geometry,
    material,
    quality(reduced) {
      geometry.setDrawRange(0, reduced ? indices.length : geometry.index.count)
    },
  }
}
