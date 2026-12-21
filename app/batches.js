import * as T from 'three'
import { shape, paintMap } from './models.js'

// Every placement is tested separately. An InstancedMesh with just the aggregate
// bounding sphere would draw every cottage even when looking at the river.
export function villageBatches(root, mat) {
  const groups = new Map(),
    frustum = new T.Frustum(),
    tmp = new T.Object3D()
  function place(name, x, y, z, s = 1, yaw = 0, prototype) {
    const geometry = prototype?.geometry ?? shape('hamlet_' + name)
    if (!geometry.boundingSphere) geometry.computeBoundingSphere()
    tmp.position.set(x, y, z)
    tmp.rotation.y = yaw
    tmp.scale.set(s, name === 'Crown' ? s * 0.724 : s, s)
    tmp.updateMatrix()
    const matrix = tmp.matrix.clone()
    if (!groups.has(name))
      groups.set(name, { geometry, material: prototype?.material ?? mat, items: [] })
    const items = groups.get(name).items
    items.push({ matrix, bounds: geometry.boundingSphere.clone().applyMatrix4(matrix) })
  }
  function finish() {
    for (const [name, b] of groups) {
      b.mesh = new T.InstancedMesh(b.geometry, b.material, b.items.length)
      b.mesh.name = name
      b.mesh.castShadow = name !== 'Crown'
      b.mesh.receiveShadow = true
      b.mesh.frustumCulled = false
      b.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      root.add(b.mesh)
    }
  }
  function update(vp, bake = false, cam) {
    frustum.setFromProjectionMatrix(vp)
    for (const [name, b] of groups) {
      // Only the offline bake needs high geometry across the whole valley.
      // Refresh shadow casters at the same LOD the player will see.
      const full = bake === true
      const all = full || (bake === 'shadow' && b.mesh.castShadow)
      let dirty = false
      for (const item of b.items) {
        let inside = all || frustum.intersectsSphere(item.bounds)
        if (inside && (name === 'Fir' || name === 'FirFar')) {
          const near = full || item.bounds.center.distanceToSquared(cam) < 361
          inside = name === 'Fir' ? near : !near
        }
        if (inside !== item.visible) {
          item.visible = inside
          dirty = true
        }
      }
      if (!dirty) continue
      let n = 0
      for (const item of b.items) if (item.visible) b.mesh.setMatrixAt(n++, item.matrix)
      b.mesh.count = n
      b.mesh.visible = n > 0
      b.mesh.instanceMatrix.needsUpdate = true
    }
    return frustum
  }
  return { place, finish, update }
}

