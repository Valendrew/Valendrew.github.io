import * as T from 'three'
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {evaluate} from './fit.js'
const $=q=>document.querySelector(q), scene=new T.Scene(),desk=new T.Group(),paper=new T.Group()
scene.add(desk);desk.add(paper)
const charcoal=0x323336,putty=0xc5c1b6,cream=0xeee9da,timber=0x967454,ink=0x191b1d
const mat=new Map();let setId=0
function mesh(g,c,x,y,z,parent=desk){
 if(!mat.has(c))mat.set(c,new T.MeshStandardMaterial({color:c,roughness:.78}))
 let m=new T.Mesh(g,mat.get(c));m.userData.setId=setId;m.position.set(x,y,z);parent.add(m);m.castShadow=m.receiveShadow=true;return m
}
function box(x,y,z,w,h,d,c,r=0,parent=desk){return mesh(r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),c,x,y,z,parent)}
function cyl(x,y,z,r,h,c,r2=r){return mesh(new T.CylinderGeometry(r,r2,h,24),c,x,y,z)}
function ball(x,y,z,r,c){return mesh(new T.SphereGeometry(r,20,12),c,x,y,z)}
// Dimensions in cm. Floor at zero.
box(0,72,0,158,4,82,timber,.7);box(0,69,0,156,2,80,charcoal)
box(0,47,-36,146,47,3,putty)
for(let x of [-55,55]){
 box(x,35,0,39,66,73,putty,.7)
 box(x,2,0,36,4,67,charcoal)
 for(let [y,h] of [[15,21],[38,23],[59,17]]){
 box(x,y,37,37,h-1,2,0xb6b3ab,.4);box(x,y+3,39,13,2,2,charcoal,.4);box(x,y+3,40,9,1,.2,cream)
 }}
