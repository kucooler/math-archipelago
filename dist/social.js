import {escort,remotePath,gait} from './movement.js'
import {poses,model,performer,dress,releaseScene} from './stage.js'
import {pair,homePair,inviteFormat,snapshot} from './link.js'
import {regalia,charm} from './charms.js'
import {ico} from './icons.js'
const children=['伊泽','麦琪']
const icons=['hand','star','music','hint','bow','laugh','wink','wonder']
const lan=()=>typeof location!=='undefined'&&new URLSearchParams(location.search).has('home')

export function socialUI(disabled=false){
  return '<button type="button" class="pill pairOpen" data-fun="room">'+ico('parents')+'<span>双人同行</span></button>'+
    '<div class="posePad" hidden>'+poses.map(([id,name],i)=>'<button data-motion="'+id+'">'+ico(icons[i])+'<span>'+name+'</span></button>').join('')+'</div>'+
    '<section class="pairBox" aria-label="双人同行" hidden><button class="circle dismissPair" data-fun="room" aria-label="关闭">'+ico('close')+'</button>'+
    '<h2>'+ico('parents')+'双人同行</h2><div class="pairStatus" role="status"></div>'+
    '<div class="pairStart"><button class="wide soft" data-fun="follow">召唤随行伙伴</button>'+
    (disabled?'<p class="note">家长已关闭设备联机，仍可召唤随行伙伴。</p>':'<p class="note">'+(lan()?'家庭局域网已启用。两台设备选择不同角色，在相同 Wi-Fi 内创建或加入。':'两台设备选择不同角色。请家长协助，只把邀请码给家人。联网时，PeerJS 和 Cloudflare 协助设备建立直连。')+'</p>'+
    '<button class="wide primary" data-fun="host">创建双人房间</button>'+
    '<div class="joinForm"><input placeholder="10 位邀请码" aria-label="10 位邀请码" autocomplete="off" inputmode="numeric" maxlength="11"><button class="soft" data-fun="join">加入</button></div>')+'</div>'+
    '<button hidden class="wide primary meetPair" data-fun="meet">到伙伴身边</button><button hidden class="wide soft leavePair" data-fun="leave">结束同行</button></section>'
}

