// Centimetres. Vertical residuals for near-horizontal surfaces.
function fit(p){
 let x=0,y=0,z=0,xx=0,zz=0,xz=0,xy=0,zy=0,n=p.length
 for(let [a,b,c] of p){x+=a;y+=b;z+=c;xx+=a*a;zz+=c*c;xz+=a*c;xy+=a*b;zy+=c*b}
 xx-=x*x/n;zz-=z*z/n;xz-=x*z/n;xy-=x*y/n;zy-=z*y/n
 const d=xx*zz-xz*xz
 if(Math.abs(d)<1e-7)return null
 const a=(xy*zz-zy*xz)/d,b=(zy*xx-xy*xz)/d
 if(a*a+b*b>Math.tan(Math.PI/36)**2)return null
 return (X,Z)=>a*X+b*Z+(y-a*x-b*z)/n
}
export function evaluate(input,seed){
 let state=seed
 const rand=()=>((state=(1664525*state+1013904223)>>>0)/4294967296)
 const points=input.map(([x,y,z])=>[x,y+(rand()-.5)*.4,z])
 let best=[],lower=null
 for(let i=0;i<180;i++){
  const m=fit(Array.from({length:3},()=>points[Math.floor(rand()*points.length)]))
  if(!m)continue
  const support=points.filter(([x,y,z])=>Math.abs(y-m(x,z))<.32)
  if(support.length>best.length)best=support
  if(support.length>=points.length*.15){
   const f=fit(support)
   if(f&&(!lower||f(0,0)<lower(0,0)))lower=f
  }
 }
 const model=fit(best)
 if(!model)throw Error('Insufficient plane support')
 const height=model(0,0),error=10*Math.abs(height-74)
 const lowerHeight=lower?.(0,0),lowerError=lower?10*Math.abs(lowerHeight-74):null
 // A desk should be the base of everything in this cropped scene.
 const below=lower?points.filter(([x,y,z])=>y<lower(x,z)-1).length:points.length
 const decision=below>.02*points.length?'rescan':'accept'
 return {decision,points,model,height,error,lowerHeight,lowerError,report:'Most support   '+height.toFixed(2)+' cm    /    Lower plane   '+(lower?lowerHeight.toFixed(2)+' cm':'no fit')+'   /   '+decision}
}
