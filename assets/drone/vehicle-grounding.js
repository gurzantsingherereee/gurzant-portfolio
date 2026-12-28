// Visible traffic grounding follows actual rendered road triangles, never the
// topmost surface from a different grade. Model dimensions are measured from
// the original generic-fleet GLB after the exact mount scales and -Z orientation.
import * as T from 'three';
import {sampleLane} from './planning/organic-lane-network.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const LOADED={
 compact:{x:.6705,front:1.008,rear:1.017,bottom:.005220,radius:.25578},
 sedan:{x:.7181,front:1.2642,rear:1.247,bottom:.005504,radius:.269696},
 suv:{x:.7565,front:1.241,rear:1.2155,bottom:.006120,radius:.29988},
 bus:{x:.8474,front:2.28,rear:2.0672,bottom:.007144,radius:.350056}
};
const VARIANT_AXLES=Object.freeze({
 SportCoupe:{x:.816,front:1.39,rear:1.31,bottom:.0066,radius:.3284},
 Tempo:{x:.825,front:1.70,rear:1.65,bottom:.007,radius:.348}
});
export function wheelContactGeometry(type,loaded=false,variant=null){
 if(loaded&&VARIANT_AXLES[variant])return VARIANT_AXLES[variant];
 if(loaded&&LOADED[type])return LOADED[type];
 if(type==='cycle')return{x:0,front:.85,rear:.85,bottom:0,radius:.4};
 const d=type==='bus'?6.5:type==='sport'?4.55:4.1,w=type==='bus'?2.15:type==='sport'?1.95:1.78;
 return{x:w*.49,front:d*.31,rear:d*.32,bottom:0,radius:.36};
}
export function createRoadSurfaceSampler(scene){
 const grid=new Map(),cell=4,vec=new T.Vector3(),added=new WeakSet();let count=0;
 const key=(x,z)=>Math.floor(x/cell)+','+Math.floor(z/cell);
 function addRoot(root){root.updateWorldMatrix(true,true);root.traverse(o=>{
  const road=o.userData.trafficRoadSurface||o.name.endsWith('-paved-layby'),sidewalk=o.userData.trafficSidewalkSurface||o.name.endsWith('-relocated-sidewalk');if(!o.isMesh||added.has(o)||!road&&!sidewalk)return;added.add(o);const kind=road?'road':'sidewalk';
  const p=o.geometry.attributes.position,idx=o.geometry.index,n=idx?idx.count:p.count;
  const point=i=>{vec.fromBufferAttribute(p,idx?idx.getX(i):i).applyMatrix4(o.matrixWorld);return{x:vec.x,y:vec.y,z:vec.z}};
  for(let i=0;i<n;i+=3){const a=point(i),b=point(i+1),c=point(i+2),den=(b.z-a.z)*(c.x-a.x)-(b.x-a.x)*(c.z-a.z);if(den<=1e-7)continue;
   const row={a,b,c,den,kind};if(kind==='road')count++;
   for(let x=Math.floor(Math.min(a.x,b.x,c.x)/cell);x<=Math.floor(Math.max(a.x,b.x,c.x)/cell);x++)for(let z=Math.floor(Math.min(a.z,b.z,c.z)/cell);z<=Math.floor(Math.max(a.z,b.z,c.z)/cell);z++){const k=x+','+z;if(!grid.has(k))grid.set(k,[]);grid.get(k).push(row);}
  }
 });}
 addRoot(scene);
 function sampleLayers(x,z,allowSidewalk=true){const hits=[];for(const {a,b,c,den,kind} of grid.get(key(x,z))||[]){if(kind==='sidewalk'&&!allowSidewalk)continue;const u=((z-a.z)*(c.x-a.x)-(x-a.x)*(c.z-a.z))/den,v=((b.z-a.z)*(x-a.x)-(b.x-a.x)*(z-a.z))/den;if(u<-.001||v<-.001||u+v>1.001)continue;hits.push({y:a.y+(b.y-a.y)*u+(c.y-a.y)*v,kind});}return hits.sort((a,b)=>b.y-a.y);}
 function sampleKind(x,z,expectedY,allowSidewalk=true){if(!Number.isFinite(expectedY))return null;let best=null,delta=.42;for(const {a,b,c,den,kind} of grid.get(key(x,z))||[]){if(kind==='sidewalk'&&!allowSidewalk)continue;const u=((z-a.z)*(c.x-a.x)-(x-a.x)*(c.z-a.z))/den,v=((b.z-a.z)*(x-a.x)-(b.x-a.x)*(z-a.z))/den;if(u<-.001||v<-.001||u+v>1.001)continue;const y=a.y+(b.y-a.y)*u+(c.y-a.y)*v,d=Math.abs(y-expectedY);if(d<delta-.001||Math.abs(d-delta)<.001&&best&&y>best.y){best={y,kind};delta=d;}}return best;}
 function sample(x,z,expectedY){return sampleKind(x,z,expectedY,false)?.y??null}
 return{sample,sampleKind,sampleLayers,addRoot,get count(){return count}};
}
function pathPitch(path,d){if(!path||!Number.isFinite(d))return 0;const a=sampleLane(path,Math.max(0,d-1.25)),b=sampleLane(path,Math.min(path.length,d+1.25));return clamp(Math.atan2(b.y-a.y,Math.max(.001,Math.hypot(b.x-a.x,b.z-a.z))),-.20,.20)}
// Fit a rigid wheel plane. A discontinuity/another deck is NOT solved by
// teleporting the vehicle upward: retain validated lane ground and bounded pitch.
export function fitVehicleGrounding(p,type,loaded,surface,path=null,d=0,authoredFallback=null,variant=null){
 const w=wheelContactGeometry(type,loaded,variant),hint=pathPitch(path,d),cs=Math.cos(p.yaw),sn=Math.sin(p.yaw),hits=[];
 for(const x of w.x?[ -w.x,w.x ]:[0])for(const z of [-w.front,w.rear]){
  const wx=p.x+x*cs+z*sn,wz=p.z-x*sn+z*cs,expected=p.y-z*Math.sin(hint);
  let y=surface.sample(wx,wz,expected);if(y===null&&authoredFallback)y=authoredFallback(wx,wz,expected);
  if(!Number.isFinite(y)||Math.abs(y-expected)>.42)return{y:p.y-w.bottom,pitch:hint,roll:0,contact:false};
  hits.push({x,z,y});
 }
 const avg=f=>{const a=hits.filter(f);return a.reduce((s,p)=>s+p.y,0)/a.length};
 const front=avg(p=>p.z<0),rear=avg(p=>p.z>0),pitch=Math.atan2(front-rear,w.front+w.rear),roll=w.x?Math.atan2(avg(p=>p.x>0)-avg(p=>p.x<0),2*w.x):0;
 const y=(front*w.rear+rear*w.front)/(w.front+w.rear)-w.bottom;
 // Graph/mesh disagreements and dramatic steps are actual infrastructure bugs.
 // Never use a sampling result that climbs a separated deck.
 if(Math.abs(y-p.y)>.25||Math.abs(pitch)>.22||Math.abs(roll)>.18)return{y:p.y-w.bottom,pitch:hint,roll:0,contact:false};
 const residual=Math.max(...hits.map(q=>Math.abs(y+w.bottom+q.x*Math.sin(roll)-q.z*Math.sin(pitch)-q.y)));
 if(residual>.09)return{y:p.y-w.bottom,pitch:hint,roll:0,contact:false};
 return{y,pitch,roll,residual,contact:true};
}
