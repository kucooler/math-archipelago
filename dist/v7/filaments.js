import * as T from '../three.min.js'

// A tile of independent, slightly wandering filaments. Pigment, cuticle
// direction and glint weight share a mip pyramid so strands merge in the
// distance. One lookup per hair fragment regardless of the view scale.
let atlas
export function filaments(){
  if(atlas)return atlas
  const w=1024,h=128,field=new Uint8Array(w*h*4)
  let seed=71181
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const knots=Array.from({length:256},()=>[rand(),rand(),rand(),rand()*Math.PI*2])
  const {sin,cos,PI,floor}=Math
  for(let y=0;y<h;y++){
    const a=2*PI*y/h
    for(let x=0;x<w;x++){
      const b=x*2*PI/w
      const flow=b+.019*sin(a+4*b)+.009*sin(2*a-9*b)
      const u=x/4+.82*sin(a+4*b)+.37*sin(2*a-9*b)+.21*sin(3*a+31*b)
      const [hue,tilt,shine,phase]=knots[floor(u)&255]
      const weight=sin(PI*(u-floor(u)))**2
      const variation=.5+.5*cos(a*2+phase)
      const i=4*(y*w+x)
      field[i]=36+116*hue+weight*63+variation*35
      field[i+1]=30+tilt*148+weight*48+23*sin(a+phase)
      field[i+2]=25+shine*weight*(135+90*variation)
      // Correlated groups of filaments, kept in alpha so the sheen and
      // the intermediate clump shadows can share the same filtered sample.
      const ribbon=sin(31*flow+1.01*sin(11*b+a))+.48*sin(53*flow-2*a)+.32*cos(79*flow+a)
      field[i+3]=Math.round(127+67*ribbon)
    }
  }
  atlas=new T.DataTexture(field,w,h)
  atlas.wrapS=atlas.wrapT=T.RepeatWrapping
  atlas.minFilter=T.LinearMipmapLinearFilter
  atlas.magFilter=T.LinearFilter
  atlas.generateMipmaps=atlas.needsUpdate=true
  atlas.anisotropy=2
  return atlas
}
