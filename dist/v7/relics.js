// All carvings are lofted in millimetres, then batched as indexed meshes.
// +Z is the front of both objects. The fan's origin lies in the grip.
import * as T from '../three.min.js'

const {sin,cos,PI,abs,pow}=Math,TAU=2*PI
const point=(...v)=>new T.Vector3(...v)
const gilded=1,gem=2,plume=3,jade=4,script=5,crystal=6
const gold=0xffb736,pale=0xffe997,bronze=0xc36517,ivory=0xfff6d6
const blush=0xffa0a7,berry=0xa61143,ruby=0xf11a43,rose=0xff5783
const green=0x94d988,aqua=0x91efbb,ice=0xd2ffdb,patina=0x267956
const color=h=>typeof h==='number'?new T.Color(h):h
const blend=(a,b,f)=>color(a).clone().lerp(color(b),f)

class Relief{
  constructor(){this.p=[];this.c=[];this.i=[];this.st=[]}
  grid(rows,cols,wrap,finish,get){
    const base=this.p.length/3
    for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
      const u=i/(rows-1),v=j/(wrap?cols:cols-1)
      const [x,y,z,h,s=v,t=u]=get(u,v,i,j)
      const c=color(h)
      this.p.push(x*.001,y*.001,z*.001)
      this.c.push(c.r,c.g,c.b)
      this.st.push(s,t,finish)
      if(i&&(wrap||j<cols-1)){
        const a=base+(i-1)*cols+j,b=base+(i-1)*cols+(j+1)%cols
        this.i.push(a,b,a+cols,b,b+cols,a+cols)
      }
    }
  }
  oval(x,y,z,w,h,d,tint,kind,n=10){
    this.grid(Math.ceil(n*.655),n,true,kind,(u,v)=>{
      const a=(u-.5)*PI
      return [x+w*cos(a)*cos(TAU*v),y+h*cos(a)*sin(TAU*v),z+d*sin(a),tint]
    })
  }
  // Variable gauge wire with a transported cross-section, also used to lay
  // down the lion mane, sculpted feet and individual strands of silk.
  wire(path,width,tint,kind=gilded,n=5,steps=3){
    const curve=new T.CatmullRomCurve3(path.map(v=>point(...v)))
    const count=(path.length-1)*steps
    const axis=point(0,0,1),back=point(),p=point(),r=point(),dir=point()
    let thick
    this.grid(count+1,n,true,kind,(u,v,i,j)=>{
      if(!j){
        curve.getPoint(u,p);curve.getTangent(u,dir)
        if(abs(axis.dot(dir))>.98)axis.set(0,1,0)
        if(abs(axis.dot(dir))>.98)axis.set(1,0,0)
        axis.addScaledVector(dir,-axis.dot(dir)).normalize()
        back.crossVectors(dir,axis)
        const k=Math.min(path.length-2,Math.floor(i/steps))
        thick=typeof width==='number'?width:T.MathUtils.lerp(width[k],width[k+1],i/steps-k)
      }
      r.copy(p).addScaledVector(axis,thick*cos(v*TAU)).addScaledVector(back,thick*sin(v*TAU))
      return [r.x,r.y,r.z,tint]
    })
  }
  lathe(profile,n=14){
    this.grid(profile.length,n,true,gilded,(u,v,i)=>{
      const [y,r,h]=profile[i]
      return [r*sin(v*TAU),y,r*cos(v*TAU),h]
    })
  }
  finish(group,name,material){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
    g.setAttribute('dye',new T.Float32BufferAttribute(this.c,3))
    g.setAttribute('stitch',new T.Float32BufferAttribute(this.st,3))
    g.setIndex(this.i)
    g.computeVertexNormals()
    const mesh=new T.Mesh(g,material)
    mesh.name=name
    group.add(mesh)
    return mesh
  }
}

