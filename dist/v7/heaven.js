import * as T from '../three.min.js'

const {sin,cos,PI}=Math
const point=(...v)=>new T.Vector3(...v)
export const sunrise=point(-.48,.212,-.804).normalize()
function seed(n){
  return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
}
const atmosphere=`
uniform vec3 sun;
uniform float time;
float halo(vec3 dir){return pow(max(dot(dir,sun),0.),6.);}
vec3 haze(vec3 dir){
  return mix(vec3(.89,.88,.99),vec3(1.,.78,.52),halo(dir));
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
    uniform sampler2D noiseMap;
    varying vec3 ray;
    float field(vec2 p){
      float v=0.,a=.55;
      for(int i=0;i<5;i++){
        v+=texture2D(noiseMap,p/256.).r*a;
        p=mat2(1.9,-.77,.77,1.9)*p+9.2;
        a*=.52;
      }
      return v;
    }
    void main(){
      vec3 d=normalize(ray);
      float y=max(d.y,0.);
      float h=halo(d),s=length(d-sun);
      vec3 zenith=mix(vec3(.055,.33,.78),vec3(.39,.77,1.),exp(-2.85*y));
      vec3 col=mix(haze(d),zenith,1.-exp(-6.4*y));
      col=mix(col,vec3(1.,.64,.37),h*exp(-1.85*y)*.93);
      if(d.y>.03){
        vec2 p=d.xz/(d.y+.025)*vec2(2.42,5.9)+time*.024;
        float curl=field(p*.37);
        float streaks=field(p+vec2(curl*4.,curl*5.5));
        float f=smoothstep(.48,.79,streaks)*smoothstep(.34,.72,curl);
        col=mix(col,mix(vec3(1.,.96,.95),vec3(1.,.82,.68),h),f*.65*smoothstep(.03,.14,d.y));
      }
      col=mix(col,vec3(1.,.89,.52),.87*exp(-7.*s));
      col+=vec3(1.,.62,.22)*.7*exp(-14.*s)+.13*exp(-4.*s);
      col=mix(col,vec3(1.,1.,.89),1.-smoothstep(.039,.042,s));
      if(d.y<0.)col=mix(col,vec3(.66,.73,.91),smoothstep(0.,.7,-d.y));
      gl_FragColor=vec4(col,1.);
    }`
  }))
  dome.renderOrder=100
  dome.frustumCulled=false
  scene.add(dome)
}

