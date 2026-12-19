import {irradiance} from './radiance.js'
import {filaments} from './filaments.js?v=12.1'

// Feather the light terminator over progressively wider red, green and
// blue lobes. The sculpted lids share the cheek's normal and diffuse wrap.
const skin=`
  vec3 keyDir=normalize((viewMatrix*vec4(-.51,.63,.69,0.)).xyz);
  vec3 moon=normalize((viewMatrix*vec4(.82,.3,-.29,0.)).xyz);
  // A broad bounce from the pale paving fills the face turned away
  // from the sun. Keep a soft directional key on the bridge of the nose.
  vec3 bounceDir=normalize(eye+.23*keyDir+vec3(0.,.34,0.));
  float front=smoothstep(-.58,.9,dot(normal,bounceDir));
  float princess=smoothstep(1.29,1.35,browHeight);
  float nl=dot(normal,keyDir),back=dot(normal,lightDir);
  vec3 wrap=smoothstep(vec3(-.81,-.53,-.41),vec3(1.05,1.,.97),vec3(nl));
  float cavity=max(0.,.49-field.y);
  float curve=max(0.,field.y-.53);
  float helix=smoothstep(.102,.124,abs(vRest.x))*(1.-smoothstep(.042,.093,vRest.z));
  float shell=1.-smoothstep(.008,.82,field.x);
  float detail=(1.-helix)*(1.-smoothstep(.044,.128,field.x));
  float thin=shell*(.21+.79*helix)*(1.-detail);
  float scattering=smoothstep(-.55,.81,back);
  float rim=pow(max(0.,1.-abs(dot(normal,eye))),2.45);
  vec3 tint=diffuseColor.rgb;
  vec3 fill=vec3(.262,.166,.108)+vec3(.056,.07,.099)*max(dot(normal,moon),0.);
  vec3 broad=fill+wrap*vec3(.57,.514,.501);
  broad+=front*vec3(.364,.345,.297)*(1.26-.6*scattering);
  // Reduce blue skylight on the sunlit cheek. The sheltered forehead
  // and sockets receive wider wrap from the steps on the opposite bank.
  broad+=bounceIrradiance*vec3(.138,.103,.081);
  float upper=smoothstep(-.101,.01,vRest.y-browHeight);
  float forward=smoothstep(.043,.108,vRest.z);
  broad+=upper*forward*vec3(.326,.293,.202)*(1.-princess);
  broad*=mix(vec3(1.165,1.145,1.094),vec3(.895,.751,.89),princess);
  float flash=max(dot(normal,normalize(keyDir+eye)),0.);
  float cheek=pow(flash,14.);
  vec3 silk=vec3(1.,.787,.623)*(.034*cheek+.019*pow(flash,74.))*(1.-detail);
  vec3 peach=vec3(1.,.245,.085);
  vec3 bounce=vec3(1.,.524,.283)*pow(max(-normal.y,0.),2.)*.124;
  // The light path is shortest in the ear helix and across the nose.
  vec3 transmission=peach*(thin*.76+curve*.19)*(1.-detail)*(.22+.78*scattering);
  float rimKey=scattering*scattering*(.037+rim*1.08)
        +sunward*edge*(.655+.36*helix);
  outgoingLight=tint*(broad+bounce+vec3(.076,.016,.006)*scattering)
              +silk+transmission*(.42+.58*clearSun);
  outgoingLight*=1.-vec3(.29,.51,.61)*cavity;
  outgoingLight*=1.-.082*detail;
  vec2 p=vec2(abs(vRest.x)-.068,vRest.y-browHeight+.053);
  float flush=exp(-dot(p*vec2(30.,45.),p*vec2(30.,45.)))*smoothstep(.066,.121,vRest.z);
  outgoingLight*=vec3(1.,1.-.125*flush,1.-.071*flush);
  // A peach bounce from below fades around the jaw and the cheek hollows.
  float jaw=smoothstep(.064,.12,browHeight-vRest.y);
  outgoingLight+=tint*vec3(.094,.071,.039)*jaw*smoothstep(-.6,.5,nl);
  outgoingLight+=vec3(.019,.011,.004)*flush*cheek;
  // A subtle contact shadow turns the round cheeks into the lower jaw.
  vec2 hollow=vec2(abs(vRest.x)-.066,vRest.y-browHeight+.097)*vec2(22.,41.);
  outgoingLight*=1.-vec3(.065,.165,.207)*forward*exp(-dot(hollow,hollow));
  // Occlusion deepens on the underside and continues onto the neck.
  float under=smoothstep(.097,.159,browHeight-vRest.y);
  float throat=1.-smoothstep(.051,.104,vRest.z);
  outgoingLight*=1.-under*vec3(.32,.49,.59)*max(throat,smoothstep(.28,.95,-normal.y));
  vec2 tip=vec2(vRest.x,vRest.y-browHeight+.05+.004*princess);
  vec2 nasal=tip*vec2(52.,63.);
  float slope=exp(-dot(nasal,nasal))*forward;
  float alar=exp(-pow(abs(tip.x)*44.,2.))*forward;
  float upperEdge=tip.y-.006+10.816*tip.x*tip.x;
  float crease=1.-smoothstep(.0003,.0047,abs(upperEdge));
  outgoingLight*=1.-vec3(.177,.317,.355)*alar*crease;
  outgoingLight+=vec3(1.,.74,.53)*slope*(.023+.39*pow(flash,10.));
  outgoingLight+=vec3(1.,.82,.6)*slope*sunward*princess*.42;
  // Warm reflected colour belongs on the cheeks, not on the pupil.
  float apple=exp(-dot(p*vec2(32.,48.),p*vec2(32.,48.)))*forward;
  outgoingLight=mix(outgoingLight,vec3(1.,.30,.202+.055*princess),apple*(.118+.202*princess));
  outgoingLight*=1.-vec3(.075,.164,.148)*princess*(1.-upper)*smoothstep(.054,.123,vRest.z);
  outgoingLight+=vec3(1.,.55,.25)*rimKey*(.248+.825*clearSun)*(1.-.49*helix)+vec3(.078,.092,.14)*rim*(1.-side);
`
const eyes=`
  if(vLid>.5){
    ${skin}
  }else{
    vec3 catchLight=normalize(eye+portraitDir);
    float reflection=max(dot(normal,catchLight),0.);
    vec3 enamel=diffuseColor.rgb;
    float amber=smoothstep(.012,.18,enamel.r-enamel.b);
    vec3 horizon=vec3(.106,.097,.121)*pow(reflection,25.);
    outgoingLight=enamel*(.815+.23*smoothstep(-.56,.76,dot(normal,portraitDir)))
      *mix(.812,1.065,smoothstep(.125,.675,enamel.g))
      +vec3(.028,.009,.001)*amber+horizon*.22;
    float glint=pow(reflection,205.);
    outgoingLight+=vec3(1.,.949,.972)*(.054*glint+.026*glint*glint);
    outgoingLight+=vec3(.009,.006,.003)*pow(reflection,11.)*(1.-enamel.r);
  }
`
const striations=`
  vec3 T=normalize(vFlow+vec3(.0001));
  vec4 fibres=texture2D(comb,vec2(vUv.x,vUv.y*.77));
  float clump=2.*fibres.a-1.;
  float streak=(fibres.r-.49)*1.13+.18*clump;
  float tilt=(fibres.g-.49)*.186+.13*clump;
  float variation=.47+fibres.b*1.62+.13*clump;
  vec3 sky=normalize((viewMatrix*vec4(.51,.78,.36,0.)).xyz);
  float faceLight=smoothstep(-.46,.96,dot(normal,portraitDir));
  float scatter=smoothstep(-.46,.98,dot(normal,lightDir));
  // Two displaced longitudinal lobes for the cool skylight and gold rim.
  float spec=dot(T,normalize(eye+sky))+tilt+.068;
  float sun=dot(T,normalize(eye+lightDir))-.085+.92*tilt;
  vec3 shell=normalize(vSurface);
  float facing=smoothstep(-.11,.81,dot(shell,tangentSun));
  float mirror=exp(-spec*spec*34.)*(.31+.69*max(dot(normal,sky),0.));
  float copper=exp(-sun*sun*25.)*scatter;
  float fine=exp(-sun*sun*115.)*scatter;
  float fall=1.-smoothstep(.0,.58,vUv.y);
  float pigment=max(.32,.92+streak*1.47+.29*fall);
  vec3 root=diffuseColor.rgb*(.43+faceLight*.98+.42*scatter+.12*bounceIrradiance);
  vec3 reflection=vec3(.077,.064,.065)*mirror+vec3(.482,.267,.139)*copper*(.28+.72*clearSun);
  vec3 firelight=vec3(1.,.538,.205);
  // Confine direct transmission to the outline of the hair mass. A
  // lock in the middle of the fringe must not acquire a gold border.
  float golden=scatter*(.027+1.21*facing);
  float sideGlow=golden*golden*(.164+.629*edge)
    +sunward*edge*(.054+facing*(1.20+fall*.71));
  outgoingLight=root*pigment+reflection*variation*max(.1,.56+streak)*(.64+.59*facing)
    +firelight*(.25+.94*clearSun)*(sideGlow*(.84+streak+.28*fall)+.149*fine*variation*facing)
    +vec3(1.,.6,.27)*(.014+.51*clearSun)*edge*pow(facing,2.)*(.32+fall*2.1)
    +vec3(.059,.049,.052)*pow(max(dot(shell,sky),0.),3.)*mirror*variation
    +vec3(.05,.067,.103)*edge*(1.-smoothstep(.16,.85,dot(shell,eye)))*(1.-side);
`
const fabric=`
  float embroidery=smoothstep(.055,.32,diffuseColor.r-diffuseColor.b);
  vec3 thread=vec3(1.,.762,.32);
  // The gold yarn is raised slightly above the damask. Use neighbouring
  // fragment heights to pick up edges in the same filtered atlas sample.
  float loft=dot(diffuseColor.rgb,vec3(.45,.43,.12))*embroidery;
  vec3 relief=normalize(normal-vec3(dFdx(loft),dFdy(loft),0.)*.78);
  float sparkle=pow(max(0.,dot(relief,normalize(eye+portraitDir))),27.);
  float warp=pow(max(0.,dot(relief,normalize(eye+lightDir))),8.);
  // Grazing light runs across the weave, not across the entire panel.
  float grazing=1.-abs(dot(normal,eye));
  float nap=pow(max(0.,grazing),1.7)*smoothstep(-.26,.8,dot(normal,portraitDir));
  vec3 yarn=sqrt(max(diffuseColor.rgb,vec3(.001)));
  float roll=smoothstep(-.44,.89,dot(normal,portraitDir));
  outgoingLight=outgoingLight*(.67+.22*roll)+diffuseColor.rgb*.082;
  outgoingLight+=yarn*(.22*nap+.098*pow(roll,7.));
  outgoingLight+=embroidery*thread*(.064+.87*sparkle+.55*warp);
  outgoingLight+=edge*vec3(1.,.76,.59)*(.054+.73*side);
`
export function shade(mat,girl,lighting){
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
    Object.assign(program.uniforms,lighting.uniforms)
    program.fragmentShader='uniform vec4 incoming,firstMoment;\n'+irradiance+program.fragmentShader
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
      vec3 bounceIrradiance=diffuseGI(incoming,firstMoment,inverseTransformDirection(normal,viewMatrix));
      float clearSun=incoming.a;
      ${response}
      ${face?`
        float line=vRest.y-browHeight+.228*abs(vRest.x)+.007*sin(vRest.x*94.);
        float fringe=smoothstep(-.021,.094,line);
        float temple=smoothstep(.066,.173,abs(vRest.x));
        outgoingLight*=1.-vec3(.083,.134,.177)*min(1.,fringe+.27*temple);
      `:''}
      ${tint?`
        float coloured=1.-smoothstep(.045,.33,diffuseColor.r-diffuseColor.b);
        outgoingLight*=mix(vec3(1.),${tint},coloured*float(silkTint.x<=0.));
      `:''}
      float fire=smoothstep(.15,1.,dot(normal,lightDir));
      float gloss=pow(max(dot(normal,normalize(eye+lightDir)),.0),18.);
      outgoingLight+=(edge*fire*1.46+.046*fire+.18*gloss)*vec3(1.,.52,.18)*(.13+.87*clearSun)*${face?'.119':hair?'.015':mat.map?'.52':'1.'};
      // Preserve a low floor for readability in the unlit inner sanctuary.
      vec3 exposed=vec3(.593+.121*clearSun+.173*firstMoment.a)+.171*bounceIrradiance;
      outgoingLight*=exposed;
      // The sun disappears under the roof. Shift the key toward the
      // warmer reflected light at the columns without crushing the eyes.
      vec3 colourCast=incoming.rgb/max(.12,dot(incoming.rgb,vec3(.21,.72,.07)));
      outgoingLight*=mix(vec3(1.),clamp(colourCast,.65,1.61),.23*(1.-clearSun));
      outgoingLight+=diffuseColor.rgb*bounceIrradiance*${hair?'.13':face?'.051':'.09'};
      outgoingLight/=1.+max(outgoingLight-.72,0.)*.46;
      #include <opaque_fragment>
    `)
  }
}
