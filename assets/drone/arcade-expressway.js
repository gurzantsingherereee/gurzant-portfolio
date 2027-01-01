// Optional fictional arcade-speed road: one surveyed, physically connected
// northern corridor, not a claim that the entire continental map is paved.
// No teleport or driving override; the existing swept controller owns motion.
import * as T from 'three';
import {createApexRoadside} from './apex-roadside.js';
export const ARCADE_EXPRESSWAY_ID='northern-apex-expressway';
export const ARCADE_RUN_METRES=4000;
const HALF=10, STEP=5, JOIN=60, MAX_GRADE=.095, LIMIT_GRADE_CHANGE=.012;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
const choose=(a,b)=>!a?b:!b?a:a.y>b.y?a:b;
export function planArcadeExpressway(base,connector){
 if(!base?.heightAt||!base?.waterAt||!connector?.last||!connector?.loop)return null;
 // Begin on the actual tangent shared with the scenic loop, just before
 // the existing east bend. A real overlapping T-road, not an isolated pad.
 const head=connector.loop.sections.find((p,i,all)=>p.z<=connector.last.z-27&&Math.abs(p.x-connector.last.x)<.01&&all[i+1]?.dx>0)
   ??connector.loop.sections.filter(p=>Math.abs(p.x-connector.last.x)<.01&&p.d<60).at(-1);
 if(!head)return null;
 const x=head.x,z0=head.z,n=Math.ceil(ARCADE_RUN_METRES/STEP),length=ARCADE_RUN_METRES,zEnd=z0-length;
 const y0=connector.sample(x,z0)?.y;if(!Number.isFinite(y0))return null;
 const half=d=>mix(3,HALF,smooth((d-35)/65));
 // All pavement/shoulder/turnaround must be dry in the actual profile.
 for(let d=0;d<=length+26;d+=2.5){
  const w=d>length-18?25:half(d)+30;
  for(const dx of [-w,-w/2,0,w/2,w])if(base.waterAt(x+dx,z0-d,1))return null;
 }
 const sections=[];let slope=0;
 for(let i=0;i<=n;i++){
  const d=i*length/n,z=z0-d,w=half(d),natural=base.heightAt(x,z);
  if(!Number.isFinite(natural))return null;
  let y=y0;
  if(i){
   const old=sections[i-1],span=d-old.d;
   // At the branching transition, keep road above any actual inherited
   // paving while respecting the existing route's smooth grade.
   const inherited=d<JOIN?Math.max(...[-w,0,w].map(dx=>connector.sample(x+dx,z)?.y??-Infinity)):-Infinity;
   const desired=d>=length-30?old.y:Math.max(natural+.9,inherited+.009);
   // The shared turning road rises through the branch (up to .105
   // longitudinally). Match its real upper cross-section on our first
   // short low-speed approach instead of dropping through its edge.
   if(d<=20&&Number.isFinite(inherited)){
    y=Math.max(old.y-.10*span,inherited+.006);
    if(Math.abs(y-old.y)>span*.135)return null;
    slope=(y-old.y)/span;
   }else{
    const grade=d<50?.125:MAX_GRADE;
    const goal=clamp((desired-old.y)/span,-grade,grade);
    slope=clamp(clamp(goal,slope-LIMIT_GRADE_CHANGE,slope+LIMIT_GRADE_CHANGE),-grade,grade);
    y=old.y+slope*span;
   }
   if(d>length-30&&Math.abs(slope)>.02)return null;
  }
  sections.push({x,z,y,d,half:w,dx:0,dz:-1,left:{x:x-w,z,y},right:{x:x+w,z,y}});
 }
 const terminal=sections.at(-1),radius=22;
 const polygon=Array.from({length:48},(_,i)=>{const a=i*Math.PI/24;return {x:x+Math.cos(a)*radius,y:terminal.y+.008,z:zEnd+Math.sin(a)*radius};});
 const endTrig=polygon.map((p,i)=>[{...terminal,y:terminal.y+.008},p,polygon[(i+1)%polygon.length]]);
 function at(d){const f=clamp(d/length*n,0,n),i=Math.min(n-1,Math.floor(f)),a=sections[i],b=sections[i+1],u=f-i;return {y:mix(a.y,b.y,u),w:mix(a.half,b.half,u)};}
 function endInside(px,pz){
  const dx=px-x,dz=pz-zEnd,a=Math.atan2(dz,dx),angular=Math.PI/24;
  const angle=(a%angular+angular)%angular-angular/2,limit=radius*Math.cos(angular/2)/Math.cos(angle);
  return Math.hypot(dx,dz)<=limit+.000001;
 }
 function sample(px,pz){
  const d=z0-pz;if(d<-.000001||d>length+radius+.001)return null;
  const q=at(d);
  const onMain=d<=length+.000001&&Math.abs(px-x)<=q.w+.000001,onEnd=endInside(px,pz);
  if(onMain||onEnd)return {y:Math.max(onMain?q.y:-Infinity,onEnd?terminal.y+.008:-Infinity),kind:'road',material:'asphalt',route:ARCADE_EXPRESSWAY_ID};
  return null;
 }
 function roadNear(px,pz,margin=0){const d=z0-pz,q=at(d);return d>=-margin&&d<=length+margin&&Math.abs(px-x)<=q.w+margin||Math.hypot(px-x,pz-zEnd)<=radius+margin;}
 function combinedSample(px,pz){return choose(base.roadAt?.(px,pz),sample(px,pz));}
 function heightAt(px,pz){
  // 14m physical terrain triangles need at least a 25m core shoulder
  // below the pavement. Flare outside smoothly. Old geometry is not raised.
  const d=z0-pz;
  if(d<-4||d>length+radius+38||Math.abs(px-x)>radius+40)return base.heightAt(px,pz);
  const q=at(d),side=Math.abs(px-x)-q.w,ending=Math.hypot(px-x,pz-zEnd)-radius;
  const edge=d<0?Infinity:d>length?ending:Math.min(side,ending),original=base.heightAt(px,pz);
  if(edge>38||base.waterAt(px,pz))return original;
  const target=(ending<side&&d>length-24?terminal.y:q.y)-.55;
  // Preserve the old turning road's underlying cut by lowering only.
  const adjusted=mix(original,target,1-smooth((edge-25)/13));
  return d<75?Math.min(original,adjusted):adjusted;
 }
 function surfaceAt(px,pz,opts={}){
  const q=sample(px,pz);if(q){const a=combinedSample(px,pz);return !Number.isFinite(opts.priorY)||Math.abs(opts.priorY-a.y)<.75?a:null;}
  const old=base.surfaceAt?.(px,pz,opts);
  if(!old||old.kind!=='ground')return old??null;
  return {...old,y:heightAt(px,pz)};
 }
 // Detect genuinely at-grade physical road intersections using the
 // already surveyed carriageway edges and samples. No road geometry,
 // material, owner or collision is modified. The result only limits speed
 // before the overlapping road and releases the limit after its far margin.
 let crossingSpans=[];
 function setCrossingRoads(roads=[]){
  const hits=new Map();
  for(const road of roads){
   if(!road?.sample||!Array.isArray(road.sections))continue;
   const checked=new Set();
   for(let i=1;i<road.sections.length;i++){
    const a=road.sections[i-1],b=road.sections[i],p=[a.left,a.right,b.left,b.right].filter(Boolean);
    if(p.length!==4||Math.max(...p.map(q=>q.x))<x-HALF||Math.min(...p.map(q=>q.x))>x+HALF)continue;
    const lo=Math.max(0,Math.floor(z0-Math.max(...p.map(q=>q.z)))-1),hi=Math.min(length,Math.ceil(z0-Math.min(...p.map(q=>q.z)))+1);
    for(let d=lo;d<=hi;d++){
     if(checked.has(d))continue;checked.add(d);
     const z=z0-d,w=at(d).w;
     for(let j=0;j<=10;j++){
      const px=x-w+2*w*j/10,q=sample(px,z),other=road.sample(px,z);
      if(!q||other?.kind!=='road'||other.material!=='asphalt'||!Number.isFinite(other.y)||Math.abs(other.y-q.y)>.25)continue;
      const h=hits.get(d)||{delta:0,count:0};h.delta=Math.max(h.delta,Math.abs(other.y-q.y));h.count++;hits.set(d,h);
     }
    }
   }
  }
  // Conservative 12m margin for wheel/body footprint and a full approach
  // sampling row. Existing 110m brake reserve in both envelopes now applies
  // to the approaching junction as well as either end of the route.
  const result=[];
  for(const [d,h] of [...hits].sort((a,b)=>a[0]-b[0])){
   const lo=Math.max(0,d-12),hi=Math.min(length,d+12),last=result.at(-1);
   if(last&&lo<=last.end+1){last.end=Math.max(last.end,hi);last.overlapSamples+=h.count;last.maxDelta=Math.max(last.maxDelta,h.delta);}
   else result.push({start:lo,end:hi,overlapSamples:h.count,maxDelta:h.delta});
  }
  crossingSpans=result.map(Object.freeze);
  return crossingSpans.slice();
 }
 function nearestRoad(p){
  const d=z0-p.z,q=at(d);
  if(d<0||d>length||Math.abs(p.x-x)>q.w+1)return null;
  const north=p.x<x,laneX=x+(north?-1:1)*q.w/2,yaw=north?0:Math.PI,error=Math.atan2(Math.sin((p.yaw||0)-yaw),Math.cos((p.yaw||0)-yaw));
  const direction=north?1:-1;let remaining=north?length-d:d,junction=false;
  for(const span of crossingSpans){if(d>=span.start&&d<=span.end){junction=true;remaining=0;break};if(north&&d<span.start)remaining=Math.min(remaining,span.start-d);else if(!north&&d>span.end)remaining=Math.min(remaining,d-span.end);}
  // A long clear straight lane only. Shared junction and terminal apron
  // retain normal local handling; braking begins well before either end.
  const runway=!junction&&d>=110&&d<=length-110&&Math.abs(p.x-laneX)<q.w/2-1.45;
  const forwardX=-Math.sin(p.yaw||0),minX=north?x-q.w+1.35:x+1.35,maxX=north?x-1.35:x+q.w-1.35;
  const lateralRoom=Math.max(0,forwardX>0?maxX-p.x:p.x-minX);
  const edgeDistance=Math.abs(forwardX)>.00001?lateralRoom/Math.abs(forwardX):Infinity;
  return{x:laneX,z:p.z,y:q.y,yaw,distance:Math.abs(p.x-laneX),road:ARCADE_EXPRESSWAY_ID,lane:{road:{kind:runway?'expressway':'arterial'}},arcade:{runway,direction,remaining,headingError:Math.abs(error),edgeDistance}};
 }
 const profile={...base,heightAt,surfaceAt,roadAt:(px,pz,opts)=>choose(base.roadAt?.(px,pz,opts),sample(px,pz)),continentSample(px,pz){const q=base.continentSample(px,pz);return {...q,height:heightAt(px,pz)};},
  continentalRoadNear:(px,pz,r=0)=>roadNear(px,pz,r)||!!base.continentalRoadNear?.(px,pz,r),
  // Wide shoulders exclude procedural trees, dwellings, deer and grass
  // from the dedicated corridor but leave the old world entirely intact.
  capitalDevelopmentNear:(px,pz,r=0)=>roadNear(px,pz,r+16)||!!base.capitalDevelopmentNear?.(px,pz,r),
  groundMaterialAt:(px,pz)=>sample(px,pz)?'asphalt':base.groundMaterialAt?.(px,pz)??'grass',
  placeFlight(p,minClearance=2.6){const v=base.placeFlight(p,minClearance),s=sample(p.x,p.z);if(!s)return v;const floor=s.y+minClearance;const y=Math.max(v.y,floor);return{...v,y,height:Math.max(v.height??v.y,floor)};}
 };
 const destination=d=>({id:d>length/2?'apex-expressway-north':'apex-expressway',name:d>length/2?'Apex Expressway · north return':'Apex Expressway · 4km speed run',x:x+(d>length/2?HALF/2:-HALF/2),z:z0-d,arrivalY:at(d).y+5,regional:true,yaw:d>length/2?Math.PI:0});
 return{profile,sections,endTrig,sample,nearestRoad,setCrossingRoads,roadNear,combinedSample,terminal,mapPaths:[sections],destinations:[destination(125),destination(length-125)],length,z0,x,zEnd,maxGrade:Math.max(...sections.slice(1).map((p,i)=>Math.abs(p.y-sections[i].y)/(p.d-sections[i].d))),runwayMaxGrade:Math.max(...sections.slice(1).map((p,i)=>p.d>=110?Math.abs(p.y-sections[i].y)/(p.d-sections[i].d):0))};
}
function geometry(tris){const positions=[],uv=[];for(const [a,b,c] of tris){const winding=(b.z-a.z)*(c.x-a.x)-(b.x-a.x)*(c.z-a.z)>=0?[a,b,c]:[a,c,b];for(const p of winding){positions.push(p.x,p.y,p.z);uv.push(p.x/4,p.z/4);}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();g.computeBoundingSphere();return g;}
export function createArcadeExpressway(scene,{base,connector,material=null}={}){
 const plan=planArcadeExpressway(base,connector);if(!plan)return null;
 const root=new T.Group();root.name='AIR physically connected 4km Apex Expressway';scene.add(root);
 const asphalt=[...plan.endTrig],white=[],gold=[];
 for(let i=1;i<plan.sections.length;i++){
  const a=plan.sections[i-1],b=plan.sections[i];asphalt.push([a.left,b.left,a.right],[a.right,b.left,b.right]);
  function stripe(off,width,out){const point=(p,k)=>({x:p.x+off(p)+k,y:p.y+.014,z:p.z});const al=point(a,-width/2),ar=point(a,width/2),bl=point(b,-width/2),br=point(b,width/2);out.push([al,bl,ar],[ar,bl,br]);}
  if(a.d>30&&b.d<plan.length-24){stripe(p=>-p.half+.35,.12,white);stripe(p=>p.half-.35,.12,white);stripe(()=>-.12,.10,gold);stripe(()=>.12,.10,gold);if(i%3===0){stripe(p=>-p.half/2,.11,white);stripe(p=>p.half/2,.11,white);}}
 }
 const roadSource=material?.isMaterial?material:material?.material?.isMaterial?material.material:null,road=roadSource||new T.MeshStandardMaterial({color:0x373a3b,roughness:.91}),edge=new T.MeshStandardMaterial({color:0xe8e4d4,roughness:1}),centre=new T.MeshStandardMaterial({color:0xd5b55a,roughness:1});
 function add(rows,mat,name){const m=new T.Mesh(geometry(rows),mat);m.name=name;m.receiveShadow=true;root.add(m);return m;}
 const mesh=add(asphalt,road,'Actual surveyed 4km asphalt road and turnaround');mesh.userData.trafficRoadSurface=true;
 add(white,edge,'Apex lane and shoulder markings');add(gold,centre,'Apex centre dividing line');
 const roadside=createApexRoadside(plan);root.add(roadside.root);
 return{...plan,root,mesh,roadside,nearObstacles:roadside.nearObstacles,stats:{length:plan.length,width:HALF*2,maxGrade:plan.maxGrade,runwayMaxGrade:plan.runwayMaxGrade,triangles:asphalt.length,draws:3+roadside.stats.draws,roadside:roadside.stats},dispose(){roadside.dispose();root.removeFromParent();for(const child of root.children)child.geometry.dispose();edge.dispose();centre.dispose();if(!roadSource)road.dispose();}};
}
