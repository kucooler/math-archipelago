import {socialUI} from './social.js'
import {explore} from './roam.js'
import {outfits,wardrobe,equip} from './wardrobe.js'
import {games,people,missions,questions,shuffle,options,fresh,rollover,remaining,winStars,claim,mark,order,decide,hashPin} from './learning.js'
import {createWorld,symbols} from './world.js'
import {ico,pic} from './icons.js'

const $=q=>document.querySelector(q)
const panel=$('#panel'), map=$('#map'), play=$('#play'), toast=$('#toast')
const world=createWorld($('#scene'))
const key='xingqu-family-v1'
let data,storageOK=true
try{data=JSON.parse(localStorage.getItem(key))||fresh()}catch{data=fresh();storageOK=false}
const profile=()=>data.profiles[data.current]
const kid=()=>people[data.current]
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const clock=ms=>[Math.floor(Math.ceil(ms/1000)/60),Math.ceil(ms/1000)%60].map(n=>String(n).padStart(2,'0')).join(':')
const when=at=>new Date(at).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})
const money=n=>'<b class="money">'+ico('star')+n+'</b>'
const btn=(action,label,cls='',n='')=>'<button type="button" data-act="'+action+'" data-n="'+n+'" class="'+cls+'">'+label+'</button>'
const circle=(action,icon,label)=>'<button class="circle" type="button" data-act="'+action+'" aria-label="'+label+'" title="'+label+'">'+ico(icon)+'</button>'
const timer=()=>'<div class="pill timer" title="今日剩余游戏时间" aria-label="今日剩余游戏时间">'+ico('time')+'<span data-time></span></div>'
const note=s=>'<p class="note">'+s+'</p>'
let active=null,dialogName='',selected=0,level=0,toastTimeout,ctx,admin=0,unlocked=false,afterPin=null
let lastTime=0,flipTimeout=0
function notify(s){
  clearTimeout(toastTimeout)
  panel.querySelector('.message')?.remove()
  toast.classList.remove('visible')
  const target=panel.open?document.createElement('div'):toast
  if(panel.open){
    target.className='message'
    target.setAttribute('role','status')
    panel.appendChild(target)
  }
  target.textContent=s
  target.classList.add('visible')
  toastTimeout=setTimeout(()=>target===toast?target.classList.remove('visible'):target.remove(),2800)
}
function sound(type='tap'){
  if(!data.sound||!window.AudioContext)return
  try{
    ctx??=new AudioContext()
    if(ctx.state==='suspended')ctx.resume()
    const notes={tap:[650],correct:[523,659,784],oops:[392,330],win:[523,659,784,1046],flip:[494,630]}[type]
    notes.forEach((hz,i)=>{
      const osc=ctx.createOscillator(),vol=ctx.createGain(),t=ctx.currentTime+i*.088
      osc.frequency.value=hz
      vol.gain.setValueAtTime(.0001,t)
      vol.gain.exponentialRampToValueAtTime(.065,t+.015)
      vol.gain.exponentialRampToValueAtTime(.0001,t+.195)
      osc.connect(vol).connect(ctx.destination)
      osc.start(t);osc.stop(t+.2)
    })
  }catch{/* Muted and restricted audio contexts should never interrupt play. */}
}
function save(){
  try{localStorage.setItem(key,JSON.stringify(data))}
  catch{if(storageOK)notify('无法保存进度，请检查浏览器存储空间');storageOK=false}
}
function updateClock(){
  const p=profile(), ms=p.paused?0:remaining(p)
  document.querySelectorAll('[data-time]').forEach(el=>{
    el.textContent=p.paused?'已暂停':clock(ms)
    el.parentElement.classList.toggle('low',ms<=60000)
  })
}
const castleId=4
let locationId=-1,preview=0
const expressions=[['Smile','大笑','laugh'],['Wink','眨眼','wink'],['Think','思考','hint'],['Wonder','惊讶','wonder']]
function showFace(n){
  world.tour.control('portrait',expressions[n]?.[0]||'')
}
function go(id){
  locationId=id
  preview=wardrobe(profile()).look
  renderHome()
}
function navigation(){
  const p=wardrobe(profile()),home=locationId===-1,inside=locationId===castleId
  map.className=home?'overview':inside?'castle':'near'
  $('#dock').hidden=!home
  $('#spots').innerHTML=home?games.map((g,i)=>btn('visit','<span><i>'+ico(g.icon)+'</i>'+g.title+'</span>','spot g'+(i||4),i)).join('')+
    btn('visit','<span>'+ico('castle')+'星趣城堡</span>','spot g0 castlePin',castleId):''
  $('#viewTools').innerHTML=circle('spin','turn','旋转视角')+circle('closer','plus','拉近')+circle('farther','minus','拉远')+circle('center','focus','重置视角')
  const back=btn('map',ico('home')+'返回地图','pill back')
  const tips='<span class="gesture">拖动旋转 · 滚轮或双指缩放</span>'
  let content=''
  if(home)content=btn('roam',ico('play')+'自由探索','launchWalk')
  else if(inside){
    const selected=outfits[preview],owned=p.owned.includes(preview),need=selected.cost-p.stars
    content=back+'<section class="closet"><h2>'+kid().name+'的衣橱</h2>'+
      '<div class="faceChoices" role="group" aria-label="表情特写">'+
      expressions.map(([,title,icon],i)=>btn('face',ico(icon)+title,'',i)).join('')+
      btn('face',ico('focus')+'全身','',4)+'</div><div class="looks">'+
      outfits.map((o,i)=>btn('tryOn','<i style="--cloth:'+o.color+'">'+ico(['star','tent','planet','castle','bolt'][i])+'</i><b>'+o.title+'</b><small>'+(p.look===i?'已穿戴':p.owned.includes(i)?'已拥有':money(o.cost))+'</small>',(preview===i?'chosen':''),i)).join('')+'</div>'+
      (p.look===preview?'<p class="worn">'+ico('check')+' 正在穿戴 · '+selected.title+'</p>':owned?btn('wear','穿上这套','primary wide'):
      need>0?btn('earn','还差 '+need+' 颗星星，去挑战','primary wide'):btn('buy','用 '+selected.cost+' 颗星星解锁','primary wide'))+'</section>'+tips
  }else{
    const current=games[locationId]
    content=back+'<div class="islandPlay"><div class="activity">'+btn('game',ico('play')+'开始'+current.title,'primary',locationId)+
      btn('activities','切换玩法','pill')+'</div></div>'+tips
  }
  $('#explore').innerHTML=content
  world.tour.visit(locationId,data.current,preview)
}
function activities(){
  modal('activities','选择玩法','<div class="levels">'+games.map((g,i)=>btn('game','<b class="prize p'+i+'">'+ico(g.icon)+'</b><span><strong>'+g.title+'</strong><small>'+g.desc+'</small></span>',locationId===i?'chosen':'',i)).join('')+'</div>')
}
function wear(){
  const p=profile()
  if(!equip(p,preview))return notify('星星还不够，先去完成挑战吧')
  save()
  if(panel.open)dismiss()
  else renderHome()
  sound('win');notify('已穿戴 · '+outfits[preview].title)
}
function purchase(){
  const item=outfits[preview]
  modal('purchase','解锁装扮',note('为'+kid().name+'花费 '+item.cost+' 颗星星解锁「'+item.title+'」？解锁后可以随时换穿。')+
    '<div class="actions">'+btn('close','再想想','soft')+btn('wear','确认解锁','primary')+'</div>')
}

