import * as T from 'three'
import { rng } from './mesh.js'
import { height, bridges } from './places.js'
const { sin, cos, abs, min, max, PI } = Math
const tau = PI * 2
// The repeat noise is sampled with mip filtering in both the cloud and stream shaders.
function noise() {
  const R = rng(578)
  const pixels = new Uint8Array(256 * 256)
  for (let i = 0; i < pixels.length; i++) pixels[i] = R() * 256
  const t = new T.DataTexture(pixels, 256, 256, T.RedFormat)
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.minFilter = T.LinearMipMapLinearFilter
  t.magFilter = T.LinearFilter
  t.generateMipmaps = t.needsUpdate = true
  return t
}
export function summerSky() {
  const tex = noise()
  const shader = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: { map: { value: tex } },
    vertexShader:
      'varying vec3 p;void main(){p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 p;
   uniform sampler2D map;
   float cloud(vec2 u){
    return texture2D(map,u).r*.52+texture2D(map,u*2.13).r*.25+texture2D(map,u*4.43).r*.142+texture2D(map,u*9.3).r*.061+texture2D(map,u*20.3).r*.027;
   }
   void main(){
    vec3 d=normalize(p);
    vec2 uv=d.xz/(max(d.y,.012)*.443+.219)*.029;
    float h=smoothstep(.047,.381,d.y);
    vec3 sky=mix(vec3(.86,.968,.996),vec3(.081,.569,.932),sqrt(h));
    sky=mix(sky,vec3(.106,.331,.778),smoothstep(.39,.88,d.y));
    float c=cloud(uv)-.302-.381*smoothstep(.044,.402,d.y);
    float silver=cloud(uv+vec2(.001,-.001))-.488;
    vec3 white=mix(vec3(1.),vec3(.72,.836,.995),smoothstep(.014,.076,silver)*.85);
    sky=mix(sky,white,smoothstep(-.009,.018,c));
    gl_FragColor=vec4(sky,1.);
   }`,
  })
  shader.map = tex
  const sky = new T.Mesh(new T.SphereGeometry(117, 32, 20), shader)
  sky.renderOrder = 5
  return sky
}
export function stream(root) {
  const tex = noise(),
    time = { value: 0 }
  const mat = new T.ShaderMaterial({
    uniforms: { map: { value: tex }, t: time },
    vertexShader: `
 varying vec3 loc;
 void main(){vec4 p=modelMatrix*vec4(position,1.);loc=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader: `varying vec3 loc;
 uniform sampler2D map;
 uniform float t;
 void main(){
  vec2 p=loc.xz;
  vec2 q=vec2(p.x-.45*t,p.y*2.85);
  float n=texture2D(map,q*.012).r;
  float d=texture2D(map,(q+vec2(.25*t,n*.42))*.035).r;
  float a=texture2D(map,(q+vec2(.328*t,n*.56))*.048).r;
  float shore=smoothstep(.79,2.2,abs(p.y-4.)+n*.32);
  float w=abs(p.y-4.);
  float shade=smoothstep(.75,1.85,min(abs(p.x),min(abs(p.x+16.),abs(p.x-15.)))+.36*d);
  vec3 c=mix(vec3(.109,.586,.695),vec3(.221,.826,.808),.46*n+.38*d+.45*shore);
  c*=.72+.28*shade;
  c=mix(c,vec3(.633,.932,.952),smoothstep(.708,.78,a)*.78);
  c+=.49*max(smoothstep(.776,.837,.4*n+.6*d),smoothstep(1.86,1.939,w+.14*a));
  gl_FragColor=vec4(c,1.);
 }`,
  })
  mat.map = tex
  const river = new T.Mesh(new T.PlaneGeometry(92, 4.8), mat)
  river.position.set(0, -0.115, 4)
  river.rotation.x = -PI / 2
  root.add(river)
  return time
}
function newCanvas(w, h) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return canvas.getContext('2d')
}
function colorMap(ctx) {
  const t = new T.CanvasTexture(ctx.canvas)
  t.colorSpace = T.SRGBColorSpace
  return t
}
// Draw the grasses, blossoms, ear spikes and leaf sprays once at load. Clusters
// in the meadow are separate positioned planes with a shared wind field.
function leaves() {
  const c = newCanvas(1024, 512),
    R = rng(827)
  function oval(x, y, r, h, a, color) {
    c.beginPath()
    c.ellipse(x, y, r, h, a, 0, tau)
    c.fillStyle = color
    c.fill()
  }
  for (let k = 0; k < 8; k++) {
    c.save()
    c.translate((k % 4) * 256, Math.floor(k / 4) * 256)
    c.beginPath()
    c.rect(2, 2, 252, 252)
    c.clip()
    if (k < 2) {
      for (let j = 0; j < 561; j++) {
        const a = R() * tau,
          r = R() ** 0.591 * 118
        let x = 128 + cos(a) * r,
          y = 128 + sin(a) * r * 0.94
        let f = Math.floor(min(255, 151 + R() * 94 + (130 - y) * 0.49))
        oval(
          x,
          y,
          4 + R() * 5,
          7 + R() * 8,
          2.4 * sin(x * 0.027) + R(),
          'rgb(' + [f, f, min(255, f + 7)] + ')',
        )
      }
    } else if (k === 2) {
      for (let j = 0; j < 33; j++) {
        let x = 18 + R() * 221
        let y = 27 + R() * 86
        let a = R() * 0.58
        oval(x - 28, 182, 3, 123, a, '#d88b2c')
        for (let i = 0; i < 5; i++)
          oval(
            x - i * 11 * a,
            y + i * 10,
            5,
            10,
            a + (i % 2 ? 0.53 : -0.53),
            R() < 0.5 ? '#ffcc60' : '#ffec8e',
          )
      }
    } else {
      for (let j = 0; j < 53; j++) {
        let x = 24 + R() * 203,
          y = 49 + R() * 144 + abs(x - 128) * 0.492
        let a = (R() - 0.5) * 0.94
        c.fillStyle = ['#75a62a', '#92c947', '#d1d944', '#629636', '#a4c445'][j % 5]
        c.beginPath()
        c.moveTo(x * 0.793 + 22 - 7, 259)
        c.quadraticCurveTo(x - 4, 202, x + a * 95, y)
        c.quadraticCurveTo(x + 7, 201, x * 0.793 + 29, 259)
        c.fill()
      }
      if (k > 3) {
        const large = k === 7
        for (let j = 0; j < (large ? 2 : 9); j++) {
          let x = 32 + R() * 192,
            y = 25 + R() * 133,
            r = 9 + R() * 11
          if (large) {
            x = 73 + j * 111
            y = 64 + 83 * j
            r = 53
          }
          oval(x, y + 131, 3.8, 133, 0, '#649432')
          oval(x - 15, y + 53, 22, 9, 0.73, '#94bb31')
          oval(x + 14, y + 39, 23, 10, -0.63, '#507d26')
          for (let i = 0; i < (large ? 14 : 7); i++) {
            let a = (tau * i) / (large ? 14 : 7)
            oval(
              x + r * 0.61 * sin(a),
              y + r * 0.61 * cos(a),
              r * 0.283,
              r * 0.535,
              -a,
              large
                ? ['#f9a915', '#ffd734', '#ffc22d'][i % 3]
                : ['#fffef4', '#ffcc30', '#b99aff'][k - 4],
            )
          }
          oval(x, y, r * 0.397, r * 0.397, 0, large ? '#914929' : '#ffa328')
          if (large) {
            oval(x, y, r * 0.27, r * 0.27, 0, '#6c391b')
            for (let d = 0; d < 65; d++) {
              let a = d * 2.4,
                k = Math.sqrt(d / 65) * r * 0.373
              oval(x + sin(a) * k, y + cos(a) * k, 0.887, 1.21, a, '#b27433')
            }
          }
        }
      }
    }
    c.restore()
  }
  const tex = colorMap(c)
  tex.flipY = false
  return tex
}
export function meadow(root) {
  const time = { value: 0 },
    tex = leaves(),
    pos = [],
    sizes = [],
    colors = [],
    uv = [],
    ix = [],
    extra = []
  let mesh
  function bunch(kind, x, y, z, w, h, color = 0xffffff) {
    const i = pos.length / 3,
      c = new T.Color(color)
    for (const [a, b] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ]) {
      pos.push(x, y, z)
      sizes.push((a - 0.5) * w, b * h, w)
      colors.push(c.r, c.g, c.b)
      uv.push(((kind % 4) + 0.009 + 0.982 * a) / 4, (Math.floor(kind / 4) + 0.991 - 0.982 * b) / 2)
    }
    const slot = kind !== 7 && (i / 4) % 3 === 1 ? extra : ix
    slot.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  function finish() {
    const geom = new T.BufferGeometry()
    for (const [n, v, k] of [
      ['position', pos, 3],
      ['size', sizes, 3],
      ['tint', colors, 3],
      ['uv', uv, 2],
    ])
      geom.setAttribute(n, new T.Float32BufferAttribute(v, k))
    geom.setIndex(ix.concat(extra))
    const mat = new T.ShaderMaterial({
      uniforms: { map: { value: tex }, time },
      vertexShader: `
    uniform float time;
    attribute vec3 size;
    attribute vec3 tint;
    varying vec2 v;
    varying vec3 c;
    void main(){
      vec3 p=position;
      vec3 side=normalize(vec3(viewMatrix[0].x,0.,viewMatrix[2].x));
      float wave=sin(p.z*2.4+p.x*1.1+time*1.84);
      vec4 src=modelViewMatrix*vec4(p,1.);
      float farLeaf=step(.5,uv.y);
      float fade=1.-farLeaf*smoothstep(14.,26.,-src.z);
      p+=side*(size.x+size.y*(.021+.059*farLeaf)*wave)*fade;
      p.y+=size.y*fade;
      p.y-=farLeaf*min(.095,size.z*.153)*(1.-step(.004,size.y));
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      v=uv; c=tint*(.749+.304*clamp(size.y*3.,0.,1.));
    }`,
      fragmentShader: `
    uniform sampler2D map;
    varying vec2 v;
    varying vec3 c;
    void main(){
     vec4 s=texture2D(map,v);
     if(s.a<.512)discard;
     float f=gl_FragCoord.z/gl_FragCoord.w;
     gl_FragColor=vec4(mix(c*s.rgb,vec3(.49,.772,.978),min(.92,f*f*.000167)),1.);
     #include <colorspace_fragment>
    }`,
    })
    mat.map = tex
    const m = (mesh = new T.Mesh(geom, mat))
    m.frustumCulled = false
    root.add(m)
  }
  return {
    bunch,
    finish,
    time,
    detail: (reduced) => mesh.geometry.setDrawRange(0, reduced ? ix.length : Infinity),
  }
}
const trails = [
  [0, 20, 0, -11, 1.29],
  [-7, 10.743, 5, 9.9, 1],
  [0, -3.11, 12, 1.11, 0.96],
  [0, -3.11, -16, -8, 0.89],
  [5, -2, 13, -11, 0.86],
  [0, -8, 6, -14, 0.84],
  ...bridges.slice(1).map((x) => [x, 11, x, -9, 0.93]),
]
export function trail(x, z) {
  let d = 100
  for (const [a, b, c, e, w] of trails) {
    const u = c - a,
      v = e - b,
      t = max(0, min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v)))
    d = min(d, Math.hypot(a + u * t - x, b + v * t - z) - w)
  }
  return d
}
export function pasture(root) {
  const R = rng(7596),
    c = newCanvas(1536, 1536)
  c.scale(32, 32)
  c.translate(24, 24)
  c.fillStyle = '#accc5a'
  c.fillRect(-24, -24, 48, 48)
  function patch(x, z, w, h, r, col) {
    c.fillStyle = col
    c.beginPath()
    c.ellipse(x, z, w, h, r, 0, tau)
    c.fill()
  }
  for (let i = 0; i < 5198; i++)
    patch(
      R() * 48 - 24,
      R() * 48 - 24,
      R() * 1.71,
      0.12 + R() * 0.656,
      0.15,
      ['#6b9a3c41', '#59793641', '#ffd5433d', '#fff37636'][i % 4],
    )
  for (const [x, z, X, Z, w] of trails) {
    for (let i = 0; i < 350; i++) {
      let t = R(),
        r = w * (0.721 + R() * 0.293)
      patch(x + (X - x) * t, z + (Z - z) * t, r, r, 0, '#d7b071')
    }
  }
  // Each uneven paving stone has a dark lower bevel and a sunlit edge.
  for (const [x, z, X, Z, w] of trails) {
    for (let i = 0; i < Math.hypot(x - X, z - Z) * 12; i++) {
      let t = R(),
        a = x + (X - x) * t + (R() - 0.5) * w * 1.518,
        b = z + (Z - z) * t + (R() - 0.5) * w * 1.52
      let r = 0.134 + R() * 0.384
      let pts = []
      for (let j = 0; j < 7; j++)
        pts.push([
          a + sin(j * 0.898) * r * (0.94 + R() * 0.18),
          b + cos(j * 0.898) * r * (0.52 + R() * 0.41),
        ])
      for (const [off, col] of [
        [0.044, '#ad8456'],
        [-0.021, '#fff4c6'],
        [0, ['#e8c592', '#edcd9d', '#e2b98b', '#f4d7a6'][i % 4]],
      ]) {
        c.beginPath()
        for (const [u, v] of pts) c.lineTo(u, v + off)
        c.fillStyle = col
        c.fill()
      }
    }
  }
  for (let i = 0; i < 32100; i++) {
    patch(
      R() * 48 - 24,
      R() * 48 - 24,
      0.027 + R() * 0.109,
      0.012 + R() * 0.03,
      R() * 2,
      ['#fffaa974', '#5e783135', '#a87e432e'][i % 3],
    )
  }
  for (const [x, z, w, h] of [
    [0, -12, 6, 5],
    [9.6, -2.46, 6, 4],
    [-6.5, 7, 5.1, 4.54],
    [-3, -5.49, 2.67, 2.02],
    [3, -5.77, 2.72, 2.18],
    [-8.5, 15, 7, 5.2],
    [9, 16, 6, 5],
  ]) {
    for (let j = 0; j < 221; j++) {
      let a = R() * tau,
        r = Math.sqrt(R())
      patch(x + cos(a) * w * r, z + sin(a) * h * r, w * 0.16, h * 0.117, a, '#18355024')
    }
  }
  // Dappled canopy occlusion remains visible on the low profile without shadow maps.
  for (const [cx, cz, rad] of [
    [-2.64, 14.758, 4.6],
    [3.173, 14.93, 3.43],
    [-2.79, 8.149, 2.89],
    [0.092, -12.532, 5.34],
    [-6.66, -1.77, 3.369],
    [10, -11, 4.02],
  ]) {
    for (let i = 0; i < rad * rad * 52; i++) {
      const a = R() * tau,
        r = Math.sqrt(R()) * rad
      patch(cx + sin(a) * r, cz + cos(a) * r, 0.079 + R() * 0.214, 0.058 + R() * 0.154, a, '#2b31582e')
    }
  }
  const tex = colorMap(c)
  tex.anisotropy = 4
  function bed(z0, z1, dir) {
    const g = new T.PlaneGeometry(48, z1 - z0, 96, 64)
    g.rotateX(-PI / 2)
    g.translate(0, 0, (z0 + z1) / 2)
    let a = g.attributes.position
    for (let i = 0; i < a.count; i++) {
      let x = a.getX(i),
        z = a.getZ(i)
      let y = height(x, z)
      if (abs(z - 4) < 2.55) {
        const bank = 1 - min(1, (abs(z - 4) - 2) * 1.97)
        z += bank * (0.13 * sin(x * 2) + 0.08 * cos(x * 4))
        y = (-0.152 + 0.069 * sin(x * 1.75)) * bank
      }
      a.setXYZ(i, x, y, z)
      g.attributes.uv.setXY(i, x / 48 + 0.5, 0.5 - z / 48)
    }
    g.computeVertexNormals()
    const m = new T.Mesh(g, new T.MeshLambertMaterial({ map: tex }))
    m.receiveShadow = true
    root.add(m)
  }
  bed(-24, 2)
  bed(6, 24)
}
