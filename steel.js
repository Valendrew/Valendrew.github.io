(()=>{
const $=id=>document.getElementById(id)
const studyData={"images":597,"boxes":1514,"table":[[[1485,461973],[1484,190233],[1481,105717],[1481,69878],[1479,50986],[1479,39361],[1478,31949],[1477,26690],[1477,22781],[1475,19562],[1475,17049],[1475,14864],[1473,12998],[1469,11279],[1466,9703],[1464,8230],[1458,6807],[1445,5373],[1437,3797]],[[1487,690614],[1483,437119],[1479,218967],[1478,120669],[1476,76538],[1475,52481],[1475,38246],[1473,29032],[1473,22691],[1472,18569],[1471,15257],[1469,12743],[1466,10584],[1465,8723],[1463,7152],[1457,5779],[1454,4552],[1440,3419],[1426,2164]],[[1480,129714],[1480,96285],[1480,80578],[1480,70900],[1480,63950],[1480,58517],[1479,54198],[1478,50430],[1478,47197],[1477,44296],[1477,41535],[1477,39048],[1477,36551],[1477,34148],[1477,31784],[1477,29346],[1476,26702],[1476,23846],[1475,19640]],[[1479,215674],[1475,147028],[1474,115800],[1473,97107],[1473,83578],[1473,73690],[1472,65611],[1471,58987],[1471,53283],[1470,48279],[1470,43831],[1470,39720],[1470,35956],[1470,32435],[1470,28829],[1470,25425],[1468,21920],[1466,18265],[1465,13590]]]}
const samples=[
 {id:1,start:246,labels:[[.944037,.056563,.021875,.113125],[.9416,.653288,.01945,.189775]]},
 {id:2,start:149,labels:[[.424013,.664675,.032475,.43815],[.730487,.5,.031525,1],[.424,.128062,.03245,.256125]]},
 {id:200,start:126,labels:[[.510687,.899275,.023325,.09935],[.509737,.338813,.024325,.259125]]}
]
let hard=true,reference=true,models,elapsed,cache
function retrain(){
 const t=performance.now()
 models=[false,true].map(n=>SteelModel.train(n,hard))
 elapsed=performance.now()-t
 cache=new Map()
 $('steelState').textContent=hard?'Sheet edges included':'Flat backgrounds only'
 $('edge').textContent=hard?'Retrain without edges':'Retrain with edges'
 $('edge').setAttribute('aria-pressed',String(hard))
 $('runinfo').textContent='Fitted both models here in '+Math.round(elapsed)+' ms · 24 epochs · Seed 903'
 const c=$('loss').getContext('2d')
 c.clearRect(0,0,720,190)
 const top=Math.max(...models.flatMap(m=>m.loss))
 for(const [i,m] of models.entries()){
  c.beginPath();c.strokeStyle=i?'#bb783d':'#548a84';c.lineWidth=4
  m.loss.forEach((v,j)=>c.lineTo(8+700*j/23,141-130*v/top))
  c.stroke(); c.fillStyle=c.strokeStyle;c.font='27px Plex'
  c.fillText((i?'Neural net ':'Logistic ')+m.loss.at(-1).toFixed(4),i?360:10,181)
 }
 show()
}
function show(){
 const idx=+$('sample').value,{id,start,labels}=samples[idx],img=$('steel'+id)
 const k=+$('cutoff').value,threshold=k/20
 const baseline=studyData.table[Number(hard)],b=studyData.table[2+Number(hard)][k-1]
 const match=$('match').checked
 const target=Math.min(b[0],baseline[0][0])
 const j=match?baseline.findLastIndex(row=>row[0]>=target):k-1
 const a=baseline[j]
 $('linearCut').textContent='Logistic '+((j+1)/20).toFixed(2)
 $('neuralCut').textContent='Net '+threshold.toFixed(2)
 document.querySelector('label[for=cutoff]').textContent=match?'Neural net threshold':'Score threshold'
 $('score').textContent=threshold.toFixed(2)
 $('cutoff').setAttribute('aria-valuetext',threshold.toFixed(2))
 if(!cache.has(id)){
  const source=document.createElement('canvas');source.width=source.height=400
  const ctx=source.getContext('2d');ctx.drawImage(img,0,0)
  const data=ctx.getImageData(0,0,400,400).data
  cache.set(id,models.map(m=>SteelModel.scan(data,m)))
 }
 const c=$('scan').getContext('2d')
 c.setTransform(2,0,0,2,0,0);c.fillStyle='#1c2021';c.fillRect(0,0,504,400)
 for(let i=0;i<3;i++){
  c.save();c.translate(i*168+7,0);c.beginPath();c.rect(0,0,154,400);c.clip()
  c.drawImage(img,start,0,154,400,0,0,154,400)
  if(i){
   c.fillStyle='#ffcb74'
   for(const p of cache.get(id)[i-1])if(p.score>(i===1?(j+1)/20:threshold))c.fillRect(p.x-start-1.6,p.y,3.2,9)
   if(reference)for(const [x,y,w,h] of labels){
    c.strokeStyle='#a6ffff';c.lineWidth=1.6
    c.strokeRect((x-w/2)*400-start,(y-h/2)*400,w*400,h*400)
   }
  }
  c.restore()
 }
 $('annotations').textContent=reference?'Hide labels':'Show labels'
 $('annotations').setAttribute('aria-pressed',String(reference))

 const num=n=>n.toLocaleString('en-US')
 ;['lh','lo','nh','no'].forEach((el,i)=>$(el).textContent=num([...a,...b][i]))
 const delta=a[0]-b[0],outside=b[1]-a[1]
 $('finding').textContent=(delta===0?'Both reach the same number of boxes.':(delta>0?'Logistic':'The neural net')+' reaches '+num(Math.abs(delta))+' more labelled '+(Math.abs(delta)===1?'box.':'boxes.'))+' '+(outside>0?'The neural net':'Logistic')+' produces '+num(Math.abs(outside))+' more marks outside them.'
}
$('saveFit').onclick=()=>{
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([JSON.stringify({models,elapsedMs:elapsed,cutoffs:[$('linearCut').textContent,$('neuralCut').textContent],sample:samples[+$('sample').value].id,studyData},null,2)],{type:'application/json'}))
 link.download='steel-run.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}
Promise.all(samples.map(s=>$('steel'+s.id).decode())).then(()=>document.fonts.ready).then(()=>{
 $('edge').onclick=()=>{hard=!hard;retrain()}
 $('sample').onchange=$('match').onchange=$('cutoff').oninput=show
 $('annotations').onclick=()=>{reference=!reference;show()}
 retrain()
}).catch(()=>{$('finding').textContent='Steel demo unavailable. Reload to try again.'})
})()