// Each bank is a layer of cloud volumes baked at six different densities.
// Offsetting the layers in world space creates parallax even during the flythrough.
function banks(scene,env,atlas,reduced){
  atlas.flipY=false
  atlas.colorSpace=''
  atlas.needsUpdate=true
  const random=seed(1701)
  const shader=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{...env,atlas:{value:atlas}},
    vertexShader:`
      uniform float time;
      attribute vec4 patchData;
      varying vec2 st;
      varying vec3 v;
      void main(){
        vec3 center=position;
        center.x+=sin(time*.019+patchData.w)*patchData.x*.053;
        vec3 toEye=cameraPosition-center;
        vec3 side=normalize(vec3(toEye.z,0.,-toEye.x));
        vec3 up=normalize(cross(toEye,side));
        vec3 p=center+side*(uv.x-.5)*patchData.x+up*(uv.y-.5)*patchData.y;
        st=(vec2(mod(patchData.z,3.),floor(patchData.z/3.))+mix(vec2(.008),vec2(.992),vec2(uv.x,1.-uv.y)))/vec2(3.,2.);
        v=p-cameraPosition;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:atmosphere+`
      varying vec2 st;
      varying vec3 v;
      uniform sampler2D atlas;
      void main(){
        vec4 cloud=texture2D(atlas,st);
        vec3 dir=normalize(v);
        float h=halo(dir),dist=length(v);
        vec3 col=cloud.rgb*vec3(.98,.981,.972);
        col=mix(col,vec3(1.,.84,.73),.29*h);
        col+=vec3(.32,.17,.028)*h+vec3(.012,.015,.021);
        col=mix(col,haze(dir)+.075,smoothstep(35.,220.,dist)*.39);
        col+=vec3(1.,.69,.17)*.55*exp(-10.*length(dir-sun));
        gl_FragColor=vec4(col,cloud.a*smoothstep(3.,11.,dist));
      }`
  })
  const rings=[[186,2,29,96,51],[137,-8,27,83,43],[95,-9,24,70,40],[70,-13,22,67,37],[47,-7,21,40,29],[31,-7,21,31,23],[21,-9,20,24,17]]
  for(const [layer,[radius,y,count,width,height]] of rings.entries()){
    if(reduced&&layer===1)continue
    const pos=[],uv=[],attrs=[],ix=[]
    function puff(x,y,z,w,h){
      const k=pos.length/3,id=Math.floor(random()*6),phase=random()*PI*2
      for(let i=0;i<4;i++){
        pos.push(x,y,z)
        uv.push(i===1||i===2?1:0,i>=2?1:0)
        attrs.push(w,h,id,phase)
      }
      ix.push(k,k+1,k+2,k,k+2,k+3)
    }
    for(let i=0;i<count;i++){
      const a=PI*2*(i+.4*random())/count+layer*1.38
      const r=radius*(.88+.26*random()),w=width*(.77+.4*random())
      puff(r*sin(a),y+height*(random()-.49)*.37,r*cos(a)+7,w,height*(.7+.56*random()))
    }
    if(layer===6){
      for(let i=0;i<22;i++){
        puff((i%2?1:-1)*(8+random()*7),-6.1-random()*3,14+i,12+random()*9,13)
      }
    }
    const geo=new T.BufferGeometry()
    for(const [name,data,size] of [['position',pos,3],['uv',uv,2],['patchData',attrs,4]])geo.setAttribute(name,new T.Float32BufferAttribute(data,size))
    geo.setIndex(ix)
    const m=new T.Mesh(geo,shader)
    m.frustumCulled=false;m.renderOrder=-30+layer
    scene.add(m)
  }
}

// Long fluted limestone walls with a narrow cap of pine trees. All distant
// geometry is static and sent to the GPU together.
class Landscape {
  pos=[];colors=[];idx=[]
  loft(rows,n,fn){
    const start=this.pos.length/3
    for(let j=0;j<=rows;j++)for(let k=0;k<n;k++){
      const [x,y,z,c]=fn(j/rows,2*PI*k/n,j,k)
      this.pos.push(x,y,z)
      this.colors.push(c.r,c.g,c.b)
      if(!j)continue
      const l=start+n*j+k,r=start+n*j+(k+1)%n
      this.idx.push(l-n,l,r,r,r-n,l-n)
    }
  }
  cone(x,y,z,r,h,b,c,facets=7){
    this.loft(1,facets,(f,a)=>[x+cos(a)*r*(1-f*.91),y+h*f,z+sin(a)*r*(1-f*.91),new T.Color(f?c:b)])
  }
  mesh(mat){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(this.colors,3))
    geo.setIndex(this.idx)
    geo.computeVertexNormals()
    return new T.Mesh(geo,mat)
  }
}
function peaks(scene,env,reduced){
  const r=seed(91),g=new Landscape()
  function pine(x,y,z,s){
    g.cone(x,y,z,.13*s,s,0x302948,0x714841,4)
    g.cone(x,y+s*.51,z,s*.73,s,0x113753,0x5e985e)
    g.cone(x+s*.46,y+s*.83,z,s*.55,s*.62,0x0f4355,0x90b55d)
    g.cone(x,y+s,z,s*.53,s*.82,0x115362,0x9ab450)
  }
  function peak(x,z,top,w,tower){
    const phase=r()*6.28,lean=w*(r()-.5)
    const rock=new T.Color(0x2c5971).lerp(new T.Color(0x628aa0),r()*.65)
    g.loft(12,reduced?15:26,(t,a,j,k)=>{
      const f=.84+.082*sin(a*5+phase+t*3)+.16*sin(7*a+phase+t)+.1*cos(3*a+.84)
      const rad=w*(j===12?.025:j===11?.33:j===10?.53:.4+0.69*(1-t)**1.15+r()*.22)*f
      const y=j===12?top:j===11?top-w*.05:top-(top+38)*(1-t*1.16)**2.1-w*.18+r()*w*.11
      const color=rock.clone().multiplyScalar(.69+.32*sin(k*2.47)+.6*r())
      if(j>=10)color.set(j===10?0x295765:0x4b915b)
      return [x+cos(a)*rad+lean*(1-t),y,z+sin(a)*rad,color]
    })
    for(let q=0;q<6;q++){
      const a=r()*PI*2
      pine(x+cos(a)*w*.3,top-.12*w,z+sin(a)*w*.3,(.057+.09*r())*w)
    }
    if(tower)for(let level=0;level<4;level++){
      const R=w*(.26-.037*level),base=top+w*.128*level
      g.cone(x,base,z,R*.74,w*.24,0x9e3d3a,0xb68b57,8)
      g.cone(x,base+w*.087,z,R,w*(level===3?.21:.124),0x194957,0xad975a,8)
    }
  }
  for(const [distance,count,elev,width] of [[179,40,28,25],[103,32,18,16],[60,19,10,10],[37,10,5,6]]){
    for(let i=0;i<count;i++){
      const a=PI*2*(i+r()*.6)/count+distance,radius=distance+r()*distance*.25
      const x=sin(a)*radius,z=cos(a)*radius+6
      const h=sin(a)<-.4&&cos(a)<-.6?.37:1
      peak(x,z,(r()**2*elev*1.5-4)*h,width*(.57+r()*.64),r()>.83&&h>.5)
    }
  }
  for(const [x,y,z,s] of [[-32,1,8,5],[-24,2,21,4],[34,6,11,4],[30,3,7,3],[26,3,9,3],[19,5,-24,5],[-25,6,-14,5],[9,4,59,5]])peak(x,z,y,s,true)
  const mat=new T.ShaderMaterial({
    side:T.DoubleSide,vertexColors:true,uniforms:env,
    vertexShader:`varying vec3 c;varying vec3 v;varying float alt;uniform vec3 sun;
      void main(){
        v=position-cameraPosition;alt=position.y;
        float lit=.57+.84*max(dot(normal,normalize(sun+vec3(0.,.42,0.))),0.);
        c=sqrt(color*lit);
        gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      }`,
    fragmentShader:atmosphere+`
      varying vec3 c;varying vec3 v;varying float alt;uniform sampler2D noiseMap;
      void main(){
        vec3 dir=normalize(v);
        vec3 p=v+cameraPosition;
        vec2 cliff=vec2(p.x+p.z*.73+sin(p.y*.72)*.15,p.y*.29);
        float grain=0.;
        for(int j=0;j<4;j++){
          grain+=texture2D(noiseMap,cliff*.013).r*.25;
          cliff*=2.28;
        }
        vec3 stone=mix(c*vec3(.55,.71,.73),c*1.39,smoothstep(.3,.7,grain));
        stone=mix(stone,vec3(.14,.365,.32),smoothstep(.56,.71,grain+.06*sin(p.y*2.35)));
        vec3 mist=mix(vec3(.71,.81,.97),haze(dir),.33+halo(dir)*.65);
        float fog=exp(-length(v)*.011)*smoothstep(-14.,9.,alt);
        gl_FragColor=vec4(mix(mist,stone,fog),1.);
      }`
  })
  scene.add(g.mesh(mat))
}

export function heaven(scene,atlas,reduced=false){
  const env={time:{value:0},sun:{value:sunrise}}
  sky(scene,env)
  peaks(scene,env,reduced)
  banks(scene,env,atlas,reduced)
  return t=>{env.time.value=t}
}
