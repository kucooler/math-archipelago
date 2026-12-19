// Colour in linear light. Skin and the mobile eyelids share the same
// lighting model and a continuous field of underlying surface normals.
const skin=`
  vec3 softDir=normalize((viewMatrix*vec4(-.67,.59,.67,0.)).xyz);
  float key=dot(normal,softDir);
  float warm=smoothstep(-.82,.99,key);
  float penumbra=1.-abs(2.*warm-1.);
  vec3 blush=diffuseColor.rgb;
  vec3 wrap=mix(vec3(.548,.333,.308),vec3(1.245,1.118,1.054),warm);
  vec3 scatter=vec3(1.,.29,.096)*pow(max(dot(normal,lightDir),0.),2.2);
  float highlight=max(dot(normal,normalize(eye+softDir)),0.);
  vec3 glossSkin=vec3(1.,.785,.627)*(.041*pow(highlight,17.)+.032*pow(highlight,61.));
  outgoingLight=blush*(wrap+scatter*.42+vec3(.064,-.033,-.031)*penumbra)
    +glossSkin+totalSpecular*.16;
  outgoingLight+=edge*(.036+1.77*side)*vec3(1.,.476,.155);
`
const eyes=`
  if(vLid>.5){
    ${skin}
  }else{
    float cornea=pow(max(dot(normal,normalize(eye+portraitDir)),0.),115.);
    outgoingLight=diffuseColor.rgb*(.794+.192*smoothstep(-.41,.91,dot(normal,portraitDir)));
    outgoingLight+=vec3(.33,.389,.503)*cornea*.276+totalSpecular*.061;
  }
`
const striations=`
  vec3 T=normalize(vFlow);
  // Transverse variation follows the guide's tangent. Fade very fine
  // fibres below their sampling frequency to avoid sparkle during motion.
  float strand=vUv.x*154.+1.19*sin(vUv.y*15.)+.28*sin(vUv.x*125.);
  float fiber=.168*sin(strand)+.146*sin(strand*.73)+.135*sin(strand*2.14);
  float band=1.-smoothstep(1.8,6.,fwidth(strand));
  fiber*=band;
  vec3 H=normalize(eye+portraitDir);
  float hairLight=clamp(dot(normal,portraitDir)*.59+.436,.0,1.);
  float wave=dot(T,H)+.11*dot(normal,H)+.045*fiber;
  float sheen=exp(-wave*wave*23.)*.136*hairLight;
  float back=dot(T,normalize(eye+lightDir))+.09;
  float secondary=exp(-back*back*29.)*.242*side;
  float tips=1.-smoothstep(.0,.43,vUv.y);
  outgoingLight=diffuseColor.rgb*(.55+1.49*hairLight+fiber+.11*tips)
    +(sheen*vec3(.71,.74,.92)+secondary*vec3(1.,.65,.32))*(.64+fiber)
    +edge*(.009+1.09*side)*vec3(1.,.48,.176);
`
const fabric=`
  float embroidery=smoothstep(.055,.32,diffuseColor.r-diffuseColor.b);
  vec3 thread=vec3(1.,.762,.32);
  float sparkle=pow(max(0.,dot(normal,normalize(eye+portraitDir))),27.);
  float warp=pow(max(0.,dot(normal,normalize(eye+lightDir))),8.);
  outgoingLight=outgoingLight*.854+diffuseColor.rgb*.114;
  outgoingLight+=embroidery*thread*(.052+.94*sparkle+.62*warp);
  outgoingLight+=edge*vec3(1.,.76,.59)*(.082+1.45*side);
`
export function shade(mat,girl){
  const name=mat.name
  const iris=name==='Iris Enamel',hair=name==='Hair Ink'
  const face=/^(Apricot|Skin|Expression|Iris Enamel)$/.test(name)
  const tint={
    Satin:'vec3(1.43,.45,.77)',
    Violet:'vec3(1.08,.798,1.05)',
    Brocade:'vec3(.74,.91,1.39)',
    Blue:'vec3(.72,.94,1.46)'
  }[name]
  const response=hair?striations:iris?eyes:name==='Expression'?`
    outgoingLight=diffuseColor.rgb*(.84+.23*smoothstep(-.31,.94,dot(normal,portraitDir)));
  `:face?skin:mat.map?fabric:`
    outgoingLight+=edge*vec3(1.,.67,.35)*(.11+.86*side);
  `
  if(hair){mat.defines={...mat.defines,USE_UV:''};mat.roughness=.55}
  if(name==='Filigree'){mat.metalness=.39;mat.roughness=.29}
  mat.customProgramCacheKey=()=>name+'-silk'
  mat.onBeforeCompile=program=>{
    if(face){
      // Keep the soft fringe shadow attached to the sculpt during turns.
      program.uniforms.browHeight={value:girl?1.377:1.248}
      program.vertexShader='varying vec3 vRest;\n'+program.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vRest=position;
      `)
      program.fragmentShader='varying vec3 vRest;uniform float browHeight;\n'+program.fragmentShader
    }
    if(iris){
      program.vertexShader='varying float vLid;\n'+program.vertexShader.replace('#include <skinnormal_vertex>',`
        vLid=step(.001,uv.x);
        if(vLid>.5){
          vec2 xy=(uv-.5)/.49;
          objectNormal=normalize(vec3(xy,sqrt(max(.0001,1.-dot(xy,xy)))));
        }
        #include <skinnormal_vertex>
      `)
      program.fragmentShader='varying float vLid;\n'+program.fragmentShader
    }
    if(hair){
      program.vertexShader='attribute vec4 tangent; varying vec3 vFlow;\n'+program.vertexShader.replace('#include <skinnormal_vertex>',`
        #include <skinnormal_vertex>
        vec3 guide=cross(objectNormal,mat3(skinMatrix)*tangent.xyz);
        vFlow=normalMatrix*(dot(guide,guide)>.001?normalize(guide):vec3(0.,1.,0.));
      `)
      program.fragmentShader='varying vec3 vFlow;\n'+program.fragmentShader
    }
    program.fragmentShader=program.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 lightDir=normalize((viewMatrix*vec4(-.98,.44,-.53,0.)).xyz);
      vec3 portraitDir=normalize((viewMatrix*vec4(-.5,.68,.77,0.)).xyz);
      vec3 eye=normalize(vViewPosition);
      float edge=pow(max(0.,1.-abs(dot(normal,eye))),2.04);
      float side=smoothstep(-.24,.92,dot(normal,lightDir));
      ${response}
      ${face?`
        float line=vRest.y-browHeight+.21*abs(vRest.x)+.006*sin(vRest.x*94.);
        float fringe=smoothstep(.01,.115,line);
        float temple=smoothstep(.066,.173,abs(vRest.x));
        outgoingLight*=1.-vec3(.33,.44,.49)*(fringe+.29*temple);
      `:''}
      ${tint?`
        float coloured=1.-smoothstep(.045,.33,diffuseColor.r-diffuseColor.b);
        outgoingLight*=mix(vec3(1.),${tint},coloured*float(silkTint.x<=0.));
      `:''}
      float fire=smoothstep(.15,1.,dot(normal,lightDir));
      float gloss=pow(max(dot(normal,normalize(eye+lightDir)),.0),18.);
      outgoingLight+=(edge*fire*1.7+.056*fire+.195*gloss)*vec3(1.,.52,.18)*${face?'.23':hair?'.42':'1.'};
      outgoingLight/=1.+max(outgoingLight-.72,0.)*.46;
      #include <opaque_fragment>
    `)
  }
}
