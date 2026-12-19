import * as T from '../three.min.js'

// Linear-light diffusion. The near image and depth are rendered once.
// Reduced passes replace a full-resolution blur and never draw the
// characters a second time. No history buffers or temporal ghosting.
const vertexShader=`
  varying vec2 st;
  void main(){
    st=position.xy*.5+.5;
    gl_Position=vec4(position.xy,0.,1.);
  }
`

const reduce=`
  uniform sampler2D source;
  uniform vec2 radius;
  #ifdef METER_SKY
    uniform sampler2D depthMap;
    float sky(vec2 p){return smoothstep(.9988,.9997,texture2D(depthMap,p).r);}
  #endif
  varying vec2 st;
  void main(){
    vec2 d=radius;
    vec4 c=texture2D(source,st)*4.;
    c+=texture2D(source,st+d)+texture2D(source,st-d);
    c+=texture2D(source,st+vec2(d.x,-d.y))+texture2D(source,st+vec2(-d.x,d.y));
    gl_FragColor=c*.125;
    #ifdef METER_SKY
      // Average visibility over the disc to avoid single-pixel pops at
      // moving edges. Only the smallest target needs this extra channel.
      vec2 delta=d*1.4;
      float cover=sky(st+delta)+sky(st-delta);
      delta.y*=-1.;
      gl_FragColor.a=.25*(cover+sky(st+delta)+sky(st-delta));
    #endif
  }
`

const develop=`
  uniform sampler2D colour,depthMap,nearGlow,farGlow;
  uniform vec2 texel;
  uniform vec3 sun;
  uniform float plane,ratio,focus;
  varying vec2 st;
  float light(vec3 c){return dot(c,vec3(.235,.685,.08));}
  vec3 shoulder(vec3 c){
    vec3 excess=max(vec3(0.),c-.704);
    return min(c,vec3(.704))+excess/(1.+excess*3.32);
  }
  void main(){
    vec2 d=texel;
    float z=texture2D(depthMap,st).r;
    // Expand the circle of confusion only behind a close subject.
    float farField=smoothstep(.16,.92,1.-focus*(1.-z*ratio)/plane);
    float portrait=1.-smoothstep(1.06,2.25,focus);
    float aperture=farField*portrait;
    vec4 source=texture2D(colour,st);
    vec3 centre=source.rgb;
    vec2 span=d*(.64+aperture*1.47);
    vec3 l=texture2D(colour,st-vec2(span.x,0.)).rgb;
    vec3 r=texture2D(colour,st+vec2(span.x,0.)).rgb;
    vec3 t=texture2D(colour,st+vec2(0.,span.y)).rgb;
    vec3 b=texture2D(colour,st-vec2(0.,span.y)).rgb;
    vec3 neighbours=(l+r+t+b)*.25;
    float contrast=abs(light(l-r))+abs(light(t-b));
    // A small spatial antialiasing filter softens fine, high-contrast edges.
    vec3 c=mix(centre,neighbours,.25+.361*smoothstep(.04,.43,contrast));
    vec4 soft=texture2D(nearGlow,st);
    vec3 fine=soft.rgb;
    float mask=(1.-source.a)*portrait;
    float skin=mask*(1.-smoothstep(.03,.4,soft.a));
    #ifdef COMPACT
    vec3 broad=texture2D(farGlow,st).rgb;
    #else
    vec2 spread=vec2(1.09)/vec2(textureSize(farGlow,0));
    vec3 broad=texture2D(farGlow,st).rgb*.28;
    broad+=.18*(texture2D(farGlow,st+spread).rgb+texture2D(farGlow,st-spread).rgb);
    spread.y*=-1.;
    broad+=.18*(texture2D(farGlow,st+spread).rgb+texture2D(farGlow,st-spread).rgb);
    #endif
    c=mix(c,fine,aperture*.74+farField*.036);
    c=mix(c,broad,aperture*.415);
    // Two scatter radii in linear light. Longer wavelengths penetrate
    // further. Reject the wider lobe at colour and material boundaries.
    c=mix(c,fine,skin*vec3(.62,.42,.31));
    float confidence=1.-smoothstep(.065,.32,abs(light(broad-c)));
    c=mix(c,broad,skin*confidence*vec3(.24,.111,.063));
    // Blend light into adjacent mid-tones, keeping dark linework readable.
    vec3 spill=max(fine-c,0.)*.135+max(broad-c,0.)*.051;
    float key=light(broad);
    vec3 halo=broad*smoothstep(.35,.99,key)*.258+
              fine*smoothstep(.48,1.2,light(fine))*.091;
    c+=spill+halo*vec3(1.,.77,.504);
    // Project the same moving sun as the sky. A nearby opaque roof or
    // mountain covering the disc blocks the lens flare.
    if(sun.z>0.){
      vec2 delta=(st-sun.xy)*vec2(texel.y/texel.x,1.);
      float square=dot(delta,delta);
      vec4 sky=texture2D(farGlow,sun.xy);
      float visibility=sky.a*smoothstep(.44,.952,light(sky.rgb));
      float haze=.113*exp(-20.*square)+.222*exp(-117.*square);
      // Integrate the downsampled sky-visibility mask toward the sun.
      // Foliage, hair and the eaves break the rays. No extra render pass.
      #ifndef COMPACT
        if(square<.24&&visibility>.02){
          vec2 ray=(sun.xy-st)*.088;
          float scatter=0.;
          for(int k=1;k<=8;k++){
            float openSky=texture2D(farGlow,st+float(k)*ray).a;
            scatter+=openSky*(1.-float(k)*.074);
          }
          haze+=.025*scatter*(1.-smoothstep(.021,.24,square));
        }
      #endif
      c+=vec3(1.,.565,.239)*sun.z*visibility*haze;
    }
    vec2 radial=st-.5;
    float falloff=1.-.27*dot(radial,radial);
    c*=vec3(1.029,1.006,1.014)*falloff;
    c=shoulder(max(vec3(0.),c-.004));
    // Gentle toe and cool shadow tint under the warm key.
    c*=mix(vec3(.75,.82,.952),vec3(1.033,1.024,1.02),smoothstep(.008,.26,light(c)));
    c=mix(vec3(light(c)),c,1.062);
    c+=vec3(.002,.002,.005)*(1.-smoothstep(.0,.27,light(c)));
    gl_FragColor=vec4(max(vec3(0.),c),1.);
    #include <colorspace_fragment>
  }
`

