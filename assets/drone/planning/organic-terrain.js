// Review-only organic city terrain and water. Shared world meters, no normal-site mounting.
// Pure profile functions are used by renderer, walk/drive/flight collision and placement audits.
import * as THREE from 'three';
import {createColliderQuery} from '../spatial-colliders.js';
import {createMountainReservoirFinish,createDeferredMountainReservoirFinish} from '../mountain-reservoir-visual.js';
import {MOUNTAIN_PLAY_BOUNDS,MOUNTAIN_LAKE,LAKE_RESERVOIR_SHORE,FOREST_CABIN_SITE,MOUNTAIN_ROADS,reservoirSigned,mountainLandHeight,mountainRoadHit} from './mountain-geography.js';
import {coastX,coastZ,seaSigned,NORTH_BANK,SOUTH_BANK,riverLevel,MARINA,GREENBELT,geographySpec,NORTH_SEAM_INDEX,northReachSide,inNorthReach,northRiverLevel,upperAlong,upperScope,LOWER_NORTH_BANK} from './organic-geography-v3.js';
import {grassMeshHeight} from '../grass-detail.js';
import {createNorthRenderedWater} from './north-rendered-water.js';
import {tributaryScope,tributaryDistance,tributaryLevel,TRIBUTARY_SECTIONS} from './north-tributary-geography.js';
import {createTributaryRenderedWater} from './north-tributary-water.js';
import {DAM_SECTIONS,damScope,damLocal,damLevel,damSigned,damTerrainHeight,damInletBank,isDamCrestCrossing} from './mountain-dam-geography.js';
import {createDamRenderedWater} from './mountain-dam-water.js';
const northRenderedProfiles=new WeakMap();
export const WATER_LEVELS=Object.freeze({sea:-.35,river:-.04,lake:.055});
export const RIVER_RECT=Object.freeze({minX:132.5,maxX:161.5,minZ:-134,maxZ:-46});
// A surveyed natural basin in the available Lakefront road block. 36 sampled
// radial controls keep the shore clear of the metro, roads, pad and retained
// campaign hosts. The five non-campaign infill lots reclaimed for the water
// are recorded in organic-architecture-data.json (no invisible blockers).
const lakeRadii=[21.6,24.0,24.7,25.2,22.8,19.6,18.3,19.8,18.8,16.8,15.0,14.2,14.4,15.9,18.9,23.5,26.4,26.0,25.6,25.0,23.2,22.2,21.8,18.9,16.9,15.5,18.2,21.6,21.8,21.8,22.2,24.2,24.0,23.4,22.2,21.3];
export const LAKE=Object.freeze({x:-140,z:-69,rx:27,rz:24});
export const LAKE_SHORE=Object.freeze(Array.from({length:144},(_,i)=>{
 const n=i/4,k=Math.floor(n),f=n-k,a=i*Math.PI/72;
 // Interpolated radial samples remain inside the surveyed shoreline controls.
 const r=lakeRadii[k]+(lakeRadii[(k+1)%lakeRadii.length]-lakeRadii[k])*f;
 return Object.freeze([LAKE.x+r*Math.cos(a),LAKE.z+r*Math.sin(a)]);
}));
// Existing Palm Villa 5 intersects the inherited rectangular water footprint. A real, connected bank
// foundation remedies that inherited issue WITHOUT moving the river rectangle or any authored villa.
export const PALM_QUAY=Object.freeze({minX:134.2,maxX:148.6,minZ:-53,maxZ:-38.8,top:.025});
export const SOUTH_INLET=Object.freeze([
 [151,-46],[161.5,-46],[166.4,-36],[170,-25],[168.4,-15],[164.7,-7],
 [162,-11],[160.5,-23],[157,-34],[151,-46]
]);
const BASE=-.10,TAU=Math.PI*2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth01=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const lerp=(a,b,t)=>a+(b-a)*t;
const insideRect=(x,z,r,pad=0)=>x>r.minX-pad&&x<r.maxX+pad&&z>r.minZ-pad&&z<r.maxZ+pad;
function polySigned(x,z,polygon){
 let inside=false,best=Infinity;
 for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
  const a=polygon[j],b=polygon[i],ax=a[0],az=a[1],bx=b[0],bz=b[1];
  if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)inside=!inside;
  // A segment cannot improve the minimum if either axis of its bounding
  // rectangle is farther than the current exact distance. Keep a conservative
  // rounding guard: projected endpoints may differ by a few ulps, and never
  // cull non-finite or extreme coordinates. The ray-parity test always runs.
  if(Number.isFinite(best)&&Math.abs(x)<1e6&&Math.abs(z)<1e6&&Math.abs(ax)<1e6&&Math.abs(az)<1e6&&Math.abs(bx)<1e6&&Math.abs(bz)<1e6){
   const margin=best+1e-7;
   if(x<Math.min(ax,bx)-margin||x>Math.max(ax,bx)+margin||z<Math.min(az,bz)-margin||z>Math.max(az,bz)+margin)continue;
  }
  // Same arithmetic and ordering as segmentHit; no point/segment allocations.
  const dx=bx-ax,dz=bz-az,L=dx*dx+dz*dz;
  if(L<1e-10){best=Math.min(best,Math.hypot(x-ax,z-az));continue;}
  const t=clamp(((x-ax)*dx+(z-az)*dz)/L,0,1),xx=ax+dx*t,zz=az+dz*t;
  best=Math.min(best,Math.hypot(x-xx,z-zz));
 }
 return inside?-best:best;
}
const boundsFor=poly=>({minX:Math.min(...poly.map(p=>p[0])),maxX:Math.max(...poly.map(p=>p[0])),minZ:Math.min(...poly.map(p=>p[1])),maxZ:Math.max(...poly.map(p=>p[1]))});
const northBounds=boundsFor(NORTH_BANK.polygon),southBounds=boundsFor(SOUTH_BANK.polygon),oldNorthBounds=boundsFor(LOWER_NORTH_BANK.polygon);const northDistance=(x,z)=>upperScope(x,z)?polySigned(x,z,NORTH_BANK.polygon):polyDistance(x,z,LOWER_NORTH_BANK.polygon,oldNorthBounds);
function polyDistance(x,z,poly,bounds){const d=rectSigned(x,z,bounds);return d>2?d:polySigned(x,z,poly);}
function rectSigned(x,z,r){
 const dx=Math.max(r.minX-x,x-r.maxX),dz=Math.max(r.minZ-z,z-r.maxZ);
 return Math.max(dx,dz)<0?Math.max(dx,dz):Math.hypot(Math.max(0,dx),Math.max(0,dz));
}
const lakeBounds=boundsFor(LAKE_SHORE);
// A private mesh-only sampler shares immutable geographic computations at an
// individual vertex. Public samplers keep their original uncached behavior;
// an overriding/custom profile continues using the original two-call path.
const meshSamplers=new WeakMap();
const atSea=(x,z,m)=>m?(m.sea??=seaSigned(x,z)):seaSigned(x,z);
const atLake=(x,z,m)=>m?(m.lake??=lakeSigned(x,z)):lakeSigned(x,z);
const atReservoir=(x,z,m)=>m?(m.reservoir??=reservoirSigned(x,z)):reservoirSigned(x,z);
const atMountainRoad=(x,z,m)=>m?(m.mountainRoad===undefined?(m.mountainRoad=mountainRoadHit(x,z)):m.mountainRoad):mountainRoadHit(x,z);
const atRoads=(index,x,z,m)=>m?(m.hits??=index.hits(x,z)):index.hits(x,z);
export function lakeSigned(x,z){
 // Near the basin use exact signed distance to the same triangulated shore.
 // Far away, a conservative AABB distance safely avoids unnecessary sampling
 // in the much larger city (all proximity queries use <12m buffers).
 const d=rectSigned(x,z,lakeBounds);
 return d>12?d:polySigned(x,z,LAKE_SHORE);
}
function roadWidth(r,i,t){
 return Array.isArray(r.widthSamples)&&r.widthSamples.length===r.path.points.length?lerp(r.widthSamples[i-1],r.widthSamples[i],t):r.width||8;
}
// The old eastern/southern ring runs across steep greenbelt hills. Keep the
// new northern woodland access / reservoir shoulder on its authored profile.
const oldHillHighway=r=>!r.rural&&(r.grade||r.kind==='expressway')&&/^(?:ring-(?:east|northeast-east|northeast-west|southeast-east|southeast-south|south)$|east-access-(?:north|south)$|south-access-east$)/.test(r.id);
const MAX_HIGHWAY_SHOULDER=52;
function buildSpatialRoads(roads,walks=[],size=20){
 const map=new Map(),wideMap=new Map(),all=[],key=(i,j)=>i+':'+j;
 for(const r of [...roads,...walks]){
  const points=r.path?.points;if(!points||points.length<2)continue;
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i];if(Math.hypot(a.x-b.x,a.z-b.z)<1e-9)continue;
   const maxW=Math.max(roadWidth(r,i,0),roadWidth(r,i,1)),seg={r,a,b,i,maxW,oldHillCut:!r.rural&&(oldHillHighway(r)||((Math.max(a.x,b.x)>155&&Math.max(a.z,b.z)>-250)||Math.max(a.x,b.x)>30&&Math.max(a.z,b.z)>115))};
   all.push(seg);
   const pad=maxW/2+12;
   for(let u=Math.floor((Math.min(a.x,b.x)-pad)/size);u<=Math.floor((Math.max(a.x,b.x)+pad)/size);u++)
   for(let v=Math.floor((Math.min(a.z,b.z)-pad)/size);v<=Math.floor((Math.max(a.z,b.z)+pad)/size);v++){
    const k=key(u,v),list=map.get(k)||[];list.push(seg);map.set(k,list);
   }
   if(seg.oldHillCut){
    const wide=maxW/2+MAX_HIGHWAY_SHOULDER+1;
    for(let u=Math.floor((Math.min(a.x,b.x)-wide)/size);u<=Math.floor((Math.max(a.x,b.x)+wide)/size);u++)
    for(let v=Math.floor((Math.min(a.z,b.z)-wide)/size);v<=Math.floor((Math.max(a.z,b.z)+wide)/size);v++){
     const k=key(u,v),list=wideMap.get(k)||[];list.push(seg);wideMap.set(k,list);
    }
   }
  }
 }
 const query=(x,z,grid,maxEdge)=>{const list=grid.get(key(Math.floor(x/size),Math.floor(z/size)))||[],out=[];
  for(const q of list){
   // Keep the exact projection and hypot ordering. Allocate the hit only
   // after the width guard; callers still receive the original fields.
   const a=q.a,b=q.b,dx=b.x-a.x,dz=b.z-a.z,L=dx*dx+dz*dz;
   const t=L<1e-10?0:clamp(((x-a.x)*dx+(z-a.z)*dz)/L,0,1);
   const xx=L<1e-10?a.x:a.x+dx*t,zz=L<1e-10?a.z:a.z+dz*t,d=Math.hypot(x-xx,z-zz),width=roadWidth(q.r,q.i,t);
   if(d>width/2+maxEdge)continue;
   const y=lerp(a.y??.058,b.y??.058,t);
   out.push({d,t,x:xx,z:zz,id:q.r.id,r:q.r,width,y,edge:d-width/2,graded:!!q.r.grade,oldHillCut:q.oldHillCut});
  }return out;
 };
 // The wider lookup is used for ground sampling only. Batch candidate
 // evaluation into one tight loop without allocating a hit object for every
 // overlapping road segment on every terrain vertex.
 function highlandCutAt(x,z,base,highPad){
  let capped=base;
  const list=wideMap.get(key(Math.floor(x/size),Math.floor(z/size)))||[];
  const padBlend=smooth01(highPad/5);
  for(const q of list){
   const dx=q.b.x-q.a.x,dz=q.b.z-q.a.z,nn=dx*dx+dz*dz;
   const t=clamp(((x-q.a.x)*dx+(z-q.a.z)*dz)/nn,0,1);
   const y=lerp(q.a.y??.058,q.b.y??.058,t);
   let cap=y-.12;if(y>4.5&&q.r.grade)cap=Math.min(.5,y-4.5);else if(y>.5&&q.r.grade)cap=Math.min(BASE,y-.12);
   const relief=Math.max(0,base-cap);if(relief===0)continue;
   const shoulder=Math.min(MAX_HIGHWAY_SHOULDER,7.5+relief*1.95),xx=x-q.a.x-t*dx,zz=z-q.a.z-t*dz,r2=xx*xx+zz*zz;
   const halfW=roadWidth(q.r,q.i,t)/2;if(r2>=(halfW+shoulder)**2)continue;
   const edge=Math.sqrt(r2)-halfW;
   const widened=1-smooth01((edge-2.5)/(shoulder-2.5)),legacy=1-smooth01((edge-2.5)/5);
   // Do not undermine raised building pads outside the exact road
   // footprint. Fade only the added cut at their surveyed boundaries.
   const influence=lerp(legacy,widened,padBlend);
   capped=Math.min(capped,lerp(base,cap,influence));
  }
  return capped;
 }
 return{all,hits:(x,z)=>query(x,z,map,12),highlandCutAt};
}
const defaults=[
 {minX:-50,maxX:50,minZ:-208,maxZ:-83}, // Old Bazaar
 {minX:37,maxX:190,minZ:-142,maxZ:-38}, // Downtown original geometry
 {minX:99,maxX:155,minZ:-54,maxZ:-4}, // Palm Avenue exact authored footprint and grounds
 {minX:-37,maxX:37,minZ:-32,maxZ:40} // central civic square
];
function hill(x,z,cx,cz,rx,rz,h){
 const u=((x-cx)/rx)**2+((z-cz)/rz)**2;
 return h*Math.exp(-u*2.1)*(1-smooth01((u-.92)/1.25));
}
function naturalLand(x,z){
 // Original reference topography: SE greenbelt/hills inside the road arc; rolling far eastern and northern ridges.
 const far=smooth01((Math.max(Math.abs(x),Math.abs(z))-165)/125);
 const ripples=far*(1.2*Math.sin(x*.042+z*.016)+.85*Math.cos(z*.056-x*.023))*.35;
 return BASE+ripples+hill(x,z,145,197,74,55,19)+hill(x,z,204,205,48,43,12)
 +hill(x,z,90,208,57,68,8)+hill(x,z,318,122,94,126,25)+hill(x,z,315,-180,99,141,23)
 +hill(x,z,38,-325,170,67,13)+hill(x,z,-53,322,145,80,7);
}
/**
 * Make a pure, deterministic terrain sampler. Input roads is the same exported plan used for pavement.
 * The optional frozen plot bounds (min/max X/Z, y) are retained grade; no water mask is silently moved.
 * Ground road/rail graph revisions can be re-audited before committing a river extension.
 */
