// Original Orchard highway agricultural pilot. Uses measured parcel and
// actual highway tie, with one road mesh and the existing original crop renderer.
import * as T from 'three';
import {surveyOrchardFarms} from './orchard-farm-survey.js';
import {createEastReachFarms} from './east-reach-farms.js';
const clamp=t=>Math.max(0,Math.min(1,t)),smooth=t=>t*t*(3-2*t);
const H=3,EDGE=-8023.98,STEP=1.5;
function triY(x,z,a,b,c){const u=b.x-a.x,v=b.z-a.z,s=c.x-a.x,t=c.z-a.z,d=u*t-v*s;if(Math.abs(d)<1e-10)return null;const p=((x-a.x)*t-(z-a.z)*s)/d,q=(u*(z-a.z)-v*(x-a.x))/d;return p>=-1e-8&&q>=-1e-8&&p+q<=1.00000001?a.y+p*(b.y-a.y)+q*(c.y-a.y):null;}
const inside=(b,x,z,r=0)=>x>=b.minX-r&&x<=b.maxX+r&&z>=b.minZ-r&&z<=b.maxZ+r;
export function planOrchardFarmPilot(base,road,site,{railReserve,airfieldReserve,oldSolids,otherDevelopment,extraPads=[],roadMaterial='gravel'}){
 if(!site?.accepted)return null;
 const {minX,maxX,minZ,maxZ}=site.bounds,C=site.centre,M=-8123,origin={x:C,z:(minZ+maxZ)/2},bounds=site.bounds;
 const xs=[minX,C,maxX],zs=[minZ,M,maxZ],cells=[],triangles=[],bins=new Map(),segments=[],key=(x,z)=>Math.floor(x/8)+','+Math.floor(z/8);
 // Flat plan cross-section widths; cells share edges, never double stack a road.
 for(const x of xs)for(const z of zs)cells.push({minX:x-H,maxX:x+H,minZ:z-H,maxZ:z+H});
 for(const x of xs)for(let i=1;i<zs.length;i++)cells.push({minX:x-H,maxX:x+H,minZ:zs[i-1]+H,maxZ:zs[i]-H});
 for(const z of zs)for(let i=1;i<xs.length;i++)cells.push({minX:xs[i-1]+H,maxX:xs[i]-H,minZ:z-H,maxZ:z+H});
 cells.push({minX:C-H,maxX:C+H,minZ:maxZ+H,maxZ:EDGE},...extraPads);
 for(const x of xs)for(let i=1;i<zs.length;i++)segments.push([[x,zs[i-1]],[x,zs[i]]]);
 for(const z of zs)for(let i=1;i<xs.length;i++)segments.push([[xs[i-1],z],[xs[i],z]]);
 segments.push([[C,maxZ],[C,-8020]]);
 const roadY=(x,z)=>{if(z>=maxZ){const a=road.sample(x,EDGE);if(!a)return NaN;let t=clamp((EDGE-z)/(EDGE-maxZ));return a.y+(base.heightAt(x,z)+.30-a.y)*smooth(t);}return base.heightAt(x,z)+.30;};
 const pt=(x,z)=>({x,z,y:roadY(x,z)});
 let checks=0,maxGrade=0,minClear=Infinity;
 function add(t){triangles.push(t);for(let i=Math.floor(Math.min(...t.map(q=>q.x))/8);i<=Math.floor(Math.max(...t.map(q=>q.x))/8);i++)for(let j=Math.floor(Math.min(...t.map(q=>q.z))/8);j<=Math.floor(Math.max(...t.map(q=>q.z))/8);j++){const k=i+','+j;if(!bins.has(k))bins.set(k,[]);bins.get(k).push(t);}}
 for(const b of cells){const nx=Math.ceil((b.maxX-b.minX)/STEP),nz=Math.ceil((b.maxZ-b.minZ)/STEP);for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const x=b.minX+(b.maxX-b.minX)*i/nx,X=b.minX+(b.maxX-b.minX)*(i+1)/nx,z=b.minZ+(b.maxZ-b.minZ)*j/nz,Z=b.minZ+(b.maxZ-b.minZ)*(j+1)/nz;const q=[pt(x,z),pt(x,Z),pt(X,z),pt(X,Z)];
 for(const a of q){checks++;const tie=z>=maxZ&&Math.abs(a.x-C)<=H+.001&&road.roadNear(a.x,a.z,9.5);if(!Number.isFinite(a.y)||base.waterAt(a.x,a.z,.5)||railReserve(a.x,a.z,.5)||airfieldReserve(a.x,a.z,.5)||otherDevelopment(a.x,a.z,.5)||oldSolids.some(b=>inside(b,a.x,a.z,.5))||(!tie&&base.capitalDevelopmentNear?.(a.x,a.z,.5)))return null;const clearance=a.y-base.heightAt(a.x,a.z);if(!road.roadNear(a.x,a.z,.2)){minClear=Math.min(minClear,clearance);if(clearance<.045)return null;}}
 for(const [a,b] of [[0,1],[0,2],[1,3],[2,3]])maxGrade=Math.max(maxGrade,Math.abs(q[a].y-q[b].y)/Math.hypot(q[a].x-q[b].x,q[a].z-q[b].z));add([q[0],q[1],q[2]]);add([q[2],q[1],q[3]]);}}
 if(maxGrade>.08)return null;
 function sample(x,z){for(const t of bins.get(key(x,z))||[]){const y=triY(x,z,...t);if(y!==null)return{y,kind:'road',material:roadMaterial,route:'orchard-highway-farm-lane'};}return null;}
 const roadNear=(x,z,r=0)=>cells.some(b=>inside(b,x,z,r));
 const developmentNear=(x,z,r=0)=>inside(bounds,x,z,r+4)||roadNear(x,z,r);
 const fields=site.fields;
 for(const f of fields)for(let x=f.minX;x<=f.maxX;x+=2)for(let z=f.minZ;z<=f.maxZ;z+=2){checks++;if(roadNear(x,z,.65)||base.waterAt(x,z,.5)||railReserve(x,z,.5)||airfieldReserve(x,z,.5)||base.capitalDevelopmentNear?.(x,z,.5)||oldSolids.some(b=>inside(b,x,z,.5)))return null;}
 const mapPaths=segments.map(([a,b])=>{const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/2);return Array.from({length:n+1},(_,i)=>{const x=a[0]+(b[0]-a[0])*i/n,z=a[1]+(b[1]-a[1])*i/n;return{x,z,y:(sample(x,z)||road.sample(x,z))?.y??roadY(x,z)}});});
 function nearestRoad(p){let best=null;for(const [a,b] of segments){const dx=b[0]-a[0],dz=b[1]-a[1],l2=dx*dx+dz*dz,t=clamp(((p.x-a[0])*dx+(p.z-a[1])*dz)/l2),x=a[0]+t*dx,z=a[1]+t*dz,d=Math.hypot(p.x-x,p.z-z),q=sample(x,z)||road.sample(x,z);if(q&&d<12&&(!best||d<best.distance))best={x,z,y:q.y,distance:d,yaw:Math.atan2(-dx,-dz),road:'orchard-highway-farm-lane',lane:{road:{kind:'collector'}}};}return best;}
 const profile={...base,roadAt(x,z,o){return sample(x,z)||base.roadAt?.(x,z,o)},surfaceAt(x,z,o={}){const q=sample(x,z);return q&&(!Number.isFinite(o.priorY)||Math.abs(q.y-o.priorY)<.75)?q:base.surfaceAt(x,z,o)},capitalDevelopmentNear:(x,z,r=0)=>developmentNear(x,z,r)||!!base.capitalDevelopmentNear?.(x,z,r),continentalRoadNear:(x,z,r=0)=>roadNear(x,z,r)||!!base.continentalRoadNear?.(x,z,r),groundMaterialAt:(x,z)=>sample(x,z)?.material||base.groundMaterialAt(x,z),placeFlight(p,c=2.6){const q=base.placeFlight(p,c),y=Math.max(q.y,(sample(p.x,p.z)?.y??-Infinity)+c);return{...q,y,height:Math.max(q.height??q.y,y)}}};
 return{origin,bounds,profile,triangles,fields,barns:[],silos:[],trees:[],solids:[],mapPaths,roadNear,developmentNear,sample,nearestRoad,stats:{checks,maxGrade,minClear,fields:fields.length,hectares:fields.reduce((s,f)=>s+(f.maxX-f.minX)*(f.maxZ-f.minZ),0)/1e4,roadMetres:segments.reduce((s,[a,b])=>s+Math.hypot(b[0]-a[0],b[1]-a[1]),0)}};
}
export function createOrchardFarmPilot(scene,plan,tier='low'){
 const group=new T.Group();group.name='Orchard farm pilot actual site';group.position.set(plan.origin.x,0,plan.origin.z);scene.add(group);
 const view=createEastReachFarms(group,plan,plan.origin,tier);
 const mesh=view.root.getObjectByName('East Reach physical gravel farm lanes');mesh.name='Orchard farm physical gravel lanes';
 return{...plan,root:group,update(p,q=tier){view.update(p,q)},setTier(q){tier=q;view.setTier(q)},dispose(){view.dispose();group.removeFromParent()}};
}

