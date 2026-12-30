// Cedar Junction is a coherent satellite town, not a detached display room.
// Its input is exclusively the real highway planner's surveyed parcels;
// no invented buildings, roads or competing civic footprint coordinates.
import {CITY_INFILL_MODELS} from './city-infill.js';
import {cedarRealAppearance} from './cedar-real-style.js';
import {createCedarNeighborhoodLandmarks,cedarLandmarkReserved} from './cedar-neighborhood-landmarks.js';
import {createCapitalRoadsidePolish} from './capital-roadside-polish.js';

const roleModels=Object.freeze({
 retail:['InfillDecoCafe','InfillHeritage','InfillGallery','InfillStudio','InfillHaveli'],
 residential:['InfillTownhouse','InfillBalcony','InfillTerrace','InfillHaveli','EastBankResidential'],
 office:['InfillScreenOffice','InfillOffice','EastBankOffice','EastBankTerraced']
});
const scaleByModel=Object.freeze({
 InfillDecoCafe:1.18,InfillHeritage:1.16,InfillGallery:1.14,InfillStudio:1.08,InfillHaveli:1.17,
 InfillTownhouse:1.06,InfillBalcony:1.17,InfillTerrace:1.15,EastBankResidential:1.12,
 InfillScreenOffice:1.09,InfillOffice:1.07,EastBankOffice:1.13,EastBankTerraced:1.12,EastBankCrown:1.12
});
const hash=s=>{let n=2166136261;for(const c of String(s)){n=Math.imul(n^c.charCodeAt(0),16777619)}return(n>>>0)/4294967296;};
const finite=p=>[p.x,p.z,p.yaw,p.bounds?.minX,p.bounds?.maxX,p.bounds?.minZ,p.bounds?.maxZ].every(Number.isFinite);
const role=p=>roleModels[p.kind]?p.kind:roleModels[p.role]?p.role:'residential';
// Wider foreground commercial parcels have recognisable shops, balconies and
// solar-shaded offices. Explicit roles from the road plan are never changed;
// a stable row-based cadence avoids a random string of duplicate elevations.
export function prepareCedarArchitecturePlots(plots=[]){
 const sorted=[...plots].filter(p=>finite(p)&&p.kind!=='civic'&&p.kind!=='park'&&p.kind!=='station'&&p.role!=='civic'&&p.role!=='park'&&p.role!=='station').sort((a,b)=>Number(!!a.rear)-Number(!!b.rear)||a.z-b.z||a.x-b.x||String(a.id).localeCompare(String(b.id)));
 const byRole=new Map(),result=new Map();
 // A single taller commercial landmark gives the satellite skyline identity,
 // not a row of identical 40m skyscrapers. Select an actual approved office
 // parcel nearest the central junction with a viable lot and ground width.
 const center=sorted.filter(p=>role(p)==='office'&&Math.min(p.bounds.maxX-p.bounds.minX,p.bounds.maxZ-p.bounds.minZ)>13).sort((a,b)=>Math.hypot(a.x-780,a.z+1160)-Math.hypot(b.x-780,b.z+1160)||String(a.id).localeCompare(String(b.id)))[0];
 for(const p of sorted){
  const kind=role(p),idx=byRole.get(kind)||0,options=roleModels[kind];
  let model=p===center?'EastBankCrown':options[idx%options.length];
  if(p!==center){const adjacent=[...result.values()].filter(q=>Math.hypot(q.x-p.x,q.z-p.z)<26);for(let attempt=1;attempt<options.length&&adjacent.some(q=>q.architectureModel===model);attempt++)model=options[(idx+attempt)%options.length];}
  byRole.set(kind,idx+1);
  const dims=CITY_INFILL_MODELS[model];
  const c=Math.abs(Math.cos(p.yaw)),s=Math.abs(Math.sin(p.yaw)),w=(dims.max[0]-dims.min[0])*c+(dims.max[2]-dims.min[2])*s,d=(dims.max[0]-dims.min[0])*s+(dims.max[2]-dims.min[2])*c;
  const fitX=2*Math.min(p.x-p.bounds.minX,p.bounds.maxX-p.x)-1.25,fitZ=2*Math.min(p.z-p.bounds.minZ,p.bounds.maxZ-p.z)-1.25;
  // Uniform metre scale (never distort doors/windows or stretch facade UVs).
  const character=p.neighborhood==='cedar-south-grove'&&kind==='residential'?.94:p.neighborhood==='cedar-main-street'&&kind==='retail'?1.04:1;
  const preferred=scaleByModel[model]*character*(p.rear?.94:1)*(.94+.12*hash(p.id+'cedar-uniform-scale')),scale=Math.min(preferred,fitX/w,fitZ/d);
  result.set(p.id,{...p,kind,architectureDistrict:'cedar-junction',architectureModel:model,architectureScale:scale,civicLandscapeOwned:true,...(cedarRealAppearance(p.id,model)?{appearance:'cedar-real'}:{})});
 }
 // Preserve exact source order and IDs for lane, residency and collision
 // coordinators, and retain the source's objects untouched.
 return plots.flatMap(p=>result.has(p.id)?[result.get(p.id)]:[]);
}
export const CEDAR_ARCH_ROLES=Object.freeze(Object.keys(roleModels));