export function createOrganicTerrainProfile(plan,{plots=[],protectedBounds=[],quay=true,allowInlet=true,forceInlet=false,indexedFlatten=true}={}){
 if(!plan||!Array.isArray(plan.roads))throw new Error('organic terrain requires actual plan.roads');
 // The exact immutable urban graph still fingerprints the cached NPC lanes.
 // New rural roads are physical walk/drive surfaces, not added AI lanes.
 const mountain=plan.status==='v3_actual_planning_review';
 const roads=mountain?[...plan.roads,...MOUNTAIN_ROADS]:plan.roads,walks=plan.pedestrianLinks||[],index=buildSpatialRoads(roads,walks);
 const playableBounds=mountain?MOUNTAIN_PLAY_BOUNDS:plan.bounds;
 // The reference coastline is a fixed world constraint, NOT changed to fit roads.
 // The graph planner must reroute the EPR to respect these banks, or explicitly grade a bridge.
 const leftmost=Math.min(...index.all.flatMap(s=>[s.a.x-s.maxW/2,s.b.x-s.maxW/2]),plan.bounds?.minX??-232);
 const coastOrigin=-263;
 const flatten=[...defaults,...protectedBounds,...plots.map(l=>l.bounds||l)].filter(b=>[b.minX,b.maxX,b.minZ,b.maxZ].every(Number.isFinite));
 // These retained model plots are immutable survey inputs. The exact old
 // ordered sequential blend is preserved; we only reject pads more than
 // 5m from the query before calculating the existing signed distance.
 const flattenIndex=indexedFlatten?createColliderQuery({cell:16}):null;flattenIndex?.sync(flatten);
 const flattenNear=(x,z)=>flattenIndex?flattenIndex.near(x,z,5):flatten;
 const inlet=allowInlet; // V3 means full connected river, not V2 short optional inlet
 const plotInletConflicts=plots.filter(l=>{const b=l.bounds||l;return Number.isFinite(b.minX)&&(polygonBoxConflict(NORTH_BANK.polygon,b,northBounds)||polygonBoxConflict(SOUTH_BANK.polygon,b,southBounds));}).map(l=>l.id||'unnamed plot');
 function riverSigned(x,z){
  let d=rectSigned(x,z,RIVER_RECT);
  if(inlet){d=Math.min(d,northDistance(x,z),polyDistance(x,z,SOUTH_BANK.polygon,southBounds));if(tributaryScope(x,z,16)){const t=tributaryDistance(x,z);if(t<16)d=Math.min(d,t);}}
  if(quay)d=Math.max(d,-rectSigned(x,z,PALM_QUAY));
  return d;
 }
 const atRiver=(x,z,m)=>m?(m.river??=riverSigned(x,z)):riverSigned(x,z);
 function waterAtSample(x,z,radius,m,skipDam=false){
  if(atSea(x,z,m)<radius)return{kind:'sea',level:WATER_LEVELS.sea};
  if(mountain&&z<-350&&atReservoir(x,z,m)<radius)return{kind:'lake',level:MOUNTAIN_LAKE.level,region:'mountain-reservoir'};
  if(mountain&&!skipDam&&damScope(x,z,radius)&&damSigned(x,z)<=radius){const [s]=damLocal(x,z);return{kind:s>=67.5?'sea':'river',level:damLevel(s),region:'mountain-dam-outlet'};}
  if(atLake(x,z,m)<radius)return{kind:'lake',level:WATER_LEVELS.lake};
  if(inlet&&tributaryScope(x,z,radius)&&tributaryDistance(x,z)<=radius+1e-8)return{kind:'river',level:tributaryLevel(x)};
  if(atRiver(x,z,m)<=radius+1e-8)return{kind:'river',level:northRiverLevel(x,z)};
  return null;
 }
 function waterAt(x,z,radius=0){
  const w=waterAtSample(x,z,radius,null),r=northRenderedProfiles.get(profile);
  if(r?.dam&&damScope(x,z,radius)){const [s]=damLocal(x,z),h=r.heightAt(x,z);if(w?.region==='mountain-reservoir'&&(radius>0||h<MOUNTAIN_LAKE.level-1e-5))return w;if(r.dam.wetAt(x,z,Math.max(0,radius)))return{kind:'river',level:damLevel(s),region:'mountain-dam-outlet'};if(h<WATER_LEVELS.sea-1e-5)return{kind:'sea',level:WATER_LEVELS.sea,region:'mountain-dam-outlet'};if(w?.region==='mountain-dam-outlet'||w?.region==='mountain-reservoir'||w?.kind==='sea')return radius>0&&w?.kind==='sea'?w:null;}
  if(!r||!inlet||!inNorthReach(x,z,Math.max(0,radius))&&!tributaryScope(x,z,Math.max(0,radius)))return w;
  if(w&&w.kind!=='river')return w;
  if(r.tributary?.wetAt(x,z,Math.max(0,radius)))return {kind:'river',level:tributaryLevel(x)};
  if(r.wetAt(x,z,Math.max(0,radius)))return {kind:'river',level:northRiverLevel(x,z)};
  if(inNorthReach(x,z,Math.max(0,radius))&&northReachSide(x,z)<=Math.max(0,radius)+.0001&&w?.kind==='river')return w;
  return null;
 }
 function dryHeight(x,z,m){
  let h=naturalLand(x,z);
  if(mountain&&z<-273)h=mountainLandHeight(x,z,h);
  // Near the coast, blend smoothly from the offshore water level to flat promenade land.
  const shore=atSea(x,z,m);
  if(z>=-273&&x>80&&h>BASE+.35){
   // The southeast high shore used to jump from BASE to its 12m natural
   // bank at the hard 9m cutoff. Match the actual terrain at the end of the
   // adaptive shore, not a constant inland height.
   const extent=Math.min(44,9+(h-BASE)*2.2);
   if(shore<extent)h=lerp(WATER_LEVELS.sea,h,smooth01(shore/extent));
  }else if(shore<9)h=lerp(WATER_LEVELS.sea,BASE,smooth01(shore/9));
  if(quay&&insideRect(x,z,PALM_QUAY))return PALM_QUAY.top;
  // Fit known authored model grounds and actual new footprints; pads remain where existing site expects them.
  let highPad=Infinity;
  for(const b of flattenNear(x,z)){const d=Math.max(0,rectSigned(x,z,b));if(d<5){const top=b.y??BASE;h=lerp(h,top,1-smooth01(d/5));if(top>.35)highPad=Math.min(highPad,d);}}
  for(const p of plan.anchors||[]){const d=Math.hypot(x-p.x,z-p.z);if(d<24)h=lerp(h,BASE,1-smooth01((d-7)/17));}
  if(mountain){
   // Flatten exact cabin site for the separate walkable cabin, fading onto
   // surrounding dry bank. Do not put a fabricated platform on the reservoir.
   const d=Math.max(0,rectSigned(x,z,FOREST_CABIN_SITE));if(d<5)h=lerp(h,FOREST_CABIN_SITE.y,1-smooth01(d/5));
   // Road cut/fill follows its authored source height. Gateway passes beneath
   // the existing highway instead of raising terrain to the overhead deck.
   const q=atMountainRoad(x,z,m);
   if(q){
    // Feather the actual road cut/fill into its hillside rather than leaving
    // the steep, angular earth wall of a narrow cut. Variable width follows
    // the amount of local relief; preserve the exact paved grade/shoulder.
    // Outside the city alone, blend the widened bank back to the natural
    // reservoir level near the water and keep the occupied cabin pad flat.
    const rural=z<-273, relief=Math.abs(h-(q.y-.18));
    const shoulder=rural?Math.min(37,Math.max(15,relief*1.65+6)):6.5;
    if(q.edge<shoulder){
     let fade=1-smooth01((q.edge-2.4)/(shoulder-2.4));
     if(rural&&q.edge>2.4){
      const shoreFade=smooth01(Math.max(0,atReservoir(x,z,m))/7);
      const cabinFade=smooth01(Math.max(0,rectSigned(x,z,FOREST_CABIN_SITE))/5);
      fade*=lerp(1,shoreFade*cabinFade,smooth01((q.edge-2.4)/3));
     }
     h=lerp(h,q.y-.18,fade);
    }
   }
  }
  // Raised, gently sloping natural shore. Keep the lake water surface above
  // shallow submerged ground and below the adjacent dry bank; fade back to
  // the original grade before reaching neighbouring roads or structures.
  const lakeDistance=atLake(x,z,m);
  if(lakeDistance>=0&&lakeDistance<3)h=lerp(h,WATER_LEVELS.lake+.18,1-smooth01(lakeDistance/3));
  // Never raise terrain up to high bridges. Their underpass clearance remains real.
  // Ground grades retain the actual pavement plane; use a 4m blending shoulder outside the full width.
  for(const hit of atRoads(index,x,z,m)){
   if(z>=-273&&hit.oldHillCut)continue;
   const buffer=hit.r.kind==='walk'?.5:2.5;
   const t=1-smooth01((hit.edge-buffer)/5);if(t<=0)continue;
   let cap=hit.y-.12;
   if(hit.y>4.5&&hit.graded)cap=Math.min(0.5,hit.y-4.5);
   else if(hit.y>.5&&hit.graded)cap=Math.min(BASE,hit.y-.12);
   if(h>cap)h=lerp(h,cap,t);
  }
  // A high-relief cut is a single continuous envelope, NOT a chain of
  // cumulative lerps over neighboring road segments. Previously every 1m
  // source segment repeated the taper, collapsing the verge into an almost
  // vertical wall. Set a wider fade proportional to the cut height; the
  // actual road grade and 4.5m bridge-clearance cap remain exact. All
  // independent caps are combined from the same unmodified terrain height.
  if(z>=-273)h=index.highlandCutAt(x,z,h,highPad);
  // The shared ocean mesh lies underneath all land. Any nominal dry terrain
  // lower than its surface would reveal fake inland ponds. Keep dry terrain
  // above the actual sea plane, without changing the signed water mask.
  if(inlet&&inNorthReach(x,z,14)){
   const rd=northDistance(x,z);
   if(rd>=0&&rd<14){
    const wetBank=northRiverLevel(x,z)+(upperAlong(x,z)>0?.55:.12),along=smooth01((northReachSide(x,z)+14)/14);
    h=lerp(h,lerp(wetBank,h,smooth01(rd/14)),along);
   }
  }
  if(inlet&&tributaryScope(x,z,16)){
   const rd=tributaryDistance(x,z);if(rd>=0&&rd<16){
    // A natural dry rock wall at the steep grade break has to stay
    // above the neighboring uphill water level, including coarse triangle interpolation.
    const bank=tributaryLevel(x)+.30+(x>284&&x<306?Math.max(0,tributaryLevel(x-4)-tributaryLevel(x))+.10:0),shaped=Math.max(bank,lerp(bank,h,smooth01(rd/12)));
    h=lerp(shaped,h,smooth01((rd-9)/7));
   }
  }
  return Math.max(h,WATER_LEVELS.sea+.035);
 }
 function heightAtSample(x,z,m,skipDam=false){
  if(quay&&insideRect(x,z,PALM_QUAY))return PALM_QUAY.top;
  const w=m?m.water:waterAtSample(x,z,0,null,skipDam);
  if(mountain&&!skipDam&&damScope(x,z)&&w?.region!=='mountain-reservoir'&&!(w?.kind==='sea'&&w.region!=='mountain-dam-outlet'))return damInletBank(x,z,damTerrainHeight(x,z,dryHeight(x,z,m)));
  if(!w)return dryHeight(x,z,m);
  if(w.kind==='sea'){const d=-atSea(x,z,m),channel=-atRiver(x,z,m);return WATER_LEVELS.sea-.09-Math.max(5*smooth01(d/40),2.2*smooth01(channel/6));}
  if(w.region==='mountain-reservoir'){const d=-atReservoir(x,z,m),h=w.level-.14-7.20*smooth01(d/15);return skipDam?h:damInletBank(x,z,h);}
  let d=w.kind==='lake'?-atLake(x,z,m):-atRiver(x,z,m);
  // Internal seams joining authored Downtown river to the new channel are NOT shallows or dams.
  if(w.kind==='river'&&Math.abs(z-RIVER_RECT.minZ)<2&&x>=RIVER_RECT.minX&&x<=RIVER_RECT.maxX)d=Math.max(d,(1-smooth01(Math.abs(z-RIVER_RECT.minZ)/2))*Math.min(x-RIVER_RECT.minX,RIVER_RECT.maxX-x));
  if(w.kind==='river'&&Math.abs(z-RIVER_RECT.maxZ)<2&&x>PALM_QUAY.maxX&&x<=RIVER_RECT.maxX)d=Math.max(d,(1-smooth01(Math.abs(z-RIVER_RECT.maxZ)/2))*Math.min(x-PALM_QUAY.maxX,RIVER_RECT.maxX-x));
  return w.level-.09-2.20*smooth01(d/6);
 }
 function heightAt(x,z){
  const r=northRenderedProfiles.get(profile);
  if(r&&inlet&&(inNorthReach(x,z)||tributaryScope(x,z,16)||damScope(x,z))){const y=r.heightAt(x,z);if(Number.isFinite(y))return y;}
  return heightAtSample(x,z,null);
 }
 function roadAt(x,z,{priorY=null,radius=.34,allowWalk=true}={}){
  const water=waterAt(x,z,radius),hits=index.hits(x,z).filter(h=>h.edge<=-.08&&(!allowWalk?h.r.kind!=='walk':true));
  const allowed=hits.filter(h=>!water||(h.graded&&h.y>=water.level+.19)||isDamCrestCrossing(h.id,x,z,h.y,water));
  if(!allowed.length)return null;
  const prior=priorY===null?heightAt(x,z):priorY;
  allowed.sort((a,b)=>Math.abs(a.y-prior)-Math.abs(b.y-prior)||a.d-b.d);
  const h=allowed[0];if(Math.abs(h.y-prior)>.75&&priorY!==null)return null;
  return{y:h.y,kind:h.r.kind==='walk'?'walk path':water?'bridge':h.y>1.5&&h.graded?'raised road':'road',route:h.id};
 }
 function surfaceAt(x,z,{priorY=null,radius=.34,vehicle=false}={}){
  const water=waterAt(x,z,radius);
  // Without a previous physical elevation, spawn on land; never snap a walker to an overhead road.
  if(!vehicle){for(const pier of MARINA.piers){const z0=pier[0].z,shore=coastX(z0),deck=WATER_LEVELS.sea+.43;if(Math.abs(z-z0)<1.05-radius&&x>shore-11+radius&&x<shore+2-radius&&(priorY===null?!water:Math.abs(priorY-deck)<.55))return{y:deck,kind:"marina pier"};}}
  if(priorY===null&&water)return null;
  const road=roadAt(x,z,{priorY:priorY??heightAt(x,z),radius,allowWalk:!vehicle});if(road)return road;
  if(waterAt(x,z,radius)||vehicle)return null;
  if(x<(playableBounds?.minX??-232)-30||x>(playableBounds?.maxX??232)+30||z<(playableBounds?.minZ??-252)-30||z>(playableBounds?.maxZ??232)+30)return null;
  return{y:heightAt(x,z),kind:quay&&insideRect(x,z,PALM_QUAY)?'quay':'ground'};
 }
 // Match terrain colour/shoulder masks; callers already resolve actual road
 // triangles first, so a painted gravel verge never becomes a drivable deck.
 // The broad feather is a material transition, not an extra road.
 function groundMaterialAt(x,z){
  if(waterAt(x,z))return null;
  const shore=lakeSigned(x,z);
  if((shore>=0&&shore<1.65)||seaSigned(x,z)<12)return 'sand';
  if(quay&&insideRect(x,z,PALM_QUAY))return 'paving';
  if(index.hits(x,z).some(q=>q.edge<3.2&&(q.y<1||(q.r.rural&&z>=-273))))return 'gravel';
  if(mountain&&z<-273){
   if(reservoirSigned(x,z)<2.2||(mountainRoadHit(x,z)?.edge??Infinity)<1.97)return 'gravel';
  }
  return 'grass';
 }
 function placeFlight(s,minClearance=2.6){const floor=Math.max(heightAt(s.x,s.z),waterAt(s.x,s.z)?.level??-Infinity)+minClearance;return{...s,y:Math.max(s.y,floor),height:Math.max(s.height??s.y,floor)};}
 const profile={heightAt,waterAt,forestWaterAt:(x,z,r=0)=>waterAtSample(x,z,r,null,true),forestHeightAt:(x,z)=>heightAtSample(x,z,null,true),damForestBlocked:p=>damScope(p.x,p.z,p.radius+1),roadAt,surfaceAt,groundMaterialAt,placeFlight,coastX,coastZ,seaSigned,riverSigned,lakeSigned,reservoirSigned,mountain,playableBounds,naturalHeightAt:(x,z)=>mountain?mountainLandHeight(x,z,naturalLand(x,z)):naturalLand(x,z),quay,inlet,
  cfg:{bounds:plan.bounds,coastOrigin,waterLevels:WATER_LEVELS,quay,inlet,geography:inlet?{...geographySpec,northTributary:TRIBUTARY_SECTIONS,mountainDam:DAM_SECTIONS}:geographySpec},diagnostics:{plotInletConflicts,leftmost,forced:forceInlet,inlet,roadSegments:index.all.length},_roadIndex:index};
 const hits=index.hits;
 meshSamplers.set(profile,{compatible:()=>profile.heightAt===heightAt&&profile.waterAt===waterAt&&profile.seaSigned===seaSigned&&profile._roadIndex===index&&index.hits===hits,
  sample(x,z){
   // Nothing is retained after this vertex. No shared mutable return object,
   // no rounded coordinates, and no cache across profiles or mesh builds.
   const m={};m.water=waterAtSample(x,z,0,m);
   const y=heightAtSample(x,z,m);
   return{y,c:colorAt(profile,x,z,y,m)};
  }});
 return profile;
}
function polygonBoxConflict(poly,b,limits){
 // Every original corner, centre, polygon vertex and line-sample check is
 // false if the two boxes are disjoint by more than the same .3m allowance.
 // Keep conservative slack for floating projections and handle malformed
 // or exotic coordinates with the original exact tests.
 const pad=.3+1e-7;
 if(limits&&b.minX<=b.maxX&&b.minZ<=b.maxZ&&[b.minX,b.minZ,b.maxX,b.maxZ].every(v=>Number.isFinite(v)&&Math.abs(v)<1e6)&&
  (b.maxX<limits.minX-pad||b.minX>limits.maxX+pad||b.maxZ<limits.minZ-pad||b.minZ>limits.maxZ+pad))return false;
 const pts=[[b.minX,b.minZ],[b.maxX,b.minZ],[b.maxX,b.maxZ],[b.minX,b.maxZ],[(b.minX+b.maxX)/2,(b.minZ+b.maxZ)/2]];
 if(pts.some(([x,z])=>polySigned(x,z,poly)<.30))return true;
 if(poly.some(([x,z])=>insideRect(x,z,b,.3)))return true;
 for(let i=1;i<poly.length;i++){const a=poly[i-1],c=poly[i],n=Math.max(1,Math.ceil(Math.hypot(c[0]-a[0],c[1]-a[1])/.2));for(let j=0;j<=n;j++){if(insideRect(lerp(a[0],c[0],j/n),lerp(a[1],c[1],j/n),b,.3))return true;}}
 return false;
}
function auditInlet(index,poly){
 let conflicts=new Set();
 for(const q of index.all){
  const n=Math.max(1,Math.ceil(Math.hypot(q.b.x-q.a.x,q.b.z-q.a.z)/.35));
  for(let j=0;j<=n;j++){const t=j/n,x=lerp(q.a.x,q.b.x,t),z=lerp(q.a.z,q.b.z,t),y=lerp(q.a.y??.058,q.b.y??.058,t),w=roadWidth(q.r,q.i,t)/2;
   // Include solid corridor half-width plus sidewalk clearance. Verified grade-separated spans safe.
   if(polySigned(x,z,poly)<w+1.25&&(!q.r.grade||y<WATER_LEVELS.river+.19))conflicts.add(q.r.id);
  }
 }return [...conflicts];
}
/** Audit actual road samples across the width, including sharp joins; distinguish legal elevated crossings. */
export function auditOrganicTerrain(profile,{step=.5}={}){
 const wetGround=[],bridges=new Map(),minShore={distance:Infinity},heightIntersections=[],wetRoadCounts={},terrainRoadCounts={};
 for(const q of profile._roadIndex.all){
  const len=Math.hypot(q.b.x-q.a.x,q.b.z-q.a.z),n=Math.max(1,Math.ceil(len/step)),nx=(q.b.z-q.a.z)/len,nz=-(q.b.x-q.a.x)/len;
  for(let i=0;i<=n;i++){
   const t=i/n,cx=lerp(q.a.x,q.b.x,t),cz=lerp(q.a.z,q.b.z,t),y=lerp(q.a.y??.058,q.b.y??.058,t),half=roadWidth(q.r,q.i,t)/2;
   for(const m of [-1,-.75,-.5,-.25,0,.25,.5,.75,1]){
    const x=cx+nx*half*m,z=cz+nz*half*m,w=profile.waterAt(x,z);
    const shore=profile.seaSigned(x,z);if(shore<minShore.distance)Object.assign(minShore,{distance:shore,road:q.r.id,x,z});
    if(w){if((!q.r.grade||y<w.level+.19)&&!isDamCrestCrossing(q.r.id,x,z,y,w)){wetRoadCounts[q.r.id]=(wetRoadCounts[q.r.id]||0)+1;if(wetGround.length<100)wetGround.push({road:q.r.id,water:w.kind,x,z,y,wlevel:w.level});}
     else{const b=bridges.get(q.r.id)||{road:q.r.id,water:w.kind,minClearance:Infinity,samples:0};b.samples++;b.minClearance=Math.min(b.minClearance,y-w.level);bridges.set(q.r.id,b);}
    }
    if(profile.heightAt(x,z)>y-.025){terrainRoadCounts[q.r.id]=(terrainRoadCounts[q.r.id]||0)+1;if(heightIntersections.length<100)heightIntersections.push({road:q.r.id,x,z,y,terrain:profile.heightAt(x,z)});}
   }
  }
 }
 return{wetGround,wetRoadCounts,bridges:[...bridges.values()],minShore,heightIntersections,terrainRoadCounts};
}
function axis(min,max,innerMin,innerMax,step){
 const a=[min];for(let x=min;x<innerMin-1e-5;){x=Math.min(innerMin,x+Math.max(step,12));a.push(x);}
 for(let x=innerMin;x<innerMax-1e-5;){x=Math.min(innerMax,x+step);a.push(x);}
 for(let x=innerMax;x<max-1e-5;){x=Math.min(max,x+Math.max(10,step));a.push(x);}
 return [...new Set(a)].sort((x,y)=>x-y);
}
function colorAt(profile,x,z,y,m=null){
 const w=m?m.water:profile.waterAt(x,z);if(w){
  if(w.region==='mountain-reservoir'){const d=-atReservoir(x,z,m);return new THREE.Color('#91a79b').lerp(new THREE.Color('#527e73'),smooth01(d/8));}
  if(w.kind==='lake'){const d=-atLake(x,z,m);return new THREE.Color('#a6ae88').lerp(new THREE.Color('#748f79'),smooth01(d/5));}
  return new THREE.Color(w.kind==='sea'?'#b9a278':'#7b9a88');
 }
 const shore=atLake(x,z,m);if(shore>=0&&shore<3.3){
  return new THREE.Color('#b9ab82').lerp(new THREE.Color('#879667'),smooth01(shore/3.3));
 }
 if((m?atSea(x,z,m):profile.seaSigned(x,z))<12)return new THREE.Color('#d3bd91');
 if(profile.quay&&insideRect(x,z,PALM_QUAY))return new THREE.Color('#b2a38f');
 const road=atRoads(profile._roadIndex,x,z,m).some(q=>q.edge<3.2&&(q.y<1||(q.r.rural&&z>=-273)));
 if(road)return new THREE.Color('#a5a28b');
 if(profile.mountain&&z<-273){
  const d=atReservoir(x,z,m),forest=.5+.5*Math.sin(x*.097+z*.065)*Math.cos(z*.104-x*.071),mottle=.5+.5*Math.sin(x*.38+z*.19)*Math.cos(x*.14-z*.31);
  if(d<4)return new THREE.Color('#a9ad96').lerp(new THREE.Color('#708c64'),smooth01(d/4));
  const c=new THREE.Color('#789665').lerp(new THREE.Color('#42694b'),forest*.68).lerp(new THREE.Color('#8a9c82'),smooth01((y-36)/24)*.49);
  const edge=atMountainRoad(x,z,m)?.edge??Infinity;
  // Gravel at the asphalt edge fades into dry grasses/forest litter, not
  // a second perfectly hard-edged ribbon beyond the paved mesh.
  const verge=1-smooth01((edge-.22)/3.5);
  return c.lerp(new THREE.Color('#a3a38b'),verge*.83).multiplyScalar(.93+.11*mottle);
 }
 const green=smooth01((y-.2)/12),n=.5+.5*Math.sin(x*.33+z*.05)*Math.sin(z*.27-x*.023);
 // Several naturally blended land tones, not a solid green sheet. Preserve the
 // authored coast, quay and road shoulders handled above. Low retains this same ground colour.
 const patch=.5+.5*Math.sin(x*.105+z*.08)*Math.cos(z*.17-x*.033),
  c=new THREE.Color('#a6a977').lerp(new THREE.Color('#7e925a'),patch*.82).lerp(new THREE.Color('#64784e'),green*.78);
 c.multiplyScalar(.89+.18*n);return c;
}
function horizontalPolygon(points,y){
 const shape=new THREE.Shape();for(let i=0;i<points.length;i++){const [x,z]=points[i];if(i)shape.lineTo(x,-z);else shape.moveTo(x,-z);}
 const g=new THREE.ShapeGeometry(shape);g.rotateX(-Math.PI/2);g.translate(0,y,0);g.computeVertexNormals();return g;
}
function channelGeometry(bank){
 const pos=[],uv=[],ind=[];
 for(let i=0;i<bank.left.length;i++){
  for(const [x,z] of [bank.left[i],bank.right[i]]){pos.push(x,riverLevel(z)-.012,z);uv.push(x*.12,z*.12);}
  if(i===0)continue;
  const a=(i-1)*2,b=a+1,c=i*2,d=c+1;
  const X=j=>pos[j*3],Z=j=>pos[j*3+2];
  const tri=(u,v,w)=>{const positive=(Z(v)-Z(u))*(X(w)-X(u))-(X(v)-X(u))*(Z(w)-Z(u))>0;if(positive)ind.push(u,v,w);else ind.push(u,w,v);};
  tri(a,b,c);tri(b,d,c);
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ind);g.computeVertexNormals();return g;
}
/**
 * Render geometry. Replace old continuousGround + ocean + lake; keep Downtown's authored river water
 * unless includeRetainedRiverSurface:true for standalone prototyping. Ocean material may be inherited;
 * assets/textures created by caller are not disposed here. Terrain near city uses fine grid; afar LOD
 * is a coarser grid connected at the same vertices (no floating platform and no seam).
 */
