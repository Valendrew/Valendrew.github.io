async function study(labels,loadImage){
 const models=[false,true].flatMap(net=>[false,true].map(h=>SteelModel.train(net,h)))
 const canvas=document.createElement('canvas');canvas.width=canvas.height=400
 const c=canvas.getContext('2d',{willReadFrequently:true}),rows=[]
 for(const [id,boxes] of Object.entries(labels)){
  if([1,2,200].includes(+id))continue
  const img=await loadImage(id)
  if(img.width!==400||img.height!==400)throw Error('Size '+id)
  c.drawImage(img,0,0)
  const data=c.getImageData(0,0,400,400).data
  rows.push({id,boxes:boxes.length,runs:models.map(m=>{
   const hits=SteelModel.scan(data,m)
   const inside=(p,[x,y,w,h])=>Math.abs(p.x-400*x)<=200*w&&Math.abs(p.y+5-400*y)<=200*h
   const boxScores=boxes.map(box=>Math.max(0,...hits.filter(p=>inside(p,box)).map(p=>p.score)))
   const extra=hits.filter(p=>!boxes.some(box=>inside(p,box))).map(p=>p.score)
   return Array.from({length:19},(_,i)=>[boxScores.filter(s=>s>(i+1)/20).length,extra.filter(s=>s>(i+1)/20).length])
  })})
 }
 return rows
}
