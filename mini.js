(()=>{
 const el=id=>document.getElementById(id)
 const image=el('steel1'),canvas=el('steelCrop'),ctx=canvas.getContext('2d')
 const raw=document.createElement('canvas');raw.width=raw.height=400
 let pixels,hard=false
 function draw(){
  const marks=SteelModel.scan(pixels,SteelModel.train(true,hard)).filter(p=>p.score>.5)
  ctx.setTransform(2,0,0,2,0,0)
  ctx.fillStyle='#1c2021';ctx.fillRect(0,0,500,200)
  // Same actual pixels in both views. The crop includes a sheet boundary and a labelled defect.
  for(let i=0;i<2;i++){
   const left=8+248*i
   ctx.drawImage(image,220,180,180,150,left,0,240,200)
   if(i){
    ctx.save();ctx.translate(left,0);ctx.scale(4/3,4/3)
    ctx.beginPath();ctx.rect(0,0,180,150);ctx.clip()
    ctx.fillStyle='#ffcb74'
    for(const p of marks)ctx.fillRect(p.x-221.3,p.y-180,2.6,9)
    ctx.lineWidth=1.2;ctx.strokeStyle='#a6ffff'
    ctx.strokeRect((.9416-.01945/2)*400-220,(.653288-.189775/2)*400-180,.01945*400,.189775*400)
    ctx.restore()
   }
   ctx.fillStyle='#171d1ed6';ctx.fillRect(left,0,95,27)
   ctx.fillStyle='white';ctx.font='15px Plex';ctx.fillText(i?'Prediction':'Input',left+10,19)
  }
  const boundary=marks.filter(p=>p.x>=296&&p.x<=313&&p.y>=180&&p.y<330).length
  el('decision').textContent=boundary>8?'The long gold line on the left is a false alarm.':boundary?'Fewer marks on the edge.':'The edge clears. The scratch and a few stray marks remain.'
  el('edgeStatus').textContent=hard?'Trained with edges':'Trained without edges'
  el('edge').textContent=hard?'Reset':'Retrain with harmless edges'
  el('edge').setAttribute('aria-pressed',String(hard))
  canvas.setAttribute('aria-label','Steel photo and predicted marks in gold. Cyan outlines the labelled defect. '+el('decision').textContent)
 }
 Promise.all([image.decode(),document.fonts.ready]).then(()=>{
  const c=raw.getContext('2d');c.drawImage(image,0,0);pixels=c.getImageData(0,0,400,400).data
  draw();el('edge').onclick=()=>{hard=!hard;draw()}
 }).catch(()=>el('decision').textContent='Open the detector comparison below.')
})()