export function createOrganicTerrain(scene,plan,{profile=createOrganicTerrainProfile(plan),lite=false,groundTexture=null,waterMaterial=null,includeRetainedRiverSurface=false,reservoirVisuals=true,lazyReservoir=false}={}){
 const root=new THREE.Group();root.name='AIR organic natural geography';scene.add(root);const owned=new Set(),materials=new Set();
 const step=lite?4:2.5,max=840,b=plan.bounds||{minX:-232,maxX:232,minZ:-252,maxZ:232};
 const gridX=axis(-max,max,Math.min(-300,b.minX-48),Math.max(355,b.maxX+57),step),baseZ=axis(-max,max,Math.min(-350,b.minZ-48),Math.max(310,b.maxZ+55),step);
 // Only northern rows receive moderate added samples (6m Low, 4m High),
 // plus the existing seam-safe local adaptive triangles on lake/road edges.
 // Preserve every original city grid coordinate.
 const gridZ=baseZ.slice();
 if(profile.mountain)for(let i=1;i<baseZ.length;i++)if(baseZ[i]>=-601&&baseZ[i-1]<-348){
  const n=Math.ceil((baseZ[i]-baseZ[i-1])/(lite?6:4));for(let j=1;j<n;j++)gridZ.push(lerp(baseZ[i-1],baseZ[i],j/n));
 }
 // Ensure exact water edges and quay top appear at the authored coordinates in all quality levels.
 // Retain the base rectangular grid so distant terrain, road grade, grass
 // and existing camera sampling are unchanged. Refine only cells touching
 // the curved basin. Shared edge midpoints and transition-fan triangles
 // prevent cracks; the tiny adaptive patch avoids full-width grid expansion.
 const xs=[...new Set(gridX.concat([RIVER_RECT.minX,RIVER_RECT.maxX,PALM_QUAY.minX,PALM_QUAY.maxX,-160,-120]))].sort((a,b)=>a-b);
 const zs=[...new Set(gridZ.concat([RIVER_RECT.minZ,RIVER_RECT.maxZ,PALM_QUAY.minZ,PALM_QUAY.maxZ,-83,-55]))].sort((a,b)=>a-b);
 const pos=[],uv=[],color=[],ind=[],nx=xs.length,nz=zs.length,refine=new Set(),patchTriangles=new Map();
 const nativeSampler=meshSamplers.get(profile),meshSample=nativeSampler?.compatible()?nativeSampler.sample:null;
 const addGroundVertex=(x,z)=>{const sample=meshSample?meshSample(x,z):null,y=sample?sample.y:profile.heightAt(x,z),c=sample?sample.c:colorAt(profile,x,z,y),i=pos.length/3;pos.push(x,y,z);uv.push((x+max)/40,(z+max)/40);color.push(c.r,c.g,c.b);return i;};
 for(const z of zs)for(const x of xs)addGroundVertex(x,z);
 const cell=(i,j)=>j*nx+i,northBounds=boundsFor(NORTH_BANK.polygon);
 for(let iz=0;iz<nz-1;iz++)for(let ix=0;ix<nx-1;ix++){
  const x=(xs[ix]+xs[ix+1])/2,z=(zs[iz]+zs[iz+1])/2,r=Math.hypot(xs[ix+1]-xs[ix],zs[iz+1]-zs[iz])/2;
  const oldNear=Math.abs(x-LAKE.x)<35&&Math.abs(z-LAKE.z)<32&&Math.abs(lakeSigned(x,z))<=r+1.5;
  const ruralNear=profile.mountain&&z<-204&&z>-584&&x>-235&&x<35&&(
    (z<-360&&Math.abs(reservoirSigned(x,z))<=r+2.2)||
    (mountainRoadHit(x,z)?.edge??Infinity)<=r+1.1||
    Math.max(0,rectSigned(x,z,FOREST_CABIN_SITE))<=r+1);
  const northNear=profile.inlet&&inNorthReach(x,z,r+12)&&Math.abs(northDistance(x,z))<=r+10;
  const tributaryNear=profile.inlet&&tributaryScope(x,z,r+12)&&Math.abs(tributaryDistance(x,z))<=r+10;
  const damNear=profile.mountain&&damScope(x,z,r+2);
  if(oldNear||ruralNear||northNear||tributaryNear||damNear)refine.add(cell(ix,iz));
 }
 const midway=new Map(),edgeMid=(a,b)=>{
  const key=a<b?a+':'+b:b+':'+a;if(midway.has(key))return midway.get(key);
  const i=addGroundVertex((pos[a*3]+pos[b*3])/2,(pos[a*3+2]+pos[b*3+2])/2);midway.set(key,i);return i;
 };
 for(let iz=0;iz<nz-1;iz++)for(let ix=0;ix<nx-1;ix++){
  const i=cell(ix,iz),a=i+nx,b=i+1,d=a+1,full=refine.has(i),corners=[i,a,d,b];
  // Corner winding matches the original +Y-facing triangles. A coarse cell
  // next to a refined cell incorporates the same shared edge vertex.
  const edgeFlags=[full||(ix>0&&refine.has(cell(ix-1,iz))),full||(iz<nz-2&&refine.has(cell(ix,iz+1))),
   full||(ix<nx-2&&refine.has(cell(ix+1,iz))),full||(iz>0&&refine.has(cell(ix,iz-1)))];
  if(!edgeFlags.some(Boolean)){ind.push(i,a,b,b,a,d);continue;}
  const rim=[];corners.forEach((v,k)=>{rim.push(v);if(edgeFlags[k])rim.push(edgeMid(v,corners[(k+1)%4]));});
  const cent=addGroundVertex((xs[ix]+xs[ix+1])/2,(zs[iz]+zs[iz+1])/2),patch=[];
  for(let k=0;k<rim.length;k++){const tri=[rim[k],rim[(k+1)%rim.length],cent];ind.push(...tri);patch.push(tri);}
  patchTriangles.set(i,patch);
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(color,3));g.setIndex(ind);g.computeVertexNormals();g.computeBoundingSphere();owned.add(g);
 const gm=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.96,map:groundTexture||null});materials.add(gm);
 const ground=new THREE.Mesh(g,gm);
 // Grounding helpers use the refined actual indexed triangles rather than
 // the old idealized plane in the handful of locally subdivided cells.
 ground.userData.adaptiveHeightAt=(x,z,ix,iz)=>{
  const patch=patchTriangles.get(cell(ix,iz));if(!patch)return null;const xyz=g.attributes.position.array;
  for(const [i,j,k] of patch){const p=i*3,q=j*3,r=k*3,dx=xyz[q]-xyz[p],dz=xyz[q+2]-xyz[p+2],ex=xyz[r]-xyz[p],ez=xyz[r+2]-xyz[p+2],det=dx*ez-dz*ex;
   const xx=x-xyz[p],zz=z-xyz[p+2],u=(xx*ez-zz*ex)/det,v=(dx*zz-dz*xx)/det;
   if(u>=-1e-6&&v>=-1e-6&&u+v<=1.000001)return xyz[p+1]+u*(xyz[q+1]-xyz[p+1])+v*(xyz[r+1]-xyz[p+1]);
  }return null;
 };
 ground.name='Continuous terrain with shore and waterbed';ground.receiveShadow=!lite;root.add(ground);
 const wm=waterMaterial||new THREE.MeshStandardMaterial({color:'#2a6473',roughness:.22,metalness:.12});if(!waterMaterial)materials.add(wm);
 const add=(geometry,name)=>{owned.add(geometry);const m=new THREE.Mesh(geometry,wm);m.name=name;m.receiveShadow=false;root.add(m);return m;};
 const oceanG=new THREE.PlaneGeometry(5200,5200);oceanG.rotateX(-Math.PI/2);oceanG.translate(0,WATER_LEVELS.sea,0);add(oceanG,'Western sea');
 const lakeG=horizontalPolygon(LAKE_SHORE,WATER_LEVELS.lake);add(lakeG,'Expanded Lakefront natural basin');
 if(profile.mountain)add(horizontalPolygon(LAKE_RESERVOIR_SHORE,MOUNTAIN_LAKE.level),'Northern mountain reservoir');
 // Organic littoral vegetation, not another building or collision barrier.
 // One combined instanced blade kit and one low-poly stone kit, rooted in
 // shallow water only, leaving the entire dry path clear for visitors.
 const waterMeshes=root.children.length-1;
 const reservoirFinish=profile.mountain&&reservoirVisuals?(lazyReservoir?createDeferredMountainReservoirFinish:createMountainReservoirFinish)(root,{profile,ground,grid:[nx,nz],waterMaterial:wm,tier:lite?'low':'high'}):null;
 const bladePositions=[],bladeColors=[];
 const hash=i=>{const h=Math.sin(i*127.1+311.7)*43758.5453;return h-Math.floor(h);};
 for(let b=0;b<6;b++){
  const a=b*2.39996,h=.28+hash(b+23)*.42,w=.036+.025*hash(b+52),rx=Math.cos(a),rz=Math.sin(a);
  const base=[rx*.07,0,rz*.07],tip=[rx*.26,h,rz*.26],mid=[rx*.12,h*.58,rz*.12];
  const c=new THREE.Color(b%3===0?'#aaaf74':b%3===1?'#577842':'#849950');
  const vert=(v,o)=>[v[0]-rz*o,v[1],v[2]+rx*o];
  for(const v of [vert(base,w),vert(base,-w),vert(mid,-w*.65),vert(base,w),vert(mid,-w*.65),vert(mid,w*.65),vert(mid,w*.65),vert(mid,-w*.65),tip]){
   bladePositions.push(...v);const t=c.clone().multiplyScalar(.73+.26*v[1]/h);bladeColors.push(t.r,t.g,t.b);
  }
 }
 const blades=new THREE.BufferGeometry();blades.setAttribute('position',new THREE.Float32BufferAttribute(bladePositions,3));blades.setAttribute('color',new THREE.Float32BufferAttribute(bladeColors,3));blades.computeVertexNormals();owned.add(blades);
 const reedMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.98,side:THREE.DoubleSide});materials.add(reedMat);
 const pebble=new THREE.IcosahedronGeometry(1,0),pebbleMat=new THREE.MeshStandardMaterial({color:'#8b9280',roughness:.96});owned.add(pebble);materials.add(pebbleMat);
 const reedSites=[],stoneSites=[];
 for(let i=0;i<LAKE_SHORE.length;i+=lite?4:2){
  const [sx,sz]=LAKE_SHORE[i],a=i*Math.PI/72,dx=Math.cos(a),dz=Math.sin(a);
  // Broken, varied shoreline clusters; leave long open stretches and clear water.
  if(hash(Math.floor(i/11)+7)>.72)continue;
  const x=sx-dx*(.5+hash(i+6)*.62),z=sz-dz*(.5+hash(i+6)*.62),w=profile.waterAt(x,z);
  if(w?.kind!=='lake'||lakeSigned(x,z)>-.24||lakeSigned(x,z)<-1.6)continue;
  const ix=Math.max(0,xs.findIndex(v=>v>x)-1),iz=Math.max(0,zs.findIndex(v=>v>z)-1);
  const y=ground.userData.adaptiveHeightAt(x,z,ix,iz)??profile.heightAt(x,z);
  if(y<WATER_LEVELS.lake-.45)continue;
  if(hash(i+56)>.20)reedSites.push([x,y,z,.70+hash(i+38)*.57,a]);
  if(hash(i+13)>.62)stoneSites.push([x,y+.07,z,.22+hash(i+42)*.19,a]);
 }
 const dummy=new THREE.Object3D();
 for(const [sites,geo,mat,name,rock] of [[reedSites,blades,reedMat,'Lakefront natural littoral reeds',false],[stoneSites,pebble,pebbleMat,'Lakefront weathered shoreline pebbles',true]]){
  if(!sites.length)continue;
  const mesh=new THREE.InstancedMesh(geo,mat,sites.length);mesh.name=name;
  sites.forEach(([x,y,z,s,a],i)=>{dummy.position.set(x,y,z);dummy.rotation.set(rock?a*.17:0,a,rock?a*.12:0);dummy.scale.set(s,rock?s*.56:s,rock?s*1.17:s);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});
  mesh.computeBoundingSphere();root.add(mesh);
 }
 if(includeRetainedRiverSurface)add(horizontalPolygon([[RIVER_RECT.minX,RIVER_RECT.minZ],[RIVER_RECT.maxX,RIVER_RECT.minZ],[RIVER_RECT.maxX,RIVER_RECT.maxZ],[RIVER_RECT.minX,RIVER_RECT.maxZ]],WATER_LEVELS.river),'Retained Downtown river surface');
 let northWaterLease=null;
 if(profile.inlet){
  const oldBank={left:NORTH_BANK.left.slice(0,NORTH_SEAM_INDEX+1),right:NORTH_BANK.right.slice(0,NORTH_SEAM_INDEX+1)};
  add(channelGeometry(oldBank),'North winding river extension');
  const reach=createNorthRenderedWater(ground,{partition:true});
  for(const [i,name] of ['Upper Capital river continuous terrain-clipped reach','Capital mountain cascade physical water','Capital upper mountain pool physical water'].entries())add(reach.surfaces[i],name);
  const dam=profile.mountain?createDamRenderedWater(ground):null;if(dam)add(dam.geometry,'Mountain reservoir controlled spillway');
  const tributary=createTributaryRenderedWater(ground);
  for(const [i,name] of ['Capital tributary mountain spring','Capital tributary descending cascade'].entries())add(tributary.surfaces[i],name);
  if(meshSample){
   northWaterLease={...reach,tributary,dam,heightAt:(x,z)=>grassMeshHeight(ground,[nx,nz],x,z)};
   northRenderedProfiles.set(profile,northWaterLease);
  }
  add(channelGeometry(SOUTH_BANK),'South winding river estuary');
 }
 if(profile.quay){
  // Retaining structure extends beneath waterbed and is physically connected to original southern bank.
  const q=PALM_QUAY,depth=3.2,box=new THREE.BoxGeometry(q.maxX-q.minX,depth,q.maxZ-q.minZ);owned.add(box);
  const qm=new THREE.MeshStandardMaterial({color:'#b9a88f',roughness:.94});materials.add(qm);
  const quay=new THREE.Mesh(box,qm);quay.position.set((q.minX+q.maxX)/2,q.top-depth/2,(q.minZ+q.maxZ)/2);quay.name='Connected Palm riverbank retaining quay';quay.receiveShadow=!lite;root.add(quay);
 }
 // Marina promenade/pontoons: actual dry deck over the western sea, no fabricated boat assets.
 const pierMat=new THREE.MeshStandardMaterial({color:'#998b79',roughness:.92});materials.add(pierMat);
 let marinaPiers=0;
 for(const pier of MARINA.piers){
  const z=pier[0].z,shore=profile.coastX(z),land=shore+2,sea=shore-11;
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(land-sea,.28,2.1),pierMat);
  owned.add(mesh.geometry);mesh.position.set((land+sea)/2,WATER_LEVELS.sea+.29,z);mesh.name='Marina pontoon / connected shore pier';root.add(mesh);marinaPiers++;
 }
 return{root,ground,profile,reservoirFinish,stats:{vertices:g.attributes.position.count,triangles:g.index.count/3,grid:[xs.length,zs.length],waterMeshes:waterMeshes+(includeRetainedRiverSurface?1:0)+(profile.inlet?7+(profile.mountain?1:0):0),localShoreCells:refine.size,localShorePatchCells:patchTriangles.size,lakeShoreReeds:reedSites.length,lakeShorePebbles:stoneSites.length,marinaPiers,lite},dispose(){if(northWaterLease&&northRenderedProfiles.get(profile)===northWaterLease)northRenderedProfiles.delete(profile);reservoirFinish?.dispose();root.removeFromParent();owned.forEach(o=>o.dispose());materials.forEach(m=>m.dispose());}};
}
