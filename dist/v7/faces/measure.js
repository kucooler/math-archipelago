// Coordinates refer to pixel centres. The first two points (pupils) define
// a similarity transform. No landmarks below the eyes affect registration.
export function similarity(src,dst){
  const [[x,y],[s,t]]=src,[[X,Y],[S,T]]=dst
  const length=(s-x)**2+(t-y)**2
  const a=((s-x)*(S-X)+(t-y)*(T-Y))/length
  const b=((s-x)*(T-Y)-(t-y)*(S-X))/length
  return {a,b,dx:X-a*x+b*y,dy:Y-b*x-a*y}
}

export function distance(ref,model){
  const {a,b,dx,dy}=similarity(model,ref)
  return model.slice(2).map(([x,y],i)=>
    Math.hypot(a*x-b*y+dx-ref[i+2][0],b*x+a*y+dy-ref[i+2][1]))
}

// Sample in the original 200 px frame with a low-pass filter before
// decimation. Compute the residual before any visible annotation or blend.
export function compare(ref,model,truth,render,ellipse){
  const {a,b,dx,dy}=similarity(ref,model)
  const [cx,cy,rx,ry]=ellipse
  const sigma=.45*Math.hypot(a,b),r=Math.ceil(3*sigma)
  const {data:reference,width:cols,height:rows}=truth
  const aligned=new Uint8ClampedArray(reference.length)
  const error=new Uint8ClampedArray(reference.length)
  const {data,width,height}=render
  const weights=new Float64Array(2*r+1)
  let residual=0,count=0
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
    const u=a*x-b*y+dx,v=b*x+a*y+dy
    const ix=Math.round(u),iy=Math.round(v)
    const off=4*(y*cols+x)
    if(ix<r||iy<r||ix>=width-r||iy>=height-r)continue
    let red=0,green=0,blue=0,sum=0
    for(let i=-r;i<=r;i++)weights[i+r]=Math.exp(-.5*((ix+i-u)/sigma)**2)
    for(let j=-r;j<=r;j++){
      const w=Math.exp(-.5*((iy+j-v)/sigma)**2)
      let spot=4*((iy+j)*width+ix-r)
      for(let i=0;i<weights.length;i++,spot+=4){
        const t=w*weights[i]
        red+=t*data[spot];green+=t*data[spot+1];blue+=t*data[spot+2]
        sum+=t
      }
    }
    aligned[off]=red/sum;aligned[off+1]=green/sum;aligned[off+2]=blue/sum
    const delta=(Math.abs(red/sum-reference[off])+Math.abs(green/sum-reference[off+1])+
      Math.abs(blue/sum-reference[off+2]))/3
    if(((x-cx)/rx)**2+((y-cy)/ry)**2<1){residual+=delta;count++}
    error[off]=error[off+1]=error[off+2]=delta
    aligned[off+3]=error[off+3]=255
  }
  const offsets=distance(ref,model)
  return {aligned,error,count,offsets,mae:residual/count,mean:offsets.reduce((s,x)=>s+x,0)/offsets.length}
}