function renderHome(){
  const p=profile()
  data.profiles.forEach(rollover)
  document.body.classList.toggle('night',!!data.current)
  document.body.classList.remove('playing')
  map.hidden=false;play.hidden=true
  $('#hud').innerHTML=btn('profiles',pic(data.current)+'<span>'+kid().name+'<small>'+kid().age+' 岁</small></span>'+ico('down'),'pill profile')+
    btn('shop',ico('star')+p.stars+'<span class="add">'+ico('plus')+'</span>','pill balance')+
    timer()+circle('sound',data.sound?'sound':'mute',data.sound?'关闭音效':'开启音效')+
    btn('parents',ico('parents')+'<span>家长中心</span>','pill parent')
  $('.profile').setAttribute('aria-label','切换角色，当前为'+kid().name+'，'+kid().age+'岁')
  $('.balance').setAttribute('aria-label','可用星星 '+p.stars+'，打开星星商店')
  $('.parent').setAttribute('aria-label','家长中心')
  const hasClaim=missions.some((m,i)=>p.day[m.field]>=m.need&&!p.day.claimed.includes(i))
  $('#dock').innerHTML=['今日任务','成长记录','错题本','星星商店'].map((s,i)=>btn(['missions','progress','mistakes','shop'][i],pic(i+2)+s,i===0&&hasClaim?'dot':'')).join('')
  navigation()
  updateClock()
}
function dismiss(){
  panel.close()
  dialogName=''
  unlocked=false
  afterPin=null
  if(!active)renderHome()
}
function modal(id,title,html,canClose=true){
  dialogName=id
  panel.className='modal '+id
  panel.innerHTML='<div class="modalTop"><h2 id="heading">'+title+'</h2>'+(canClose?circle('close','close','关闭'):'')+'</div><div class="content">'+html+'</div>'
  if(!panel.open)panel.showModal()
  panel.scrollTop=0
}
function profiles(){
  modal('profiles','选择探险家','<div class="profilesList">'+people.map((k,i)=>btn('switch',
    pic(i)+'<strong>'+k.name+' · '+k.age+' 岁</strong><b>'+k.map+'</b><small>'+k.theme+'</small>'+
    '<span>'+(i===data.current?'当前角色':'切换角色')+'</span>','profileBox '+(i===data.current?'chosen':''),i)).join('')+'</div>'+note('两个角色分别记录学习进度、星星和游戏时间。'))
}
function switchTo(n){
  data.current=n
  locationId=-1;preview=wardrobe(profile()).look
  save();dismiss()
  notify('欢迎来到'+kid().map+'！')
}
function missionsPanel(){
  const p=profile()
  modal('missions',pic(2)+'今日任务',missions.map((m,i)=>{
    const done=p.day.claimed.includes(i),ready=p.day[m.field]>=m.need
    return '<div class="row"><div class="stretch"><strong>'+m.title+'</strong><div class="meter"><i style="width:'+Math.min(p.day[m.field]/m.need*100,100)+'%"></i></div><small>'+Math.min(p.day[m.field],m.need)+' / '+m.need+'</small></div>'+money(m.stars)+(done?'<b class="good">已领取</b>':ready?btn('claim','领取','primary compact',i):btn('game','去挑战','soft compact',i===2?1:0))+'</div>'
  }).join('')+note('任务每天零点更新。星星可以到商店兑换家庭奖励。'))
}
function stats(p){
  const rate=p.total?Math.round(100*p.correct/p.total)+'%':'—'
  return '<div class="stats"><div><strong>'+p.rounds+'</strong>完成轮数</div><div><strong>'+rate+'</strong>答题正确率</div><div><strong>'+p.earned+'</strong>累计星星</div></div>'
}
function history(p){
  return p.history.length?p.history.slice(0,12).map(h=>'<div class="row"><div><strong>'+esc(h.title)+'</strong><small>'+when(h.at)+'</small></div><b>'+esc(h.score)+'</b>'+money('+'+h.reward)+'</div>').join(''):note('还没有挑战记录，去岛上完成第一轮吧！')
}
function progress(){
  const p=profile()
  modal('progress',pic(3)+kid().name+'的成长记录',stats(p)+'<h3>最近挑战</h3>'+history(p))
}
function mistakes(){
  const p=profile()
  modal('mistakes',pic(4)+'错题本 · '+p.wrong.length+' 题',p.wrong.length?note('重练答对后，这道题就会从错题本里移除。')+
    btn('review','重练前 '+Math.min(p.wrong.length,5)+' 题','primary wide')+
    p.wrong.map((q,i)=>'<div class="row"><div><small>'+games[q.game].title+'</small><strong>'+esc(q.expr)+(q.game===2?'，?':' = ?')+'</strong></div>'+btn('retry','练一练','soft compact',i)+'</div>').join(''):
    '<div class="empty">'+pic(4)+'<h3>暂时没有错题</h3>'+note('答错的数学题会自动收在这里，随时都能回来练习。')+'</div>'+btn('game','去乘法风车','primary wide',0))
}
function orders(p,manage=false){
  const list=manage?p.orders.filter(o=>!o.state):p.orders
  if(!list.length)return note(manage?'目前没有待审核的申请。':'还没有兑换记录。')
  return list.map(o=>'<div class="row"><div class="stretch"><strong>'+esc(o.title)+'</strong><small>'+when(o.at)+'</small></div>'+money(o.cost)+
    (manage?btn('decline','退回','soft compact',p.orders.indexOf(o))+btn('approve','同意','primary compact',p.orders.indexOf(o)):
    '<b>'+['待审核','已同意','已退回'][o.state]+'</b>')+'</div>').join('')
}
function shop(){
  const p=profile()
  modal('shop',pic(5)+'星星商店','<div class="summary">可用星星 '+money(p.stars)+btn('orders','兑换记录','soft compact')+'</div>'+
    data.prizes.map((item,i)=>'<div class="row"><span class="prize p'+i+'">'+ico(item.icon)+'</span><div class="stretch"><strong>'+esc(item.title)+'</strong>'+money(item.cost)+'</div>'+
      (p.stars>=item.cost?btn('redeem','兑换','primary compact',i):'<small>还差 '+(item.cost-p.stars)+' 颗</small>')+'</div>').join('')+
    note('奖励由家长在现实中兑现。申请后先扣除星星，家长退回时会返还。'))
}
function redeem(i){
  const item=data.prizes[i]
  modal('redeem','确认兑换','<div class="empty">'+pic(5)+'<h3>'+esc(item.title)+'</h3><p>使用 '+money(item.cost)+'，提交给家长审核</p></div><div class="actions">'+btn('shop','返回商店','soft')+btn('confirm','确认申请','primary',i)+'</div>')
}
function blocked(){
  const p=profile()
  modal('blocked',p.paused?'家长暂停了游戏':'今天的冒险时间用完了','<div class="empty">'+pic(data.current)+'<h3>休息一下，看看远处吧！</h3>'+note(p.paused?'家长可以在家长中心恢复游戏。':'明天零点自动恢复游戏时间。')+'</div><div class="actions">'+btn('close','返回地图','soft')+btn('parents','家长中心','primary')+'</div>')
}
function setup(i,choice=profile().levels[i]){
  const p=profile()
  rollover(p)
  if(p.paused||!remaining(p))return blocked()
  selected=i;level=choice
  const g=games[i]
  modal('setup',g.title,'<p class="intro">'+g.desc+'</p><div class="levels">'+g.levels.map((l,j)=>btn('level','<i>'+'★'.repeat(j+1)+'</i><span><strong>'+l+'</strong><small>'+g.ranges[j]+'</small></span><em>'+(choice===j?ico('check'):'')+'</em>',choice===j?'chosen':'',j)).join('')+'</div>'+
    note(i===1?'每配对成功一次，获得 1 颗星星。':'每轮 5 题，答对每题可得 '+(choice+1)+' 颗星星。')+btn('start',ico('play')+'开始挑战','primary wide'))
}
function pinPage(action=null,change=false){
  afterPin=action
  const setup=!data.pin||change
  modal('pin',ico('parents')+(setup?(change?'修改家长 PIN':'设置家长 PIN'):'家长验证'),
    note(setup?'请由家长设置 4 位数字，用于管理时间和审核兑换。':'输入 4 位家长 PIN 继续。')+
    '<form id="pinForm"><label>'+(setup?'设置新 PIN':'家长 PIN')+'<input type="password" inputmode="numeric" name="pin" pattern="[0-9]{4}" maxlength="4" autocomplete="off" required placeholder="••••"></label>'+
    (setup?'<label>再次输入<input type="password" inputmode="numeric" name="repeat" pattern="[0-9]{4}" maxlength="4" autocomplete="off" required placeholder="••••"></label>':'')+
    '<p role="alert" class="error"></p><button class="primary wide">'+(setup?'保存 PIN':'确认')+'</button></form>'+note('PIN 和进度只保存在当前浏览器，请家长妥善保管。'))
  $('#pinForm').elements.pin.focus()
}
async function verify(form){
  const pin=form.elements.pin.value
  const error=form.querySelector('.error')
  if(!/^\d{4}$/.test(pin)){error.textContent='请输入 4 位数字';return}
  if(form.elements.repeat&&form.elements.repeat.value!==pin){error.textContent='两次输入不一致';return}
  if(data.until>Date.now()){error.textContent='请在 '+Math.ceil((data.until-Date.now())/1000)+' 秒后再试';return}
  form.querySelector('button').disabled=true
  try{
    const setting=!data.pin||!!(unlocked&&form.elements.repeat)
    const salt=setting?crypto.randomUUID():data.pin.salt
    const hash=await hashPin(pin,salt)
    if(!form.isConnected||!panel.open)return
    if(setting)data.pin={salt,hash}
    else if(hash!==data.pin.hash){
      data.failures=(data.failures||0)+1
      if(data.failures>=5){data.until=Date.now()+30000;data.failures=0}
      save()
      error.textContent=data.until>Date.now()?'请在 30 秒后重试':'PIN 不正确，请重试'
      form.elements.pin.value=''
      return
    }
    data.failures=0;data.until=0;unlocked=true;save()
    if(afterPin)return switchTo(afterPin.index)
    admin=data.current
    parents()
  }catch{error.textContent='请使用支持安全加密的 HTTPS 浏览器打开。'}
  finally{form.querySelector('button').disabled=false}
}
function parents(){
  if(!unlocked)return pinPage()
  const p=data.profiles[admin]
  rollover(p)
  modal('parents',ico('parents')+'家长中心',
    '<div class="tabs">'+people.map((k,i)=>btn('admin',pic(i)+k.name+' · '+k.age+' 岁',admin===i?'chosen':'',i)).join('')+'</div>'+
    '<div class="summary">今日已玩 '+clock(p.day.ms)+' · '+(p.paused?'已暂停':'剩余 '+clock(remaining(p)))+'</div>'+
    '<form id="timeForm" class="row"><label class="stretch">每日限时（分钟）<input name="limit" type="number" min="1" max="180" step="1" required value="'+p.limit+'"></label><button class="primary compact">保存</button></form>'+
    '<div class="actions">'+btn('lock',p.paused?'恢复游戏':'暂停游戏','soft')+btn('extra','今天加 5 分钟','soft')+'</div>'+
    '<label class="guard"><input type="checkbox" id="guard" '+(data.guard?'checked':'')+'>切换角色时验证家长 PIN</label>'+
    '<label class="guard"><input type="checkbox" id="allowPair" '+(p.noPair?'':'checked')+'>允许'+people[admin].name+'与另一台设备联机</label>'+
    '<h3>兑换审核</h3>'+orders(p,true)+'<h3>学习概览</h3>'+stats(p)+note('累计答对 '+p.correct+' / '+p.total+' 题，待复习 '+p.wrong.length+' 题。')+
    '<details><summary>最近挑战</summary>'+history(p)+'</details>'+
    '<details><summary>编辑家庭奖励</summary><form id="prizeForm">'+data.prizes.map((r,i)=>'<div class="row"><input aria-label="奖励名称" name="name'+i+'" value="'+esc(r.title)+'" required maxlength="18"><input aria-label="兑换星星" type="number" min="1" max="9999" required name="price'+i+'" value="'+r.cost+'"></div>').join('')+'<button class="primary wide">保存奖励</button></form></details>'+
    btn('change','修改家长 PIN','soft wide')+note('统计前台闯关和自由探索时间，暂停、后台和地图浏览不计时。记录仅限本浏览器，清除站点数据会重置。'))
}