// One indexed quad and one packed 44-byte record per tuft, blossom or canopy
// spray. Sorted tiers allow coarser detail by selecting a prefix of each cell.
export function meadow(root) {
  const time = { value: 0 },
    cells = new Map(),
    tint = new T.Color(),
    edge = new T.Vector3()
  const stride = 11
  let total = 0,
    geom,
    attr
  function bunch(kind, x, y, z, w, h, color = 0xffffff, yaw = 10) {
    const grass = (kind >= 2 && kind <= 6) || kind === 10 || kind === 11
    if (kind === 3) {
      h *= 0.858
      w *= 0.71
    }
    const cloud = kind === 13 || kind === 14
    const cellSize = grass ? 4 : 8
    const key = cloud
      ? 'sky'
      : (grass ? 'g' : 'c') + Math.floor(x / cellSize) + '/' + Math.floor(z / cellSize)
    let cell = cells.get(key)
    if (!cell) {
      cell = { grass, cloud, parts: [[], [], []], box: new T.Box3(), sphere: new T.Sphere(), count: -1 }
      cells.set(key, cell)
    }
    cell.box.expandByPoint(edge.set(x - w * 0.64, y - 0.12, z - w * 0.64))
    cell.box.expandByPoint(edge.set(x + w * 0.64, y + h + 0.12, z + w * 0.64))
    tint.set(color)
    const tier = !grass && kind !== 0 ? 0 : total % 3
    cell.parts[tier].push(
      x,
      y,
      z,
      kind,
      w,
      h,
      yaw,
      ((total * 16807) % 256) / 256,
      tint.r,
      tint.g,
      tint.b,
    )
    total++
  }
  function finish() {
    const data = new Float32Array(total * stride)
    for (const cell of cells.values()) {
      cell.box.getBoundingSphere(cell.sphere)
      cell.lengths = []
      let count = 0
      for (const part of cell.parts) {
        count += part.length / stride
        cell.lengths.push(count)
      }
      const records = new Float32Array(count * stride)
      let offset = 0
      for (const part of cell.parts) {
        records.set(part, offset)
        offset += part.length
      }
      cell.tiers = cell.lengths.map((n) => records.subarray(0, n * stride))
      cell.parts = null
      cell.box = null
    }
    geom = new T.InstancedBufferGeometry()
    geom.setIndex([0, 1, 2, 0, 2, 3])
    geom.setAttribute(
      'position',
      new T.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3),
    )
    attr = new T.InstancedInterleavedBuffer(data, stride, 1).setUsage(T.DynamicDrawUsage)
    geom.setAttribute('anchor', new T.InterleavedBufferAttribute(attr, 4, 0))
    geom.setAttribute('size', new T.InterleavedBufferAttribute(attr, 4, 4))
    geom.setAttribute('tint', new T.InterleavedBufferAttribute(attr, 3, 8))
    const material = new T.ShaderMaterial({
      uniforms: { baked: { value: paintMap('bounce') }, atlas: { value: paintMap('atlas') }, time },
      vertexShader: `
       uniform sampler2D baked;
       attribute vec4 anchor;
       attribute vec4 size;
       attribute vec3 tint;
       uniform float time;
       varying vec2 atlasUV;
       varying vec3 pigment;
       varying float haze;
       void main(){
         float k=anchor.w;
         vec3 center=anchor.xyz;
         float sky=step(12.5,k)*(1.-step(14.5,k));
         center+=cameraPosition*.5*sky;
         vec3 side=size.z>7.?normalize(vec3(viewMatrix[0].x,0.,viewMatrix[2].x)):vec3(cos(size.z),0.,-sin(size.z));
         float rise=position.y;
         float grass=step(1.5,k)*(1.-step(7.5,k));
         float bend=sin(time*1.65+center.x*1.48+center.z*.84+size.w*1.9);
         float fold=sin(time*.76+center.x*.73+size.w*7.);
         float wind=(.027+.057*grass)*(bend+.36*fold)*(1.-sky);
         if(k==8.||k==9.||k==15.)wind*=1.-rise;
         vec3 p=center+side*(position.x*size.x+size.y*wind*(.16+.84*rise));
         p.y+=rise*size.y;
         float sink=grass+step(9.5,k)*(1.-step(12.5,k));
         p.y-=min(.186,size.y*(.073+.065*size.w))*sink*(1.-rise);
         if(k>=2.&&k<=6.)p.xz+=vec2(-side.z,side.x)*position.x*(size.w-.5)*.646*size.x;
         vec4 mv=modelViewMatrix*vec4(p,1.);
         float dist=-mv.z*.5;
         haze=(1.-sky)*min(.937,1.-exp(-.000187*dist*dist));
         float fade=grass*smoothstep(12.9,24.9,dist);
         mv.y-=fade*size.y*2.;
         vec2 uv=vec2(.5+position.x*sign(size.w-.501),1.-rise);
         atlasUV=(vec2(mod(k,4.),floor(k/4.))+.01+.98*uv)*.25;
         pigment=tint*(1.+(size.w-.5)*.14*(1.-sky));
         pigment*=mix(.7+.414*rise,1.,sky);
         if(k==0.)pigment*=vec3(1.21,1.167,.963);
         if(k==2.)pigment*=mix(vec3(.425,.298,.269),vec3(.99,.821,.62),rise)*(.92+.21*fold);
         if(k==7.)pigment*=vec3(.97,.842,.826);
         if(k>=2.&&k<=7.||k>=10.&&k<=12.){
           vec2 groundUV=.5+center.xz*vec2(1.,-1.)/88.;
           pigment*=clamp(.333+.891*texture2D(baked,groundUV).rgb,.48,1.09);
         }
         if(k==3.)pigment*=vec3(.941,.964,.857);
         // Leaves in the boom of the follow camera must not fill the frame.
         if(k==0.||k==1.||k==15.){
           float depth=-(modelViewMatrix*vec4(center,1.)).z;
           float limit=mix(2.3,6.3,smoothstep(3.9,7.,cameraPosition.y));
           if(depth<limit*1.32)mv=vec4(0.,0.,2.,1.);
         }
         gl_Position=projectionMatrix*mv;
         if(sky>.5)gl_Position.z=gl_Position.w*.999996;
       }`,
      fragmentShader: `
       uniform sampler2D atlas;
       varying vec2 atlasUV;
       varying vec3 pigment;
       varying float haze;
       void main(){
         vec4 sampleColor=texture2D(atlas,atlasUV);
         if(sampleColor.a<.465)discard;
         gl_FragColor=vec4(mix(sampleColor.rgb*pigment,vec3(.455,.743,.963),haze),1.);
         #include <colorspace_fragment>
       }`,
    })
    const mesh = new T.Mesh(geom, material)
    mesh.name = 'Wildflowers, foliage and clouds'
    mesh.frustumCulled = false
    mesh.renderOrder = 3
    root.add(mesh)
  }
  function detail(reduced, cam, frustum) {
    let changed = -1,
      offset = 0
    for (const c of cells.values()) {
      const dist = c.sphere.center.distanceToSquared(cam)
      const visible = c.cloud || (frustum.intersectsSphere(c.sphere) && (!c.grass || dist < 841))
      const tier = dist > 529 ? 0 : reduced || dist > 256 ? 1 : 2
      const n = visible ? c.lengths[tier] : 0
      if (c.count !== n) {
        if (changed < 0) changed = offset
        c.count = n
      }
      if (n && changed >= 0) attr.array.set(c.tiers[tier], offset)
      offset += n * stride
    }
    if (changed < 0) return
    geom.instanceCount = offset / stride
    if (changed === offset) return
    // If rendering was skipped while a panel was open, retain the dirty prefix
    // from the last simulation tick until Three.js actually uploads the data.
    for (const range of attr.updateRanges) changed = Math.min(changed, range.start)
    attr.clearUpdateRanges()
    attr.addUpdateRange(changed, offset - changed)
    attr.needsUpdate = true
  }
  return { bunch, finish, time, detail }
}

