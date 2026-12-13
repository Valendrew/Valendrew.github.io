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
function mount(id,btn,draw,labels){
 const c=document.getElementById(id),b=document.getElementById(btn),a=b.textContent,alt=b.dataset.alt
 const slider=document.getElementById('frame')
 let other=false
 function render(){
  g=c.getContext('2d');g.setTransform(2,0,0,2,0,0);g.fillStyle=bg;g.fillRect(0,0,600,240);draw(other)
  c.setAttribute('aria-label',slider?document.getElementById('phase').textContent:labels[Number(other)]);b.textContent=other?alt:a;b.setAttribute('aria-controls',id)
 }
 if(slider)slider.oninput=()=>{other=+slider.value>=70;render()}
 b.onclick=()=>{
  other=!other
  if(slider)slider.value=other?85:52
  render()
 };render();document.fonts.ready.then(render);new ResizeObserver(render).observe(c)
}
function poses(){
 const t=+document.getElementById('frame').value
 const state=n=>n<6?'Detect':n<46?'Track':n<70?'Search':n<77?'Reacquire':'Track'
 document.getElementById('phase').textContent=state(t)
 document.getElementById('frameRead').textContent=(t+1)+' / 100'
 const pos=n=>68+2.55*n+Math.sin(n*.1)*5
 const screen=213
 const lost=state(t)==='Search'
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
 txt('Occlusion',397,203,16,accent,'left')
}
mount('poses','lock',poses,['A face moves behind an obstacle and the search window widens','A face returns and the search window closes around it'])
})()
