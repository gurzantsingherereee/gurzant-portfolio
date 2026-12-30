// Reposition only existing ambient Downtown walkers to actual sidewalk spans,
// leaving resident identities, global per-tier budget and total ambient rigs
// unchanged. Every route is sampled on the decoded physical paver mesh and
// checked against real road corridors and collision envelopes.
import * as T from 'three';
import {ORGANIC_CITY,planNearest} from './planning/organic-plan.js';
import {pedestrianClear,prepareWalkObstacles} from './pedestrian.js';
const candidates=[
 {id:'cross-north',x:-25.5,z:-5.86,axis:'x',half:2.2},
 {id:'cross-south',x:-31.5,z:5.86,axis:'x',half:2.2},
 {id:'west-north',x:-9.64,z:-24.5,axis:'z',half:2.2},
 {id:'west-south',x:-9.64,z:22.7,axis:'z',half:2.2},
 {id:'east-north',x:1.65,z:-25.5,axis:'z',half:2.2},
 {id:'east-south',x:1.65,z:20.5,axis:'z',half:2.2},
 {id:'cross-east-north',x:7.5,z:-5.86,axis:'x',half:2.2},
 {id:'cross-east-south',x:9.5,z:5.86,axis:'x',half:2.2}
];
export function planDowntownAmbientRoutes(d,host,colliders,{graph=ORGANIC_CITY,limit=4}={}){
 if(!host)return[];host.updateWorldMatrix(true,true);const paving=[];host.traverse(o=>{if(o.isMesh&&(o.userData.downtownSharedSurface==='paving'||o.material?.name==='curb'))paving.push(o)});if(!paving.length)return[];
 const roads=graph.roads.filter(r=>!r.grade&&r.kind!=='walk'&&r.path.points.some(p=>Math.hypot(p.x-d.x,p.z-d.z)<105));
 const nearby=prepareWalkObstacles(colliders.filter(b=>b.maxX>d.x-55&&b.minX<d.x+30&&b.maxZ>d.z-48&&b.minZ<d.z+48));
 const collisionNear=(x,z)=>nearby.filter(b=>b.maxX>x-1&&b.minX<x+1&&b.maxZ>z-1&&b.minZ<z+1),ray=new T.Raycaster(),down=new T.Vector3(0,-1,0),eye=new T.Vector3();
 function probe(x,z){let clear=Infinity;for(const r of roads){const p=planNearest({x,z},r);if(p)clear=Math.min(clear,p.distance-p.width/2);}if(clear<.57)return null;
  ray.set(eye.set(x,1.25,z),down);ray.far=1.8;const hit=ray.intersectObjects(paving,false)[0];if(!hit||hit.point.y<-.24||hit.point.y>.20)return null;
  const y=hit.point.y;if(!pedestrianClear({x,y:y+.025,z},collisionNear(x,z),.34))return null;
  return{x,y,z,clear};
 }
 const out=[];for(const c of candidates){let route=null;
  search:for(const offset of [0,-.35,.35,-.70,.70])for(const half of [c.half,1.6,1.2]){
   const x=d.x+c.x+(c.axis==='x'?offset:0),z=d.z+c.z+(c.axis==='z'?offset:0),count=Math.ceil(half*2/.28),samples=[];
   for(let i=0;i<=count;i++){const v=-half+2*half*i/count,p=probe(x+(c.axis==='x'?v:0),z+(c.axis==='z'?v:0));if(!p)break;samples.push({...p,v});}
   if(samples.length!==count+1||Math.max(...samples.map(p=>p.y))-Math.min(...samples.map(p=>p.y))>.14)continue;
   if(out.some(p=>Math.hypot(x-p.x,z-p.z)<half+p.half+1.25))continue;
   const floor=(wx,wz)=>{const v=c.axis==='x'?wx-x:wz-z,side=c.axis==='x'?wz-z:wx-x;if(Math.abs(side)>.10||Math.abs(v)>half+.01)return null;let i=1;while(i<samples.length-1&&samples[i].v<v)i++;const a=samples[i-1],b=samples[i],t=Math.max(0,Math.min(1,(v-a.v)/(b.v-a.v)));return{kind:'sidewalk',y:a.y+(b.y-a.y)*t};};
   route={id:'downtown-ambient-'+c.id,x,z,y:floor(x,z).y,axis:c.axis,half,samples,floor,walkClearance:Math.min(...samples.map(p=>p.clear))};break search;
  }
  if(route){out.push(route);if(out.length>=limit)break;}
 }
 return out;
}
