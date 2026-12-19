import * as T from '../three.min.js'

const {sin,cos,PI}=Math
const TAU=PI*2
export const sunrise=new T.Vector3(-.64,.2164,-.9974).normalize()
function seed(n){
  return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
}

// Paint the sky in display colours, then linearise it for the lens.
const atmosphere=`
uniform vec3 sun;
uniform float time;
uniform sampler2D noiseMap;
float halo(vec3 dir){return max(0.,dot(dir,sun));}
float wave(vec2 p){
  vec2 i=floor(p),u=fract(p);
  return texture2D(noiseMap,(i+.5+u*u*(3.-2.*u))*(1./256.)).r;
}
float detail(vec2 p){
  float v=.5*wave(p);
  mat2 m=mat2(1.88,.89,-.89,1.88);
  p=m*p+17.;v+=.27*wave(p);
  p=m*p+23.;v+=.14*wave(p);
  p=m*p+29.;v+=.077*wave(p);
  p=m*p+43.;v+=.042*wave(p);
  return v;
}
`
function sky(scene,env){
  const noise=new Uint8Array(256*256*4),rand=seed(341)
  for(let i=0;i<noise.length;i++)noise[i]=rand()*256
  const texture=new T.DataTexture(noise,256,256)
  texture.magFilter=texture.minFilter=T.LinearFilter
  texture.wrapS=texture.wrapT=T.RepeatWrapping
  texture.needsUpdate=true
  env.noiseMap={value:texture}
  const dome=new T.Mesh(new T.SphereGeometry(1,32,20),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:env,
    vertexShader:`varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;
      }`,
    fragmentShader:atmosphere+`
    varying vec3 ray;
    void main(){
      vec3 d=normalize(ray);
      float h=d.y;
      float dist=length(d-sun);
      float heat=exp(-5.8*dist);
      vec3 col=mix(vec3(.91,.82,.93),vec3(.33,.716,1.),smoothstep(.072,.327,h));
      col=mix(col,vec3(.111,.414,.829),smoothstep(.276,.426,h));
      col=mix(col,vec3(.074,.235,.646),smoothstep(.426,.98,h));
      // The horizon turns coral and lilac around the morning sun.
      vec3 dawn=mix(vec3(.925,.582,.656),vec3(1.,.649,.396),smoothstep(.06,.217,h));
      dawn=mix(dawn,vec3(.949,.537,.636),smoothstep(.218,.326,h));
      dawn=mix(dawn,vec3(.428,.459,.789),smoothstep(.288,.481,h));
      float veil=1.-smoothstep(.068,.706,dist);
      col=mix(col,dawn,veil);
      if(h>.045){
        // A horizontal field of wind-sheared cirrus, projected on a high
        // layer. A shallower layer forms the bands crossing the solar disc.
        vec2 p=(d.xz/(h+.025))*vec2(3.67,11.35)+vec2(.014,.006)*time;
        p.y-=p.x*1.22;
        float n=detail(p*vec2(.74,.58));
        float strand=detail(p+vec2(n*1.31,n*1.96));
        float streaks=smoothstep(.56,.79,strand)*smoothstep(.38,.63,n);
        float horizon=exp(-14.*abs(h-sun.y));
        float band=wave(vec2(d.x*20.-time*.04,h*124.9+n*1.85))*.58+
                   wave(vec2(d.x*76.-time*.05,h*331.))*.42;
        float dust=smoothstep(.51,.77,band)*veil*(horizon*.764+.11);
        vec3 ice=mix(vec3(.963,.823,.86),vec3(1.,.765,.574),veil);
        col=mix(col,ice,.81*streaks*smoothstep(.11,.29,h));
        col+=vec3(.148,.079,.014)*pow(streaks,3.)+vec3(.23,.206,.093)*dust;
        float rays=0.;
        if(dist<.46){
          vec2 dir=normalize(vec2(dot(d,normalize(vec3(-sun.z,0.,sun.x))),h-sun.y)+.00001);
          rays=pow(wave(dir*27.),4.)*.137+pow(wave(dir*87.),5.)*.076;
        }
        col+=vec3(1.,.86,.41)*rays*(1.-smoothstep(.03,.46,dist));
        col+=vec3(.305,.244,.007)*heat*heat;
        float disc=1.-smoothstep(.0342,.0359,dist);
        float edge=exp(-107.*abs(dist-.035));
        col=mix(col,vec3(1.,1.,.994),disc*(1.-.67*dust*(1.-smoothstep(.205,.256,h))));
        col+=vec3(.144,.118,.057)*edge+vec3(.1,.062,.013)*exp(-15.*dist);
      }else{
        vec2 q=(d.xz*53.+cameraPosition.xz)/(max(.045,-h)+.02);
        float f=detail(q*.104+time*.011);
        vec3 floorCloud=mix(vec3(.493,.584,.791),vec3(.985,.886,.831),smoothstep(.275,.685,f));
        col=mix(col,floorCloud,smoothstep(-.04,.2,-h));
      }
      gl_FragColor=vec4(col,1.);
        gl_FragColor=linearToOutputTexel(sRGBTransferEOTF(max(gl_FragColor,vec4(0.))));
    }`
  }))
  scene.userData.sun=env.sun.value
  // Compose for the narrower iPad field of view on resize. Keep the solar
  // direction fixed in world space as the camera orbits or zooms.
  let aspect
  dome.onBeforeRender=(_renderer,_scene,camera)=>{
    if(camera.aspect===aspect)return
    aspect=camera.aspect
    env.sun.value.set(-.36*Math.min(aspect,16/9),.2164,-.9974).normalize()
  }
  dome.renderOrder=100
  dome.frustumCulled=false
  scene.add(dome)
}

