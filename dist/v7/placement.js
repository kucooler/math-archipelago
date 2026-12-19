import {hallOffset,hallRise,gateWidth,gateHeight} from './path.js'

// World transforms shared by the light baker and the live scene.
export function placePalace(model,name){
  for(const part of model.children)if(part.name.startsWith('Gate_')){
    part.scale.set(gateWidth,gateHeight,.82)
    part.position.z=11*(1-.82)
  }
  if(name==='Lingxiao')model.position.set(0,hallRise,-hallOffset)
  if(name==='Tiantai')model.position.set(0,4.38,-12)
}
