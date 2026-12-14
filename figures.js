// Independent illustrations. No project data, customer imagery or performance measurements.
(()=>{
const bg='#1d2626',ink='#faf8ed',sub='#b1d5e5',rule='#465353',accent='#ffcf88'
let g
function txt(s,x,y,size=16,color=ink,align='center',weight=500){
 if(g.canvas.clientWidth<435)size=Math.max(size,19)
 g.font=weight+' '+size+'px Plex,Arial';g.fillStyle=color;g.textAlign=align;g.fillText(s,x,y)
}
function line(coords,color=ink,width=1,dash=[]){
 g.beginPath();g.strokeStyle=color;g.lineWidth=width;g.setLineDash(dash);coords.forEach(([x,y])=>g.lineTo(x,y));g.stroke();g.setLineDash([])
}
function dot(x,y,r,c){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()}
function box(x,y,w,h,stroke,fill,r=6){
 g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=fill;g.fill();g.strokeStyle=stroke;g.lineWidth=1.3;g.stroke()
}
const canvas=document.getElementById('poses')
const slider=document.getElementById('frame')
const play=document.getElementById('lock')
const phase=document.getElementById('phase')
const note=document.getElementById('trackNote')
let timer
function render(){
 g=canvas.getContext('2d')
 g.setTransform(2,0,0,2,0,0)
 g.fillStyle=bg
 g.fillRect(0,0,600,240)
 poses()
 canvas.setAttribute('aria-label',phase.textContent+'. '+note.textContent)
 slider.setAttribute('aria-valuetext',document.getElementById('frameRead').textContent+', '+phase.textContent)
}
function pause(){
 clearInterval(timer)
 timer=null
 play.textContent=slider.value===slider.max?'Replay':'Play'
}
play.onclick=()=>{
 if(timer)return pause()
 if(slider.value===slider.max)slider.value=0
 render()
 play.textContent='Pause'
 timer=setInterval(()=>{
  slider.stepUp()
  render()
  if(slider.value===slider.max)pause()
 },85)
}
slider.oninput=()=>{pause();render()}
window.addEventListener('pagehide',pause)
document.fonts.ready.then(render)
new ResizeObserver(render).observe(canvas)
function poses(){
 const t=+document.getElementById('frame').value
 const state=n=>n<6?'Detect':n<46?'Track':n<70?'Search':n<77?'Reacquire':'Track'
 phase.textContent=state(t)
 note.textContent={
  Detect:'Search the frame for a face.',
  Track:t<46?'Green brackets follow the last known position.':'Tracking resumes around the face.',
  Search:'The face is hidden. Gold brackets show the wider search.',
  Reacquire:'The face is visible again. Narrow the search.'
 }[state(t)]
 document.getElementById('frameRead').textContent='Frame '+(t+1)+' / 100'
 const pos=n=>68+2.55*n+Math.sin(n*.1)*5
 const screen=213
 const lost=state(t)==='Search'||state(t)==='Detect'
 const x=pos(t),yaw=.65*Math.sin(t*.065)
 box(14,12,355,213,rule,bg,3)
 for(let a=35;a<365;a+=20)for(let b=24;b<221;b+=20)dot(a,b,.8,'#465051')
 g.save();g.beginPath();g.rect(15,13,353,211);g.clip()
 const face=points.map(([a,b,c])=>[x+247*((a-.525)*Math.cos(yaw)+(c-.04)*Math.sin(yaw)),118+330*(b-.465)])
 g.globalAlpha=.62
 for(const [a,b] of edges)line([face[a],face[b]],'#78c9c1',.72)
 g.globalAlpha=1
 for(const [u,v] of face)dot(u,v,.85,ink)
 box(screen-33,13,66,211,rule,rule,1)
 for(let i=0;i<220;i+=12)line([[180,i],[246,i+32]],bg,.9)
 const hw=lost?154:62,hh=lost?95:83,cx=lost?190:x
 for(const a of [-1,1])for(const b of [-1,1]){
  const u=cx+a*hw,v=118+b*hh
  line([[u-a*17,v],[u,v],[u,v-b*17]],lost?accent:'#83d8c6',2.7)
 }
 g.restore()
 txt('Search window',397,46,16,sub,'left')
 txt(lost?'Wide search':'Face crop',397,79,22,ink,'left')
 txt('Timeline',397,132,16,sub,'left')
 for(let j=0;j<100;j++){
  const u=399+j*1.72
  line([[u,167],[u,state(j)==='Search'?150:157]],state(j)==='Search'?accent:'#659f99',1.8)
 }
 const u=399+t*1.72
 line([[u,144],[u,176]],ink,2)
 txt('Hidden face',397,203,16,accent,'left')
}
render()
})()
