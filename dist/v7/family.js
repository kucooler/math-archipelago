import {fresh,remaining,rollover,multiplication,pick} from '../learning.js'

// Switching the avatar never changes the child signed into the learning game.
// Merge time into the latest family record so a change made in the parent
// panel while this view is open stays in force.
export function family(storage){
  const key='xingqu-family-v1'
  let local=fresh(),pending=0
  function read(){
    try{return JSON.parse(storage?.getItem(key))||local}catch{return local}
  }
  const owner=read().current
  const status={owner,ms:0,blocked:'',sound:read().sound,persistent:!!storage}
  function advance(elapsed=0,force=false){
    pending+=elapsed
    if(!force&&pending<500)return status
    const state=read(),p=state.profiles[owner]
    rollover(p)
    const changed=owner!==state.current
    if(!changed&&!p.paused&&pending){
      p.day.ms+=Math.min(pending,remaining(p))
      local=state
      try{storage?.setItem(key,JSON.stringify(state))}catch{storage=null;status.persistent=false}
    }
    pending=0
    status.ms=remaining(p)
    status.blocked=changed?'学习账号已切换，请重新进入天宫。':p.paused?'家长已暂停今天的游戏。':!status.ms?'今天的游戏时间已经用完了。':''
    return status
  }
  advance(0,true)
  return {status,advance}
}

export function constellation(){
  const stars=[0,0,0],range=[9,19,99]
  let level=0,task,accepted=false
  function next(l=level){
    level=l
    const n=range[level]
    const a=pick(1,n)
    let b=pick(1,n)
    if(task?.value===a*b)b=b%n+1
    task=multiplication(a,b)
    accepted=false
    return task
  }
  function answer(value){
    if(accepted||!task)return
    if(value!==task.value)return false
    accepted=true
    stars[level]=Math.min(7,stars[level]+1)
    return true
  }
  function restart(){stars[level]=0;return next()}
  return {next,answer,restart,get task(){return task},get count(){return stars[level]},get level(){return level}}
}
