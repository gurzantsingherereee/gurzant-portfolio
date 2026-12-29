// Original procedural scenery. No external model/texture dependencies or invented clients.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import { DISTRICTS, CONTACT, LAUNCH, distanceToPad } from './flight.js';
import { districtProjects } from './projects.js';
import {createBazaarFrontage,setBazaarFacadeTier} from './old-bazaar.js';
import {aabb} from './collision.js';
import {createPortfolioLandmark} from './portfolio-landmarks.js';
import {activeTerrain} from './planning/organic-runtime.js';
import {streamBudget,createDistrictStream,horizontalDistance} from './streaming-policy.js';
import {ORGANIC_CITY,planNearest} from './planning/organic-plan.js';
import {BAZAAR_PROP_EXTENTS,bazaarPropEnvelope} from './bazaar/layout.js';
import architecture from './planning/organic-architecture-data.json' with {type:'json'};
// Coordinates below are surveyed against the physical organic lanes, metro, fixed parcels and retained lake.
// These are existing landmarks, not new districts or gameplay.
export const ORGANIC_LANDMARKS={
 lakeIslands:[[-148,-72],[-132,-72]],lakeBoats:[[-145,-62.5],[-135,-62.5]],
 hill:{x:63,z:106,footRadius:8.6,topRadius:7.8,depthScale:.64},concert:{x:-133,z:43,w:9,d:5},
 farmBeds:[
  [[-77.5,101.1],[-73.5,99.4],[-72.5,104.0],[-76.5,105.8]],
  [[-72.3,95.1],[-63.5,94.8],[-62.5,105.4],[-70.2,104.3]],
  [[-62.2,95],[-53.1,96.0],[-52.3,106.5],[-61.2,105.6]],
  [[-51.8,96.2],[-45.1,97.8],[-45.8,107.1],[-51.1,106.7]]
 ],
 farmPath:[[-79.2,106.6],[-70.8,105.2],[-61,106.6],[-52,107.6],[-45,108.0],[-41.4,105.6],[-37.0,102.7],[-32.7,101.6],[-30.3,100.45]],
 tractor:{x:-90,z:139},pump:{x:-40.2,z:104.5},dhaba:{x:-49,z:121},studioLab:{x:174.3,z:50},charpoys:[[-49.6,126.4],[-45.9,126.4]],baraat:{x:-73,z:147}
};
// Actual rendered Hill Viewpoint surfaces, not the old visual-only district
// platform. Their survey footprints are unchanged; these are physical solid
// decks, not highway layers or a route through the inside of a stage.
export const HILL_WALKABLE_SURFACES=Object.freeze([
 Object.freeze({id:'hill-sunset-deck',x:63,z:106,w:19,d:12,minY:0,top:1.30,kind:'plaza'}),
 Object.freeze({id:'hill-open-air-stage',x:86,z:110,w:12,d:8,minY:0,top:2.0,kind:'stage'})
]);
export function hillSurfaceSolids(){
 const out=HILL_WALKABLE_SURFACES.map(p=>({...aabb(p.x,(p.minY+p.top)/2,p.z,p.w,p.top-p.minY,p.d),kind:'transport-deck',id:p.id,landingSurface:'scenic-deck',landingLabel:p.kind==='stage'?'Clear stage':'Hill Viewpoint deck'}));
 // The actual cylindrical base is contained by the sunset deck footprint;
 // it extends below the upper deck and has no usable underpass.
 out.push({...aabb(63,-.92,106,ORGANIC_LANDMARKS.hill.footRadius*2,3.1,ORGANIC_LANDMARKS.hill.footRadius*2*ORGANIC_LANDMARKS.hill.depthScale),id:'hill-landmark-base'});
 for(let i=-3;i<=3;i++)out.push({...aabb(63+i*3,.9,112,.12,1.8,.15),id:'hill-deck-railing-post-'+i});
 out.push({...aabb(63,1.8,112,19,.12,.14),id:'hill-deck-railing-top'});
 return out;
}
export function hillWalkSurface(x,z,{priorY=null,spawnFromY=null}={}){
 for(const p of HILL_WALKABLE_SURFACES){
  if(Math.abs(x-p.x)>p.w/2-.035||Math.abs(z-p.z)>p.d/2-.035)continue;
  if(Number.isFinite(priorY)&&Math.abs(priorY-p.top)>.43)continue;
  if(Number.isFinite(spawnFromY)&&spawnFromY<p.top-.025)continue;
  return {y:p.top,kind:p.kind};
 }return null;
}
// Native dimensions of the *existing* checked-in campaign exports. The proof test reads
// the WebP headers independently. A case with no image is never given substitute artwork.
export const CAMPAIGN_SOURCE_PIXELS=Object.freeze({
 'haldirams':[1200,1200],'act-ii':[1200,1200],zydus:[1360,800],khoob:[1122,1402],
 'nat-habit':[1080,1080],everyuth:[1350,760],lloyd:[880,880],havells:[1200,742],
 bestor:[800,800],mutantishere:[1700,956],'28-black':[970,600],newatoms:[1536,1024],
 'haldirams-motion':[640,640],'gan-charger':[1200,1200],studies:[1600,656]
});
// Night District hero artwork must face the actual south street, not the old cans
// hidden behind the front row (reported screenshot on v3-local-023-025). Existing
// plot IDs and the road graph are retained; the art is mounted on the street wall.
const NIGHT_STREET_CAMPAIGNS=Object.freeze({'28-black':{x:-142.8,z:5.4,road:'v3-local-023-025'},newatoms:{x:-135,z:5.4,road:'v3-local-023-025'}});
const distanceXZ=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const isWorldPoint=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
const projectAspect=p=>{const raw=CAMPAIGN_SOURCE_PIXELS[p.id]||p.imageSize;return raw?.[0]>0&&raw?.[1]>0?raw[0]/raw[1]:null;};
function boxBlocksView(from,to,b){
 if(!b||![b.minX,b.maxX,b.minZ,b.maxZ].every(Number.isFinite))return false;
 let enter=0,leave=1;
 for(const [a,z,lo,hi] of [[from.x,to.x,b.minX,b.maxX],[from.y,to.y,b.minY??-1,b.maxY??12],[from.z,to.z,b.minZ,b.maxZ]]){
  const dir=z-a;if(Math.abs(dir)<1e-8){if(a<lo||a>hi)return false;continue}
  const u=(lo-a)/dir,v=(hi-a)/dir;enter=Math.max(enter,Math.min(u,v));leave=Math.min(leave,Math.max(u,v));if(enter>leave)return false;
 }
 return leave>.012&&enter<.982;
}
function roadEye(road,point){
 const ps=road?.path?.points||road?.points;if(!ps?.length||!isWorldPoint(point))return null;
 let best=null,along=0;
 for(let i=1;i<ps.length;i++){
  const a=ps[i-1],b=ps[i],dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz);
  if(length<1e-7)continue;
  const t=Math.max(0,Math.min(1,((point.x-a.x)*dx+(point.z-a.z)*dz)/(length*length)));
  const x=a.x+dx*t,z=a.z+dz*t,distance=Math.hypot(point.x-x,point.z-z);
  if(!best||distance<best.distance){const ay=Number.isFinite(a.y)?a.y:0,by=Number.isFinite(b.y)?b.y:ay;
   best={x,z,y:ay+(by-ay)*t,along:along+t*length,distance};}
  along+=length;
 }
 return best;
}
function bestFacadeEdge(corners,street){
 let best=null;
 for(let i=0;i<corners.length;i++){
  const a=corners[i],b=corners[(i+1)%corners.length],len=distanceXZ(a,b);if(len<.1)continue;
  const x=(a.x+b.x)/2,z=(a.z+b.z)/2,dx=(b.x-a.x)/len,dz=(b.z-a.z)/len;
  let nx=dz,nz=-dx;if((street.x-x)*nx+(street.z-z)*nz<0){nx=-nx;nz=-nz}
  const d=Math.hypot(street.x-x,street.z-z),facing=((street.x-x)*nx+(street.z-z)*nz)/(d||1);
  if(!best||d<best.d)best={x,z,len,nx,nz,d,facing};
 }
 return best;
}
// Portable contract: inject the graph actually rendered and surveyed *front-row* lots.
// A lot supplies id, zone, road, frontage, world-space measured exterior corners
// (building.corners or lot.corners), and building.y/h. Rear lots and flyovers never qualify.
// No V2 district coordinates or road names are referenced by this planner.
export function createCampaignFacadePlanner({graph,lots,fixed=[],colliders=[]}){
 if(!Array.isArray(graph?.roads)||!Array.isArray(lots))throw new TypeError('A campaign survey needs its rendered road graph and measured lots.');
 const roads=new Map(graph.roads.filter(r=>r?.id&&!(r.kind==='walk'||r.kind==='expressway')).map(r=>[r.id,r]));
 const anchors=new Map((graph.anchors||[]).map(z=>[z.id,z]));
 const reservations=[...fixed,...colliders],byZone=new Map();
 for(const lot of lots){
  // A specific surveyed semi-detached gap parcel in the screenshot is numbered
  // row 1 but owns a genuine open street frontage alongside row 0. All other
  // back-row parcels remain excluded, and it must pass the same visibility test.
  const nightFrontGap=graph===ORGANIC_CITY&&lot?.zone==='drinks'&&lot.road==='v3-local-023-025'&&lot.kind==='semi-detached-courtyard';
  if(!lot?.id||((lot.row??0)!==0&&!nightFrontGap)||lot.kind==='backlot'||lot.id.startsWith('backlot-'))continue;
  const b=lot.building||lot,zoneId=lot.zone??lot.district??b.district,road=roads.get(lot.road??lot.roadId);
  const corners=b.corners||lot.corners||b.footprint||lot.footprint;
  if(!zoneId||!road||!Array.isArray(corners)||corners.length<3||!corners.every(isWorldPoint))continue;
  const middle={x:corners.reduce((s,p)=>s+p.x,0)/corners.length,z:corners.reduce((s,p)=>s+p.z,0)/corners.length};
  const street=roadEye(road,!nightFrontGap&&isWorldPoint(lot.frontage)?lot.frontage:middle),base=b.y??lot.baseY,h=b.h??lot.height;
  if(!street||!Number.isFinite(base)||!Number.isFinite(h)||h<4||Math.abs(street.y-base)>1.6)continue;
  const f=bestFacadeEdge(corners,street);if(!f||f.facing<=.64||f.d>=30||f.d<2.1)continue;
  const candidate={lot:lot.id,zone:zoneId,road:road.id,model:b.model,hostPose:{x:b.x??middle.x,y:base,z:b.z??middle.z},along:street.along,
   x:f.x+.38*f.nx,z:f.z+.38*f.nz,y:base+Math.min(5.1,h*.55),nx:f.nx,nz:f.nz,
   eye:{x:street.x,y:street.y+1.72,z:street.z},maxW:Math.min(8.7,f.len*.86),maxH:Math.min(5.05,h*.47),
   d:f.d,facing:f.facing,edgeWidth:f.len,
   // Bounds often include forward balconies and awnings, not the load-bearing wall.
   // Two pairs of slim rear cantilevers span the measured recess and anchor the sign.
   mountDepth:Math.min(3.45,Math.max(2.15,.38+corners.reduce((v,p)=>Math.max(v,(f.x-p.x)*f.nx+(f.z-p.z)*f.nz),0)*.36)),
   hostCollider:lot.colliderId||lot.id};
  if(candidate.maxW<=3.2||candidate.maxH<=2.4)continue;
  const blocked=reservations.some(ob=>ob?.id!==candidate.hostCollider&&ob?.id!==lot.id&&boxBlocksView(candidate.eye,candidate,ob));
  if(blocked)continue;
  if(!byZone.has(zoneId))byZone.set(zoneId,[]);byZone.get(zoneId).push(candidate);
 }
 function select(zone,projects,extraObstacles=[]){
  const id=typeof zone==='string'?zone:zone.id,anchor=anchors.get(id)||zone,used=[],missing=[];
  const items=projects.filter(p=>p.image); // unchanged originals only; never synthesize a replacement or project
  const candidates=(byZone.get(id)||[]).filter(c=>!extraObstacles.some(ob=>ob?.id!==c.lot&&ob?.id!==c.hostCollider&&boxBlocksView(c.eye,c,ob))).map(c=>({
   ...c,score:(isWorldPoint(anchor)?distanceXZ(c,anchor):0)+c.d*.6-c.edgeWidth*.55
  })).sort((a,b)=>a.score-b.score||a.lot.localeCompare(b.lot));
  for(const item of items){
   const hero=graph===ORGANIC_CITY&&id==='drinks'?NIGHT_STREET_CAMPAIGNS[item.id]:null;
   if(hero)candidates.sort((a,b)=>{const score=c=>distanceXZ(c,hero)+(c.road!==hero.road?40:0)+(c.nz<.65?40:0)-c.edgeWidth*.15;return score(a)-score(b)||a.lot.localeCompare(b.lot)});
   const a=projectAspect(item);if(!a){missing.push({id:item.id,reason:'verified native dimensions missing'});continue}
   const viable=c=>{const w=Math.min(c.maxW,c.maxH*a),h=w/a;return w>=1.85&&h>=1.20;};
   // Prefer separated street-fronts; even a compact block may use distinct,
   // unobstructed hosts rather than silently dropping a real campaign.
   let which=-1;for(const sep of hero?[5,3,0]:[8,4,0]){which=candidates.findIndex(c=>viable(c)&&used.every(prev=>distanceXZ(prev,c)>sep));if(which>=0)break;}
   if(which<0){missing.push({id:item.id,reason:'no measured unobstructed frontage in district'});continue}
   const choice=candidates.splice(which,1)[0];used.push({...choice,item});
  }
  return{mounts:used,missing};
 }
 return{graph,select};
}
const legacySurvey={graph:ORGANIC_CITY,lots:architecture.lots,fixed:architecture.fixed,colliders:architecture.colliders};
// Backwards-compatible helper for older call sites / audits. Supplying layout replaces all
// default geometry inputs as a unit; old obstacles are not leaked into a moved city.
export function chooseArtworkFacades(zone,projects,obstacles=[],layout=legacySurvey){
 return createCampaignFacadePlanner(layout).select(zone,projects,obstacles).mounts;
}


