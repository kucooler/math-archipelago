// The performer supplies the main action, natural blinks and speech pose.
// Overlay one performance per character. All timings are in seconds.
const {sin,cos,exp,max,min,abs}=Math
const gaze=['LookLeft','LookRight','LookUp','LookDown']
function ramp(t,a,b){
  const u=max(0,min(1,(t-a)/(b-a)))
  return u*u*(3-2*u)
}
const beat=(t,a,b,c,d)=>ramp(t,a,b)*(1-ramp(t,c,d))

export function expression(player,faces,girl){
  const meshes=faces.map(o=>({d:o.morphTargetDictionary,f:o.morphTargetInfluences}))
  const weights={},targets={},side=girl?-1:1
  let gx=0,gy=0,attention=0,aimX=0,aimY=0,watching=false,age=10
  let pitch=0,yaw=0,lean=0,look=0,up=0
  const pose={pitch,yaw,lean}
  function express(dt,t,welcome,gesture,cast){
    const a=player.name,idle=a==='Idle',pace=min(1,player.speed/4.15)
    const joy=a==='Smile'||a==='Cheer'||a==='Wave'||a==='Wink'
    const phase=t*(girl?1.69:1.51)+(girl?1.42:0)
    const breath=.5+.5*sin(phase)
    const lift=.5+.5*sin(phase*.76+.6*sin(phase*1.6))
    const scan=.5+.5*sin(phase*1.39)
    const inhale=.5+.5*cos(t*5.4)
    const speak=a==='Wave'?gesture*(.5+.5*sin(t*13.6)):0
    age+=dt
    // Notice the lens, raise the nearer brow first, then answer with a
    // smile. The younger child reacts faster, the older one tilts her head.
    const s=age*(girl?.91:1.09)
    const notice=idle?beat(s,.06,.29,.55,.85):0
    const reply=idle?beat(s,.46,.87,1.31,2.18):0
    const settle=idle?beat(s,1.26,1.61,1.85,2.57):0
    // Move the gaze in short fixations. The children meet each other's eyes
    // briefly, then return to the camera at slightly different times.
    const cycle=(t+(girl?0:.32))%7.47
    const free=idle?1-attention:0
    const exchange=free*beat(cycle,1.43,1.54,2.23,2.36)
    const wander=free*beat(cycle,4.48,4.59,5.17,5.27)
    const glance=exchange*.69-wander*.37
    const amused=free*beat(cycle,1.69,2.09,2.44,3.41)
    const gain=1-exp(-15*dt),quick=1-exp(-36*dt)
    gx+=(aimX-gx)*gain;gy+=(aimY-gy)*gain
    look+=(side*(glance+.17*notice-.082*reply)-look)*quick
    up+=(.14*side*exchange+.32*wander+.18*notice-.12*reply-up)*quick
    const smile=(girl?.775:.86)+.056*breath+.033*sin(phase*2.53)
    const smileWeight=min(1,max(.08,smile-.39*notice+.12*reply-.23*settle+.08*amused))
    const flick=.08*lift+.36*reply+.23*amused
    targets.SoftSmile=idle?(1-welcome)*(.44+.19*lift-.21*reply):.21*pace
    targets.Grin=idle?(.09+.14*scan+.19*reply)*(1-welcome):.064*pace
    targets.SmirkR=a==='Wink'?.48*gesture:idle?(girl?flick:.14*settle):0
    targets.SmirkL=idle?(girl?.13*settle:flick):0
    targets.InnerUpR=a==='Think'?.47*gesture:.09*scan+.58*notice
    targets.InnerUpL=a==='Wonder'?.42*gesture:.14*lift+.37*notice
    targets.BrowArchL=cast*.33+.13*lift+.29*amused+.28*reply
    targets.BrowArchR=a==='Wink'?.34*gesture:.11*breath+.35*notice
    targets.OuterUpL=.13*scan+.58*notice
    targets.OuterDownR=pace*.19+.19*settle+.11*reply
    targets.WideL=notice*.71
    targets.WideR=notice*.76
    targets.SquintR=joy?.21*gesture:pace*.19+.065*welcome*breath+.31*reply+.16*amused
    targets.SquintL=joy?.23*gesture:pace*.16+.058*welcome*breath+.23*reply+.19*amused
    targets.VowelA=speak*.085+pace*inhale*.16+.052*reply
    targets.VowelU=cast*.095
    targets.VowelE=a==='Dance'?.085*gesture:0
    for(const key in targets)weights[key]=(weights[key]||0)+(targets[key]-(weights[key]||0))*gain
    for(const {d,f} of meshes){
      const open=1-(f[d.BlinkL]||f[d.BlinkR]||0)
      if(d.Smile!=null){
        if(welcome>.0001)f[d.Smile]+=(open*smileWeight-f[d.Smile])*welcome
        if(idle)f[d.Smile]+=open*(1-welcome)*(.53*reply+.19*amused)
      }
      if(d.LookLeft!=null){
        const follow=max(welcome,idle?max(.67,attention):0)
        const x=-side*.662*welcome*(1-.66*attention)+.034*sin(phase*.67)+gx+look
        const y=.072+.065*sin(.84*phase)+gy+up
        for(const key of gaze)f[d[key]]*=1-follow
        f[d[x<0?'LookLeft':'LookRight']]+=min(.89,abs(x))*open*follow
        f[d[y<0?'LookDown':'LookUp']]+=min(.85,abs(y))*open*follow
      }
      for(const key in weights)if(d[key]!=null)f[d[key]]=weights[key]*open
    }
    // The head catches up with the eyes instead of snapping in lockstep.
    const slow=1-exp(-7.8*dt)
    pitch+=(-.047*notice+.061*reply-.035*settle-.035*up-pitch)*slow
    yaw+=((idle?.144*gx+.185*look:0)-yaw)*slow
    lean+=(side*((girl?.092:.061)*reply+.048*amused-.026*notice)-lean)*slow
    pose.pitch=pitch;pose.yaw=yaw;pose.lean=lean
    return pose
  }
  express.focus=(angle,pitch,watch)=>{
    if(watch&&!watching)age=0
    watching=watch
    attention=watch&&cos(angle)>.19?.9:0
    aimX=attention*1.17*sin(angle)
    aimY=attention*1.27*sin(pitch)
  }
  return express
}