// Cull static details in chunks without paying a draw call per chunk. Only
// rewrite indices from the first changed chunk. Positions stay on the GPU.
export function staticCells(mesh, width) {
  const g = mesh.geometry,
    indices = g.index,
    p = g.attributes.position,
    cells = new Map()
  const v = new T.Vector3()
  for (let i = 0; i < indices.count; i += 3) {
    const first = indices.getX(i)
    const id = Math.floor(p.getX(first) / width) * 1024 + Math.floor(p.getZ(first) / width)
    if (!cells.has(id)) cells.set(id, { bounds: new T.Box3(), list: [] })
    const cell = cells.get(id)
    for (let j = i; j < i + 3; j++) {
      const k = indices.getX(j)
      cell.list.push(k)
      cell.bounds.expandByPoint(v.fromBufferAttribute(p, k))
    }
  }
  for (const cell of cells.values()) cell.list = new indices.array.constructor(cell.list)
  indices.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled = false
  return (frustum, bake) => {
    let n = 0,
      start = Infinity
    for (const c of cells.values()) {
      const visible = Boolean(bake) || frustum.intersectsBox(c.bounds)
      if (c.visible !== visible) {
        c.visible = visible
        start = Math.min(start, n)
      }
      if (!visible) continue
      if (start <= n) indices.array.set(c.list, n)
      n += c.list.length
    }
    mesh.visible = n > 0
    g.setDrawRange(0, n)
    if (start >= n) return
    for (const r of indices.updateRanges) start = Math.min(start, r.start)
    indices.clearUpdateRanges()
    indices.addUpdateRange(start, n - start)
    indices.needsUpdate = true
  }
}
