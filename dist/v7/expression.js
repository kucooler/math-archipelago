// The shared performer supplies the main expression, blink and head pose.
// These smaller changes run on the character's own clock. A blink only
// attenuates the eye shapes, never the smile on the separate mouth mesh.
const {sin,cos,exp,max,min,abs}=Math
const gaze=['LookLeft','LookRight','LookUp','LookDown']
export function expression(player,faces,girl){
  const meshes=faces.map(o=>({d:o.morphTargetDictionary,f:o.morphTargetInfluences}))
  const weights={},targets={}
  let gx=0,gy=0,attention=0,aimX=0,aimY=0
  function express(dt,t,welcome,gesture,cast){
    const a=player.name,idle=a==='Idle',pace=Math.min(1,player.speed/4.15)
    const joy=a==='Smile'||a==='Cheer'||a==='Wave'||a==='Wink'
    const phase=t*(girl?1.69:1.51)+(girl?1.42:0)
    const breath=.5+.5*sin(phase)
    const lift=.5+.5*sin(phase*.76+.6*sin(phase*1.6))
    const scan=.5+.5*sin(phase*1.39)
    const inhale=.5+.5*cos(t*5.4)
    const speak=a==='Wave'?gesture*(.5+.5*sin(t*13.6)):0
    // Delay eye motion a little behind a change of camera direction.
    const gain=1-exp(-16*dt)
    gx+=(aimX-gx)*gain;gy+=(aimY-gy)*gain
    const smile=(girl?.784:.821)+.091*breath+.048*sin(phase*2.53)
    targets.SoftSmile=idle?(1-welcome)*(.39+.29*lift):.21*pace
    targets.Grin=idle?(.12+.18*scan)*(1-welcome):.064*pace
    targets.SmirkR=a==='Wink'?.17*gesture:0
    targets.InnerUpR=a==='Think'?.47*gesture:.12*scan
    targets.InnerUpL=a==='Wonder'?.42*gesture:.19*lift
    targets.BrowArchL=cast*.33+.24*lift
    targets.BrowArchR=a==='Wink'?.34*gesture:.14*breath
    targets.OuterUpL=.19*scan
    targets.OuterDownR=pace*.19
    targets.SquintR=joy?.19*gesture:pace*.19+.06*welcome*breath
    targets.SquintL=joy?.18*gesture:pace*.16+.062*welcome*breath
    targets.VowelA=speak*.085+pace*inhale*.16
    targets.VowelU=cast*.095
    targets.VowelE=a==='Dance'?.085*gesture:0
    for(const key in targets)weights[key]=(weights[key]||0)+(targets[key]-(weights[key]||0))*gain
    for(const {d,f} of meshes){
      const open=1-(f[d.BlinkL]||f[d.BlinkR]||0)
      if(welcome>.0001&&d.Smile!=null)f[d.Smile]+=(open*smile-f[d.Smile])*welcome
      if(d.LookLeft!=null){
        const follow=max(welcome,idle?attention:0)
        const x=(girl?.11:-.105)*welcome+.082*sin(phase*.67)+gx
        const y=.116+.14*sin(.84*phase)+gy
        for(const key of gaze)f[d[key]]*=1-follow
        f[d[x<0?'LookLeft':'LookRight']]+=min(.89,abs(x))*open*follow
        f[d[y<0?'LookDown':'LookUp']]+=min(.85,abs(y))*open*follow
      }
      for(const key in weights)if(d[key]!=null)f[d[key]]=weights[key]*open
    }
  }
  express.focus=(angle,pitch,watch)=>{
    attention=watch&&cos(angle)>.19?.81:0
    aimX=attention*1.39*sin(angle)
    aimY=attention*1.42*sin(pitch)
  }
  return express
}
