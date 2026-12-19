import {probeVolume,palaceLight} from './radiance.js'
import * as T from '../three.min.js'

// The terrace and bridge share a horizontal reflecting plane. Reproject
// its last capture between updates so moving the camera never drags a decal.
export function stonework(scene,lite,data){
  const volume=probeVolume(data)
  const clock={value:0},amount={value:0},reflection={value:null}
  const project={value:new T.Matrix4()}
  const surface=new T.WebGLRenderTarget(lite?256:512,lite?160:320)
  const glass=new T.PerspectiveCamera()
  glass.userData.jadeReflection=true
  const up=new T.Vector3(0,1,0),target=new T.Vector3(),clip=new T.Vector4()
  const plane=new T.Plane(up,-.026)
  const q=new T.Vector4(),origin=new T.Vector3()
  const noise=new Uint8Array(256*256)
  let seed=19
  for(let i=0;i<noise.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    noise[i]=seed>>>24
  }
  const field=new T.DataTexture(noise,256,256,T.RedFormat)
  field.magFilter=field.minFilter=T.LinearFilter
  field.wrapS=field.wrapT=T.RepeatWrapping
  field.needsUpdate=true
  const grain={value:field}
  const white=new T.Color(0xffefdc)
  let last=-10,portrait=false
  scene.onBeforeRender=(r,s,camera)=>{
    if(camera===glass)return
    const eye=camera.position
    amount.value=T.MathUtils.smoothstep(eye.z,13,19)*(1-T.MathUtils.smoothstep(eye.y,3,5))
    if(portrait||eye.y<.16||amount.value<=0){amount.value=0;return}
    if(clock.value-last<(lite?.55:.26)&&origin.distanceToSquared(eye)<.64)return
    last=clock.value
    origin.copy(eye)
    camera.getWorldDirection(target).add(eye)
    target.y=.052-target.y
    glass.position.copy(eye)
    glass.position.y=.052-eye.y
    glass.up.copy(camera.up).applyQuaternion(camera.quaternion)
    glass.up.y*=-1
    glass.lookAt(target)
    glass.updateMatrixWorld()
    const projection=glass.projectionMatrix.copy(camera.projectionMatrix)
    project.value.multiplyMatrices(projection,glass.matrixWorldInverse)
    // Oblique near plane rejects the underside, leaving the figures
    // and the silhouettes of the railings above the surface.
    plane.set(up,-.026).applyMatrix4(glass.matrixWorldInverse)
    clip.set(...plane.normal.toArray(),plane.constant)
    const m=projection.elements
    q.set((Math.sign(clip.x)+m[8])/m[0],(Math.sign(clip.y)+m[9])/m[5],-1,(1+m[10])/m[14])
    clip.multiplyScalar(2/clip.dot(q))
    m[2]=clip.x;m[6]=clip.y;m[10]=clip.z+1;m[14]=clip.w
    const previous=r.getRenderTarget(),shadow=r.shadowMap.autoUpdate,bg=scene.background
    const pending=r.shadowMap.needsUpdate
    const omit=scene.children.filter(o=>o.visible&&o.userData.skipReflection)
    try{
      for(const obj of omit)obj.visible=false
      scene.background=white
      reflection.value=null
      r.shadowMap.autoUpdate=false
      r.shadowMap.needsUpdate=false
      r.setRenderTarget(surface)
      r.render(scene,glass)
    }finally{
      r.setRenderTarget(previous)
      reflection.value=surface.texture
      scene.background=bg
      r.shadowMap.autoUpdate=shadow
      r.shadowMap.needsUpdate=pending
      for(const obj of omit)obj.visible=true
    }
  }
  function finish(m,terrace){
    const water=m.name==='River',gold=m.name==='Filigree'
    m.customProgramCacheKey=()=>[m.name,terrace,'dawn'].join('-')
    m.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,volume,{clock,reflection,project,amount,grain})
      shader.vertexShader='varying vec3 point3;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        point3=(modelMatrix*vec4(transformed,1.)).xyz;
        #include <project_vertex>
      `)
      shader.fragmentShader=`
        ${palaceLight}
        varying vec3 point3;
        uniform sampler2D reflection,grain;
        uniform float amount,clock;
        uniform mat4 project;
        float octave(vec2 st){return texture2D(grain,st/256.).r;}
        float marble(vec2 st){
          return .49*octave(st)+.25*octave(st*2.03)+.15*octave(st*4.13)+.11*octave(st*9.34);
        }
      `+shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 viewDir=normalize(vViewPosition);
        float edge=pow(max(0.,1.-abs(dot(normal,viewDir))),3.);
        vec3 N=inverseTransformDirection(normal,viewMatrix);
        vec3 E=normalize(cameraPosition-point3);
        vec3 S=normalize(vec3(-.64,.34,-.997));
        float spec=max(0.,dot(N,normalize(E+S)));
        float glint=pow(spec,36.)+.22*pow(spec,6.);
        vec3 dawn=vec3(1.,.56,.19);
        outgoingLight=palaceGI(point3,N,outgoingLight,diffuseColor.rgb);
        // Teal glaze reflects an open sky along the roof ridges.
        float glaze=smoothstep(.029,.147,min(diffuseColor.g,diffuseColor.b)-diffuseColor.r);
        outgoingLight+=glaze*vec3(.018,.107,.146)*(.32+.68*edge);
        outgoingLight+=edge*vec3(.16,.106,.067)+glint*dawn*.14;
        ${water?`
          vec2 fall=vec2(point3.x+point3.z,point3.y*.28+clock*1.34);
          float lace=marble(fall*vec2(5.,1.6));
          outgoingLight=mix(vec3(.041,.421,.663),vec3(1.5,1.7,1.96),smoothstep(.22,.79,lace));
        `:''}
        ${gold?`
          outgoingLight+=dawn*(.21+2.6*glint)+vec3(1.,.78,.44)*pow(max(dot(N,normalize(E+vec3(-.3,.58,.76))),0.),24.);
        `:''}
        ${terrace?`
          // Fine inclusions, mineral veins and blurred, broken reflections.
          if(point3.y<.051&&point3.y>-.07&&N.y>.8){
            vec2 p=point3.xz;
            float d=length(cameraPosition-point3);
            float a=marble(p*5.7),b=marble(p*21.8),fine=octave(p*123.);
            float flow=.34*a+.18*b+marble(mat2(2.,1.,-.91,3.9)*p+1.4*a);
            float vein=1.-smoothstep(.0,.047,abs(flow-.69));
            float tint=(a-.5)*.57+(b-.5)*.47+(fine-.5)*.118-.12*vein;
            vec2 seams=abs(fract(p*vec2(1.7,1.46))-.5);
            vec2 fineLines=smoothstep(vec2(.494)-fwidth(p)*.54,vec2(.5),seams);
            tint-=.186*max(fineLines.x,fineLines.y)*(1.-smoothstep(21.5,25.5,p.y))*(1.-smoothstep(10.,26.,d));
            vec3 color=outgoingLight*vec3(.685,.785,.98)*(.84+tint);
            vec4 clip=project*vec4(point3,1.);
            vec2 uv=.5+.5*clip.xy/max(.001,clip.w);
            uv+=vec2(a-.5,b-.5)*.022;
            float weight=smoothstep(.0,.03,min(.5-abs(uv.x-.5),.5-abs(uv.y-.5)))*amount;
            vec3 reflected=texture2D(reflection,uv).rgb;
            color=mix(color,reflected*vec3(.99,.921,.96),(.25+edge*.21)*weight);
            vec3 ray=reflect(-E,N);
            float sunpath=pow(max(dot(ray,S),0.),39.);
            float pillar=pow(max(dot(normalize(ray.xz),normalize(S.xz)),0.),142.);
            float bright=.6*sunpath+.32*pillar;
            float beam=pow(max(dot(normalize(ray.xz),normalize(vec2(-.25,-1.))),0.),128.);
            color+=dawn*(bright+.12*beam)*(.22+1.73*b*b+.88*vein);
            color+=vec3(1.,.89,.57)*smoothstep(.68,.95,fine)*bright;
            outgoingLight=color;
            ${gold?'outgoingLight+=vec3(1.,.59,.113)*(.19+.49*b+glint);':''}
          }
        `:''}
        if(point3.z<0.&&point3.z>-24.&&abs(point3.x)<4.3){
          float stairs=1.-smoothstep(0.,.18,abs(point3.y+.4*point3.z-.087));
          float fog=smoothstep(12.,34.,length(vViewPosition));
          float carpet=1.-smoothstep(1.05,1.14,abs(point3.x));
          float braid=1.-smoothstep(.035,.11,abs(abs(point3.x)-1.25));
          outgoingLight+=vec3(.055,.05,.03)*stairs;
          outgoingLight=mix(outgoingLight,vec3(.88,.77,.695),.14*fog*stairs);
          outgoingLight*=1.-.13*carpet;
          outgoingLight+=vec3(.05,.116,.167)*carpet*stairs;
          outgoingLight*=1.-.51*braid*stairs;
        }
        outgoingLight/=1.+max(outgoingLight-.62,0.)*.55;
        #include <opaque_fragment>
      `)
    }
  }
  return {finish,tick(t,tight){clock.value=t;portrait=tight}}
}
