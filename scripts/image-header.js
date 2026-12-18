// GLTFLoader in Node requires a bitmap interface for its asset sanity
// checks. Rendering uses the browser image decoder, never this substitute.
export async function imageHeader(blob){
  const view=new DataView(await blob.arrayBuffer())
  if(view.getUint32(0)===0x89504e47)return {width:view.getUint32(16),height:view.getUint32(20)}
  if(view.getUint16(0)===0xffd8){
    for(let i=2;i+8<view.byteLength;){
      if(view.getUint8(i)!==255)break
      const marker=view.getUint8(i+1)
      if(marker>=0xc0&&marker<=0xc3)return {width:view.getUint16(i+7),height:view.getUint16(i+5)}
      if(marker===0xda||marker===0xd9)break
      const n=view.getUint16(i+2)
      if(n<2)break
      i+=n+2
    }
  }
  throw Error('Invalid embedded texture')
}
