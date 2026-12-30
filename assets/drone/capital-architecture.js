// Detailed capital district architecture built from AIR's existing original GLB
// models. Geometry/material provenance: infill/MODELS-AND-LICENSES.md and
// infill/EAST-BANK-TOWERS-LICENSE.md. Far facades use their existing projected atlas.
import * as T from 'three';
import {CITY_INFILL_MODELS,createCityInfill} from './city-infill.js';
import {CEDAR_REAL_TRIANGLES} from './cedar-real-style.js';
import {planCapitalPark,createCapitalPark} from './capital-park.js';

const palettes={
 retail:['InfillDecoCafe','InfillHaveli','InfillHeritage','InfillGallery'],
 residential:['InfillTownhouse','InfillBalcony','InfillTerrace','InfillHaveli','EastBankResidential'],
 office:['InfillScreenOffice','InfillOffice','EastBankOffice','InfillStudio','EastBankTerraced'],
 civic:['InfillGallery','InfillStudio','InfillHaveli','InfillDecoCafe']
};
export const CAPITAL_ARCH_TRIANGLES=Object.freeze({
 InfillDecoCafe:4786,InfillHeritage:12168,InfillStudio:6404,InfillOffice:7472,
 InfillBalcony:11456,InfillTownhouse:3804,InfillHaveli:6156,InfillGallery:2544,
 InfillScreenOffice:3720,InfillTerrace:6150,EastBankResidential:7612,
 EastBankOffice:11976,EastBankTerraced:10652,EastBankCrown:15384
});
export const CAPITAL_ARCH_BUDGETS=Object.freeze({
 low:{detail:8,triangles:60000},medium:{detail:14,triangles:100000},high:{detail:24,triangles:180000}
});
const tierName=t=>CAPITAL_ARCH_BUDGETS[t]?t:'low';
const hash=s=>{let n=2166136261;for(const c of String(s)){n=Math.imul(n^c.charCodeAt(0),16777619)}return(n>>>0)/4294967296};
const dist=(p,b)=>Math.hypot(Math.max(b.minX-p.x,0,p.x-b.maxX),Math.max(b.minZ-p.z,0,p.z-b.maxZ));
const overlap=(a,b,margin=0)=>a.minX<b.maxX+margin&&a.maxX>b.minX-margin&&a.minZ<b.maxZ+margin&&a.maxZ>b.minZ-margin;
const finitePoint=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.z);
function relativeEnvelope(model,yaw,scale,x,z){
 const {min,max}=CITY_INFILL_MODELS[model],c=Math.cos(yaw),s=Math.sin(yaw),mx=(min[0]+max[0])/2,mz=(min[2]+max[2])/2;
 // The plot's center is not the GLB's pivot. Compensate its asymmetric
 // eaves/balconies exactly, preserving the source model front (+Z).
 const px=x-scale*(c*mx+s*mz),pz=z-scale*(-s*mx+c*mz);
 const corners=[[min[0],min[2]],[max[0],min[2]],[max[0],max[2]],[min[0],max[2]]].map(([u,v])=>[px+scale*(c*u+s*v),pz+scale*(-s*u+c*v)]);
 return {px,pz,bounds:{minX:Math.min(...corners.map(p=>p[0])),maxX:Math.max(...corners.map(p=>p[0])),minZ:Math.min(...corners.map(p=>p[1])),maxZ:Math.max(...corners.map(p=>p[1]))}};
}
// The contiguous outer terrain uses the measured 14m triangle lattice.
// Match that local rendered floor under plinths, not merely analytic center.
function terrainSampler(profile){
 const h=14,tile=280,axes=new Map(),heights=new Map();
 function interval(v,axis){
  const lo=Math.floor(v/tile)*tile,hi=lo+tile,key=axis+':'+lo;
  let values=axes.get(key);
  if(!values){values=profile.continentAxes?.(lo,hi,h,axis)||Array.from({length:21},(_,i)=>lo+i*h);axes.set(key,values);}
  let j=1;while(j<values.length-1&&v>values[j])j++;
  return [values[j-1],values[j]];
 }
 function vertex(x,z){const key=x+','+z;if(heights.has(key))return heights.get(key);const value=profile.heightAt(x,z);heights.set(key,value);return value;}
 function ground(x,z){
  const [i,k]=interval(x,'x'),[j,l]=interval(z,'z'),u=(x-i)/(k-i),v=(z-j)/(l-j);
  const a=vertex(i,j),b=vertex(i,l),c=vertex(k,j),d=vertex(k,l);
  return u+v<=1?a*(1-u-v)+b*v+c*u:d*(u+v-1)+b*(1-u)+c*(1-v);
 }
 return ground;
}
function densePoints(bounds){
 const xs=[bounds.minX],zs=[bounds.minZ];
 for(let x=Math.ceil(bounds.minX);x<bounds.maxX;x++)xs.push(x);
 for(let z=Math.ceil(bounds.minZ);z<bounds.maxZ;z++)zs.push(z);
 xs.push(bounds.maxX);zs.push(bounds.maxZ);
 return xs.flatMap(x=>zs.map(z=>[x,z]));
}
export function planCapitalArchitecture(plots,profile){
 if(!profile?.heightAt||!profile?.waterAt)throw TypeError('Capital architecture requires actual terrain profile');
 const placements=[],colliders=[],foundations=[],skipped=[],renderedGround=terrainSampler(profile);
 for(const plot of plots||[]){
  const lot=plot.bounds||plot,{x,z}=plot,yaw=plot.yaw||0,id=String(plot.id),kind=palettes[plot.kind]?plot.kind:'residential';
  if(!finitePoint(plot)||![lot.minX,lot.maxX,lot.minZ,lot.maxZ,yaw].every(Number.isFinite)){skipped.push({id,reason:'invalid lot'});continue}
  const options=palettes[kind],model=CITY_INFILL_MODELS[plot.architectureModel]?plot.architectureModel:options[Math.floor(hash(id+'model')*options.length)],m=CITY_INFILL_MODELS[model];
  const sx=Math.abs(Math.cos(yaw))*(m.max[0]-m.min[0])+Math.abs(Math.sin(yaw))*(m.max[2]-m.min[2]),sz=Math.abs(Math.sin(yaw))*(m.max[0]-m.min[0])+Math.abs(Math.cos(yaw))*(m.max[2]-m.min[2]);
  const fitX=2*Math.min(x-lot.minX,lot.maxX-x)-1.1,fitZ=2*Math.min(z-lot.minZ,lot.maxZ-z)-1.1;
  const targetScale=Number.isFinite(plot.architectureScale)?Math.min(1.35,plot.architectureScale):.87+hash(id+'scale')*.23;
  const scale=Math.min(targetScale,fitX/sx,fitZ/sz);
  if(!Number.isFinite(scale)||scale<.55){skipped.push({id,reason:'lot too small'});continue}
  const {px,pz,bounds}=relativeEnvelope(model,yaw,scale,x,z);
  if(colliders.some(b=>overlap(b,bounds,.6))){skipped.push({id,reason:'overlap'});continue}
  const samples=densePoints(bounds);
  if(samples.some(([x,z])=>profile.waterAt(x,z,.15)||profile.continentalRoadNear?.(x,z,.25))){skipped.push({id,reason:'wet or road'});continue}
  const surface=samples.flatMap(([x,z])=>[profile.heightAt(x,z),renderedGround(x,z)]);
  if(surface.some(v=>!Number.isFinite(v))){skipped.push({id,reason:'nonfinite grade'});continue}
  const bottom=Math.min(...surface)-.22,y=Math.max(...surface)+.065,top=y+Math.max(0,m.min[1]*scale)+.008;
  // Do not create fake retaining walls or tall floating pads. These are
  // narrow realistic foundation skirts on surveyed level-ground lots.
  if(top-bottom>1.85){skipped.push({id,reason:'excessive grade'});continue}
  const collider={...bounds,minY:bottom,maxY:y+m.max[1]*scale,id:'capital-architecture:'+id};
  placements.push({id,kind,model,x:px,y,z:pz,yaw,scale,lotX:x,lotZ:z,h:m.max[1]*scale,
    ...(plot.architectureDistrict?{architectureDistrict:plot.architectureDistrict}:{}),...(model.startsWith('EastBank')?{kit:'east-bank-towers'}:{}),...(plot.appearance==='cedar-real'&&CEDAR_REAL_TRIANGLES[model]?{appearance:plot.appearance}:{})});
  colliders.push(collider);
  foundations.push({x:(bounds.minX+bounds.maxX)/2,z:(bounds.minZ+bounds.maxZ)/2,minY:bottom,maxY:top,w:bounds.maxX-bounds.minX,d:bounds.maxZ-bounds.minZ,tint:hash(id+'stone')});
 }
 const bounds=colliders.reduce((b,c)=>({minX:Math.min(b.minX,c.minX),maxX:Math.max(b.maxX,c.maxX),minZ:Math.min(b.minZ,c.minZ),maxZ:Math.max(b.maxZ,c.maxZ)}),{minX:Infinity,maxX:-Infinity,minZ:Infinity,maxZ:-Infinity});
 return {placements,colliders,foundations,skipped,bounds,
  reservedAt(x,z,margin=0){return finitePoint({x,z})&&colliders.some(b=>dist({x,z},b)<=margin)},
  nearestDistance(p){return colliders.length?dist(p,bounds):Infinity}};
}

