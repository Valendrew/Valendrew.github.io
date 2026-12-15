import {outline,halfDepth,point,project,transform,simulate} from './pose.js'

const el=id=>document.getElementById(id)
const canvas=el('poses'), g=canvas.getContext('2d')
const slider=el('frame'), play=el('lock'), noise=el('noise'), smooth=el('smooth')
const gold='#ffcb74', teal='#71efda'
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let frames, timer, observer

function path(points,fill,stroke,width=1,closed=true){
 g.beginPath()
 for(const [x,y] of points)g.lineTo(x,y)
 if(closed)g.closePath()
 if(fill){g.fillStyle=fill;g.fill()}
 if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke()}
}
function bracket(pose){
 const at=(x,y,z)=>project(transform(point(x,y,z),pose))
 const front=outline.map(([x,y])=>at(x,y,halfDepth))
 const back=outline.map(([x,y])=>at(x,y,-halfDepth))
 // The camera stays above and to the left of the front face.
 for(const i of [3,7,5,6,4]){
  const j=(i+1)%outline.length
  const side=[front[i],front[j],back[j],back[i]]
  const [a,b,c]=side
  if((b[0]-a[0])*(c[1]-a[1])<(b[1]-a[1])*(c[0]-a[0]))continue
  path(side,i===7?'#667776':'#afbbb3','#384747')
 }
 const metal=g.createLinearGradient(0,20,0,220)
 metal.addColorStop(0,'#faf4e5')
 metal.addColorStop(1,'#a4b0ab')
 path(front,metal,'#fff9e3',1.2)
 // Recessed fasteners on the face.
 for(const [x,y,r] of [[-49,19,15],[-49,-28,8],[60,-28,9]]){
  for(const [size,dy,color] of [[r+2,0,'#edeadd'],[r,1,'#546462'],[r*.76,-1,'#243131']]){
   const rim=Array.from({length:32},(_,i)=>{
    const angle=Math.PI*i/16
    return at(x+size*Math.cos(angle),y+dy+size*Math.sin(angle),halfDepth)
   })
   path(rim,color)
  }
 }
}
function framePoints(pose){
 const ends=[point(78,0,0),point(0,69,0),point(0,0,82)]
 return [project(pose.t),...ends.map(p=>project(transform(p,pose)))]
}

function obstruction({left,right,bottom}){
 const metal=g.createLinearGradient(left,0,right,0)
 metal.addColorStop(0,'#556261')
 metal.addColorStop(.85,'#374644')
 metal.addColorStop(1,'#465552')
 g.save()
 g.beginPath()
 g.roundRect(left,-20,right-left,bottom+20,[0,0,9,9])
 g.fillStyle=metal
 g.fill()
 g.strokeStyle='#8c9d97'
 g.lineWidth=1.5
 g.stroke()
 for(const x of [left+13,right-13]){
  g.fillStyle='#192322'
  g.beginPath();g.arc(x,bottom-13,4,0,Math.PI*2);g.fill()
 }
 g.restore()
}

// Join the most separated corresponding tips. The colour indicates
// disagreement in the image, independent of the ground-truth metrics.
function disagreement(raw,tracked){
 let tip=1,span=0
 for(let j=1;j<raw.length;j++){
  const d=Math.hypot(raw[j][0]-tracked[j][0],raw[j][1]-tracked[j][1])
  if(d>span){span=d;tip=j}
 }
 if(span<5)return false
 g.save()
 g.globalAlpha=Math.min(1,(span-4)/3)
 path([raw[0],raw[tip],tracked[tip],tracked[0]],'#ff686866')
 g.lineCap='round'
 path([raw[tip],tracked[tip]],null,'#ff6868',7,false)
 g.restore()
 return true
}

