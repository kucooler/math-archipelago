import {filaments} from './filaments.js'

// Feather the light terminator over progressively wider red, green and
// blue lobes. The sculpted lids share the cheek's normal and diffuse wrap.
const skin=`
  vec3 keyDir=normalize((viewMatrix*vec4(-.51,.63,.69,0.)).xyz);
  vec3 moon=normalize((viewMatrix*vec4(.82,.3,-.29,0.)).xyz);
  float nl=dot(normal,keyDir),back=dot(normal,lightDir);
  vec3 wrap=smoothstep(vec3(-.81,-.53,-.41),vec3(1.05,1.,.97),vec3(nl));
  float cavity=max(0.,.49-field.y);
  float curve=max(0.,field.y-.53);
  float helix=smoothstep(.102,.124,abs(vRest.x))*(1.-smoothstep(.042,.093,vRest.z));
  float shell=1.-smoothstep(.008,.82,field.x);
  float detail=(1.-helix)*(1.-smoothstep(.044,.128,field.x));
  float thin=shell*(.21+.79*helix)*(1.-detail);
  float scattering=smoothstep(-.55,.81,back);
  float rim=pow(max(0.,1.-abs(dot(normal,eye))),2.7);
  vec3 tint=diffuseColor.rgb;
  vec3 fill=vec3(.368,.288,.267)+vec3(.036,.069,.135)*max(dot(normal,moon),0.);
  vec3 broad=fill+wrap*vec3(.806,.733,.708);
  float flash=max(dot(normal,normalize(keyDir+eye)),0.);
  float cheek=pow(flash,14.);
  vec3 silk=vec3(1.,.787,.623)*(.036*cheek+.028*pow(flash,74.))*(1.-detail);
  vec3 peach=vec3(1.,.245,.085);
  vec3 bounce=vec3(1.,.524,.283)*pow(max(-normal.y,0.),2.)*.124;
  // The light path is shortest in the ear helix and across the nose.
  vec3 transmission=peach*(thin*.76+curve*.19)*(1.-detail)*(.22+.78*scattering);
  float rimKey=scattering*scattering*(.056+rim*1.37)
        +sunward*edge*(.871+.305*helix);
  outgoingLight=tint*(broad+bounce+vec3(.123,.028,.009)*scattering)
              +silk+transmission;
  outgoingLight*=1.-vec3(.293,.482,.51)*cavity;
  outgoingLight*=1.-.082*detail;
  vec2 p=vec2(abs(vRest.x)-.068,vRest.y-browHeight+.053);
  float flush=exp(-dot(p*vec2(30.,45.),p*vec2(30.,45.)))*smoothstep(.066,.121,vRest.z);
  outgoingLight*=vec3(1.,1.-.16*flush,1.-.111*flush);
  outgoingLight+=vec3(1.,.513,.194)*rimKey+vec3(.067,.065,.071)*rim*(1.-side);
`
const eyes=`
  if(vLid>.5){
    ${skin}
  }else{
    vec3 catchLight=normalize(eye+portraitDir);
    float reflection=max(dot(normal,catchLight),0.);
    vec3 enamel=diffuseColor.rgb;
    float amber=smoothstep(.012,.18,enamel.r-enamel.b);
    vec3 horizon=vec3(.127,.172,.232)*pow(reflection,25.);
    outgoingLight=enamel*(.736+.24*smoothstep(-.56,.76,dot(normal,portraitDir)))
      +vec3(.103,.027,.004)*amber+horizon*.31;
    outgoingLight+=vec3(1.,.949,.972)*(.43*pow(reflection,278.));
  }
`
const striations=`
  vec3 T=normalize(vFlow+vec3(.0001));
  vec3 fibres=texture2D(comb,vec2(vUv.x,vUv.y*.63)).rgb;
  float streak=fibres.r-.49;
  float tilt=(fibres.g-.49)*.181;
  float variation=.64+fibres.b*1.29;
  vec3 sky=normalize((viewMatrix*vec4(.51,.78,.36,0.)).xyz);
  float faceLight=smoothstep(-.46,.96,dot(normal,portraitDir));
  float scatter=smoothstep(-.46,.98,dot(normal,lightDir));
  // Two displaced longitudinal lobes for the cool skylight and gold rim.
  float spec=dot(T,normalize(eye+sky))+tilt+.068;
  float sun=dot(T,normalize(eye+lightDir))-.085+.92*tilt;
  vec3 shell=normalize(vSurface);
  float facing=smoothstep(-.11,.81,dot(shell,tangentSun));
  float mirror=exp(-spec*spec*42.)*(.35+.65*max(dot(normal,sky),0.));
  float copper=exp(-sun*sun*25.)*scatter;
  float fine=exp(-sun*sun*115.)*scatter;
  float fall=1.-smoothstep(.0,.47,vUv.y);
  float pigment=1.+streak*1.25+.23*fall;
  vec3 root=diffuseColor.rgb*(.53+faceLight*1.16+.48*scatter);
  vec3 reflection=vec3(.103,.103,.131)*mirror+vec3(.387,.218,.104)*copper;
  vec3 firelight=vec3(1.,.538,.205);
  // Confine direct transmission to the outline of the hair mass. A
  // lock in the middle of the fringe must not acquire a gold border.
  float golden=scatter*(.043+1.09*facing);
  float sideGlow=golden*golden*(.164+.629*edge)
    +sunward*edge*(.054+facing*(1.20+fall*.71));
  outgoingLight=root*pigment+reflection*variation*(.57+streak)*(.55+.54*facing)
    +firelight*(sideGlow*(.84+streak+.28*fall)+.126*fine*variation*facing)
    +vec3(.057,.079,.14)*edge*(1.-smoothstep(.16,.85,dot(shell,eye)))*(1.-side);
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
  if(hair||name==='Apricot')mat.defines={...mat.defines,USE_UV:''}
  if(hair)mat.roughness=.55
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
      program.uniforms.comb={value:filaments()}
      program.uniforms.centreY={value:girl?1.377:1.248}
      program.vertexShader='attribute vec4 tangent; varying vec3 vFlow,vSurface; uniform float centreY;\n'+program.vertexShader.replace('#include <skinnormal_vertex>',`
        #include <skinnormal_vertex>
        vSurface=normalMatrix*(mat3(skinMatrix)*(position-vec3(0.,centreY,-.022)));
        vec3 guide=cross(objectNormal,mat3(skinMatrix)*tangent.xyz);
        vFlow=normalMatrix*(dot(guide,guide)>.001?normalize(guide):vec3(0.,1.,0.));
      `)
      program.fragmentShader='varying vec3 vFlow,vSurface; uniform sampler2D comb;\n'+program.fragmentShader
    }
    // Opaque skin marks the linear colour target's spare alpha channel.
    // The lens reads coverage to stop diffusion across the eye and lip lines.
    if(iris||name==='Apricot'||name==='Skin'){
      program.fragmentShader=program.fragmentShader.replace('#include <dithering_fragment>',`
        #include <dithering_fragment>
        gl_FragColor.a=${iris?'1.-vLid':'0.'};
      `)
    }
    program.fragmentShader=program.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 lightDir=normalize((viewMatrix*vec4(-.98,.44,-.53,0.)).xyz);
      vec3 portraitDir=normalize((viewMatrix*vec4(-.5,.68,.77,0.)).xyz);
      vec3 eye=normalize(vViewPosition);
      float edge=pow(max(0.,1.-abs(dot(normal,eye))),2.04);
      float side=smoothstep(-.24,.92,dot(normal,lightDir));
      // A wide source is still reflected by a grazing surface when its centre
      // is hidden by the head. Project it onto the plane facing the viewer.
      vec3 tangentSun=lightDir-eye*dot(eye,lightDir);
      float sunward=smoothstep(.015,.514,dot(normal,tangentSun));
      ${face?`vec2 field=${name==='Apricot'?'vec2(vUv.x,1.-vUv.y)':'vec2(1.,.5)'};`:''}
      ${response}
      ${face?`
        float line=vRest.y-browHeight+.228*abs(vRest.x)+.007*sin(vRest.x*94.);
        float fringe=smoothstep(-.021,.094,line);
        float temple=smoothstep(.066,.173,abs(vRest.x));
        outgoingLight*=1.-vec3(.409,.56,.63)*min(1.,fringe+.32*temple);
      `:''}
      ${tint?`
        float coloured=1.-smoothstep(.045,.33,diffuseColor.r-diffuseColor.b);
        outgoingLight*=mix(vec3(1.),${tint},coloured*float(silkTint.x<=0.));
      `:''}
      float fire=smoothstep(.15,1.,dot(normal,lightDir));
      float gloss=pow(max(dot(normal,normalize(eye+lightDir)),.0),18.);
      outgoingLight+=(edge*fire*1.7+.056*fire+.195*gloss)*vec3(1.,.52,.18)*${face?'.119':hair?'.015':'1.'};
      outgoingLight/=1.+max(outgoingLight-.72,0.)*.46;
      #include <opaque_fragment>
    `)
  }
}
