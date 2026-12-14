importScripts('engine/ort.webgpu.min.js')
const now=()=>performance.now(), status=message=>postMessage({message})
const hash='afb6a5c28f3b6bf1618c6e43f02073ef9dfdc70e937502d51603e57b0a1df10c'
ort.env.wasm.numThreads=1
ort.env.wasm.wasmPaths=new URL('engine/',location.href).href

// Fit a positive scale and shift to undo the relative depth ambiguity.
function compare(a,b){
 const n=a.length
 let x=0,y=0,xx=0,yy=0,xy=0
 for(let i=0;i<n;i++){
  x+=a[i]; y+=b[i]; xx+=a[i]**2; yy+=b[i]**2; xy+=a[i]*b[i]
 }
 const scale=(xy-x*y/n)/(yy-y*y/n), shift=(x-scale*y)/n, sd=Math.sqrt((xx-x*x/n)/n)
 if(!(scale>0&&sd>0))throw Error('The two maps cannot be aligned.')
 const diff=a.map((v,i)=>Math.abs(v-scale*b[i]-shift)/sd)
 const rms=Math.sqrt(diff.reduce((sum,d)=>sum+d*d,0)/n)
 return {diff,alignment:{scale,shift,sd,rms}}
}
onmessage=async({data:{w,h,backend,timingOnly}})=>{
 try{
 if(backend==='webgpu'&&!(await navigator.gpu?.requestAdapter()))throw Error('No WebGPU adapter available. Try WASM.')
 const n=w*h, t=now()
 status('Reading model and portrait…')
 const [buf,pic]=await Promise.all([fetch('engine/small.onnx').then(r=>r.arrayBuffer()),fetch('portrait.jpeg').then(r=>r.blob()).then(b=>createImageBitmap(b))])
 const loaded=now()
 if(Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buf)),x=>x.toString(16).padStart(2,'0')).join('')!==hash)throw Error('Model checksum mismatch.')
 const verified=now()
 status('Creating '+backend+' session…')
 const session=await ort.InferenceSession.create(buf,{executionProviders:[backend]})
 const ready=now(),ctx=new OffscreenCanvas(w,h).getContext('2d',{willReadFrequently:true})
 ctx.imageSmoothingQuality='high'
 const mean=[.485,.456,.406],std=[.229,.224,.225]
 async function run(flip=false){
  const start=now()
  ctx.drawImage(pic,0,0,w,h)
  const rgb=ctx.getImageData(0,0,w,h).data
  const input=new Float32Array(3*n)
  for(let i=0;i<n;i++){
   const j=flip?i+w-1-2*(i%w):i
   for(let c=0;c<3;c++)input[i+c*n]=(rgb[4*j+c]/255-mean[c])/std[c]
  }
  const tensor=new ort.Tensor('float32',input,[1,3,h,w]),pre=now()
  const out=(await session.run({[session.inputNames[0]]:tensor}))[session.outputNames[0]]
  const raw=await out.getData(),read=now()
  if(raw.length!==n||out.dims.at(-1)!==w)throw Error('Unexpected depth dimensions '+out.dims)
  const map=new Float32Array(n)
  let min=Infinity,max=-Infinity
  for(let i=0;i<n;i++){
   const d=raw[flip?i+w-1-2*(i%w):i]
   map[i]=d;min=Math.min(d,min);max=Math.max(d,max)
  }
  if(!(max>min&&Number.isFinite(max-min)))throw Error('Invalid depth map.')
  const depth=map.map(v=>(v-min)/(max-min))
  tensor.dispose();out.dispose()
  const end=now()
  return {rgb,map,depth,timing:{prepare:pre-start,inferenceAndReadback:read-pre,postprocess:end-read,total:end-start}}
 }
 status('Running first prediction…')
 const cold=(await run()).timing,warm=[]
 let sample,previous
 for(let i=1;i<=3;i++){
  status('Measuring warm pass '+i+' of 3…')
  previous=sample;sample=await run();warm.push(sample.timing)
 }
 if(timingOnly){
  postMessage({warm})
  return
 }
 status('Checking the mirrored portrait…')
 const mirrored=await run(true)
 const repeat=compare(sample.map,previous.map).alignment.rms
 const {diff,alignment}=compare(sample.map,mirrored.map)
 postMessage({w,h,rgb:sample.rgb,depth:sample.depth,diff,report:{backend,w,h,hash,threads:1,repeat,loadAndDecode:loaded-t,verify:verified-loaded,session:ready-verified,cold,warm,mirror:mirrored.timing,alignment}})
 }catch(e){postMessage({error:String(e.message||e)})}
}