setId=1
// Monitor and a small stack of paper notes
box(-13,75,-19,30,2,20,ink,1);box(-13,88,-22,7,26,6,charcoal)
box(-13,102,-20,53,35,5,charcoal,1.3);box(-13,103,-17.35,49,29,.5,0x444c4c)
// A small hand-drawn gravitational lens on the monitor.
const wallpaper=document.createElement('canvas');wallpaper.width=640;wallpaper.height=380
const ctx=wallpaper.getContext('2d')
ctx.fillStyle='#141617';ctx.fillRect(0,0,640,380)
for(let i=0;i<120;i++){ctx.fillStyle='#ddd8bf';ctx.fillRect(i*137%640,i*i*11%377,1.8,1.8)}
ctx.translate(320,192);ctx.rotate(-.16)
for(let i=0;i<26;i++){
 ctx.lineWidth=2;ctx.strokeStyle='rgba(255,214,155,'+(.085+.81*Math.exp(-((i-12)**2)/14))+')'
 ctx.beginPath();ctx.ellipse(0,0,80+i,79+i,0,0,Math.PI*2);ctx.stroke()
 ctx.beginPath();ctx.ellipse(0,0,205+2*i,9+i*.84,0,0,Math.PI*2);ctx.stroke()
}
const texture=new T.CanvasTexture(wallpaper);texture.colorSpace=T.SRGBColorSpace
const screen=mesh(new T.PlaneGeometry(48,28),ink,-13,103,-17.07)
screen.material=new T.MeshBasicMaterial({map:texture})
box(8,89,-16,7,7,.2,0xe3cc79).rotation.z=.12
setId=2
box(-10,75,13,46,2,16,0x514f4a,.7)
for(let i=0;i<14;i++)for(let j=0;j<5;j++)box(-30+i*3,76.4,7+j*2.7,2.65,.85,2.3,0xe3dfd1)
box(23,74.4,13,16,.7,21,charcoal,.3);ball(23,75,13,4,putty).scale.set(.8,.5,1.35)
setId=3
// Corded phone
box(-57,77,1,24,6,26,0x43423e,1)
for(let i=0;i<3;i++)for(let j=0;j<4;j++)box(-55+i*3.3,80,2+j*2.7,2.6,1,2,putty)
box(-61,83,1,5,4,26,ink,2);for(let z of [-10,12])box(-61,81,z,8,7,7,ink,1)
for(let j=0;j<18;j++)mesh(new T.TorusGeometry(1.3,.44,5,10),ink,-66-3*Math.sin(j/6),76,12-j*1.5)
setId=4
// Mug, pencils and a tiny desk trophy
cyl(27,80,-13,5,12,cream);cyl(27,86.05,-13,4.35,.2,0x423027)
mesh(new T.TorusGeometry(3.2,.72,8,24),cream,32,80,-13)
setId=5
cyl(-48,80,-25,4.5,12,charcoal)
for(let i=0;i<6;i++)box(-48+3*Math.sin(i),87,-25+2*Math.cos(i),.8,14+i,.8,0xb68a43).rotation.z=.15*i-.4
setId=6
cyl(57,75,-24,8,2,ink);cyl(57,83,-24,2.5,14,0xb49b58,5)
cyl(57,94,-24,8,10,0xc0a364,3)
for(let x of [49,65])mesh(new T.TorusGeometry(3.7,.8,8,20),0xab8b49,x,95,-24)
setId=7
// Manila folders
for(let i=0;i<7;i++)box(68,86,-7+i*2.1,14,23+i%3,1.9,[0xb29362,0x928976,0x6a746e][i%3],.3).rotation.x=.1
setId=8
// Semitransparent mould with a submerged stapler
const jelly=cyl(51,80,21,11,12,0xe6a423,15)
jelly.material=new T.MeshPhysicalMaterial({color:0xe9a61f,transparent:true,opacity:.48,depthWrite:false,roughness:.25})
box(51,77,21,18,1.7,5,ink,.5);box(51,80,21,18,2.4,5,charcoal,.8).rotation.z=.19
// Interior stapler details. The surrounding mould is opaque to the scanner.
const metal=0xd4d8da
box(51.5,78.85,21,16.5,.75,4.7,metal,.15).rotation.z=.15
box(44,78.3,21,2.4,2.5,5.1,ink,.3)
cyl(44,78.65,21,.58,5.35,metal).rotation.x=Math.PI/2
box(58,77.94,21,2.3,.22,3.8,metal,.1)
box(59,79.7,21,.5,1.5,4.6,metal,.08)
setId=0
for(let i=0;i<12;i++){
 let x=-60+(i%4)*40,z=-26+Math.floor(i/4)*26
 for(let j=0;j<4;j++){
 const m=box(x,76+j*4,z,37,4,24,j%2?0xd4cfc1:cream,.36,paper)
 m.rotation.y=.035*Math.sin(i*31+j);m.userData.stack=i
 }}
