import {hallOffset,hallRise} from './path.js'
import * as T from '../three.min.js'

// Depth-tested lantern halos. Offset the centre toward the viewer by the
// radius of each lantern so the glow begins just outside the opaque silk.
export function lanterns(scene){
  const v=[],q=[],idx=[]
  function light(x,y,z,r,ascent=false){
    if(z<0&&!ascent){y+=hallRise;z-=hallOffset}
    const i=v.length/3
    for(let k=0;k<4;k++){
      v.push(x,y,z)
      q.push(k<2?-1:1,k%2?1:-1,r)
    }
    idx.push(i,i+2,i+3,i+3,i+1,i)
  }
  for(const s of [-1,1]){
    light(s*2.204,1.223,25.396,.219)
    for(const z of [22.106,18.816,15.526,12.236])light(s*2.204,1.13,z,.158)
    for(const z of [7.35,.55])light(s*5.55,1.33,z,.31)
    for(let j=1;j<60;j+=9)light(3.12*s,(j+1)*.16+1.17,-(j+.5)*.4,.22,true)
    for(const x of [2.81,7.84])light(s*x,6.13,-6.31,.43)
    for(const z of [8.66,12.45,16.23])light(7.168*s,6.28,-z,.44)
    for(const x of [3.96,5.78])for(const z of [9.766,15.155])light(s*x,6.74,-z,.4)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(v,3))
  geo.setAttribute('flare',new T.Float32BufferAttribute(q,3))
  geo.setIndex(idx)
  const glow=new T.Mesh(geo,new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`attribute vec3 flare;varying vec2 st;
      void main(){
        st=flare.xy;
        vec4 view=viewMatrix*vec4(position,1.);
        view.xyz+=vec3(st*3.15,1.18)*flare.z;
        gl_Position=projectionMatrix*view;
      }`,
    fragmentShader:`varying vec2 st;
      void main(){
        float d=dot(st,st);
        gl_FragColor=vec4(1.,.55,.13,.57*exp(-4.7*d)+.46*exp(-22.*d));
        gl_FragColor=linearToOutputTexel(sRGBTransferEOTF(max(gl_FragColor,vec4(0.))));
      }`
  }))
  scene.add(glow)
}

// The tips trail the wearer. Each translucent feather consists of two halves
// along a curved spine. Both wings fit in one animated draw.
export function wings(scene,girl){
  const v=[],colors=[],ix=[]
  for(const s of [-1,1])for(let k=0;k<9;k++){
    const start=v.length/3
    const gold=new T.Color(0xffed9c),tint=new T.Color(girl?0xff4e79:0x19cbd9)
    for(let j=0;j<=9;j++){
      const u=j/9,h=k/8
      const c=tint.clone().lerp(gold,u**2*.92)
      const x=.055+u*(.92-.49*h)
      const y=.15*Math.sin(Math.PI*u)+(.59-.99*h)*u
      for(let i=0;i<3;i++){
        const side=i-1
        v.push(s*x,y+side*.079*Math.sin(u*Math.PI),-.1-u*(.55+.1*h)-.012*side*side)
        colors.push(c.r,c.g,c.b,(side?.04:.88)*(1-.46*u))
        const b=start+3*j+i
        if(j&&i)ix.push(b-4,b-1,b,b,b-3,b-4)
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(v,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,4))
  geo.setIndex(ix)
  const m=new T.Mesh(geo,new T.MeshBasicMaterial({
    vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false
  }))
  m.material.forceSinglePass=true
  scene.add(m)
  return (body,age,speed,spell)=>{
    const glow=Math.max(T.MathUtils.smoothstep(speed,2.69,4.05),spell)
    m.visible=glow>.015
    if(!m.visible)return
    m.position.copy(body.position)
    m.position.y+=girl?.984:.87
    m.rotation.set(.19*Math.sin(age*9),body.rotation.y,0,'YXZ')
    m.material.opacity=glow*.88
    m.scale.set(glow,.78+.19*Math.cos(age*9),1)
  }
}
