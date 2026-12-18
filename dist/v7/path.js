// Shared metre-space constraints for camera, avatar and navigator.
// Z decreases as the pair travel north from the lotus terrace.
export const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x))
const circle=(x,z,r)=>x*x+z*z<r*r
// The upper flight and hall share a translated local coordinate system.
export const hallOffset=24,hallRise=9.6
export const gateWidth=.644,gateHeight=.482
const obstacles=[]
for(const sign of [-1,1])for(const [x,z,r] of [
  [3.12*gateWidth,11,.69],[5.42*gateWidth,11,.65],[3.12*gateWidth,12.42,.68],[10.9,-1.9,1.85],
  [9.1,9.15,1.68],[5.55,7.35,.5],[5.55,.55,.5]
])obstacles.push([x*sign,z,r])
for(let i=0;i<6;i++){
  const a=i*Math.PI/3
  obstacles.push([-9.6+2.42*Math.cos(a),4.4-2.42*Math.sin(a),.38])
}
export function floor(x,z){
  if(z< -hallOffset)return hallRise+clamp(-(z+hallOffset)*.6+.094,0,2.4)
  if(z<0)return Math.min(hallRise,-z*.4+.075)
  return .17*clamp((3.24-Math.hypot(x+9.6,z-4.4))*4,0,1)
}
function wall(x,z){
  const u=Math.abs(x)
  z+=hallOffset
  return (z< -6.69&&z> -8.09&&u>2.03)||(z< -7.4&&(u>7.4||z< -16.55))||
    (z< -13.65&&u<3.62)
}
export function canWalk(x,z){
  const u=Math.abs(x)
  if(z>10.23&&z<13.25)return u<=1.30
  if(z>11.55)return (u<=1.94&&z<=26.8)||circle(x,z-30,4.9)
  if(z<=-4.52-hallOffset)return u<9.24&&!wall(x,z)
  if(z<0&&z>=-hallOffset)return u<2.52
  if(z<.28)return u<3.62
  if(u>13.55||u+Math.abs(z+4)>26.35||circle(x-9.7,z-4.4,3.73))return false
  const px=x+9.6,pz=z-4.4
  if((pz<-.1||px< -1.18)&&Math.abs(px)<2.6&&Math.abs(pz)<2.4){
    const l=Math.max(Math.abs(pz),Math.abs(.866*px-.5*pz),Math.abs(.866*px+.5*pz))
    if(l>1.82&&l<2.39&&(pz< -1.63||px< -1))return false
  }
  for(const [ox,oz,r] of obstacles)if(circle(x-ox,z-oz,r))return false
  return true
}
export function step(p,dx,dz){
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.09))
  dx/=n;dz/=n
  for(let i=0;i<n;i++){
    if(canWalk(p.x+dx,p.z+dz)){p.x+=dx;p.z+=dz}
    else if(canWalk(p.x+dx,p.z))p.x+=dx
    else if(canWalk(p.x,p.z+dz))p.z+=dz
  }
  p.y=floor(p.x,p.z)
}
export function location(x,z){
  if(z>25.9)return '莲华台'
  if(z>13)return '白玉云桥'
  if(z>9.4)return '南天门'
  if(z>.2)return x>4?'瑶池':x< -4?'桃花亭':'瑶池仙苑'
  if(z> -4.4-hallOffset)return '登云阶'
  return z> -7.4-hallOffset?'凌霄殿前':'凌霄宝殿'
}
// Clip the camera arm, not the character, at the lintel, screens and eaves.
export function boom(p,v,dist){
  for(let d=.18;d<=dist;d+=.115){
    const x=p.x+v.x*d,z=p.z+v.z*d,y=p.y+v.y*d,u=Math.abs(x)
    if(z<0&&z>=-hallOffset&&Math.abs(u-3.12)<.47&&y<floor(x,z)+1.96&&
      Math.abs(-z-.6-3.6*Math.round((-z-.6)/3.6))<.5)return Math.max(.43,d-.21)
    const rail=z>25.1&&(u>1.94||z>30)&&Math.abs(Math.hypot(x,z-30)-5.104)<.4
    if(rail&&y<1.99||z<0&&y<floor(x,z)+.19||z< -4-hallOffset&&wall(x,z)||z< -5.7-hallOffset&&y>6.28+hallRise||
      Math.abs(z-11)<1.72&&(y>6.05*gateHeight||u>1.47&&u<4.1&&Math.abs(z-11)<.94)||
      circle(x+9.6,z-4.4,3.46)&&y>2.6)return Math.max(.43,d-.2)
    for(const [ox,oz,r] of obstacles)if(circle(x-ox,z-oz,r*.85))return Math.max(.43,d-.21)
  }
  return dist
}