export function social({scene,player,hero,style,ui,signal,renderer,rebuild,notify=()=>{},step,gesture,level,walkable}){
  const panel=ui.querySelector('.pairBox'),pad=ui.querySelector('.posePad')
  const controller=()=>new (ui.ownerDocument.defaultView.AbortController)()
  let link,abort,partner,spawn,mode='',remote,eventId=-1,decoration,flares,serial=0,echoAt=0
  let echo='',duoUntil=0,lastCast=-10000,theirCast=-10000,lastLook=-1,place=false
  const follow=escort(hero?-1:1,step,walkable),history=remotePath(lan()?157:116)
  function show(active,info){
    if(!panel)return
    panel.querySelector('.pairStatus').textContent=info
    panel.querySelector('.pairStart').hidden=active
    panel.querySelector('.leavePair').hidden=!active
    panel.querySelector('.meetPair').hidden=mode!=='online'
    ui.querySelector('.pairOpen span').textContent=mode==='online'?'已联机':mode==='auto'?'伙伴同行':'双人同行'
  }
  function stop(){
    abort?.abort();abort=null;link=null;remote=null;mode='';echo='';eventId=-1
    history.clear()
    if(partner){
      partner.avatar.visible=false;partner.play('Idle');flares?.(performance.now())
    }
    duoUntil=0;lastCast=theirCast=-10000
    show(false,'')
  }
  function ready(info){
    show(true,info)
    panel.hidden=true
    notify(info)
  }
  async function summon(){
    if(!spawn)spawn=model(hero?'Yize':'Maiqi',signal).then(data=>{
      if(signal.aborted){releaseScene(data.scene);return}
      partner=performer(data,0)
      partner.avatar.visible=false
      scene.add(partner.avatar)
      if(renderer){
        decoration=regalia(partner.avatar,!hero)
        flares=charm(scene,partner,!hero)
      }else rebuild()
    }).catch(e=>{spawn=null;throw e})
    await spawn
    place=true
  }
  async function start(type){
    if(type!=='follow'&&!panel.querySelector('input'))return
    const join=type==='join'?panel.querySelector('input').value.replace(/\s/g,''):''
    if(type==='join'&&!/^\d{10}$/.test(join))return show(false,'请输入 10 位数字。')
    stop()
    const current=abort=controller()
    show(true,'正在召唤'+children[1-hero]+'…')
    function status(key,value){
      if(signal.aborted||current!==abort)return
      if(key==='closed'){
        stop();panel.hidden=false;show(false,value);return
      }
      if(key==='ready'){
        const pos=player.avatar.position
        if(Math.abs(pos.x)<.2&&Math.abs(pos.z-7.19)<.25)step(pos,hero?.75:-.75,0)
        mode='online';ready(children[1-hero]+'已加入。一起施法，点亮双星！')}
      if(key==='invite')show(true,'邀请码 '+inviteFormat(value)+'\n请在另一台设备上选择'+children[1-hero]+'，再加入房间。')
      if(key==='connecting')show(true,'正在连接伙伴…')
    }
    try{
      await summon()
      if(signal.aborted||current!==abort)return
      if(type==='follow'){
        mode='auto';ready(children[1-hero]+'来啦！试试一起跳舞和施法。');return
      }
      const session=await (lan()?homePair:pair)({role:hero,join,status,signal:current.signal,receive:p=>{
        if(current!==abort||signal.aborted)return
        remote=p;history.push(p,performance.now())
      }})
      if(current===abort)link=session
    }catch(e){status('closed',e.message?.includes('家庭')?e.message:'连接未成功，请确认网站使用 HTTPS 或尝试家庭局域网。')}
  }
  signal.addEventListener('abort',stop,{once:true})
  if(panel)ui.addEventListener('click',e=>{
    const btn=e.target.closest('button')
    if(!btn)return
    const action=btn.dataset.fun
    if(action==='room'){panel.hidden=!panel.hidden;pad.hidden=true}
    if(action==='poses'){pad.hidden=!pad.hidden;panel.hidden=true}
    if(btn.dataset.motion){gesture(btn.dataset.motion);pad.hidden=true}
    if(action==='leave')stop()
    if(action==='meet'&&mode==='online'&&remote&&walkable(remote.x,remote.z)){
      const pos=player.avatar.position
      pos.set(remote.x,0,remote.z)
      step(pos,hero?.97:-.97,0)
      if(Math.hypot(pos.x-remote.x,pos.z-remote.z)<.55)step(pos,hero?-1.05:1.05,0)
      pos.y=level(pos)
      panel.hidden=true
    }
    if(['host','join','follow'].includes(action))start(action)
  },{signal})
  function act(name){
    serial++
    if(name==='Cast')lastCast=performance.now()
    if(mode==='auto'){echo=name;echoAt=performance.now()+270}
  }
  function tick(now,dt){
    if(mode==='online')link?.send(snapshot(player.avatar.position,player.avatar.rotation.y,player.name,serial,style),now)
    if(!partner)return false
    const actor=partner.avatar,p=actor.position,here=player.avatar.position
    let speed=0
    actor.visible=mode==='auto'||!!(mode==='online'&&remote)
    if(!actor.visible)return false
    if(mode==='auto'){
      if(echo&&now>=echoAt){
        partner.play(echo,true)
        if(echo==='Cast')theirCast=now
        echo=''
      }
      const hold=partner.locked&&partner.name!=='Jump'
      speed=follow(actor,player.avatar,dt,place,hold)
      if(hold&&here.distanceTo(p)>2.9)partner.play('Walk')
    }else{
      const sample=history.sample(actor,now,dt,place)
      if(!sample)return false
      const {pose}=sample
      speed=sample.speed
      if(lastLook!==pose.look){lastLook=pose.look;dress(actor,lastLook);decoration?.(lastLook)}
      if(['Walk','Run','Idle'].includes(pose.action)){
        if(partner.locked&&speed>.48&&partner.name!=='Jump')partner.play('Walk')
      }else if(eventId!==pose.id){
        partner.play(pose.action,true);eventId=pose.id
        if(pose.action==='Cast')theirCast=now
      }
    }
    if(mode==='auto'&&place){dress(actor,0);decoration?.(0);lastLook=-1}
    p.y=level(p);place=false
    const gap=here.distanceTo(p)
    if(gap<3&&now-lastCast<2500&&now-theirCast<2500){
      duoUntil=now+2700;lastCast=theirCast=-10000;notify('双星共鸣！')
    }
    actor.visible=gap<36
    if(actor.visible)partner.tick(dt,gait(speed,partner.name),speed)
    flares?.(now,duoUntil>now)
    return duoUntil>now
  }
  return {act,tick,get moving(){return !!(partner?.avatar.visible&&(partner.speed>.02||partner.locked))},get editing(){return panel&&!panel.hidden},close(){
    if(panel&&!panel.hidden){panel.hidden=true;return true}
    if(pad&&!pad.hidden){pad.hidden=true;return true}
    return false
  }}
}
