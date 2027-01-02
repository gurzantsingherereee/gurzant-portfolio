// Inactive 3D route reconnaissance. Search height as well as plan position:
// the 2D shortest path can be impossible to grade even if a longer switchback is safe.
// No crossing of existing tracks or roads, no alteration to terrain.
// Use the actual previously surveyed physical roadside tie coordinates.
export function surveyHeightAwareAccess(pilot,platforms,oldSurvey,{profile,roadSample,network,originMesh,eastMesh,revised,localSolids,airports}){
 const d=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),grade=.08,step=4,dy=.25,w=.95;
 const results=[],lanes=pilot.lanes.flatMap(l=>l.rows);
 const allDecks=platforms.platforms.flatMap(p=>{const l=pilot.lanes.find(q=>q.lane===p.lane);return Array.from({length:37},(_,i)=>{const a=l.atArc(p.s.lo+i);return{x:a.x+a.dz*p.sign*2.68,z:a.z-a.dx*p.sign*2.68,p}})});
 const move=b=>/passenger train|carriage coupler/i.test(b.kind||'');
 const coll=(b,x,z,y)=>x>b.minX-.12&&x<b.maxX+.12&&z>b.minZ-.12&&z<b.maxZ+.12&&b.maxY>y+.06&&b.minY<y+2.2;
 // deterministic binary min-heap, no repeated sort of full frontier
 class Heap{constructor(){this.a=[]}push(x){const a=this.a;a.push(x);let i=a.length-1;while(i){const j=(i-1)>>1;if(a[j].f<=x.f)break;a[i]=a[j];i=j}a[i]=x}pop(){const a=this.a,r=a[0],x=a.pop();if(a.length){let i=0;for(;;){let c=i*2+1;if(c>=a.length)break;if(c+1<a.length&&a[c+1].f<a[c].f)c++;if(a[c].f>=x.f)break;a[i]=a[c];i=c}a[i]=x}return r}}
 for(const o of oldSurvey.results.filter(q=>!q.best&&q.lane===0&&q.end==='east')){
  const p=platforms.platforms.find(q=>q.lane===o.lane&&q.s.mid>500),attempts=[];let best=null;
  for(const start of p.ends){if(best)break;
   const rail=lanes.filter(q=>d(q,start)<270),decks=allDecks.filter(q=>q.p!==p&&d(q,start)<270),solids=localSolids.filter(b=>b&&Number.isFinite(b.minX)&&!move(b)&&b.maxX>start.x-270&&b.minX<start.x+270&&b.maxZ>start.z-270&&b.minZ<start.z+270);
   for(const target of [...o.targetCandidates].sort((a,b)=>d(a,start)-d(b,start)).slice(0,3)){if(best)break;
    let checks=0,expanded=0;const cache=new Map();
    function interval(x,z){
     const k=x.toFixed(3)+','+z.toFixed(3);if(cache.has(k))return cache.get(k);
     const endpoint=d({x,z},start)<2.25||d({x,z},target)<2.25;
     let lo=-Infinity,hi=Infinity,fail=false;
     for(const ox of [-w,0,w])for(const oz of [-w,0,w]){
      const X=x+ox,Z=z+oz,h=profile.heightAt(X,Z);checks++;
      if(!Number.isFinite(h)||profile.waterAt(X,Z,.25)||airports.some(a=>d(a,{x:X,z:Z})<a.radius+8)||roadSample(X,Z)||rail.some(q=>d(q,{x:X,z:Z})<1.95)||decks.some(q=>d(q,{x:X,z:Z})<1.3)||(!endpoint&&network.reserve(X,Z,.1))){fail=true;break}
      lo=Math.max(lo,h+.035);hi=Math.min(hi,h+7.5);
      const bs=[...network.nearObstacles(X,Z,2),...originMesh.nearObstacles(X,Z,2),...eastMesh.nearObstacles(X,Z,2),...revised.line.nearObstacles(X,Z,2),...solids].filter(b=>!move(b)&&X>b.minX-.12&&X<b.maxX+.12&&Z>b.minZ-.12&&Z<b.maxZ+.12);
      // Permit a supported deck above an actual small obstacle only if lower
      // or upper corridor is unambiguous. Do not cross road/rail reserves.
      for(const b of bs){if(coll(b,X,Z,lo)){fail=true;break}if(b.minY>=lo+2.2)hi=Math.min(hi,b.minY-2.25)}
     }
     const v=fail||lo>hi?null:{lo,hi};cache.set(k,v);return v
    }
    const valid=(a,b)=>{
     const L=d(a,b);if(L<1e-6||Math.abs(a.y-b.y)>grade*L+1e-8)return false;
     const n=Math.ceil(L/.5);for(let j=1;j<=n;j++){const f=j/n,x=a.x+(b.x-a.x)*f,z=a.z+(b.z-a.z)*f,y=a.y+(b.y-a.y)*f;if(j===n&&d(b,target)<1e-5){if(Math.abs(y-target.y)>1e-7)return false;continue}const r=interval(x,z);if(!r||y<r.lo-1e-8||y>r.hi+1e-8)return false}return true;
    };
    const point=(i,j,k)=>({x:start.x+i*step,z:start.z+j*step,y:start.y+k*dy});
    const key=(i,j,k)=>[i,j,k].join(','),h=q=>Math.max(d(q,target),Math.abs(q.y-target.y)/grade);
    const heap=new Heap(),cost=new Map(),parent=new Map(),seed={i:0,j:0,k:0,g:0,f:h(start)};heap.push(seed);cost.set(key(0,0,0),0);
    let goal=null;while(heap.a.length&&expanded<4500){const a=heap.pop(),id=key(a.i,a.j,a.k);if(a.g!==cost.get(id))continue;const q=point(a.i,a.j,a.k);expanded++;
     if(d(q,target)<6&&valid(q,target)){goal=a;break}
     for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]])for(const dk of [-1,0,1]){
      const i=a.i+di,j=a.j+dj,k=a.k+dk,n=point(i,j,k),id2=key(i,j,k);
      if(d(n,start)>200||d(n,target)>180)continue;
      const g=a.g+d(q,n)+Math.abs(dk)*.08;if(g>=(cost.get(id2)??Infinity)||!valid(q,n))continue;
      // Mildly favor the ground within feasible envelopes, without compromising grade.
      cost.set(id2,g);parent.set(id2,[a.i,a.j,a.k]);heap.push({i,j,k,g,f:g+h(n)});
     }
    }
    attempts.push({start,target,expanded,checks,found:!!goal,cache:cache.size});
    if(goal){let a=[goal.i,goal.j,goal.k];const coarse=[target];while(a){coarse.push(point(...a));a=parent.get(key(...a))}coarse.reverse();const points=[coarse[0]];let length=0,maxGrade=0,maxSupport=0;for(let i=1;i<coarse.length;i++){const a=coarse[i-1],b=coarse[i],L=d(a,b),N=Math.ceil(L/.5);length+=L;maxGrade=Math.max(maxGrade,Math.abs(a.y-b.y)/L);for(let j=1;j<=N;j++)points.push({x:a.x+(b.x-a.x)*j/N,z:a.z+(b.z-a.z)*j/N,y:a.y+(b.y-a.y)*j/N})}for(const q of points)maxSupport=Math.max(maxSupport,q.y-profile.heightAt(q.x,q.z));best={start,target,points,length,maxGrade,maxSupport,expanded,checks};}
   }
  }
  results.push({lane:o.lane,end:o.end,attempts,best});
 }
 return {candidate:true,live:false,accessConnected:false,results};
}
