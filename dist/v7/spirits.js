// The animals use local +Z as their nose and +Y as their back. Small parts
// are lofted into a single indexed mesh per moving piece, not scene objects.
import * as T from '../three.min.js'

const {PI,sin,cos,pow,abs}=Math,turn=PI*2
const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const rgb=c=>typeof c==='number'?new T.Color(c):c
const mix=(a,b,u)=>rgb(a).clone().lerp(rgb(b),u)
const smooth=T.MathUtils.smoothstep
const gold=0xffb32b,ivory=0xfff3c7,shadow=0x321a39,bronze=0xd56720
const indigo=0x164991,lagoon=0x049fae,aqua=0x56ffe5,navy=0x123665
const ruby=0xc81552,peach=0xff6c48,rose=0xfa4a81
const white=0xfffcf3,slate=0x283852

class Form {
  constructor(){this.p=[];this.c=[];this.i=[]}
  grid(rows,cols,loop,point){
    const start=this.p.length/3
    for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
      const [x,y,z,c]=point(i/(rows-1),j/(loop?cols:cols-1),i,j)
      const {r,g,b}=rgb(c)
      this.p.push(x,y,z);this.c.push(r,g,b)
      if(i>0&&(loop||j<cols-1)){
        const a=start+(i-1)*cols+j,n=start+(i-1)*cols+(j+1)%cols
        this.i.push(a,n,a+cols,a+cols,n,n+cols)
      }
    }
  }
  oval(x,y,z,rx,ry,rz,c,n=12){
    this.grid(Math.ceil(n*.66),n,true,(u,v)=>{
      const a=PI*(u-.5),m=cos(a)
      return [x+rx*m*cos(v*turn),y+ry*m*sin(v*turn),z+rz*sin(a),c]
    })
  }
  // A tapered, gently curved shaft with a parallel-transported cross section.
  sweep(points,radii,colors,n=7,detail=3,flat=1){
    const path=new T.CatmullRomCurve3(points.map(p=>vec(...p)))
    const count=(points.length-1)*detail
    let axis=vec(0,1,0),cross,origin,r,tint
    this.grid(count+1,n,true,(u,v,i,j)=>{
      if(!j){
        const dir=path.getTangent(u)
        if(abs(axis.dot(dir))>.98)axis=abs(dir.x)<.9?vec(1):vec(0,0,1)
        axis.addScaledVector(dir,-axis.dot(dir)).normalize()
        cross=vec().crossVectors(dir,axis)
        const k=Math.min(points.length-2,Math.floor(i/detail))
        r=Math.max(.0003,T.MathUtils.lerp(radii[k],radii[k+1],i/detail-k))
        tint=Array.isArray(colors)?mix(colors[k],colors[k+1],i/detail-k):colors
        origin=path.getPoint(u)
      }
      const p=origin.clone().addScaledVector(axis,r*flat*cos(v*turn)).addScaledVector(cross,r*sin(v*turn))
      return [p.x,p.y,p.z,tint]
    })
  }
  // Feather fan, including a raised quill and asymmetric vanes.
  feather(a,b,width,arc,hues,ornament=false){
    const dx=b[0]-a[0],dz=b[2]-a[2],d=Math.max(.0001,Math.hypot(dx,dz))
    this.grid(ornament?9:5,ornament?7:3,false,(u,v)=>{
      const t=2*v-1,f=sin(u*PI)
      const side=t*width*pow(f,.68)*(1.26-.36*u)
      const col=u<.6?mix(hues[0],hues[1],u/.6):mix(hues[1],hues[2],(u-.6)/.4)
      if(ornament&&v===.5)col.lerp(rgb(ivory),.45)
      if(v===1||v===0)col.multiplyScalar(.73)
      return [a[0]+u*dx-side*dz/d,a[1]+(b[1]-a[1])*u+arc*f+width*(.32-.46*abs(t))*f,
        a[2]+u*dz+side*dx/d,col]
    })
  }
  finish(){
    const g=new T.BufferGeometry()
    g.setIndex(this.i)
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.c,3))
    g.computeVertexNormals()
    return g
  }
}