function start(review=null){
  const p=profile()
  rollover(p)
  if(p.paused||!remaining(p))return blocked()
  if(!review)p.levels[selected]=level
  const memory=!review&&selected===1
  const count=[3,6,8][level]
  active={game:review?-1:selected,level:review?0:level,title:review?'错题重练':games[selected].title,
    deck:memory?shuffle(Array.from({length:count*2},(_,i)=>i%count)):null,
    list:memory?[]:review?review.map(q=>({...q,choices:options(q.value)})):questions(selected,level),
    pos:0,correct:0,skipped:0,opened:[],matched:[],moves:0,gain:0,answered:false,paused:false}
  dismiss()
  document.body.classList.add('playing')
  map.hidden=true;play.hidden=false
  lastTime=performance.now()
  save()
  draw()
}
function draw(){
  const a=active
  const num=a.deck?a.matched.length/2:a.pos+1, count=a.deck?a.deck.length/2:a.list.length
  const hud='<header class="playHud">'+circle('pause','pause','暂停游戏')+'<span class="pill title">'+a.title+'</span>'+timer()+'<div class="pill gain">'+money('+'+a.gain)+'</div></header>'
  const progress='<div class="steps">'+Array.from({length:count},(_,i)=>'<i class="'+(i<num?'filled':'')+'"></i>').join('')+'<b>'+num+' / '+count+'</b></div>'
  if(a.deck){
    const cols=a.deck.length===6?3:4
    play.innerHTML=hud+'<div class="prompt">'+progress+'<h2>找出相同的图案</h2></div>'+
      '<div class="deck" style="--cols:'+cols+';--rows:'+a.deck.length/cols+'">'+a.deck.map((_,i)=>btn('flip','?','card',i)).join('')+'</div><div class="feedback"><p class="helper" id="moves">翻牌次数 · 0</p></div>'
    syncCards()
    world.show('memory',!!data.current,play.querySelectorAll('.card'),a.deck)
  }else{
    const q=a.list[a.pos]
    play.innerHTML=hud+'<div class="prompt">'+progress+'<h2 class="'+(q.game===2?'sequence':'')+'">'+esc(q.expr)+(q.game===2?'，?':' = ?')+'</h2></div>'+
      '<div class="choices">'+q.choices.map((x,i)=>btn('answer',x,'answer '+(x>999?'digits4':x>99?'digits3':''),i)).join('')+'</div>'+
      '<div class="feedback mathFeedback"><div id="solution" aria-live="polite">'+btn('hint',ico('hint')+'想一想','pill hint')+'</div>'+
      btn('next',a.pos===a.list.length-1?'结束本轮':'下一题','primary advance')+'</div>'
    world.show('quiz',!!data.current,play.querySelectorAll('.answer'))
  }
  updateClock()
}
function answer(i){
  const a=active
  if(!a||a.paused||a.answered||a.deck||!tick())return
  const q=a.list[a.pos], ok=q.choices[i]===q.value, right=q.choices.indexOf(q.value)
  a.answered=true
  mark(profile(),q,ok)
  if(ok){a.correct++;earn(a.level+1)}
  save()
  sound(ok?'correct':'oops')
  play.querySelectorAll('.answer').forEach((el,j)=>{
    el.disabled=true
    if(j===right)el.classList.add('right')
    else if(j===i)el.classList.add('wrong')
  })
  world.choose(i,right)
  const title=ok?'答对了！':'再看一遍，正确答案是 '+q.value
  $('#solution').innerHTML='<div class="explain"><div><strong class="'+(ok?'good':'error')+'">'+title+'</strong><p>'+esc(q.why)+'</p></div></div>'
  $('.advance').textContent=a.pos===a.list.length-1?'看成绩':'下一题'
  $('.advance').focus({preventScroll:true})
}
function earn(n){
  winStars(profile(),n)
  active.gain+=n
  $('.gain').innerHTML=money('+'+active.gain)
}
function syncCards(){
  const a=active
  play.querySelectorAll('.card').forEach((el,i)=>{
    const yes=a.matched.includes(i), flipped=yes||a.opened.includes(i)
    el.classList.toggle('matched',yes)
    el.classList.toggle('turned',flipped)
    el.disabled=flipped
    el.textContent=flipped?symbols[a.deck[i]]:'?'
    el.setAttribute('aria-label','第 '+(i+1)+' 张，'+(flipped?symbols[a.deck[i]]:'未翻开')+(yes?'，已配对':''))
  })
  world.flip(a.opened,a.matched)
}
function flip(i){
  const a=active
  if(!a||a.paused||a.opened.length>=2||a.matched.includes(i)||a.opened.includes(i)||!tick())return
  a.opened.push(i);syncCards()
  if(a.opened.length<2){sound('flip');return}
  a.moves++
  const ok=a.deck[a.opened[0]]===a.deck[i]
  sound(ok?'correct':'oops')
  $('#moves').textContent=(ok?'配对成功！':'再试一次！')+' 翻牌次数 · '+a.moves
  if(ok){
    a.matched.push(...a.opened)
    earn(1);save()
    const n=a.matched.length/2
    $('.steps b').textContent=n+' / '+a.deck.length/2
    $('.steps i:nth-child('+n+')').classList.add('filled')
  }
  flipTimeout=setTimeout(()=>{
    if(active!==a)return
    a.opened=[];syncCards()
    if(a.matched.length===a.deck.length&&!a.paused)finish()
  },ok?360:930)
}
let walkController=null
function exitWalkTo(site){
  if(!active?.roaming||active.paused||site<0||!tick())return
  save();clean()
  go(site)
  if(site!==castleId)setup(site)
}
async function beginWalk(){
  const p=profile()
  rollover(p)
  if(p.paused||!remaining(p))return blocked()
  if(active)return
  const controller=new AbortController()
  walkController=controller
  active={roaming:true,paused:true,loading:true,site:-1}
  map.hidden=true;play.hidden=false
  play.className='roaming'
  world.show('roam')
  play.innerHTML='<header class="playHud">'+btn('exit',ico('home')+'地图','pill')+
    btn('pause',ico('pause'),'circle walkPause')+'<span class="pill district">星趣学院</span>'+timer()+btn('respawn','回广场','pill')+'</header>'+
    '<div class="loadingWorld" role="status">正在飞往星趣学院…</div>'+
    '<div class="thumb" role="group" aria-label="移动摇杆"><i></i></div>'+
    socialUI(p.noPair)+'<div class="emotes"><button class="circle" data-fun="poses">'+ico('laugh')+'动作</button>'+btn('cast',ico('star')+'施法','circle')+btn('jump',ico('jump')+'跳跃','circle')+'</div>'+
    '<div class="destination">'+btn('enterPort','进入','primary')+'</div>'+
    '<p class="walkHelp">WASD 移动 · Shift 跑步 · 拖动转向 · 空格跳跃 · F 施法</p>'
  $('.walkPause').setAttribute('aria-label','暂停探索')
  $('.destination').hidden=true
  updateClock()
  try{
    const handle=await explore({host:$('#scene'),renderer:world.renderer,hero:data.current,style:p.look,
      signal:controller.signal,ui:play,exitTo:exitWalkTo,notify,location(site){
        active.site=site
        $('.district').textContent=site===4?'学院图书馆':site>=0?games[site].title:'星趣学院'
        $('.destination').hidden=site<0
        $('.walkHelp').hidden=site>=0
        $('.destination button').textContent=site===4?'打开衣橱':'挑战'+(games[site]?.title||'')
      }})
    if(controller.signal.aborted)return
    active.handle=handle;active.loading=false;active.paused=false
    $('.loadingWorld').remove();lastTime=performance.now()
    if(document.hidden)pause()
  }catch(error){
    if(controller.signal.aborted)return
    clean()
    notify('暂时无法加载 3D 模型，请检查网络或使用离线版。')
    console.error(error)
  }
}


