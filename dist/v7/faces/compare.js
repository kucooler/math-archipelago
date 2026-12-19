import {compare} from './measure.js'
import {marks} from './marks.js'

const panels=[...document.querySelectorAll('canvas')]
const buttons=[...document.querySelectorAll('button')]
const select=id=>document.querySelector(id)
const status=select('#status'),blend=select('#mix'),labels=select('#landmarks'),error=select('#error')
const names=['伊泽','麦琪'],cache=[]
// The visible jawline traced once on each concept crop. Do not infer a
// silhouette through the hair or use the trace to deform the renders.
const contour=[
  [[86,148],[89,153],[94,159],[101,166],[114,174],[128,179],[137,180],[149,178],[163,171],[170,165],[175,158],[180,148],[181,132]],
  [[80,117],[82,132],[86,143],[90,149],[96,155],[110,161],[119,164],[131,161],[144,154],[158,143],[169,130]]
]
let actor=0

function buffer(w,h){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  return canvas.getContext('2d')
}
async function pixels(url){
  const photo=new Image()
  photo.src=url
  await photo.decode()
  const ctx=buffer(photo.naturalWidth,photo.naturalHeight)
  ctx.drawImage(photo,0,0)
  return ctx.getImageData(0,0,photo.naturalWidth,photo.naturalHeight)
}
function bitmap(data){
  const ctx=buffer(200,200)
  ctx.putImageData(new ImageData(data,200,200),0,0)
  return ctx.canvas
}
async function load(id){
  const [source,old,now]=await Promise.all(['art','v12-','fix-'].map(name=>pixels(name+id+'.png')))
  const {points,ellipse}=marks[id]
  const [ref,before,after]=points
  const values=[compare(ref,before,source,old,ellipse),compare(ref,after,source,now,ellipse)]
  const base=bitmap(source.data)
  return {
    normal:[base,...values.map(t=>bitmap(t.aligned))],
    diff:[base,...values.map(t=>bitmap(t.error))],values
  }
}

function render(){
  if(!cache[actor])return
  const {normal,diff,values}=cache[actor]
  const {points,ellipse,origin}=marks[actor]
  blend.disabled=error.checked
  select('output').textContent=error.checked?'—':blend.value+'%'
  const [x,y]=origin
  for(const [i,canvas] of panels.entries()){
    const ctx=canvas.getContext('2d')
    ctx.save()
    ctx.scale(4,4)
    ctx.translate(-x,-y)
    ctx.clearRect(x,y,134,134)
    ctx.drawImage((error.checked?diff:normal)[i],0,0)
    if(i&&!error.checked){
      ctx.globalAlpha=+blend.value/100
      ctx.drawImage(normal[0],0,0)
      ctx.globalAlpha=1
    }
    if(labels.checked){
      ctx.translate(.5,.5)
      ctx.strokeStyle='#6ffff4';ctx.lineWidth=.32
      ctx.beginPath()
      for(const [a,b] of points[0]){
        ctx.moveTo(a-1.64,b);ctx.lineTo(a+1.64,b)
        ctx.moveTo(a,b-1.64);ctx.lineTo(a,b+1.64)
      }
      ctx.stroke()
      ctx.strokeStyle='#ffde86'
      ctx.beginPath()
      for(const [i,[x,y]] of contour[actor].entries()){
        if(i===0)ctx.moveTo(x,y)
        else ctx.lineTo(x,y)
      }
      ctx.stroke()
      ctx.strokeStyle='#6ffff4'
      ctx.setLineDash([1,1.4])
      ctx.beginPath();ctx.ellipse(...ellipse,0,0,Math.PI*2);ctx.stroke()
    }
    ctx.restore()
  }
  const rows=['鼻孔中点','左嘴角（画面左）','右嘴角（画面右）','下唇中点','下巴底部','近侧耳缘']
  const tbody=select('tbody')
  if(tbody.dataset.id!==String(actor)){
    tbody.dataset.id=actor
    tbody.replaceChildren()
    rows.forEach((label,i)=>{
      const row=tbody.insertRow()
      row.insertCell().textContent=label
      for(const v of values)row.insertCell().textContent=v.offsets[i].toFixed(1)
    })
  }
  const output=field=>values.map(t=>t[field].toFixed(1)).join(' → ')
  status.textContent=names[actor]+'　六点平均偏差 '+output('mean')+' 像素　·　色差均值 '+output('mae')+'　·　统计区域 '+values[0].count+' 像素'
}

async function show(id){
  actor=id
  buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===id)))
  if(!cache[id]){
    status.textContent='正在载入'+names[id]+'的对照图…'
    try{cache[id]=await load(id)}
    catch{
      if(id===actor)status.textContent='载入失败，请点角色名字重试。'
      return
    }
  }
  if(id===actor)render()
}
buttons.forEach((button,i)=>button.onclick=()=>show(i))
for(const el of [blend,error,labels])el.oninput=render
show(0)
