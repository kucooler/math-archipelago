import { irradianceGLSL, brushGLSL } from './irradiance.js'
import * as T from 'three'
import { paintMap } from './models.js'
import { height } from './places.js'

// A second RGB sheet modulates the painted texture atlas. R carries fine grain, G the
// long fibres of sawn wood, and B the broad pattern for sunlight and water.
export function timber(bark = false) {
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  if (bark) mat.defines = { OLD_OAK: 1 }
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.probes = { value: paintMap('probes') }
    shader.uniforms.gouache = { value: paintMap('gouache') }
    shader.uniforms.pigments = { value: paintMap('grain') }
    shader.vertexShader =
      irradianceGLSL +
      'varying vec3 lighting; varying vec3 locationWS; varying vec3 localP;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
    #include <project_vertex>
    vec4 wp=vec4(transformed,1.);
    #ifdef USE_INSTANCING
      wp=instanceMatrix*wp;
    #endif
    locationWS=(modelMatrix*wp).xyz*.5;
    localP=position;
    vec3 dir=inverseTransformDirection(transformedNormal,viewMatrix);
    lighting=probe(locationWS+dir*.244);
   `,
      )
    shader.fragmentShader =
      brushGLSL +
      'varying vec3 lighting; uniform sampler2D pigments; varying vec3 locationWS; varying vec3 localP;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
    #include <color_fragment>
    vec3 p=localP;
    vec3 col=diffuseColor.rgb;
    vec2 uv=vec2(p.x+p.z,p.y+.38*p.z);
    vec3 grain=texture2D(pigments,uv*.458).rgb;
    float fleck=texture2D(pigments,uv*2.63).r;
    float wood=step(col.b*2.,col.r)*(1.-step(.65,col.r));
    vec2 guv=vec2((p.x+p.z)*.623,-p.y*.392);
    #ifdef OLD_OAK
    vec3 oak=tilePaint(guv*.492,vec2(1.));
    col=mix(col,oak*vec3(.945,1.046,1.147),.558);
    #else
    vec3 oak=tilePaint(guv,vec2(0.,1.));
    float knot=clamp(dot(oak,vec3(.632,1.811,1.06)),.227,1.87);
    col*=mix(.968,.42+.816*knot,wood);
    #endif
    diffuseColor.rgb=col;
    float fibre=texture2D(pigments,vec2(p.y*.31,(p.x+p.z)*.413)).g;
    float grainValue=mix(.48,(grain.g*.38+fibre*.62)*.722,wood);
    float brightness=.98+.348*(grain.r-.5)+.236*(fleck-.5)+0.714*(grainValue-.474);
    float ao=smoothstep(-.126,.76,locationWS.y);
    brightness*=.682+.344*ao;
    diffuseColor.rgb*=max(.43,brightness);
    // Cool pooled shadows beneath eaves and panels, warmer worn edges.
    diffuseColor.rgb+=max(.0,fleck-.583)*vec3(.116,.078,.035);
    #ifdef USE_INSTANCING
      // Soft contact under overhanging roof boards and behind flower boxes.
      float wall=step(2.0,abs(p.z))*step(abs(p.z),2.16);
      float sill=length((vec2(abs(p.x),p.y)-vec2(2.16,1.17))*vec2(.78,1.56));
      float eave=smoothstep(2.52,3.56,p.y+.14*grain.b)*(1.-step(3.58,p.y));
      eave+=.79*smoothstep(4.88,5.87,p.y+.783*abs(p.x))*step(3.58,p.y);
      float shade=wall*max(eave,1.-smoothstep(.22,.91,sill));
      shade=max(shade,step(2.99,abs(p.x))*step(abs(p.x),3.09)*eave);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.415,.472,.641),shade);
    #endif
   `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
    vec3 P=locationWS;
    vec2 dp=P.xz-P.y*vec2(.535,.39);
    float speck=texture2D(pigments,dp*.159).b*.57+texture2D(pigments,dp*.517).r*.43;
    float dapples=smoothstep(.445,.549,speck);
    float leafMask=max(1.-smoothstep(1.,5.95,length(dp-vec2(-4.92,8.686))),1.-smoothstep(1.4,6.86,length(dp-vec2(-.46,-12.42))));
    leafMask=max(leafMask,1.-smoothstep(3.4,6.2,length(dp-vec2(-3.5,15.31))));
    outgoingLight*=mix(vec3(1.161,1.077,.987),vec3(.428,.544,.745),dapples*leafMask);
    outgoingLight*=clamp(.585+.529*lighting,.617,1.215);
    outgoingLight+=vec3(.012,.016,.027)*(.66+.34*grain.b);
    #include <opaque_fragment>
   `,
        )
  }
  return mat
}
export function summerSky() {
  const shader = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    // Pin the sky to the far plane so that the dome never cuts a cloud
    // or a distant ridge in half when looking across the full valley.
    vertexShader: `
      varying vec3 p;
      void main(){
        p=position;
        vec4 clip=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_Position=clip.xyww;
      }`,
    fragmentShader: `varying vec3 p;
   void main(){
    vec3 d=normalize(p);
    vec3 sky=mix(vec3(.968,.999,1.),vec3(.175,.698,.996),smoothstep(-.075,.274,d.y));
    sky=mix(sky,vec3(.012,.369,.871),smoothstep(.205,.613,d.y));
    float sun=max(0.,dot(d,normalize(vec3(.526,.698,.419))));
    sky+=vec3(.889,.652,.331)*(.24*pow(sun,14.)+.93*pow(sun,410.));
    gl_FragColor=vec4(sky,1.);
   }`,
  })
  const sky = new T.Mesh(new T.SphereGeometry(188, 24, 12), shader)
  sky.renderOrder = 5
  return sky
}
export function stream(root) {
  const time = { value: 0 },
    speed = { value: 1 }
  const mat = new T.ShaderMaterial({
    uniforms: { ripple: { value: paintMap('grain') }, t: time, flow: speed },
    vertexShader: `
 varying vec3 loc;varying vec2 v;
 void main(){v=uv;vec4 p=modelMatrix*vec4(position,1.);loc=p.xyz*.5;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader: `
 varying vec3 loc;varying vec2 v;
 uniform sampler2D ripple;
 uniform float t;uniform float flow;
 void main(){
  vec2 p=loc.xz;
  vec2 w=vec2(p.x-t*.437,p.y*2.59);
  vec3 a=texture2D(ripple,w*.137).rgb;
  vec3 b=texture2D(ripple,(w+vec2(.58*t+a.r,a.b*.756))*.224).rgb;
  float spark=texture2D(ripple,vec2(p.x-t*.511,p.y*6.83+a.r)*.367).r;
  float bank=abs(p.y-4.)+(a.b-.51)*.39;
  float d=smoothstep(.92,2.03,bank);
  float shadow=min(abs(p.x),min(abs(p.x+16.),abs(p.x-15.)));
  float sun=smoothstep(1.22,2.21,shadow+b.r*.42);
  vec3 bottom=mix(vec3(.079,.577,.606),vec3(.482,.839,.581),a.b*.41+b.r*.51);
  vec3 water=mix(vec3(.015,.342,.487),vec3(.09,.875,.879),a.b*.52+b.r*.53);
  vec3 c=mix(water,bottom,d);
  float jitter=.623*(a.b-.5)+.853*(b.r-.5)+.721*(spark-.51);
  float column=texture2D(ripple,vec2(.115*(p.x+jitter),.026*p.y)).b;
  float mirror=smoothstep(.325,.741,column+.19*jitter);
  vec3 reflection=mix(vec3(.039,.194,.219),vec3(.699,.896,.982),mirror);
  c=mix(c,reflection,(.182+.55*d)*(.46+.76*a.b));
  c*=.52+.487*sun;
  // Refracted lattice in the shallows and broken silver highlights.
  vec2 ray=p*vec2(5.,11.)+jitter*1.65;
  float lines=sin(ray.x+.46*t)+sin(ray.y-.97*t)+sin(.647*ray.y-.739*ray.x+.81*t);
  c+=vec3(.238,.213,.121)*d*(1.-smoothstep(.013,.153,abs(lines)));
  float foam=smoothstep(1.943,2.018,bank+.226*(b.r-.52));
  float radius=length((p-vec2(8.139,2.266))*vec2(.914,1.687))+.452*(b.r-.5);
  float ring=abs(fract(radius*2.33-.929*t)-.5);
  foam+=flow*(1.-smoothstep(.635,1.741,radius))*((1.-smoothstep(.038,.139,ring))+1.-smoothstep(.09,.517,radius));
  float glare=smoothstep(.588,.663,.493*spark+.267*a.r+.24*b.r);
  c+=vec3(.867,.799,.694)*max(foam,glare);
  c+=.129*smoothstep(.519,.611,b.r*.63+spark*.37);
  gl_FragColor=vec4(c,1.);
 }`,
  })
  const river = new T.Mesh(new T.PlaneGeometry(88, 4.72), mat)
  river.position.set(0, -0.114, 4)
  river.rotation.x = -Math.PI / 2
  root.add(river)
  // The mill race follows the rim of the wheel, breaking into narrow sheets
  // and white streaks just above the rocks. Use a single moving UV surface.
  const race = new T.PlaneGeometry(1, 1, 14, 18),
    a = race.attributes.position
  for (let i = 0; i < a.count; i++) {
    const u = race.attributes.uv.getX(i),
      v = 1 - race.attributes.uv.getY(i)
    const angle = Math.min(v * 2.59, 1.626)
    a.setXYZ(
      i,
      10.51 - 2.162 * Math.sin(angle) - 0.26 * v * v + 0.026 * Math.sin(u * 24),
      1.92 + 2.166 * Math.cos(angle) - Math.max(0, v - 0.627) * 4.99,
      1.28 + (u - 0.5) * 0.836 + v * v * v * 0.949,
    )
  }
  race.computeBoundingSphere()
  const fall = new T.Mesh(
    race,
    new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms: mat.uniforms,
      vertexShader:
        'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform sampler2D ripple;uniform float t;uniform float flow;varying vec2 v;
     void main(){
      float a=texture2D(ripple,vec2(v.x*.627,v.y*.111+.104*t)).r;
      float b=texture2D(ripple,vec2(v.x*.394,v.y*.198+t*.234)).b;
      float strand=sin(v.x*42.+1.132*sin(v.y*17.+t*13.)+1.48*b)*.067;
      float w=.413*a+.587*b+strand+.029*sin(v.y*116.+t*66.);
      if(w<.54-.079*flow||abs(v.x-.5)>.234+flow*.228)discard;
      gl_FragColor=vec4(mix(vec3(.524,.736,.814),vec3(1.,.996,.974),smoothstep(.464,.631,w)+.414*smoothstep(.32,.431,abs(v.x-.5))),1.);
     }`,
    }),
  )
  root.add(fall)
  return (t, f) => {
    time.value = t
    speed.value = Math.min(1, f / 6)
    fall.visible = f > 0
  }
}
export function pasture(root) {
  const mat = new T.MeshLambertMaterial({ map: paintMap('field') ?? null })
  mat.onBeforeCompile = (s) => {
    s.uniforms.gouache = { value: paintMap('gouache') }
    s.uniforms.baked = { value: paintMap('bounce') }
    s.uniforms.grain = { value: paintMap('grain') }
    s.fragmentShader =
      brushGLSL +
      'uniform sampler2D grain,baked;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
   #include <map_fragment>
   vec2 p=vMapUv*88.;
   vec3 flecks=texture2D(grain,p*.61).rgb;
   vec3 underpaint=diffuseColor.rgb;
   vec2 warp=texture2D(grain,p*.085).rb-.5;
   float path=smoothstep(.69,1.29,underpaint.r/max(underpaint.g,.021)+.37*(flecks.b-.5));
   vec2 q=p+warp*.271;
   vec3 stones=tilePaint(q*.288,vec2(0.))*vec3(.865,.973,1.24);
   vec3 grass=tilePaint(mat2(.858,.513,-.513,.858)*q*.337,vec2(1.,0.))*vec3(.916,.933,1.13);
   vec3 bakedLight=texture2D(baked,vMapUv).rgb*1.565;
   vec3 bounce=clamp(bakedLight*vec3(.794,.824,.855)+.028,.114,1.37);
   float shade=clamp(dot(underpaint,vec3(.44,.92,.12))*1.46,.49,1.17);
   diffuseColor.rgb=mix(underpaint,mix(grass,stones,path)*shade,.817)*bounce*(.878+.211*flecks.r);
  `,
      )
  }
  // Most of the courtyard is level. Keep only transition rows at banks and
  // along the uphill road instead of tessellating both 48 m plains.
  const P = [],
    uv = [],
    idx = [],
    n = 177
  for (const rows of [
    [-44, -24, -23, -22, -21, -20, -19, -18, -17, -16, -15, -14, -13, -12, -6, 1.24, 1.67, 2],
    [6, 6.33, 6.76, 13, 24, 44],
  ]) {
    for (let j = 0; j < rows.length; j++)
      for (let i = 0; i < n; i++) {
        let x = i * 0.5 - 44,
          z = rows[j],
          y = height(x, z)
        const k = P.length / 3
        const bank = Math.max(0, 1 - (Math.abs(z - 4) - 2) * 1.902)
        if (bank) {
          z += bank * (0.134 * Math.sin(x * 2) + 0.114 * Math.cos(x * 4))
          y = (-0.166 + 0.047 * Math.sin(x * 1.75)) * bank
        }
        P.push(x, y, z)
        uv.push(0.5 + x / 88, 0.5 - z / 88)
        if (i && j) idx.push(k - n - 1, k - 1, k, k - n - 1, k, k - n)
      }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  const ground = new T.Mesh(g, mat)
  // Direct visibility is already in the terrain irradiance texture.
  ground.receiveShadow = false
  root.add(ground)
}
