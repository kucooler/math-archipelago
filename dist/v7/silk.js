// Tailored surface responses for the same lit meshes, including the costume
// atlas and the painted strands that follow each skinned lock.
const skin=`
  vec3 medium=normalize((viewMatrix*vec4(-.79,.54,.53,0.)).xyz);
  float key=dot(normal,medium);
  float velvet=smoothstep(-.64,.94,key);
  vec3 wrap=mix(vec3(.52,.271,.205),vec3(1.28,1.172,1.01),velvet);
  vec3 scatter=vec3(1.,.36,.095)*pow(max(dot(normal,lightDir),0.),2.2);
  outgoingLight=diffuseColor.rgb*(wrap+scatter*.37)+totalSpecular*.38;
  outgoingLight+=edge*(.031+2.29*side)*vec3(1.,.51,.19);
`
const eyes=`
  vec3 warm=diffuseColor.rgb;
  float lid=smoothstep(.34,.72,warm.r)*(1.-smoothstep(.46,.68,warm.b));
  float l=.82+.34*smoothstep(-.21,.85,dot(normal,portraitDir));
  vec3 lidLight=mix(vec3(.83,.61,.52),vec3(1.24,1.14,1.06),smoothstep(-.48,.92,dot(normal,portraitDir)));
  outgoingLight=mix(warm*l,warm*lidLight,lid)+totalSpecular*.08;
`
const striations=`
  vec3 T=normalize(vFlow);
  float strand=vUv.x*199.+1.5*sin(vUv.y*14.)+.21*sin(vUv.x*426.);
  float fiber=.14*sin(strand)+.17*sin(strand*.68)+.12*sin(strand*2.11);
  fiber*=1.-smoothstep(2.,8.,fwidth(strand));
  vec3 H=normalize(eye+portraitDir);
  float hairLight=clamp(dot(normal,portraitDir)*.64+.44,.0,1.);
  float wave=dot(T,H)+.15*dot(normal,H);
  float sheen=exp(-wave*wave*12.)*.153*hairLight;
  float back=dot(T,normalize(eye+lightDir));
  float secondary=exp(-back*back*13.)*.36*side;
  outgoingLight=diffuseColor.rgb*(.44+1.42*hairLight+fiber)
    +(sheen*vec3(.92,.71,.58)+secondary*vec3(1.,.66,.34))*(.72+fiber)
    +edge*(.026+3.6*side)*vec3(1.,.47,.16);
`
const fabric=`
  float embroidery=smoothstep(.055,.32,diffuseColor.r-diffuseColor.b);
  vec3 thread=vec3(1.,.8,.42);
  float sparkle=pow(max(0.,dot(normal,normalize(eye+portraitDir))),21.);
  outgoingLight=outgoingLight*.83+diffuseColor.rgb*.18;
  outgoingLight+=embroidery*thread*(.075+.77*sparkle);
  outgoingLight+=edge*vec3(1.,.76,.59)*(.098+1.71*side);
`
export function shade(mat){
  const name=mat.name
  const response=name==='Hair Ink'?striations:/^(Apricot|Skin)$/.test(name)?skin:
    /^(Expression|Iris Enamel)$/.test(name)?eyes:mat.map?fabric:`
      outgoingLight+=edge*vec3(1.,.67,.35)*(.11+.86*side);
    `
  if(name==='Hair Ink'){
    mat.defines={...mat.defines,USE_UV:''}
    mat.roughness=.55
  }
  if(name==='Filigree'){mat.metalness=.39;mat.roughness=.29}
  mat.customProgramCacheKey=()=>name+'-silk'
  mat.onBeforeCompile=program=>{
    if(name==='Hair Ink'){
      program.vertexShader='varying vec3 vFlow;\n'+program.vertexShader.replace('#include <skinnormal_vertex>',`
        #include <skinnormal_vertex>
        vec3 fiberTangent=normalize(cross(objectNormal,mat3(skinMatrix)*tangent.xyz));
        vFlow=normalMatrix*fiberTangent;
      `)
      program.vertexShader='attribute vec4 tangent;\n'+program.vertexShader
      program.fragmentShader='varying vec3 vFlow;\n'+program.fragmentShader
    }
    program.fragmentShader=program.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 lightDir=normalize((viewMatrix*vec4(-.98,.44,-.53,0.)).xyz);
      vec3 portraitDir=normalize((viewMatrix*vec4(-.5,.68,.77,0.)).xyz);
      vec3 eye=normalize(vViewPosition);
      float edge=pow(max(0.,1.-abs(dot(normal,eye))),2.04);
      float side=smoothstep(-.24,.92,dot(normal,lightDir));
      ${response}
      float fire=smoothstep(.15,1.,dot(normal,lightDir));
      float gloss=pow(max(dot(normal,normalize(eye+lightDir)),.0),18.);
      outgoingLight+=(edge*fire*1.7+.052*fire+.18*gloss)*vec3(1.,.52,.18);
      outgoingLight/=1.+max(outgoingLight-.72,0.)*.46;
      #include <opaque_fragment>
    `)
  }
}
