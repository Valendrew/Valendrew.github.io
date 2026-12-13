const ort=require('onnxruntime-node'), {chromium}=require('playwright-core'),fs=require('fs')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']})
 const w=518,h=686,n=w*h
 let pixels
 try{
 const p=await b.newPage()
 await p.route('**/*',r=>r.request().url().endsWith('.jpg')?r.fulfill({path:'portrait.jpeg',contentType:'image/jpeg'}):r.fulfill({contentType:'text/html',body:'<img src="local.jpg">'}))
 await p.goto('http://localhost/')
 pixels=Buffer.from(await p.evaluate(({w,h})=>{const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');ctx.imageSmoothingQuality='high';ctx.drawImage(document.images[0],0,0,w,h);let px=ctx.getImageData(0,0,w,h).data;let out='';for(let i=0;i<px.length;i+=32000)out+=String.fromCharCode(...px.slice(i,i+32000));return btoa(out)},{w,h}),'base64')
 }finally{await b.close()}
 const input=new Float32Array(3*n)
 for(let i=0;i<n;i++)for(let k=0;k<3;k++)input[i+k*n]=(pixels[i*4+k]/255-[.485,.456,.406][k])/[.229,.224,.225][k]
 const session=await ort.InferenceSession.create('engine/small.onnx',{intraOpNumThreads:6})
 const out=(await session.run({[session.inputNames[0]]:new ort.Tensor('float32',input,[1,3,h,w])}))[session.outputNames[0]]
 console.log(out.dims);const a=out.data,sorted=a.slice().sort(),low=sorted[0],high=sorted[n-1]
 console.log(low,high);const bytes=Buffer.from(a.map(d=>Math.round((d-low)/(high-low)*255)))
 for(let j=0;j<h;j+=36){let row=[];for(let i=0;i<w;i+=36)row.push(bytes[j*w+i]);console.log(row.join(' '))}
 fs.writeFileSync('depth.js',"const depth=Uint8Array.from(atob('"+bytes.toString('base64')+"'),c=>c.charCodeAt(0))")
})()
