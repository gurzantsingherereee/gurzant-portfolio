// Inactive outer-edge station entrance reconnaissance; no gameplay or map registration.
// Existing side guards are not opened during survey. Any candidate needs a physical reworked guard and seam proof.
// Conservative no-road-crossing, no-track-crossing, grade-limited walk corridor.
export function surveyOuterEdgeAccess(pilot, platforms, {profile,roadSample,network,originMesh,eastMesh,revised,localSolids,airports}) {
 const D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z), step=2, width=.95, grade=.08, result=[];
 const staticSolids=localSolids.filter(b=>b&&Number.isFinite(b.minX));
 const moving=b=>/passenger train|carriage coupler/i.test(b.kind||'');
 const overlap=(b,x,z,y)=>x>b.minX-.12&&x<b.maxX+.12&&z>b.minZ-.12&&z<b.maxZ+.12&&b.maxY>y+.06&&b.minY<y+2.2;
 const stations=network.stations.filter(s=>/East Gardens transfer|East Country/i.test(s.name));
 const debug=stations.map(s=>({name:s.name,id:s.id,access:s.access,arrival:s.arrival}));
 const laneRows=pilot.lanes.flatMap(l=>l.rows);
 const platformRows=platforms.platforms.flatMap(p=>{const l=pilot.lanes.find(q=>q.lane===p.lane);return Array.from({length:37},(_,i)=>{const a=l.atArc(p.s.lo+i);return {x:a.x+a.dz*p.sign*2.68,z:a.z-a.dx*p.sign*2.68,platform:p}})});
 for(const p of platforms.platforms){
  const lane=pilot.lanes.find(q=>q.lane===p.lane),isWest=p.s.mid<500;
  if(p.lane===0&&isWest)continue; // accepted ramp already has native proof
  const starts=[7,18,29].map(i=>{const q=lane.atArc(p.s.lo+i);return{x:q.x+q.dz*p.sign*3.8,z:q.z-q.dx*p.sign*3.8,y:q.y+.91,outX:q.dz*p.sign,outZ:-q.dx*p.sign,arc:p.s.lo+i}});
  const hint=isWest?{x:340.45,z:-1260,y:20.613}:{x:1982.996,z:-105.448,y:58.494};
  // Existing walk meshes, not an arbitrary point on the ground, are the destination.
  const ties=[];for(const path of network.mapWalks||[])for(let i=0;i<path.length;i++){
   const q=path[i];if(D(q,hint)>45)continue;const f=network.walkSurface(q.x,q.z,{priorY:q.y+.025});
   if(f&&Math.abs(f.y-q.y)<.1)ties.push({x:q.x,z:q.z,y:f.y,kind:f.kind});
  }
  const direct=network.walkSurface(hint.x,hint.z,{priorY:hint.y+.025});
  if(direct)ties.unshift({...hint,y:direct.y,kind:direct.kind});
  ties.sort((a,b)=>D(a,hint)-D(b,hint));
  // First survey safe roadside public access on the platform's own side.
// A ground tie beside actual existing road is not itself a station interchange.
const roadTies=[];
for(const start of starts)for(let k=0;k<36;k++){const a=k*Math.PI/18,dx=Math.cos(a),dz=Math.sin(a);if(dx*start.outX+dz*start.outZ<-.15)continue;
 for(let d=28;d<=220;d+=3){const x=start.x+dx*d,z=start.z+dz*d,r=roadSample(x,z);if(!r)continue;
  for(const back of [3,4,5,6,8]){const X=x-dx*back,Z=z-dz*back,y=profile.heightAt(X,Z)+.035;
   if(roadSample(X,Z)||profile.waterAt(X,Z,.25)||network.reserve(X,Z,1)||laneRows.some(q=>Math.hypot(q.x-X,q.z-Z)<3.5)||Math.abs(y-r.y)>.65||Math.abs(y-start.y)>grade*(d-back)*1.1)continue;
   if(staticSolids.some(b=>overlap(b,X,Z,y)))continue;
   roadTies.push({x:X,z:Z,y,kind:'surveyed roadside terrain tie',street:{x,z,y:r.y},distance:D(start,{x:X,z:Z})});break;
  }break;
 }
}
roadTies.sort((a,b)=>a.distance-b.distance);
const targets=roadTies.filter((q,i)=>roadTies.findIndex(t=>D(q,t)<8)===i).slice(0,7);
  const attempts=[];let best=null;
  for(const start of starts){
   if(best)break;
   // Survey using actual ground and static geometry. Grid coordinates anchored at the real platform end.
   const nearestRails=laneRows.filter(q=>D(q,start)<240), otherDecks=platformRows.filter(q=>q.platform!==p&&D(q,start)<240);
   for(const target of [...targets].sort((a,b)=>D(a,start)-D(b,start)).slice(0,3)){
    const minX=Math.min(start.x,target.x)-55,maxX=Math.max(start.x,target.x)+55,minZ=Math.min(start.z,target.z)-55,maxZ=Math.max(start.z,target.z)+55;
    const memo=new Map();let checks=0;
    function interval(x,z,endpoint=false){
     const key=x.toFixed(3)+','+z.toFixed(3)+','+endpoint;if(memo.has(key))return memo.get(key);
     let lo=-Infinity,hi=Infinity;let fail=false;
     // Square footprint contains both side edges even at sharp route turns.
     for(const ox of [-width,0,width])for(const oz of [-width,0,width]){
      const X=x+ox,Z=z+oz,h=profile.heightAt(X,Z);checks++;
      if(!Number.isFinite(h)||profile.waterAt(X,Z,.25)||airports.some(a=>Math.hypot(X-a.x,Z-a.z)<a.radius+8)||(!endpoint&&roadSample(X,Z))||nearestRails.some(q=>Math.hypot(q.x-X,q.z-Z)<1.95)||otherDecks.some(q=>Math.hypot(q.x-X,q.z-Z)<1.3)){fail=true;break;}
      if(!endpoint&&network.reserve(X,Z,.1)){fail=true;break;}
      lo=Math.max(lo,h+.035);hi=Math.min(hi,h+7.5);
      const blockers=[...network.nearObstacles(X,Z,2),...originMesh.nearObstacles(X,Z,2),...eastMesh.nearObstacles(X,Z,2),...revised.line.nearObstacles(X,Z,2),...staticSolids.filter(b=>X>b.minX-.12&&X<b.maxX+.12&&Z>b.minZ-.12&&Z<b.maxZ+.12)].filter(b=>!moving(b)&&X>b.minX-.12&&X<b.maxX+.12&&Z>b.minZ-.12&&Z<b.maxZ+.12);
      if(blockers.some(b=>overlap(b,X,Z,lo))){fail=true;break;}
      for(const b of blockers)if(b.minY>=lo+2.2)hi=Math.min(hi,b.minY-2.25);
     }
     const v=fail||lo>hi?null:{lo,hi};memo.set(key,v);return v;
    }
    const fit=path=>{
     const next=path[1],dir=((next.x-start.x)*start.outX+(next.z-start.z)*start.outZ)/D(next,start);if(dir<.6)return null;
     const dense=[path[0]];for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],n=Math.ceil(D(a,b)/.5);for(let k=1;k<=n;k++)dense.push({x:a.x+(b.x-a.x)*k/n,z:a.z+(b.z-a.z)*k/n});}
     const ranges=dense.map((q,i)=>i===0?{lo:start.y,hi:start.y}:i===dense.length-1?{lo:target.y,hi:target.y}:interval(q.x,q.z,D(q,start)<2.25||D(q,target)<2.25));
     if(ranges.some(q=>!q))return null;
     for(let i=1;i<ranges.length;i++){const d=D(dense[i],dense[i-1])*grade;ranges[i].lo=Math.max(ranges[i].lo,ranges[i-1].lo-d);ranges[i].hi=Math.min(ranges[i].hi,ranges[i-1].hi+d);}
     for(let i=ranges.length-2;i>=0;i--){const d=D(dense[i],dense[i+1])*grade;ranges[i].lo=Math.max(ranges[i].lo,ranges[i+1].lo-d);ranges[i].hi=Math.min(ranges[i].hi,ranges[i+1].hi+d);}
     if(ranges.some(q=>q.lo>q.hi+1e-7))return null;
     let y=start.y,length=0,maxGrade=0,maxSupport=0;const points=dense.map((q,i)=>{if(i){const d=D(dense[i-1],q),v=Math.max(ranges[i].lo,y-grade*d,Math.min(ranges[i].hi,y+grade*d,profile.heightAt(q.x,q.z)+.08));maxGrade=Math.max(maxGrade,Math.abs(v-y)/d);length+=d;y=v;}maxSupport=Math.max(maxSupport,y-profile.heightAt(q.x,q.z));return {...q,y}});
     if(Math.abs(y-target.y)>.001||maxGrade>grade+.00001)return null;return {points,length,maxGrade,maxSupport,checks};
    };
    // Direct candidate first, then deterministic grid search. Search is conservative;
    // a failed route indicates this surveyed corridor is not proven, not impossibility.
    let fitted=fit([start,target]);
    if(!fitted){
     const key=(i,j)=>i+','+j,coords=(i,j)=>({x:start.x+i*step,z:start.z+j*step}),open=[{i:0,j:0,g:0,f:D(start,target)}],cost=new Map([[key(0,0),0]]),parents=new Map();let node=null,expanded=0;
     while(open.length&&expanded<2200){
      open.sort((a,b)=>b.f-a.f);const a=open.pop(),k=key(a.i,a.j);if(a.g!==cost.get(k))continue;expanded++;const q=coords(a.i,a.j);
      if(D(q,target)<=3){node=a;break;}
      for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){
       if(a.i===0&&a.j===0&&(di*start.outX+dj*start.outZ)/Math.hypot(di,dj)<.6)continue;const i=a.i+di,j=a.j+dj,n=coords(i,j),k2=key(i,j);if(n.x<minX||n.x>maxX||n.z<minZ||n.z>maxZ)continue;
       const v=interval(n.x,n.z,D(n,start)<2.25||D(n,target)<2.25),mid=interval((q.x+n.x)/2,(q.z+n.z)/2,D(q,start)<2.25||D(n,target)<2.25);if(!v||!mid)continue;
       const len=D(q,n),h=profile.heightAt(n.x,n.z),prev=profile.heightAt(q.x,q.z),g=a.g+len+Math.abs(h-prev)*4;if(g>=(cost.get(k2)??Infinity))continue;cost.set(k2,g);parents.set(k2,[a.i,a.j]);open.push({i,j,g,f:g+D(n,target)});
      }
     }
     if(node){const path=[target];let a=[node.i,node.j];while(a){path.push(coords(...a));a=parents.get(key(...a))}path.reverse();fitted=fit(path);}
     attempts.push({target,start,expanded,checks,found:!!fitted});
    }
    if(fitted&&(!best||fitted.length<best.length))best={...fitted,start,target};
    if(best)break;
   }
  }
  result.push({lane:p.lane,end:isWest?'west':'east',targetCandidates:targets,starts,attempts,best});
 }
 return {candidate:true,live:false,accessConnected:false,guardOpeningsBuilt:false,stations:debug,results:result};
}
