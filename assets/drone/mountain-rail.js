// Original scenic mountain foothill railway pilot. The entire alignment is
// surveyed against actual dry terrain, existing roads and reserved buildings.
// No subterranean hole is faked: this is an open guideway, with real supports
// and station approaches. Two trains follow the actual curved rail alignment.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {regionalJourneyStage} from './rail-travel.js';
import {multiStopState,multiStopJourney} from './multi-stop-rail.js';
import {createRegionalStationArchitecture} from './regional-station-architecture.js';
import {createSylvanStationMaterials,mapSylvanMasonryUV} from './sylvan-station-materials.js';
const LANE=3.2,PLAT=1.75,LENGTH=10,WIDTH=2.32,HEIGHT=2.65,DWELL=7,MAX_GRADE=.045,STEP=1.5;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t,smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)},mod=(x,n)=>((x%n)+n)%n;
const finite=p=>[p?.x,p?.y,p?.z].every(Number.isFinite);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const hitBox=(x,z,b,m=0)=>x>=b.minX-m&&x<=b.maxX+m&&z>=b.minZ-m&&z<=b.maxZ+m;
const box=(x,y,z,w,h,d,kind='mountain railway')=>({minX:x-w/2,maxX:x+w/2,minY:y-h/2,maxY:y+h/2,minZ:z-d/2,maxZ:z+d/2,kind});
const sidePoint=(p,o,h=0)=>({x:p.x+p.dz*o,y:p.y+h,z:p.z-p.dx*o});
function sampleRows(rows,d){
 const n=rows.length,cl=clamp(d,rows[0].d,rows[n-1].d);let lo=0,hi=n-1;
 while(lo+1<hi){const m=(lo+hi)>>1;if(rows[m].d<=cl)lo=m;else hi=m}
 const a=rows[lo],b=rows[hi],t=(cl-a.d)/(b.d-a.d||1),dx=mix(a.dx,b.dx,t),dz=mix(a.dz,b.dz,t),l=Math.hypot(dx,dz)||1;
 return{x:mix(a.x,b.x,t),z:mix(a.z,b.z,t),y:mix(a.y,b.y,t),dx:dx/l,dz:dz/l,grade:(b.y-a.y)/(b.d-a.d||1),d:cl};
}
function tangentRows(points){let d=0;return points.map((p,i)=>{const a=points[Math.max(i-1,0)],b=points[Math.min(i+1,points.length-1)],l=distance(a,b)||1;if(i)d+=distance(points[i-1],p);return {...p,d,dx:(b.x-a.x)/l,dz:(b.z-a.z)/l}})}
function lineRows(controls){const pts=[{...controls[0]}];for(let i=1;i<controls.length;i++){const a=controls[i-1],b=controls[i],n=Math.ceil(distance(a,b)/1.0);for(let j=1;j<=n;j++){const t=j/n;pts.push({x:mix(a.x,b.x,t),z:mix(a.z,b.z,t)})}}return tangentRows(pts);}
function strip(rows,lo,hi,h=0){const tris=[];for(let i=1;i<rows.length;i++){const a=rows[i-1],b=rows[i],al=sidePoint(a,lo,h),ar=sidePoint(a,hi,h),bl=sidePoint(b,lo,h),br=sidePoint(b,hi,h);tris.push([al,bl,ar],[ar,bl,br]);}return tris}
function triangleY(x,z,a,b,c){const ux=b.x-a.x,uz=b.z-a.z,vx=c.x-a.x,vz=c.z-a.z,D=ux*vz-uz*vx;if(Math.abs(D)<1e-8)return null;const u=((x-a.x)*vz-(z-a.z)*vx)/D,v=(ux*(z-a.z)-uz*(x-a.x))/D;return u>=-1e-6&&v>=-1e-6&&u+v<=1.000001?a.y+u*(b.y-a.y)+v*(c.y-a.y):null}
// Preserve the original winding decision in double precision, then write
// exactly the same Float32 position/UV bytes directly into owned GPU buffers.
// Rail strips and stone fascia have fixed triangle counts; no intermediary
// point/triangle objects or resizable JS coordinate arrays are needed.
function railGeometryWriter(triangles){
 const pos=new Float32Array(triangles*9),uv=new Float32Array(triangles*6);let pi=0,ui=0;
 function vertex(x,y,z){pos[pi++]=x;pos[pi++]=y;pos[pi++]=z;uv[ui++]=x/4;uv[ui++]=z/4}
 function tri(ax,ay,az,bx,by,bz,cx,cy,cz){
  vertex(ax,ay,az);
  if((bz-az)*(cx-ax)-(bx-ax)*(cz-az)>=0){vertex(bx,by,bz);vertex(cx,cy,cz)}
  else{vertex(cx,cy,cz);vertex(bx,by,bz)}
 }
 function finish(){const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.computeVertexNormals();g.computeBoundingSphere();return g}
 return{tri,finish};
}
function geom(tris){const w=railGeometryWriter(tris.length);for(const [a,b,c] of tris)w.tri(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z);return w.finish()}
function stripGeometry(rows,lo,hi,h=0){
 const w=railGeometryWriter(Math.max(0,rows.length-1)*2);
 for(let i=1;i<rows.length;i++){
  const a=rows[i-1],b=rows[i],ay=a.y+h,by=b.y+h,
   axl=a.x+a.dz*lo,azl=a.z-a.dx*lo,axr=a.x+a.dz*hi,azr=a.z-a.dx*hi,
   bxl=b.x+b.dz*lo,bzl=b.z-b.dx*lo,bxr=b.x+b.dz*hi,bzr=b.z-b.dx*hi;
  w.tri(axl,ay,azl,bxl,by,bzl,axr,ay,azr);
  w.tri(axr,ay,azr,bxl,by,bzl,bxr,by,bzr);
 }
 return w.finish();
}
function fasciaGeometry(rows,off,top,depth){
 const w=railGeometryWriter(Math.max(0,rows.length-1)*2);
 for(let i=1;i<rows.length;i++){
  const a=rows[i-1],b=rows[i],ax=a.x+a.dz*off,az=a.z-a.dx*off,bx=b.x+b.dz*off,bz=b.z-b.dx*off,ay=a.y+top,by=b.y+top;
  w.tri(ax,ay,az,ax,ay-depth,az,bx,by,bz);
  w.tri(bx,by,bz,ax,ay-depth,az,bx,by-depth,bz);
 }
 return w.finish();
}
function nearestSection(road,z){return road.reduce((a,b)=>Math.abs(b.z-z)<Math.abs(a.z-z)?b:a)}
function surveyApproach({profile,roadSample,solids,road,endpoint,dir}){
 // Access approaches come from beyond the physical rail buffers, never over
 // running tracks. One continuous 2.2m paved ramp meets the actual road edge.
 const tie=nearestSection(road,endpoint.z+dir*12),start={x:tie.x+tie.dz*2.70,z:tie.z-tie.dx*2.70},sample=roadSample(start.x,start.z);
 if(!sample)return null;
 const end={x:endpoint.x,z:endpoint.z+dir*2.7},points=lineRows([start,{x:endpoint.x,z:tie.z},end]),len=points.at(-1).d,top=endpoint.y+.91;
 if(Math.abs(top-sample.y)>len*.19)return null;
 for(const p of points){let g=-Infinity;for(const dx of [-1.12,0,1.12])for(const dz of [-1.12,0,1.12]){const x=p.x+dx,z=p.z+dz;if(profile.waterAt(x,z,.15)||solids.some(b=>hitBox(x,z,b,.1)))return null;g=Math.max(g,profile.heightAt(x,z)+.13)}
  if(p.d>3.4&&roadSample(p.x,p.z))return null;
  const ideal=mix(sample.y,top,clamp(p.d/(len-4),0,1));p.y=p.d<2?mix(sample.y,Math.max(ideal,g),p.d/2):Math.max(ideal,g);
 }
 points[0].y=sample.y+.003;points.at(-1).y=top;
 for(let i=points.length-2;i>0;i--)points[i].y=Math.max(points[i].y,points[i+1].y-(points[i+1].d-points[i].d)*.19);
 for(let i=1;i<points.length-1;i++)points[i].y=Math.max(points[i].y,points[i-1].y-(points[i].d-points[i-1].d)*.19);
 if(points.some((p,i)=>i&&Math.abs(p.y-points[i-1].y)>.19*(p.d-points[i-1].d)+.045))return null;
 return{points,triangles:strip(points,-1.10,1.10),start:points[0],end:points.at(-1),length:len,kind:'regional rail approach'};
}
function propose({profile,roadSample,road,solids,z0,z1,offset,bend}){
 const x0=nearestSection(road,z0).x-offset,x1=nearestSection(road,z1).x-offset,n=Math.ceil(Math.abs(z1-z0)/STEP),pts=[];
 for(let i=0;i<=n;i++){const t=i/n,z=mix(z0,z1,t),u=smooth((Math.abs(z-z0)-30)/(Math.abs(z1-z0)-60)),x=mix(x0,x1,u)+bend*Math.sin(Math.PI*u)**2;pts.push({x,z})}
 const rows=tangentRows(pts),L=rows.at(-1).d;let probes=0;
 for(const p of rows){
  let top=-Infinity;for(const off of [-5.6,-3.6,0,3.6,5.6]){
   const q=sidePoint({...p,y:0},off);if(profile.waterAt(q.x,q.z,.4)||roadSample(q.x,q.z)||solids.some(b=>hitBox(q.x,q.z,b,.3)))return null;
   const h=profile.heightAt(q.x,q.z);if(!Number.isFinite(h))return null;top=Math.max(top,h);probes++;
  }p.floor=top;p.y=top+.86;
 }
 // Level the straight station ends, then propagate the envelope without
 // changing any terrain. The actual visible piers support the resulting grade.
 for(const station of [rows.filter(p=>p.d<=30),rows.filter(p=>p.d>=L-30)]){const y=Math.max(...station.map(p=>p.y));for(const p of station)p.y=y}
 for(let pass=0;pass<2;pass++){for(let i=1;i<rows.length;i++){const a=rows[i-1],b=rows[i];b.y=Math.max(b.y,a.y-MAX_GRADE*(b.d-a.d))}for(let i=rows.length-2;i>=0;i--){const a=rows[i],b=rows[i+1];a.y=Math.max(a.y,b.y-MAX_GRADE*(b.d-a.d))}}
 // Reflatten station ends if envelope propagation has raised them.
 for(const station of [rows.filter(p=>p.d<=28),rows.filter(p=>p.d>=L-28)]){const y=Math.max(...station.map(p=>p.y));for(const p of station)p.y=y}
 const maxGrade=Math.max(...rows.slice(1).map((p,i)=>Math.abs(p.y-rows[i].y)/(p.d-rows[i].d)));
 if(maxGrade>MAX_GRADE+.004)return null;
 let maxSupport=0,minClear=Infinity,maxCurvature=0,scenery=0;
 for(let i=0;i<rows.length;i++){const p=rows[i];maxSupport=Math.max(maxSupport,p.y-profile.heightAt(p.x,p.z));minClear=Math.min(minClear,p.y-p.floor);
  scenery=Math.max(scenery,profile.heightAt(p.x-50,p.z)-p.y);
  if(i){const a=rows[i-1],angle=Math.acos(clamp(a.dx*p.dx+a.dz*p.dz,-1,1));maxCurvature=Math.max(maxCurvature,angle/(p.d-a.d));}}
 if(maxSupport>9||minClear<.80||maxCurvature>1/50)return null;
 const approaches=[surveyApproach({profile,roadSample,solids,road,endpoint:rows[0],dir:1}),surveyApproach({profile,roadSample,solids,road,endpoint:rows.at(-1),dir:-1})];if(approaches.some(a=>!a))return null;
 const stations=[14,L-14].map((d,i)=>{const p=sampleRows(rows,d),id=i?'rail-mountain-overlook':'rail-mountain-foothills',near=i?rows.at(-1):rows[0],a=approaches[i];return {...p,id,zone:i?'mountain-overlook':'mountain-foothills',name:i?'Mountain Overlook rail station':'Mountain Foothills rail station',index:i,arrival:{x:p.x,z:p.z,y:p.y+.935,yaw:i?Math.PI:0,walking:true,rideMode:'walk'},access:a.start,platformY:near.y+.91,y:near.y+.91};});
 const travel=Math.ceil((L-28)/8),score=scenery-maxSupport*.6+Math.abs(bend)*.16;
 return {rows,stations,approaches,length:L,serviceLength:L-28,travel,period:2*(DWELL+travel),maxGrade,maxSupport,minClear,maxCurvature,scenery,probes,score};
}
export function planMountainRail({profile,roadSample,roadSections,solidBounds=[]}){
 if(!profile?.heightAt||!profile?.waterAt||typeof roadSample!=='function'||!roadSections?.length)return null;
 const solids=solidBounds.filter(b=>b.minX<-75&&b.maxX>-250&&b.minZ<-780&&b.maxZ>-1230);
 let best=null;
 for(const [z0,z1] of [[-850,-1160],[-890,-1170],[-820,-1100],[-920,-1180]])for(const offset of [34,45,56])for(const bend of [-10,-18,-5]){
  const p=propose({profile,roadSample,road:roadSections,solids,z0,z1,offset,bend});
  if(p&&(!best||p.score>best.score))best=p;
 }
 return best;
}
export function mountainTrainState(plan,clock,lane){
 if(plan.multiStop)return multiStopState(plan,clock,lane,sampleRows);
 const u=mod(clock+lane*plan.period/2,plan.period),leg=u>=DWELL+plan.travel?1:0,v=u-leg*(DWELL+plan.travel),k=clamp((v-DWELL)/plan.travel,0,1),f=k*k*(3-2*k),direction=leg?-1:1;
 const d=mix(plan.stations[leg].d,plan.stations[1-leg].d,f),p=sampleRows(plan.rows,d),q=sidePoint(p,lane?LANE:-LANE),door=v<DWELL?clamp(Math.min(v,DWELL-v)/.6,0,1):0;
 return {...p,...q,bodyLength:LENGTH,tangent:[p.dx*direction,p.grade*direction,p.dz*direction],station:v<DWELL?leg:null,dwell:v<DWELL,door,direction,lane,yaw:Math.atan2(-p.dz,p.dx),clock,velocity:6*k*(1-k)*plan.serviceLength/plan.travel};
}
export function mountainJourney(plan,spot,destination,clock){
 if(plan.multiStop)return multiStopJourney(plan,spot,destination,clock);
 const a=plan.stations.find(s=>s.id===spot?.station?.id),b=plan.stations.find(s=>s.id===destination);if(!a||!b||a===b||!Number.isFinite(clock))return null;
 let best=null;for(let lane=0;lane<2;lane++){const base=a.index*(DWELL+plan.travel)-lane*plan.period/2,n=Math.floor((clock-base)/plan.period);let start=base+n*plan.period;if(clock>=start+DWELL-.65)start+=plan.period;const boardAt=Math.max(clock,start+.65),departAt=start+DWELL,stopAt=departAt+plan.travel,arriveAt=stopAt+.65,j={line:'regional-shuttle',serviceId:plan.serviceId||'mountain-rail',from:a,to:b,lane,boardAt,departAt,stopAt,arriveAt,period:plan.period};if(!best||j.boardAt<best.boardAt)best=j;}
 return best;
}
export function mountainJourneyPose(plan,j,clock){
 if(!j)return null;const train=mountainTrainState(plan,clock,j.lane),stage=regionalJourneyStage(j,train,clock),sign=j.to.index>j.from.index?1:-1,position=[train.x+train.dx*sign*(LENGTH/2+.15),train.y+1.85+train.grade*sign*LENGTH/2,train.z+train.dz*sign*(LENGTH/2+.15)],target=[position[0]+train.dx*sign*18,position[1]+train.grade*sign*12,position[2]+train.dz*sign*18];
 return {stage,train,position,target,fov:60,station:stage==='arrived'?j.to.name:train.dwell?(plan.multiStop?plan.stations[train.station]?.name:j.from.name):null,underground:false,arrival:stage==='arrived'?j.to.arrival:null};
}
export function createMountainRail(scene,opts){
 const plan=opts.plan||planMountainRail(opts);if(!plan)return null;const {rows,stations,approaches}=plan;
 const root=new T.Group();root.name=plan.rootName||'AIR Mountain Foothills scenic railway · surveyed open guideway';scene.add(root);
 const mats=[],geos=[],textures=[],solids=[],surfaces=[];
 const chunkMetres=plan.chunkMetres||0,railChunks=[],streamRail=!!plan.streamRail,liveRailChunks=new Map();
 if(chunkMetres>0){let a=[rows[0]];for(let i=1;i<rows.length;i++){a.push(rows[i]);if(rows[i].d-a[0].d>=chunkMetres||i===rows.length-1){railChunks.push(a);a=[rows[i]]}}}else railChunks.push(rows);
 const bounds={minX:Infinity,maxX:-Infinity,minZ:Infinity,maxZ:-Infinity};
 for(const list of [rows,...approaches.map(a=>a.points)])for(const p of list){bounds.minX=Math.min(bounds.minX,p.x);bounds.maxX=Math.max(bounds.maxX,p.x);bounds.minZ=Math.min(bounds.minZ,p.z);bounds.maxZ=Math.max(bounds.maxZ,p.z);}
 const mat=(color,roughness=.85,metalness=0)=>{const m=new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide});mats.push(m);return m};
 const concrete=mat(0x8c8d80),stone=mat(0x66675d),ballast=mat(0x888477),rail=mat(0x909a9e,.32,.72),sleeper=mat(0x51504a),paving=mat(0xc2bba9),yellow=mat(0xe0c253),blue=mat(0x214d7c,.45,.25),body=mat(0xb5bbb0,.38,.20),dark=mat(0x2d3336),glass=mat(0x4a788c,.26,.35),lamp=mat(0xf1e6be);
 // Original neutral pebble microtexture, tileable, no new texture fetch.
 const heritage=plan.multiStop&&(plan.serviceId==='west-ridge-sylvan-east-bank'||plan.heritageStations?.length)?createSylvanStationMaterials():null;
 if(heritage){mats.push(...heritage.materials);textures.push(...heritage.textures)}
 const N=128,data=new Uint8Array(N*N*4),hash=(x,y)=>{let n=Math.imul((x+128)%128+13,374761393)^Math.imul((y+128)%128+31,668265263);n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967295};
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const k=(y*N+x)*4,coarse=hash(Math.floor(x/3)*3,Math.floor(y/3)*3),fine=hash(x,y),crack=coarse<.12?-.22:0,shade=Math.max(.36,Math.min(.95,.58+.26*coarse+.12*fine+crack));data[k]=Math.round(255*shade);data[k+1]=Math.round(255*shade*.97);data[k+2]=Math.round(255*shade*.92);data[k+3]=255;}
 const ballastTex=new T.DataTexture(data,N,N,T.RGBAFormat);ballastTex.colorSpace=T.SRGBColorSpace;ballastTex.wrapS=ballastTex.wrapT=T.RepeatWrapping;ballastTex.magFilter=T.LinearFilter;ballastTex.minFilter=T.LinearMipmapLinearFilter;ballastTex.generateMipmaps=true;ballastTex.needsUpdate=true;ballast.map=ballastTex;textures.push(ballastTex);
 const unit=new T.BoxGeometry(1,1,1);geos.push(unit);function mesh(parent,x,y,z,w,h,d,m,name){const o=new T.Mesh(unit,m);o.position.set(x,y,z);o.scale.set(w,h,d);o.name=name;parent.add(o);return o}
 function meshGeometry(g,m,name,parent=root){if(parent===root)geos.push(g);const o=new T.Mesh(g,m);o.name=name;o.receiveShadow=true;parent.add(o);return o}
 function meshTris(tris,m,name,parent=root){return meshGeometry(geom(tris),m,name,parent)}
 function batch(items,m,name,split=true,parent=root){if(!items.length)return;if(chunkMetres>0&&split&&items.length>20){const groups=new Map();for(const p of items){const k=Math.floor(p.x/chunkMetres)+','+Math.floor(p.z/chunkMetres),a=groups.get(k)||[];a.push(p);groups.set(k,a)}for(const a of groups.values())batch(a,m,name,false,parent);return;}const o=new T.InstancedMesh(unit,m,items.length),d=new T.Object3D();items.forEach((p,i)=>{d.position.set(p.x,p.y,p.z);d.scale.set(p.w,p.h,p.depth);d.rotation.set(0,p.yaw||0,0);d.updateMatrix();o.setMatrixAt(i,d.matrix)});o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere();o.name=name;parent.add(o)}
 function spanBox(a,b,half,low,high,kind){
  const axl=a.x+a.dz*-half,axr=a.x+a.dz*half,bxl=b.x+b.dz*-half,bxr=b.x+b.dz*half,
   azl=a.z-a.dx*-half,azr=a.z-a.dx*half,bzl=b.z-b.dx*-half,bzr=b.z-b.dx*half;
  return {minX:Math.min(axl,axr,bxl,bxr),maxX:Math.max(axl,axr,bxl,bxr),minZ:Math.min(azl,azr,bzl,bzr),maxZ:Math.max(azl,azr,bzl,bzr),minY:Math.min(a.y,b.y)+low,maxY:Math.max(a.y,b.y)+high,kind}
 }
 if(!streamRail)for(const part of railChunks){meshGeometry(stripGeometry(part,-5.45,5.45,-.07),concrete,'Continuous actual mountain rail bed');
 for(const side of [-1,1])meshGeometry(fasciaGeometry(part,side*5.45,-.07,.57),stone,'Grounded stone guideway fascia');}
 for(let i=1;i<rows.length;i+=3){const a=rows[i-1],b=rows[Math.min(rows.length-1,i+2)];solids.push(spanBox(a,b,5.45,-.64,-.07,'Mountain rail bed'))}
 const bufferOwnership=[[],[]];
 for(const lane of [-LANE,LANE]){
  if(!streamRail)for(const part of railChunks)meshGeometry(stripGeometry(part,lane-1.42,lane+1.42,.015),ballast,'Curved gravel ballast');
  const ties=[];if(!streamRail)for(let d=.25;d<plan.length;d+=.62){const p=sampleRows(rows,d),q=sidePoint(p,lane,.075);ties.push({...q,w:.19,h:.12,depth:2.23,yaw:Math.atan2(-p.dz,p.dx)})}batch(ties,sleeper,'Curved rail sleepers');
  for(const gauge of [-.72,.72]){
   const off=lane+gauge;if(!streamRail)for(const part of railChunks){meshGeometry(stripGeometry(part,off-.055,off+.055,.232),rail,'Actual continuous curved running rail');
   for(const side of [-1,1])meshGeometry(fasciaGeometry(part,off+side*.055,.232,.115),rail,'Running rail web');}
  }
  for(const [i,end] of [rows[0],rows.at(-1)].entries()){const q=sidePoint(end,lane),b=mesh(root,q.x,q.y+.65,q.z,.46,1.10,2.30,rail,'Terminal buffer stop');b.rotation.y=Math.atan2(-end.dz,end.dx);const solid=box(q.x,q.y+.65,q.z,Math.abs(end.dx)*.46+Math.abs(end.dz)*2.30,1.10,Math.abs(end.dz)*.46+Math.abs(end.dx)*2.30,'Rail buffer stop');solids.push(solid);bufferOwnership[i].push({mesh:b,solid});}
 }
 const piers=[],pierWidth=plan.pierWidth||1.4,pierDepth=plan.pierWidth||1.45,pierDs=plan.pierDs||Array.from({length:Math.ceil(plan.length/7.5)},(_,i)=>4+i*7.5).filter(d=>d<plan.length);for(const d of pierDs){const p=sampleRows(rows,d),ground=opts.profile.heightAt(p.x,p.z)-.16,h=p.y-.64-ground;if(h>.08){piers.push({x:p.x,y:ground+h/2,z:p.z,w:pierWidth,h,depth:pierDepth});solids.push(box(p.x,ground+h/2,p.z,pierWidth,h,pierDepth,'Surveyed masonry rail pier'))}}
 if(plan.bridgePiers)for(const b of plan.bridgePiers){const x=(b.minX+b.maxX)/2,y=(b.minY+b.maxY)/2,z=(b.minZ+b.maxZ)/2;piers.push({x,y,z,w:b.maxX-b.minX,h:b.maxY-b.minY,depth:b.maxZ-b.minZ});solids.push({...b,kind:'Surveyed masonry rail bridge pier'})}
 if(!streamRail)batch(piers,stone,'Actual ground-supported mountain railway piers');
 // Geometry is created only for nearby surveyed sections and disposed when
 // left behind. The immutable floor/reserve/collision index remains queryable.
 const chunkMeta=railChunks.map((r,i)=>({r,i,x:(r[0].x+r.at(-1).x)/2,z:(r[0].z+r.at(-1).z)/2,piers:[],bridgeParts:[],bridgeCables:[]}));
 if(plan.railStructures){const nearest=(x,z)=>chunkMeta.reduce((a,c)=>Math.hypot(x-c.x,z-c.z)<Math.hypot(x-a.x,z-a.z)?c:a);for(const b of plan.railStructures.parts){const x=(b.minX+b.maxX)/2,z=(b.minZ+b.maxZ)/2;nearest(x,z).bridgeParts.push({x,y:(b.minY+b.maxY)/2,z,w:b.maxX-b.minX,h:b.maxY-b.minY,depth:b.maxZ-b.minZ})}
  for(const {a,b} of plan.railStructures.cables){const x=(a.x+b.x)/2,z=(a.z+b.z)/2;nearest(x,z).bridgeCables.push({a,b,x,z})}solids.push(...plan.railStructures.colliders)
 }
 if(streamRail){let k=0;for(const p of piers){while(k+1<chunkMeta.length&&Math.hypot(p.x-chunkMeta[k+1].x,p.z-chunkMeta[k+1].z)<Math.hypot(p.x-chunkMeta[k].x,p.z-chunkMeta[k].z))k++;chunkMeta[k].piers.push(p)}}
 let builtRailChunks=0,removedRailChunks=0,lastChunkKey='';
 function loadRailChunk(c){const g=new T.Group();g.name='Streamed railway physical chunk '+c.i;root.add(g);const part=c.r;
  meshGeometry(stripGeometry(part,-5.45,5.45,-.07),concrete,'Continuous actual mountain rail bed',g);
  for(const sign of [-1,1])meshGeometry(fasciaGeometry(part,sign*5.45,-.07,.57),stone,'Grounded stone guideway fascia',g);
  for(const lane of [-LANE,LANE]){meshGeometry(stripGeometry(part,lane-1.42,lane+1.42,.015),ballast,'Curved gravel ballast',g);
   const ties=[];for(let i=Math.max(0,Math.ceil((part[0].d-.25)/.62)),d=.25+i*.62;d<part.at(-1).d;d=.25+(++i)*.62){const p=sampleRows(rows,d),q=sidePoint(p,lane,.075);ties.push({...q,w:.19,h:.12,depth:2.23,yaw:Math.atan2(-p.dz,p.dx)})}batch(ties,sleeper,'Curved rail sleepers',false,g);
   for(const gauge of [-.72,.72]){const off=lane+gauge;meshGeometry(stripGeometry(part,off-.055,off+.055,.232),rail,'Actual continuous curved running rail',g);for(const sign of [-1,1])meshGeometry(fasciaGeometry(part,off+sign*.055,.232,.115),rail,'Running rail web',g)}
  }batch(c.piers,stone,'Actual ground-supported mountain railway piers',false,g);batch(c.bridgeParts,concrete,'Actual Sylvan rail bridge pylons and anchors',false,g);
  if(c.bridgeCables.length){const o=new T.InstancedMesh(unit,rail,c.bridgeCables.length),d=new T.Object3D(),up=new T.Vector3(0,1,0);for(const [i,{a,b}] of c.bridgeCables.entries()){const delta=new T.Vector3(b.x-a.x,b.y-a.y,b.z-a.z);d.position.set((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);d.quaternion.setFromUnitVectors(up,delta.clone().normalize());d.scale.set(.105,delta.length(),.105);d.updateMatrix();o.setMatrixAt(i,d.matrix)}o.computeBoundingSphere();o.name='Actual Sylvan cable-stayed rail bridge cables';g.add(o)}
  liveRailChunks.set(c.i,g);builtRailChunks++;
 }
 function dropRailChunk(id){const g=liveRailChunks.get(id);if(!g)return;g.removeFromParent();g.traverse(o=>{if(o.geometry&&o.geometry!==unit)o.geometry.dispose();if(o.isInstancedMesh)o.dispose()});liveRailChunks.delete(id);removedRailChunks++}
 function streamAt(p){if(!streamRail||!p)return;const k=Math.floor(p.x/160)+','+Math.floor(p.z/160);if(k===lastChunkKey)return;lastChunkKey=k;const want=new Set();for(const c of chunkMeta)if(Math.hypot(c.x-p.x,c.z-p.z)<1700)want.add(c.i);for(const id of liveRailChunks.keys())if(!want.has(id))dropRailChunk(id);for(const id of want)if(!liveRailChunks.has(id))loadRailChunk(chunkMeta[id]);}

 function platformRows(i){if(plan.platformRanges){const [a,b]=plan.platformRanges[i],sub=[sampleRows(rows,a),...rows.filter(p=>p.d>a&&p.d<b),sampleRows(rows,b)];if(i===0){const p=sub[0];sub.unshift({...p,x:p.x-p.dx*3.7,z:p.z-p.dz*3.7})}if(i===stations.length-1){const p=sub.at(-1);sub.push({...p,x:p.x+p.dx*3.7,z:p.z+p.dz*3.7})}return sub}const extension=i&&plan.serviceId==="cedar-east-country-rail"?34:28;const sub=i?rows.filter(p=>p.d>=plan.length-extension):rows.filter(p=>p.d<=28),p=i?rows.at(-1):rows[0],extra={...p,x:p.x+p.dx*(i?3.7:-3.7),z:p.z+p.dz*(i?3.7:-3.7)};return i?[...sub,extra]:[extra,...sub]}
 for(const s of stations){const stationHeritage=heritage&&(!plan.heritageStations||plan.heritageStations.includes(s.id))?heritage:null,pr=platformRows(s.index),tri=strip(pr,-PLAT,PLAT,.91);meshTris(tri,stationHeritage?.platform||paving,'Mountain station physical island');surfaces.push({triangles:tri,kind:'regional rail platform'});for(const side of [-1,1]){meshGeometry(stationHeritage?mapSylvanMasonryUV(fasciaGeometry(pr,side*PLAT,.91,.48),s.dx,s.dz):fasciaGeometry(pr,side*PLAT,.91,.48),stationHeritage?.masonry||stone,'Physical platform fascia');meshGeometry(stripGeometry(pr,side*(PLAT-.18)-.055,side*(PLAT-.18)+.055,.925),yellow,'Platform tactile warning edge')}
  const c={...s,y:s.platformY};for(const along of [-9,9]){
   const p={...c,x:c.x+c.dx*along,z:c.z+c.dz*along},q=sidePoint(p,-1.34,1.55);solids.push(box(q.x,q.y,q.z,.20,3.1,.20,'Station canopy column'));
  }
  // Same conservative physical envelope; only the original visual kit changes.
  solids.push(box(c.x,c.y+3.15,c.z,Math.abs(s.dx)*24+Math.abs(s.dz)*3.55,.18,Math.abs(s.dz)*24+Math.abs(s.dx)*3.55,'Station canopy roof'));
  const stationVisual=createRegionalStationArchitecture(s,plan);root.add(stationVisual.root);mats.push(...stationVisual.materials);geos.push(...stationVisual.geometries);textures.push(...stationVisual.textures);
 }
 const approachOwnership=new Map(),disabledApproaches=new Set(),disabledApproachSolids=new Set();
 for(const a of approaches){const approachHeritage=heritage&&(!plan.heritageStations||plan.heritageStations.includes(stations[approaches.indexOf(a)]?.id))?heritage:null,childStart=root.children.length,solidStart=solids.length;meshTris(a.triangles,approachHeritage?.platform||paving,'Physical mountain station approach');surfaces.push(a);
  for(const side of [-1,1])meshGeometry(fasciaGeometry(a.points,side*1.10,0,.25),stone,'Ramp stone edge');
  const props=[];if(a.manualSupports){for(const b of a.supportBoxes){props.push({x:(b.minX+b.maxX)/2,y:(b.minY+b.maxY)/2,z:(b.minZ+b.maxZ)/2,w:b.maxX-b.minX,h:b.maxY-b.minY,depth:b.maxZ-b.minZ});solids.push(b)}}else for(let i=3;i<a.points.length-2;i+=5){const p=a.points[i],ground=opts.profile.heightAt(p.x,p.z)-.12,h=p.y-.24-ground;if(h>.1){props.push({x:p.x,y:ground+h/2,z:p.z,w:.35,h,depth:.35});solids.push(box(p.x,ground+h/2,p.z,.35,h,.35,'Actual ramp support'))}}batch(props,stone,'Mountain pedestrian ramp supports');
  if(a.guardSegments?.length){const o=new T.InstancedMesh(unit,rail,a.guardSegments.length*2),d=new T.Object3D(),up=new T.Vector3(0,1,0);for(const [i,{a:A,b:B}] of a.guardSegments.entries()){const delta=new T.Vector3(B.x-A.x,B.y-A.y,B.z-A.z);d.position.set((A.x+B.x)/2,(A.y+B.y)/2,(A.z+B.z)/2);d.quaternion.setFromUnitVectors(up,delta.clone().normalize());d.scale.set(.075,delta.length()+.05,.075);d.updateMatrix();o.setMatrixAt(i*2,d.matrix);d.position.set(A.x,A.y-.4,A.z);d.quaternion.identity();d.scale.set(.07,.82,.07);d.updateMatrix();o.setMatrixAt(i*2+1,d.matrix)}o.computeBoundingSphere();o.name='Actual guarded Sylvan pedestrian footbridge';root.add(o);solids.push(...a.guardBoxes)}
  approachOwnership.set(a,{meshes:root.children.slice(childStart),solids:solids.slice(solidStart)});
 }
 const cabGeo=new RoundedBoxGeometry(.24,1.55,WIDTH,2,.10),roofGeo=new RoundedBoxGeometry(LENGTH-.12,.20,WIDTH+.06,2,.086);geos.push(cabGeo,roofGeo);
 function shaped(parent,geometry,m,x,y,z,name){const o=new T.Mesh(geometry,m);o.position.set(x,y,z);o.name=name;parent.add(o);return o}
 const trains=[],doorBatches=[],wheelGeo=new T.CylinderGeometry(.29,.29,.18,12);wheelGeo.rotateX(Math.PI/2);geos.push(wheelGeo);
 for(let lane=0;lane<2;lane++){
  const g=new T.Group();g.name='Actual scenic blue mountain passenger train '+lane;root.add(g);trains.push(g);
  mesh(g,0,.70,0,LENGTH,.26,WIDTH,dark,'Train underframe');mesh(g,0,.90,0,LENGTH-.12,.06,WIDTH,body,'Cabin floor');shaped(g,roofGeo,blue,0,2.50,0,'Rounded blue carriage roof');mesh(g,0,2.60,0,6.8,.055,.45,dark,'Low profile rooftop ventilator');
  for(const end of [-1,1]){shaped(g,cabGeo,blue,end*4.88,1.60,0,'Rounded blue cab face');mesh(g,end*5.005,1.33,0,.026,.11,WIDTH-.10,body,'Cab contrasting stripe');mesh(g,end*5.002,.93,0,.024,.30,.74,dark,'Cab lower radiator grille');mesh(g,end*5.005,1.86,0,.045,.72,WIDTH-.24,glass,'Large cab windscreen');for(const z of [-.72,.72])mesh(g,end*5.01,.76,z,.045,.19,.24,lamp,'Train headlamp')}
  const doors=[];for(const side of [-1,1]){
   mesh(g,0,.74,side*(WIDTH/2+.007),LENGTH-.25,.26,.05,blue,'Blue carriage livery');
   for(const [a,b] of [[-4.8,-.6],[.6,4.8]])mesh(g,(a+b)/2,1.66,side*(WIDTH/2-.065),b-a,1.50,.13,body,'Passenger side wall');
   for(const px of [-3.65,-2,2,3.65]){mesh(g,px,1.82,side*(WIDTH/2-.024),1.32,.75,.045,dark,'Passenger window frame');mesh(g,px,1.82,side*(WIDTH/2+.015),1.20,.63,.045,glass,'Passenger window');}
   mesh(g,0,2.38,side*(WIDTH/2-.065),1.2,.14,.13,body,'Door header');for(const px of [-.64,.64])mesh(g,px,1.60,side*(WIDTH/2-.025),.065,1.43,.10,dark,'Door frame');
   for(const d of [-1,1])doors.push({side,d,home:d*.30,open:side===(lane===0?-1:1)});
  }
  const wheels=new T.InstancedMesh(wheelGeo,rail,8),dummy=new T.Object3D();let wi=0;for(const px of [-3.65,-2.65,2.65,3.65])for(const z of [-.72,.72]){dummy.position.set(px,.525,z);dummy.updateMatrix();wheels.setMatrixAt(wi++,dummy.matrix)}wheels.computeBoundingSphere();g.add(wheels);
  const leaves=new T.InstancedMesh(unit,blue,doors.length),windows=new T.InstancedMesh(unit,glass,doors.length);leaves.name='Actual mountain station sliding doors';windows.name='Moving door glazing';g.add(leaves,windows);doorBatches.push({doors,leaves,windows,dummy,last:-1});
  const groups=new Map();for(const o of [...g.children])if(o.geometry===unit&&!o.isInstancedMesh){const list=groups.get(o.material)||[];list.push(o);groups.set(o.material,list)}
  for(const [m,list] of groups){if(list.length<2)continue;const o=new T.InstancedMesh(unit,m,list.length);list.forEach((p,i)=>{p.updateMatrix();o.setMatrixAt(i,p.matrix);g.remove(p)});o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere();g.add(o)}
 }
 const u=new T.Vector3(0,1,0),f=new T.Vector3(),up=new T.Vector3(),r=new T.Vector3(),mx=new T.Matrix4();let clock=0,closed=false;let externalTrainSampler=null;
 // Longer rolling stock is scoped exclusively to the real Cedar through
 // service, after its route/doors/terminal clearances have been surveyed.
 // Geometry/materials are shared; instance matrices (animated doors) are not.
 const extras=[[],[]],couplers=[[],[]],couplerAxis=new T.Vector3(1,0,0),v0=new T.Vector3(),v1=new T.Vector3(),dv=new T.Vector3();
 function setExternalConsist(enabled){
  if(enabled&&extras[0].length)return true;
  if(!enabled){for(const arr of extras)for(const e of arr){e.group.removeFromParent();e.group.traverse(o=>{if(o.isInstancedMesh)o.dispose()})}for(const arr of extras)arr.length=0;for(const arr of couplers)for(const o of arr)o.removeFromParent();for(const arr of couplers)arr.length=0;return true}
  for(let lane=0;lane<2;lane++){
   for(const coach of [0,2]){
    const group=trains[lane].clone(true);group.name='Actual Cedar coupled passenger coach '+lane+'-'+coach;group.userData.cedarCoupledCoach=true;root.add(group);
    const leaves=group.getObjectByName('Actual mountain station sliding doors'),windows=group.getObjectByName('Moving door glazing');
    if(!leaves||!windows||leaves.instanceMatrix===doorBatches[lane].leaves.instanceMatrix||windows.instanceMatrix===doorBatches[lane].windows.instanceMatrix){group.removeFromParent();setExternalConsist(false);return false}
    extras[lane].push({group,coach,batch:{doors:doorBatches[lane].doors,leaves,windows,dummy:new T.Object3D(),last:-1}});
   }
   for(let i=0;i<2;i++){const o=mesh(root,0,0,0,1,.14,.16,dark,'Physical articulated Cedar carriage coupler');couplers[lane].push(o)}
  }return true
 }
 function setPose(g,train,b){
  if(train.trainId){g.userData.cedarTrainId=train.trainId;g.userData.cedarCoachIndex=train.coach??1;g.userData.cedarDirection=train.direction;g.userData.cedarDwell=train.dwell;g.userData.cedarStation=train.station;}g.position.set(train.x,train.y,train.z);f.set(train.dx,train.grade,train.dz).normalize();r.crossVectors(f,u).normalize();up.crossVectors(r,f).normalize();mx.makeBasis(f,up,r);g.quaternion.setFromRotationMatrix(mx);
  if(b.last!==train.door){b.last=train.door;b.doors.forEach((d,j)=>{const px=d.home+d.d*.60*(d.open?train.door:0),o=b.dummy;o.position.set(px,1.60,d.side*(WIDTH/2+.02));o.scale.set(.595,1.40,.05);o.updateMatrix();b.leaves.setMatrixAt(j,o.matrix);o.position.set(px,1.88,d.side*(WIDTH/2+.05));o.scale.set(.43,.52,.035);o.updateMatrix();b.windows.setMatrixAt(j,o.matrix)});for(const o of [b.leaves,b.windows]){o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere()}}
 }
 function update(t,state){if(Number.isFinite(t))clock=t;root.visible=!state||hitBox(state.x,state.z,bounds,900);if(streamRail)streamAt(state);if(!root.visible)return;for(let i=0;i<2;i++){
  const train=externalTrainSampler?externalTrainSampler(clock,i):mountainTrainState(plan,clock,i),g=trains[i];setPose(g,train,doorBatches[i]);
  for(const e of extras[i]){const p=train.coaches?.[e.coach];e.group.visible=!!p;if(p)setPose(e.group,p,e.batch)}
  for(const [k,o] of couplers[i].entries()){
   const p=train.coaches?.[k],q=train.coaches?.[k+1];o.visible=!!p&&!!q;if(!o.visible)continue;
   v0.set(p.x+p.dx*5,p.y+.75+p.grade*5,p.z+p.dz*5);v1.set(q.x-q.dx*5,q.y+.75-q.grade*5,q.z-q.dz*5);dv.subVectors(v1,v0);const n=dv.length();o.position.copy(v0).addScaledVector(dv,.5);o.scale.set(n+.04,.14,.16);o.quaternion.setFromUnitVectors(couplerAxis,dv.normalize());
  }
 }}
 // Independent inactive through rolling stock. Reuse this line's existing
 // original licensed meshes/materials but NEVER change its live train count,
 // sampler, clock or matrices. The caller owns the separate root and clock.
 function createIndependentThroughConsists(parent){
  if(!parent?.add)return null;const groupRoot=new T.Group();groupRoot.name='INACTIVE independent national three-coach passenger trains';parent.add(groupRoot);const groups=[[],[]],links=[[],[]];let independentClosed=false;
  for(let lane=0;lane<2;lane++){for(let coach=0;coach<3;coach++){const group=trains[lane].clone(true),leaves=group.getObjectByName('Actual mountain station sliding doors'),windows=group.getObjectByName('Moving door glazing');if(!leaves||!windows||leaves.instanceMatrix===doorBatches[lane].leaves.instanceMatrix||windows.instanceMatrix===doorBatches[lane].windows.instanceMatrix){groupRoot.removeFromParent();groupRoot.traverse(o=>{if(o.isInstancedMesh)o.dispose();});return null;}group.name='Inactive national through coach '+lane+'-'+coach;group.visible=false;groupRoot.add(group);groups[lane].push({group,batch:{doors:doorBatches[lane].doors,leaves,windows,dummy:new T.Object3D(),last:-1}});}for(let i=0;i<2;i++){const link=mesh(groupRoot,0,0,0,1,.14,.16,dark,'Inactive articulated national rail coupler');link.visible=false;links[lane].push(link);}}
  function update(clock,player,sampler){if(independentClosed||typeof sampler!=='function')return;for(let lane=0;lane<2;lane++){const train=sampler(lane,clock),visible=train?.coaches?.length===3&&(!player||Math.hypot(player.x-train.x,player.z-train.z)<1700);for(const [i,e] of groups[lane].entries()){e.group.visible=visible;if(visible)setPose(e.group,train.coaches[i],e.batch);}for(const [i,o] of links[lane].entries()){o.visible=visible;if(!visible)continue;const p=train.coaches[i],q=train.coaches[i+1];v0.set(p.x+p.dx*5,p.y+.75+p.grade*5,p.z+p.dz*5);v1.set(q.x-q.dx*5,q.y+.75-q.grade*5,q.z-q.dz*5);dv.subVectors(v1,v0);const n=dv.length();o.position.copy(v0).addScaledVector(dv,.5);o.scale.set(n+.04,.14,.16);o.quaternion.setFromUnitVectors(couplerAxis,dv.normalize());}}}
  function dispose(){if(independentClosed)return;independentClosed=true;groupRoot.removeFromParent();groupRoot.traverse(o=>{if(o.isInstancedMesh)o.dispose();});}return{candidate:true,live:false,root:groupRoot,groups,links,update,dispose};
 }
 // Fixed local walkable triangle buckets: queries elsewhere in the country cost
 // one map lookup instead of scanning an entire rail service on every frame.
 const walkCells=new Map(),walkCell=8;
 for(const a of surfaces)for(const t of a.triangles){
  const x0=Math.floor(Math.min(...t.map(p=>p.x))/walkCell),x1=Math.floor(Math.max(...t.map(p=>p.x))/walkCell),z0=Math.floor(Math.min(...t.map(p=>p.z))/walkCell),z1=Math.floor(Math.max(...t.map(p=>p.z))/walkCell);
  for(let i=x0;i<=x1;i++)for(let j=z0;j<=z1;j++){const k=i+','+j,list=walkCells.get(k)||[];list.push({t,kind:a.kind,source:a});walkCells.set(k,list)}
 }
 function walkSurface(x,z,opts={}){let best=null;for(const a of walkCells.get(Math.floor(x/walkCell)+','+Math.floor(z/walkCell))||[]){if(disabledApproaches.has(a.source))continue;const y=triangleY(x,z,...a.t);if(y===null||Number.isFinite(opts.priorY)&&Math.abs(y-opts.priorY+.025)>.5||Number.isFinite(opts.spawnFromY)&&y>opts.spawnFromY+.1)continue;if(!best||y>best.y)best={y,kind:a.kind}}return best}
 function stationNear(state){if(!finite(state)||state.rideMode!=='walk'||state.walking===false)return null;const s=stations.find(s=>Math.abs(state.y-s.platformY)<.42&&Math.abs((state.x-s.x)*s.dx+(state.z-s.z)*s.dz)<7&&Math.abs((state.x-s.x)*s.dz-(state.z-s.z)*s.dx)<PLAT-.25);return s?{station:s,kind:'platform'}:null}
 const cells=new Map();for(const [list,w] of [[rows,7.4],...approaches.map(a=>[a.points,2.9])])for(const p of list){const k=Math.floor(p.x/20)+','+Math.floor(p.z/20),a=cells.get(k)||[];a.push({x:p.x,z:p.z,w});cells.set(k,a)}
 function reserve(x,z,m=0){
  // All indexed centreline/approach points are inside bounds, with exact
  // radii 7.4m and 2.9m. Eight metres plus the finite nonnegative query margin
  // conservatively encloses every possible hit, including rounded edges.
  // Distant routes need no cell-key allocations or point scan. Preserve the
  // existing exact local query for all candidates and unusual margins.
  if(Number.isFinite(x)&&Number.isFinite(z)&&Number.isFinite(m)&&m>=0&&!hitBox(x,z,bounds,m+8))return false;
  const n=Math.ceil((m+8)/20),i=Math.floor(x/20),j=Math.floor(z/20);for(let a=i-n;a<=i+n;a++)for(let b=j-n;b<=j+n;b++)if((cells.get(a+','+b)||[]).some(p=>Math.hypot(x-p.x,z-p.z)<p.w+m))return true;return false}
 const solidCells=new Map(),solidCell=20;for(const b of solids)for(let i=Math.floor(b.minX/solidCell);i<=Math.floor(b.maxX/solidCell);i++)for(let j=Math.floor(b.minZ/solidCell);j<=Math.floor(b.maxZ/solidCell);j++){const k=i+','+j,a=solidCells.get(k)||[];a.push(b);solidCells.set(k,a)}
 function nearObstacles(x,z,m=8){if(!hitBox(x,z,bounds,m+10))return [];const set=new Set();for(let i=Math.floor((x-m)/solidCell);i<=Math.floor((x+m)/solidCell);i++)for(let j=Math.floor((z-m)/solidCell);j<=Math.floor((z+m)/solidCell);j++)for(const b of solidCells.get(i+','+j)||[])if(!disabledApproachSolids.has(b)&&hitBox(x,z,b,m))set.add(b);const out=[...set];for(let i=0;i<2;i++){const p=mountainTrainState(plan,clock,i);
  // Narrow longitudinal slices stay conservative around the TRUE angled
  // carriage, instead of one broad rotated AABB that blocks an island
  // platform along its entire width at non-cardinal station bearings.
  const slices=plan.serviceId?10:1,span=(LENGTH+.10)/slices,w=Math.abs(p.dx)*span+Math.abs(p.dz)*(WIDTH+.10),d=Math.abs(p.dz)*span+Math.abs(p.dx)*(WIDTH+.10);
  for(let k=0;k<slices;k++){const along=(k+.5-slices/2)*span,b=box(p.x+p.dx*along,p.y+p.grade*along+HEIGHT/2,p.z+p.dz*along,w,HEIGHT+Math.abs(p.grade)*span,d,'Mountain passenger train');if(hitBox(x,z,b,m))out.push(b)}
 }return out}
 update(0);
 return {root,plan,stations,mapPaths:[rows],createIndependentThroughConsists,setExternalConsist,setTerminalBufferDisabled(index,disabled){const owned=bufferOwnership[index];if(!owned?.length)return false;for(const q of owned){q.mesh.visible=!disabled;disabled?disabledApproachSolids.add(q.solid):disabledApproachSolids.delete(q.solid);}return true;},terminalBufferObstacles:index=>bufferOwnership[index]?.map(q=>q.solid)||[],setExternalTrainSampler(sampler){externalTrainSampler=typeof sampler==="function"?sampler:null;},approachObstacles:index=>approachOwnership.get(approaches[index])?.solids||[],setApproachDisabled(index,disabled){const a=approaches[index],o=approachOwnership.get(a);if(!o)return false;for(const mesh of o.meshes)mesh.visible=!disabled;for(const b of o.solids)disabled?disabledApproachSolids.add(b):disabledApproachSolids.delete(b);disabled?disabledApproaches.add(a):disabledApproaches.delete(a);return true;},destinationsFor:spot=>stations.filter(s=>s.id!==spot?.station?.id&&stations.some(q=>q.id===spot?.station?.id)),stationNear,planJourney:(spot,dest,t)=>mountainJourney(plan,spot,dest,t),journeyPose:(j,t)=>mountainJourneyPose(plan,j,t),walkSurface,nearObstacles,reserve,update,dispose(){if(closed)return;closed=true;setExternalConsist(false);for(const id of [...liveRailChunks.keys()])dropRailChunk(id);root.removeFromParent();geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());textures.forEach(t=>t.dispose())},stats:{stations:stations.length,guidewayTracks:2,trainCount:2,length:plan.length,serviceLength:plan.serviceLength,walkMetres:approaches.reduce((n,a)=>n+a.length,0),maxGrade:plan.maxGrade,maxSupport:plan.maxSupport,scenery:plan.scenery,probes:plan.probes,underground:false,railChunks:railChunks.length,get activeChunks(){return streamRail?liveRailChunks.size:railChunks.length},get activeGeometryBytes(){let n=0;for(const g of liveRailChunks.values())g.traverse(o=>{if(o.geometry&&o.geometry!==unit){for(const a of Object.values(o.geometry.attributes))n+=a.array.byteLength;n+=o.geometry.index?.array.byteLength||0}if(o.isInstancedMesh)n+=o.instanceMatrix.array.byteLength});return n},get activeRailMeshes(){let n=0;for(const g of liveRailChunks.values())g.traverse(o=>{if(o.isMesh)n++});return n},get builtChunks(){return builtRailChunks},get removedChunks(){return removedRailChunks},sourceDraws:(()=>{let n=0;root.traverse(o=>{if(o.isMesh)n++});return n})()}};
}