function dragonMask(){
  const g=new Form(),whiskers=[]
  // Cloud brows, rounded jaw, white cheek ruffs and split beard.
  g.oval(0,.015,0,.235,.215,.255,lagoon,20)
  g.oval(0,-.094,.08,.184,.125,.205,0xcffff3)
  g.oval(0,.022,.194,.144,.118,.215,0x26d6cf,16)
  g.oval(0,-.092,.239,.143,.065,.194,0x702537)
  g.oval(0,-.127,.243,.135,.046,.176,0xe2ffef)
  g.oval(0,-.051,.285,.159,.035,.163,gold)
  g.oval(0,.006,.356,.158,.079,.124,0x107884,16)
  g.oval(0,.113,.244,.071,.032,.067,gold)
  g.oval(0,.141,.235,.045,.033,.05,rose)
  for(const s of [-1,1]){
    const tuft=(path,r,c,n=8,detail=3,flat=1)=>g.sweep(path.map(([x,y,z])=>[s*x,y,z]),r,c,n,detail,flat)
    // Amber stag horns, long prongs and two fine branches on each side.
    tuft([[.106,.105,-.09],[.141,.225,-.105],[.215,.351,-.2],[.28,.414,-.343],[.316,.522,-.446]],
      [.053,.043,.031,.017,0],[bronze,gold,gold,0xffd85b,ivory],10)
    tuft([[.15,.231,-.12],[.135,.375,-.165],[.145,.484,-.235]],[.028,.017,0],[bronze,gold,ivory])
    tuft([[.22,.349,-.212],[.316,.371,-.189],[.384,.419,-.227]],[.022,.013,0],[bronze,gold,ivory])
    tuft([[.18,.044,-.09],[.278,.144,-.158],[.351,.171,-.27]],[.023,.059,0],[navy,aqua,ivory],8,3,.62)
    // Eyes have a dark limbus, amber irises and pin highlights at the front.
    g.oval(s*.158,.051,.146,.075,.083,.071,navy,14)
    g.oval(s*.164,.052,.162,.069,.067,.064,white,14)
    g.oval(s*.181,.05,.192,.049,.059,.046,0xff9b18,14)
    g.oval(s*.19,.05,.212,.036,.054,.032,shadow,14)
    g.oval(s*.196,.075,.237,.014,.015,.012,white,9)
    g.oval(s*.078,.034,.448,.032,.022,.014,navy)
    tuft([[.046,.115,.225],[.147,.136,.187],[.247,.175,.077],[.287,.23,-.035]],
      [.01,.043,.027,0],[gold,ivory,ivory,aqua])
    tuft([[.061,.135,.22],[.17,.17,.144],[.223,.232,.028],[.165,.249,-.023]],
      [.002,.022,.014,0],[bronze,gold,gold,ivory])
    // Sweep the mane back in overlapping wave-shaped locks.
    for(let j=0;j<9;j++){
      const a=.16+j*.335,x=sin(a),y=cos(a),len=.37+.13*cos(j*3)
      tuft([[.127*x,.145*y,-.01],[.255*x,.243*y,-.122],
        [.31*x,.335*y+.034,-.245],[.34*x,.351*y+.093,-len-.12]],
        [.05,.084,.057,0],j%2?[navy,indigo,lagoon,aqua]:[navy,lagoon,aqua,ivory],7,2)
    }
    for(let j=0;j<4;j++){
      const y=.067-j*.05
      tuft([[.157,y,.091],[.228,y-.028,.078],[.316,y+.009,-.046],[.363,y+.079,-.125]],
        [.024,.044,.027,0],[lagoon,0xbfffe9,ivory,white],7,2)
    }
    tuft([[.044,-.141,.276],[.057,-.24,.25],[.068,-.307,.13],[.03,-.349,.052]],
      [.018,.042,.025,0],[0xffd157,ivory,aqua,lagoon])
    const start=g.p.length/3
    tuft([[.029,.035,.372],[.195,.022,.434],[.312,-.037,.49],[.456,.006,.456],
      [.54,.09,.275],[.557,.083,.06],[.587,.037,-.085],[.71,.053,-.214]],
      [.015,.015,.012,.011,.01,.009,.007,0],[gold,ivory,gold,ivory,gold,ivory,gold,ivory],6,4)
    whiskers.push({start,end:g.p.length/3,s})
    tuft([[.124,-.062,.338],[.129,-.115,.356],[.124,-.167,.364]],[.022,.012,0],ivory)
  }
  const geometry=g.finish(),position=geometry.attributes.position
  // Delay the tip of each whisker in a travelling wave while its root stays
  // fixed to the muzzle. Only the two changed strips need an upload.
  position.setUsage(T.DynamicDrawUsage)
  for(const strip of whiskers)strip.rest=position.array.slice(3*strip.start,3*strip.end)
  return {geometry,flow(t){
    position.clearUpdateRanges()
    for(const {start,end,s,rest} of whiskers){
      for(let i=start;i<end;i+=6){
        const u=(i-start)/(end-start-6),a=6*t-6.5*u+.76*s
        const dx=.048*sin(a)*u*u,dy=.084*cos(a)*u*u
        for(let j=0;j<6;j++){
          const k=i+j-start
          position.setXY(i+j,rest[k*3]+s*dx,rest[k*3+1]+dy)
        }
      }
      position.addUpdateRange(3*start,3*(end-start))
    }
    position.needsUpdate=true
  }}
}

