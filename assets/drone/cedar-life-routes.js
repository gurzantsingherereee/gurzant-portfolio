// Cedar Junction schedules on actual authored road/sidewalk sections only.
// No fictional road geometry or whole-world pedestrian simulation.
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
const same=(a,b)=>dist(a,b)<.75;
const node=(x,z)=>({x,z}),X=[630,730,830,910],Z=[-1240,-1160,-1080];
const pointAt=(path,d)=>{d=clamp(d,0,path.length);let lo=0,hi=path.points.length-1;while(lo+1<hi){const m=(lo+hi)>>1;if(path.points[m].d<=d)lo=m;else hi=m}const a=path.points[lo],b=path.points[hi],t=(d-a.d)/(b.d-a.d||1);return{x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t,yaw:Math.atan2(-(b.x-a.x),-(b.z-a.z))};};
const pathArrays=cedar=>(cedar?.paths||[]).map(p=>Array.isArray(p)?p:p?.sections).filter(p=>Array.isArray(p)&&p.length>=2);
const nodePath=(paths,a,b)=>{for(const p of paths){if(same(p[0],a)&&same(p.at(-1),b))return p;if(same(p[0],b)&&same(p.at(-1),a))return p.slice().reverse();}return null;};
const compact=points=>points.filter((v,i)=>!i||dist(points[i-1],v)>.001);
function stitch(paths,nodes){const rows=[];for(let i=1;i<nodes.length;i++){const p=nodePath(paths,nodes[i-1],nodes[i]);if(!p)return null;rows.push(...p);}return compact(rows);}
// All nodes must be exact endpoints of the delivered physical road paths.
// If one segment is missing, the whole circuit is rejected.
export function cedarTrafficCircuits(cedar,capitalExpansion){
 const paths=pathArrays(cedar),out=[];
 const add=(id,points,closed=true,fallback=[])=>{if(points?.length>5&&(!closed||same(points[0],points.at(-1))))out.push({id,points,width:7.2,closed,fallback});};
 const n=(a,b)=>node(X[a],Z[b]);
 add('cedar-perimeter-circuit',stitch(paths,[n(0,0),n(1,0),n(2,0),n(3,0),n(3,1),n(3,2),n(2,2),n(1,2),n(0,2),n(0,1),n(0,0)]));
 add('cedar-market-circuit',stitch(paths,[n(2,1),n(3,1),n(3,2),n(2,2),n(2,1)]));
 const low=(x,z)=>node(x,z);
 add('cedar-south-grove-circuit',stitch(paths,[n(0,2),n(1,2),low(730,-1000),low(630,-1000),n(0,2)]));
 add('cedar-south-market-circuit',stitch(paths,[low(730,-1000),low(830,-1000),low(830,-920),low(730,-920),low(730,-1000)]));
 // Inter-town loop: actual twin links plus the existing East Gardens edge.
 // Existing path may contain a junction endpoint in its middle, so cut at
 // closest physical section only if <2.5m from the delivered approach.
 const links=paths.map(p=>p[0].x<p.at(-1).x?p:p.slice().reverse()).filter(p=>p[0].x<500&&p.at(-1).x>600).sort((a,b)=>a.at(-1).z-b.at(-1).z);
 if(links.length>=2){
  const upper=links[0],lower=links.at(-1),u=upper.at(-1),l=lower.at(-1),middle=stitch(paths,[u,n(0,1),l]);
  // Straight-through link lanes stay on the real arterial and continuation
  // even if the full T-junction turn circuit fails the vehicle hull survey.
  // Endpoints are inset 6m onto actual asphalt, away from open ends.
  for(const [label,link,j] of [['north',upper,0],['south',lower,2]]){const continuation=stitch(paths,[n(0,j),n(1,j),n(2,j),n(3,j)]);if(continuation){const q=compact([...link,...continuation]);const clipAt=margin=>q.filter(p=>dist(p,q[0])>margin&&dist(p,q.at(-1))>6),clipped=clipAt(6);add('cedar-'+label+'-link-through',clipped,false,[clipAt(18),clipAt(32),clipAt(48)]);}}
  const east=capitalExpansion?.plans?.at(-1)?.paths?.[0]||null;
  if(middle&&east){
   const ix=p=>east.reduce((best,a,i)=>dist(a,p)<dist(east[best],p)?i:best,0),a=ix(lower[0]),b=ix(upper[0]);
   if(dist(east[a],lower[0])<2.5&&dist(east[b],upper[0])<2.5){
    const e=a<=b?east.slice(a,b+1):east.slice(b,a+1).reverse();
    add('cedar-east-gardens-through-circuit',compact([...upper,...middle,...lower.slice().reverse(),...e,upper[0]]));
   }
  }
 }
 return out;
}
const ANCHORS=Object.freeze([
 {id:'market',roleKey:'cedar-market',name:'Market guide',role:'Market guide',variant:'curator',x:870,z:-1155.5},
 {id:'station',roleKey:'cedar-commuter',name:'Cedar commuter',role:'Commuter',variant:'post',x:780,z:-1244.5},
 {id:'park',roleKey:'cedar-park',name:'Park keeper',role:'Park keeper',variant:'chai',x:680,z:-1164.5}
]);
export function cedarWalkPoint(path,d){return pointAt(path,d);}
function clearSide(cedar,x,z){
 const s=cedar.localSample(x,z,true);if(s?.kind!=='sidewalk'||!Number.isFinite(s.y))return null;
 // Actual sidewalk edges and excluded junctions. An actor's feet and body
 // footprint stay within the raised pedestrian surface at every sample.
 for(const [dx,dz] of [[.28,0],[-.28,0],[0,.28],[0,-.28]]){const q=cedar.localSample(x+dx,z+dz,true);if(q?.kind!=='sidewalk'||Math.abs(q.y-s.y)>.13)return null;}
 return s.y;
}
export function planCedarWalkRoutes(cedar){
 if(!cedar?.localSample)return [];
 const all=[];
 for(const [index,path] of pathArrays(cedar).entries()){
  if(path[0].x<600||path.at(-1).x<600)continue;
  for(const side of [1,-1]){
   let rows=[];const flush=()=>{
    if(rows.length>4){let d=0;const pts=rows.map((p,i)=>({...p,d:i?(d+=dist(p,rows[i-1])):0}));if(d>12)all.push({id:'cedar-walk:'+index+':'+side+':'+Math.round(pts[0].x)+':'+Math.round(pts[0].z),points:pts,length:d});}
    rows=[];
   };
   for(let i=0;i<path.length;i++){
    const q=path[i];if(dist(q,path[0])<10||dist(q,path.at(-1))<10){flush();continue;}
    const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz)||1;
    const x=q.x+side*4.5*dz/len,z=q.z-side*4.5*dx/len,y=clearSide(cedar,x,z);
    if(y===null){flush();continue;}
    const last=rows.at(-1);
    if(last){
     // Survey the complete walking sweep rather than just endpoints.
     const L=dist(last,{x,z});if(L>3.5||Array.from({length:Math.ceil(L/.45)},(_,k)=>(k+1)/(Math.ceil(L/.45)+1)).some(t=>clearSide(cedar,last.x+(x-last.x)*t,last.z+(z-last.z)*t)===null)){flush();}
    }
    rows.push({x,y,z});
   }
   flush();
  }
 }
 // Each named role anchors to a verified available sidewalk segment closest
 // to its actual civic approach, never directly on the road or inside a shop.
 const used=new Set(),routes=[];
 for(const anchor of ANCHORS){
  const nearest=all.filter(p=>!used.has(p.id)).map(p=>({p,d:Math.min(...p.points.map(q=>dist(q,anchor)))})).sort((a,b)=>a.d-b.d||a.p.id.localeCompare(b.p.id))[0];
  if(!nearest||nearest.d>30)continue;used.add(nearest.p.id);
  routes.push({...nearest.p,...anchor,id:'cedar-resident:'+anchor.id});
 }
 return routes;
}
export function cedarResidentFloor(cedar,x,z,{nearObstacles=()=>[],hasTileAt=()=>true}={}){
 if(!hasTileAt(x,z))return null;const y=clearSide(cedar,x,z);if(y===null)return null;
 if(nearObstacles(x,z,2).some(b=>x>b.minX-.37&&x<b.maxX+.37&&z>b.minZ-.37&&z<b.maxZ+.37&&(!Number.isFinite(b.minY)||b.minY<y+1.85&&b.maxY>y+.02)))return null;
 return y;
}
// A repeatable walking shift between two safe endpoints with a short dwell.
// Pausing / avoidance never teleports the actor or jumps their schedule.
export function advanceCedarWalker(a,dt,player,context){
 const path=a.cedarPath,side=a.walkDir||1,old=a.walkAlong??0;
 if(a.dwell>0)return {...a,dwell:Math.max(0,a.dwell-dt),speed:0};
 const n=clamp(old+side*.86*dt,0,path.length),p=pointAt(path,n),mid=pointAt(path,(old+n)*.5),floor=cedarResidentFloor(context.cedar,p.x,p.z,context),m=cedarResidentFloor(context.cedar,mid.x,mid.z,context);
 if(floor===null||m===null||Math.abs(floor-a.y)>.18||dist(p,player)<1.35||context.peers?.some(o=>o!==a&&dist(p,o)<1.25))return {...a,speed:0};
 const atEnd=side===1?n>=path.length:n<=0;
 return {...a,x:p.x,y:floor,z:p.z,yaw:side===1?p.yaw:p.yaw+Math.PI,walkAlong:n,walkDir:atEnd?-side:side,dwell:atEnd?2.1:0,speed:dt>0?dist(p,a)/dt:0};
}