export function lens(renderer,lite=false){
  const hdr=!lite&&renderer.extensions.has('EXT_color_buffer_float')
  const format=hdr?{type:T.HalfFloatType}:{colorSpace:T.SRGBColorSpace}
  const colour=new T.WebGLRenderTarget(1,1,{...format,depthTexture:new T.DepthTexture(1,1)})
  const small=()=>new T.WebGLRenderTarget(1,1,{...format,depthBuffer:false})
  const fine=small(),broad=small()
  const resolutions=new T.Vector2(),disc=new T.Vector4()
  const camera=new T.PerspectiveCamera()
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
  function screen(fragmentShader,params){
    const uniforms={}
    for(const key in params)uniforms[key]={value:params[key]}
    const mesh=new T.Mesh(geometry,new T.ShaderMaterial({
      vertexShader,fragmentShader,uniforms,blending:T.NoBlending,depthTest:false,depthWrite:false
    }))
    mesh.frustumCulled=false
    return mesh
  }
  const down=screen(reduce,{source:colour.texture,radius:new T.Vector2()})
  const wide=screen(reduce,{source:fine.texture,radius:new T.Vector2(),depthMap:colour.depthTexture})
  wide.material.defines.METER_SKY=1
  const result=screen(develop,{colour:colour.texture,depthMap:colour.depthTexture,nearGlow:fine.texture,
    farGlow:broad.texture,sun:new T.Vector3(),texel:new T.Vector2(),plane:0,ratio:0,focus:0})
  if(lite)result.material.defines.COMPACT=1
  const u=result.material.uniforms
  function resize(){
    const {x:w,y:h}=renderer.getDrawingBufferSize(resolutions)
    if(w===colour.width&&h===colour.height)return
    const divisor=lite?3:2
    colour.setSize(w,h)
    fine.setSize(Math.ceil(w/divisor),Math.ceil(h/divisor))
    broad.setSize(Math.ceil(w/(divisor*3)),Math.ceil(h/(divisor*3)))
    u.texel.value.set(1/w,1/h)
    down.material.uniforms.radius.value.set(.47*divisor/w,.47*divisor/h)
    wide.material.uniforms.radius.value.set(1.41/fine.width,1.41/fine.height)
  }
  async function prepare(scene,view){
    resize()
    const previous=renderer.getRenderTarget()
    try{
      // Compile against the colour target used in play. Compiling on the
      // canvas first would compile a second set of sRGB programs.
      renderer.setRenderTarget(colour)
      await renderer.compileAsync(scene,view)
    }finally{renderer.setRenderTarget(previous)}
  }
  function render(scene,view,distance){
    resize()
    u.plane.value=view.near
    u.ratio.value=1-view.near/view.far
    u.focus.value=distance
    const previous=renderer.getRenderTarget()
    try{
      renderer.setRenderTarget(colour)
      renderer.render(scene,view)
      const sun=scene.userData.sun
      u.sun.value.z=0
      if(sun){
        disc.set(sun.x,sun.y,sun.z,0).applyMatrix4(view.matrixWorldInverse).applyMatrix4(view.projectionMatrix)
        if(disc.w>0){
          const x=.5+.5*disc.x/disc.w,y=.5+.5*disc.y/disc.w
          u.sun.value.set(x,y,T.MathUtils.smoothstep(Math.min(x,y,1-x,1-y),0,.105))
        }
      }
      renderer.setRenderTarget(fine)
      renderer.render(down,camera)
      renderer.setRenderTarget(broad)
      renderer.render(wide,camera)
    }finally{renderer.setRenderTarget(previous)}
    renderer.render(result,camera)
  }
  function dispose(){
    for(const t of [colour,fine,broad])t.dispose()
    for(const mesh of [down,wide,result])mesh.material.dispose()
    geometry.dispose()
  }
  return {render,dispose,prepare,hdr}
}