function axes([origin,...ends],color,dashed){
 g.save()
 g.lineCap='round'
 for(const [x,y] of ends){
  g.setLineDash(dashed?[5,5]:[])
  path([origin,[x,y]],null,'#172525aa',5,false)
  path([origin,[x,y]],null,color,2.7,false)
  g.setLineDash([])
  g.beginPath();g.arc(x,y,4,0,2*Math.PI)
  g.fillStyle=color;g.fill();g.strokeStyle='#253434';g.lineWidth=1;g.stroke()
 }
 g.restore()
}
function draw(){
 const i=+slider.value, {truth,raw,filtered,panel,visible}=frames[i]
 const phase=visible<11?'Partly hidden':i<36?'At rest':i<78?'Turning':i<120?'Stopped':'Clear view'
 el('phase').textContent=phase
 let note={
  'At rest':'The bracket is still. Watch how the teal axes steady the small shakes.',
  Turning:'Red shows where the estimates differ. Strong smoothing can lag in a turn.',
  Stopped:'The bracket has stopped. Watch the gold axes as the plate comes down.',
  'Partly hidden':'The bracket hasn’t moved. The gold axes wobble as the plate hides its corners.',
  'Clear view':'The corners are visible again. Watch the gold axes settle.'
 }[phase]
 if(smooth?.value==='0')note='With smoothing off, both estimates use the same measurement.'
 else if(noise?.value==='0')note='With noise off, the raw pose stays accurate even when some points are hidden.'
 el('trackNote').textContent=note
 el('frameRead').textContent=(i+1)+' / '+frames.length
 slider.setAttribute('aria-valuetext','Frame '+(i+1)+', '+phase)
 g.setTransform(2,0,0,2,0,0)
 g.fillStyle='#1d2626';g.fillRect(0,0,600,240)
 g.fillStyle='#40514f'
 for(let x=162;x<600;x+=18)for(let y=12;y<240;y+=18)g.fillRect(x,y,1.5,1.5)
 g.save()
 // Fit the whole trajectory, including the tilted lower corner.
 g.translate(368,120)
 g.scale(.9,.9)
 g.translate(-300,-136)
 bracket(truth)
 if(panel)obstruction(panel)
 const measured=framePoints(raw), tracked=framePoints(filtered)
 axes(tracked,teal,false)
 axes(measured,gold,true)
 const gap=disagreement(measured,tracked)
 g.restore()
 const status=gap?'Red marks disagreement.':'The estimates are close.'
 canvas.setAttribute('aria-label','Simulated bracket. '+visible+' of 11 points visible. '+status+' '+note)
 for(const [y,color,label,dashed] of [
  [82,gold,'Raw',true],[128,teal,'Tracked',false],[174,'#ff6868','Gap',false]
 ]){
  g.setLineDash(dashed?[6,4]:[])
  path([[18,y-7],[47,y-7]],null,color,3,false)
  g.setLineDash([])
  g.fillStyle=color
  g.font='500 21px Plex, sans-serif'
  g.fillText(label,56,y)
 }
}
function update(){
 const sigma=noise?+noise.value:2.5, weight=smooth?smooth.value/100:.6
 frames=simulate(sigma,weight)
 if(noise){
  el('noiseValue').textContent=sigma+' px'
  el('smoothValue').textContent=smooth.value+'%'
  const clear=simulate(sigma,weight,false)
  const partial=frames.filter(f=>f.visible<11)
  const baseline=clear.filter((_,i)=>frames[i].visible<11)
  for(const key of ['raw','filtered']){
   for(const [suffix,group] of [['Clear',baseline],['',partial]]){
    const mean=fn=>group.reduce((sum,f)=>sum+fn(f[key],f.truth),0)/group.length
    el(key+suffix+'T').textContent=mean((a,b)=>a.t.distanceTo(b.t)).toFixed(1)+' mm'
    el(key+suffix+'R').textContent=mean((a,b)=>a.q.angleTo(b.q)*180/Math.PI).toFixed(2)+'°'
   }
  }
 }
 draw()
}
function pause(){
 clearInterval(timer)
 timer=null
 play.textContent=slider.value===slider.max?'Replay':'Play'
}
function start(){
 if(slider.value===slider.max||preview)slider.value=0
 preview=false
 draw()
 play.textContent='Pause'
 timer=setInterval(()=>{
  slider.stepUp();draw()
  if(slider.value===slider.max)pause()
 },1000/10)
}
play.onclick=()=>{observer?.disconnect();timer?pause():start()}
slider.oninput=()=>{preview=false;observer?.disconnect();pause();draw()}
if(noise)noise.oninput=smooth.oninput=update
window.addEventListener('pagehide',pause)
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
// Start the still preview during partial occlusion.
let preview=Boolean(noise)||reduced.matches
if(preview)slider.value=111
update()
document.fonts.ready.then(draw)
if(!preview){
 observer=new IntersectionObserver(([entry])=>{
  if(entry.intersectionRatio>=.65&&!reduced.matches){
   observer.disconnect()
   start()
  }
 },{threshold:.65})
 observer.observe(canvas)
}
