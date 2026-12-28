// Deterministic furnishing placement on the same centerlines as the drivable world.
// No changes to the graph, campaign content, road widths or terrain.
export const STREET_ASSET_BOUNDS={
 WaterManhole:[.691,.068,.691],UtilityCabinet:[.52,1.119,.432],MetalWasteBin:[.67,.972,.554],
 StreetBench:[1.862,.867,.67],MarketCrate:[.506,.254,.406],TrafficSignal:[.49,3.995,.77],
 TrafficSignalArm:[1.855,4.277,.77],WayfindingPole:[1.03,2.845,.38],ReflectiveBollard:[.26,.94,.26],
 Guardrail4m:[4.035,1.045,.377],StormDrain:[.785,.078,.426],BusShelter:[4.14,2.71,1.85],SlowSign:[.73,2.545,.38]
};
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
export function streetAssetBox(p){
 const [w,,d]=STREET_ASSET_BOUNDS[p.name],c=Math.cos(p.yaw),s=Math.sin(p.yaw);
 const hx=(Math.abs(w*c)+Math.abs(d*s))/2,hz=(Math.abs(w*s)+Math.abs(d*c))/2;
 return{minX:p.x-hx,maxX:p.x+hx,minZ:p.z-hz,maxZ:p.z+hz};
}
function makeCorridors(roads,widthAt,rails,railClearance){
 const list=[];for(const r of roads){if(!r.path?.points?.length)continue;let samples=[];for(let d=0;d<lengthOf(r.path);d+=.65)samples.push({...sample(r.path,d),half:widthAt(r,d)/2});samples.push({...sample(r.path,lengthOf(r.path)),half:widthAt(r,lengthOf(r.path))/2});list.push({id:r.id,samples,rail:false});}
 rails.forEach((r,i)=>{const points=Array.isArray(r)?r:(r.path?.points||r.points||[]);if(!points.length)return;let ss=[];for(let j=1;j<points.length;j++){const a=points[j-1],b=points[j],n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.65));for(let k=0;k<=n;k++)ss.push({x:a.x+(b.x-a.x)*k/n,z:a.z+(b.z-a.z)*k/n,half:railClearance});}list.push({id:'rail-'+i,samples:ss,rail:true})});
 return list.map(c=>{const h=Math.max(...c.samples.map(q=>q.half))+1;return{...c,bounds:{minX:Math.min(...c.samples.map(q=>q.x))-h,maxX:Math.max(...c.samples.map(q=>q.x))+h,minZ:Math.min(...c.samples.map(q=>q.z))-h,maxZ:Math.max(...c.samples.map(q=>q.z))+h}}});
}
export function planOrganicStreetDetails(graph,{
 lots=[],rails=[],fixed=[],protectedArea=()=>false,widthAt=(r,d)=>r.width,sidewalkAt=defaultWalk,
 // Match gradedRoadRibbon(...,.10,.13); adapter can supply actual surveyed sidewalk height.
 sidewalkHeight=(r,d,p)=>p.y+.10,railClearance=3.0,busBayAt=()=>false,limit=420
}={}){
 const {roads,nodes={},anchors=[],bounds={minX:-232,maxX:232,minZ:-232,maxZ:232}}=graph;
 const corridors=makeCorridors([...roads,...(graph.pedestrianLinks||[])],(r,d)=>r.kind==='walk'?r.width:widthAt(r,d),rails,railClearance),reserved=[...fixed,...lots.map(l=>l.bounds||l)],accepted=[],rejected={},occupied=[];
 const streets=roads.filter(r=>!r.grade&&!r.authored&&!r.id.startsWith('existing-')&&['arterial','collector','local'].includes(r.kind));
 const atNode=new Map();for(const r of streets)for(const n of [r.a,r.b])if(n){const a=atNode.get(n)||[];a.push(r);atNode.set(n,a)}
 const nodePoints=Object.entries(nodes).map(([id,p])=>({id,...p}));const junctions=nodePoints.filter(n=>(atNode.get(n.id)?.length||0)>=3);
 function fail(why){rejected[why]=(rejected[why]||0)+1;return false}
 function add(r,d,side,name,{junction=null,roadSurface=false,outer=false}={}){
  if(accepted.length>=limit)return false;
  const p=sample(r.path,d),half=widthAt(r,d)/2,sw=sidewalkAt(r,d),[w,h,dep]=STREET_ASSET_BOUNDS[name];
  const isManhole=name==='WaterManhole',drain=name==='StormDrain';
  // +Z front faces road from the furnishing band. Pole faces arriving traffic.
  let yaw=Math.atan2(-side*p.dz,side*p.dx),extent=dep/2,off;
  if(name==='TrafficSignal'){yaw=Math.atan2(p.dx,p.dz)+(r.a===junction?0:Math.PI);extent=Math.max(w,dep)/2}
  if(isManhole){off=side*Math.min(half*.32,1.45)}
  else if(drain){off=side*(half-.32)}
  else{if(sw<extent*2+1.35)return fail('sidewalk-clearance');off=side*(half+sw-extent-.12)}
  const x=p.x+p.dz*off,z=p.z-p.dx*off;
  const y=isManhole?p.y+.003:drain?p.y-.078+.003:sidewalkHeight(r,d,p);
  const item={id:'infra-'+r.id+'-'+name+'-'+d.toFixed(2)+'-'+side,name,x,y,z,yaw,road:r.id,along:d,side,roadSurface,junction,kind:name==='TrafficSignal'?'signal':roadSurface?'surface':name==='BusShelter'?'shelter':'furniture'};
  item.bounds=streetAssetBox(item);const b=item.bounds;
  if(b.minX<bounds.minX||b.maxX>bounds.maxX||b.minZ<bounds.minZ||b.maxZ>bounds.maxZ)return fail('bounds');
  if([item,{x:b.minX,z:b.minZ},{x:b.maxX,z:b.minZ},{x:b.maxX,z:b.maxZ},{x:b.minX,z:b.maxZ}].some(protectedArea))return fail('protected');
  if(reserved.some(q=>q&&overlap(b,q,.15)))return fail('fixed-or-plot');
  if(occupied.some(q=>overlap(b,q,.55)))return fail('furniture-clearance');
  // Avoid every road corridor; only flush surface details may overlap their own road.
  for(const c of corridors){if(c.id===r.id&&roadSurface)continue;if(!overlap(b,c.bounds))continue;for(const q of c.samples)if(distBox(q,b)<q.half+.25)return fail(c.rail?'rail':'road');}
  // Preserve junction approach/apron and crossings, including non-signalised intersections.
  if(junctions.some(n=>n.id!==junction&&distBox(n,b)<8))return fail('junction');
  if(!junction&&nodePoints.some(n=>distBox(n,b)<5))return fail('node');
  accepted.push(item);occupied.push(b);return true;
 }
 // Select ONLY major at-grade junctions. A pole per approaching arm where a sidewalk
 // actually exists and the complete pole/head footprint can clear all other arms.
 for(const n of junctions){
  const rs=atNode.get(n.id);
  if(!rs.some(r=>r.kind==='arterial')&&rs.length<4)continue;
  for(const r of rs){
   const len=lengthOf(r.path),setback=Math.max(8,widthAt(r,0)/2+4);
   if(len<setback+6)continue;
   // left-driving: approaching pole at left edge; try alternate only if clear.
   const side=r.a===n.id?-1:1;
   for(const extra of [0,1.5,3]){const d=r.a===n.id?setback+extra:len-setback-extra;if(d>2&&d<len-2&&add(r,d,side,'TrafficSignal',{junction:n.id}))break}
  }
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
