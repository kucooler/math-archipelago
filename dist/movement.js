// Positions in metres, time in seconds except for timestamped snapshots.
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
const ease=(rate,dt)=>-Math.expm1(-rate*dt)
const delta=a=>Math.atan2(Math.sin(a),Math.cos(a))
export const turn=(yaw,desired,dt,rate=14)=>yaw+delta(desired-yaw)*ease(rate,dt)
export const gait=(speed,previous)=>speed<(previous==='Idle'?.09:.045)?'Idle':
  speed>(previous==='Run'?2.15:2.51)?'Run':'Walk'

// Track a slot a little behind one shoulder. As a door or bridge narrows,
// give up the side offset. Keep a short, distance-sampled route so a partner
// can follow around a corner instead of beelining into a wall.
export function escort(side,step,walkable,initial={}){
  const trail=Array.from({length:96},()=>({x:0,z:0}))
  let passing=0
  let cursor=0,count=0,heading=initial.heading||0,spread=1,vx=0,vz=0,lastX=initial.x||0,lastZ=initial.z||0
  function clear(p,x,z){
    const dx=x-p.x,dz=z-p.z,n=Math.ceil(Math.hypot(dx,dz)/.16)
    for(let i=1;i<=n;i++)if(!walkable(p.x+dx*i/n,p.z+dz*i/n))return false
    return true
  }
  function remember(x,z){
    const prev=trail[cursor]
    if(count&&Math.hypot(prev.x-x,prev.z-z)<.115)return
    cursor=(cursor+1)%trail.length
    trail[cursor].x=x;trail[cursor].z=z
    count=Math.min(count+1,trail.length)
  }
  return (actor,leader,dt,place,hold=false)=>{
    const p=actor.position,h=leader.position,yaw=leader.rotation.y
    const lx=h.x-lastX,lz=h.z-lastZ,travel=Math.hypot(lx,lz)
    lastX=h.x;lastZ=h.z
    if(place||travel>3.5){
      // Spawn or explicit "return to square". Ordinary catch-up never warps.
      heading=actor.rotation.y=yaw
      passing=vx=vz=count=0;spread=1
      p.x=h.x;p.z=h.z
      for(const a of [side*1.84,-side*1.84,Math.PI,0]){
        const x=h.x+1.82*Math.sin(yaw+a),z=h.z+1.82*Math.cos(yaw+a)
        if(clear(h,x,z)){p.x=x;p.z=z;break}
      }
      remember(h.x,h.z)
      return 0
    }
    remember(h.x,h.z)
    if(travel>.0002)heading=turn(heading,Math.atan2(lx,lz),dt,6)
    const fx=Math.sin(heading),fz=Math.cos(heading)
    // When the leader stops against a wall (e.g. the imperial dais),
    // test the space abreast instead of requiring a step into that wall.
    let width=1
    const ahead=clear(h,h.x+fx*.45,h.z+fz*.45)?.45:0
    for(;width>0;width-=.25){
      const w=width*1.84*side
      if(clear(h,h.x+fz*w-fx*.43,h.z-fx*w-fz*.43)&&
        clear(h,h.x+fz*w+fx*ahead,h.z-fx*w+fz*ahead))break
    }
    spread+=(width-spread)*ease(width<spread?10:4,dt)
    const w=side*spread*1.84,back=1.49-1.06*spread
    let x=h.x+fz*w-fx*back,z=h.z-fx*w-fz*back
    const gap=Math.hypot(h.x-p.x,h.z-p.z)
    if(!clear(p,x,z)){
      let found=false
      for(let j=0;j<count;j++){
        const q=trail[(cursor-j+trail.length)%trail.length]
        if(!clear(p,q.x,q.z))continue
        if(gap>1.33||Math.hypot(q.x-h.x,q.z-h.z)>.89){
          x=q.x;z=q.z;found=true;break
        }
      }
      if(!found){x=p.x;z=p.z}
    }
    let dx=x-p.x,dz=z-p.z
    const distance=Math.hypot(dx,dz)
    // Separation prevents a U-turn from dragging both bodies through one another.
    if(gap>1.34)passing=0
    if(gap<1.3&&gap>.0001){
      const nx=(p.x-h.x)/gap,nz=(p.z-h.z)/gap
      const inward=dx*nx+dz*nz
      // When the target is on the opposite side, walk around the player.
      // Commit to one side of the arc until clear to avoid steering chatter.
      if(inward<0&&distance>gap){
        const tx=nz,tz=-nx
        if(!passing){
          passing=dx*tx+dz*tz>=0?1:-1
          if(!clear(p,p.x+.63*passing*tx,p.z+.63*passing*tz))passing*=-1
        }
        const sweep=(1.3-gap)*1.57
        dx+=tx*passing*sweep;dz+=tz*passing*sweep
      }
      const avoid=Math.max(0,.98-gap)*3-Math.min(0,inward)*clamp((1.26-gap)*2.4,0,1)
      dx+=avoid*nx;dz+=avoid*nz
    }
    if(hold&&gap<2.9){dx=dz=0}
    const gain=Math.min(6.4,5.36/Math.max(.01,Math.hypot(dx,dz)))
    const f=ease(14,dt)
    vx+=(gain*dx-vx)*f;vz+=(gain*dz-vz)*f
    // Remove the closing component of relative velocity near contact. The
    // remaining tangent lets both actors slide past each other on a U-turn.
    if(gap<.92&&gap>.0001){
      const nx=(p.x-h.x)/gap,nz=(p.z-h.z)/gap
      const extra=clamp((.81-gap)*12+((lx/dt-vx)*nx+(lz/dt-vz)*nz),0,9)
      vx+=nx*extra;vz+=nz*extra
      const cap=Math.max(1,Math.hypot(vx,vz)/5.36)
      vx/=cap;vz/=cap
    }
    const ox=p.x,oz=p.z
    step(p,vx*dt,vz*dt)
    const speed=Math.hypot(p.x-ox,p.z-oz)/dt
    const direction=speed>.23&&(!hold||gap>2.9)&&(travel>.001||distance>.21)?
      Math.atan2(p.x-ox,p.z-oz):yaw
    actor.rotation.y=turn(actor.rotation.y,direction,dt,12)
    return speed
  }
}

// Render from two samples behind the latest network arrival. The LAN client
// polls, while peer packets can arrive in bursts. Bound the queue, advance on
// a monotonic clock, and hold the last sample during long packet gaps.
export function remotePath(delay=125){
  const queue=[]
  function push(pose,now){
    const last=queue.at(-1)
    if(last&&Math.hypot(last.x-pose.x,last.z-pose.z)>4)queue.length=0
    queue.push({...pose,at:now})
    if(queue.length>24)queue.shift()
  }
  function sample(actor,now,dt,place){
    const t=now-delay
    while(queue.length>1&&queue[1].at<=t)queue.shift()
    const a=queue[0],b=queue[1]||a
    if(!a)return
    const duration=clamp(b.at-a.at,1,166)
    const f=clamp((t-b.at+duration)/duration,0,1)
    const x=a.x+f*(b.x-a.x),z=a.z+f*(b.z-a.z)
    const yaw=a.yaw+delta(b.yaw-a.yaw)*f
    const p=actor.position,dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz)
    const warp=place||d>4
    const factor=warp?1:Math.min(ease(24,dt),5.5*dt/Math.max(d,.001))
    p.x+=dx*factor;p.z+=dz*factor
    actor.rotation.y=warp?yaw:turn(actor.rotation.y,yaw,dt,22)
    return {pose:a,speed:warp?0:d*factor/dt}
  }
  return {push,sample,clear(){queue.length=0}}
}
