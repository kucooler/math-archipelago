import {pi,tau,xyz,group,oval,rock,box,cyl,hoop,jewel,star,rod,bake} from './studio.js'
const gold=0xffbd23, butter=0xffe287, wall=0xffe7bb, trim=0xd48b44, wood=0x9b4223, red=0xf6374b, ink=0x383261
const each=(n,f)=>{for(let i=0;i<n;i++)f(i,i*tau/n)}
function flag(g,x,y,z){
  cyl(g,gold,x,y+.32,z,.026,.73)
  oval(g,gold,x,y+.72,z,.073)
  for(let i=0;i<8;i++){
    box(g,red,x+.05+i*.085,y+.53+.045*Math.sin(i*.8),z+.055*Math.cos(i),.102,.30-i*.025,.054)
  }
}
function shadow(g,x,z,w,d,c=0x639d37){
  oval(g,c,x,.035,z,w,.028,d)
}
function pine(g,x,z,s,magic=false){
  const t=group(g,x,0,z)
  t.scale.setScalar(s)
  shadow(t,0,0,.46,.39,magic?0x8f59ab:0x589c41)
  cyl(t,wood,0,.3,0,.103,.59)
  for(let i=0;i<3;i++)cyl(t,(magic?[0x8245cf,0xb557ea,0xe087f7]:[0x09855a,0x14b576,0x70d34a])[i],0,.7+i*.36,0,.56-i*.096,.9,0,10)
}
function bush(g,x,z,s,c){
  oval(g,c,x,.12*s,z,.38*s,.34*s,.38*s)
  oval(g,c,x+.32*s,.12*s,z+.035,.28*s,.23*s,.28*s)
}
function flowers(g,x,z,c){
  each(5,(_,a)=>oval(g,c,x+.084*Math.cos(a),.195+.086*Math.sin(a),z,.065,.063,.05,7))
  oval(g,gold,x,.195,z+.05,.06)
  cyl(g,0x3fa93c,x,.10,z,.025,.22)
}
function arch(g,x,y,z,w,h,outer,inside){
  box(g,outer,x,y+h*.38,z,w,h*.76,.13)
  oval(g,outer,x,y+h*.74,z,w/2,h*.27,.077,16)
  box(g,inside,x,y+h*.38,z+.066,w*.76,h*.74,.065)
  oval(g,inside,x,y+h*.74,z+.065,w*.38,h*.19,.05,16)
}
function tower(g,x,z,r,h,roof,night){
  const t=group(g,x,0,z)
  cyl(t,wall,0,h/2,0,r,h,r*.95,18)
  for(const y of [.15,h-.22,h-.05]){
    cyl(t,y===h-.22?trim:gold,0,y,0,r*1.07,.115,r*1.07,20)
  }
  each(5,(_,angle)=>{
    const f=group(t)
    f.rotation.y=angle
    arch(f,0,h-.99,r*.96,.27,.59,trim,night?butter:0x2761a6)
    box(f,gold,0,h-.73,r+.08,.032,.43,.05)
  })
  cyl(t,roof,0,h+r*.8,0,r*1.26,r*1.85,r*.12,24)
  cyl(t,roof,0,h+.07,0,r*1.29,r*.35,r,24)
  cyl(t,gold,0,h-.094,0,r*1.29,.09,r*1.29,24)
  cyl(t,gold,0,h+r*1.59,0,r*.23,.11,r*.16)
  oval(t,gold,0,h+r*1.75,0,.115)
  flag(t,0,h+r*1.76,0)
}
function fortress(g,night){
  const roof=night?0x7644ec:0x1267e9
  shadow(g,0,0,2.07,1.58)
  box(g,wall,0,1.03,0,2.89,2.1,1.94,.12)
  box(g,trim,0,.14,0,3.1,.25,2.07,.04)
  for(const side of [-1,1]){
    tower(g,1.34*side,.50,.52,2.19,roof,night)
    tower(g,1.06*side,-.84,.44,2.66,roof,night)
    const b=group(g,0,0,-.95)
    b.rotation.y=pi
    arch(b,side*.55,.6,.04,.45,.87,trim,0x2761a6)
    box(g,red,.88*side,1.59,1,.33,.68,.1)
    jewel(g,gold,.88*side,1.55,1.08,.104,.19)
  }
  tower(g,0,-.22,.78,3.07,roof,night)
  box(g,wall,0,2.07,0,2.97,.21,2.09,.055)
  for(let i=-4;i<=4;i++)for(const z of [-.94,.94])box(g,wall,i*.33,2.27,z,.21,.32,.23,.035)
  arch(g,0,.10,1.05,1.28,1.46,trim,0x903526)
  for(let i=-2;i<=2;i++)box(g,0xc76328,i*.174,.65,1.16,.15,1.04,.035)
  for(const y of [.35,.93])box(g,gold,0,y,1.2,.94,.068,.055)
  for(const s of [-1,1])hoop(g,gold,s*.135,.69,1.225,.066,.026,true)
  star(g,gold,0,1.86,1.17,.39)
  for(let i=0;i<3;i++)box(g,wall,0,.18-i*.053,1.34+i*.215,1.45+i*.13,.152,.26,.033)
}
function mill(g,night){
  cyl(g,wall,0,1,0,1.07,2.1,.69,16)
  cyl(g,trim,0,.15,0,1.11,.22)
  cyl(g,0xe25826,0,2.44,0,1.07,.94,.13,20)
  cyl(g,gold,0,1.98,0,1.09,.09)
  oval(g,gold,0,2.94,0,.14)
  arch(g,0,.1,1.02,.57,.83,trim,0x295690)
  for(let i=1;i<6;i++){
    const w=group(g)
    w.rotation.y=i*tau/6
    arch(w,0,.88,.907,.38,.54,trim,night?butter:0x2496d5)
  }
  for(let i=-1;i<=1;i+=2) {
    const b=group(g,1.55*i,.36,.55)
    cyl(b,0xffb72c,0,0,0,.41,.7,.41,12)
    hoop(b,trim,0,.18,0,.405,.029)
    hoop(b,trim,0,-.18,0,.405,.029)
  }
}
export function blades(night){
  const g=group()
  each(4,(_,a)=>{
    const b=group(g)
    b.rotation.z=a
    box(b,wood,0,.86,0,.085,1.73,.09)
    box(b,0xfff8e2,.21,1.1,0,.42,1.19,.067,.03)
    for(const y of [.6,.91,1.22,1.54])box(b,0xe5903d,.21,y,.035,.42,.037,.06)
    box(b,trim,.43,1.1,0,.045,1.18,.06)
  })
  oval(g,gold,0,0,.09,.225,.225,.14)
  const m=bake(g,night)
  m.position.set(0,1.94,1.25)
  return m
}
function mushroom(g,x,z,size,night){
  const m=group(g,x,0,z)
  m.scale.setScalar(size)
  cyl(m,wall,0,.66,0,.96,1.4,.82,20)
  cyl(m,trim,0,.09,0,1,.15)
  oval(m,0xffdda0,0,1.39,0,1.51,.34,1.51,22)
  oval(m,0xf54138,0,1.56,0,1.6,1.2,1.6,26)
  each(9,(i,a)=>{
    const t=group(m)
    t.rotation.y=a
    const b=oval(t,0xfff3cc,0,2,1.47,.18,.17,.045)
    b.rotation.x=-.44
    if(i%2===0)oval(t,wall,.3,2.52,.86,.22,.085,.19).rotation.x=-.47
  })
  box(m,wood,.72,2.44,-.34,.31,1.28,.31)
  box(m,trim,.72,3.07,-.34,.48,.18,.48,.046)
  arch(m,0,0,.9,.64,1.02,trim,0x267e84)
  oval(m,gold,.13,.45,1.08,.063)
  for(let i=1;i<=5;i++){
    const b=group(m)
    b.rotation.y=tau*i/6
    oval(b,night?butter:0x46c3ff,0,.69,.88,.246,.246,.07)
    hoop(b,trim,0,.69,.915,.24,.05,true)
    box(b,trim,0,.69,.946,.05,.47,.04)
    box(b,trim,0,.69,.946,.47,.05,.04)
  }
}
function observatory(g){
  cyl(g,0xa395e6,0,.18,0,1.46,.35)
  cyl(g,wall,0,.89,0,1.26,1.29,1.22,24)
  each(8,(_,a)=>{
    const w=group(g)
    w.rotation.y=a
    arch(w,0,.42,1.214,.49,.83,0xae6b45,0x4b3cb6)
  })
  oval(g,0x8b42ed,0,1.48,0,1.35,1.34,1.35,28)
  for(const y of [1.46,1.57])hoop(g,gold,0,y,0,1.38,.071)
  for(let i=0;i<3;i++){
    const rim=group(g)
    rim.rotation.y=i*pi/3
    hoop(rim,gold,0,1.48,0,1.35,.022,true)
  }
  const scope=group(g,.43,2.38,.53)
  scope.rotation.z=-1;scope.rotation.x=.68
  cyl(scope,0x3b3585,0,.84,0,.35,1.96,.455)
  for(const y of [.46,1.32,1.81])cyl(scope,gold,0,y,0,.40+y*.072,.145)
  oval(scope,0x30c4ff,0,1.94,0,.398,.14,.398)
  star(g,gold,0,1.52,1.47,.29)
  for(const s of [-1,1])jewel(g,0x70feff,s*1.68,.54,.79,.25,.79)
}
function desert(g){
  const t=group(g)
  t.rotation.y=.27
  for(let i=0;i<9;i++){
    const w=3.12-i*.323
    box(t,i===8?0xffb800:i%2?0xffbc4b:0xffda7a,0,.16+i*.28,0,w,.33,w,.05)
  }
  jewel(t,0x00eabf,0,2.227,.61,.21,.3)
  box(t,trim,0,.481,1.51,.93,1,.38)
  box(t,ink,0,.424,1.725,.56,.82,.08)
  for(const s of [-1,1]){
    const b=group(g,s*2.07,0,.74)
    cyl(b,wood,0,.92,0,.13,1.8,.088,9)
    each(7,(_,ang)=>{
      const l=group(b)
      l.rotation.y=ang
      oval(l,0x36bb54,0,1.83,.43,.25,.11,.66).rotation.x=.26
    })
    oval(b,gold,.04,1.64,.08,.16)
  }
}
export function land(id,night){
  const g=group(),magic=id===2,sand=id===3
  const grass=sand?0xffce75:magic?0xc48aff:night?0x3fbe9d:0x83d944
  const soil=sand?0xd47b35:magic?0x7d59bd:0xba7649
  cyl(g,soil,0,-.95,0,1.48,1.42,2.95,13)
  cyl(g,grass,0,-.14,0,3,.32,2.97,36)
  each(18,(i,a)=>{
    const r=2.36+.11*Math.cos(i*3.9)
    const b=rock(g,i%3?soil:magic?0x9863d6:0xe3995d,Math.sin(a)*r,-.55,Math.cos(a)*r,.63,.65+.4*Math.sin(i*7)**2,.62)
    b.rotation.y=a
    if(i%3===1)jewel(g,magic?0xe28eff:0x28eaf0,Math.sin(a)*r,-1.08,Math.cos(a)*r,.2,.45)
    rock(g,grass,Math.sin(a)*2.75,-.2,Math.cos(a)*2.75,.36,.27,.36)
  })
  each(9,(i,a)=>rock(g,i%2?0x895953:soil,Math.sin(a)*1.22,-1.32,Math.cos(a)*1.22,.84,.55+.63*Math.sin(i*2)**2,.84))
  if(id!==3){
    each(11,(i,a)=>{
      if(i===0||i===10&&id===4)return
      const x=Math.sin(a)*2.32,z=Math.cos(a)*2.27
      if(z<.9)pine(g,x,z,.52+.39*(.5+.5*Math.sin(i*57)),magic)
      bush(g,x,z,.8+.45*Math.cos(i),magic?0xe6abff:i%2?0x39b448:0xbbe72b)
      if(z>.2)flowers(g,x,z+.37,i%2?0xff4c77:0xfff9b2)
    })
    for(let i=0;i<6;i++)oval(g,0xffdc84,Math.sin(i*.67)*.23,.047,.99+i*.336,.41,.02,.27)
  }
  if(id===0)mill(g,night)
  if(id===1){mushroom(g,-.18,-.18,1,night);mushroom(g,1.49,1.23,.4,night);mushroom(g,-1.47,1.07,.29,night)}
  if(id===2)observatory(g)
  if(id===3)desert(g)
  if(id===4){
    fortress(g,night)
    const river=group(g,-1.06,0,2.68)
    river.rotation.y=-.41
    oval(river,0x16d5eb,0,.066,-.51,.60,.034,1.06)
    for(let j=-3;j<=3;j++){
      const h=1.81+.26*Math.sin(j*12)
      cyl(river,j%2?0x31e0f8:0x12b8f8,.134*j,-h*.5+.05,.19,h*.056,h,.085,8)
      oval(river,0xbdfbff,.13*j,.062,.10,.15,.075,.22)
      oval(river,0x78ecff,.14*j,.07-h,.23,.21,.28,.2)
    }
  }
  return bake(g,night)
}
export function bridge(from,to,night){
  const g=group()
  const diff=to.clone().sub(from)
  const count=Math.max(7,Math.round(diff.length()/.24))
  const angle=Math.atan2(diff.x,diff.z)
  const prev=[]
  for(let i=0;i<=count;i++){
    const t=i/count
    const p=from.clone().lerp(to,t)
    p.y-=Math.sin(t*pi)*.63
    const board=box(g,i%3?0xc97838:0xe7984c,p.x,p.y,p.z,.78,.11,diff.length()/count*.92)
    board.rotation.order='YXZ'
    board.rotation.y=angle
    board.rotation.x=-Math.atan2(diff.y-pi*.63*Math.cos(t*pi),Math.hypot(diff.x,diff.z))
    if(i%3===0||i===count)for(const s of [-1,1]){
      const x=p.x+s*.35*Math.cos(angle),z=p.z-s*.35*Math.sin(angle)
      cyl(g,wood,x,p.y+.19,z,.047,.53,.047,7)
      const end=xyz(x,p.y+.39,z)
      if(prev[s])rod(g,0xffd87a,prev[s],end,.028)
      prev[s]=end
    }
  }
  return bake(g,night)
}
export function cloud(night){
  const g=group()
  for(const [x,y,z,w] of [[0,0,0,1],[-.93,-.25,.2,.69],[.87,-.28,0,.78],[.22,-.29,.45,.94]]){
    oval(g,night?0x9896ee:0xf3fcff,x,y,z,w,w*.91,w,14)
  }
  return bake(g,night)
}
export function balloon(night){
  const g=group()
  each(12,(i,a)=>oval(g,i%2?0xfff5cb:red,.35*Math.sin(a),0,.35*Math.cos(a),.211,.637,.21,14))
  cyl(g,trim,0,-.88,0,.14,.216,.173)
  for(const s of [-1,1])rod(g,wood,xyz(s*.15,-.83,0),xyz(s*.29,-.33,0),.013)
  return bake(g,night)
}
