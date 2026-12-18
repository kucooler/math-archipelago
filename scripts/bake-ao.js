// Offline hemispherical visibility for the three stationary sets. Orthographic
// depth maps in object space avoid shipping any additional light maps.
export function occlusion(parts,actor=false){
  const size=928,depth=new Float32Array(size*size)
  let xmin=Infinity,ymin=Infinity,zmin=Infinity,xmax=-Infinity,ymax=-Infinity,zmax=-Infinity
  let count=0
  for(const {p} of parts){
    count+=p.length/3
    for(let k=0;k<p.length;k+=3){
      xmin=Math.min(p[k],xmin);ymin=Math.min(p[k+1],ymin);zmin=Math.min(p[k+2],zmin)
      xmax=Math.max(p[k],xmax);ymax=Math.max(p[k+1],ymax);zmax=Math.max(p[k+2],zmax)
    }
  }
  const s=(size-4)/Math.hypot(xmax-xmin,ymax-ymin,zmax-zmin)
  const X=new Float32Array(count),Y=new Float32Array(count),Z=new Float32Array(count)
  const light=new Float32Array(count),norm=new Float32Array(count)
  for(let i=0;i<40;i++){
    const a=i*2.399963,b=(i+.5)/40*1.84-.84,c=Math.sqrt(1-b*b)
    const u=Math.cos(a),v=Math.sin(a)
    let j=0
    depth.fill(-100)
    for(const {p,index} of parts){
      const off=j
      for(let k=0;k<p.length;k+=3,j++){
        const x=p[k]-(xmin+xmax)*.5,y=p[k+1]-(ymin+ymax)*.5,z=p[k+2]-(zmin+zmax)*.5
        X[j]=size*.5+(v*x-u*z)*s;Y[j]=size*.5+(c*y-b*(u*x+v*z))*s
        Z[j]=b*y+c*(u*x+v*z)
      }
      for(let k=0;k<index.length;k+=3){
        const A=index[k]+off,B=index[k+1]+off,C=index[k+2]+off
        const x=X[A],y=Y[A],x1=X[B]-x,x2=X[C]-x,y1=Y[B]-y,y2=Y[C]-y
        const det=x1*y2-x2*y1
        if(Math.abs(det)<.015)continue
        const left=Math.ceil(Math.min(x,X[B],X[C])),right=Math.max(x,X[B],X[C])
        const bot=Math.max(y,Y[B],Y[C])
        for(let r=Math.ceil(Math.min(y,Y[B],Y[C]));r<=bot;r++)for(let q=left;q<=right;q++){
          const l=((q-x)*y2-(r-y)*x2)/det
          if(l<0||l>1)continue
          const m=((r-y)*x1-(q-x)*y1)/det
          if(m<0||m+l>1)continue
          const h=Z[A]+l*(Z[B]-Z[A])+m*(Z[C]-Z[A])
          const idx=r*size+q
          if(h>depth[idx])depth[idx]=h
        }
      }
    }
    j=0
    for(const {n} of parts)for(let k=0;k<n.length;k+=3,j++){
      const d=b*n[k+1]+c*(u*n[k]+v*n[k+2])
      if(d<=.06)continue
      const hit=depth[Math.round(Y[j])*size+Math.round(X[j])]-Z[j]
      if(hit>(actor?.0052:.038)/d)light[j]+=d*(.64+.36/(1+hit))
      norm[j]+=d
    }
  }
  let j=0
  for(const {rgba,channels=4,amount=1} of parts)for(let k=0;k<rgba.length;k+=channels,j++){
    const f=light[j]/Math.max(.1,norm[j])
    for(let l=0;l<3;l++)rgba[k+l]*=1-amount*f*(actor?.81+.064*l:.81-.05*l)
  }
}
