// Isolated engineering-world survey, not a registered train route.
// Use actual candidate path coordinates and existing geometry, not a map join.
const D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),lerp=(a,b,t)=>a+(b-a)*t,Q=t=>t*t*t*(10+t*(-15+6*t));
const inBox=(b,x,z,p=.15)=>x>b.minX-p&&x<b.maxX+p&&z>b.minZ-p&&z<b.maxZ+p;
function at(rows,d){let a=0,b=rows.length-1;while(a+1<b){const m=(a+b)>>1;if(rows[m].d<=d)a=m;else b=m;}const p=rows[a],q=rows[b],t=Math.max(0,Math.min(1,(d-p.d)/(q.d-p.d))),dx=lerp(p.dx,q.dx,t),dz=lerp(p.dz,q.dz,t),n=Math.hypot(dx,dz);return{x:lerp(p.x,q.x,t),y:lerp(p.y,q.y,t),z:lerp(p.z,q.z,t),dx:dx/n,dz:dz/n,d}}
export function surveyCedarPilotContinuations(pilot,timed,{profile,roadSample,network,originMesh,eastMesh,revised,localSolids,airports}){
 const results=[],allPilot=pilot.lanes.flatMap(l=>l.rows.map(p=>({...p,lane:l.lane})));
 for(const lane of pilot.lanes){
  const p=lane.rows.at(-1),path=timed.paths[lane.lane],nearest=path.rows.reduce((a,b)=>D(b,p)<D(a,p)?b:a);
  const start=nearest.d,ref=at(path.rows,start),lat=(p.x-ref.x)*ref.dz-(p.z-ref.z)*ref.dx,along=(p.x-ref.x)*ref.dx+(p.z-ref.z)*ref.dz;
  const startD=start+along,base=at(path.rows,startD),offset=(p.x-base.x)*base.dz-(p.z-base.z)*base.dx,heightDelta=p.y-base.y;
  const otherPath=timed.paths[1-lane.lane],nearOld=(network.mapPaths||[]).flat().filter(q=>D(q,p)<650),nearOther=otherPath.rows.filter(q=>D(q,p)<650),nearSolids=localSolids.filter(b=>inBox(b,p.x,p.z,650)),nearPilot=allPilot.filter(q=>q.lane!==lane.lane&&D(q,p)<650);
  const attempts=[];
  for(const L of [65,90,120,160,200,260,340,440,560]){
   const n=Math.ceil(L),rows=[],reasons={},examples={},reject=(m,v)=>{reasons[m]=(reasons[m]||0)+1;if(!examples[m])examples[m]=v;};
   for(let i=0;i<=n;i++){
    const f=i/n,q=at(path.rows,startD+L*f),o=offset*(1-Q(f));
    rows.push({x:q.x+q.dz*o,z:q.z-q.dx*o,y:q.y+heightDelta*(1-Q(f)),d:f*L,sourceD:q.d,offset:o});
   }
   rows[0]={...rows[0],x:p.x,y:p.y,z:p.z};
   let maxGrade=0,minRadius=Infinity,minRail=Infinity,probes=0,mergeZone=0,railGap=Infinity;
   for(let i=0;i<rows.length;i++){
    const v=rows[i],a=rows[Math.max(0,i-1)],b=rows[Math.min(rows.length-1,i+1)],l=D(a,b);
    v.dx=(b.x-a.x)/l;v.dz=(b.z-a.z)/l;
    
   }
   // Fit a real bounded elevation envelope; existing candidate path grade
   // is not assumed compatible while shifted across a highway. Endpoints fixed.
   const ranges=rows.map(v=>{let lo=-Infinity,hi=Infinity;for(const o of [-2,-1,0,1,2]){const x=v.x+v.dz*o,z=v.z-v.dx*o,h=profile.heightAt(x,z),r=roadSample(x,z);lo=Math.max(lo,h+.8,r?r.y+5.14:-Infinity);hi=Math.min(hi,h+8.1)}return{lo,hi}});
   const y0=rows[0].y,y1=rows.at(-1).y;
   ranges[0]={lo:Math.max(ranges[0].lo,y0),hi:Math.min(ranges[0].hi,y0)};
   const last=ranges.at(-1);last.lo=Math.max(last.lo,y1);last.hi=Math.min(last.hi,y1);
   for(let i=1;i<ranges.length;i++){const g=.045*D(rows[i-1],rows[i]);ranges[i].lo=Math.max(ranges[i].lo,ranges[i-1].lo-g);ranges[i].hi=Math.min(ranges[i].hi,ranges[i-1].hi+g)}
   for(let i=ranges.length-2;i>=0;i--){const g=.045*D(rows[i],rows[i+1]);ranges[i].lo=Math.max(ranges[i].lo,ranges[i+1].lo-g);ranges[i].hi=Math.min(ranges[i].hi,ranges[i+1].hi+g)}
   const intervalGap=Math.max(...ranges.map(q=>q.lo-q.hi));if(intervalGap>1e-7)reject('vertical interval',{gap:intervalGap});
   else{
    for(let i=1;i<rows.length;i++){const g=.045*D(rows[i-1],rows[i]),q=ranges[i],v=rows[i];v.y=Math.max(q.lo,rows[i-1].y-g,Math.min(q.hi,rows[i-1].y+g,v.y));}
   }
   for(let i=1;i<rows.length;i++)maxGrade=Math.max(maxGrade,Math.abs(rows[i].y-rows[i-1].y)/D(rows[i],rows[i-1]));
   for(let i=1;i<rows.length-1;i++){
    const a=rows[i-1],b=rows[i+1],theta=Math.acos(Math.max(-1,Math.min(1,a.dx*b.dx+a.dz*b.dz)));if(theta>1e-7)minRadius=Math.min(minRadius,D(a,b)/theta);
   }
   for(const v of rows){
    const staticObstacles=[...network.nearObstacles(v.x,v.z,4),...originMesh.nearObstacles(v.x,v.z,4),...eastMesh.nearObstacles(v.x,v.z,4),...revised.line.nearObstacles(v.x,v.z,4)].filter(b=>b&&Number.isFinite(b.minX)&&!/passenger train|carriage coupler/i.test(b.kind||''));
    for(const o of [-2,-1,0,1,2]){
     const x=v.x+v.dz*o,z=v.z-v.dx*o,h=profile.heightAt(x,z),r=roadSample(x,z);probes++;
     if(!Number.isFinite(h)||profile.waterAt(x,z,.25)||airports.some(a=>D(a,{x,z})<a.radius+8))reject('terrain water or airport',{x,z,y:v.y});
     if(v.y-h<.8||v.y-h>8.1)reject('support envelope',{x,z,y:v.y,h});
     if(r&&v.y-.64-r.y<4.5)reject('road headroom',{x,z,y:v.y,road:r.y});
     if(nearSolids.some(b=>inBox(b,x,z)&&b.maxY>h+.05&&b.minY<v.y+3.2))reject('development',{x,z,y:v.y});
     const actualBlock=staticObstacles.find(b=>inBox(b,x,z)&&b.maxY>v.y-.65&&b.minY<v.y+3.2);if(Math.abs(v.offset)>3.8&&actualBlock)reject('native static rail structure outside merge',{x,z,y:v.y,offset:v.offset,kind:actualBlock.kind,bounds:actualBlock});
     if(nearPilot.some(q=>D(q,{x,z})<2.1&&Math.abs(q.y-v.y)<4.8))reject('opposite pilot lane',{x,z,y:v.y});
     if(nearOther.some(q=>D(q,{x,z})<2.1&&Math.abs(q.y-v.y)<4.8))reject('opposite candidate route',{x,z,y:v.y});
     // Same-path convergence is not free capacity: the last part is a
     // shared turnout/conflict zone. Any existing other physical railway
     // crossing outside same-path convergence must remain vertically clear.
     const close=nearOld.filter(q=>D(q,{x,z})<2.35&&Math.abs(q.y-v.y)<4.8);
     if(close.length&&Math.abs(v.offset)>3.8)reject('existing rail outside merge',{x,z,y:v.y,offset:v.offset});
     if(close.length&&Math.abs(v.offset)<=3.8)mergeZone++;
    }
    const gap=Math.abs(v.offset);if(gap>3.8)railGap=Math.min(railGap,gap);
   }
   if(maxGrade>.04501)reject('grade',{maxGrade});
   if(minRadius<55)reject('curve',{minRadius});
   const result={length:L,probes,offset,heightDelta,startD,maxGrade,minRadius,mergeZone,railGap,reasons,examples,begin:rows[0],end:rows.at(-1),startHeadingDot:rows[0].dx*p.dx+rows[0].dz*p.dz};
   if(result.startHeadingDot<.998)reject('pilot entry tangent',{dot:result.startHeadingDot});
   attempts.push(result);
   if(!Object.keys(reasons).length){result.surveyedRows=rows;break}
  }
  results.push({lane:lane.lane,pilotEnd:p,nearest:ref,offset,heightDelta,attempts,best:attempts.find(a=>!Object.keys(a.reasons).length)||null});
 }
 return{candidate:true,live:false,connected:false,results};
}
