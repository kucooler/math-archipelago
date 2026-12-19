import * as T from '../three.min.js'

// See art/tools/dawn.cpp. Horizontal cells are 1 m wide. Vertical slices
// follow the two flights of stairs so we don't waste probes under the floor.
export const width=31,height=7,depth=79
const plane=width*height*depth*4
export function probeVolume(data){
  if(data.byteLength!==plane*2)throw Error('Incomplete dawn lighting volume')
  function texture(start){
    const tex=new T.Data3DTexture(data.subarray(start,start+plane),width,height,depth)
    tex.minFilter=tex.magFilter=T.LinearFilter
    tex.needsUpdate=true
    return {value:tex}
  }
  return {radiance:texture(0),direction:texture(plane)}
}

// Evaluate once per moving actor. Keep both texture units free for skin,
// embroidery, shadows and the morph texture on low-power hardware.
export function sampleProbes(data,x,y,z,energy,axis){
  const base=Math.min(9.6,Math.max(0,-.4*z))+Math.min(2.4,Math.max(0,-.6*(z+24)))
  const u=Math.min(width-1,Math.max(0,x+15))
  const v=Math.min(height-1,Math.max(0,(y-base-.32)/1.6))
  const w=Math.min(depth-1,Math.max(0,z+42))
  const a=Math.min(width-2,Math.floor(u)),b=Math.min(height-2,Math.floor(v)),c=Math.min(depth-2,Math.floor(w))
  energy.set(0,0,0,0);axis.set(0,0,0,0)
  for(let k=0;k<=1;k++)for(let j=0;j<=1;j++)for(let i=0;i<=1;i++){
    const q=(i?u-a:1-u+a)*(j?v-b:1-v+b)*(k?w-c:1-w+c)/255
    const p=4*((c+k)*width*height+(b+j)*width+a+i),r=p+plane
    energy.x+=q*data[p];energy.y+=q*data[p+1];energy.z+=q*data[p+2];energy.w+=q*data[p+3]
    axis.x+=q*data[r];axis.y+=q*data[r+1];axis.z+=q*data[r+2];axis.w+=q*data[r+3]
  }
}

export function actorLight(data,girl){
  const key=new T.Vector4(),moment=new T.Vector4()
  return {
    uniforms:{incoming:{value:key},firstMoment:{value:moment}},
    update(p){sampleProbes(data,p.x,p.y+(girl?1.23:1.12),p.z,key,moment)}
  }
}

// First-order cosine convolution. Limit the linear lobe in deep shadow
// and retain a soft point-light contribution from the hall lanterns.
export const irradiance=`
  vec3 diffuseGI(vec4 energy,vec4 moment,vec3 n){
    float lobe=clamp(1.+2.*dot(2.*moment.rgb-1.,n),.34,1.74);
    return 1.6*energy.rgb*lobe;
  }
`
export const palaceLight=`
  uniform highp sampler3D radiance, direction;
  ${irradiance}
  vec3 palaceGI(vec3 point,vec3 n,vec3 direct,vec3 paint){
    vec3 p=point+n*.24;
    float floorY=clamp(-.4*p.z,0.,9.6)+clamp(-.6*(p.z+24.),0.,2.4);
    vec3 cell=vec3(p.x+15.,(p.y-floorY-.32)/1.6,p.z+42.);
    vec3 uv=(cell+.5)/vec3(${width}.,${height}.,${depth}.);
    float border=max(max(abs(uv.x-.5),abs(uv.z-.5)),uv.y-.5);
    float fade=1.-smoothstep(.433,.507,border);
    vec4 energy=texture(radiance,uv);
    vec4 moment=texture(direction,uv);
    vec3 gi=diffuseGI(energy,moment,n);
    vec3 bounced=direct*(.55+.145*energy.a+.16*moment.a)+paint*gi*.42;
    return mix(direct,bounced,fade);
  }
`
