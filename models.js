// Pure JS training. A sample is a 15-column brightness profile.
// The demo does not use real image labels in training or threshold selection.
const SteelModel=(()=>{
 const sigmoid=x=>1/(1+Math.exp(-x))
 function random(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 }
 function synthetic(hard,seed=903){
  const rand=random(seed),rows=[]
  for(let i=0;i<1200;i++){
   const y=i%2,amp=8+25*rand(),width=.8+1.35*rand(),offset=rand()*1.6-.8
   const sign=i%8===0?1:-1,step=25+125*rand(),cut=rand()*10-5,blur=.35+1.6*rand()
   const profile=[]
   for(let x=-7;x<=7;x++){
    let v=5*(rand()-.5)
    if(y)v-=amp*Math.exp(-.5*((x-offset)/width)**2)
    if(hard&&i%4===0)v+=step*sigmoid(sign*(x-cut)/blur)
    profile.push(v)
   }
   rows.push({profile,y})
  }
  return rows
 }
 function input(p,net){
  if(net){
   const avg=p.reduce((a,b)=>a+b)/15
   return p.map(x=>(x-avg)/12)
  }
  const triplet=i=>(p[i]+p[i+1]+p[i+2])/3
  const a=triplet(0),b=triplet(6),c=triplet(12)
  return [(a+c-2*b)/20,Math.abs(a-c)/20]
 }
 // 15 inputs, 8 ReLU units, 1 sigmoid. The baseline uses 2 explicit features.
 function train(net,hard,seed=903){
  const rand=random(seed),rows=synthetic(hard,seed).map(({profile,y})=>({x:input(profile,net),y}))
  const hidden=new Float64Array(8),w=new Float64Array(net?137:3),g=w.slice(),m=w.slice(),v=w.slice()
  if(net)for(let i=0;i<136;i++)w[i]=i%16===15&&i<128?0:(rand()-.5)*.8
  function predict(x){
   if(!net)return sigmoid(w[0]*x[0]+w[1]*x[1]+w[2])
   let z=w[136]
   for(let u=0;u<8;u++){
    let b=w[16*u+15]
    for(let k=0;k<15;k++)b+=w[16*u+k]*x[k]
    hidden[u]=Math.max(0,b)
    z+=hidden[u]*w[128+u]
   }
   return sigmoid(z)
  }
  const loss=[]
  let t=0
  for(let epoch=0;epoch<24;epoch++){
   let total=0
   for(let i=rows.length-1;i>0;i--){
    const j=Math.floor(rand()*(i+1));[rows[i],rows[j]]=[rows[j],rows[i]]
   }
   for(let i=0;i<rows.length;i++){
    const {x,y}=rows[i],p=predict(x),err=p-y
    total-=Math.log(Math.max(1e-12,y?p:1-p))
    if(net){
     g[136]+=err
     for(let u=0;u<8;u++)if(hidden[u]>0){
      const delta=w[128+u]*err
      g[128+u]+=err*hidden[u];g[16*u+15]+=delta
      for(let k=0;k<15;k++)g[16*u+k]+=delta*x[k]
     }
    }else{g[0]+=err*x[0];g[1]+=err*x[1];g[2]+=err}
    if((i+1)%40===0){
     t++
     const rate=(net?.008:.035)*Math.sqrt(1-.999**t)/(1-.9**t)
     for(let j=0;j<w.length;j++){
      const d=g[j]/40
      m[j]=.9*m[j]+.1*d;v[j]=.999*v[j]+.001*d*d
      w[j]-=rate*m[j]/(Math.sqrt(v[j])+1e-8);g[j]=0
     }
    }
   }
   loss.push(total/rows.length)
  }
  return {net,hard,seed,loss,weights:Array.from(w),score:p=>predict(input(p,net))}
 }
 function scan(data,model){
  const peaks=[]
  for(let y=0;y<400;y+=10){
   const columns=new Float64Array(400)
   for(let j=y;j<y+10;j++)for(let x=0;x<400;x++)columns[x]+=data[(j*400+x)*4]/10
   const scores=new Float64Array(400)
   for(let x=7;x<393;x++)scores[x]=model.score(columns.subarray(x-7,x+8))
   for(let x=7;x<393;x++){
    let peak=true
    for(let k=-5;k<=5;k++)if(scores[x+k]>scores[x]||(k<0&&scores[x+k]===scores[x]))peak=false
    if(peak)peaks.push({x,y,score:scores[x]})
   }
  }
  return peaks
 }
 return {scan,train,synthetic}
})()