import {distanceToRoadNetwork,distanceToRailNetwork,distanceToMetroAccess} from './traffic-paths.js';
export function createCityDetails(scene,textures,logo,lite,colliders=[],artworkLayout=legacySurvey){
 const campaignPlanner=createCampaignFacadePlanner(artworkLayout),campaignGaps=[];
 const mats=new Map(),textTex=[],chunks=new Map(),moving=[],lanterns=[],fireworks=[],events=[],frontages=[],interactionPoints=[],genericSites=[],placementRegistry=new Map();let night=false,wet=false,starCount=0,closed=false;const campaignMounts=[],nativeArt=new Set(),landmarks=[],cameraSolids=[];
 // Register measured physical structures independently of streamed rendering,
 // so a teleport/ride switch cannot briefly enter a still-decoding deck.
 colliders.push(...hillSurfaceSolids());
 const ground=(x,z)=>activeTerrain()?.heightAt(x,z)??-.1;
 const mat=(color,emit=false)=>{const k=color+emit;if(!mats.has(k))mats.set(k,new T.MeshStandardMaterial({color,roughness:.77,metalness:.03,emissive:emit?color:'#000000',emissiveIntensity:emit?.7:0}));return mats.get(k)};
 const palette=['#bc5434','#e6bc67','#3b847d','#663f64','#f0dace','#a65686'];
 const mesh=(g,m,p,x,y,z)=>{const o=new T.Mesh(g,typeof m==='string'?mat(m):m);o.position.set(x,y,z);o.castShadow=!lite;o.receiveShadow=!lite;p.add(o);return o};
 const box=(p,x,y,z,w,h,d,c)=>mesh(new T.BoxGeometry(w,h,d),c,p,x,y,z);
 const cyl=(p,x,y,z,r1,r2,h,c,n=12)=>mesh(new T.CylinderGeometry(r1,r2,h,n),c,p,x,y,z);
 const ball=(p,x,y,z,r,c,n=10)=>mesh(new T.SphereGeometry(r,n,7),c,p,x,y,z);
 const sign=(p,text,x,y,z,w,h,bg='#173331',fg='#fff1cf')=>{
  const c=document.createElement('canvas');c.width=768;c.height=256;const ctx=c.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,768,256);ctx.strokeStyle='#f4ca76';ctx.lineWidth=11;ctx.strokeRect(15,15,738,226);ctx.font='bold 68px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=fg;ctx.fillText(text,384,127,708);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;textTex.push(tex);return mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex}),p,x,y,z+.03);
 };
 function billboard(p,item,x,y,z,w=12,h=8){colliders.push(aabb(p.position.x+x,y,p.position.z+z,w+.5,h+.5,.55));const tex=textures.get(item?.id);box(p,x,y,z,w+.5,h+.5,.45,'#263c3e');if(tex){const ratio=(tex.image.width||1)/(tex.image.height||1),aw=Math.min(w,h*ratio);mesh(new T.PlaneGeometry(aw,aw/ratio),new T.MeshBasicMaterial({map:tex}),p,x,y,z+.26).userData.campaignPoster=item.id}else sign(p,item?.name||'Artwork placeholder',x,y,z+.24,w,h,'#373247','#fff');box(p,x,y-h/2-.9,z,.4,1.8,.4,'#526c6b')}
 function shop(p,x,z,name,c,i=0){
  const placements=placementRegistry.get(p)||[];const model=({'CREATIVE STUDIO':'House_Studio','DISCO / AIR':'House_Disco','CHAI CAFE':'House_Cafe','PUNJABI DHABA':'House_Dhaba','ROOFTOP CAFE':'House_Rooftop'})[name]||['House_2','House_3','House_4'][i%3];placements.push({model,x,y:0,z,yaw:0,scale:1});placementRegistry.set(p,placements);
  // House_2/3/4 actual GLB wall signboard front is +3.52m at y=2.89 (awning extends
  // to +5.13 below it). Mount the name just outside the signboard, not inside the wall.
  const h=({House_3:10.51,House_4:13.16}[model]??7.86),wx=p.position.x+x,wz=p.position.z+z;
  colliders.push({minX:wx-4.545,maxX:wx+4.545,minZ:wz-3.425,maxZ:wz+5.131,minY:0,maxY:h});
  // A cheap far/while-decoding silhouette remains at the real surveyed house
  // footprint; the actual authored GLB takes over nearby.
  let low=p.userData.shopProxies;if(!low){low=new T.Group();low.name='Distant district shop silhouettes';p.add(low);p.userData.shopProxies=low;}
  const wall=box(low,x,h*.46,z,8.98,h*.92,6.78,c),roof=box(low,x,h*.96,z,8.40,h*.08,6.30,'#a89984');wall.castShadow=roof.castShadow=false;

  sign(p,name,x,2.89,z+3.54,6.9,.49,i%2?'#854937':'#2e5254');
  // Real storefront threshold is the shutter/entry at x=-2.02, z=+3.42. The walk-up
  // interaction is immediately beyond the awning, so a pedestrian can reach it without
  // traversing the conservative whole-building collision box.
  const room={'DISCO / AIR':'disco','CHAI CAFE':'cafe','CREATIVE STUDIO':'studio','PUNJABI DHABA':'cafe','ROOFTOP CAFE':'cafe'}[name];
  const entry={name,zone:p.name.replace('streamed-',''),x:wx-2.02,z:wz+5.46,y:ground(wx-2.02,wz+5.46),type:room?'door':'shop',...(room?{room,door:{x:wx-2.02,y:0,z:wz+3.42}}:{}),...(name==='CREATIVE STUDIO'?{id:'creative-studio-front',interactionId:'studio-screening-demo',nx:0,nz:1}:{})};interactionPoints.push(entry);
 }
 // Freestanding city objects may never be placed across a vehicle lane or metro corridor.
 function roadsidePlacement(p,x,z,w,d,y0=0,y1=3,accept=()=>true){
  const radius=Math.hypot(w,d)/2,offsets=[[0,0]];
  for(const r of [2,4,6,8,10,13,16,20])for(let i=0;i<12;i++){const a=i*Math.PI/6;offsets.push([Math.cos(a)*r,Math.sin(a)*r])}
  for(const [dx,dz] of offsets){const q={x:p.position.x+x+dx,z:p.position.z+z+dz};if(Math.abs(x+dx)>45||Math.abs(z+dz)>45)continue;
   if(distanceToRoadNetwork(q)<8+radius||distanceToRailNetwork(q)<5+radius||distanceToMetroAccess(q)<1.6+radius)continue;
   if(colliders.some(b=>q.x+w/2+.3>b.minX&&q.x-w/2-.3<b.maxX&&q.z+d/2+.3>b.minZ&&q.z-d/2-.3<b.maxZ&&b.minY<y1&&b.maxY>y0))continue;
   if(!accept(q))continue;return{x:x+dx,z:z+dz};}
  return null;
 }
 function streetBillboard(p,item,x,y,z,w,h){const q=roadsidePlacement(p,x,z,w+.5,.6,y-h/2,y+h/2+.3);if(q)billboard(p,item,q.x,y,q.z,w,h);}
 // Use real original asset extents, not the old undersized prop proxies. Place
 // after fixed district landmarks and keep actual dry ground, walking corridors,
 // greenery, and campaign sightlines clear. All existing context text is retained.
 const solidOverlap=(a,b,m=.12)=>a.minX<b.maxX+m&&a.maxX>b.minX-m&&a.minZ<b.maxZ+m&&a.maxZ>b.minZ-m&&(b.minY??-Infinity)<a.maxY&&(b.maxY??Infinity)>a.minY;
 function streetProp(p,model,x,z,yaw=0){
  const ext=BAZAAR_PROP_EXTENTS[model];if(!ext)return;
  const measured=bazaarPropEnvelope({x:0,z:0,y:0,model,yaw,scale:1}),w=2*Math.max(-measured.minX,measured.maxX),d=2*Math.max(-measured.minZ,measured.maxZ),h=measured.maxY;
  const terrain=activeTerrain(),links=artworkLayout.graph?.pedestrianLinks||[],avoid=artworkLayout.propReserves||[];
  const fit=g=>{
   const y=ground(g.x,g.z)-ext[0][1],box=bazaarPropEnvelope({...g,y,model,yaw,scale:1});
   const pts=[g,...box.corners],levels=pts.map(q=>ground(q.x,q.z));
   if(levels.some(v=>!Number.isFinite(v))||Math.max(...levels)-Math.min(...levels)>.12||pts.some(q=>terrain?.waterAt(q.x,q.z,.35)))return false;
   if(colliders.some(o=>solidOverlap(box,o))||avoid.some(o=>solidOverlap(box,o)))return false;
   if(links.some(l=>pts.some(q=>planNearest(q,l)?.distance<(l.width||1.5)/2+.38)))return false;
   // Campaign view from real surveyed street eye to its façade, unchanged.
   for(const c of campaignMounts){if(c.zone!==p.name.replace('streamed-',''))continue;const eye=c.eye;if(!eye)continue;const target={x:c.x,z:c.z},steps=Math.max(1,Math.ceil(Math.hypot(target.x-eye.x,target.z-eye.z)/.35));
    for(let i=0;i<=steps;i++){const t=i/steps,xx=eye.x+(target.x-eye.x)*t,zz=eye.z+(target.z-eye.z)*t;if(xx>box.minX-.25&&xx<box.maxX+.25&&zz>box.minZ-.25&&zz<box.maxZ+.25)return false}
   }
   return true;
  };
  const q=roadsidePlacement(p,x,z,w,d,-3,h+3,fit);if(!q)return;
  x=q.x;z=q.z;const wx=p.position.x+x,wz=p.position.z+z,y=ground(wx,wz)-ext[0][1],bounds=bazaarPropEnvelope({model,x:wx,y,z:wz,yaw,scale:1});
  const placements=placementRegistry.get(p)||[];placements.push({model,x,y,z,yaw,scale:1});placementRegistry.set(p,placements);
  const id='detail-prop-'+p.name+'-'+model;colliders.push({...bounds,id,kind:'district-furniture'});
  interactionPoints.push({name:{Rickshaw:'Rickshaw',ScooterRed:'Scooter',TeaCart:'Chai cart',MarketStall:'Market stall'}[model]||model,zone:p.name.replace('streamed-',''),x:wx,z:wz,y:ground(wx,wz),id,model,yaw});
 }
 function lights(p,a,b,height=6.2){for(let i=0;i<12;i++){const t=i/11,x=T.MathUtils.lerp(a[0],b[0],t),z=T.MathUtils.lerp(a[1],b[1],t);ball(p,x,height-Math.sin(Math.PI*t)*.7,z,.115,mat(i%3?'#ffd796':'#ff9d66',true),8)}}
 function campaignFacade(p,f){const item=f.item,tex=textures.get(item.id);if(!tex){campaignGaps.push({id:item.id,reason:'real artwork texture unavailable'});return;}const a=projectAspect(item),w=Math.min(f.maxW,f.maxH*a),h=w/a,holder=new T.Group();holder.name='Campaign facade '+item.id;holder.position.set(f.x-p.position.x,f.y,f.z-p.position.z);holder.rotation.y=Math.atan2(f.nx,f.nz);p.add(holder);
  // Thin frame flush with the measured front façade, not a freestanding blank rectangular billboard.
  box(holder,0,0,0,w+.19,h+.19,.16,'#5f5140');box(holder,0,h/2+.12,.06,w+.28,.08,.24,'#ab8d63');
  for(const u of [-.34,.34]){
   box(holder,u*w,0,-.10,.11,h*.69,.09,'#5f5140');
   for(const v of [-.31,.31])box(holder,u*w,v*h,-f.mountDepth*.5,.11,.13,f.mountDepth,'#5f5140');
  }
  const material=new T.MeshBasicMaterial({map:tex,side:T.FrontSide,toneMapped:false,fog:false}),geo=new T.PlaneGeometry(w,h);const face=mesh(geo,material,holder,0,0,.096);face.name='Campaign artwork '+item.id;face.userData.campaignPoster=item.id;face.userData.campaignHost=f.hostCollider;
  const squareStream=tex.isCanvasTexture&&tex.image?.width===tex.image?.height;
  if(squareStream){const uv=geo.getAttribute('uv'),uw=Math.min(1,a),vh=Math.min(1,1/a);for(let i=0;i<uv.count;i++)uv.setXY(i,(1-uw)/2+uv.getX(i)*uw,(1-vh)/2+uv.getY(i)*vh);uv.needsUpdate=true;}
  const rec={...f,id:item.id,face,material,w,h,native:false,requested:false};campaignMounts.push(rec);
 }
 // Native artwork upgrades only near a visited facade in High; Low keeps the shared, fitted source-correct stream.
 function monument(p,item,x,z,r,h,y=0){if(!item)return;const l=createPortfolioLandmark(p,{item,texture:campaignMounts.find(c=>c.id===item.id&&c.native)?.material.map||textures.get(item.id),x,z,r,h,y});l.x=x+p.position.x;l.z=z+p.position.z;landmarks.push(l);if(y===0)colliders.push({...aabb(l.x,h/2,l.z,r*1.62,h,r*1.62),id:'portfolio-monument-'+item.id});return l;}
 function upgradeNearArt(view){if(lite||typeof Image==='undefined'||closed)return;const r=campaignMounts.find(c=>!c.requested&&(Math.hypot(view.x-c.x,view.z-c.z)<70||landmarks.some(l=>l.item.id===c.id&&Math.hypot(view.x-l.x,view.z-l.z)<70)));if(!r)return;r.requested=true;
  const img=new Image();img.decoding='async';img.onload=()=>{if(closed||!(img.naturalWidth>0))return;const t=new T.Texture(img);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;t.needsUpdate=true;nativeArt.add(t);const a=img.naturalWidth/img.naturalHeight,w=Math.min(r.maxW,r.maxH*a);r.face.geometry.dispose();r.face.geometry=new T.PlaneGeometry(w,w/a);r.material.map=t;r.material.needsUpdate=true;r.native=true;for(const l of landmarks)if(l.item.id===r.id)l.setArt(t);};img.src=r.item.image;}
 function farm(p){const ox=p.position.x,oz=p.position.z,soil=mat('#765a38'),beds=ORGANIC_LANDMARKS.farmBeds,stalk=[],blossoms=[],st=new T.Matrix4();
  const patch=(corners,nx,nz,material,raise=.048)=>{const v=[],uv=[],ind=[];const at=(u,v)=>{const [a,b,c,d]=corners;return[(1-u)*(1-v)*a[0]+u*(1-v)*b[0]+u*v*c[0]+(1-u)*v*d[0],(1-u)*(1-v)*a[1]+u*(1-v)*b[1]+u*v*c[1]+(1-u)*v*d[1]]};for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const [x,z]=at(i/nx,j/nz);v.push(x-ox,ground(x,z)+raise,z-oz);uv.push(x/4,z/4);if(i<nx&&j<nz){const k=j*(nx+1)+i;ind.push(k,k+nx+1,k+1,k+1,k+nx+1,k+nx+2)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ind);g.computeVertexNormals();const o=mesh(g,material,p,0,0,0);o.castShadow=false;return at;};
  for(const [bi,bed] of beds.entries()){const at=patch(bed,4,5,soil),rows=lite?5:8,cols=lite?6:11;for(let j=0;j<rows;j++){const u=(j+.55)/rows;const fur=[at(u-.015,.04),at(u+.015,.04),at(u+.015,.96),at(u-.015,.96)];patch(fur,1,4,mat('#8f7447'),.059);
    for(let i=0;i<cols;i++){const vi=(i+.54)/cols,noise=Math.sin(i*73.36+j*24.5+bi*43.11),[x,z]=at(u+.013*noise,vi),y=ground(x,z),h=.62+noise*.085;stalk.push([x-ox,y+h/2+.06,z-oz,h]);blossoms.push([x-ox+.028*noise,y+h+.06,z-oz,noise]);}}}
  const leaves=new T.InstancedMesh(new T.CylinderGeometry(.045,.067,1,4),mat('#727e32'),stalk.length),buds=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),mat('#ddb749'),blossoms.length);leaves.name='Punjab mustard rows';buds.name='Punjab mustard blossoms';const tint=new T.Color();for(let i=0;i<stalk.length;i++){const [x,y,z,h]=stalk[i],[bx,by,bz,n]=blossoms[i];st.makeScale(1,h,1).setPosition(x,y,z);leaves.setMatrixAt(i,st);st.makeScale(.17,.12,.15).setPosition(bx,by,bz);buds.setMatrixAt(i,st);buds.setColorAt(i,tint.setHSL(.117+n*.008,.66,.52+n*.04));}p.add(leaves,buds);
  // A single narrow earth access path follows the contours and stops at the near kerb of the village local street.
  const path=ORGANIC_LANDMARKS.farmPath;for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),nx=dz/l*.32,nz=-dx/l*.32;patch([[a[0]+nx,a[1]+nz],[b[0]+nx,b[1]+nz],[b[0]-nx,b[1]-nz],[a[0]-nx,a[1]-nz]],Math.ceil(l/2),1,mat('#a5895d'),.055);}
 }
 function truck(p,x,z,c='#c24a36'){const g=new T.Group();p.add(g);g.position.set(x,0,z);box(g,0,1.1,0,2.2,2.1,5,c);box(g,0,1.8,1.35,2.2,1.1,2,'#f1c96e');box(g,0,1.9,2.38,1.7,.65,.12,'#274750');for(let i=-1;i<=1;i++)box(g,i*.65,1.65,-2.54,.45,.7,.13,palette[(i+3)%palette.length]);for(let s of [-1,1])for(let dz of [-1.55,1.5]){let o=cyl(g,s*1.09,.5,dz,.49,.49,.23,'#252827');o.rotation.z=Math.PI/2}return g}
 function boat(p,x,z){const g=new T.Group();p.add(g);g.position.set(x,.16,z);box(g,0,0,0,2.7,.55,6.3,'#b16d38');box(g,0,.3,0,2.35,.16,5.7,'#f5d49b');box(g,0,1.1,0,.12,1.8,.12,'#e7c995');mesh(new T.ConeGeometry(1.65,2.7,3), '#f2e8ce',g,0,1.4,0);moving.push({g,baseX:x,baseZ:z,boat:true});return g}
 function tower(p,x,z,w,h,d,c){colliders.push(aabb(p.position.x+x,h/2,p.position.z+z,w+.3,h+.3,d+.3));box(p,x,h/2,z,w,h,d,c);for(let k=1;k<h;k+=2.8){box(p,x,k,z+d/2+.05,w*.74,.86,.12,'#4b929c');box(p,x+w/2+.05,k,z,.12,.86,d*.75,'#4b929c')}box(p,x,h+.18,z,w+.3,.36,d+.3,'#d7d2b3')}
 // Camera-only broad phase for previously render-only substantial static
 // primitives. Capture actual transformed bounds before merged batching loses
 // their object identities. Never submit them to vehicle/walk/drone contacts.
 const cameraBounds=new T.Box3(),cameraSize=new T.Vector3();
 function registerCameraSolids(p){
  const skip=new Set([p.userData.shopProxies,...moving.map(m=>m.g),...lanterns.map(m=>m.o),...fireworks.map(m=>m.g),...events.map(m=>m.g),...landmarks.map(l=>l.root)]);
  p.updateMatrixWorld(true);let serial=0;
  p.traverse(o=>{
   if(!o.isMesh||o.isInstancedMesh||o.material?.transparent||o.material?.depthWrite===false||!['BoxGeometry','CylinderGeometry','PlaneGeometry'].includes(o.geometry?.type))return;
   for(let n=o;n&&n!==p;n=n.parent)if(skip.has(n)||!n.visible)return;
   o.geometry.computeBoundingBox();cameraBounds.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);cameraBounds.getSize(cameraSize);
   const {x:w,y:h,z:d}=cameraSize,isSign=o.geometry.type==='PlaneGeometry';
   // A real vertical sign can block an entire viewport even though it is
   // mathematically zero-thickness and has no movement collider.
   if(isSign){if(h<.65||Math.max(w,d)<1.6||h*Math.max(w,d)<1.4||o.material?.alphaTest>0||o.material?.transparent)return;cameraBounds.expandByScalar(.035)}
   else if(Math.min(w,h,d)<.48||Math.max(w,d)<1.8||w*h*d<1.6)return;
   const a=cameraBounds.min,b=cameraBounds.max;
   // If actual physical collider already covers this whole primitive, there
   // is no need to add another camera-only box.
   if(colliders.some(q=>q.minX<=a.x+.06&&q.maxX>=b.x-.06&&q.minY<=a.y+.06&&q.maxY>=b.y-.06&&q.minZ<=a.z+.06&&q.maxZ>=b.z-.06))return;
   cameraSolids.push({minX:a.x,maxX:b.x,minY:a.y,maxY:b.y,minZ:a.z,maxZ:b.z,id:'camera-only-'+p.name+'-'+serial++,kind:'camera-only',sourceGeometry:o.geometry.type});
  });
 }
 function batchChunk(p){
   registerCameraSolids(p);const skip=new Set([p.userData.shopProxies,...moving.map(m=>m.g),...lanterns.map(m=>m.o),...fireworks.map(m=>m.g),...events.map(m=>m.g),...landmarks.map(l=>l.root)]);
   const groups=new Map(),removes=[];p.updateMatrixWorld(true);const inv=p.matrixWorld.clone().invert();
   p.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||o.material.transparent||o.material.map||!o.geometry.attributes.uv)return;let n=o;while(n&&n!==p){if(skip.has(n))return;n=n.parent}const key=o.material.uuid;const entry=groups.get(key)||{material:o.material,geoms:[],cast:o.castShadow,receive:o.receiveShadow};const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld));entry.geoms.push(g);groups.set(key,entry);removes.push(o)});
   for(const o of removes){o.removeFromParent();o.geometry.dispose()}
   for(const entry of groups.values()){const merged=mergeGeometries(entry.geoms,false);entry.geoms.forEach(g=>g.dispose());if(merged){const m=new T.Mesh(merged,entry.material);m.castShadow=entry.cast;m.receiveShadow=entry.receive;p.add(m)}}
 }
 function mountDistrictCampaigns(group,zone){const survey=campaignPlanner.select(zone,districtProjects[zone.id]||[],colliders);campaignGaps.push(...survey.missing);for(const f of survey.mounts)campaignFacade(group,f);}
 function build(d){
  const p=new T.Group();p.name='streamed-'+d.id;p.position.set(d.x,0,d.z);scene.add(p);chunks.set(d.id,p);mountDistrictCampaigns(p,d);if(d.id==='food'||d.id==='tech'){batchChunk(p);return p;}
  if(d.id==='launch'){for(let i=-2;i<=2;i++){box(p,i*10,.67,-23,8,1.34,4.2,'#6c8792');sign(p,'AIR',i*10,1.78,-20.84,3.4,1.02)}batchChunk(p);return p}
  // Repeated architecture is deliberately shared and sparse in Low.
  const reserved={drinks:[[32,7]],studio:[[5,-40],[-1,23]],village:[[22,12]],contact:[[-24,12]]}[d.id]||[];
  const generic=[];for(let i=0;i<0;i++){ /* organic road-facing GLB architecture is separately planned and mounted */
   const a=(i+.45)*Math.PI*2/(lite?5:8);let location=null;
   // Nearby generic facades are selected from the same district ring, not permitted on a curved road or rail corridor.
   for(const radius of [33,37,28,40]){if(location)break;for(const shift of [0,.17,-.17,.34,-.34,.52,-.52]){
    const x=Math.sin(a+shift)*radius,z=Math.cos(a+shift)*radius,w={x:d.x+x,z:d.z+z};
    if(distanceToRoadNetwork(w)<15||distanceToRailNetwork(w)<12.0||distanceToMetroAccess(w)<7.5||reserved.some(([rx,rz])=>Math.hypot(x-rx,z-rz)<11.5)||generic.some(g=>Math.hypot(g.x-x,g.z-z)<11.5))continue;
    location={x,z};break;
   }}
   if(location){generic.push(location);genericSites.push({x:d.x+location.x,z:d.z+location.z});shop(p,location.x,location.z,['CHAAT','STREET ART','CHAI','CRAFT','BAZAAR','KIRANA','STUDIO','DESI'][i%8],palette[i%6],i)}
  }
  // The real Night street hero boards now occupy this frontage. Keep its
  // decorative string lights above the artworks, never crossing the source image.
  lights(p,[-23,-25],[23,-25],d.id==='drinks'?8.9:6.2);lights(p,[-23,25],[23,25]);
  const items=districtProjects[d.id]||[];
  if(d.id==='food'){
   shop(p,-26,-8,'MITHAI', '#bc5434');shop(p,26,-8,'POPCORN','#e3b15c');
   box(p,0,9,-39,10,18,4,'#efb85a');billboard(p,items[0],0,10,-36.8,8,11);
   sign(p,'BHUJIA',0,20,-36,9,2);box(p,-23,1.8,9,3,3.6,3,'#cc6c41');box(p,-23,2.7,10.55,2.6,1.8,.12,'#8ebfcb');sign(p,'CLAW',-23,4,10.6,3,1);
   const cart=truck(p,26,8,'#ffe496');box(cart,0,2.2,-1,2.6,1.6,2.6,'#fcf2d4');sign(cart,'POPCORN',0,3.5,1.4,3.8,.85);
  }
  if(d.id==='beauty'){monument(p,items[0],0,-39,3.7,21.1);for(const [i,[wx,wz]] of ORGANIC_LANDMARKS.lakeIslands.entries()){const x=wx-d.x,z=wz-d.z;cyl(p,x,-.12,z,3.45,3.85,.78,'#826b54',28);cyl(p,x,.31,z,3.38,3.48,.16,'#b79a72',28);cyl(p,x,.78,z,1.48,1.60,.76,'#52655c',22);monument(p,items[i+1],x,z,1.12,3.55,1.15);colliders.push({...aabb(wx,2.3,wz,2.55,4.85,2.55),id:'lake-product-island-'+i});}for(const [wx,wz] of ORGANIC_LANDMARKS.lakeBoats)boat(p,wx-d.x,wz-d.z)}
  if(d.id==='tech'){for(let i=0;i<3;i++){box(p,-16+i*12,9,-39,7,18,6,i%2?'#819aaf':'#bac2be');box(p,-16+i*12,9,-35.88,.24,15,.13,'#303b45');billboard(p,items[i],-16+i*12,12,-35.7,6,8)}cyl(p,29,6,-23,.35,.45,12,'#b48d53');cyl(p,29,12.4,-23,1.4,5,2.5,'#f1cc7e',24);ball(p,29,11.2,-23,1.1,mat('#ffe293',true));tower(p,-37,-11,6,20,6,'#c7ad8e');sign(p,'CLOCK / AIR',-37,17,-7.85,5,1.6);box(p,36,4,18,5,8,3,'#263137');for(let y of [2,5.5]){const o=cyl(p,36,y,19.55,1.4,1.4,.2,'#728694',24);o.rotation.x=Math.PI/2}}
  if(d.id==='drinks'){shop(p,32,7,'DISCO / AIR','#643e73');shop(p,-22,0,'CHAI CAFE','#a86642');for(let i=0;i<2;i++){monument(p,items[i],-9+i*18,-39,4.4,18.425);}const pole=box(p,0,3,16,10,6,.5,'#242536');mesh(new T.PlaneGeometry(4,4),new T.MeshBasicMaterial({map:logo,transparent:true}),p,0,4,16.3);lights(p,[-34,12],[34,12]);sign(p,'NEON PLAZA',0,7,16.5,8,1.3)}
  if(d.id==='studio'){shop(p,5,-40,'CREATIVE STUDIO','#566f6c');for(let i=0;i<4;i++){const tx=i===3?ORGANIC_LANDMARKS.studioLab.x-d.x:i===1?-1:-32+i*21,tz=i===3?ORGANIC_LANDMARKS.studioLab.z-d.z:i===1?23:18;tower(p,tx,tz,7,7+i*2,8,palette[i]);sign(p,['MOTION','3D','DESIGN','LAB'][i],tx,8+i*2,tz+4.1,6,1.3)}}
  if(d.id==='village'){
   farm(p);shop(p,ORGANIC_LANDMARKS.dhaba.x-d.x,ORGANIC_LANDMARKS.dhaba.z-d.z,'PUNJABI DHABA','#b86b37');for(const [wx,wz] of ORGANIC_LANDMARKS.charpoys){const x=wx-d.x,z=wz-d.z,y=ground(wx,wz);box(p,x,y+.56,z,2.65,.12,1.40,'#be9769');for(const side of [-1,1])for(const end of [-1,1])box(p,x+side*1.18,y+.29,z+end*.58,.12,.54,.12,'#694b31');for(let k=-3;k<=3;k++)box(p,x+k*.31,y+.635,z,.065,.018,1.31,'#ccac7a');}
   const {x:tx,z:tz}=ORGANIC_LANDMARKS.tractor,tractor=truck(p,tx-d.x,tz-d.z,'#a64d36');tractor.position.y=ground(tx,tz)+.07;cyl(tractor,0,1,-1.5,.74,.74,.8,'#cbc47b');
   const {x:wx,z:wz}=ORGANIC_LANDMARKS.pump,x=wx-d.x,z=wz-d.z,y=ground(wx,wz);cyl(p,x,y+.62,z,.29,.38,1.24,'#71908a',14);box(p,x+1.1,y+.18,z,2.4,.20,.4,'#4e7775');sign(p,'TUBEWELL',x+.6,y+1.92,z+.28,2.6,.65);
   for(let i=0;i<4;i++){const k=new T.Mesh(new T.PlaneGeometry(1.8,1.8),new T.MeshBasicMaterial({color:palette[i],side:T.DoubleSide}));k.rotation.z=Math.PI/4;k.position.set(-12+i*9,10+i%2*2,-10);p.add(k);moving.push({g:k,baseX:k.position.x,baseZ:k.position.z,kite:true})}
  }
  if(d.id==='contact'){shop(p,-24,12,'ROOFTOP CAFE','#b98355');const H=ORGANIC_LANDMARKS.hill,hill=cyl(p,H.x-d.x,-.92,H.z-d.z,H.topRadius,H.footRadius,3.1,'#8b9271',28);hill.scale.z=H.depthScale;const deck=HILL_WALKABLE_SURFACES[0];box(p,deck.x-d.x,(deck.minY+deck.top)/2,deck.z-d.z,deck.w,deck.top-deck.minY,deck.d,'#b9976f');for(let i=-3;i<=3;i++)box(p,i*3,.9,-19, .12,1.8,.15,'#eee0c8');box(p,0,1.8,-19,19,.12,.14,'#eee0c8');sign(p,"LET'S TALK",0,3,-20,9,1.5)}
  // Original landmarks outside the central district: stadium and funfair.
  if(d.id==='tech'){cyl(p,45,.2,-30,12,12,.42,'#567b4d',32);const stand=mesh(new T.TorusGeometry(11,.8,6,40),'#e7d9c1',p,45,.8,-30);stand.rotation.x=Math.PI/2;sign(p,'STADIUM',45,2,-18,7,1.3)}
  if(d.id==='drinks'){const ring=mesh(new T.TorusGeometry(7,.13,8,40),'#e9ad68',p,39,8,-21);moving.push({g:ring,wheel:true});for(let i=0;i<12;i++){const a=i*Math.PI/6;box(p,39+Math.cos(a)*7,8+Math.sin(a)*7,-21,1.1,.85,1.2,palette[i%6])}box(p,39,3,-21,.35,6,.35,'#dde2d5');sign(p,'FUNFAIR',39,2,-18,6,1.3)}
  // The obsolete unconnected roof-height runway decoration was removed.
  // Keep its discovery progress key; a future surveyed airport can relocate it safely.
  // Seasonal lanterns; slow glow rather than flashes. A small scenic concert stage.
  if(d.id==='village'){const g=new T.Group();p.add(g);g.position.set(ORGANIC_LANDMARKS.baraat.x-d.x,ground(ORGANIC_LANDMARKS.baraat.x,ORGANIC_LANDMARKS.baraat.z),ORGANIC_LANDMARKS.baraat.z-d.z-3.5);const t=truck(g,0,1,'#c48737');for(let i=0;i<8;i++){const a=box(g,-5+(i%4)*2,.75,4+Math.floor(i/4)*2,.44,1.5,.37,palette[i%6]);ball(g,a.position.x,1.72,a.position.z,.25,'#b9855b')}sign(g,'BARAAT / FESTIVAL',0,3,4,9,1.2);events.push({g,baseX:g.position.x,kind:'baraat',stars:2});for(let i=0;i<5;i++){const kite=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({color:palette[i],side:T.DoubleSide}));kite.rotation.z=Math.PI/4;kite.position.set(-10+i*4,13+i%2*2,9);g.add(kite)}}
  if(d.id==='drinks'){const g=new T.Group();p.add(g);g.position.set(ORGANIC_LANDMARKS.concert.x-d.x,ground(ORGANIC_LANDMARKS.concert.x,ORGANIC_LANDMARKS.concert.z),ORGANIC_LANDMARKS.concert.z-d.z);box(g,0,.55,0,9,1.1,5,'#5a486b');sign(g,'STREET CONCERT',0,2.7,2.55,7.3,1.28);for(let j=0;j<5;j++){box(g,-4+j*2,1.3,-1,.45,1.15,.35,palette[j]);ball(g,-4+j*2,2.15,-1,.25,'#b27b54')}events.push({g,baseX:g.position.x,kind:'concert',stars:3})}
  if(d.id==='village'||d.id==='contact'){for(let i=0;i<12;i++){const o=ball(p,-26+(i%6)*10,7+Math.floor(i/6)*2,-18+(i%3)*3,.31,mat('#ffc77d',true));lanterns.push({o,y:o.position.y,i})}}
  if(d.id==='contact'){const stage=HILL_WALKABLE_SURFACES[1];box(p,stage.x-d.x,(stage.minY+stage.top)/2,stage.z-d.z,stage.w,stage.top-stage.minY,stage.d,'#4c454f');sign(p,'OPEN AIR STAGE',23,4,-16.8,9,1.5);for(let j=0;j<3;j++){const o=ball(p,22+j*2,3,-20,.3,'#d5a97c');moving.push({g:o,baseX:o.position.x,baseZ:o.position.z,kite:true})}
    for(let j=0;j<3;j++){const g=new T.Group();g.position.set(-18+j*17,24+j*3,-31);p.add(g);for(let k=0;k<42;k++){const phi=k*2.399963,the=Math.acos(1-2*(k+.5)/42),r=2;ball(g,Math.cos(phi)*Math.sin(the)*r,Math.cos(the)*r,Math.sin(phi)*Math.sin(the)*r,.07,mat(j%2?'#ff905c':'#ffe09f',true),6)}fireworks.push({g,j})}}
  streetProp(p,'Rickshaw',-16,12);streetProp(p,'ScooterRed',17,15);streetProp(p,'TeaCart',-18,10,.3);streetProp(p,'MarketStall',18,8,-.3);
  const props=placementRegistry.get(p);if(props?.length){const inst=createBazaarFrontage(p,props,lite);inst.owner=p;inst.zone=d;inst.loaded=false;frontages.push(inst);inst.ready.then(()=>{inst.loaded=true;if(inst.root.visible&&p.userData.shopProxies)p.userData.shopProxies.visible=false}).catch(e=>{inst.root.visible=false;console.warn('District frontage load',e?.message)})}batchChunk(p);return p;
 }
 function environment(time,weather){night=time==='night';wet=weather==='rain';}
 function setStars(count){starCount=count}
 const detailStream=createDistrictStream([LAUNCH,...DISTRICTS,CONTACT],chunks,build);
 function update(s,t,weather='clear',time='day',{quality=lite?'low':'high',heightAboveGround=Math.max(0,s.y),cam=null}={}){
  setBazaarFacadeTier(quality);const budget=streamBudget(quality);if(quality==='high'&&heightAboveGround<30)upgradeNearArt(s);
  detailStream.update(s,t,quality,{height:heightAboveGround,visible:(group,d,p,h)=>horizontalDistance(s,d)<=p.districtRadius+(h>35?110:45)||campaignMounts.some(c=>c.zone===d.id&&Math.hypot(c.x-s.x,c.z-s.z)<90)});
  let frontCount=0;
  for(const f of frontages){const near=f.owner.visible&&horizontalDistance(s,f.zone)<=Math.max(95,budget.propRadius+35)&&heightAboveGround<48;f.root.visible=near&&f.loaded;if(f.root.visible)frontCount++;if(f.owner.userData.shopProxies)f.owner.userData.shopProxies.visible=!f.root.visible;}
  detailStream.stats.activeFrontageKits=frontCount;
  for(const e of events){e.g.visible=starCount>=e.stars;e.g.position.x=e.baseX+(e.kind==='baraat'?Math.sin(t*.11)*.65:0)}for(const l of lanterns){l.o.visible=night&&starCount>=1;l.o.position.y=l.y+Math.sin(t*.4+l.i)*.5}for(const f of fireworks){const cycle=(t*.115+f.j*.27)%1;f.g.visible=night&&starCount>=5&&cycle>.12&&cycle<.88;f.g.scale.setScalar(.15+cycle*2.8)}for(const m of moving){if(!m.g.parent?.visible||heightAboveGround>45||horizontalDistance(s,{x:m.g.parent.position.x+m.g.position.x,z:m.g.parent.position.z+m.g.position.z})>budget.districtRadius)continue;if(m.boat){m.g.position.x=m.baseX+Math.sin(t*.2)*3;m.g.position.z=m.baseZ+Math.cos(t*.16)*2}else if(m.kite){m.g.position.x=m.baseX+Math.sin(t*.5)*1.4;m.g.rotation.y=Math.sin(t*.9)*.7}else if(m.wheel)m.g.rotation.z=t*.16}}
 return {update,environment,setStars,chunks,streaming:detailStream.stats,interactionPoints,genericSites,campaignMounts,campaignGaps,campaignPlanner,landmarks,cameraSolids,walkSurface:hillWalkSurface,dispose(){closed=true;cameraSolids.length=0;landmarks.forEach(l=>l.dispose());nativeArt.forEach(t=>t.dispose());for(const c of campaignMounts){c.face.geometry.dispose();c.material.dispose()}frontages.forEach(f=>f.dispose());textTex.forEach(t=>t.dispose())}};
}
