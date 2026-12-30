// Actual interregional rail follows the surveyed westward road corridor.
// No world teleport: endpoints are distinct physical station platforms.
import * as T from 'three';
import {createMountainRail} from './mountain-rail.js';
import {createColliderQuery} from './spatial-colliders.js';
const STEP=3,HALF=5.65,MAX_GRADE=.045,PLATFORM=.91,DWELL=7;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),mix=(a,b,t)=>a+(b-a)*t,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function rowsOf(points){let d=0;return points.map((p,i)=>{const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)],l=dist(a,b)||1;if(i)d+=dist(p,points[i-1]);return {...p,d,dx:(b.x-a.x)/l,dz:(b.z-a.z)/l};});}
const side=(p,o,y=0)=>({x:p.x+p.dz*o,z:p.z-p.dx*o,y:p.y+y});
function strip(rows,h){const tris=[];for(let i=1;i<rows.length;i++){const a=rows[i-1],b=rows[i],al=side(a,-h),ar=side(a,h),bl=side(b,-h),br=side(b,h);tris.push([al,bl,ar],[ar,bl,br]);}return tris;}
function pointAt(rows,d){let lo=0,hi=rows.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(rows[m].d<=d)lo=m;else hi=m;}const a=rows[lo],b=rows[hi],t=clamp((d-a.d)/(b.d-a.d||1),0,1),dx=mix(a.dx,b.dx,t),dz=mix(a.dz,b.dz,t),l=Math.hypot(dx,dz)||1;return{x:mix(a.x,b.x,t),z:mix(a.z,b.z,t),y:mix(a.y,b.y,t),dx:dx/l,dz:dz/l,d};}
const V=(x,z)=>new T.Vector2(x,z);
function alignment(road,start,offset){const raw=road.sections.filter(q=>q.z< -2900).map(q=>({x:q.x+q.dz*offset,z:q.z-q.dx*offset,dx:q.dx,dz:q.dz})),a=raw[0],p=V(start.x,start.z),b=V(a.x,a.z),straight=p.clone().add(V(0,-36)),bend=new T.CubicBezierCurve(straight,straight.clone().add(V(0,-95)),b.clone().addScaledVector(V(a.dx,a.dz),-95),b),points=[];
 const append=c=>{c.arcLengthDivisions=160;c.updateArcLengths();const n=Math.ceil(c.getLength()/STEP);for(let i=points.length?1:0;i<=n;i++){const v=c.getPointAt(i/n);points.push({x:v.x,z:v.y})}};
 append(new T.LineCurve(p,straight));append(bend);
 for(let i=1;i<raw.length;i++)append(new T.LineCurve(V(raw[i-1].x,raw[i-1].z),V(raw[i].x,raw[i].z)));
 // Continue on the same tangent beyond the road endpoint, outside the market.
 const end=raw.at(-1);append(new T.LineCurve(V(end.x,end.z),V(end.x+end.dx*115,end.z+end.dz*115)));
 return rowsOf(points);
}
function walkRows(controls){const pts=[];for(let i=1;i<controls.length;i++){const a=controls[i-1],b=controls[i],n=Math.ceil(dist(a,b)/.9);for(let j=i===1?0:1;j<=n;j++){const t=j/n;pts.push({x:mix(a.x,b.x,t),z:mix(a.z,b.z,t)});}}return rowsOf(pts);}
function walk({profile,roadSample,existing,occupied,controls,startY,endY,allowStart=0,debug,label}){const fail=(reason,p)=>{debug?.push({label,reason,...p});return null;},points=walkRows(controls),length=points.at(-1).d;if(!Number.isFinite(startY)||Math.abs(endY-startY)>length*.19)return fail('walk length',{length,startY,endY});
 for(const p of points){let top=-Infinity;for(const o of [-1.1,0,1.1]){const q=side({...p,y:0},o),{x,z}=q;const reason=profile.waterAt(x,z,.3)?'water':p.d>allowStart&&occupied(x,z,.25)?'solid':p.d>allowStart&&existing.reserve(x,z,.15)?'reserve':null;if(reason)return fail(reason,{x,z,d:p.d});top=Math.max(top,profile.heightAt(x,z)+.12);}if(p.d>2.5&&roadSample(p.x,p.z))return fail('road',{x:p.x,z:p.z,d:p.d});p.y=Math.max(top,mix(startY,endY,p.d/length));if(p.d<2)p.y=mix(startY,p.y,p.d/2);}
 points[0].y=startY;points.at(-1).y=endY;for(let i=points.length-2;i>0;i--)points[i].y=Math.max(points[i].y,points[i+1].y-(points[i+1].d-points[i].d)*.19);for(let i=1;i<points.length-1;i++)points[i].y=Math.max(points[i].y,points[i-1].y-(points[i].d-points[i-1].d)*.19);
 if(points.some((p,i)=>i&&Math.abs(p.y-points[i-1].y)>.19*(p.d-points[i-1].d)+.025))return fail('walk grade',{startY,endY,length});return{points,triangles:strip(points,1.1),start:points[0],end:points.at(-1),length,kind:'regional rail approach'};
}
// Immutable survey-only broad phase. Do not use this index for the moving
// obstacle callback: only the original two static bounds groups are indexed.
const contacts=(b,x,z,r)=>x>=b.minX-r&&x<=b.maxX+r&&z>=b.minZ-r&&z<=b.maxZ+r;
function staticSurvey(bounds){
 // Out-of-range, degenerate/inverted and unbounded data stay on the
 // original predicate path. Actual world coordinates fit well inside this
 // limit; it also bounds the existing grid's integer cell loops.
 const ordinary=[],fallback=[],limit=1e9,ext={minX:Infinity,maxX:-Infinity,minZ:Infinity,maxZ:-Infinity};
 for(const b of bounds){
  if(!b)return (x,z,r)=>bounds.some(q=>contacts(q,x,z,r));
  if(![b.minX,b.maxX,b.minZ,b.maxZ].every(v=>Number.isFinite(v)&&Math.abs(v)<=limit)||b.minX>b.maxX||b.minZ>b.maxZ){fallback.push(b);continue;}
  ordinary.push(b);ext.minX=Math.min(ext.minX,b.minX);ext.maxX=Math.max(ext.maxX,b.maxX);ext.minZ=Math.min(ext.minZ,b.minZ);ext.maxZ=Math.max(ext.maxZ,b.maxZ);
 }
 const index=ordinary.length>=64?createColliderQuery({cell:16}):null;index?.sync(ordinary);
 return (x,z,r)=>{
  if(!Number.isFinite(x)||!Number.isFinite(z)||!Number.isFinite(r)||r<0||Math.max(Math.abs(x),Math.abs(z),r)>limit)return bounds.some(b=>contacts(b,x,z,r));
  // The capital and market have separate envelopes, not a single AABB
  // that unnecessarily spans kilometres of clear country track.
  if(ordinary.length&&contacts(ext,x,z,r)){
   // Conservative broad-phase padding covers rearranged floating point
   // additions at exact contacts; the original inclusive test is final.
   const pad=r+Math.max(1e-7,4*Number.EPSILON*(Math.abs(x)+Math.abs(z)+r));
   if((index?index.near(x,z,pad):ordinary).some(b=>contacts(b,x,z,r)))return true;
  }
  return fallback.some(b=>contacts(b,x,z,r));
 };
}
export function createWestRidgeOccupied(solidBounds,marketBounds,nearObstacles=()=>[],indexed=true){
 const dynamic=(x,z,r)=>nearObstacles(x,z,r).some(b=>contacts(b,x,z,r));
 if(!indexed){const local=[...solidBounds,...marketBounds];return (x,z,r)=>local.some(b=>contacts(b,x,z,r))||dynamic(x,z,r);}
 const capital=staticSurvey(solidBounds),market=staticSurvey(marketBounds);
 return (x,z,r)=>capital(x,z,r)||market(x,z,r)||dynamic(x,z,r);
}
export function planWestRidgeRail({profile,roadSample,existingShuttle:existing,westCorridor:road,westMarket:market,nearObstacles=()=>[],solidBounds=[],debug,indexedSolids=true}={}){
 const old=existing?.stations.find(s=>s.id==='rail-north-ridge-road');if(!old||!road||!market||!profile)return null;
 const occupied=createWestRidgeOccupied(solidBounds,market.solids,nearObstacles,indexedSolids);
 const start={x:-155,z:-2650},offset=130,rows=alignment(road,start,offset),length=rows.at(-1).d;
 const fail=(reason,p)=>{debug?.push({reason,...p});return null;};
 let probes=0,maxGrade=0,maxSupport=0,maxCurvature=0,minClear=Infinity;
 for(const p of rows){let high=-Infinity;for(const o of [-HALF,-3.7,0,3.7,HALF]){const q=side({...p,y:0},o),cause=profile.waterAt(q.x,q.z,.45)?'water':roadSample(q.x,q.z)?'road':existing.reserve(q.x,q.z,.3)?'existing':occupied(q.x,q.z,.25)?'solid':null;if(cause)return fail(cause,{x:q.x,z:q.z,d:p.d});high=Math.max(high,profile.heightAt(q.x,q.z));probes++;}p.floor=high;p.y=high+.86;}
 const ends=[rows.filter(p=>p.d<=35),rows.filter(p=>p.d>=length-35)];
 for(let round=0;round<3;round++){for(const end of ends){const y=Math.max(...end.map(p=>p.y));for(const p of end)p.y=y;}for(let i=1;i<rows.length;i++){const a=rows[i-1],b=rows[i];b.y=Math.max(b.y,a.y-MAX_GRADE*(b.d-a.d));}for(let i=rows.length-2;i>=0;i--){const a=rows[i],b=rows[i+1];a.y=Math.max(a.y,b.y-MAX_GRADE*(b.d-a.d));}}
 for(let i=0;i<rows.length;i++){const a=rows[i],b=rows[i-1];maxSupport=Math.max(maxSupport,a.y-profile.heightAt(a.x,a.z));minClear=Math.min(minClear,a.y-a.floor);if(b){const d=a.d-b.d;maxGrade=Math.max(maxGrade,Math.abs(a.y-b.y)/d);maxCurvature=Math.max(maxCurvature,Math.acos(clamp(a.dx*b.dx+a.dz*b.dz,-1,1))/d);}}
 if(maxGrade>MAX_GRADE+.00002||maxSupport>16.5||maxCurvature>1/50||minClear<.85)return fail('grade',{maxGrade,maxSupport,maxCurvature,minClear});
 const first=rows[0],last=rows.at(-1),from=old.access,join={x:first.x-first.dx*3.5,z:first.z-first.dz*3.5},tip={x:last.x+last.dx*3.5,z:last.z+last.dz*3.5};
 const transfer=walk({profile,roadSample,existing,occupied,controls:[from,{x:from.x-2,z:from.z-7},{x:from.x-12,z:from.z-17},{x:join.x,z:join.z+6},join],startY:from.y,endY:first.y+PLATFORM,allowStart:7,debug,label:'north ridge'});
 // Market access is taken from a REAL southern outer sidewalk, away from
 // frontages/parking. It leads around the end buffer into the central island.
 const choices=[];for(const path of market.paths)for(const p of rowsOf(path))for(const o of [-4.5,4.5]){const q=side({...p,dx:p.dx??1,dz:p.dz??0},o);const s=market.sample(q.x,q.z);if(s?.kind==='sidewalk'&&q.z> -8000)choices.push({...q,y:s.y});}choices.sort((a,b)=>dist(a,tip)-dist(b,tip));
 let arrival=null;for(const a of choices.slice(0,100)){const outside={x:a.x,z:a.z+10};for(const turn of [0,12,-12,25,-25]){const via={x:tip.x+last.dx*12,z:tip.z+last.dz*12},bend={x:via.x-last.dz*16,z:via.z+last.dx*16};const candidate=walk({profile,roadSample,existing,occupied,controls:[a,outside,{x:outside.x+turn,z:bend.z-5},bend,via,tip],startY:a.y,endY:last.y+PLATFORM,debug:null,label:'market'});if(candidate&&!candidate.points.some(p=>{const dx=p.x-last.x,dz=p.z-last.z,along=dx*last.dx+dz*last.dz,lateral=dx*last.dz-dz*last.dx;return along<2.2&&Math.abs(lateral)<7.3;})){arrival=candidate;break;}}if(arrival)break;}
 if(!transfer||!arrival)return fail('approaches',{transfer:!!transfer,arrival:!!arrival,choices:choices.length,join,tip});
 const stations=[14,length-14].map((d,i)=>{const p=pointAt(rows,d),r=i?last:first,name=i?'West Ridge Market rail station':'North Ridge westbound rail transfer',id=i?'rail-west-ridge-market':'rail-north-ridge-westbound';return{...p,id,zone:id,name,index:i,arrival:{x:p.x,z:p.z,y:p.y+.935,yaw:Math.atan2(-p.dx,-p.dz),walking:true,rideMode:'walk'},access:(i?arrival:transfer).start,y:r.y+PLATFORM,platformY:r.y+PLATFORM};});
 const pierDs=[];for(let d=4;d<length;d+=7.5){const p=pointAt(rows,d);for(const dx of [-1.15,0,1.15])for(const dz of [-1.15,0,1.15]){const x=p.x+dx,z=p.z+dz;if(profile.waterAt(x,z,.2)||roadSample(x,z)||existing.reserve(x,z,.2)||occupied(x,z,.25))return fail('pier',{x,z,d});}pierDs.push(d);}
 const travel=Math.ceil((length-28)/42);return{serviceId:'west-ridge-regional',rootName:'AIR actual West Ridge Market regional railway',streamRail:true,chunkMetres:480,pierWidth:2.2,pierDs,rows,stations,approaches:[transfer,arrival],length,serviceLength:length-28,travel,period:2*(DWELL+travel),maxGrade,maxSupport,maxCurvature,minClear,scenery:maxSupport,probes};
}
export function createWestRidgeRail(scene,opts){const plan=planWestRidgeRail(opts);return plan?createMountainRail(scene,{...opts,plan}):null;}