// Each cloud is sampled from the volumetric bake in art/tools/cloud_bake.cpp.
// Its three light transport channels are relit independently as the viewer
// turns away from the sun. Cards sit in actual world space, sorted by bank.
function banks(scene,env,atlas,reduced){
  atlas.flipY=false
  atlas.colorSpace=''
  atlas.needsUpdate=true
  const random=seed(1701)
  const shader=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{...env,atlas:{value:atlas}},
    vertexShader:`
      uniform float time;
      uniform vec3 sun;
      attribute vec4 patchData;
      varying vec2 st;
      varying float height;
      varying vec3 v;
      void main(){
        vec3 center=position;
        float phase=patchData.w;
        center.x+=sin(time*.021+phase)*patchData.x*.127;
        center.y+=sin(time*.035+phase)*patchData.y*.042;
        vec3 toEye=cameraPosition-center;
        vec3 side=normalize(vec3(toEye.z,0.,-toEye.x));
        vec3 up=normalize(cross(toEye,side));
        vec3 p=center+side*(uv.x-.5)*patchData.x+up*(uv.y-.5)*patchData.y;
        height=uv.y;
        float u=(dot(sun,normalize(vec3(-position.z,0.,position.x)))>.16)?1.-uv.x:uv.x;
        st=(vec2(mod(patchData.z,4.),floor(patchData.z/4.))+mix(vec2(.008),vec2(.992),vec2(u,1.-uv.y)))/vec2(4.,3.);
        v=p-cameraPosition;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:atmosphere+`
      varying vec2 st;
      varying float height;
      varying vec3 v;
      uniform sampler2D atlas;
      void main(){
        vec4 c=texture2D(atlas,st);
        vec3 d=normalize(v);
        float s=length(d-sun);
        float glow=exp(-4.8*s);
        float a=smoothstep(.61,1.,halo(d));
        float edge=c.b*(.56+.21*a);
        float bounce=c.g;
        float direct=c.r;
        float haze=smoothstep(32.,253.,length(v));
        vec3 shade=mix(vec3(.319,.464,.691),vec3(.629,.388,.573),.76*glow+.17*a);
        shade+=vec3(.162,.085,.111)*haze;
        vec3 col=mix(shade,vec3(.92,.774,.769),bounce*.706);
        col+=vec3(.256,.187,.138)*direct;
        col+=vec3(.181,.155,.083)*edge;
        col+=vec3(.254,.11,-.082)*glow;
        col+=vec3(.176,.141,.106)*pow(edge,2.);
        col=mix(col,vec3(.933,.867,.957),.14*haze);
        gl_FragColor=vec4(col,c.a*smoothstep(2.8,10.,length(v))*smoothstep(.085,.365,height));
        gl_FragColor=linearToOutputTexel(sRGBTransferEOTF(max(gl_FragColor,vec4(0.))));
      }`
  })
  const rings=[
    // radius, elevation, angular width and height, density
    [256,.171,.224,.112,74],[216,.146,.212,.117,63],
    [171,.133,.212,.123,63],[139,.079,.246,.133,57],
    [107,.046,.232,.123,64],[82,.028,.276,.155,53],
    [64,-.011,.302,.162,48],[45,-.049,.332,.2,41],
    [33,-.129,.537,.343,28],[24,-.284,.765,.556,21],
    [18,-.53,.896,.683,17]
  ]
  const shelves=[
    [3,.02,.364,103,.243],[3,.954,.237,99,.284],
    [5,.066,.424,69,.262],[5,.868,.338,60,.28],
    [7,.114,.519,38,.279],[7,.731,.491,42,.284],
    [9,.028,.61,19,.326],[9,.974,.591,27,.298]
  ]
  for(const [layer,[radius,alt,width,height,count]] of rings.entries()){
    const pos=[],uv=[],attrs=[],ix=[]
    function puff(x,y,z,w,h){
      const k=pos.length/3,id=Math.floor(random()*12),phase=random()*TAU
      for(let i=0;i<4;i++){
        pos.push(x,y,z)
        uv.push(i===1||i===2?1:0,i>=2?1:0)
        attrs.push(w,h,id,phase)
      }
      ix.push(k,k+1,k+2,k,k+2,k+3)
    }
    for(let i=0;i<count;i++){
      const a=TAU*(i+.43*random())/count+layer*1.389
      const r=radius*(.949+.098*random()),w=width*(.78+.43*random())
      const swell=sin(a*3+2.6)+sin(a*7)
      const cliff=Math.max(0,sin(a))*Math.max(0,-cos(a))
      const rise=alt+height*((random()-.5)*.28+.073*swell)+(.171*cliff-.026)*Math.max(0,1-layer*.23)
      puff(r*sin(a),rise*r,r*cos(a)+6,w*r,height*r*(.8+.39*random()))
    }
    // Mist shelves sit between successive teeth of the two foreground ridges.
    for(const lower of [false,true])for(const [index,u,v,depth,span] of shelves){
      if(layer!==index)continue
      const x=(u-.5)*1.621*depth,y=.85+((.5-v)*.911+.0102)*depth
      const scale=depth*span
      for(let i=-1;i<=1;i++){
        if(lower)puff(x+scale*i*.49,y-scale*.26,31.96-depth*.97,scale*1.21,scale*.616)
        else puff(x+scale*i*.49,y-i*.008*depth,31.96-depth,scale,scale*.476)
      }
    }
    if(layer===9){
      for(let i=0;i<52;i++){
        const a=i*2.39996
        const r=Math.sqrt(i)*4.91
        puff(r*cos(a),-13.1-random()*3,r*sin(a)+7,21+random()*7,15)
      }
    }
    if(layer===10){
      for(let i=0;i<24;i++)puff((i%2?1:-1)*(8+random()*6),-5.7-random()*3,14+i,17+random()*9,12)
    }
    if(reduced&&(layer===1||layer===6))continue
    const geo=new T.BufferGeometry()
    for(const [name,data,size] of [['position',pos,3],['uv',uv,2],['patchData',attrs,4]])geo.setAttribute(name,new T.Float32BufferAttribute(data,size))
    geo.setIndex(ix)
    const m=new T.Mesh(geo,shader)
    m.frustumCulled=false;m.renderOrder=-30+layer
    scene.add(m)
  }
}

export function heaven(scene,atlas,reduced=false){
  const env={time:{value:0},sun:{value:sunrise.clone()}}
  sky(scene,env)
  peaks(scene,env,reduced)
  banks(scene,env,atlas,reduced)
  return t=>{env.time.value=t}
}

// Huangshan granite ridges. Each peak has leaning flutes, ledges and side
// needles; the tree crowns grow from crooked boughs in horizontal fans.
// The intervening mist is ordered between four indexed mountain ranges.
function peaks(scene,env,reduced){
  const rand=seed(4571)
  const positions=[],surface=[],indices=[]
  function vertex(x,y,z,material,shade,relief){
    positions.push(x,y,z)
    surface.push(material,shade,relief)
  }
  function loft(rows,steps,fn){
    const base=positions.length/3
    for(let j=0;j<=rows;j++){
      for(let i=0;i<steps;i++){
        fn(j,i,TAU*i/steps)
        if(j){
          const a=base+j*steps+i,b=base+j*steps+(i+1)%steps
          indices.push(a-steps,a,b,b,b-steps,a-steps)
        }
      }
    }
  }
  function crown(x,y,z,size,style){
    const offset=rand()*TAU
    const values=style?[[.057,-.23],[.83,-.13],[1,.028],[.51,.18],[.034,.233]]:
      [[.064,-.19],[1,.038],[.125,.34]]
    const n=style?8:5
    loft(values.length-1,n,(j,i,a)=>{
      const [radius,rise]=values[j]
      const r=size*radius*(1.08+.151*sin(a*3+offset)+.208*(rand()-.5))
      vertex(x+cos(a)*r,y+size*(rise+.14*(rand()-.5)),z+sin(a)*r*.92,1,.36+.83*j/values.length,.48+rand()*.36)
    })
  }
  function wood(points){
    loft(points.length-1,4,(j,i,a)=>{
      const [x,y,z,w]=points[j]
      vertex(x+w*cos(a),y,z+w*sin(a),2,.76,.45)
    })
  }
  function pine(x,y,z,s,detail){
    const lean=rand()>.5?1:-1
    const bend=x+lean*s*.23
    const fork=x+lean*s*.07
    const end=x+lean*s*.33
    wood([[x,y-.22*s,z,.092*s],[bend,y+.26*s,z,.085*s],[fork,y+.64*s,z,.054*s],[end,y+.93*s,z,.028*s]])
    const clusters=detail?5:3
    for(let i=0;i<clusters;i++){
      const a=i*2.53+lean*.47
      const d=rand()*.33+.26
      const u=bend+s*d*cos(a),w=z+s*d*sin(a)
      const h=y+s*(.52+i*.36/clusters)
      wood([[bend,y+.25*s,z,.057*s],[(u+bend)*.5,h-.182*s,(z+w)*.5,.037*s],[u,h,w,.021*s]])
      crown(u,h,w,s*(.29+rand()*.179),false)
    }
    crown(end,y+.91*s,z,s*.61,detail)
    if(detail){
      crown(end-s*.281,y+.96*s,z+s*.164,s*.32,true)
      crown(end+s*.235,y+s,z-.247*s,s*.387,true)
    }
  }
  const ranges=[[],[],[],[]]
  function needle(x,top,z,w,quality){
    const start=indices.length
    const angle=rand()*TAU
    const drift=rand()*TAU
    const dx=w*(rand()-.5)*1.41,dz=w*(rand()-.5)*1.17
    const base=Math.max(w*4.4,top+38)
    // Samples cluster near the broken, moss-covered crowns.
    const profile=[
      [base,2.7],[w*3.8,1.72],[w*2.26,1.27],[w*1.5,1],[w*.93,.89],
      [w*.65,.78],[w*.39,.685],[w*.216,.536],[w*.114,.471],[w*.058,.365],[0,.0005]
    ]
    if(!quality)profile.splice(5,1)
    const n=quality===2?32:quality?21:14
    loft(profile.length-1,n,(j,i,a)=>{
      const [depth,radius]=profile[j]
      const t=depth/w
      const sharp=sin(a*5+angle+t*.11)*.129+sin(a*3-drift+t*.28)*.19+sin(a*9+drift-t*.12)*.119
      const r=w*radius*(1+sharp+.183*(rand()-.5))
      const u=Math.min(1,t*.39)
      const h=w*Math.min(.243,.19*t)*(.69*sin(4*a+drift)+.64*(rand()-.5))
      const color=.815+sharp*.91+rand()*.21
      vertex(x+r*cos(a)+dx*u+sin(t*.771)*w*.098,
        top-depth+h,z+r*sin(a)+dz*u+sin(1.31*t)*w*.092,
        0,color,t)
    })
    const amount=quality===2?8:quality?4:2
    for(let j=0;j<amount;j++){
      const a=TAU*j/amount+angle
      crown(x+cos(a)*w*.156,top-.039*w,z+sin(a)*w*.156,w*(.114+rand()*.116),false)
    }
    if(quality){
      const size=w*(quality===2?.569:.307)
      pine(x,top,z,size,quality===2)
      for(let i=0;i<(quality===2?7:2);i++){
        const a=angle+i*2.58
        const h=.134+i*.173
        const u=h*.36
        const r=w*(.373+.425*h)
        pine(x+r*cos(a)+dx*u,top-h*w,z+r*sin(a)+dz*u,size*(.4+.41*rand()),false)
      }
    }
    const depth=Math.hypot(x,z-6)
    const range=ranges[depth>155?0:depth>94?1:depth>56?2:3]
    range.push({depth,start,end:indices.length})
  }

  // Secondary silhouettes wrap all the way around the walking area. The
  // opening view gets hand-placed spires so the sun clears the peaks.
  for(const [radius,height,width,count] of [[188,48,7.1,36],[112,26,6.3,25],[72,13,5.4,18],[43,6,3.79,12]]){
    const random=seed(radius)
    for(let i=0;i<count;i++){
      const a=TAU*(i+.7*random())/count
      const r=radius*(.94+.14*random())
      const x=r*sin(a),z=r*cos(a)+7
      const h=height*(.4+.81*random())
      const w=width*(.347+.4*random())
      if(z<27&&Math.abs(x)<(32-z)*.922)continue
      const detail=radius<100?1:0
      needle(x,h,z,w,detail)
      if(i%2===0&&!reduced)needle(x+w*1.22,h-w*.943,z+w*1.05,w*.57,0)
    }
  }
  const composition=[
    // horizontal and vertical coordinates in the opening frame, depth,
    // radius as a fraction of depth and level of carving
    [.023,.244,138,.029,1],[.056,.303,91,.047,1],
    [.113,.405,57,.037,1],[.018,.407,29,.068,2],
    [.064,.493,22,.045,1],[.271,.267,121,.054,1],
    [.982,.119,148,.033,1],[.945,.153,125,.034,1],
    [.907,.226,101,.045,1],[.868,.283,76,.047,1],
    [.983,.386,47,.065,2],[.762,.398,51,.054,1],
    [.705,.291,78,.054,1],[.282,.461,42,.069,1]
  ]
  for(const [u,v,depth,size,carve] of composition){
    const x=(u-.5)*1.621*depth,y=.85+((.5-v)*.911+.0102)*depth,z=31.96-depth
    const w=depth*size*(carve===2?.658:.521)
    needle(x,y,z,w,carve)
    for(let j=0;j<(reduced?2:4);j++){
      const angle=j*2.4-.62
      const h=w*(.578+.39*j+rand()*.35)
      needle(x+cos(angle)*w*(.637+.09*j),y-h,z+sin(angle)*w*(.85+.107*j),w*(.39+rand()*.22),0)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('surface',new T.Float32BufferAttribute(surface,3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:env,
    vertexShader:`
      attribute vec3 surface;
      varying vec3 kinds;
      varying vec3 pos;
      varying vec3 n;
      void main(){
        kinds=surface;
        pos=position;
        n=normal;
        gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      }`,
    fragmentShader:atmosphere+`
      varying vec3 kinds;
      varying vec3 pos;
      varying vec3 n;
      void main(){
        vec3 v=pos-cameraPosition;
        vec3 dir=normalize(v);
        vec3 norm=normalize(n);
        // Grazing warm light reveals the sheer faces and wind-bent pines.
        vec3 light=normalize(vec3(-tanh(pos.x*.3),.394,-.169));
        float facing=clamp(dot(norm,light),0.,1.);
        float rim=pow(1.-clamp(dot(-dir,norm),0.,1.),2.42);
        float h=clamp(halo(dir),0.,1.);
        vec3 col;
        if(kinds.x<.5){
          if(kinds.z>5.38)discard;
          vec2 face=vec2(pos.x*.86+pos.z*.29,pos.y*.29);
          vec2 side=vec2(pos.z*.84-pos.x*.29,pos.y*.41);
          float granite=wave(vec2(pos.x+pos.y*.84,pos.z-pos.y*.22)*1.791);
          face.x+=granite*.158;
          side.x-=granite*.224;
          float ridge=detail(face*2.31)*.59+detail(side*1.73)*.41;
          float stripe=wave(face*vec2(9.75,.93))*.52+wave(side*vec2(6.9,.93))*.48;
          float vein=smoothstep(.31,.709,ridge*.61+stripe*.29+granite*.1);
          float moss=smoothstep(.48,.723,ridge+.194*norm.y-.052*kinds.z);
          col=mix(vec3(.085,.163,.246),vec3(.351,.425,.498),vein);
          col=mix(col,vec3(.053,.261,.239),moss);
          col*=kinds.y;
          col+=vec3(.473,.379,.215)*pow(facing,1.16)*(.114+vein*.971);
          col+=vec3(1.,.733,.496)*pow(facing,5.)*.311;
          col+=vec3(.248,.169,.105)*rim*max(.12,facing);
        }else if(kinds.x<1.5){
          float flecks=wave((pos.xy+pos.zy*.72)*17.);
          col=mix(vec3(.055,.194,.203),vec3(.53,.593,.212),
                  smoothstep(.31,1.26,facing*.73+flecks*.32+kinds.y*.41));
          col*=kinds.y;
          col+=vec3(.47,.271,.105)*pow(facing,3.)*flecks;
        }else col=vec3(.164,.114,.181);
        float depth=length(v);
        float sea=1.-smoothstep(-.102,.056,dir.y);
        float mist=1.-exp(-depth*.0025);
        float shelf=smoothstep(1.68,4.54,kinds.z);
        mist+=(1.-mist)*max(shelf*.857,sea*sea*.883);
        vec3 fog=mix(vec3(.685,.736,.914),vec3(.878,.743,.796),pow(h,12.));
        gl_FragColor=vec4(mix(col,fog,mist),1.-smoothstep(1.93,5.38,kinds.z));
        gl_FragColor=linearToOutputTexel(sRGBTransferEOTF(max(gl_FragColor,vec4(0.))));
      }`
  })
  for(const [i,range] of ranges.entries()){
    // Only solid gameplay objects write depth. Within each range the most
    // distant cliffs are drawn first, so their base fades into the cloud sea.
    const index=[]
    for(const part of range.sort((a,b)=>b.depth-a.depth)){
      for(let j=part.start;j<part.end;j++)index.push(indices[j])
    }
    const g=new T.BufferGeometry()
    for(const [name,attribute] of Object.entries(geo.attributes))g.setAttribute(name,attribute)
    g.setIndex(index)
    const mesh=new T.Mesh(g,mat)
    // At tablet reflection resolution the remote ridges blend into the
    // cloud shelves. Keep the dome and moving clouds in the reflection.
    mesh.userData.skipReflection=reduced
    mesh.renderOrder=-28.5+i*2
    scene.add(mesh)
  }
}
