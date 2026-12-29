// Physical placement shared by lamps, gallery boards and district furniture. One survey against
// rendered road widths, directed lane turns, pedestrian paths, rail and fixed building envelopes.
import {makeArchitectureCorridors,corridorConflict} from './planning/organic-block-architecture.js';
import {organicWidthAt} from './planning/organic-plan.js';
const box=(x,z,w,d,y=0,h=0)=>({minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2,minY:y,maxY:y+h});
const overlap=(a,b,p=0)=>a.minX<b.maxX+p&&a.maxX>b.minX-p&&a.minZ<b.maxZ+p&&a.maxZ>b.minZ-p;
const shortDist=(x,z,a)=>Math.hypot(Math.max(a.minX-x,0,x-a.maxX),Math.max(a.minZ-z,0,z-a.maxZ));
export function orientedPlacementBox(x,z,w,d,yaw,y=0,h=0){const c=Math.abs(Math.cos(yaw)),s=Math.abs(Math.sin(yaw));return box(x,z,w*c+d*s,w*s+d*c,y,h)}
export function surveyPlacement({graph,lanes=[],railPaths=[],accessPaths=[],fixed=[],terrain,busBays=[]}){
 const corridors=[
  ...makeArchitectureCorridors(graph.roads,.12),
  ...makeArchitectureCorridors((graph.pedestrianLinks||[]).map(r=>({...r,width:r.width||1.5})),.22),
  ...makeArchitectureCorridors(accessPaths.map((r,i)=>({id:'metro-access-'+i,width:r.width||1.45,path:r.path||r})),.22),
  ...makeArchitectureCorridors(railPaths.map((r,i)=>({id:'metro-'+i,width:8.2,path:Array.isArray(r)?{points:r}:r.path||r})),.22),
  ...makeArchitectureCorridors(lanes.filter(l=>l.path?.points?.length>1).map((l,i)=>({id:'travel-lane-'+i,width:2.6,path:l.path})),.20)
 ];
 // Continuous exact corridor queries are conservative: even elevated road projection is reserved.
 // Spatial index reduces checks but never changes the actual physical segment test.
 const grid=new Map(),size=16,keys=b=>{const list=[];for(let i=Math.floor(b.minX/size);i<=Math.floor(b.maxX/size);i++)for(let j=Math.floor(b.minZ/size);j<=Math.floor(b.maxZ/size);j++)list.push(i+':'+j);return list};
 for(const c of corridors)for(const k of keys(c.bounds)){if(!grid.has(k))grid.set(k,[]);grid.get(k).push(c)}
 const occupied=[...fixed,...busBays].filter(b=>b&&Number.isFinite(b.minX)&&Number.isFinite(b.maxX)&&Number.isFinite(b.minZ)&&Number.isFinite(b.maxZ));
 const conflict=b=>corridorConflict(b,[...new Set(keys(b).flatMap(k=>grid.get(k)||[]))]);
 const fit=(b,{ignore=()=>false,extra=[],margin=.18,waterMargin=.25}={})=>{
  if(b.minX<graph.bounds.minX||b.maxX>graph.bounds.maxX||b.minZ<graph.bounds.minZ||b.maxZ>graph.bounds.maxZ)return 'bounds';
  if(conflict(b))return 'road-or-rail';
  if([...occupied,...extra].some(q=>!ignore(q)&&overlap(b,q,margin)))return 'fixed-or-occupied';
  if(terrain?.waterAt){for(const x of [b.minX,(b.minX+b.maxX)/2,b.maxX])for(const z of [b.minZ,(b.minZ+b.maxZ)/2,b.maxZ])if(terrain.waterAt(x,z,waterMargin))return 'water'}
  return null;
 };
 return {fit,conflict,occupied,add:b=>occupied.push(b)};
}
function sample(r,d){const c=r.path.cumulative,p=r.path.points;let i=1;while(i<c.length-1&&c[i]<d)i++;const a=p[i-1],b=p[i],t=(d-c[i-1])/Math.max(.001,c[i]-c[i-1]),dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1;return{x:a.x+dx*t,z:a.z+dz*t,y:a.y+(b.y-a.y)*t,dx:dx/l,dz:dz/l}}
const actualSidewalk=r=>r.kind==='arterial'?1.85:r.kind==='collector'?1.5:r.kind==='local'?1.12:0;
export const LAMP_BOUNDS=Object.freeze({w:.704,d:.388,h:3.871,baseWidth:.298,headY:3.33});
export function planSurveyedLamps(graph,survey,{terrain,limit=180,existing=[]}={}){
 const placements=[],rejected={},occupied=existing.map(p=>orientedPlacementBox(p.x,p.z,LAMP_BOUNDS.w,LAMP_BOUNDS.d,p.yaw||0,p.y||0,LAMP_BOUNDS.h));
 const streets=graph.roads.filter(r=>!r.grade&&!r.authored&&!r.id.startsWith('existing-')&&actualSidewalk(r)>0).sort((a,b)=>(a.kind==='local')-(b.kind==='local')||a.id.localeCompare(b.id));
 for(const r of streets){const length=r.path.length,sw=actualSidewalk(r);if(length<22)continue;
  for(let d=10;d<length-8&&placements.length<limit;d+=r.kind==='local'?30:22){
   const p=sample(r,d),half=organicWidthAt(r,d)/2;let placed=0;
   for(const side of [-1,1]){if(placements.length>=limit)break;
    // Ground-level base radius is .149m. Keep the usable pedestrian strip >=.93m
    // on narrow local sidewalks, and >=1.25m on the collector/arterial sidewalks.
    const minClear=sw<1.3?.93:1.25,outer=half+sw+.10;
    for(const offset of [Math.max(half+minClear+.15,outer-.17),outer+.2,outer+.48]){
     const x=p.x+p.dz*side*offset,z=p.z-p.dx*side*offset,yaw=Math.atan2(p.dx,p.dz),ground=terrain?.heightAt(x,z)??p.y;
     const y=offset<=outer?p.y+.115:ground;if(Math.abs(ground-y)>.45)continue;
     const b=orientedPlacementBox(x,z,LAMP_BOUNDS.w,LAMP_BOUNDS.d,yaw,y,LAMP_BOUNDS.h);
     if(placements.some(v=>Math.hypot(v.x-x,v.z-z)<10)||existing.some(v=>Math.hypot(v.x-x,v.z-z)<7)){rejected.spacing=(rejected.spacing||0)+1;continue}
     const why=survey.fit(b,{extra:occupied,margin:.20});if(why){rejected[why]=(rejected[why]||0)+1;continue}
     const pole=orientedPlacementBox(x,z,LAMP_BOUNDS.baseWidth,LAMP_BOUNDS.baseWidth,yaw,y,LAMP_BOUNDS.h);
     placements.push({id:'survey-lamp-'+r.id+'-'+d+'-'+side,name:'StreetLamp',road:r.id,along:d,side,x,y,z,yaw,bounds:b,poleBounds:pole,walkClearance:offset-half-LAMP_BOUNDS.baseWidth/2});occupied.push(b);placed++;break;
    }
   }
  }
 }
 return {placements,rejected};
}
function segmentHitsBox(a,b,o){let lo=0,hi=1;for(const [v,d,m,M] of [[a.x,b.x-a.x,o.minX,o.maxX],[a.z,b.z-a.z,o.minZ,o.maxZ]]){if(Math.abs(d)<1e-8){if(v<m||v>M)return false}else{let u=(m-v)/d,w=(M-v)/d;if(u>w)[u,w]=[w,u];lo=Math.max(lo,u);hi=Math.min(hi,w);if(lo>hi)return false}}return hi>.06&&lo<.96}
export function planDistrictGallery(zone,items,survey,{terrain,preferredRadius=7}={}){
 const accepted=[],viewReserves=[],missing=[],oldLanding=zone.id==='drinks'?'night landing':zone.id==='beauty'?'lake landing':zone.id==='studio'?'studio landing':zone.id==='village'?'village landing':zone.id==='contact'?'hill landing':null;
 const ignore=q=>q.id===oldLanding;
 for(let i=0;i<items.length;i++){
  const item=items[i];let selected=null;
  // Match old gallery design, but the artwork now faces a clear landing-pad approach,
  // and every physical board has a surveyed footprint and unobstructed display corridor.
  const preferred=(i-(items.length-1)/2)*.65,angles=[0,.35,-.35,.7,-.7,1.05,-1.05,1.4,-1.4,1.8,-1.8,2.3,-2.3,2.8,-2.8,Math.PI];
  outer:for(const width of [items.length===4?4.25:4.85,3.85,3.2,2.7])for(const radius of [preferredRadius,8.5,10.5,13.5,16.5,20])for(const a0 of angles){
   const a=preferred+a0,x=zone.x+Math.sin(a)*radius,z=zone.z-Math.cos(a)*radius,yaw=Math.atan2(zone.x-x,zone.z-z),ground=terrain?.heightAt(x,z)??0,height=Math.min(3.9,width*.88);
   const b=orientedPlacementBox(x,z,width+.58,.96,yaw,ground,height+.72);
   if(shortDist(zone.x,zone.z,b)<4.65||accepted.some(q=>Math.hypot(q.x-x,q.z-z)<Math.max(3.4,width*.90)))continue;
   if(survey.fit(b,{ignore,extra:accepted.map(q=>q.bounds),margin:.18}))continue;
   const eye={x:zone.x,z:zone.z},target={x,z};
   if([...survey.occupied,...accepted.map(q=>q.bounds)].some(q=>!ignore(q)&&segmentHitsBox(eye,target,q)))continue;
   const reserve=box((eye.x+x)/2,(eye.z+z)/2,Math.abs(x-eye.x)+width*.56,Math.abs(z-eye.z)+width*.56,0,5);
   selected={id:'district-gallery-'+zone.id+'-'+item.id,item,x,y:ground,z,yaw,w:width,h:height,bounds:b,viewReserve:reserve};break outer;
  }
  if(!selected){missing.push(item.id);continue}
  accepted.push(selected);viewReserves.push(selected.viewReserve);survey.add(selected.bounds);
 }
 return {placements:accepted,viewReserves,missing};
}
export function planDistrictMarker(zone,survey,{terrain,width=5}={}){
 const key={launch:'central civic plaza',drinks:'night landing',beauty:'lake landing',studio:'studio landing',village:'village landing',contact:'hill landing'}[zone.id],ignore=q=>q.id===key;
 for(const radius of [6.5,8.5,11.5,14.5,18])for(const a of [Math.PI,2.5,-2.5,1.9,-1.9,1.2,-1.2,.6,-.6,0]){
  const x=zone.x+Math.sin(a)*radius,z=zone.z-Math.cos(a)*radius,yaw=Math.atan2(zone.x-x,zone.z-z),y=terrain?.heightAt(x,z)??0;
  const b=orientedPlacementBox(x,z,width,.24,yaw,y,1.3);if(shortDist(zone.x,zone.z,b)<4.65||survey.fit(b,{ignore,margin:.18}))continue;
  if(survey.occupied.some(q=>!ignore(q)&&segmentHitsBox(zone,{x,z},q)))continue;
  const p={id:'district-name-'+zone.id,x,y,z,yaw,width,bounds:b};survey.add(b);return p;
 }
 return null;
}
// Original VillaBalcony porch/door dimensions measured from authored GLB and source.
export const HOME_MODEL_BOUNDS={min:[-4.156,-.10,-4.665],max:[4.156,6.221,5.501],door:{x:-.28,z:4.45}};
export function planFictionalHome(graph,zone,survey,{terrain}={}){
 const candidates=[];
 for(const r of graph.roads){if(r.grade||r.authored||!['local','collector'].includes(r.kind))continue;const length=r.path.length;
  for(let d=6;d<length-5;d+=5){const p=sample(r,d);if(Math.hypot(p.x-zone.x,p.z-zone.z)>72)continue;
   for(const side of [-1,1])for(const scale of [1.20,1.08,.95]){
    const offset=organicWidthAt(r,d)/2+actualSidewalk(r)+3.5+5.501*scale,x=p.x+p.dz*side*offset,z=p.z-p.dx*side*offset,yaw=Math.atan2(p.x-x,p.z-z),co=Math.cos(yaw),si=Math.sin(yaw),w=(HOME_MODEL_BOUNDS.max[0]-HOME_MODEL_BOUNDS.min[0])*scale,depth=(HOME_MODEL_BOUNDS.max[2]-HOME_MODEL_BOUNDS.min[2])*scale,offsetZ=(HOME_MODEL_BOUNDS.min[2]+HOME_MODEL_BOUNDS.max[2])/2*scale,ground=terrain?.heightAt(x,z)??0;
    const b=orientedPlacementBox(x+si*offsetZ,z+co*offsetZ,w,depth,yaw,ground,(HOME_MODEL_BOUNDS.max[1]-HOME_MODEL_BOUNDS.min[1])*scale);
    if(survey.fit(b,{margin:.6,waterMargin:.5}))continue;
    const corners=[b.minX,b.maxX].flatMap(x=>[b.minZ,b.maxZ].map(z=>terrain?.heightAt(x,z)??ground));
    if(Math.max(...corners,ground)-Math.min(...corners,ground)>.65)continue;
    const doorX=x+co*HOME_MODEL_BOUNDS.door.x*scale+si*HOME_MODEL_BOUNDS.door.z*scale,doorZ=z-si*HOME_MODEL_BOUNDS.door.x*scale+co*HOME_MODEL_BOUNDS.door.z*scale,entryX=x+co*HOME_MODEL_BOUNDS.door.x*scale+si*5.95*scale,entryZ=z-si*HOME_MODEL_BOUNDS.door.x*scale+co*5.95*scale;
    const entry=box(entryX,entryZ,.65,.65,ground,2);if(survey.fit(entry,{margin:.10}))continue;
    const walk=box((entryX+p.x)/2,(entryZ+p.z)/2,Math.abs(entryX-p.x)+.7,Math.abs(entryZ-p.z)+.7,ground,2);
    // Actual street-side walking approach, not a detached interior menu marker.
    if(survey.occupied.some(o=>overlap(walk,o,.05)))continue;
    candidates.push({id:'fictional-village-home',name:"Gurzant's House",model:'PunjabiKothi',zone:zone.id,room:'house',road:r.id,x,y:ground-HOME_MODEL_BOUNDS.min[1]*scale,z,yaw,scale,bounds:b,door:{x:doorX,y:ground+.16,z:doorZ},entrance:{name:"Gurzant's House",type:'door',zone:zone.id,room:'house',x:entryX,y:terrain?.heightAt(entryX,entryZ)??ground,z:entryZ},score:Math.hypot(x-zone.x,z-zone.z)+3*(1.2-scale)});
   }
  }
 }
 candidates.sort((a,b)=>a.score-b.score);const home=candidates[0]||null;if(home)survey.add(home.bounds);return home;
}