/** Real continuous footpath from the surveyed building envelope to the actual
 * road planner's raised Cedar sidewalk. Reuse the same rendering/triangle
 * sampler contract as existing North Quarter; never use a separate city map.
 */
export function createCedarFrontages(scene,{cedar,architecture,tier='low'}={}){
 const all=architecture?.plan||architecture;if(!cedar?.profile||!all?.placements?.length)return null;
 const indices=all.placements.flatMap((p,i)=>p.architectureDistrict==='cedar-junction'?[i]:[]);
 if(!indices.length)return null;
 const placements=indices.map(i=>all.placements[i]),colliders=indices.map(i=>all.colliders[i]),foundations=indices.map(i=>all.foundations[i]);
 const bounds=colliders.reduce((b,c)=>({minX:Math.min(b.minX,c.minX),maxX:Math.max(b.maxX,c.maxX),minZ:Math.min(b.minZ,c.minZ),maxZ:Math.max(b.maxZ,c.maxZ)}),{minX:Infinity,maxX:-Infinity,minZ:Infinity,maxZ:-Infinity});
 // No duplicate generic park or random parcels. Cedar junction paint is
 // owned by the road plan; optional crossing bars deliberately omitted here.
 const expansion={...cedar,aprons:[],plots:prepareCedarArchitecturePlots(cedar.plots),roadNear:(x,z,m=0)=>cedar.roadNear(x,z,m)||cedarLandmarkReserved(x,z,m)};
 const result=createCapitalRoadsidePolish(scene,{expansion,architecture:{placements,colliders,foundations,bounds},tier});
 if(!result)return null;result.root.name='Cedar Junction surveyed building frontage paths';
 const landmarks=createCedarNeighborhoodLandmarks(result.root,{cedar,architecture:{colliders},frontages:result.plan,tier});if(!landmarks)return result;
 const sample=(x,z)=>{const a=result.sample(x,z),b=landmarks.sample(x,z);return !a?b:!b?a:b.y>a.y?b:a;};
 const update=p=>{result.update(p);landmarks.update(p)};
 // Existing world surface/obstacle contract: no new global scene hooks. Only
 // mounted public sites contribute local gameplay collision/floor samples.
 return {...result,plan:{...result.plan,solids:[...result.plan.solids,...landmarks.plan.solids],landmarks:landmarks.plan.plans},stats:{...result.stats,landmarks:landmarks.stats},landmarks,sample,update,prepare:update,setTier:t=>{result.setTier(t);landmarks.setTier(t)},grassAllowed:(x,z)=>result.grassAllowed(x,z)&&!cedarLandmarkReserved(x,z,.45),nearObstacles:(x,z,r=12)=>[...result.nearObstacles(x,z,r),...landmarks.nearObstacles(x,z,r)],dispose(){landmarks.dispose();result.dispose()}};
}
