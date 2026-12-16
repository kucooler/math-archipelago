import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {JSDOM,VirtualConsole} from 'jsdom'
import {setTimeout as wait} from 'node:timers/promises'

test('playable HTML fallback, rewards, memory pairs, parent controls and time lock',async t=>{
  const errors=[],console=new VirtualConsole()
  console.on('jsdomError',e=>errors.push(e))
  const {window:w}=new JSDOM(readFileSync('dist/index.html','utf8'),{url:'https://example.org',virtualConsole:console,pretendToBeVisual:true})
  Object.assign(globalThis,{window:w,document:w.document,localStorage:w.localStorage})
  w.HTMLDialogElement.prototype.showModal=function(){this.open=true}
  w.HTMLDialogElement.prototype.close=function(){this.open=false}
  w.HTMLCanvasElement.prototype.getContext=()=>null
  const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s))
  const key='xingqu-family-v1',data=()=>JSON.parse(localStorage.getItem(key))
  const click=(a,n)=>{const el=$('[data-act="'+a+'"]'+(n===undefined?'':'[data-n="'+n+'"]'));assert.ok(el,'missing '+a);el.click()}
  const until=async(cond)=>{for(let i=0;i<80;i++){if(cond())return;await wait(25)}assert.fail('timed out')}
  function pin(value){
    const f=$('#pinForm')
    f.elements.pin.value=value
    if(f.elements.repeat)f.elements.repeat.value=value
    f.requestSubmit()
  }
  const original=globalThis.setInterval
  let tick
  globalThis.setInterval=f=>{tick=f}
  const log=globalThis.console.error
  globalThis.console.error=()=>{}
  t.after(()=>{w.close();globalThis.setInterval=original;globalThis.console.error=log})
  await import('../dist/app.js')
  globalThis.console.error=log
  globalThis.setInterval=original
  assert.equal(all('#spots button').length,5)
  click('visit',0);click('game',0);click('level',2);click('start')
  click('pause');assert.ok($('#panel').open);click('resume')
  function answer(correct){
    const [a,b]=$('.prompt h2').textContent.match(/\d+/g).map(Number)
    const answers=all('.answer')
    answers.find(el=>(+el.textContent===a*b)===correct).click()
    assert.equal(all('.answer:disabled').length,3)
    click('next')
  }
  click('hint')
  answer(false)
  for(let i=0;i<4;i++)answer(true)
  assert.equal(data().profiles[0].stars,12)
  assert.equal(data().profiles[0].wrong.length,1)
  click('close');click('mistakes');click('review');answer(true)
  assert.equal(data().profiles[0].wrong.length,0)
  click('close');click('missions');click('claim',0);click('close')
  assert.equal(data().profiles[0].stars,16)
  assert.match($('.profile').textContent,/伊泽/)
  click('visit',4)
  assert.match($('.closet h2').textContent,/伊泽/)
  click('tryOn',1)
  assert.equal(data().profiles[0].stars,16)
  click('buy');click('close')
  assert.equal(data().profiles[0].stars,16)
  click('map')
  click('shop');click('redeem',0);click('confirm',0)
  assert.equal(data().profiles[0].stars,6)
  click('close');click('parents');pin('5274')
  await until(()=>$('#timeForm'))
  click('decline',0);assert.equal(data().profiles[0].stars,16)
  $('#guard').click()
  click('close');click('visit',4);click('tryOn',1);click('buy');click('wear')
  assert.equal(data().profiles[0].stars,11)
  assert.equal(data().profiles[0].look,1)
  click('tryOn',0);click('wear');click('tryOn',1);click('wear')
  assert.equal(data().profiles[0].stars,11)
  click('map');click('parents');pin('5274')
  await until(()=>$('#timeForm'))
  click('lock');click('close');click('visit',0);click('game',0)
  assert.ok($('#panel.blocked'))
  click('close');click('profiles');click('switch',1);pin('1234')
  await until(()=>$('.error')?.textContent.includes('不正确'))
  assert.equal(data().current,0)
  pin('5274')
  await until(()=>data().current===1)
  assert.equal(data().profiles[1].stars,0)
  assert.ok(document.body.classList.contains('night'))
  assert.match($('.profile').textContent,/麦琪/)
  click('visit',4);click('tryOn',1)
  assert.equal(data().profiles[1].look,0)
  assert.ok($('[data-act=earn]'))
  click('map')
  click('visit',2);click('activities')
  document.querySelector('#panel [data-act=game][data-n="0"]').click()
  click('start')
  click('hint');click('next')
  assert.equal($('.steps b').textContent,'2 / 5')
  assert.equal(data().profiles[1].total,0)
  answer(true)
  click('next');click('next');click('next')
  assert.equal(data().profiles[1].total,1)
  assert.equal(data().profiles[1].day.rounds,0)
  assert.equal(data().profiles[1].wrong.length,0)
  assert.match($('.results h3').textContent,/跳过 4/)
  click('close')
  click('visit',1);click('game',1);click('level',0);click('start')
  const pairs=new Map()
  for(let i=0;i<6;i+=2){
    click('flip',i);click('flip',i+1)
    for(let j=i;j<=i+1;j++){
      const symbol=all('.card')[j].textContent
      if(!pairs.has(symbol))pairs.set(symbol,[])
      pairs.get(symbol).push(j)
    }
    await wait(980)
  }
  for(const [a,b] of pairs.values()){
    if($('#panel.results')||all('.card')[a]?.disabled)continue
    click('flip',a);click('flip',b);await wait(400)
  }
  await until(()=>$('#panel.results'))
  assert.equal(data().profiles[1].stars,5)
  click('close')
  for(const g of [2,3]){
    click('visit',g);click('game',g);click('start');click('answer',1)
    click('pause');click('exit')
  }
  const next=data()
  next.profiles[1].day.ms=1799970
  w.dispatchEvent(new w.StorageEvent('storage',{key,newValue:JSON.stringify(next)}))
  click('visit',0);click('game',0);click('start')
  await wait(80);tick()
  assert.ok($('#panel.blocked'))
  assert.equal($('#play').hidden,true)
  assert.equal(data().profiles[1].day.ms,1800000)
  assert.deepEqual(errors,[])
})