function clean(){
  walkController?.abort();walkController=null
  play.className=''
  clearTimeout(flipTimeout)
  locationId=-1;preview=wardrobe(profile()).look
  active=null;world.show()
  play.innerHTML=''
  dismiss()
}
function finish(){
  if(!active||!tick())return
  const a=active,p=profile()
  if(!a.deck&&a.skipped===a.list.length){
    save();clean()
    notify('本轮全部跳过，没有计入学习记录')
    return
  }
  p.rounds++
  if(!a.skipped)p.day.rounds++
  if(a.deck)p.day.memory++
  const score=a.deck?a.moves+' 次翻牌':a.correct+' / '+(a.list.length-a.skipped)+' 答对'+(a.skipped?' · 跳过 '+a.skipped:'')
  p.history.unshift({at:Date.now(),title:a.title+(a.game>=0?' · '+games[a.game].levels[a.level]:''),score,reward:a.gain})
  p.history.length=Math.min(40,p.history.length)
  save();clean();sound('win')
  const perfect=a.deck||a.correct===a.list.length
  const missed=!a.deck&&a.correct+a.skipped<a.list.length
  modal('results',perfect?'挑战成功！':'完成挑战！','<div class="empty">'+pic(3)+'<h3>'+a.title+' · '+score+'</h3><p>本轮获得 '+money(a.gain)+' 颗星星</p>'+note(missed?'错题已经收好，试试用新方法再算一次。':a.skipped?'跳过的题目不计入正确率，全部作答可完成整轮任务。':'做得好！记得在今日任务里领取奖励。')+'</div>'+
    '<div class="actions">'+btn('close','返回地图','soft')+(missed?btn('mistakes','复习错题','primary'):a.game===-1?btn('missions','今日任务','primary'):btn('game','再来一轮','primary',a.game))+'</div>')
}
// Only debit visible, unpaused round time. Settle it before every scored action.
function tick(){
  const a=active,p=profile()
  const now=performance.now()
  const elapsed=Math.max(0,now-lastTime)
  lastTime=now
  const day=p.day
  rollover(p)
  if(!a||a.paused){
    if(day!==p.day&&!a)renderHome()
    return false
  }
  p.day.ms+=Math.min(elapsed,remaining(p))
  updateClock()
  if(!remaining(p)||p.paused){
    save();clean();blocked()
    return false
  }
  if(Math.floor((p.day.ms-elapsed)/1000)!==Math.floor(p.day.ms/1000))save()
  return true
}
function pause(){
  if(!active||active.paused||!tick())return
  active.paused=true;world.freeze(true);save()
  if(active.roaming)active.handle.freeze(true)
  modal('paused','冒险暂停',note(active.roaming?'已暂停探索和计时。':'已获得的星星会保留，退出本轮后需要重新开始。')+'<div class="actions">'+btn('exit',active.roaming?'返回地图':'退出本轮','soft')+btn('resume',active.roaming?'继续探索':'继续挑战','primary')+'</div>',false)
}
function resume(){
  if(!active)return
  dismiss();lastTime=performance.now()
  active.paused=false;world.freeze(false)
  if(active.roaming)active.handle.freeze(false)
  if(active.deck&&active.deck.length===active.matched.length)finish()
}
const actions={
  roam:beginWalk,jump(){active?.handle?.gesture('Jump')},cast(){active?.handle?.gesture('Cast')},
  respawn(){active?.handle?.home()},enterPort(){exitWalkTo(active?.site)},
  visit:go,map(){go(-1)},activities,
  center(){world.tour.control('center')},closer(){world.tour.control('zoom',.84)},
  farther(){world.tour.control('zoom',1/.84)},spin(){world.tour.control('rotate',Math.PI/4)},
  face:showFace,
  tryOn(n){preview=n;navigation()},
  wear,buy:purchase,earn:activities,
  close:dismiss,profiles,shop,missions:missionsPanel,progress,mistakes,
  switch(n){
    if(n===data.current)return dismiss()
    if(data.pin&&(data.guard||profile().paused||!remaining(profile())))return pinPage({index:n})
    switchTo(n)
  },
  sound(){data.sound=!data.sound;save();renderHome();notify(data.sound?'音效已开启':'音效已关闭')},
  claim(n){if(claim(profile(),n)){save();sound('win');missionsPanel();notify('获得 '+missions[n].stars+' 颗星星！')}},
  review(){start(profile().wrong.slice(0,5))},
  retry(n){start([profile().wrong[n]])},
  orders(){modal('orders','兑换记录',orders(profile())+btn('shop','返回商店','soft wide'))},
  redeem,
  confirm(n){if(order(profile(),data.prizes[n])){save();actions.orders();notify('已提交给家长审核')}},
  parents(){pinPage()},admin(n){admin=n;parents()},
  lock(){const p=data.profiles[admin];p.paused=!p.paused;save();parents()},
  extra(){data.profiles[admin].day.extra+=5;save();parents();notify('今天已增加 5 分钟')},
  approve(n){decide(data.profiles[admin],n,true);save();parents();notify('已同意兑换，请记得兑现奖励')},
  decline(n){decide(data.profiles[admin],n,false);save();parents();notify('星星已退回')},
  change(){pinPage(null,true)},
  game(n){setup(n)},level(n){setup(selected,n)},start(){start()},answer,flip,
  hint(){$('#solution').innerHTML='<p class="helper">'+ico('hint')+esc(active.list[active.pos].hint)+'</p>'},
  next(){
    if(!active||active.deck||!tick())return
    if(!active.answered)active.skipped++
    if(active.pos+1>=active.list.length)finish()
    else{active.pos++;active.answered=false;draw()}
  },
  pause,resume,exit(){if(active&&!active.paused&&!tick())return;save();clean()}
}
document.addEventListener('click',e=>{
  const el=e.target.closest('button[data-act]')
  if(!el||el.disabled||panel.open&&!panel.contains(el))return
  const action=el.dataset.act
  if(['admin','approve','decline','change','lock','extra'].includes(action)&&!unlocked)return
  if(!['answer','flip','claim'].includes(action))sound()
  actions[action]?.(Number(el.dataset.n))
})
document.addEventListener('submit',e=>{
  e.preventDefault()
  const f=e.target
  if(f.id==='pinForm'){verify(f);return}
  if(!unlocked)return
  if(f.id==='timeForm'){
    data.profiles[admin].limit=Number(f.elements.limit.value)
    save();parents();notify('已保存每日限时')
  }else if(f.id==='prizeForm'){
    const values=data.prizes.map((r,i)=>({...r,title:f.elements['name'+i].value.trim(),cost:Number(f.elements['price'+i].value)}))
    if(values.some(v=>!v.title))return notify('请填写奖励名称')
    data.prizes=values;save();parents();notify('家庭奖励已更新')
  }
})
document.addEventListener('change',e=>{
  if(e.target.id==='allowPair'&&unlocked){data.profiles[admin].noPair=!e.target.checked;save()}
  if(e.target.id==='guard'&&unlocked){data.guard=e.target.checked;save()}
})
document.addEventListener('keydown',e=>{
  if(panel.open)return
  if(!active){
    const command={ArrowLeft:['rotate',.15],ArrowRight:['rotate',-.15],ArrowUp:['tilt',.09],ArrowDown:['tilt',-.09],'+':['zoom',.9],'-':['zoom',1.1],'0':['center']}[e.key]
    if(command){e.preventDefault();world.tour.control(...command)}
    if(e.key==='Escape')go(-1)
    return
  }
  if(e.repeat)return
  if(active.roaming){
    if(e.key==='Escape'&&!active.handle?.close())active.loading?clean():pause()
    return
  }
  if(e.key==='ArrowRight'&&!active.deck){e.preventDefault();actions.next();return}
  if(e.key==='Escape')pause()
  else if(/^[123]$/.test(e.key)&&!active.deck)answer(+e.key-1)
})
panel.addEventListener('cancel',e=>{
  e.preventDefault()
  if(dialogName==='paused')resume()
  else dismiss()
})
panel.addEventListener('click',e=>{
  if(e.target!==panel||dialogName==='paused')return
  const r=panel.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismiss()
})
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){
    if(active)pause()
    if(unlocked)dismiss()
  }
})
window.addEventListener('pagehide',()=>{if(active)pause()})
window.addEventListener('storage',e=>{
  if(e.key!==key||!e.newValue)return
  data=JSON.parse(e.newValue)
  clean()
  notify('已同步其他标签页的进度，请只在一处游戏')
})
setInterval(tick,300)
renderHome()
if(!storageOK)notify('当前浏览器不支持本地存储，进度仅在本次打开时有效')