export const ORCHARD_HIGHWAY_FARM=Object.freeze({id:'orchard-highway-farm',name:'Orchard Highway Fields',x:-21015,z:-8123,regionType:'village'});
// One shared material/mesh batch for all surveyed parcels, rather than
// seven independent crop renderers and texture sets. Physical lanes remain
// exact; only nearby crop blades are instanced by the existing renderer.
export const ORCHARD_FARM_CENTRES=Object.freeze([-21015,-21185,-21355,-21525,-21695,-21865,-22035]);
export function planOrchardFarmBelt(base,road,options){
 const survey=surveyOrchardFarms(base,road,{...options,centres:ORCHARD_FARM_CENTRES});
 const plans=survey.sites.map(site=>planOrchardFarmPilot(base,road,site,options));
 if(!plans[0])return null;
 const accepted=plans.filter(Boolean),destinations=accepted.map((p,i)=>p.origin.x===ORCHARD_HIGHWAY_FARM.x?ORCHARD_HIGHWAY_FARM:Object.freeze({
  id:'orchard-highway-farm-'+Math.abs(p.origin.x),name:'Orchard Fields '+(ORCHARD_FARM_CENTRES.indexOf(p.origin.x)+1),x:p.origin.x,z:-8123,regionType:'village'
 }));
 const nearby=(x,z,r=0)=>accepted.filter(p=>x>=p.bounds.minX-r-4&&x<=p.bounds.maxX+r+4&&z>=p.bounds.minZ-r-4&&z<=-8019+r);
 const sample=(x,z)=>{for(const p of nearby(x,z)){const q=p.sample(x,z);if(q)return q;}return null;};
 const roadNear=(x,z,r=0)=>nearby(x,z,r).some(p=>p.roadNear(x,z,r));
 const developmentNear=(x,z,r=0)=>nearby(x,z,r).some(p=>p.developmentNear(x,z,r));
 const nearestRoad=p=>{let best=null;for(const plan of nearby(p.x,p.z,12)){const q=plan.nearestRoad(p);if(q&&(!best||q.distance<best.distance))best=q;}return best;};
 const profile={...base,roadAt(x,z,o){return sample(x,z)||base.roadAt?.(x,z,o)},surfaceAt(x,z,o={}){const q=sample(x,z);return q&&(!Number.isFinite(o.priorY)||Math.abs(q.y-o.priorY)<.75)?q:base.surfaceAt(x,z,o)},capitalDevelopmentNear:(x,z,r=0)=>developmentNear(x,z,r)||!!base.capitalDevelopmentNear?.(x,z,r),continentalRoadNear:(x,z,r=0)=>roadNear(x,z,r)||!!base.continentalRoadNear?.(x,z,r),groundMaterialAt:(x,z)=>sample(x,z)?.material||base.groundMaterialAt(x,z),placeFlight(p,c=2.6){const q=base.placeFlight(p,c),y=Math.max(q.y,(sample(p.x,p.z)?.y??-Infinity)+c);return{...q,y,height:Math.max(q.height??q.y,y)}}};
 const sum=key=>accepted.reduce((s,p)=>s+p.stats[key],0);
 return {plans:accepted,destination:ORCHARD_HIGHWAY_FARM,destinations,origin:plans[0].origin,profile,sample,roadNear,developmentNear,nearestRoad,
  triangles:accepted.flatMap(p=>p.triangles),fields:accepted.flatMap(p=>p.fields),barns:[],silos:[],trees:[],solids:[],
  mapPaths:accepted.flatMap(p=>p.mapPaths),stats:{checks:sum('checks'),fields:sum('fields'),hectares:sum('hectares'),roadMetres:sum('roadMetres')},
  distance(p){return Math.min(...accepted.map(a=>Math.hypot(p.x-a.origin.x,p.z-a.origin.z)));},
  zoneAt(x,z){const i=accepted.findIndex(p=>p.developmentNear(x,z));return i<0?null:destinations[i];}
 };
}
export function attachOrchardHighwayFarm(scene,{town,road,tier='low',railReserve,airfieldReserve,oldSolids,otherDevelopment}){
 const plan=planOrchardFarmBelt(town.profile,road,{railReserve,airfieldReserve,oldSolids,otherDevelopment});if(!plan)return null;
 let visual=null;
 function update(p,...args){town.update(p,...args);const distance=plan.distance(p);
  if(!visual&&distance<780)visual=createOrchardFarmPilot(scene,plan,tier);
  if(visual&&distance>1040){visual.dispose();visual=null;}
  if(visual)visual.update(p,tier);
 }
 const farm={...plan,get loaded(){return !!visual}};
 return {...town,orchardHighwayFarm:farm,profile:plan.profile,mapPaths:[...town.mapPaths,...plan.mapPaths],
 sample:(x,z)=>town.sample(x,z)||plan.sample(x,z),
 nearestRoad:p=>{const a=town.nearestRoad(p),b=plan.nearestRoad(p);return a&&b?(a.distance<b.distance?a:b):a||b;},
 developmentNear:(x,z,r=0)=>town.developmentNear(x,z,r)||plan.developmentNear(x,z,r),
 localRoadNear:(x,z,r=0)=>town.localRoadNear(x,z,r)||plan.roadNear(x,z,r),
 zoneAt:(x,z)=>town.zoneAt(x,z)||plan.zoneAt(x,z),
 update,prepare:update,setTier(q){tier=q;town.setTier(q);visual?.setTier(q)},
 dispose(){visual?.dispose();visual=null;town.dispose()}
 };
}
