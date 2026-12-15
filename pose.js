import {Vector3} from 'three/src/math/Vector3.js'
import {Quaternion} from 'three/src/math/Quaternion.js'
import {Euler} from 'three/src/math/Euler.js'

// Millimetres, camera looking down -Z. Image coordinates in a 600 × 240 frame.
export const outline = [[-79,-48],[76,-48],[87,-37],[87,-9],[-18,-9],[-18,39],[-28,49],[-79,49]]
export const halfDepth = 23
export const point = (x,y,z) => new Vector3(x,y,z)
export const transform = (p,pose) => p.clone().applyQuaternion(pose.q).add(pose.t)
const focal = 720
export const project = p => [300-focal*p.x/p.z,120+focal*p.y/p.z]
const landmarks = outline.map(([x,y])=>point(x,y,halfDepth))
// Synthetic matches on the front and exposed extrusion edges.
landmarks.push(point(-79,49,-halfDepth),point(-28,49,-halfDepth),point(-79,-48,-halfDepth))

// Stops expose measurement jitter. Rapid turns and reversals expose filter lag.
// Each keyframe gives the frame, translation (mm) and XYZ Euler angles (rad).
const keys=[
 [0, -52,0,-580, .36,.29,-.16],
 [35,-52,0,-580, .36,.29,-.16],
 [54, 55,8,-610, .58,.82,.29],
 [78,-3,4,-588, .41,.51,-.015],
 [179,-3,4,-588, .41,.51,-.015]
]
function trajectory(i){
 const n=keys.findIndex(k=>k[0]>=i)
 const a=keys[Math.max(0,n-1)], b=keys[n]
 const t=n?(i-a[0])/(b[0]-a[0]):0
 // Hold the pose fixed before, during and after partial occlusion.
 const u=t*t*(3-2*t)
 const [,x,y,z,rx,ry,rz]=a.map((v,j)=>v+u*(b[j]-v))
 return {t:point(x,y,z),q:new Quaternion().setFromEuler(new Euler(rx,ry,rz))}
}

// Solve the six normal equations with partial pivoting.
function solve(rows){
 const a=Array.from({length:6},(_,i)=>Array.from({length:7},(_,j)=>
  rows.reduce((sum,row)=>sum+row[i]*row[j],0)))
 for(let i=0;i<6;i++){
  let pivot=i
  for(let k=i+1;k<6;k++)if(Math.abs(a[k][i])>Math.abs(a[pivot][i]))pivot=k
  ;[a[i],a[pivot]]=[a[pivot],a[i]]
  const scale=a[i][i]
  if(Math.abs(scale)<1e-10)throw Error('Degenerate point configuration')
  for(let j=i;j<7;j++)a[i][j]/=scale
  for(let k=0;k<6;k++){
   if(k===i)continue
   const factor=a[k][i]
   for(let j=i;j<7;j++)a[k][j]-=factor*a[i][j]
  }
 }
 return a.map(row=>row[6])
}

// Iterative PnP. Minimise pixel reprojection error with a small rotation
// about the object origin and a translation update in camera coordinates.
function estimate(pixels,initial){
 const q=initial.q.clone(),t=initial.t.clone()
 for(let n=0;n<10;n++){
  const rows=[]
  for(const [i,p] of landmarks.entries()){
   if(!pixels[i])continue
   const r=p.clone().applyQuaternion(q), c=r.clone().add(t)
   const [u,v]=project(c), k=-focal/c.z
   function row(gradient,residual){
    const rotation=r.clone().cross(gradient)
    rows.push([...gradient,...rotation,residual])
   }
   row(point(k,0,-k*c.x/c.z),pixels[i][0]-u)
   row(point(0,-k,k*c.y/c.z),pixels[i][1]-v)
  }
  const [x,y,z,a,b,c]=solve(rows)
  t.add(point(x,y,z))
  const axis=point(a,b,c), angle=axis.length()
  q.premultiply(new Quaternion().setFromAxisAngle(axis.normalize(),angle)).normalize()
  if(angle<1e-7&&Math.hypot(x,y,z)<1e-5)break
 }
 return {q,t}
}

// Screen-space panel shared by the renderer and the measurement mask.
function obstruction(i){
 if(i<=86||i>=154)return null
 const fraction=Math.min(1,(i-86)/18,(154-i)/18)
 return {left:180,right:334,bottom:-4+120*fraction}
}

function predict(pose,{velocity,spin}){
 return {t:pose.t.clone().add(velocity),q:pose.q.clone().multiply(spin).normalize()}
}

export function simulate(noise,smoothing,withPanel=true){
 // Same Gaussian samples on every run so changing a control is a paired test.
 let seed=124
 function random(){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  return (seed+.5)/4294967296
 }
 const jitter=()=>noise*Math.sqrt(-2*Math.log(random()))*Math.cos(2*Math.PI*random())
 // Nearby views tend to share localisation errors. Correlate noise in
 // image space before solving the pose, independently of the tracking filter.
 const offsets=landmarks.map(()=>[0,0])
 let previous
 function observe(truth,panel){
  const ideal=landmarks.map(p=>project(transform(p,truth)))
  const shift=previous?ideal.reduce((sum,[x,y],j)=>
   sum+Math.hypot(x-previous[j][0],y-previous[j][1]),0)/ideal.length:Infinity
  previous=ideal
  const rho=.94*Math.exp(-shift/12)
  const innovation=Math.sqrt(1-rho*rho)
  return ideal.map(([x,y],j)=>{
   const distance=panel?Math.hypot(Math.max(panel.left-x,0,x-panel.right),Math.max(y-panel.bottom,0)):Infinity
   // Visible features near the edge are harder to localise in this simulation.
   const edge=Math.max(0,1-distance/65)
   const extra=[jitter(),jitter()]
   // Always advance the noise stream, even for masked points, so the
   // clear and obstructed runs use identical baseline observations.
   const obs=[x,y].map((v,k)=>{
    offsets[j][k]=rho*offsets[j][k]+innovation*jitter()
    return v+offsets[j][k]+3*edge*extra[k]
   })
   return distance===0?null:obs
  })
 }
 const frames=[]
 let last={t:point(0,0,-550),q:new Quaternion().setFromEuler(new Euler(.4,.4,0))}
 let filtered,rate={velocity:point(0,0,0),spin:new Quaternion()}
 for(let i=0;i<180;i++){
  const truth=trajectory(i),panel=withPanel?obstruction(i):null
  const pixels=observe(truth,panel)
  const visible=pixels.filter(Boolean).length
  const raw=estimate(pixels,last)
  last=raw
  const prior=filtered&&predict(filtered,rate)
  // Fewer matches give the motion prior more weight. At zero smoothing
  // the tracker follows the measured pose exactly.
  const weight=smoothing/(smoothing+(1-smoothing)*visible/landmarks.length)
  filtered=prior&&weight?{
   t:raw.t.clone().lerp(prior.t,weight),
   q:raw.q.clone().slerp(prior.q,weight)
  }:raw
  // Alpha-beta update. Correct velocity by a fraction of the residual
  // between the predicted pose and the new observation.
  if(prior){
   const beta=(1-Math.sqrt(weight))**2
   rate.velocity.addScaledVector(raw.t.clone().sub(prior.t),beta)
   const correction=prior.q.clone().invert().multiply(raw.q)
   rate.spin.multiply(new Quaternion().slerp(correction,beta)).normalize()
  }
  frames.push({truth,raw,filtered,panel,visible})
 }
 return frames
}