function lacquer(clock,translucent=false){
  const shader=new T.ShaderMaterial({
    uniforms:{clock},side:T.DoubleSide,transparent:translucent,
    vertexShader:`
      attribute vec3 dye,stitch;
      varying vec3 pigment,uvf,eye,n,xyz;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        pigment=dye;
        uvf=stitch;
        eye=-p.xyz;
        xyz=position;
        n=normalMatrix*normal;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      uniform float clock;
      varying vec3 pigment,uvf,eye,n,xyz;
      void main(){
        vec3 v=normalize(eye),N=n*inversesqrt(max(dot(n,n),.000001));
        N*=sign(dot(N,v));
        vec3 L=normalize(vec3(-.46,.65,.55));
        vec3 H=normalize(v+L);
        float light=clamp(dot(L,N),0.,1.);
        float edge=pow(max(0.,1.-abs(dot(N,v))),2.4);
        float shine=max(0.,dot(N,H));
        float pulse=.5+.5*sin(2.5*clock+xyz.y*45.);
        vec3 honey=vec3(1.,.73,.31),milk=vec3(.75,1.,.84);
        vec3 c=pigment*(.51+.65*light);
        float alpha=1.;
        if(uvf.z<.5){
          c+=.095*edge+.12*pow(shine,8.);
        }else if(uvf.z<1.5){
          // Brushed gold with a narrow moving white glint over the warm body.
          float band=.5+.5*cos(12.*N.y+2.*N.x+.7*sin(clock));
          c*=.67+band*.39+light*.32;
          c+=honey*(pow(band,9.)*.53+pow(shine,19.)+.47*edge);
          c+=vec3(.84,.78,.62)*pow(shine,64.);
        }else if(uvf.z<2.5){
          c+=vec3(.95,.3,.15)*(.23*edge+.14*smoothstep(.4,1.,-N.y));
          c+=vec3(1.,.96,.85)*(pow(shine,28.)+.66*pow(shine,89.));
        }else if(uvf.z<3.5){
          float a=abs(uvf.x);
          float lash=uvf.y*36.-a*(4.-1.72*a);
          // Fade fine barbs when the fan occupies only a few pixels.
          float grain=(1.-smoothstep(.2,.85,fwidth(lash)))*cos(lash*6.2832);
          float rim=smoothstep(.868,.976,a);
          float ridge=1.-smoothstep(.016,.094,a);
          float flit=pow(.5+.5*cos(clock*2.1-uvf.y*9.+xyz.x*18.),10.);
          c=c*(.89+.12*grain)+vec3(.098,.022,.016);
          c*=.84+.16*smoothstep(.18,.74,uvf.y);
          c=mix(c,honey*(.84+.56*flit),max(rim,ridge*.67));
          c+=vec3(.20,.14,.085)*(pow(shine,5.)+flit);
        }else{
          float veins=sin(dot(xyz,vec3(173.,231.,55.))+sin(xyz.y*352.));
          c*=.97+.05*veins;
          c+=milk*(.29*edge+.28*pow(shine,18.));
          if(uvf.z>5.5){
            // Backlit mineral, luminous where the light catches the bevel.
            c+=milk*(.32+.17*pulse)*uvf.x;
            float corner=smoothstep(.066,.071,min(abs(xyz.x),abs(xyz.z)));
            float top=smoothstep(.073,.078,abs(xyz.y+.0385)*2.);
            c+=vec3(.55,1.,.94)*max(corner,top)*.23;
            alpha=.75+.21*uvf.x;
          }else if(uvf.z>4.5){
            c+=milk*(.063+.24*pow(.5+.5*cos(uvf.y*6.28-clock*3.),5.));
          }else{
            // Darker pockets beneath the paws, chin and tight mane curls.
            float toe=smoothstep(.002,.013,xyz.y);
            float cheek=(1.-smoothstep(.034,.058,xyz.y))*smoothstep(.022,.034,xyz.z);
            float shade=1.-.22*cheek-.25*(1.-toe);
            c*=mix(1.,shade,smoothstep(.001,.004,xyz.y));
          }
        }
        gl_FragColor=vec4(c,alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  if(translucent)shader.side=T.FrontSide
  return shader
}

// Folded, overlapping vanes with a raised rachis. Every feather is hand
// edged in gold, with the pale inner tier set just in front of the long one.
function feather(g,angle,reach,width,depth,inner,index){
  const a=sin(angle),b=cos(angle),curl=angle*8
  const tint=index%2?0xff5576:0xff7794
  g.grid(15,9,false,plume,(u,v,i,j)=>{
    const across=2*v-1
    const bow=sin(PI*u)
    const half=width*pow(bow,.69)*(.71+.49*u)
    const notch=(i===9||i===11)&&abs(across)>.9?.86:1
    const x=across*half*notch+curl*bow
    const y=15+u*(reach-15)-4*abs(across)*bow
    const z=depth+bow*(7-4.6*abs(across))+across*3*bow-6*u*u
    let c=blend(inner?bronze:berry,inner?blush:tint,T.MathUtils.smoothstep(u,.08,.63))
    if(u>.57)c.lerp(color(inner?ivory:0xffd3be),T.MathUtils.smoothstep(u,.59,.97))
    if(u>.91)c.lerp(color(pale),.75)
    return [x*b+y*a,45+y*b-x*a,z,c,across,u]
  })
}

function fan(g){
  // Ebony handle with ferrules, binding and lotus pommel.
  g.lathe([
    [-121,0,bronze],[-119,5,bronze],[-113,8,gold],[-107,8,pale],
    [-105,6,bronze],[-103,9,gold],[-99,9,gold],[-96,7,bronze],
    [-94,7,0x553227],[32,8,0x40212a],[34,9,bronze],[37,10,pale],
    [39,9,bronze],[45,14,gold],[48,15,pale],[52,12,bronze],[54,0,gold]
  ],16)
  for(let i=0;i<6;i++){
    const y=-91+i*21
    g.lathe([[y,7,gold],[y+1,8,pale],[y+2,7,gold]])
  }
  for(let i=-6;i<=6;i++)feather(g,i*.19,275-2.28*i*i,28-abs(i)*.69,abs(i)*.54,false,i)
  for(let i=-4;i<=4;i++)feather(g,i*.257,175-2*i*i,23,10+abs(i)*.7,true,i)
  // Dark cloisonné insets inside the lowest gold fretwork.
  g.grid(5,30,false,0,(u,v)=>{
    const a=2.42*(v-.5),r=(.18+.82*u)*(88-27*abs(a)+6*cos(19*a))
    return [r*sin(a),48+r*cos(a),17.5-.8*u,blend(0x260d2e,0x5e1c33,1-u)]
  })
  // A mirrored openwork gallery, its lobes terminating in pearl drops.
  for(const side of [-1,1]){
    const line=(path,r,c=gold,n=6)=>g.wire(path.map(([x,y,z])=>[x*side,y,z]),r,c,gilded,n)
    line([[4,43,4],[48,60,6],[109,82,5],[144,110,6]],[5,4,3,1],gold)
    for(let k=0;k<4;k++){
      const a=.302+k*.278,reach=102-k*8
      const local=(x,y,z)=>[(x*cos(a)+y*sin(a))*side,48+y*cos(a)-x*sin(a),z]
      const lobe=(v,r,c)=>g.wire(v.map(x=>local(...x)),r,c,gilded,5,3)
      lobe([[0,0,14],[-6,26,18],[-13,58,20],[-10,reach*.83,21],[0,reach,18],
        [11,reach*.85,19],[12,reach*.65,20],[5,reach*.48,19],[0,reach*.61,19],[4,reach*.69,19]],
        [3,3,2.1,2.6,1.9,2.6,2,2.2,2,1.1],gold)
      lobe([[-2,11,14],[5,32,19],[-4,51,20],[-6,reach*.8,20],[0,reach+4,19]],
        [2.1,2,1,1.3,.2],pale)
      const [x,y,z]=local(0,reach+1,19)
      g.oval(x,y,z,3.4,3.4,3.4,pale,gilded,7)
      const [bx,by,bz]=local(2,reach*.69,19)
      g.oval(bx,by,bz+1.5,3.7,5.1,3.6,k%2?ruby:0x1bc8ba,gem,8)
      // Gold ribs visible behind the fan when the player turns.
      lobe([[0,1,-4],[0,53,-5],[0,109,-4],[0,135,-1]],[2.6,2.4,1.6,.3],gold)
    }
    line([[0,43,12],[26,59,20],[60,76,23],[88,86,19],[109,99,18]],[4,3.8,3,2.5,.4],gold)
    line([[6,44,17],[28,48,20],[61,64,18],[83,71,18],[99,85,16]],[3.1,3.6,3.7,3.2,.5],gold)
    line([[6,49,15],[24,75,23],[37,99,23],[37,121,23],[28,139,22]],
        [2.1,2,1.7,1.5,.5],pale)
    line([[4,47,14],[15,61,19],[24,87,20],[17,119,20],[0,144,18]],[5,5,4.5,3,1],pale)
  }
  for(const face of [-1,1]){
    const z=face===1?23:-10
    g.oval(0,91,z,20,32,6,bronze,gilded,12)
    g.oval(0,92,z+3*face,19,30,6,gold,gilded,14)
    g.oval(0,93,z+5*face,15,24,8,ruby,gem,16)
    g.oval(-6,103,z+12*face,3,5,1.5,ivory,gem,8)
    for(const side of [-1,1])for(let j=0;j<6;j++){
      const a=.5+j*.45
      g.oval(side*18*sin(a),92+29*cos(a),z+8*face,2.2,2.2,2.2,pale,gilded,6)
    }
  }
}

function silk(g){
  // A swivelling chain and a small bundle of separately tapered fibres.
  for(let i=0;i<5;i++)g.oval(0,-2-i*6,0,2.5,3.5,2.5,i%2?bronze:gold,gilded,8)
  g.oval(0,-32,0,4,5,4,ruby,gem)
  g.lathe([[-45,5,bronze],[-42,6,gold],[-40,4,pale],[-36,2,bronze]])
  for(let i=0;i<15;i++){
    const a=i/15*TAU,d=10+2*sin(i*3.16)
    g.wire([[3*cos(a),-43,3*sin(a)],[6*cos(a),-57,6*sin(a)],[9*cos(a),-88,8*sin(a)],
      [d*cos(a),-118+3*sin(a*3),d*sin(a)]],[1.3,2,2.5,1.8],i%3?0xe31960:rose,0,4,2)
  }
}

// A rectangular lapidary profile swept through four eased corners. Each
// row carries its own translucency so the thick chamfers can catch light.
function block(g){
  const profile=[
    [-80,0,green,.44],[-80,65,green,.37],[-79,71,aqua,.76],
    [-76,74,ice,1],[-73,75,aqua,.85],[-68,75,green,.24],
    [-9,75,green,.24],[-4,75,aqua,.79],[-1,74,ice,1],[2,70,aqua,.73],
    [3,63,green,.48],[3,0,patina,.19]
  ]
  g.grid(profile.length,40,true,crystal,(u,v,i,j)=>{
    const [y,r,c,a]=profile[i],k=j%10
    const cr=Math.min(6,r),angle=Math.min(5,k)*PI/10
    let x=r-cr+cr*sin(angle),z=r-cr+cr*cos(angle)
    if(k>5)z*=[.94,.76,-.76,-.94][k-6]
    const turn=Math.floor(j/10)*PI/2
    return [x*cos(turn)+z*sin(turn),y,z*cos(turn)-x*sin(turn),c,Math.max(a,k<=5?.76:.13)]
  })
}

function intaglio(g){
  // A cloudy inclusion conceals the far inscription through the thickest
  // part of the stone. The corners and outer bevel remain translucent.
  g.grid(4,4,true,jade,(u,v,i)=>{
    const [y,r]=[[-78,0],[-78,68],[0,68],[0,0]][i]
    return [v<.5?r:-r,y,v===0||v===.75?r:-r,0x89c582]
  })
  for(let side=0;side<4;side++){
    const a=side*PI/2
    const map=(x,y,z)=>[x*cos(a)+z*sin(a),y-38,z*cos(a)-x*sin(a)]
    // The low, recessed plaque separates the fine relief from the jade body.
    const edge=[[0,0,76,0x429465],[47,24,76,0x4a9966],[51,27,75.95,0x276448],
      [55,29,77,green],[58,31,76.2,aqua],[61,33,74,green]]
    g.grid(edge.length,24,true,jade,(u,v,i,j)=>{
      const [w,h,z,c]=edge[i],k=Math.floor(j/6),t=j%6*PI/10+k*PI/2
      const r=Math.min(9,h),x=(k<2?1:-1)*(w-r)+r*sin(t),y=(k===0||k===3?1:-1)*(h-r)+r*cos(t)
      return [...map(x,y,z),c]
    })
    for(const s of [-1,1]){
      const cut=(path,c,r,finish=script)=>{
        g.wire(path.map(([x,y])=>map(x*s,y,77.1)),r,c,finish,5,2)
      }
      cut([[1,-11],[5,-4],[6,9],[10,17],[21,20],[28,15],[25,9],[18,10],[16,14]],
        aqua,[2,2.4,2.6,2.5,2.9,2.8,2.7,2,1])
      cut([[3,-16],[14,-19],[23,-12],[18,-7],[12,-10],[17,-13]],
        green,[2.3,2.6,2.7,2.5,1.7,.6])
      cut([[14,-3],[22,2],[33,1],[39,7],[36,13],[32,8]],
        green,[1,2.5,2,2.6,2.7,1.1])
      cut([[24,-18],[30,-11],[40,-14],[39,-8],[34,-6],[29,-5]],
        aqua,[1.2,2.8,2.9,2.7,2,1])
      cut([[30,18],[42,18],[46,7],[45,-13],[39,-20],[33,-17]],
        green,[1,2.3,2.2,2.3,2,1.2],jade)
      g.oval(...map(s*16,4,78),2.9,2.7,2.9,ice,jade,7)
    }
  }
  // Recessed seal mark on the underside is visible when the seal rises.
  for(const s of [-1,1]){
    const line=path=>g.wire(path.map(([x,z])=>[s*x,-80.2,s*z]),1.9,green,jade,5,1)
    line([[0,-51],[51,-51],[51,0],[51,51],[0,51]])
    line([[-36,-38],[5,-38],[5,-11],[35,-11],[35,-37],[20,-37]])
    line([[-35,-14],[-20,-14],[-20,-24]])
  }
}

function guardian(g){
  const celadon=0x7ccc80,cream=0xf1ffba,deep=0x185946
  const stone=(x,y,z,w,h,d,c,n)=>g.oval(x,y,z,w,h,d,c,jade,n)
  const ridge=(path,r,c=green,n=6)=>g.wire(path,r,c,jade,n,2)
  // Arched body, full haunches, proud chest and raised chin.
  stone(0,31,-9,24,23,42,celadon,15)
  stone(0,35,16,28,27,26,green,14)
  stone(0,51,38,27,23,26,green,16)
  stone(0,34,54,19,8,14,celadon,12)
  stone(0,37,61,17,6,10,deep,12)
  stone(0,33,64,14,3.2,7,green,12)
  stone(0,36,67,10,2.6,4.3,bronze,10)
  // A curled flame-shaped tail returning through the rear of the sculpture.
  ridge([[0,32,-37],[0,22,-54],[0,33,-64],[0,50,-62],
    [0,59,-51],[0,55,-42],[0,49,-49]],[10,7,6,6,7,6,3],celadon,9)
  for(let j=-2;j<=2;j++)ridge([[0,44,-61],[5*j,55,-57],[7*j,61,-49],[7*j,68+3*cos(j),-57]],
    [2.3,4.1,2.9,.3],j%2?green:ice)
  for(const s of [-1,1]){
    const tuft=(path,r,c=green,n=6)=>ridge(path.map(([x,y,z])=>[s*x,y,z]),r,c,n)
    // Rear hocks and crouched forelegs, each with three carved toes.
    stone(s*19,28,-31,14,20,19,celadon,11)
    for(const z of [-1,1]){
      const hind=z<0
      const foot=hind?-40:45
      tuft(hind?[[19,31,-33],[25,23,-21],[30,13,-42],[29,8,-42]]:
        [[19,33,17],[27,25,22],[28,12,34],[29,8,42]],
        [11,10,7.5,7],celadon,8)
      stone(s*29,8,foot,11,6,12,green,9)
      for(let j=-1;j<=1;j++)stone(s*(29+6*j),6.8,foot+7,3.7,4,6,green,7)
    }
    // The mane runs in small, nested volutes around the cheek and shoulder.
    for(let j=0;j<5;j++){
      const a=(j-2)*.61
      const y=45+20*sin(a),z=25+11*cos(a),x=23+7*cos(a)
      tuft([[x-7,y+2,z-11],[x,y+6,z-7],[x+3,y+6,z+1],[x+5,y,z+4],
        [x+4,y-5,z-1],[x+5,y-1,z-5],[x+4,y+1,z-2]],
        [4.5,4.5,4.2,4,3.5,2.8,1.2],j%2?aqua:green)
      tuft([[x,y+2,z-7],[x-2,y+6,z-18],[x-7,y+10,z-28]],[3,4,.3],j%2?green:ice)
    }
    tuft([[12,60,35],[22,67,31],[33,73,26],[35,80,20]],[9,8,5.5,.4],green,8)
    tuft([[17,62,39],[24,68,37],[30,73,30]],[3.8,3.1,.3],patina)
    // Small golden eyes beneath the jade brows, muzzle and upper canines.
    g.oval(s*11,53,59,6.7,4.5,4,0x3b3a2a,gem,10)
    g.oval(s*11,53.6,62,3.7,3.1,2,gold,gem,9)
    g.oval(s*10.6,54,63.4,1.8,2,1.3,0x492510,0,8)
    g.oval(s*11.3,54.9,64,1,1,1,ivory,0,6)
    tuft([[1,56,60],[11,60,59],[20,62,53],[24,65,46],[19,65,44]],
      [2,4.8,3.5,3.5,.8],cream,7)
    tuft([[6,34,59],[16,38,59],[25,47,47],[26,53,44]],
      [3.4,5,4,1],aqua)
    stone(s*7,45,62,11.5,5.8,10,green,11)
    tuft([[11,43,67],[11,40,68],[10,37,69]],[2,1.65,.1],cream)
    for(let j=0;j<3;j++){
      const x=4+j*5,h=71-j*2
      tuft([[x,61,50],[x,h,40],[x+2,h+2,28],[x+4,h+6,19]],[3,5,3,.3],j===0?ice:green)
    }
  }
  g.oval(0,50,69,6.7,4.2,4.7,gold,gem,10)
  for(const s of [-1,1])g.oval(3.6*s,50,72,.95,1.15,.96,bronze,0,6)
}

// Blue-white breath spirals around the lion. The shafts, travelling pulses,
// peripheral sparks and eight-point stars share a single additive pass.
function spiritMist(group,clock){
  const g=new Relief()
  for(let j=0;j<6;j++)g.grid(57,2,false,j+1,(u,v)=>[0,0,0,ice,u,v*2-1])
  for(let j=0;j<46;j++)g.grid(2,2,false,-j-1,(u,v)=>[0,0,0,ice,u*2-1,v*2-1])
  const material=new T.ShaderMaterial({
    uniforms:{clock},blending:T.AdditiveBlending,transparent:true,side:T.DoubleSide,depthWrite:false,
    vertexShader:`
      uniform float clock;
      attribute vec3 stitch;
      varying vec3 uvf;
      varying float brightness;
      void main(){
        uvf=stitch;
        float k=abs(stitch.z);
        float age=clock*.94+k*.91;
        vec4 v;
        if(stitch.z>0.){
          float u=stitch.x;
          float line=floor((k-1.)/2.);
          float strand=mod(k-1.,2.);
          float a=u*4.74+line*3.71+age*.21+clock*.53;
          float r=.118+.008*line+.006*strand+.012*sin(3.*a-.65*clock);
          float y=-.082+.043*line+u*.074+.007*strand+.021*sin(a+clock*.52);
          float span=(.013-.005*strand)*(.12+.88*sin(u*3.14));
          vec3 p=vec3(r*sin(a),y+stitch.y*span,r*cos(a));
          v=modelViewMatrix*vec4(p,1.);
          brightness=pow(max(0.,sin(u*3.141593)),.92)*(.81-.21*strand);
        }else{
          float a=1.12*k+clock*(.36+.04*mod(k,9.));
          float r=.132+.021*sin(k*23.);
          float y=.081*sin(k*2.423+clock*.7)+.015*cos(a*3.);
          v=modelViewMatrix*vec4(r*sin(a),y,r*cos(a),1.);
          float glint=pow(.5+.5*sin(clock*3.+k*1.647),2.);
          brightness=.11+.66*glint;
          float scale=length(modelViewMatrix[0].xyz);
          v.xy+=stitch.xy*(.003+.009*glint)*scale;
        }
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      uniform float clock;
      varying vec3 uvf;
      varying float brightness;
      void main(){
        vec3 glow=vec3(.075,1.,.94);
        float alpha;
        if(uvf.z>0.){
          float t=uvf.x*5.3-clock*2.6+uvf.z*1.91;
          float pulse=.5+.5*cos(t);
          float d=abs(uvf.y);
          float shaft=exp(-d*d*125.);
          float flare=exp(-d*d*6.);
          float branch=exp(-pow(abs(d-.38-.16*sin(t)),2.)*370.);
          alpha=(.36+.39*pulse)*(.84*shaft+.66*flare+.42*branch);
          glow+=vec3(.72,.19,.13)*shaft*pow(pulse,3.);
        }else{
          vec2 q=abs(uvf.xy);
          float d=length(q);
          float crossRay=pow(max(0.,1.-min(q.x,q.y)),14.)*(1.-max(q.x,q.y));
          alpha=exp(-d*d*5.)+.86*crossRay;
          glow+=vec3(.85,.2,.15)*exp(-d*d*23.);
        }
        gl_FragColor=vec4(glow,brightness*alpha);
        gl_FragColor=linearToOutputTexel(sRGBTransferEOTF(max(gl_FragColor,vec4(0.))));
      }`
  })
  material.forceSinglePass=true
  const m=g.finish(group,'云气',material)
  m.renderOrder=1
  // The shader displaces all vertices from a common origin.
  m.geometry.boundingSphere=new T.Sphere(point(),.23)
}

export function relic(girl){
  const root=new T.Group(),clock={value:0}
  root.name=girl?'丹凤羽扇':'青玉狮钮玺'
  const g=new Relief(),extra=new Relief()
  const material=lacquer(clock)
  if(girl){
    fan(g)
    g.finish(root,'金镂凤羽',material)
    silk(extra)
    const fringe=extra.finish(root,'流苏',material)
    fringe.position.y=-.12
    const down=new T.Quaternion()
    root.userData.tick=seconds=>{
      clock.value=seconds
      if(root.scale.lengthSq()<1e-8)return
      root.getWorldQuaternion(down)
      fringe.quaternion.copy(down).invert()
      fringe.rotateZ(.079*sin(seconds*3.2)+.034*sin(seconds*5.6))
      fringe.rotateX(.063*cos(seconds*3.6))
    }
  }else{
    intaglio(g);guardian(g)
    g.finish(root,'狮钮与篆纹',material)
    block(extra)
    extra.finish(root,'玉身',lacquer(clock,true))
    spiritMist(root,clock)
    root.userData.tick=seconds=>{clock.value=seconds}
  }
  return root
}