/**
 * Lazy architecture district. Before a collision step, call prepare(player,
 * camera, {heightAboveGround}); all nearby colliders synchronously acquire
 * an actual atlas proxy (even before GLB decode or when looking away).
 * Call update after camera movement. Coordinates remain world metres:
 * AIR's render-only scene offset shifts the whole root with the scene.
 */
export function createCapitalArchitecture(scene,{plots,profile,tier='low',plan=null,load=null,loadTower=null,loadCedarReal=null}={}){
 if(!scene?.isObject3D)throw TypeError('Capital architecture requires scene');
 plan=plan||planCapitalArchitecture(plots,profile);
 const root=new T.Group();root.name='Streamed original Capital expansion architecture';scene.add(root);
 const {placements,colliders,foundations}=plan,active=new Set();
 let current=tierName(tier),lastPlayer=null,lastCamera=null,lastHeight=0,renderer=null,plinth=null,parkPlan=null,park=null,closed=false,lastKey='',loads=0,releases=0;
 function applyFoundations(ids){
  if(!plinth)return;
  const key=ids.join(',');if(lastKey===key)return;lastKey=key;
  const o=new T.Object3D(),c=new T.Color(),n=ids.length;
  for(let i=0;i<n;i++){
   const p=foundations[ids[i]],h=p.maxY-p.minY;
   o.position.set(p.x,p.minY+h/2,p.z);o.scale.set(p.w,h,p.d);o.updateMatrix();
   plinth.setMatrixAt(i,o.matrix);plinth.setColorAt(i,c.setScalar(.82+p.tint*.17));
  }
  plinth.count=n;plinth.visible=n>0;
  if(n){plinth.instanceMatrix.clearUpdateRanges();plinth.instanceMatrix.addUpdateRange(0,n*16);plinth.instanceMatrix.needsUpdate=true;plinth.instanceColor.needsUpdate=true;}
 }
 function selectionPolicy(base,{camera,tier,context}){
  const p=context?.player||lastPlayer,b=CAPITAL_ARCH_BUDGETS[tierName(tier)],visible=new Set(camera?.isCamera?base.visible:[]);
  // 48m radial mandatory visibility covers the collision queries, including a
  // diagonal corner, before physics. No collision without a representation.
  if(p)for(let i=0;i<colliders.length;i++)if(dist(p,colliders[i])<=48)visible.add(i);
  const ids=[...visible].sort((a,b)=>a-b),detail=[];
  let triangles=0;
  if(camera?.isCamera&&p){
   const near=base.detail.map(i=>({i,d:dist(p,colliders[i])})).sort((a,b)=>a.d-b.d||a.i-b.i);
   for(const {i} of near){const cost=placements[i].appearance==='cedar-real'?CEDAR_REAL_TRIANGLES[placements[i].model]:CAPITAL_ARCH_TRIANGLES[placements[i].model];if(detail.length>=b.detail)break;if(!visible.has(i)||triangles+cost>b.triangles)continue;detail.push(i);triangles+=cost;}
  }
  active.clear();for(const i of ids)active.add(i);applyFoundations(ids);
  const high=new Set(detail);
  return {...base,cap:b.detail,visible:ids,detail,proxy:ids.filter(i=>!high.has(i))};
 }
 function initialize(){
  if(renderer||!placements.length)return;
  const geometry=new T.BoxGeometry(1,1,1),material=new T.MeshStandardMaterial({color:0xa89886,roughness:.96,metalness:0});
  plinth=new T.InstancedMesh(geometry,material,placements.length);plinth.name='Grounded original architecture foundation skirts';
  plinth.frustumCulled=false;plinth.count=0;plinth.visible=false;plinth.castShadow=false;plinth.receiveShadow=current!=='low';
  plinth.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(plinth);lastKey='';
  renderer=createCityInfill(root,placements,current==='low',{deferKits:true,load,loadTower,loadCedarReal,selectionPolicy});loads++;
  // Cedar's surveyed central park/station/civic parcels are owned by its
  // civic layout. Legacy capital park selection must never scatter extra
  // trees, shrubs or hidden trunk colliders across those reserved footprints.
  if(!parkPlan){
   const civicOwned=new Set((plots||[]).filter(p=>p.civicLandscapeOwned).map(p=>String(p.id)));
   if(civicOwned.size){const oldColliders=colliders.filter((_,i)=>!civicOwned.has(placements[i].id)),oldPlots=(plots||[]).filter(p=>!p.civicLandscapeOwned);
    const oldBounds=oldColliders.reduce((b,c)=>({minX:Math.min(b.minX,c.minX),maxX:Math.max(b.maxX,c.maxX),minZ:Math.min(b.minZ,c.minZ),maxZ:Math.max(b.maxZ,c.maxZ)}),{minX:Infinity,maxX:-Infinity,minZ:Infinity,maxZ:-Infinity});
    parkPlan=oldColliders.length?planCapitalPark({plots:oldPlots,architecture:{...plan,colliders:oldColliders,bounds:oldBounds},profile,groundAt:terrainSampler(profile)}):{sites:[],bounds:oldBounds,grassAllowed:()=>false};
   }else parkPlan=planCapitalPark({plots:plots||[],architecture:plan,profile,groundAt:terrainSampler(profile)});
  }
  if(parkPlan.sites.length)park=createCapitalPark(root,parkPlan,current);
 }
 function release(){
  if(!renderer)return;
  renderer.dispose();renderer=null;park?.dispose();park=null;
  plinth.removeFromParent();plinth.dispose();plinth.geometry.dispose();plinth.material.dispose();plinth=null;
  active.clear();lastKey='';releases++;
 }
 function prepare(p,camera=lastCamera,{heightAboveGround=null}={}){
  if(closed||!finitePoint(p))return;
  lastPlayer={x:p.x,y:p.y,z:p.z,walking:!!p.walking};lastCamera=camera||lastCamera;
  lastHeight=heightAboveGround??Math.max(0,(p.y??profile.heightAt(p.x,p.z))-profile.heightAt(p.x,p.z));
  const d=plan.nearestDistance(p);
  if(d>1140){release();return}
  if(d>880&&!renderer)return;
  initialize();
  renderer?.update(lastCamera,current,{player:lastPlayer,height:lastHeight});park?.update(lastPlayer,lastCamera,lastHeight,current);
 }
 function setTier(t){
  current=tierName(t);park?.setTier(current);if(plinth)plinth.receiveShadow=current!=='low';
  if(renderer){renderer.setTier(current);if(lastPlayer)prepare(lastPlayer,lastCamera,{heightAboveGround:lastHeight});}
 }
 function nearObstacles(x,z,r=12){
  if(!renderer||!finitePoint({x,z}))return [];
  const q={minX:x-r,maxX:x+r,minZ:z-r,maxZ:z+r};
  return [...active].map(i=>colliders[i]).filter(b=>overlap(b,q,.001)).concat(park?.nearObstacles(x,z,r)||[]);
 }
 return {root,plan,prepare,update:prepare,setTier,nearObstacles,parkGrassAllowed:(x,z)=>!!parkPlan?.grassAllowed(x,z),get parkPlan(){return parkPlan;},
  get ready(){return renderer?.ready??Promise.resolve(false);},
  get stats(){const s=renderer?.stats;return {buildings:placements.length,skipped:plan.skipped.length,active:active.size,loaded:!!renderer,loads,releases,tier:current,detail:s?.fullDetailBuildings??0,proxy:s?.proxyBuildings??0,detailTriangles:s?.activeDetailedTriangles??0,proxyTriangles:s?.activeProxyTriangles??0,foundationTriangles:active.size*12,draws:(s?.activeMeshes??0)+(active.size?1:0),matrixUpdates:s?.matrixUpdates??0,loadedKits:s?.loadedKits??[],requestedKits:s?.requestedKits??[],park:park?.stats??null}},
  dispose(){if(closed)return;closed=true;release();root.removeFromParent();}};
}
