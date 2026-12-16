// Only transmit quantized pose snapshots. No browser storage, account data,
// chat, microphone, camera, arbitrary model URLs or remote game commands.
import {motions} from './stage.js'
export function snapshot(pos,yaw,name,serial,look){
  return [Math.round(pos.x*100),Math.round(pos.z*100),Math.round((yaw%(Math.PI*2))*1000),
    Math.max(0,motions.indexOf(name)),serial&65535,look]
}
export function readPose(p){
  if(!Array.isArray(p)||p.length!==6||!p.every(Number.isSafeInteger))return
  const [x,z,yaw,index,id,look]=p
  if(Math.abs(x)>3150||Math.abs(z)>2350||Math.abs(yaw)>6284||index<0||index>=motions.length||
    id<0||id>65535||look<0||look>4)return
  return {x:x*.01,z:z*.01,yaw:yaw*.001,action:motions[index],id,look}
}
export function makeCode(){
  return Array.from(crypto.getRandomValues(new Uint16Array(10)),n=>n%10).join('')
}
export const inviteFormat=code=>code.slice(0,5)+' '+code.slice(5)
export async function roomAddress(code){
  if(!/^\d{10}$/.test(code))throw Error('请输入完整的 10 位邀请码')
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('sky-family-v2/'+code))
  return 'star-'+Array.from(new Uint8Array(digest).slice(0,16),v=>v.toString(16).padStart(2,'0')).join('')
}
const isRole=v=>v===0||v===1
const errText={
  'peer-unavailable':'没找到伙伴，请确认邀请码和房主是否在线。',
  'unavailable-id':'邀请码已占用，请重新创建。',
  'browser-incompatible':'浏览器不支持 WebRTC，请换用新版 Safari 或 Chrome。'
}
export async function pair({join,role,signal,status,receive},factory){
  const host=!join,code=host?makeCode():join.replace(/\s/g,'')
  const room=await roomAddress(code)
  if(!factory){
    const {Peer}=await import('./peer.min.js')
    factory=(id,opts)=>new Peer(id,opts)
  }
  if(signal.aborted)return
  const peer=factory(host?room:undefined,{debug:0,secure:true,
    config:{iceServers:[{urls:'stun:stun.cloudflare.com:3478'}]}})
  let closed=false,channel,authenticated=false,lastIn=Date.now(),lastSend=0,lastKey='',guest
  const fail=msg=>{
    if(closed)return
    closed=true
    clearInterval(check)
    channel?.close();peer.destroy()
    if(!signal.aborted)status('closed',msg)
  }
  const check=setInterval(()=>{
    if(Date.now()-lastIn>(authenticated?30000:host?180000:26000))
      fail(authenticated?'伙伴暂时离线，已结束联机。':'连接超时，请确认网络或换用家庭局域网。')
  },1500)
  signal.addEventListener('abort',()=>fail(''),{once:true})
  function track(c){
    if(closed||channel){c.close();return}
    channel=c
    c.on('open',()=>{if(!host)c.send(['knock',code,role])})
    c.on('data',msg=>{
      if(closed||signal.aborted)return
      if(!authenticated){
        if(msg?.[0]==='same')return fail('请在另一台设备切换到另一位角色。')
        if(!Array.isArray(msg)||msg.length!==3||msg[0]!== (host?'knock':'welcome')||msg[1]!==code||!isRole(msg[2]))
          return fail('邀请码不匹配。')
        if(msg[2]===role){
          if(host)c.send(['same',code,role])
          return fail('请在另一台设备切换到另一位角色。')
        }
        guest=msg[2]
        if(host)c.send(['welcome',code,role])
        authenticated=true;lastIn=Date.now()
        status('ready',guest)
        return
      }
      const p=readPose(msg)
      if(p){lastIn=Date.now();receive(p)}
    })
    c.on('close',()=>fail('伙伴已离开。'))
    c.on('error',()=>fail('设备之间连接中断。'))
  }
  peer.on('open',()=>{
    if(closed)return
    if(host)status('invite',code)
    else{
      status('connecting')
      track(peer.connect(room,{reliable:false,serialization:'json'}))
    }
  })
  peer.on('connection',c=>host?track(c):c.close())
  peer.on('error',e=>{if(!authenticated)fail(errText[e.type]||'连接失败，可切换家庭局域网或重试。')})
  return {send(p,now){
    if(!authenticated||!channel.open||closed||now-lastSend<63)return
    const key=p.join(',')
    if(key===lastKey&&now-lastSend<950)return
    if(channel.dataChannel?.bufferedAmount>16384)return
    lastSend=now;lastKey=key;channel.send(p)
  }}
}

// Optional Python LAN server for two devices on one trusted home Wi-Fi.
// Requests are relative to the game origin and strictly single-flight.
export async function homePair({join,role,signal,status,receive}){
  let token,pose=null,done=false,timer,previous=0
  async function exchange(body){
    const request=await fetch('__family',{method:'POST',signal,
      headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
    if(!request.ok)throw Error('请确认家庭服务已开启，并检查邀请码和角色。')
    return request.json()
  }
  const first=await exchange({role,join:join||''})
  token=first.token
  status(join?'connecting':'invite',first.code)
  let paired=false
  async function sync(){
    if(done||signal.aborted)return
    try{
      const packet=await exchange({token,pose})
      if(signal.aborted)return
      if(packet.closed)throw Error('伙伴已离开。')
      if(packet.ready&&!paired){paired=true;status('ready',1-role)}
      const p=readPose(packet.pose)
      if(p)receive(p)
      timer=setTimeout(sync,paired?80:700)
    }catch(e){if(!signal.aborted){done=true;status('closed',e.message)}}
  }
  signal.addEventListener('abort',()=>{
    clearTimeout(timer)
    fetch('__family',{method:'POST',headers:{'Content-Type':'application/json'},keepalive:true,body:JSON.stringify({token,leave:true})}).catch(()=>{})
  },{once:true})
  sync()
  return {send(p,now){if(now-previous>=55){previous=now;pose=p}}}
}
