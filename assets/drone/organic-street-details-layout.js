// Deterministic furnishing placement on the same centerlines as the drivable world.
// No changes to the graph, campaign content, road widths or terrain.
import {createColliderQuery} from './spatial-colliders.js';
import {makeArchitectureCorridors,corridorConflict} from './planning/organic-block-architecture.js';
export const STREET_ASSET_BOUNDS={
 WaterManhole:[.691,.068,.691],UtilityCabinet:[.52,1.119,.432],MetalWasteBin:[.67,.972,.554],
 StreetBench:[1.862,.867,.67],MarketCrate:[.506,.254,.406],TrafficSignal:[.49,3.995,.77],
 TrafficSignalArm:[1.855,4.277,.77],WayfindingPole:[1.03,2.845,.38],ReflectiveBollard:[.26,.94,.26],
 Guardrail4m:[4.035,1.045,.377],StormDrain:[.785,.078,.426],BusShelter:[4.14,2.71,1.85],SlowSign:[.73,2.545,.38]
};
// Measured actual local GLB extents, including non-centred signal heads and negative flush drain base.
export const STREET_ASSET_EXTENTS=Object.freeze({
 WaterManhole:[[-.346,-.068,-.346],[.346,0,.346]],UtilityCabinet:[[-.261,0,-.217],[.261,1.121,.217]],MetalWasteBin:[[-.344,0,-.278],[.327,.972,.278]],StreetBench:[[-.932,0,-.336],[.932,.867,.336]],MarketCrate:[[-.253,0,-.203],[.253,.255,.203]],TrafficSignal:[[-.246,0,-.241],[.246,3.996,.531]],TrafficSignalArm:[[-.191,0,-.301],[1.666,4.278,.471]],WayfindingPole:[[-.515,0,-.191],[.515,2.846,.191]],ReflectiveBollard:[[-.131,0,-.131],[.131,.94,.131]],Guardrail4m:[[-2.018,0,-.170],[2.018,1.045,.208]],StormDrain:[[-.393,0,-.214],[.393,.078,.214]],BusShelter:[[-2.071,-.001,-.925],[2.071,2.711,.925]],SlowSign:[[-.365,0,-.191],[.365,2.546,.191]]
});
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const overlap=(a,b,p=0)=>a.minX<b.maxX+p&&a.maxX>b.minX-p&&a.minZ<b.maxZ+p&&a.maxZ>b.minZ-p;
const distBox=(p,b)=>Math.hypot(Math.max(b.minX-p.x,0,p.x-b.maxX),Math.max(b.minZ-p.z,0,p.z-b.maxZ));
const defaultWalk=r=>r.sidewalk??({arterial:3.6,collector:2.8,local:2.2}[r.kind]||0);
const lengthOf=path=>path.length??path.cumulative.at(-1);
function sample(path,d){
 d=clamp(d,0,lengthOf(path));let i=1;while(i<path.cumulative.length-1&&path.cumulative[i]<d)i++;
 const a=path.points[i-1],b=path.points[i],l=path.cumulative[i]-path.cumulative[i-1]||1,t=(d-path.cumulative[i-1])/l,dx=b.x-a.x,dz=b.z-a.z,k=Math.hypot(dx,dz)||1;
 return{x:a.x+dx*t,z:a.z+dz*t,y:(a.y??.058)+((b.y??.058)-(a.y??.058))*t,dx:dx/k,dz:dz/k};
}
function corridorProjection(q,path){let best=null;for(let i=1;i<path.points.length;i++){const a=path.points[i-1],b=path.points[i],dx=b.x-a.x,dz=b.z-a.z,t=clamp(((q.x-a.x)*dx+(q.z-a.z)*dz)/(dx*dx+dz*dz||1),0,1),distance=Math.hypot(q.x-a.x-t*dx,q.z-a.z-t*dz);if(!best||distance<best.distance){const along=path.cumulative[i-1]+t*(path.cumulative[i]-path.cumulative[i-1]);best={distance,along,remaining:path.length-along,y:a.y+t*(b.y-a.y)}}}return best}
export function streetAssetBox(p){
 const [lo,hi]=STREET_ASSET_EXTENTS[p.name],c=Math.cos(p.yaw),s=Math.sin(p.yaw),corners=[lo[0],hi[0]].flatMap(x=>[lo[2],hi[2]].map(z=>({x:p.x+c*x+s*z,z:p.z-s*x+c*z})));
 return{minX:Math.min(...corners.map(v=>v.x)),maxX:Math.max(...corners.map(v=>v.x)),minZ:Math.min(...corners.map(v=>v.z)),maxZ:Math.max(...corners.map(v=>v.z)),minY:(p.y||0)+lo[1],maxY:(p.y||0)+hi[1]};
}
// Distinct ground plinth, narrow stem and elevated head. A single full-height
// rectangular collider would catch people on invisible air beneath the visor.
export function trafficSignalObstacles(p){
 const c=Math.cos(p.yaw),s=Math.sin(p.yaw);
 return [['base',.38,.38,0,.12,0],['post',.18,.18,.12,3.85,-.035],['head',.492,.53,2.70,3.995,.265]].map(([part,w,d,lo,hi,zOff])=>{
  const x=p.x+s*zOff,z=p.z+c*zOff,dx=(Math.abs(c)*w+Math.abs(s)*d)/2,dz=(Math.abs(s)*w+Math.abs(c)*d)/2;
  return {id:p.id+'-'+part,kind:'traffic-signal-'+part,minX:x-dx,maxX:x+dx,minZ:z-dz,maxZ:z+dz,minY:p.y+lo,maxY:p.y+hi,groundWidth:w,groundLength:d,groundYaw:p.yaw};
 });
}
function makeCorridors(roads,widthAt,rails,railClearance,lanePaths,accessPaths){
 const sampled=roads.map(r=>({...r,widthSamples:r.path.cumulative.map(d=>widthAt(r,d))}));
 return [
  ...makeArchitectureCorridors(sampled,.25),
  ...makeArchitectureCorridors(rails.map((r,i)=>({id:'rail-'+i,width:railClearance*2,path:Array.isArray(r)?{points:r}:r.path||r})),.25),
  ...makeArchitectureCorridors(lanePaths.map((r,i)=>({id:'lane-'+i,width:2.6,path:r.path||r})),.20),
  ...makeArchitectureCorridors(accessPaths.map((r,i)=>({id:'metro-access-'+i,width:r.width||1.45,path:r.path||r})),.20)
 ];
}
export function planOrganicStreetDetails(graph,{
 lots=[],rails=[],lanePaths=[],accessPaths=[],fixed=[],protectedArea=()=>false,widthAt=(r,d)=>r.width,sidewalkAt=defaultWalk,
 // Match gradedRoadRibbon(...,.10,.13); adapter can supply actual surveyed sidewalk height.
 sidewalkHeight=(r,d,p)=>p.y+.10,signalNetwork=null,signalSurvey=null,signalTerrain=null,railClearance=4.1,busBayAt=()=>false,limit=420,indexedCorridors=true
}={}){
 const {roads,nodes={},anchors=[],bounds={minX:-232,maxX:232,minZ:-232,maxZ:232}}=graph;
 const corridors=makeCorridors([...roads,...(graph.pedestrianLinks||[])],(r,d)=>r.kind==='walk'?r.width:widthAt(r,d),rails,railClearance,lanePaths,accessPaths),reserved=[...fixed,...lots.map(l=>l.bounds||l)],accepted=[],rejected={},occupied=[];
 // Static broad phase over the *same* surveyed corridor and parcel extents.
 // Query results retain insertion order; every prior narrow-phase predicate
 // below remains unchanged, including first rejection reason.
 const corridorRows=indexedCorridors?corridors.map(c=>({...c.bounds,corridor:c})):null,corridorQuery=indexedCorridors?createColliderQuery({cell:12}):null;
 const reserveQuery=indexedCorridors?createColliderQuery({cell:16}):null;
 corridorQuery?.sync(corridorRows);reserveQuery?.sync(reserved);
 const nearbyCorridors=b=>corridorQuery?corridorQuery.rect(b.minX,b.minZ,b.maxX,b.maxZ).map(row=>row.corridor):corridors;
 const nearbyReserved=b=>reserveQuery?reserveQuery.rect(b.minX-.15,b.minZ-.15,b.maxX+.15,b.maxZ+.15):reserved;
 const streets=roads.filter(r=>!r.grade&&!r.authored&&!r.id.startsWith('existing-')&&['arterial','collector','local'].includes(r.kind));
 const atNode=new Map();for(const r of streets)for(const n of [r.a,r.b])if(n){const a=atNode.get(n)||[];a.push(r);atNode.set(n,a)}
 const nodePoints=Object.entries(nodes).map(([id,p])=>({id,...p}));const junctions=nodePoints.filter(n=>(atNode.get(n.id)?.length||0)>=3);
 function fail(why){rejected[why]=(rejected[why]||0)+1;return false}
 function add(r,d,side,name,{junction=null,roadSurface=false,verge=0}={}){
  if(accepted.length>=limit)return false;
  const p=sample(r.path,d),half=widthAt(r,d)/2,sw=sidewalkAt(r,d),[w,h,dep]=STREET_ASSET_BOUNDS[name];
  const isManhole=name==='WaterManhole',drain=name==='StormDrain';
  // +Z front faces road from the furnishing band. Pole faces arriving traffic.
  let yaw=Math.atan2(-side*p.dz,side*p.dx),extent=dep/2,off;
  if(name==='TrafficSignal'){yaw=Math.atan2(p.dx,p.dz)+(r.a===junction?0:Math.PI);extent=.246}
  if(isManhole){off=side*Math.min(half*.32,1.45)}
  else if(drain){off=side*(half-.32)}
  else if(name==='TrafficSignal'&&verge){off=side*(half+sw+extent+verge)}
  else{const clear=name==='TrafficSignal'?1.15:1.35;if(sw<extent*2+clear)return fail('sidewalk-clearance');off=side*(half+sw-extent-.04)}
  const x=p.x+p.dz*off,z=p.z-p.dx*off;
  const y=verge?signalTerrain?.heightAt(x,z):isManhole?p.y+.003:drain?p.y-.078+.003:sidewalkHeight(r,d,p);
  // A freestanding verge post must be supported by dry, approximately level
  // ground, not hovering beyond a raised deck or submerged by a road fill.
  if(verge&&(!Number.isFinite(y)||Math.abs(y-p.y)>.48))return fail('verge-grade');
  const item={id:'infra-'+r.id+'-'+name+'-'+d.toFixed(2)+'-'+side,name,x,y,z,yaw,road:r.id,along:d,side,roadSurface,junction,kind:name==='TrafficSignal'?'signal':roadSurface?'surface':name==='BusShelter'?'shelter':'furniture'};
  item.bounds=streetAssetBox(item);const b=item.bounds;
  if(name==='TrafficSignal'&&signalNetwork){
   if(!signalSurvey||!signalTerrain||signalSurvey.fit(b,{margin:.22,waterMargin:.5}))return fail('physical-survey');
   if(verge){const corners=[b.minX,b.maxX].flatMap(xx=>[b.minZ,b.maxZ].map(zz=>signalTerrain.heightAt(xx,zz)));if(corners.some(h=>!Number.isFinite(h)||Math.abs(h-y)>.085))return fail('verge-footing')}
   item.footing=verge?'verge':'sidewalk';item.sidewalkWidth=sw;
  }
  if(b.minX<bounds.minX||b.maxX>bounds.maxX||b.minZ<bounds.minZ||b.maxZ>bounds.maxZ)return fail('bounds');
  if([item,{x:b.minX,z:b.minZ},{x:b.maxX,z:b.minZ},{x:b.maxX,z:b.maxZ},{x:b.minX,z:b.maxZ}].some(protectedArea))return fail('protected');
  if(nearbyReserved(b).some(q=>q&&overlap(b,q,.15)))return fail('fixed-or-plot');
  if(occupied.some(q=>overlap(b,q,.55)))return fail('furniture-clearance');
  // Avoid every road corridor; only flush surface details may overlap their own road.
  for(const c of nearbyCorridors(b)){if(roadSurface&&(c.id===r.id||c.id.startsWith('lane-')))continue;if(!overlap(b,c.bounds))continue;if(corridorConflict(b,[c]))return fail(c.id.startsWith('rail-')?'rail':'road-or-lane');}
  // Preserve junction approach/apron and crossings, including non-signalised intersections.
  if(junctions.some(n=>n.id!==junction&&distBox(n,b)<8))return fail('junction');
  if(!junction&&nodePoints.some(n=>distBox(n,b)<5))return fail('node');
  accepted.push(item);occupied.push(b);return true;
 }
 // Select ONLY major at-grade junctions. A pole per approaching arm where a sidewalk
 // actually exists and the complete pole/head footprint can clear all other arms.
 for(const n of junctions){
  const rs=atNode.get(n.id);if(!rs.some(r=>r.kind==='arterial')&&rs.length<4)continue;
  if(signalNetwork&&!rs.some(r=>r.kind==='arterial'||r.kind==='collector'))continue; // No signals on quiet residential-only grids.
  const actual=signalNetwork?.nodes.find(j=>Math.abs(j.y-n.y)<.24&&Math.hypot(j.x-n.x,j.z-n.z)<.55);
  const approaches=actual?new Map(actual.incoming.map(id=>signalNetwork.laneMap.get(id)).filter(l=>l.spawnable&&l.next.length).map(l=>[l.roadId+':'+l.direction,l])):null;
  // Restrict this pass to real authored endpoints on non-grade streets. If
  // even one live direction (including a ramp or midroad arm) is unsupported,
  // this junction remains unsignalised with its existing turn reservations.
  if(signalNetwork&&(!approaches||approaches.size<3||[...approaches.values()].some(l=>!rs.some(r=>r.id===l.roadId&&(l.direction===1?r.b:r.a)===n.id))))continue;
  const before=accepted.length;
  const arms=approaches?[...approaches.values()].map(l=>({r:rs.find(r=>r.id===l.roadId),side:l.direction,l})):rs.map(r=>({r,side:r.a===n.id?-1:1,l:null}));
  for(const {r,side,l} of arms){
   const len=lengthOf(r.path),atStart=r.a===n.id,setback=Math.max(8,widthAt(r,atStart?0:len)/2+4);
   if(len<setback+5)continue;let placed=false;
   for(const verge of (signalNetwork?[0,.20,.60,1.15]:[0])){
    for(const extra of (signalNetwork?[0,1.5,3,-1,4.5,6]:[0,1.5,3])){
     const d=atStart?setback+extra:len-setback-extra;if(d<=2||d>=len-2)continue;
     if(l){const c=sample(r.path,d),q=corridorProjection(c,l.path);if(!q||q.distance>6.8||q.remaining>12||q.along<.28||Math.abs(c.y-q.y)>.48)continue;}
     if(add(r,d,side,'TrafficSignal',{junction:n.id,verge})){placed=true;break}
    }
    if(placed)break;
   }
  }
  // Atomic groups only: no fake, unlit or wrong-way signals on half-equipped
  // junctions. The same verified objects feed the renderer and controller.
  if(approaches&&accepted.length-before!==approaches.size){occupied.length=before;accepted.length=before;fail('incomplete-signal-group')}
 }
 for(const r of streets){
  const len=lengthOf(r.path);if(len<24)continue;
  const isMajor=r.kind!=='local',isLarge=r.kind==='arterial';
  // Bare utility covers and drains only on their actual road surface.
  for(let d=14;d<len-12;d+=31){add(r,d,1,'WaterManhole',{roadSurface:true});if(d+6<len-10)add(r,d+6,-1,'StormDrain',{roadSurface:true});}
  // Furniture belongs to outside sidewalk strip, keeps >=1.35m travel clearance.
  for(let d=14;d<len-10;d+=22){
   const side=((Math.round(d/22)+r.id.length)%2)?-1:1;
   add(r,d,side,isMajor?'StreetBench':'UtilityCabinet');
   if(d+3<len-10)add(r,d+3,side,'MetalWasteBin');
   if(d+7<len-10)add(r,d+7,-side,'UtilityCabinet');
   if(d+10<len-10&&r.id.includes('market'))add(r,d+10,side,'MarketCrate');
   if(isMajor&&d+12<len-10)add(r,d+12,-side,'ReflectiveBollard');
  }
  // A shelter requires an author-supplied, verified bus bay footprint and enough
  // sidewalk depth. Until urban road surfaces actually include bus bays, use
  // small stops without suggesting that vehicles should stop in through lanes.
  if(isLarge&&len>=42){
   const d=len*.57;
   for(const side of [-1,1])if(busBayAt(r,d,side)&&add(r,d,side,'BusShelter')){add(r,d+5,side,'WayfindingPole');break}
  }
 }
 return{placements:accepted,rejected,counts:Object.fromEntries(Object.keys(STREET_ASSET_BOUNDS).map(n=>[n,accepted.filter(p=>p.name===n).length])),junctions:junctions.map(n=>n.id),sources:'Verified CC0 + original infrastructure; stage review only'};
}