function bird(phoenix){
  const g=new Form()
  const feather=phoenix?peach:white,neck=phoenix?gold:slate
  const r=phoenix?.194:.137
  g.oval(0,0,-.01,r,r*.91,.39,feather,16)
  if(phoenix){
    g.oval(0,-.055,.048,.165,.154,.27,gold,14)
    g.sweep([[0,.01,.18],[0,.107,.305],[0,.215,.406],[0,.274,.523]],
      [.183,.143,.096,.078],[peach,gold,gold,ivory],14,4)
  }else{
    // A flying crane extends its neck and trails its legs behind it.
    g.sweep([[0,0,.18],[0,.013,.38],[0,.038,.64],[0,.062,.825]],
      [.115,.064,.04,.046],[white,slate,slate,slate],10,3)
    for(const s of [-1,1]){
      g.sweep([[.04*s,-.039,-.21],[.048*s,-.078,-.45],[.053*s,-.081,-.97],[.089*s,-.086,-1.1]],
        [.036,.014,.009,0],slate,6,2)
      g.sweep([[.028*s,.068,.28],[.025*s,.083,.477],[.024*s,.092,.81]],[.028,.021,.016],white,6,2)
    }
  }
  const z=phoenix?.503:.85,y=phoenix?.272:.06,h=phoenix?.112:.079
  g.oval(0,y,z,h,h*.95,h*1.32,feather,14)
  g.oval(0,y+h*.76,z+.003,h*.81,h*.36,h*.85,phoenix?ruby:0xe62333)
  g.sweep([[0,y,z+.083],[0,y,z+.157],[0,y-(phoenix?.064:.01),z+(phoenix?.231:.281)]],
    [h*.61,h*.35,0],phoenix?[bronze,gold,0xffdc78]:[slate,bronze,gold],9,3)
  for(const s of [-1,1]){
    g.oval(s*h*(phoenix?.78:.89),y+.006,z+h*(phoenix?.63:.42),h*.254,h*.249,h*.293,shadow,9)
    g.oval(s*h*(phoenix?.909:1.04),y+.015,z+h*(phoenix?.797:.54),h*.103,h*.091,h*.12,white,7)
    if(phoenix){
      for(let j=0;j<3;j++){
        const x=.068+j*.054
        g.sweep([[.024*s,y+.043,z],[.083*s,y+.13,z-.044],
          [x*s,y+.169+j*.046,z-.173],[x*1.25*s,y+.15+j*.036,z-.3-j*.051]],
          [.016,.038,.028,0],[gold,ruby,rose,gold],7,3)
        g.oval(s*x,y+.163+j*.046,z-.173,.018,.02,.024,ivory,8)
      }
      g.sweep([[s*.091,y,z+.071],[s*.116,y+.018,z],[s*.132,y+.081,z-.081]],
        [.002,.023,0],[ruby,ivory,gold])
      for(let j=0;j<5;j++){
        const x=.068+j*.018
        g.sweep([[s*x,.03,.165],[s*x*1.18,-.045,.033],[s*x*1.3,-.082,-.18-j*.042]],
          [.023,.04,0],[ivory,gold,peach],6,2)
      }
    }
    for(let j=0;j<5;j++){
      const w=(j+1)*.072
      g.feather([.038*s,.045,.04],[s*w,.017-j*.018,-.681+.049*j],.083,.06,
        phoenix?[ruby,rose,gold]:[white,white,0xdfdfdd],phoenix)
    }
  }
  return g.finish()
}

