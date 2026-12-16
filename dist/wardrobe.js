import {pi,tau,group,box,oval,hoop,cyl,jewel,star,bake} from './studio.js'
const gold=0xffc331,light=0xffedac,dark=0x2d2341,cream=0xfff3ca,skin=0xffbc8d
export const outfits=[
  {title:'初始装扮',cost:0,color:'#388cff'},
  {title:'森林精灵',cost:5,color:'#12bd82'},
  {title:'星辰法师',cost:12,color:'#8657ef'},
  {title:'皇家骑士',cost:20,color:'#e94c64'},
  {title:'星际领航员',cost:30,color:'#37cce9'}
]
export function wardrobe(p){
  p.owned??=[0]
  p.look??=0
  return p
}
export function equip(p,index){
  wardrobe(p)
  const item=outfits[index]
  if(!item)return false
  if(!p.owned.includes(index)){
    if(p.stars<item.cost)return false
    p.stars-=item.cost
    p.owned.push(index)
  }
  p.look=index
  return true
}
export function hero(kid=0,index=0){
  const g=group(),hair=kid?0x43203e:0x702f18,boot=index===4?0xdaeeff:0x513053
  const tone=[kid?0x8954ec:0x1479ed,0x16b479,0x5434c4,0xe53754,0x428cf0][index]
  const accent=[kid?0xd59dff:0xff911d,0x91e926,0x9f88ff,0xffbf17,0x68fffa][index]
  for(const s of [-1,1]){
    const leg=group(g,s*.213,0,0)
    leg.rotation.y=s*.145
    cyl(leg,dark,0,.47,0,.155,.65,.178)
    box(leg,boot,0,.214,.067,.37,.34,.5,.114)
    box(leg,dark,0,.075,.076,.384,.116,.52,.044)
    cyl(leg,accent,0,.38,0,.20,.082)
    box(leg,gold,0,.316,.249,.126,.096,.038,.019)
    const arm=group(g,s*.375,1.22,0)
    arm.rotation.z=s*.34
    cyl(arm,tone,0,-.18,0,.157,.43,.178)
    oval(arm,index===3?gold:accent,0,-.04,0,.199,.19,.21)
    cyl(arm,light,0,-.393,0,.168,.087)
    oval(arm,index===4?cream:skin,0,-.518,.027,.147,.181,.149,14)
    oval(arm,index===4?cream:skin,-s*.089,-.496,.114,.071,.083,.061)
  }
  if(index!==4){
    const cape=cyl(g,tone,0,.986,-.305,.69,1.16,.275,24)
    cape.scale.z=.27
    cape.rotation.x=-.36
    const edge=cyl(g,accent,0,.436,-.514,.692,.085,.673,24)
    edge.scale.z=.272
    star(g,gold,0,.774,-.648,.16).rotation.y=pi
  }else box(g,dark,0,1.096,-.315,.79,.761,.42,.095)
  const torso=cyl(g,index===4?cream:tone,0,.987,0,.471,.772,.364,26)
  torso.scale.z*=.78
  const sash=cyl(g,boot,0,.828,0,.469,.137,.465,26)
  sash.scale.z*=.805
  box(g,gold,0,.83,.375,.22,.177,.072,.028)
  box(g,accent,0,.83,.421,.105,.085,.028)
  for(const y of [1.02,1.16])oval(g,gold,0,y,.316,.045)
  cyl(g,skin,0,1.408,0,.177,.32)
  hoop(g,accent,0,1.366,0,.338,.106)
  star(g,gold,.22,1.297,.357,.112)
  const head=group(g,0,2.043,0)
  if(kid)oval(head,hair,0,-.23,-.355,.842,.98,.52,28)
  oval(head,hair,0,.106,-.13,.82,.78,.726,34)
  oval(head,skin,0,0,.064,.768,.695,.68,42)
  for(const s of [-1,1]){
    oval(head,skin,.716*s,-.048,.061,.137,.179,.12)
    oval(head,0xff977b,.744*s,-.05,.163,.071,.087,.035)
    const eye=group(head,s*.282,-.027,.693)
    eye.rotation.y=s*.345
    oval(eye,dark,0,0,0,.093,.134,.043,20)
    oval(eye,0xb16d44,0,-.052,.028,.058,.052,.014)
    oval(eye,0xffffff,-.025,.054,.037,.034)
    oval(eye,0xffffff,.025,-.03,.042,.014)
    oval(eye,hair,0,.187,-.014,.109,.028,.022).rotation.z=-s*.121
    oval(eye,0xff8f83,s*.143,-.149,-.045,.106,.043,.025).rotation.y=s*.31
    if(kid)box(eye,dark,s*.096,.081,.001,.075,.023,.031).rotation.z=s*.49
    const side=oval(head,hair,.661*s,kid?.025:.169,.295,.126,kid?.548:.295,.195,18)
    side.rotation.z=s*.171
    if(kid){
      oval(head,hair,s*.722,-.32,-.156,.226,.641,.32,18).rotation.z=s*.18
      oval(head,accent,s*.77,-.54,.067,.121,.081,.117)
    }
  }
  oval(head,0x8e3542,0,-.237,.708,.125,.072,.02,20)
  oval(head,0xff7b7e,0,-.266,.722,.077,.032,.013)
  oval(head,skin,0,-.183,.713,.135,.026,.012)
  for(let i=-2;i<=2;i++){
    const b=oval(head,hair,i*.252,.432-.017*Math.abs(i),.54-.055*i*i,.222,.287+.044*Math.cos(i*2),.207,18)
    b.rotation.z=(i>0?.66:-.57)
  }
  if(index===0&&!kid){
    oval(head,0xe88022,0,.555,-.046,.833,.426,.753,26)
    hoop(head,0xffaf32,0,.512,-.043,.775,.079)
    for(const s of [-1,1]){
      const lens=group(head,s*.27,.56,.644)
      lens.rotation.y=s*.291
      oval(lens,0x175379,0,0,0,.233,.205,.086)
      hoop(lens,gold,0,0,.043,.208,.044,true)
      oval(lens,0x23ddee,0,0,.081,.167,.17,.067,16)
      oval(lens,0xe1ffff,-.056,.067,.146,.044,.058,.012)
    }
  }else if(index===0){
    hoop(head,tone,0,.476,0,.707,.056)
    star(head,gold,.587,.32,.552,.211).rotation.z=-.26
    star(head,0xffebc0,.436,.185,.642,.083)
  }else if(index===1){
    oval(head,0x158956,0,.572,-.12,.864,.42,.757,24)
    hoop(head,0x8bd932,0,.56,0,.767,.069)
    for(const s of [-1,1]){
      oval(head,0x7bd92b,s*.17,1.05,0,.143,.28,.114).rotation.z=-s*.78
      jewel(head,gold,s*.78,-.2,.28,.07,.136)
    }
    star(head,light,0,.608,.686,.178)
  }else if(index===2){
    cyl(head,tone,0,.545,0,1.013,.142,.933,28)
    cyl(head,tone,0,1.004,0,.676,.896,.085,26)
    cyl(head,accent,0,.718,0,.632,.161,.50,26)
    star(head,gold,0,1.531,0,.16)
    star(head,gold,0,.706,.59,.173)
  }else if(index===3){
    cyl(head,gold,0,.688,0,.523,.203,.566)
    hoop(head,light,0,.587,0,.525,.045)
    for(let i=0;i<8;i++){
      const c=group(head)
      c.rotation.y=i*pi/4
      jewel(c,gold,0,.843,.53,.209,.278)
      jewel(c,i%2?0x52e6ff:redStone,0,.821,.678,.081,.129)
      oval(c,gold,0,1.11,.531,.063)
    }
  }else{
    for(const s of [-1,1]){
      const h=group(head,.738*s,.042,0)
      h.rotation.z=pi/2
      cyl(h,cream,0,0,0,.351,.244)
      cyl(h,accent,0,-s*.127,0,.257,.061)
    }
    oval(head,cream,0,.551,0,.814,.41,.762,22)
    hoop(head,tone,0,.544,0,.767,.064)
    star(head,accent,0,.61,.762,.16)
    cyl(head,boot,.561,.861,-.11,.034,.472)
    oval(head,accent,.561,1.113,-.11,.104)
  }
  return bake(g)
}
const redStone=0xfd4176
export function hall(night=false){
  const g=group()
  const stone=night?0x64549b:0xf5c88e,azure=night?0x6e44cb:0x185cbd
  cyl(g,0xbf8056,0,-.425,0,10,.28,10,48)
  cyl(g,azure,0,-.265,0,5,.08,5,48)
  for(const r of [4.6,4.78,2.94])hoop(g,gold,0,-.23,0,r,.037)
  for(let i=0;i<16;i++){
    const t=group(g)
    t.rotation.y=i*pi/8
    star(t,light,0,-.213,3.81,.208).rotation.x=-pi/2
    box(t,stone,0,3.862,-8.3,3.38,8.58,.311)
    box(t,azure,0,.466,-7.971,3.31,1.53,.19)
    for(const y of [.04,1.29,6.72,7.43])box(t,gold,0,y,-7.92,3.28,.141,.27)
    cyl(t,cream,-1.552,3.42,-7.825,.217,7.42)
    for(const y of [.112,1.24,6.71])cyl(t,gold,-1.552,y,-7.825,.303,.224)
    if(i%2===0){
      const frame=night?0x5839bf:0x46bdfa
      box(t,cream,0,3.28,-8,2.13,3.756,.31)
      oval(t,cream,0,5.10,-8,1.06,1.114,.214,24)
      box(t,frame,0,3.37,-7.8,1.796,3.46,.257)
      oval(t,frame,0,5.08,-7.79,.90,.936,.16,24)
      box(t,light,0,3.651,-7.595,.092,4.24,.1)
      for(const y of [2.48,4.93])box(t,light,0,y,-7.582,1.862,.11,.1)
      jewel(t,0x91f6ff,0,3.64,-7.565,.407,.822)
      star(t,light,0,5.015,-7.438,.397)
    }else{
      box(t,azure,0,4.338,-7.878,1.695,4.036,.155)
      for(const s of [-1,1])box(t,gold,s*.77,4.33,-7.779,.068,4.016,.051)
      star(t,gold,0,4.309,-7.73,.559)
      box(t,gold,0,6.38,-7.742,2.15,.113,.18)
      cyl(t,trim,0,.568,-6.73,.32,1.62,.166)
      hoop(t,gold,0,1.5,-6.73,.367,.08)
      oval(t,light,0,1.94,-6.73,.272,.56,.272)
    }
  }
  cyl(g,azure,0,7.97,0,9,.28,9,40)
  cyl(g,0x693c87,0,-.155,0,1.938,.223,1.938,48)
  cyl(g,0xffedcc,0,-.042,0,1.803,.081,1.803,48)
  hoop(g,gold,0,-.082,0,1.85,.078)
  hoop(g,gold,0,-.005,0,1.58,.026)
  oval(g,0xcc906d,0,0,.011,.707,.017,.478)
  return bake(g,night)
}
const trim=0xaa653d
