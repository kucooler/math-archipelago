import {poses} from '../stage.js'
import {people} from '../learning.js'
import {silk} from './royals.js?v=12.1'
import {controls} from './controls.js'
import {constellation} from './family.js'

const $=s=>document.querySelector(s)
const all=s=>Array.from(document.querySelectorAll(s))
function choice(container,label,onclick){
  const b=document.createElement('button')
  b.textContent=label
  b.className='choice'
  b.onclick=onclick
  $(container).append(b)
  return b
}
let audio
function bells(notes){
  try{
    audio??=new AudioContext()
    if(audio.state==='suspended')audio.resume()
    notes.forEach((frequency,i)=>{
      const t=audio.currentTime+.102*i,voice=audio.createOscillator(),level=audio.createGain()
      voice.frequency.value=frequency
      level.gain.setValueAtTime(0,t)
      level.gain.linearRampToValueAtTime(.057,t+.011)
      level.gain.exponentialRampToValueAtTime(.0001,t+.83)
      voice.connect(level).connect(audio.destination)
      voice.start(t);voice.stop(t+.85)
    })
  }catch{}
}

export function interfaceFor(game,budget,prefs){
  const sheet=$('#sheet'),cast=$('[data-do=Cast]'),hud=$('#hud')
  const session=budget.status,quiz=constellation()
  let sound=prefs.get('sound',session.sound),notifyId,lastArea='',paused=false
  const ring=(...notes)=>{if(sound)bells(notes)}
  function notify(message){
    clearTimeout(notifyId)
    $('#toast').textContent=message
    $('#toast').hidden=false
    notifyId=setTimeout(()=>$('#toast').hidden=true,2400)
  }
  function dismiss(){
    $('#express').hidden=$('#swatches').hidden=true
  }
  function view(){
    $('#back').hidden=!game.portrait
    $('#hall').hidden=game.area!=='凌霄宝殿'||!!game.portrait
    $('#stickBox').hidden=!!game.portrait
    $('#goal').textContent=game.portrait===2?'表情特写 · 拖动旋转':game.portrait?'全身 · 拖动旋转':
      game.area==='凌霄宝殿'?'已抵达主殿':game.area==='白玉云桥'||game.area==='莲华台'?'穿过南天门，前往凌霄殿':
      game.area==='登云阶'||game.area==='凌霄殿前'?'走进朱红廊柱间的殿门':'沿白玉阶登上凌霄殿'
  }
  function changeLens(n){
    dismiss()
    game.frame(n);view()
  }
  const colors=['#f1ba55','#39bcab','#ec7186','#f4ffff']
  const saved=[0,1].map(i=>prefs.get('silk'+i,0))
  for(const [i,actor] of game.pair.actors.entries())actor.dye(saved[i])
  function swatches(){
    $('#swatches').replaceChildren()
    silk.forEach((name,i)=>{
      const b=choice('#swatches',name,()=>{
        const k=game.pair.active
        saved[k]=i
        prefs.set('silk'+k,i)
        game.pair.hero.dye(i)
        game.action('Bow')
        swatches();ring(659,880)
      })
      const dot=document.createElement('i')
      dot.style.setProperty('--color',colors[i]);b.prepend(dot)
      b.setAttribute('aria-pressed',i===saved[game.pair.active]?'true':'false')
    })
  }
  function characters(){
    const active=game.pair.active
    all('[data-hero]').forEach((b,i)=>{
      b.setAttribute('aria-pressed',String(i===active))
      b.setAttribute('aria-label',i===active?'正在操控'+people[i].name:'切换到'+people[i].name)
    })
    $('#actions').classList.toggle('girl',!!active)
    cast.querySelector('use').setAttribute('href',active?'#phoenix':'#dragon')
    cast.querySelector('span').textContent=active?'唤凤凰':'唤青龙'
    swatches()
  }
  function swap(){
    const i=game.swap()
    characters();ring(i?880:523,i?1175:784)
  }
  function action(name){
    dismiss()
    if(!game.action(name))return
    if(name==='Duo')ring(392,523,659,784,1046,1318)
    else if(name==='Cast')ring(...(game.pair.active?[659,880,1175,1318]:[330,392,523,784]))
    else ring(659,name==='Jump'?988:784)
    view()
  }
  function settings(){
    $('#audio').textContent=sound?'音效已开':'音效已关'
    $('#quality').textContent=prefs.lite?'画质 · 流畅':'画质 · 精细'
  }
  function modal(name){
    dismiss()
    input.clear()
    paused=name!=='quiz'
    for(const p of all('#sheet section'))p.hidden=p.id!==name
    if(!sheet.open)sheet.showModal()
  }
  function close(){
    if(session.blocked)return
    sheet.close();paused=false;input.clear()
  }
  function block(){
    $('#reason').textContent=session.blocked
    modal('blocked')
  }
  function pause(){
    budget.advance(0,true)
    if(session.blocked)return block()
    const s=Math.ceil(session.ms/1000)
    $('#timeLeft').textContent=people[session.owner].name+'今日剩余 '+Math.floor(s/60)+' 分 '+s%60+' 秒'
    settings();modal('pausePanel')
  }
  function depart(){
    if(!hud.classList.contains('welcome')||game.opening||sheet.open)return
    hud.classList.remove('welcome')
    game.explore()
    ring(523,784,988)
  }
  $('#depart').onclick=depart
  $('#compose').onclick=()=>game.compose()
  function skip(){
    game.skip()
    refresh()
  }
  const shortcuts={KeyQ:swap,KeyE:()=>$('#mood').click(),KeyF:()=>action('Cast'),KeyR:()=>action('Duo'),
    Space:()=>action('Jump'),KeyC:()=>$('#lens').click(),Escape:()=>!$('#express').hidden?dismiss():game.portrait?changeLens(0):pause()}
  const input=controls($('#world'),$('#stick'),{
    dismiss,
    tap:(x,y)=>{if(!sheet.open)game.inspect(x,y)},
    look:(...args)=>{if(!game.opening&&!sheet.open)game.orbit(...args)},
    shortcut(code){
      if(code==='Enter'&&hud.classList.contains('welcome')){game.opening?skip():depart();return true}
      if(!shortcuts[code])return false
      if(game.opening)skip()
      else{depart();shortcuts[code]()}
      return true
    }
  })
  $('#skip').onclick=skip
  $('#menu').onclick=pause
  $('#resume').onclick=close
  $('#again').onclick=()=>{prefs.set('film',true);location.reload()}
  $('#audio').onclick=()=>{sound=!sound;prefs.set('sound',sound);settings();ring(523,784)}
  $('#quality').onclick=()=>{prefs.set('lite',!prefs.lite);location.reload()}
  sheet.oncancel=e=>{e.preventDefault();close()}
  $('#lens').onclick=()=>changeLens((game.portrait+1)%3)
  $('#back').onclick=()=>changeLens(0)
  $('#mood').onclick=()=>{
    const show=$('#express').hidden
    dismiss()
    $('#express').hidden=!show
  }
  all('[data-do]').forEach(b=>b.onclick=()=>action(b.dataset.do))
  all('[data-hero]').forEach((b,i)=>b.onclick=()=>{if(i!==game.pair.active)swap();else changeLens(game.portrait?0:1)})
  for(const [name,title] of poses)choice('#express',title,()=>{
    if(['Wink','Wonder','Smile','Think'].includes(name)&&game.portrait!==2)changeLens(2)
    if(['Dance','Bow','Cheer','Wave'].includes(name)&&game.portrait===2)changeLens(1)
    action(name)
  })
  $('#silks').onclick=()=>{
    changeLens(1)
    $('#swatches').hidden=false
  }

  const stars=[[18,90],[56,60],[99,51],[139,20],[181,78],[254,91],[286,28]].map(([x,y])=>{
    const c=document.createElementNS('http://www.w3.org/2000/svg','circle')
    c.setAttribute('cx',x);c.setAttribute('cy',y);c.setAttribute('r',7)
    $('#chart').append(c)
    return c
  })
  function lights(){
    stars.forEach((s,i)=>s.classList.toggle('lit',i<quiz.count))
    $('#next').textContent=quiz.count===7?'再来一轮':'下一题'
  }
  function question(task){
    lights()
    all('#levels button').forEach((b,i)=>b.setAttribute('aria-pressed',String(quiz.level===i)))
    $('#sum').textContent=task.expr+' = ?'
    $('#answers').replaceChildren()
    $('#hint').textContent='答对一题，点亮一颗北斗星'
    for(const n of task.choices){
      const button=choice('#answers',n,()=>{
        if(!quiz.answer(n)){
          $('#hint').textContent=task.hint
          button.disabled=true
          return
        }
        button.setAttribute('aria-pressed','true')
        all('#answers button').forEach(b=>b.disabled=true)
        $('#sum').textContent=task.expr+' = '+task.value
        $('#hint').textContent=quiz.count===7?'北斗七星已点亮！合力召唤青龙与凤凰。':task.why
        lights()
        ring(523,659,784)
        if(quiz.count===7)$('#finish').textContent='龙凤共鸣'
      })
    }
    $('#finish').textContent='回到主殿'
  }
  for(const [i,label] of ['九九','十九','九十九'].entries())choice('#levels',label,()=>{
    const task=quiz.next(i)
    question(quiz.count===7?quiz.restart():task)
  })
  $('#skyMap').onclick=()=>{
    if(quiz.count===7)question(quiz.restart())
    else question(quiz.next(quiz.task?quiz.level:session.owner))
    modal('quiz')
  }
  $('#next').onclick=()=>question(quiz.count===7?quiz.restart():quiz.next())
  $('#finish').onclick=()=>{close();if(quiz.count===7)action('Duo')}
  function refresh(){
    if($('#compose').hidden===game.closeup)$('#compose').hidden=!game.closeup
    if(game.opening!==hud.hidden){
      hud.hidden=game.opening
      $('#intro').hidden=!game.opening
      if(!game.opening)prefs.set('film',false)
    }
    if(game.area!==lastArea||$('#back').hidden===!!game.portrait){
      lastArea=game.area;$('#area').textContent=lastArea;view()
      if(lastArea==='凌霄宝殿')ring(392,523,784,988)
    }
    const locked=game.magic>.1
    if(cast.disabled!==locked)cast.disabled=$('[data-do=Duo]').disabled=locked
  }
  if(session.owner===1)game.swap()
  characters()
  if(!prefs.get('film',false))skip()
  $('#intro').hidden=!game.opening
  refresh()
  if(!session.persistent)notify('无法持久保存，时长仅在本次打开时有效')
  function axes(){
    if(sheet.open)return [0,0]
    const v=input.axes()
    if(v[0]||v[1]){
      if(game.opening)skip()
      depart()
    }
    return v
  }
  return {refresh,pause,block,get paused(){return paused},axes,clear:input.clear}
}