function pinion(phoenix){
  const g=new Form()
  const cover=phoenix?[ruby,rose,peach]:[0xd8dce0,white,0xfff5df]
  // Primaries open in a hand fan at the wrist. Secondaries run along the arm.
  for(let j=0;j<15;j++){
    const f=j/14
    const x=.42+.885*sin(f*1.61),z=-.62+.83*pow(f,1.76)
    const start=[.093+.55*f,.009,.073+.21*f]
    const tip=[x,.108+.081*sin(f*2.93),z]
    g.feather(start,tip,.082+.032*(1-f),.046,
      phoenix?[ruby,j%2?rose:peach,j%3?gold:0xffd585]:[slate,slate,0x182538],phoenix)
  }
  for(let row=0;row<2;row++){
    for(let j=0;j<12;j++){
      const f=j/11
      g.feather([.037+.448*f,.05+.033*row,.18+.088*f],
        [.227+.855*f-.113*row,.1+.068*row,-.417+.623*pow(f,1.19)+row*.135],
        .117-.022*row,.059,phoenix&&row?[peach,gold,ivory]:cover,phoenix)
    }
  }
  g.sweep([[.008,.009,.082],[.259,.102,.214],[.629,.146,.311],[.851,.167,.273],[1.219,.121,.193]],
    [.12,.121,.094,.056,.002],phoenix?[ruby,peach,gold,ivory,gold]:[white,white,white,white,slate],9,3,.72)
  return g.finish()
}

// Reflecting the normals alone leaves the opposite wing backlit on both sides.
function mirrorWing(original){
  const g=original.clone().scale(-1,1,1),index=g.index.array
  for(let i=0;i<index.length;i+=3){
    const a=index[i]
    index[i]=index[i+1]
    index[i+1]=a
  }
  return g
}

function serpent(){
  const g=new Form()
  const radius=u=>.124*(1-.93*pow(u,2.48))
  const circle=(u,a,r,c)=>[r*sin(a),r*cos(a),-3.85*u,c]
  g.grid(64,18,true,(u,v)=>{
    const a=v*turn
    return circle(u,a,radius(u),cos(a)<-.52?ivory:mix(indigo,lagoon,.5+.5*cos(a)))
  })
  // Scallops interleave halfway along the back, each ending in a gilded rim.
  for(let j=0;j<25;j++)for(let k=-4;k<=4;k++){
    const c=k%2?0x008da6:0x24c4b9
    g.grid(4,5,false,(f,v)=>{
      const a=(k+1.27*(v-.5))*.431
      const u=(j+(abs(k)%2)*.47+f*(1.1-.36*(2*v-1)**2))/27
      const r=radius(u)*(1+.129*f+.04*sin(v*PI))
      return circle(u,a,r,f===1?(j%4?0x70fbdf:gold):mix(navy,c,f*1.45))
    })
  }
  for(let i=0;i<21;i++){
    const u=i*.043,r=radius(u),z=-3.85*u
    g.sweep([[0,r*.85,z],[0,r*1.46,z-.05],[0,r*1.8,z-.102],[0,r*1.98,z-.18]],
      [r*.43,r*.39,r*.23,0],[bronze,gold,ivory,aqua],6,2,.61)
  }
  // Small arms and talons.
  for(const side of [-1,1])for(const z of [-.53,-2.26]){
    const s=side
    g.sweep([[.063*s,0,z],[.172*s,-.087,z-.089],[.214*s,-.197,z+.059],[.264*s,-.275,z+.072]],
      [.057,.051,.033,.043],[lagoon,indigo,lagoon,gold],8,3)
    for(let i=-1;i<=1;i++){
      g.sweep([[.262*s,-.271,z+.066],[(.285+.04*i)*s,-.3,z+.14],[(.291+.061*i)*s,-.367,z+.124]],
        [.022,.017,0],[gold,gold,ivory],5,2)
    }
    g.sweep([[.17*s,-.09,z-.071],[.194*s,-.09,z-.16],[.217*s,-.044,z-.203]],
      [.027,.034,.004],[bronze,gold,aqua],6,2)
  }
  for(let j=-3;j<=3;j++){
    const s=j/3
    g.sweep([[0,0,-3.34],[s*.108,.079,-3.482],[s*.227,.11,-3.649],[s*.293,.193,-3.854+.17*abs(s)]],
      [.028,.063,.034,0],j%2?[indigo,lagoon,aqua,ivory]:[lagoon,aqua,ivory,gold],7,3)
  }
  return g.finish()
}

