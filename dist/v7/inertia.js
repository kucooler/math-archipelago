import * as T from '../three.min.js'

const {sin,cos,PI,abs,exp}=Math
const fall=[.086,.159,.135,.076]
const clamp=(n,limit)=>Math.max(-limit,Math.min(limit,n))

// Stable, damped second-order response at both 30 and 60 Hz. Keeping the
// previous velocity gives the tips a small follow-through after braking.
export class Spring {
  constructor(frequency,damping){
    this.w=frequency;this.z=damping
    this.x=this.v=0
  }
  step(target,dt){
    const rate=this.w,d=this.z*rate
    const f=rate*Math.sqrt(1-this.z*this.z),atten=exp(-dt*d)
    const s=sin(f*dt)/f,c=cos(f*dt)
    const x=this.x-target,v=this.v
    this.x=target+atten*(x*c+(v+d*x)*s)
    this.v=atten*(v*c-(x*rate*rate+d*v)*s)
    return this.x
  }
}

// Angular offsets are expressed in the character's bind space, not the
// different rolled local axes of the authored armature.
export function inertia(body,player,girl){
  const motor=[],side=girl?1:-1
  const q=new T.Quaternion(),delta=new T.Quaternion(),rot=body.rotation.clone()
  body.updateMatrixWorld(true)
  const inverse=body.getWorldQuaternion(new T.Quaternion()).invert()
  function node(name){
    const bone=body.getObjectByName(name)
    if(!bone)return ()=>{}
    const base=bone.quaternion.clone()
    const basis=bone.getWorldQuaternion(new T.Quaternion()).premultiply(inverse)
    const back=basis.clone().invert()
    motor.push({bone,base})
    return (x,y,z)=>{
      base.copy(bone.quaternion)
      q.setFromEuler(rot.set(x,y,z))
      delta.copy(back).multiply(q).multiply(basis)
      bone.quaternion.multiply(delta)
    }
  }
  const pony=['Ponytail','Plume1','Plume2','Plume3'].map(node)
  const nape=node('Nape'),head=node('Head')
  const layers=['R','L'].map((end,i)=>({
    tail:node('HemTrain'+end),hem:node('HemFront'+end),
    edge:new Spring(12.4+i,.64),roll:new Spring(15+i,.69),
    sign:i*2-1,fringe:node('Sweep'+end),back:node('Train'+end),front:node('Front'+end),
    pendant:node('Pendant'+end),tassel:node('Tassel'+end),lock:node('Temple'+end),
    cloth:['Silk','Ribbon'].map(k=>[0,1,2].map(j=>node(k+j+end)))
  }))
  const gust=new Spring(16,.73),brake=new Spring(14,.59),turn=new Spring(13,.7)
  const springs=[24,20,17,15].map(w=>({trail:new Spring(w,.72),bend:new Spring(w,.69)}))
  let yaw=body.rotation.y,lastSpeed=0,breath=side*1.2,previousY=0,vertical=0
  const hips=body.getObjectByName('Hips')
  function restore(){
    for(const {bone,base} of motor)bone.quaternion.copy(base)
  }
  function update(dt,welcome=0,look){
    if(dt<=0)return
    if(look)head(look.pitch,look.yaw,look.lean)
    const speed=player.speed
    const diff=body.rotation.y-yaw
    const velocity=Math.atan2(sin(diff),cos(diff))/dt
    yaw=body.rotation.y
    const pace=gust.step(Math.min(1.1,speed/4.15),dt)
    const brakeLag=brake.step(clamp((speed-lastSpeed)/dt*.044,1),dt)
    const twist=turn.step(clamp(velocity*.117,1),dt)
    lastSpeed=speed
    const y=body.position.y+hips.position.y
    const rise=previousY?clamp((y-previousY)/dt,2.3):0
    previousY=y
    vertical+=(rise-vertical)*(1-exp(-dt*14))
    breath+=dt*(1.57+.42*pace)
    const phase=player.stride*PI*2
    const wind=.46*sin(breath)+.21*sin(2.41*breath+side)
    const step=sin(phase*2-.41)*pace
    let trail=pace+.28*brakeLag
    let bend=-.57*twist+.24*pace*sin(phase)+.21*wind
    for(let j=0;j<4;j++){
      const spring=springs[j]
      trail=spring.trail.step(trail,dt)
      bend=spring.bend.step(bend,dt)
      const flap=sin(phase*2-j*.76)*pace
      if(girl){
        const wave=.126*sin(breath*1.66-.93*j)+.045*sin(breath*2.5-1.27*j)
        // The ponytail rolls behind the shoulder in a sprint. Its root
        // remains on the knot while the other joints trail successively.
        const hang=(.98-.57*welcome)*(1-.78*Math.min(1,trail))
        pony[j](.026*trail-.024*vertical+.042*flap,
                (j===0?.29:.064)*trail+.168*bend,
                .017*trail+.048*flap+.117*bend+.36*wave-fall[j]*hang)
      }
      if(j===3)break
      for(const a of layers){
        const s=a.sign
        for(let i=0;i<2;i++){
          const ripple=sin(phase*2-.92*j+i*.85+s*.57)
          const lift=.052*wind+.103*trail+.065*pace*ripple-.038*vertical
          const drag=s*(.102*trail+.025*brakeLag)+.16*bend
          const hang=(1-welcome)*Math.max(0,1-trail)
          const wave=.034*sin(2*breath+i-j)+.059*pace*ripple-.095*hang
          a.cloth[i][j](lift*(j===0?.54:1),drag,s*wave)
        }
      }
    }
    nape(.07*pace+.053*brakeLag+.038*step-.041*vertical,-.047*twist,.041*wind)
    for(const a of layers){
      const s=a.sign
      const sweep=pace*sin(phase+s*.68)
      const eddy=.56*sin(breath*2.6+s*.94)+.44*sin(breath*3.15+s)
      a.fringe(-.05*pace-.049*step+.02*vertical-.019*eddy,-.055*twist+.026*wind,
               s*(.033*wind+.047*pace+.026*brakeLag)+.029*sweep+.017*eddy)
      // Secondary cloth offsets stay outside the knee-following envelope.
      const drag=.04*trail+.038*abs(twist)+.022*abs(brakeLag)
      const sway=.044*bend+.015*wind
      a.front(-.012*abs(step),sway,s*(drag+.01*sweep))
      a.back(drag+.018*step,sway,s*(drag+.012*sweep))
      // The weighted border follows the upper panel with a delay. Side
      // bias follows the turn, while gravity returns the hem after stopping.
      const cross=a.edge.step(.058*wind-.119*twist+.06*sweep,dt)
      const roll=a.roll.step(.089*brakeLag-.043*vertical+.052*step+.018*eddy,dt)
      a.tail(.068*pace+roll,.64*cross,cross+s*.022*pace)
      a.hem(-.012*pace-.48*roll,.4*cross,.61*cross+s*.009*pace)
      a.tassel(.115*brakeLag+.051*step,.074*bend,.086*twist+.044*sweep)
      a.pendant(.074*brakeLag+.04*step,.079*bend,.106*twist+.025*sweep)
      a.lock(.061*pace+.084*brakeLag,.039*wind,.09*twist+.024*step)
    }
  }
  return {restore,update}
}
