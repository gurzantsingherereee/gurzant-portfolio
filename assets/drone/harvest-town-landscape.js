// Original deterministic dry-ground planting survey for the connected rural
// Harvest settlement. Shared original forest meshes; no model downloads.
import {HARVEST_VILLAGE as SITE} from './harvest-village-site.js';
import {FOREST_PLANT_DIMENSIONS} from './forest-vegetation.js';
const clamp=n=>Math.max(0,Math.min(1,n)),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),boxDist=(x,z,b)=>Math.hypot(Math.max(b.minX-x,0,x-b.maxX),Math.max(b.minZ-z,0,z-b.maxZ));
function segment(x,z,a,b){const dx=b.x-a.x,dz=b.z-a.z,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1));return Math.hypot(x-a.x-dx*t,z-a.z-dz*t);}
const rand=(a,b)=>{let k=Math.sin(a*91.137+b*48.81)*41963.47;return k-Math.floor(k);};
// Six existing outer working crop parcels + machinery/access strip; this
// wider exclusion conservatively protects each without touching its plan.
const farmExclusion=[{minX:SITE.x-142,maxX:SITE.x-75,minZ:SITE.z-99,maxZ:SITE.z+99},{minX:SITE.x+74,maxX:SITE.x+142,minZ:SITE.z-99,maxZ:SITE.z+99}];
export function planHarvestLandscaping(profile,plan,occupied=[]){
 const vegetation=[],blocked=[...occupied,...plan.houses.map(h=>h.bounds),...plan.props.map(h=>h.bounds),plan.plaza,plan.green,...farmExclusion,{minX:SITE.x-4.6,maxX:SITE.x+4.6,minZ:SITE.z-340,maxZ:SITE.z-284}],roads=plan.roads,walks=plan.paths;let probes=0;
 const pathClear=(x,z,r,paths,pad)=>paths.every(p=>{for(let i=1;i<p.points.length;i++){const a=p.points[i-1],b=p.points[i],d=p.width/2+pad+r;if(x<Math.min(a.x,b.x)-d||x>Math.max(a.x,b.x)+d||z<Math.min(a.z,b.z)-d||z>Math.max(a.z,b.z)+d)continue;if(segment(x,z,a,b)<d)return false;}return true;});
 function add(u,v,kind,scale,salt){const x=SITE.x+u,z=SITE.z+v,r=FOREST_PLANT_DIMENSIONS[kind].radius*scale,tree=kind==='broadleaf',y=profile.heightAt(x,z);probes++;
  if(!Number.isFinite(y)||blocked.some(b=>boxDist(x,z,b)<r+.5)||!pathClear(x,z,r,roads,1.6)||!pathClear(x,z,r,walks,.5)||vegetation.some(p=>dist({x,z},p)<(r+p.radius)*.76+.4))return false;
  const floors=[];for(let j=0;j<9;j++){const a=j*Math.PI/4,xx=x+(j===8?0:r*.75*Math.cos(a)),zz=z+(j===8?0:r*.75*Math.sin(a));if(profile.waterAt(xx,zz,.5)||profile.continentSample(xx,zz)?.biome!=='farmland')return false;floors.push(profile.heightAt(xx,zz));}if(Math.max(...floors)-Math.min(...floors)>.75)return false;
  const trunk=tree?.3*scale:.46*scale, id='harvest-landscape-'+vegetation.length;vegetation.push({id,kind,x,z,y,radius:r,scale,yaw:rand(salt,55)*Math.PI*2,solid:{id,kind:tree?'harvest-town-tree':'harvest-town-hedge',minX:x-trunk,maxX:x+trunk,minZ:z-trunk,maxZ:z+trunk,minY:y,maxY:y+(tree?FOREST_PLANT_DIMENSIONS[kind].height*scale:.85*scale)}});return true;
 }
 // Small irregular copses break the town outline rather than filling it with
 // a repetitive tree grid. Each cluster has actual terrain supports and clear
 // road shoulders, preserving existing farmland and path access.
 let salt=0;for(const [u,v] of [[-84,-126],[79,-117],[-83,-158],[85,-174],[-80,-218],[86,-245],[-81,-281],[80,-290],[-45,-306],[-6,-310],[36,-307]]){
  for(let i=0;i<7;i++){const t=++salt,a=rand(t,1)*Math.PI*2,r=3+rand(t,2)*10;add(u+Math.cos(a)*r,v+Math.sin(a)*r,'broadleaf',.65+rand(t,3)*.38,t);}
 }
 // Garden trees and low hedges fill quieter interior plots, but remain clear
 // of workshop entrances and the central walking spine. Clusters are finite.
 for(const [u,v] of [[-26,-180],[26,-180],[-25,-234],[25,-234],[-27,-274],[27,-274],[-13,-158],[13,-158],[-43,-153],[43,-153],[-11,-190],[11,-190]]){
  for(let i=0;i<4;i++){const t=++salt,a=rand(t,8)*Math.PI*2,r=rand(t,9)*5;add(u+Math.cos(a)*r,v+Math.sin(a)*r,'broadleaf',.48+rand(t,10)*.25,t);}
 }
 for(const [u,v] of [[-18,-180],[18,-180],[-28,-236],[28,-236],[-16,-273],[16,-273],[-8,-153],[8,-153],[-68,-133],[68,-133],[-69,-102],[69,-102],[-69,-187],[69,-187],[-69,-225],[69,-225]])for(let i=0;i<5;i++){const t=++salt;add(u+(rand(t,13)-.5)*4,v+(i-2)*1.65,'shrub',.54+rand(t,14)*.32,t);}
 return{vegetation,probes,trees:vegetation.filter(p=>p.kind==='broadleaf').length,hedges:vegetation.filter(p=>p.kind==='shrub').length};
}
