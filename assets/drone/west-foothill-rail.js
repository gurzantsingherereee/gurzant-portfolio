// Physically surveyed intermediate northern railway from Mountain Overlook
// interchange toward the western regional road. The actual West Ridge Market
// is another ~19km away: this line does NOT claim to reach it.
import * as T from 'three';
import {createMountainRail} from './mountain-rail.js';
import {createColliderQuery} from './spatial-colliders.js';
const STEP=1.5,HALF=5.65,MAX_GRADE=.045,PLATFORM=.91,DWELL=7;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),mix=(a,b,t)=>a+(b-a)*t,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),finite=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.z);
function rowsOf(points){let d=0;return points.map((p,i)=>{const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)],l=dist(a,b)||1;if(i)d+=dist(p,points[i-1]);return {...p,d,dx:(b.x-a.x)/l,dz:(b.z-a.z)/l};});}
const side=(p,o,y=0)=>({x:p.x+p.dz*o,z:p.z-p.dx*o,y:p.y+y});
function strip(rows,h){const tris=[];for(let i=1;i<rows.length;i++){const a=rows[i-1],b=rows[i],al=side(a,-h),ar=side(a,h),bl=side(b,-h),br=side(b,h);tris.push([al,bl,ar],[ar,bl,br]);}return tris;}
function pointAt(rows,d){let lo=0,hi=rows.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(rows[m].d<=d)lo=m;else hi=m;}const a=rows[lo],b=rows[hi],t=clamp((d-a.d)/(b.d-a.d||1),0,1),dx=mix(a.dx,b.dx,t),dz=mix(a.dz,b.dz,t),l=Math.hypot(dx,dz)||1;return{x:mix(a.x,b.x,t),z:mix(a.z,b.z,t),y:mix(a.y,b.y,t),dx:dx/l,dz:dz/l,d};}
const V=(x,z)=>new T.Vector2(x,z);
function alignment(xStart,zStart,xLane,zCurve,zEnd){const x1=xStart+12,z1=zStart-32,first=new T.LineCurve(V(xStart,zStart),V(x1,z1)),bend=new T.CubicBezierCurve(V(x1,z1),V(x1+11,z1-29),V(xLane,zCurve+26),V(xLane,zCurve)),last=new T.LineCurve(V(xLane,zCurve),V(xLane,zEnd)),points=[];
 for(const c of [first,bend,last]){c.arcLengthDivisions=180;c.updateArcLengths();const n=Math.ceil(c.getLength()/STEP);for(let i=points.length?1:0;i<=n;i++){const v=c.getPointAt(i/n);points.push({x:v.x,z:v.y});}}return rowsOf(points);}
