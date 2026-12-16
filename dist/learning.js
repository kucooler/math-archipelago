export const games = [
  {title:'乘法风车', icon:'multiply', desc:'选出正确的积，带小飞船收集星星。', levels:['九九乘法表','十九乘法表','九九九乘法表'], ranges:['1～9 相乘','1～19 相乘','1～99 相乘']},
  {title:'记忆小屋', icon:'cards', desc:'翻开两张相同的图案，让它们成为伙伴。', levels:['初识','专注','大师'], ranges:['3 对卡片','6 对卡片','8 对卡片']},
  {title:'规律星台', icon:'planet', desc:'观察数字的变化，找出藏起来的下一项。', levels:['等差数列','交替变化','倍数规律'], ranges:['每次加相同的数','轮流加两个数','乘法与加法']},
  {title:'速算遗迹', icon:'bolt', desc:'算出结果，穿过沙漠里的古老遗迹。', levels:['加减入门','进退位','混合运算'], ranges:['20 以内','100 以内','先乘除后加减']}
]
export const people = [
  {name:'伊泽',age:8,theme:'云朵冒险家',map:'晴空群岛'},
  {name:'麦琪',age:12,theme:'星空探索家',map:'极光群岛'}
]
export const prizes = [
  {title:'选一次睡前故事',cost:10,icon:'book'},
  {title:'决定周末甜点',cost:25,icon:'cake'},
  {title:'家庭电影之夜',cost:50,icon:'movie'},
  {title:'策划一次全家出游',cost:100,icon:'tent'}
]
export const missions = [
  {title:'完成一轮冒险',field:'rounds',need:1,stars:3},
  {title:'答对 10 道数学题',field:'right',need:10,stars:5},
  {title:'完成一次记忆配对挑战',field:'memory',need:1,stars:3}
]
export const pick = (lo,hi)=>Math.floor(Math.random()*(hi-lo+1))+lo
export function shuffle(values) {
  const a=[...values]
  for(let i=a.length-1;i>0;i--){
    const j=pick(0,i)
    ;[a[i],a[j]]=[a[j],a[i]]
  }
  return a
}
export function options(value,offsets=[1,2,5]) {
  const set=new Set([value])
  for(const offset of shuffle(offsets)) {
    const n=value+offset*(Math.random()<.5?1:-1)
    if(n>0) set.add(n)
    if(set.size===3)break
  }
  for(let i=1;set.size<3;i++)set.add(value+i)
  return shuffle(set)
}
export function multiplication(a,b){
  const value=a*b, x=Math.max(a,b), y=Math.min(a,b)
  const m=x<10 ? (x<=5?x-1:5) : Math.floor(x/10)*10
  const hint=y===1?'任何数乘 1，都等于它自己。':m===x?
    '先算 '+x/10+' × '+y+'，再把结果乘 10。':
    '把 '+x+' 拆成 '+m+' 和 '+(x-m)+'，分别乘 '+y+'，再相加。'
  const why=y===1?x+' 个 1 就是 '+x+'。':x<6?Array(y).fill(x).join(' + ')+' = '+value:
    m===x?x/10+' × '+y+' × 10 = '+value:
    m+' × '+y+' + '+(x-m)+' × '+y+' = '+m*y+' + '+(x-m)*y+' = '+value
  return {expr:a+' × '+b,value,hint,why,choices:options(value,[a,b,10,Math.max(1,b-1)])}
}
function sequence(level) {
  const start=pick(1,8), step=pick(2,6), other=pick(1,6)+step, factor=pick(2,3)
  const a=[start]
  for(let i=0;i<4;i++)a.push(level===2?a[i]*factor+step:a[i]+(level===1 && i%2?other:step))
  const value=a.pop()
  const hint=['看看相邻两个数相差多少。','试试看，第一步和第三步有什么相同？','每次先乘 2 或 3，再加同一个数。'][level]
  const why=['每次加 '+step,'轮流加 '+step+' 和 '+other,'每次乘 '+factor+'，再加 '+step][level]
  return {expr:a.join('，'),value,hint,why:why+'，下一项是 '+value+'。',choices:options(value,[1,step,other])}
}
function arithmetic(level){
  if(level===2){
    const a=pick(2,12), b=pick(2,12), c=pick(10,80), div=pick(0,1)
    const part=div?a:a*b
    return {expr:c+' + '+(div?a*b+' ÷ '+b:a+' × '+b),value:c+part,hint:'先算乘除法，再做加法。',why:'先算出 '+part+'，再算 '+c+' + '+part+' = '+(c+part),choices:options(c+part,[b,a,10])}
  }
  const max=level?100:20, a=pick(level?11:2,max-1), b=pick(1,max-a), sum=a+b, sub=pick(0,1)
  return {expr:sub?sum+' − '+b:a+' + '+b,value:sub?a:sum,hint:sub?'想一想，什么数加上 '+b+' 是 '+sum+'？':'可以先凑成整十，再加剩下的数。',why:'加减互逆，'+a+' + '+b+' = '+sum+'，所以 '+sum+' − '+b+' = '+a+'。',choices:options(sub?a:sum,[1,2,10])}
}
export function questions(game,level){
  const list=[]
  const max=[9,19,99][level]
  while(list.length<5){
    const q=game===0?multiplication(pick(level?[1,10,20][level]:1,max),pick(level===2?10:1,max)):
      game===2?sequence(level):arithmetic(level)
    if(!list.some(x=>x.expr===q.expr))list.push({...q,game,level})
  }
  return list
}
export const dateKey=(d=new Date())=>[d.getFullYear(),d.getMonth()+1,d.getDate()].join('-')
function today(){return {date:dateKey(),ms:0,rounds:0,right:0,memory:0,claimed:[],extra:0}}
export function fresh(){
  return {current:0,sound:true,pin:null,guard:false,prizes:structuredClone(prizes),profiles:people.map((_,i)=>({
    stars:0,earned:0,day:today(),limit:30,paused:false,wrong:[],history:[],orders:[],correct:0,total:0,rounds:0,levels:games.map(()=>i)
  }))}
}
export function rollover(p) {
  if(p.day.date!==dateKey())p.day=today()
}
export function remaining(p){
  return Math.max(0,(p.limit+p.day.extra)*60000-p.day.ms)
}
export function winStars(p,n){p.stars+=n;p.earned+=n}
export function claim(p,i){
  const m=missions[i]
  if(p.day[m.field]<m.need||p.day.claimed.includes(i))return false
  p.day.claimed.push(i)
  winStars(p,m.stars)
  return true
}
export function mark(p,q,ok) {
  p.total++
  if(ok){p.correct++;p.day.right++}
  p.wrong=p.wrong.filter(x=>x.expr!==q.expr)
  if(!ok)p.wrong.unshift(q)
}
export function order(p,item){
  if(item.cost>p.stars || item.cost<=0)return false
  p.stars-=item.cost
  p.orders.unshift({...item,at:Date.now(),state:0})
  return true
}
export function decide(p,i,approve){
  const o=p.orders[i]
  if(!o||o.state)return false
  o.state=approve?1:2
  if(!approve)p.stars+=o.cost
  return true
}
export async function hashPin(pin,salt){
  const encoder=new TextEncoder()
  const key=await crypto.subtle.importKey('raw',encoder.encode(pin),'PBKDF2',false,['deriveBits'])
  const bytes=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:encoder.encode(salt),iterations:150000},key,256)
  return Array.from(new Uint8Array(bytes)).join('-')
}