function train(){
  const g=new Form()
  for(let j=-4;j<=4;j++){
    const s=j/4,reach=3.12-.81*abs(s)
    const shaft=(f,v,tint,raised)=>{
      const wave=sin(f*2*PI+.58*j)
      const scale=.027+.047*sin(f*PI)+.058*pow(Math.max(0,cos((f-.825)*16)),3)
      const x=s*(.069+.47*sin(PI*.7*f))+.056*wave
      const y=.022*cos(f*PI*3)+.32*s*s*f-.173*sin(PI*f)+.036*v*v
      const z=-.11-f*reach
      return [x+v*scale,y+raised,z,tint]
    }
    g.grid(36,9,false,(u,v)=>{
      const p=(2*v-1)*pow(sin(u*PI),.44)
      const tint=v===.5?ivory:abs(v-.5)>.38?gold:mix(j%2?ruby:0xc31660,peach,u)
      return shaft(u,p,tint,.029*(1-abs(p)))
    })
    for(const d of [1,-1]){
      g.grid(13,9,false,(u,v)=>{
        const a=u*2-1,b=v*2-1
        const dist=Math.hypot(a,b)
        const c=dist>.84?gold:dist>.62?ruby:dist>.45?ivory:dist>.29?0x3ad2c4:indigo
        return shaft(.823+a*.072,b*.425*Math.sqrt(Math.max(0,1-a*a)),c,d>0?.037:-.021)
      })
    }
  }
  return g.finish()
}

// Build a path-space skin once. A ribbon's normal and position share the
// same moving frame, including the roll as the creature banks into a turn.
function wind(mesh,kind){
  const g=mesh.geometry,{position:pos,normal:norm}=g.attributes
  const p=pos.array.slice(),n=norm.array.slice()
  pos.setUsage(T.DynamicDrawUsage);norm.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled=false
  const count=64,length=kind?3.27:3.85
  const frames=Array.from({length:count+1},()=>new T.Matrix4())
  const nodes=frames.map(()=>vec()),forward=vec(),right=vec(),up=vec()
  const slots=new Uint8Array(pos.count),fractions=new Float32Array(pos.count)
  for(let i=0;i<pos.count;i++){
    const u=T.MathUtils.clamp(-p[3*i+2]*count/length,0,count)
    slots[i]=Math.min(count-1,Math.floor(u));fractions[i]=u-slots[i]
  }
  return (head,t,lead,rise,fall,radius)=>{
    for(let i=0;i<=count;i++){
      const s=i/count,a=lead-s*(kind?2.06:2.77)
      const phase=a*2.52-t*2.18
      const radial=radius+(.11+.063*s)*sin(phase)
      const h=2.035+.237*sin(phase)+(kind?.18:0)+.14*cos(a)
      const expand=smooth(rise-.44*s,0,.56)
      nodes[i].set(radial*sin(a)*expand,h-.78*(1-expand)+fall*(1.8-.67*s),radial*cos(a)*.72*expand)
    }
    for(let i=0;i<=count;i++){
      forward.subVectors(nodes[Math.max(i-1,0)],nodes[Math.min(i+1,count)]).normalize()
      if(forward.lengthSq()<.001)forward.set(0,0,1)
      right.set(forward.z,0,-forward.x)
      if(right.lengthSq()<.001)right.set(1,0,0)
      const twist=kind?.53*smooth(i/count,.21,.87)*cos(t*3.7-i*.066):0
      right.normalize().applyAxisAngle(forward,.17*sin(lead-t*4-i*.061)+.082+twist)
      up.crossVectors(forward,right).normalize()
      frames[i].makeBasis(right,up,forward).setPosition(nodes[i])
    }
    head.position.copy(nodes[0])
    head.quaternion.setFromRotationMatrix(frames[0])
    for(let i=0;i<pos.count;i++){
      const j=slots[i],a=frames[j].elements,b=frames[j+1].elements
      const f=fractions[i],e=1-f,k=3*i
      for(let d=0;d<3;d++){
        const x=a[d]*e+b[d]*f,y=a[d+4]*e+b[d+4]*f,z=a[d+8]*e+b[d+8]*f
        pos.array[k+d]=x*p[k]+y*p[k+1]+a[d+12]*e+b[d+12]*f
        norm.array[k+d]=x*n[k]+y*n[k+1]+z*n[k+2]
      }
    }
    pos.needsUpdate=norm.needsUpdate=true
    return nodes
  }
}

