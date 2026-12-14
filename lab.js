const $=id=>document.getElementById(id)
const canvas=$('surface'), ctx=canvas.getContext('2d'), W=canvas.width,H=canvas.height
const modes=[...document.querySelectorAll('.tabs button')], runs=[]
let current,worker,mode
const notes=[
 'Input photograph',
 'Relative depth · Lighter pixels appear closer.',
 'Surface normals · RGB encodes the direction of each local surface under an assumed camera.',
 'Distant points below 24% relative depth are hidden. Gaps also appear where the camera had no view. The camera and depth scale are illustrative.',
 'After alignment · Dark pixels agree. Brighter means more disagreement, up to 0.3 standard deviations (gold).'
]
function render(k){
 mode=k
 modes.forEach((b,i)=>b.setAttribute('aria-pressed',i===k))
 $('photo').hidden=k!==0;canvas.hidden=k===0
 $('camera').hidden=k!==3
 $('note').textContent=notes[k]
 if(!k)return
 const {w,h,depth:d,rgb,diff}=current
 const image=ctx.createImageData(W,H),pix=image.data
 const f=h/(2*Math.tan(+$('fov').value*Math.PI/360))
 const theta=+$('angle').value*Math.PI/180,C=Math.cos(theta),S=Math.sin(theta)
 const scale=H/h, zbuf=new Float32Array(W*H).fill(Infinity)
 const xyz=i=>{
  const z=1/(.64+.62*d[i])
  return [((i%w)-(w-1)/2)*z/f,(Math.floor(i/w)-(h-1)/2)*z/f,z]
 }
 function normal(i){
  const a=xyz(i),b=xyz(i+(i%w===w-1?-1:1)),c=xyz(i+(i>=d.length-w?-w:w))
  const [u,v,t]=b.map((x,j)=>x-a[j]),[l,m,n]=c.map((x,j)=>x-a[j])
  const vec=[v*n-t*m,t*l-u*n,u*m-v*l]
  const len=Math.hypot(...vec)*Math.sign(vec[2])||1
  return vec.map(x=>127.5*(1+x/len))
 }
 for(let i=0;i<d.length;i++){
  let px=W/2+(i%w-w/2+.5)*scale,py=(Math.floor(i/w)+.5)*scale,z=1,col
  if(k===3){
   if(d[i]<.24)continue
   const [x,y,a]=xyz(i)
   z=1+(a-1)*C-x*S
   if(z<=0)continue
   px=W/2+scale*f*(x*C+(a-1)*S)/z;py=H/2+scale*f*y/z
   col=rgb.subarray(4*i,4*i+3)
  }else if(k===2)col=normal(i)
  else if(k===1)col=[224*d[i]+18,224*d[i]+22,210*d[i]+22]
  else{
   const q=Math.min(1,diff[i]/.3)
   col=[20+235*q,29+175*q*q,37+63*q]
  }
  const r=k===3?Math.max(.7,.36*scale):scale*.501
  for(let y=Math.max(0,Math.round(py-r));y<Math.min(H,Math.round(py+r));y++)
   for(let x=Math.max(0,Math.round(px-r));x<Math.min(W,Math.round(px+r));x++){
    const j=y*W+x
    if(z>=zbuf[j])continue
    zbuf[j]=z;pix.set(col,4*j);pix[4*j+3]=255
   }
 }
 ctx.putImageData(image,0,0)
 if(k===3)$('note').textContent=$('angle').value+'° orbit · '+$('fov').value+'° vertical field of view. '+notes[k]
}
modes.forEach((b,i)=>b.onclick=()=>render(i))
$('angle').oninput=$('fov').oninput=()=>render(3)
const ms=n=>n.toFixed(1)+' ms'
function show(data){
 current=data
 $('views').hidden=$('metrics').hidden=false
 const start=performance.now()
 render(4)
 const r=data.report
 r.disagreementDrawCPU=performance.now()-start
 r.browser=navigator.userAgent;r.runtime='onnxruntime-web 1.23.2';r.units='ms';r.date=new Date().toISOString()
 runs.push(r)
 const mid=[...r.warm].sort((a,b)=>a.total-b.total)[1]
 $('numbers').innerHTML='<div>Warm median<b>'+ms(mid.total)+'</b></div><div>Mirror disagreement<b>'+r.alignment.rms.toFixed(3)+' σ</b></div>'
 const historyTable=$('history')
 const row=historyTable.tBodies[0].insertRow()
 for(const value of [r.backend.toUpperCase(),r.w+'×'+r.h,ms(mid.total),r.alignment.rms.toFixed(3)+' σ']){
  row.insertCell().textContent=value
 }
 historyTable.hidden=runs.length<2
 const stages=[['Prepare',mid.prepare],['Inference + readback',mid.inferenceAndReadback],['Output',mid.postprocess]]
 $('latency').innerHTML='<div class="timeline">'+stages.map(([label,n])=>'<span style="width:'+100*n/mid.total+'%" title="'+label+' '+ms(n)+'"></span>').join('')+'</div><div class="timings">'+stages.map(([label,n])=>'<span>'+label+'<br>'+ms(n)+'</span>').join('')+'</div>'
 const rows={'Read files + decode':r.loadAndDecode,'Verify weights':r.verify,'Create session':r.session,'First prediction':r.cold.total,'Median pass · prepare':mid.prepare,'Inference + CPU readback':mid.inferenceAndReadback,'Normalise output':mid.postprocess,'Separate mirror pass':r.mirror.total,'Draw heatmap (excludes paint)':r.disagreementDrawCPU}
 $('rows').innerHTML=Object.entries(rows).map(([k,v])=>'<div>'+k+'<span>'+ms(v)+'</span></div>').join('')
 $('control').textContent='Repeating the same input gave '+(r.repeat<.0001?'less than 0.0001':r.repeat.toFixed(4))+' σ of disagreement. '+(r.alignment.rms>r.repeat+.0001?'The mirror changed the prediction more than a repeat did.':'The mirror test shows no clear increase over this repeat.')
 finish('Run '+runs.length+' · '+r.backend.toUpperCase()+' · '+r.w+' × '+r.h+' · 3 warm samples')
}
function finish(message){
 worker?.terminate();worker=null
 $('run').disabled=$('backend').disabled=$('res').disabled=false
 $('stop').hidden=true
 $('progress').textContent=message
}
$('stop').onclick=()=>finish('Stopped. No new result.')
$('run').onclick=()=>{
 $('metrics').hidden=$('views').hidden=true
 render(0);$('note').textContent='Input photograph'
 $('run').disabled=$('backend').disabled=$('res').disabled=true;$('stop').hidden=false
 $('progress').textContent='Starting inference worker…'
 try{
 worker=new Worker('inference.js')
 worker.onerror=e=>finish(e.message||'Worker unavailable. Try a current browser on localhost.')
 worker.onmessage=({data})=>{
  if(data.message)$('progress').textContent=data.message
  else if(data.error)finish(data.error)
  else show(data)
 }
 const [w,h]=$('res').value.split(' × ').map(Number)
 worker.postMessage({w,h,backend:$('backend').value})
 }catch(e){finish(e.message)}
}
$('export').onclick=()=>{
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([JSON.stringify(runs,null,2)],{type:'application/json'}))
 link.download='portrait-depth-runs.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}
if(location.protocol==='file:'){
 $('run').disabled=true
 $('progress').innerHTML='Live inference needs HTTP. Run python3 serve.py in this folder and <a href="http://127.0.0.1:8953/lab.html">open the local test ↗</a>.'
}

if(new URLSearchParams(location.search).get('backend')==='webgpu')$('backend').value='webgpu'
