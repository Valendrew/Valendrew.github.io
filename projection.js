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
  grid.push([sx(x)-500,sy(y),(d-175)*2.65,...rgb])
 }
}
let straight
function draw(){
 if(!pic.naturalWidth)return
 const split=mode==='split',yaw=mode==='relief'?+$('angle').value:0
 const cut=split?10*Number($('seam').value):0
 canvas.parentElement.style.setProperty('--seam',cut/10+'%')
 const rad=yaw*Math.PI/180,C=Math.cos(rad),S=Math.sin(rad)
 ctx.clearRect(0,0,1000,940)
 if(mode!=='relief')ctx.drawImage(pic,500-.526*scale,500-.465*scale*aspect,scale,scale*aspect)
 if(mode==='overlay'){
  ctx.save();ctx.beginPath();ctx.rect(0,0,1000,940);ctx.clip()
  ctx.strokeStyle='#b6ecffbb';ctx.lineWidth=1.35;ctx.beginPath()
  for(let [a,b] of edges){for(let i of [a,b]){
   const [x,y]=points[i],u=500+(x-.526)*scale,v=500+(y-.465)*scale*aspect
   if(i===a)ctx.moveTo(u,v);else ctx.lineTo(u,v)
  }}
  ctx.stroke();ctx.restore()
 }
 if(split||mode==='relief'){
  if(split&&straight){ctx.putImageData(straight,0,0,cut,0,1000-cut,940);return}
  const img=ctx.createImageData(1000,940),rgba=img.data,buffer=new Float32Array(940000);buffer.fill(-Infinity)
  const bg=document.documentElement.classList.contains('night')?[28,30,30]:[232,233,229]
  for(let j=0;j<rgba.length;j+=4){rgba[j]=bg[0];rgba[j+1]=bg[1];rgba[j+2]=bg[2];rgba[j+3]=255}
  for(const [x,y,d,r,g,b] of grid){
   const u=Math.round(500+x*C+d*S),v=Math.round(y),distance=d*C-x*S
   if(u<2||u>997||v<2||v>937)continue
   for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){
    const idx=(v+j)*1000+u+i
    if(distance<=buffer[idx])continue
    buffer[idx]=distance
    const k=idx*4;rgba[k]=r;rgba[k+1]=g;rgba[k+2]=b
   }
  }
  if(split)straight=img
  ctx.putImageData(img,0,0,cut,0,1000-cut,940)
  $('deg').textContent=yaw+'°'
 }
}
function select(name){
 document.querySelector('.wipe').hidden=name!=='split'
 document.querySelector('.credit').hidden=!['split','relief'].includes(name)
 mode=name;buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)))
 $('manipulate').hidden=mode!=='relief'
 $('caption').textContent={photo:'My portrait · The input to this demo',split:'One photograph, estimated depth. Drag the divider to compare them.',overlay:'MediaPipe  /  Estimated facial landmarks',relief:'One view leaves gaps behind visible surfaces.'}[mode]
 draw()
}
$('seam').oninput=draw
buttons.forEach(b=>b.onclick=()=>select(b.dataset.mode))
$('angle').oninput=draw
window.addEventListener('themechange',()=>{ straight=null; draw() })
pic.onload=()=>select(mode);pic.src='portrait.jpeg'