function flock(parent,reduced){
  const birds=new T.Group()
  birds.name='丹顶鹤'
  parent.add(birds)
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  const count=5,wing=pinion(false)
  const batch=geo=>{
    const part=new T.InstancedMesh(geo,mat,count)
    part.instanceMatrix.setUsage(T.DynamicDrawUsage)
    part.frustumCulled=false
    birds.add(part)
    return part
  }
  const body=batch(bird(false)),port=batch(wing),starboard=batch(mirrorWing(wing))
  const pivot=new T.Object3D(),arm=new T.Object3D()
  pivot.add(arm)
  return time=>{
    const t=reduced?time*.92:time
    for(let i=0;i<count;i++){
      const lane=i===0?0:i%2===1?1:-1,rank=i<3?i:i-3
      const angle=(t+(i<3?-1.01-rank*.247:1.94+rank*.295))*.167
      const rx=28+lane*rank*2.65,rz=18+lane*rank*.977
      // The lead bird crosses the gate, then the whole flock circles the
      // surrounding peaks, keeping the path clear below.
      const flutter=4.5*t+.8*i+.85*sin(.57*t+i)
      const power=.14+.86*smooth(sin(t*.89+i*.34),-.72,.05)
      pivot.position.set(rx*sin(angle),5.26+lane*.27+.086*sin(flutter)+.74*sin(angle*2+i*.16),2+rz*cos(angle))
      pivot.rotation.set(-.046*cos(angle*2)-.027*sin(flutter),Math.atan2(rx*cos(angle),-rz*sin(angle)),-.16-.084*sin(angle*3),'YXZ')
      pivot.scale.setScalar(.502-rank*.066)
      pivot.updateMatrixWorld(true)
      body.setMatrixAt(i,pivot.matrixWorld)
      for(const wing of [port,starboard]){
        const s=wing===port?1:-1
        arm.rotation.set(.12*power*cos(flutter),s*.076,s*(.055+.73*power*sin(flutter)))
        pivot.updateMatrixWorld(true)
        wing.setMatrixAt(i,arm.matrixWorld)
      }
    }
    for(const part of birds.children)part.instanceMatrix.needsUpdate=true
  }
}