function walkRows(controls){const pts=[];for(let i=1;i<controls.length;i++){const a=controls[i-1],b=controls[i],n=Math.ceil(dist(a,b)/.8);for(let j=i===1?0:1;j<=n;j++){const t=j/n;pts.push({x:mix(a.x,b.x,t),z:mix(a.z,b.z,t)});}}return rowsOf(pts);}
function approach({profile,roadSample,occupied,existing,controls,startY,endY,allowExistingStart=false,debug=null}){const fail=(reason,details)=>{debug?.push({reason,...details});return null;};const points=walkRows(controls),length=points.at(-1).d;if(!Number.isFinite(startY)||Math.abs(endY-startY)>length*.19)return fail('walk length',{length,startY,endY});
 for(const p of points){let top=-Infinity;for(const off of [-1.1,0,1.1]){const q=side({...p,y:0},off),x=q.x,z=q.z;const reason=profile.waterAt(x,z,.30)?'walk water':occupied(x,z,.25)?'walk solid':(!allowExistingStart||p.d>10)&&existing.reserve(x,z,.15)?'walk existing':null;if(reason)return fail(reason,{x,z,d:p.d});top=Math.max(top,profile.heightAt(x,z)+.14);}
  if(p.d>2.5&&roadSample(p.x,p.z))return fail('walk road',{x:p.x,z:p.z,d:p.d});
  p.y=Math.max(top,mix(startY,endY,clamp(p.d/length,0,1)));if(p.d<2)p.y=mix(startY,p.y,p.d/2);
 }
 points[0].y=startY;points.at(-1).y=endY;
 for(let i=points.length-2;i>0;i--)points[i].y=Math.max(points[i].y,points[i+1].y-(points[i+1].d-points[i].d)*.19);
 for(let i=1;i<points.length-1;i++)points[i].y=Math.max(points[i].y,points[i-1].y-(points[i].d-points[i-1].d)*.19);
 if(points.some((p,i)=>i&&Math.abs(p.y-points[i-1].y)>.19*(p.d-points[i-1].d)+.025))return fail('walk grade',{startY,endY,length,first:points[0],next:points[1],last:points.at(-1),prior:points.at(-2)});
 return {points,triangles:strip(points,1.10),start:points[0],end:points.at(-1),length,kind:'regional rail approach'};
}
function propose({profile,roadSample,existing,apex,occupied,old,xStart,zStart,xLane,zCurve,zEnd,debug=null}){const fail=(reason,details)=>{debug?.push({xStart,zStart,xLane,reason,...details});return null;};const rows=alignment(xStart,zStart,xLane,zCurve,zEnd),length=rows.at(-1).d;
 let probes=0,maxGrade=0,maxSupport=0,maxCurvature=0,minClear=Infinity;
 for(const p of rows){let high=-Infinity;for(const o of [-HALF,-3.7,0,3.7,HALF]){const q=side({...p,y:0},o);const cause=profile.waterAt(q.x,q.z,.45)?'water':roadSample(q.x,q.z)?'road':existing.reserve(q.x,q.z,.3)?'existing':occupied(q.x,q.z,.25)?'solid':null;if(cause)return fail(cause,{x:q.x,z:q.z});const h=profile.heightAt(q.x,q.z);if(!Number.isFinite(h))return null;high=Math.max(high,h);probes++;}p.floor=high;p.y=high+.86;}
 const ends=[rows.filter(p=>p.d<=30),rows.filter(p=>p.d>=length-30)];
 for(let round=0;round<3;round++){for(const end of ends){const y=Math.max(...end.map(p=>p.y));for(const p of end)p.y=y;}for(let i=1;i<rows.length;i++){const a=rows[i-1],b=rows[i];b.y=Math.max(b.y,a.y-MAX_GRADE*(b.d-a.d));}for(let i=rows.length-2;i>=0;i--){const a=rows[i],b=rows[i+1];a.y=Math.max(a.y,b.y-MAX_GRADE*(b.d-a.d));}}
 for(let i=0;i<rows.length;i++){const a=rows[i],b=rows[i-1],h=profile.heightAt(a.x,a.z);maxSupport=Math.max(maxSupport,a.y-h);minClear=Math.min(minClear,a.y-a.floor);if(b){const d=a.d-b.d;maxGrade=Math.max(maxGrade,Math.abs(a.y-b.y)/d);maxCurvature=Math.max(maxCurvature,Math.acos(clamp(a.dx*b.dx+a.dz*b.dz,-1,1))/d);}}
 if(maxGrade>MAX_GRADE+.00002||maxSupport>16.5||maxCurvature>1/50||minClear<.85)return fail('grade',{maxGrade,maxSupport,maxCurvature,minClear});
 // A physical transfer leaves the old island beyond its west track buffers.
 // New platform extends 3.7m backwards beyond its first running rail.
 const start=rows[0],end=rows.at(-1),from={x:old.minX+2.3,z:old.z-.5},join={x:start.x-start.dx*3.5,z:start.z-start.dz*3.5};
 const accessStart=existing.walkSurface(from.x,from.z)?.y;if(!Number.isFinite(accessStart))return null;
 const transfer=approach({profile,roadSample,occupied,existing,controls:[from,{x:from.x,z:from.z-10},{x:join.x-24,z:from.z-10},{x:join.x-24,z:join.z-start.dz*5.5},{x:join.x-start.dx*5.5,z:join.z-start.dz*5.5},join],startY:accessStart,endY:start.y+PLATFORM,allowExistingStart:true,debug});
 // Arrival is immediately beside the actual Apex northern road past its
 // roadside guardrails, where a walkable paved tie can be surveyed.
 const tie={x:apex.x-9.65,z:zEnd-12},floor=roadSample(tie.x,tie.z)?.y,tip={x:end.x+end.dx*3.5,z:end.z+end.dz*3.5};
 const north=approach({profile,roadSample,occupied,existing,controls:[tie,{x:tie.x-5,z:tie.z},{x:tip.x,z:tie.z},tip],startY:floor,endY:end.y+PLATFORM});
 if(!transfer||!north)return fail('approach',{transfer:!!transfer,north:!!north,startY:accessStart,endY:start.y+PLATFORM,floor,endPlatform:end.y+PLATFORM,from,join,tip,tie});
 // Original train body follows the same physical path, stops on level ends.
 const stations=[14,length-14].map((d,i)=>{const p=pointAt(rows,d),r=i?end:start,name=i?'North Ridge road station':'Mountain Overlook westbound transfer',id=i?'rail-north-ridge-road':'rail-westbound-transfer';return{...p,id,zone:id,name,index:i,arrival:{x:p.x,z:p.z,y:p.y+.935,yaw:Math.atan2(-p.dx,-p.dz),walking:true,rideMode:'walk'},access:(i?north:transfer).start,y:r.y+PLATFORM,platformY:r.y+PLATFORM};});
 const pierDs=[];for(let d=4;d<length;d+=7.5){const p=pointAt(rows,d);for(const dx of [-1.15,0,1.15])for(const dz of [-1.15,0,1.15]){const x=p.x+dx,z=p.z+dz;if(profile.waterAt(x,z,.2)||roadSample(x,z)||existing.reserve(x,z,.2)||occupied(x,z,.25))return fail('pier',{x,z,d});}pierDs.push(d);}
 const travel=Math.ceil((length-28)/16),plan={serviceId:'west-foothill-rail',name:'AIR Westbound scenic North Ridge railway',rootName:'AIR Westbound scenic North Ridge railway',chunkMetres:240,pierWidth:2.2,pierDs,rows,stations,approaches:[transfer,north],length,serviceLength:length-28,travel,period:2*(DWELL+travel),maxGrade,maxSupport,maxCurvature,minClear,scenery:Math.max(...rows.filter((_,i)=>i%12===0).map(p=>profile.heightAt(p.x-50,p.z)-p.y)),probes,intermediate:true};return plan;
}
export function planWestFoothillRail({profile,roadSample,existingShuttle,apex,nearObstacles=()=>[],solidBounds=[],debug=null}={}){const old=existingShuttle?.stations?.find(s=>s.id==='rail-mountain-interchange');if(!old||!apex||!profile||typeof roadSample!=='function')return null;
 const localSolids=solidBounds.filter(b=>b.minX< -90&&b.maxX> -240&&b.minZ< -1250&&b.maxZ> -2670);const occupied=(x,z,r)=>localSolids.some(b=>x>=b.minX-r&&x<=b.maxX+r&&z>=b.minZ-r&&z<=b.maxZ+r)||nearObstacles(x,z,r).some(b=>x>=b.minX-r&&x<=b.maxX+r&&z>=b.minZ-r&&z<=b.maxZ+r);
 for(const xLane of [-131,-132,-130,-129.5])for(const xStart of [-165,-162,-168])for(const zStart of [-1313,-1317,-1322]){const p=propose({profile,roadSample,existing:existingShuttle,apex,occupied,old,xStart,zStart,xLane,zCurve:-1405,zEnd:-2600,debug});if(p)return p;}return null;}