export function scan(count,tilt=0){
 // Move accessories off the desk before a stack would intersect their footprint.
 for(let m of paper.children)m.visible=m.userData.stack<count
 const removed=new Set()
 for(const m of desk.children){
  if(!m.userData.setId)continue
  const b=new T.Box3().setFromObject(m)
  m.visible=true
  for(let i=0;i<count;i++){
   const x=-60+(i%4)*40,z=-26+Math.floor(i/4)*26
   if(b.max.x>=x-19.5&&b.min.x<=x+19.5&&b.max.z>=z-13&&b.min.z<=z+13)removed.add(m.userData.setId)
  }
 }
 for(const m of desk.children)if(m.userData.setId)m.visible=!removed.has(m.userData.setId)
 desk.updateMatrixWorld(true)
 const meshes=[];desk.traverse(m=>{if(m.isMesh&&m.visible)meshes.push(m)})
 const t=Math.tan(tilt*Math.PI/180),ray=new T.Raycaster(),down=new T.Vector3(0,-1,-t).normalize(),p=[]
 const list=meshes.map(m=>[m,new T.Box3().setFromObject(m)])
 for(let i=0;i<72;i++)for(let j=0;j<38;j++){
  const x=(i-35.5)*2.16,z=(j-18.5)*2.12
  ray.set(new T.Vector3(x,160,z+86*t),down)
  const hits=ray.intersectObjects(list.filter(([,b])=>x>=b.min.x&&x<=b.max.x&&z>=b.min.z-Math.abs(t)*55&&z<=b.max.z+Math.abs(t)*55).map(([m])=>m),false)
  if(hits.length)p.push(hits[0].point.toArray())
 }
 return p
}
const renderer=new T.WebGLRenderer({canvas:$('canvas'),antialias:true,alpha:true,preserveDrawingBuffer:true})
renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
const camera=new T.OrthographicCamera(-120,120,100,-100,1,1300)
camera.position.set(182,204,315)
const controls=new OrbitControls(camera,renderer.domElement)
controls.target.set(0,58,0);controls.enablePan=false;controls.enableZoom=false;controls.maxPolarAngle=Math.PI*.48;controls.minPolarAngle=.1;controls.update();controls.saveState()
scene.add(new T.HemisphereLight(0xfffcf2,0xe0dcd2,1.82))
const sun=new T.DirectionalLight(0xfff6de,2.3);sun.position.set(-125,240,135);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
Object.assign(sun.shadow.camera,{left:-170,right:170,top:170,bottom:-170,near:1,far:600});sun.shadow.normalBias=.25;scene.add(sun)
const floor=new T.Mesh(new T.PlaneGeometry(800,800),new T.ShadowMaterial({opacity:.14}))
floor.rotation.x=-Math.PI/2;floor.position.y=-.5;floor.receiveShadow=true;scene.add(floor)
let cloud
const draw=()=>renderer.render(scene,camera)
new ResizeObserver(()=>{const w=$('canvas').clientWidth,h=$('canvas').clientHeight;renderer.setSize(w,h,false);camera.left=-120;camera.right=120;camera.top=120*h/w;camera.bottom=-camera.top;camera.updateProjectionMatrix();draw()}).observe($('canvas'))
controls.addEventListener('change',draw)
$('#reset').onclick=()=>{controls.reset();draw()}
function inspectStapler(){
 controls.target.set(51,80,21)
 camera.position.set(81,111,164)
 camera.zoom=4.8
 camera.updateProjectionMatrix()
 controls.update()
 draw()
}
if(new URLSearchParams(location.search).get('view')==='stapler')inspectStapler()

function update(){
 if(camera.zoom!==1 && (+$('#stacks').value || $('#mode').checked))controls.reset()
 const n=+$('#stacks').value,points=scan(n,+$('#tilt').value),out=evaluate(points,73)
 $('#num').textContent=n;$('#result').textContent=out.report
 if(cloud){scene.remove(cloud);cloud.geometry.dispose();cloud.material.dispose()}
 const g=new T.BufferGeometry().setFromPoints(out.points.map(p=>new T.Vector3(...p)))
 g.setAttribute('color',new T.Float32BufferAttribute(out.points.flatMap(([x,y,z])=>new T.Color(Math.abs(y-out.model(x,z))<.32?0xad531e:0x343b3c).toArray()),3))
 cloud=new T.Points(g,new T.PointsMaterial({vertexColors:true,size:2.6,sizeAttenuation:false}));scene.add(cloud)
 show($('#mode').checked)
}
function show(on){if(on&&camera.zoom!==1)controls.reset();cloud.visible=on;desk.visible=floor.visible=!on;draw()}
$('#mode').onchange=e=>show(e.target.checked)
$('#tilt').onchange=update;$('#stacks').oninput=update;update()
$('#sweep').onclick=async()=>{
 $('#tilt').disabled=$('#stacks').disabled=$('#sweep').disabled=true;const rows=['tilt_deg,stacks,seed,samples,fit_cm,error_mm,lower_fit_cm,lower_error_mm,decision']
 for(const angle of [0,25,-25])for(let n=0;n<=12;n++){
  let p=scan(n,angle)
  for(let seed=1;seed<=20;seed++){const r=evaluate(p,seed);rows.push([angle,n,seed,p.length,r.height,r.error,r.lowerHeight,r.lowerError,r.decision].join(','))}
  $('#sweep').textContent='Running '+(rows.length-1)+' / 780';await new Promise(r=>setTimeout(r,0))
 }
 update();const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([rows.join('\n')],{type:'text/csv'}));a.download='desk.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 $('#sweep').textContent='Export 780 runs ↓';$('#tilt').disabled=$('#stacks').disabled=$('#sweep').disabled=false
}