// Lit enamel with warm grazing highlights, independent of shadow-map quality.
function enamel(glow){
  return new T.ShaderMaterial({
    uniforms:{aura:{value:new T.Color(glow)}},side:T.DoubleSide,
    vertexShader:`
      attribute vec3 color;
      varying vec3 tint, eye, n, sun;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        tint=color;
        eye=-p.xyz;
        sun=mat3(viewMatrix)*normalize(vec3(-.44,.85,.36));
        n=normalMatrix*normal;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      uniform vec3 aura;
      varying vec3 tint, eye, n, sun;
      void main(){
        vec3 v=normalize(eye);
        vec3 norm=n*inversesqrt(max(.00001,dot(n,n)));
        norm*=sign(dot(norm,v));
        float light=.67+.48*max(0.,dot(norm,sun));
        float edge=pow(max(0.,1.-dot(norm,v)),3.);
        float gleam=pow(max(0.,dot(norm,normalize(sun+v))),32.);
        vec3 warm=vec3(1.,.86,.5);
        vec3 rgb=tint*light+warm*gleam*.28+aura*edge*.43;
        gl_FragColor=vec4(rgb,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
}

function embers(parent,kind,reduced){
  const count=reduced?18:81,wake=reduced?0:34
  const samples=new T.Float32BufferAttribute(new Float32Array((count+wake)*3),3)
  const phase=new T.Float32BufferAttribute(new Float32Array((count+wake)*2),2)
  for(let i=0;i<count;i++)phase.setXY(i,i/count,i*1.618%1)
  for(let i=0;i<wake;i++)phase.setXY(count+i,-1,i/wake)
  samples.setUsage(T.DynamicDrawUsage)
  const geom=new T.BufferGeometry()
  geom.setAttribute('position',samples);geom.setAttribute('phase',phase)
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{aura:{value:rgb(kind?0xff5e70:aqua)},clock:{value:0},gain:{value:0}},
    vertexShader:`
      uniform float clock, gain;
      attribute vec2 phase;
      varying float brightness,trail;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*p;
        float glint=.61+.39*cos(phase.y*132.+clock*5.);
        brightness=glint*gain;
        gl_PointSize=clamp((21.+phase.y*58.)*glint/max(.35,-p.z),1.,72.);
        trail=step(phase.x,-.5);
        if(trail>.5){
          brightness=(.21+.06*glint)*gain*(1.-phase.y*.58);
          gl_PointSize=clamp((540.-phase.y*200.)/max(.35,-p.z),1.,255.);
        }
      }`,
    fragmentShader:`
      uniform vec3 aura;
      varying float brightness,trail;
      void main(){
        vec2 q=abs(gl_PointCoord*2.-1.);
        float d=length(q);
        float core=1.-smoothstep(.0,.23,d);
        float flare=pow(1.-min(q.x,q.y),18.)*(1.-max(q.x,q.y));
        float halo=pow(max(0.,1.-d),3.);
        gl_FragColor=vec4(mix(aura,vec3(1.,.9,.64),core+flare*.3),brightness*(core+flare+.8*halo));
        if(trail>.5)gl_FragColor=vec4(aura,brightness*halo);
        #include <colorspace_fragment>
      }`
  })
  const sparks=new T.Points(geom,material)
  sparks.name=kind?'凤舞流霞':'苍龙星火'
  sparks.frustumCulled=false
  parent.add(sparks)
  return (clock,gain,lead,radius,path)=>{
    material.uniforms.gain.value=gain
    material.uniforms.clock.value=clock
    for(let i=0;i<count;i++){
      const u=(i/count+clock*.46)%1,h=phase.getY(i)
      const a=lead-3.92*u,r=radius*(.79+.53*h)
      samples.setXYZ(i,sin(a)*r,2.05+.39*cos(a*2.3)-u*(.26+1.22*h),cos(a)*r*.73)
    }
    // The same path driving the skin places the luminous wake just below it.
    for(let i=0;i<wake;i++){
      const p=path[Math.round((path.length-1)*i/(wake-1))]
      samples.setXYZ(i+count,p.x,p.y-.065,p.z)
    }
    samples.needsUpdate=true
  }
}

function seal(parent){
  const g=new Form()
  // Feather a coloured bed into the stone, so the fine inscription stays
  // visible on pale jade even in direct sunlight. RGBA shares the same draw.
  const bands=[
    [0,navy,0],[.34,indigo,.34],[.54,lagoon,.65],[.63,navy,.62],
    [.9,indigo,.65],[.98,lagoon,.63],[1.12,navy,.7],[1.2,lagoon,.5],[1.36,aqua,0]
  ]
  const opacity=[]
  g.grid(bands.length,80,true,(_,u,i)=>{
    const [r,tint,alpha]=bands[i]
    opacity.push(alpha)
    return [r*cos(u*turn),.019,r*sin(u*turn),tint]
  })
  // Spinning jade seal traced in concentric lines and a corona of petals.
  function arc(a0,end,r,width,c,steps=20,wave=0){
    g.grid(steps+1,2,false,(u,v)=>{
      const a=a0+(end-a0)*u,s=r+width*v+wave*sin(u*PI)
      return [s*cos(a),.021,s*sin(a),c]
    })
  }
  arc(0,turn,1.19,.009,white,96)
  arc(0,turn,.92,.018,ivory,96)
  arc(0,turn,.89,.008,white,96)
  arc(0,turn,.54,.012,white,80)
  for(let i=0;i<12;i++){
    const a=i*PI/6
    arc(a-.25,a+.25,.44,.013,0xffda84,12,.39)
    arc(a-.25,a+.25,.44,.009,ivory,12,.34)
    arc(a-.13,a+.13,.97,.02,gold,9)
    arc(a-.18,a+.18,1.03,.015,white,9)
    for(let j=-1;j<=1;j++)arc(a+j*.129-.051,a+j*.129+.051,1.08,.029,ivory,6)
    arc(a+.218,a+.297,.923,.025,gold,7,.204)
  }
  const geometry=g.finish()
  const colors=new T.Float32BufferAttribute(new Float32Array(geometry.attributes.position.count*4),4)
  for(let i=0;i<colors.count;i++){
    colors.setXYZW(i,g.c[3*i],g.c[3*i+1],g.c[3*i+2],opacity[i]??1)
  }
  geometry.setAttribute('color',colors)
  const glyph=new T.Mesh(geometry,new T.MeshBasicMaterial({
    side:T.DoubleSide,transparent:true,depthWrite:false,vertexColors:true
  }))
  glyph.material.forceSinglePass=true
  glyph.name='十二辰星盘'
  parent.add(glyph)
  return (angle,gain,radius)=>{
    glyph.rotation.y=angle
    glyph.material.opacity=gain
    glyph.scale.set(radius,1,radius)
  }
}

function spirit(parent,kind,reduced){
  const root=new T.Group(),head=new T.Group()
  root.name=kind?'凤凰':'青龙'
  parent.add(root)
  root.add(head)
  const material=enamel(kind?0xff7749:0x43efdc)
  const body=new T.Mesh(kind?train():serpent(),material)
  root.add(body)
  const pose=wind(body,kind)
  const mask=kind?null:dragonMask()
  head.add(new T.Mesh(kind?bird(true):mask.geometry,material))
  const wings=[]
  if(kind){
    const geometry=pinion(true)
    for(const side of [-1,1]){
      const wing=new T.Mesh(side>0?geometry:mirrorWing(geometry),material)
      head.add(wing)
      wings.push(wing)
    }
  }
  const dust=embers(root,kind,reduced)
  return (t,phase,duration,duo,gain)=>{
    root.visible=gain>.001
    if(!root.visible)return
    const rise=smooth(phase,0,.235),fall=smooth(phase,.77,1)
    const radius=duo?1.66:1.26
    // A shorter arc still brings each solo creature face-on to the player.
    const lead=reduced&&!duo?3.14:kind?2.46:5.62
    const angle=lead+t*(reduced?.62:turn*1.21/duration)
    const scale=rise*(1-fall)
    root.scale.setScalar(.08+.92*scale)
    root.position.y=(1-scale)*(1.16+2.72*fall)
    const path=pose(head,t,angle,rise,fall,radius)
    if(mask&&!reduced)mask.flow(t)
    for(let i=0;i<wings.length;i++){
      const s=i?1:-1,beat=(reduced?3.4:7.82)*t
      wings[i].rotation.set(.148*cos(beat),s*(.19+.12*cos(beat)),s*(.19+.59*sin(beat)),'YXZ')
    }
    dust(t,gain*scale,angle,radius,path)
  }
}

export function spirits(scene,reduced=false){
  const sky=new T.Group(),summon=new T.Group()
  sky.name='云上仙灵'
  scene.add(sky)
  const migrate=flock(sky,reduced)
  sky.add(summon)
  summon.name='龙凤共鸣'
  summon.visible=false
  let age=0,duration=0,mask=0,disposed=false
  // Complex summons never cost frames or draw calls until the player calls one.
  const dragon=spirit(summon,0,reduced),phoenix=spirit(summon,1,reduced)
  const sigil=seal(summon)
  function start(which,position){
    if(disposed)return
    age=0;mask=which;duration=which===3?5:3.72
    summon.position.copy(position)
    summon.visible=true
    animate()
  }
  function animate(){
    const phase=age/duration,gain=smooth(phase,0,.1)*(1-smooth(phase,.86,1))
    dragon(age,phase,duration,mask===3,mask&1?gain:0)
    phoenix(age,phase,duration,mask===3,mask&2?gain:0)
    sigil(reduced?0:age*.52,gain*(reduced?.54:.86),smooth(phase,0,.13)*(mask===3?1.42:1.01))
  }
  return {
    cast(index,position){start(index===1?2:1,position)},
    duo(position){start(3,position)},
    update(t,dt){
      if(disposed)return
      migrate(t)
      if(!summon.visible)return
      age+=dt
      if(age>=duration)summon.visible=false
      else animate()
    },
    dispose(){
      if(disposed)return
      disposed=true
      sky.removeFromParent()
      const resources=new Set()
      sky.traverse(o=>{
        if(o.material)resources.add(o.material)
        if(o.geometry)resources.add(o.geometry)
        if(o.isInstancedMesh)resources.add(o)
      })
      for(const item of resources)item.dispose()
    }
  }
}
