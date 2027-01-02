// Review only: find grade-bounded physical verge access to the actual road edge.
// Keep the approach clear of the travelled carriageway except the exact seam.
const D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const M=(a,b,t)=>({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t});
const norm=(a,b)=>{const d=D(a,b);return{x:(b.z-a.z)/d,z:-(b.x-a.x)/d}};
const inBox=(b,x,z,p=.12)=>x>b.minX-p&&x<b.maxX+p&&z>b.minZ-p&&z<b.maxZ+p;
export function surveyWestRoadSeam(groundSurvey,{profile,roadSample,network,originMesh,eastMesh,revised,localSolids,airports,pilot}){
 const q=groundSurvey.best,site=q.site,start=site.endpoint,street=start.street;
 if(!street)return {live:false,accessConnected:false,reason:'no surveyed street point'};
 const L=D(start,street),nx=(street.x-start.x)/L,nz=(street.z-start.z)/L,tx=nz,tz=-nx;
 const grid=(d,r)=>({x:start.x+tx*d+nx*r,z:start.z+tz*d+nz*r});
 const nearRail=[...pilot.lanes.flatMap(l=>l.rows),...(network.mapPaths||[]).flat()].filter(p=>D(p,start)<65);
 const nearSolids=localSolids.filter(b=>inBox(b,start.x,start.z,60));
 const obstacles=(x,z)=>[...network.nearObstacles(x,z,2),...originMesh.nearObstacles(x,z,2),...eastMesh.nearObstacles(x,z,2),...revised.line.nearObstacles(x,z,2),...nearSolids].filter(b=>b&&Number.isFinite(b.minX)&&!/passenger train|carriage coupler/i.test(b.kind||'')&&inBox(b,x,z));
 const edge=[];let edgeProbes=0,footprintProbes=0,attempts=0;const reject={},sampleReject={};const no=(k,v)=>{reject[k]=(reject[k]||0)+1;if(v&&!sampleReject[k])sampleReject[k]=v;return false};
 for(let d=-36;d<=36;d+=.5){
  let lo=-3,hi=null;
  for(let r=-3;r<14;r+=.15){const p=grid(d,r);edgeProbes++;if(roadSample(p.x,p.z)){hi=r;break}lo=r}
  if(hi===null||hi===-3)continue;
  for(let i=0;i<14;i++){const m=(hi+lo)/2,p=grid(d,m);edgeProbes++;if(roadSample(p.x,p.z))hi=m;else lo=m}
  const p=grid(d,hi+.075),r=roadSample(p.x,p.z);if(r)edge.push({...p,d,r:hi,y:r.y,route:r.route});
 }
 const half=.64,grade=.08;
 const candidates=[];
 for(const target of edge){
  if(D(start,target)<.35)continue;
  candidates.push({target,path:[start,target],score:D(start,target)});
  for(const setback of [.65,1,1.3,2,2.7,3.5,4.5,6]){
 const turn=grid(target.d,target.r-setback);candidates.push({target,path:[start,turn,target],score:D(start,turn)+D(turn,target)});
 // Deeper verge dogleg or offset before returning to exact edge, always
 // checked using real native footprint and grade limits.
 for(const d of [-8,-4,4,8])for(const r of [-4,-6,-9]){
 const via=grid(d,r);const len=D(start,via)+D(via,turn)+D(turn,target);if(len<48)candidates.push({target,path:[start,via,turn,target],score:len});
 }
}
 }
 // Derive the actual curb tangent from neighbouring native edge samples.
 // The previous direction-to-street vector was oblique to the sidewalk.
 // Approach the curb perpendicularly while staying on the same dry side.
 for(let i=1;i<edge.length-1;i++){
  const target=edge[i],a=edge[i-1],b=edge[i+1],l=D(a,b);
  const tangent={x:(b.x-a.x)/l,z:(b.z-a.z)/l},n={x:tangent.z,z:-tangent.x};
  const outside=roadSample(target.x+n.x*.7,target.z+n.z*.7)?{x:-n.x,z:-n.z}:n;
  if(roadSample(target.x+outside.x*.7,target.z+outside.z*.7))continue;
  const at=(along,away)=>({x:target.x+tangent.x*along+outside.x*away,z:target.z+tangent.z*along+outside.z*away});
  for(const setback of [1,1.5,2,2.5,3,4,5]){
   const turn=at(0,setback),len=D(start,turn)+D(turn,target);
   if(len<45)candidates.push({target,path:[start,turn,target],score:len});
   for(const along of [-8,-4,4,8]){const via=at(along,setback),len2=D(start,via)+D(via,turn)+D(turn,target);if(len2<45)candidates.push({target,path:[start,via,turn,target],score:len2})}
  }
 }
 candidates.sort((a,b)=>a.score-b.score);
 let best=null;
 for(const c of candidates){
  attempts++;const dense=[{x:start.x,z:start.z}];
  for(let i=1;i<c.path.length;i++){const a=c.path[i-1],b=c.path[i],n=Math.ceil(D(a,b)/.2);if(n<1)continue;for(let j=1;j<=n;j++)dense.push(M(a,b,j/n))}
  const widths=dense.map((v,i)=>{const a=norm(dense[Math.max(0,i-1)],dense[Math.max(1,i)]),b=norm(dense[Math.min(dense.length-2,i)],dense[Math.min(dense.length-1,i+1)]),dot=a.x*b.x+a.z*b.z,scale=half/(1+dot);return{x:(a.x+b.x)*scale,z:(a.z+b.z)*scale}});
  if(widths.some(w=>Math.hypot(w.x,w.z)>1.05)){no("miter");continue;}
  let fail=false;const ranges=[],section=[];
  for(let i=0;i<dense.length&&!fail;i++){
   const p=dense[i],w=widths[i],remaining=D(p,c.target);let lo=-Infinity,hi=Infinity,roadYs=[];
   for(const f of [-1,-.5,0,.5,1]){
    const x=p.x+w.x*f,z=p.z+w.z*f,h=profile.heightAt(x,z),r=roadSample(x,z);footprintProbes++;
    if(!Number.isFinite(h)||profile.waterAt(x,z,.25)||airports.some(a=>D(a,{x,z})<a.radius+8)){no("terrain");fail=true;break}
    if(nearRail.some(a=>D(a,{x,z})<2.05)||network.reserve(x,z,.1)){no("rail reserve");fail=true;break}
    if(r){if(remaining>.32||r.route!==c.target.route){no("premature street",{i,x,z,r,remaining,point:p,path:c.path});fail=true;break}roadYs.push(r.y)}
    lo=Math.max(lo,h+.012);hi=Math.min(hi,h+1.15);
    const blockers=obstacles(x,z);if(blockers.some(b=>b.maxY>h+.05&&b.minY<h+2.5)){no("solid");fail=true;break}
   }
   if(fail)break;
   if(roadYs.length){lo=Math.max(lo,Math.max(...roadYs)-.028);hi=Math.min(hi,Math.min(...roadYs)+.028)}
   if(i===0){lo=Math.max(lo,start.y-.015);hi=Math.min(hi,start.y+.015)}
   if(i===dense.length-1){lo=Math.max(lo,c.target.y-.015);hi=Math.min(hi,c.target.y+.015);if(roadYs.length<3){no("edge width");fail=true;break}}
   if(lo>hi){no(i===0?"start floor":i===dense.length-1?"end floor":"height interval",{i,p,lo,hi,start,c});fail=true;break}ranges.push({lo,hi});section.push({...p,ox:w.x,oz:w.z});
  }
  if(fail)continue;
  ranges[0]={lo:start.y,hi:start.y};ranges[ranges.length-1]={lo:c.target.y,hi:c.target.y};
  for(let i=1;i<ranges.length;i++){const d=D(dense[i],dense[i-1])*grade;ranges[i].lo=Math.max(ranges[i].lo,ranges[i-1].lo-d);ranges[i].hi=Math.min(ranges[i].hi,ranges[i-1].hi+d)}
  for(let i=ranges.length-2;i>=0;i--){const d=D(dense[i],dense[i+1])*grade;ranges[i].lo=Math.max(ranges[i].lo,ranges[i+1].lo-d);ranges[i].hi=Math.min(ranges[i].hi,ranges[i+1].hi+d)}
  if(ranges.some(r=>r.lo>r.hi+1e-8)){no("grade interval");continue;}
  let y=start.y,maxGrade=0,length=0;const points=section.map((p,i)=>{if(i){const d=D(p,section[i-1]),v=Math.max(ranges[i].lo,y-grade*d,Math.min(ranges[i].hi,y+grade*d,profile.heightAt(p.x,p.z)+.035));maxGrade=Math.max(maxGrade,Math.abs(v-y)/d);length+=d;y=v}return {...p,y}});
  if(Math.abs(y-c.target.y)>.001||maxGrade>grade+.00001){no("grade end");continue;}
  best={points,length,maxGrade,target:c.target,road:street,gradeLimit:grade};break;
 }
 return{candidate:true,live:false,accessConnected:false,edgeProbes,edgeCount:edge.length,footprintProbes,attempts,best,edge,reject,sampleReject,candidates:candidates.length};
}
