// Original food processing compound beside the existing Orchard farm belt.
// All road surfaces, footprints and supply yard use the same measured world.
import * as T from 'three';
import {surveyOrchardFarms} from './orchard-farm-survey.js';
import {planOrchardFarmPilot} from './orchard-farm-pilot.js';
import {createEastReachIndustry} from './east-reach-industry.js';
export const ORCHARD_PROCESSING=Object.freeze({id:'orchard-processing-yard',name:'Orchard Grain & Produce Works',x:-22205,z:-8123,regionType:'industrial'});
const S=ORCHARD_PROCESSING,C=S.x,inside=(b,x,z,r=0)=>x>=b.minX-r&&x<=b.maxX+r&&z>=b.minZ-r&&z<=b.maxZ+r;
export function planOrchardProcessing(base,road,opts){
 const site=surveyOrchardFarms(base,road,{...opts,centres:[C]}).sites[0];if(!site?.accepted)return null;
 const pads=[{minX:C-62,maxX:C-3,minZ:-8143,maxZ:-8126},{minX:C+3,maxX:C+62,minZ:-8143,maxZ:-8126}];
 const plan=planOrchardFarmPilot(base,road,{...site,fields:[]},{...opts,extraPads:pads,roadMaterial:'asphalt'});if(!plan)return null;
 const solids=[],buildings=[],silos=[],trucks=[];let footprintChecks=0;
 const valid=(x,z,r=.4)=>!base.waterAt(x,z,r)&&!opts.railReserve(x,z,r)&&!opts.airfieldReserve(x,z,r)&&!opts.otherDevelopment(x,z,r)&&!opts.oldSolids.some(b=>inside(b,x,z,r))&&!base.capitalDevelopmentNear?.(x,z,r);
 const overlap=b=>solids.some(q=>!(b.maxX+.4<q.minX||b.minX-.4>q.maxX||b.maxZ+.4<q.minZ||b.minZ-.4>q.maxZ));
 function add(b,onRoad=false){if(overlap(b))return false;for(let x=b.minX;x<=b.maxX+.001;x+=.5)for(let z=b.minZ;z<=b.maxZ+.001;z+=.5){footprintChecks++;if(!valid(x,z,.25)||(!onRoad&&plan.roadNear(x,z,.1)))return false;}solids.push(b);return true;}
 for(const b of [{id:'orchard-grain-mill',name:'ORCHARD GRAIN MILL',x:C-33,z:-8163,w:45,d:29,h:8.4,roof:'saw'},{id:'orchard-cold-store',name:'PRODUCE COLD STORE',x:C+33,z:-8163,w:45,d:29,h:7.5,roof:'gable'},{id:'orchard-dispatch',name:'FREIGHT DISPATCH',x:C+34,z:-8087,w:24,d:16,h:3.8,roof:'flat'}]){
  let min=Infinity,max=-Infinity;
  for(let x=b.x-b.w/2-.4;x<=b.x+b.w/2+.4;x+=.5)for(let z=b.z-b.d/2-.4;z<=b.z+b.d/2+.4;z+=.5){const y=base.heightAt(x,z);min=Math.min(min,y);max=Math.max(max,y);}
  const y=max+.18,box={id:b.id,kind:'industrial-building',minX:b.x-b.w/2-.4,maxX:b.x+b.w/2+.4,minZ:b.z-b.d/2-.4,maxZ:b.z+b.d/2+.6,minY:min-.18,maxY:y+b.h+2.5};if(!add(box))return null;
  buildings.push({...b,y,min});
  // Loading awnings are elevated above the physically clear yard; preserve headroom.
  if(b.roof!=='flat')for(let i=0,n=b.roof==='saw'?4:3;i<n;i++){const x=b.x+(i-(n-1)/2)*(b.roof==='saw'?9:10),z=b.z+b.d/2;solids.push({id:b.id+'-canopy-'+i,kind:'industrial-canopy',minX:x-2.15,maxX:x+2.15,minZ:z,maxZ:z+2.10,minY:y+3.75,maxY:y+3.91})}
 }
 for(const x of [C-44,C-22]){let z=-8088,r=4,h=13.5,y=base.heightAt(x,z);const b={id:'orchard-silo-'+x,kind:'industrial-building',minX:x-r-.1,maxX:x+r+.1,minZ:z-r-.1,maxZ:z+r+.1,minY:y-.12,maxY:y+h+.7};if(!add(b))return null;silos.push({x,z,r,h,y});}
 for(const x of [C-48,C-32,C+22,C+38]){let z=-8135,y=plan.sample(x,z)?.y;if(!Number.isFinite(y))return null;const b={id:'orchard-truck-'+x,kind:'parked-truck',minX:x-1.32,maxX:x+1.32,minZ:z-4.12,maxZ:z+4.12,minY:y,maxY:y+3.6};if(!add(b,true))return null;for(const dx of [-1.3,1.3])for(const dz of [-4,4])if(!plan.sample(x+dx,z+dz))return null;trucks.push({x,z,y});}
 const profile={...plan.profile,placeFlight(p,c=2.6){const q=plan.profile.placeFlight(p,c),top=solids.filter(b=>inside(b,p.x,p.z)).reduce((y,b)=>Math.max(y,b.maxY),-Infinity);return{...q,y:Math.max(q.y,top+c),height:Math.max(q.height??q.y,top+c)}}};
 return{...plan,profile,solids,buildings,silos,trucks,stats:{...plan.stats,footprintChecks,buildings:buildings.length,silos:silos.length,trucks:trucks.length},destination:S};
}
export function createOrchardProcessing(scene,plan,tier='low'){
 const root=new T.Group();root.name='Orchard actual grain and produce processing';root.position.set(S.x,0,S.z);scene.add(root);
 const visual=createEastReachIndustry(root,plan,S,tier,{rootName:'Orchard Grain and Produce Works',originalYard:false});
 return{root,update:(p,t)=>visual.update(p,t),setTier:t=>visual.setTier(t),dispose(){visual.dispose();root.removeFromParent()}};
}
export function attachOrchardProcessing(scene,{town,road,tier='low',...options}){
 const plan=planOrchardProcessing(town.profile,road,options);if(!plan)return null;
 let visual=null;
 function update(p,...args){town.update(p,...args);const d=Math.hypot(p.x-S.x,p.z-S.z);if(!visual&&d<520)visual=createOrchardProcessing(scene,plan,tier);if(visual&&d>720){visual.dispose();visual=null;}visual?.update(p,tier);}
 return{...town,orchardProcessing:{...plan,get loaded(){return !!visual}},profile:plan.profile,mapPaths:[...town.mapPaths,...plan.mapPaths],
 sample:(x,z)=>town.sample(x,z)||plan.sample(x,z),nearestRoad:p=>{const a=town.nearestRoad(p),b=plan.nearestRoad(p);return a&&b?(a.distance<b.distance?a:b):a||b;},
 developmentNear:(x,z,r=0)=>town.developmentNear(x,z,r)||plan.developmentNear(x,z,r),
 localRoadNear:(x,z,r=0)=>town.localRoadNear(x,z,r)||plan.roadNear(x,z,r),
 zoneAt:(x,z)=>town.zoneAt(x,z)||(plan.developmentNear(x,z)?S:null),
 nearObstacles:(x,z,r=12)=>[...town.nearObstacles(x,z,r),...plan.solids.filter(b=>inside(b,x,z,r))],
 update,prepare:update,setTier(q){tier=q;town.setTier(q);visual?.setTier(q)},dispose(){visual?.dispose();visual=null;town.dispose()}};
}