export function addTransferHandrails(rail,plan){const geometry=new T.BoxGeometry(1,1,1),material=new T.MeshStandardMaterial({color:'#627581',roughness:.48,metalness:.55}),parts=[],bounds=[];
 const line=(a,b,width)=>{parts.push({a,b,width});};
 for(const ramp of plan.approaches)for(const sign of [-1,1])for(let i=1;i<ramp.points.length;i++){const a=ramp.points[i-1],b=ramp.points[i];if(a.d<.9||b.d>ramp.length-.9)continue;const p=side(a,sign*1.09),q=side(b,sign*1.09);
  for(const h of [.45,.98])line({...p,y:p.y+h},{...q,y:q.y+h},.045);
  if(i%4===0)line(p,{...p,y:p.y+1.02},.06);
  bounds.push({id:'west-ridge-ramp-rail:'+ramp.start.x+':'+sign+':'+i,kind:'westbound transfer guardrail',minX:Math.min(p.x,q.x)-.035,maxX:Math.max(p.x,q.x)+.035,minZ:Math.min(p.z,q.z)-.035,maxZ:Math.max(p.z,q.z)+.035,minY:Math.min(p.y,q.y)+.28,maxY:Math.max(p.y,q.y)+1.03});
 }
 const mesh=new T.InstancedMesh(geometry,material,parts.length),dummy=new T.Object3D(),up=new T.Vector3(0,1,0);for(const [i,{a,b,width}] of parts.entries()){const p=new T.Vector3(a.x,a.y,a.z),q=new T.Vector3(b.x,b.y,b.z),v=q.clone().sub(p);dummy.position.copy(p).add(q).multiplyScalar(.5);dummy.quaternion.setFromUnitVectors(up,v.clone().normalize());dummy.scale.set(width,v.length()+.003,width);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);}mesh.name='Westbound physical pedestrian safety handrails';mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();rail.root.add(mesh);const query=createColliderQuery({cell:12});query.sync(bounds);const oldNear=rail.nearObstacles,oldDispose=rail.dispose;let disposed=false;
 rail.nearObstacles=(x,z,r=8)=>[...oldNear(x,z,r),...query.near(x,z,r)];rail.dispose=()=>{if(disposed)return;disposed=true;mesh.removeFromParent();mesh.dispose();geometry.dispose();material.dispose();oldDispose();};return rail;
}
export function createWestFoothillRail(scene,opts){const plan=planWestFoothillRail(opts);if(!plan)return null;const rail=createMountainRail(scene,{...opts,plan,rootName:plan.name});return rail?addTransferHandrails(rail,plan):null;}
