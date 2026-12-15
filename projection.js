// Orthographic, 2.5D relief from a single relative-depth map. No hidden geometry.
const $=id=>document.getElementById(id),canvas=$('portrait'),ctx=canvas.getContext('2d')
const pic=new Image()
const w=518,h=686,buttons=[...document.querySelectorAll('[data-mode]')]
let mode='split'
const scale=1210,aspect=3967/2975
const sx=x=>500+scale*((x+.5)/w-.526),sy=y=>500+scale*aspect*((y+.5)/h-.465)
const px=(x,y)=>depth[y*w+x]
const grid=[]
// Smooth only within small depth changes, preserving the foreground boundary.
const z=new Float32Array(depth.length)
for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){
 let sum=0,k=0
 for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){
  const d=px(x+i,y+j),f=Math.exp(-(i*i+j*j)/6-(d-px(x,y))**2/150)
  sum+=d*f;k+=f
 }
 z[y*w+x]=sum/k
}
for(let y=6;y<h-6;y++){
 if(sy(y)<-6||sy(y)>949)continue
 for(let x=6;x<w-6;x++){
  const i=y*w+x,d=z[i]
  if(d<112)continue
  const dx=(z[i+3]-z[i-3])/6,dy=(z[i+3*w]-z[i-3*w])/6
  const shade=(.68+.46*dx+.62*dy)/Math.hypot(dx,dy,1)
  const gray=Math.min(244,Math.max(28,85+shade*163+(d-160)*.24))
  // Shade a cool-to-warm relative depth ramp by the local estimated normal.
  const t=Math.max(0,Math.min(1,(d-131)/76))
  const blend=t<.5?t*2:2*t-1
  const a=t<.5?[87,119,178]:[186,206,214],b=t<.5?[186,206,214]:[255,175,114]
  const rgb=a.map((v,k)=>(v+(b[k]-v)*blend)*gray/215)
  grid.push([sx(x)-500,sy(y),(d-175)*2.65,...rgb,x,y])
 }
}
let straight
function draw(){
 if(!pic.naturalWidth)return
 const split=mode==='split',yaw=mode==='relief'?+$('angle').value:mode==='overlay'?25:0
 const cut=split?10*Number($('seam').value):0
 canvas.parentElement.style.setProperty('--seam',cut/10+'%')
 const rad=yaw*Math.PI/180,C=Math.cos(rad),S=Math.sin(rad)
 ctx.clearRect(0,0,1000,940)
 if(split||mode==='photo')ctx.drawImage(pic,500-.526*scale,500-.465*scale*aspect,scale,scale*aspect)
 if(mode!=='photo'){
  if(split&&straight){ctx.putImageData(straight,0,0,cut,0,1000-cut,940);return}
  const img=ctx.createImageData(1000,940),rgba=img.data,buffer=new Float32Array(940000);buffer.fill(-Infinity)
  const bg=document.documentElement.classList.contains('night')?[28,30,30]:[232,233,229]
  for(let j=0;j<rgba.length;j+=4){rgba[j]=bg[0];rgba[j+1]=bg[1];rgba[j+2]=bg[2];rgba[j+3]=255}
  // Yaw preserves scanlines. Join adjacent samples within a surface, never
  // across a foreground cut or large depth jump. Keep the nearest layer.
  const mesh=mode==='overlay'
  let prevX=-1,prevY=-1,prevU,prevD,prevDistance
  for(const [x,y,d,r,g,b,col,row] of grid){
   const u=Math.round(500+x*C+d*S),v=Math.round(y),distance=d*C-x*S
   const join=row===prevY&&col===prevX+1&&Math.abs(d-prevD)<35
   const span=join?Math.max(1,Math.abs(u-prevU)):1
   const wire=mesh&&(col%9===0||row%9===0||(col+row)%9===0)
   const step=span>1?Math.sign(prevU-u):0
   for(let n=0;n<span;n++){
    const a=u+step*n
    if(a<0||a>=1000||v<1||v>=939)continue
    const front=n?distance+(prevDistance-distance)*n/span:distance
    for(let j=-1;j<=1;j++){
     const idx=(v+j)*1000+a
     if(front<=buffer[idx])continue
     buffer[idx]=front
     const k=idx*4
     rgba[k]=wire?35:r;rgba[k+1]=wire?59:g;rgba[k+2]=wire?66:b
    }
   }
   prevX=col;prevY=row;prevU=u;prevD=d;prevDistance=distance
  }
  if(split)straight=img
  ctx.putImageData(img,0,0,cut,0,1000-cut,940)
  $('deg').textContent=yaw+'°'
  if(mode==='relief'&&Math.abs(yaw)>=45){
   // Anchor a question to the tip in this portrait, with no metric conversion.
   const x=277,y=328,side=Math.sign(yaw)
   const tip=500+(sx(x)-500)*C+(z[y*w+x]-175)*2.65*S
   const label=500+side*370
   ctx.save()
   ctx.strokeStyle=ctx.fillStyle=document.documentElement.classList.contains('night')?'#f8f6f0':'#203d40'
   ctx.lineWidth=3
   ctx.beginPath();ctx.arc(tip,sy(y),6,0,Math.PI*2);ctx.fill()
   ctx.beginPath();ctx.moveTo(tip,sy(y));ctx.lineTo(label,sy(y)-65);ctx.stroke()
   ctx.textAlign='center';ctx.font='600 42px Man, sans-serif'
   ctx.fillText('? mm',label,sy(y)-88)
   ctx.restore()
  }
 }
}
let rotation
function select(name){
 cancelAnimationFrame(rotation)
 mode=name
 document.querySelector('.wipe').hidden=mode!=='split'
 document.querySelector('.credit').hidden=mode==='photo'
 document.querySelector('.scanPrompt').hidden=mode==='relief'
 buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)))
 $('manipulate').hidden=mode!=='relief'
 $('caption').textContent={
  photo:'The original photograph.',
  split:'Drag the divider to compare the photo and its estimated depth.',
  overlay:'A wireframe of the same depth map, viewed at an angle.',
  relief:'The photo misses the back of my head. It shows my nose, but relative depth alone can’t tell you its length in millimetres.'
 }[mode]
 draw()
}
$('seam').oninput=draw
buttons.forEach(b=>b.onclick=()=>select(b.dataset.mode))
$('angle').oninput=()=>{cancelAnimationFrame(rotation);draw()}
$('turn').onclick=()=>{
 const start=mode==='overlay'?25:0
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 $('angle').value=reduced?65:start
 select('relief')
 $('angle').focus({preventScroll:true})
 if(reduced)return
 const begin=performance.now()
 function turn(now){
  const t=Math.min(1,Math.max(0,(now-begin)/750))
  $('angle').value=Math.round(start+(65-start)*t*t*(3-2*t))
  draw()
  if(t<1)rotation=requestAnimationFrame(turn)
 }
 rotation=requestAnimationFrame(turn)
}
window.addEventListener('themechange',()=>{straight=null;draw()})
pic.onload=draw;pic.src='portrait.jpeg'
select(mode)
