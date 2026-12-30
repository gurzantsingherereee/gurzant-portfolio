// Original local walking schedules on the actual mounted Harvest sidewalks.
// The existing regional skeletal actor pool, cadence and interaction logic
// are reused. No extra residents are simulated outside the visible budget.
import {HARVEST_VILLAGE as SITE} from './harvest-village-site.js';
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const roles=[
 {id:'market',roleKey:'harvest-market',name:'Harvest market keeper',role:'Market keeper',variant:'curator',a:[-23,-146.35],b:[-9,-146.35]},
 {id:'workshop',roleKey:'harvest-workshop',name:'Village craftsman',role:'Craftsman',variant:'chai',a:[-58.95,-211],b:[-58.95,-238]},
 {id:'residential',roleKey:'harvest-resident',name:'Harvest neighbour',role:'Neighbour',variant:'post',a:[58.95,-211],b:[58.95,-240]}
];
export const harvestWalkAdapter=town=>({localSample:(x,z)=>town?.sample(x,z)||null});
export function planHarvestWalkRoutes(town){if(!town?.frontagesReady)return [];
 const out=[];for(const r of roles){const a={x:SITE.x+r.a[0],z:SITE.z+r.a[1]},b={x:SITE.x+r.b[0],z:SITE.z+r.b[1]},length=dist(a,b),n=Math.ceil(length/.35),points=[];let valid=true;
  for(let i=0;i<=n;i++){const t=i/n,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,q=town.sample(x,z);if(q?.kind!=='sidewalk'||town.nearObstacles(x,z,.4).length||[[.28,0],[-.28,0],[0,.28],[0,-.28]].some(([dx,dz])=>{const s=town.sample(x+dx,z+dz);return s?.kind!=='sidewalk'||Math.abs(s.y-q.y)>.13;})){valid=false;break;}points.push({x,y:q.y,z,d:t*length});}
  if(valid)out.push({...r,id:'harvest-resident:'+r.id,points,length});
 }return out;
}
