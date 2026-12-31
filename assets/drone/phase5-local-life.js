// Revised Phase 4 bounded local population (former Phase 5 prototype). No world/scene imports or side effects.
// Existing cityLife remains owner of named residents/Goldie; this adds only
// bounded transit walkers, a fictional guide and woodland wildlife.
import * as T from 'three';
import {ORGANIC_CITY} from './planning/organic-plan.js';
import {METRO_ACCESS_PATHS} from './metro-network.js';
import {FOREST_CABIN_SITE,MOUNTAIN_PLAY_BOUNDS,mountainRoadHit,planMountainForest} from './planning/mountain-geography.js';
import {resolvePedestrianFloor,prepareWalkObstacles,pedestrianClear} from './pedestrian.js';
import {createColliderQuery} from './spatial-colliders.js';
import {segmentHit,aabb} from './collision.js';
import {makePerson} from './npc-characters.js';
import {walkerIdentity} from './phase4-resident-dialogue.js';
import {characterMotion,presentCharacter,planCharacter,duePose,residentPoseRate,animateResidentTravel} from './character-motion.js';
import {createDeerAssets,createBirdBatch} from './wildlife-models.js';
export const LOCAL_LIFE_BUDGETS=Object.freeze({
 low:{people:2,deer:3,birds:6,peopleRadius:28,deerRadius:55,birdRadius:62,height:19,pose:8},
 medium:{people:4,deer:5,birds:10,peopleRadius:39,deerRadius:76,birdRadius:96,height:25,pose:12},
 high:{people:6,deer:8,birds:16,peopleRadius:49,deerRadius:105,birdRadius:135,height:32,pose:18}
});
const busy=k=>/\broad\b|bridge|flyover|highway|junction|rail|metro platform/i.test(k||''),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const hash=i=>{const n=Math.sin(i*78.233+13.123)*43758.5453;return n-Math.floor(n)};
const bounds=(p,b,pad=0)=>p.x>=b.minX+pad&&p.x<=b.maxX-pad&&p.z>=b.minZ+pad&&p.z<=b.maxZ-pad;
const guideData=Object.freeze({id:'wildlife-guide',name:'Woodland observer',role:'Wildlife journal guide',topic:'Respectful wildlife observation',variant:'ranger',project:null,caption:'GAME FICTION · Original AIR woodland'});
export const WILDLIFE_GUIDE=guideData;
const MISSION_COUNT=3;
const validDeerId=id=>typeof id==='string'&&/^deer-[0-5]-[0-3]$/.test(id);
export function validateWildlife(v){
 if(v===undefined)return{active:false,seen:[],visits:0,complete:false};
 if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).some(k=>!['active','seen','visits','complete'].includes(k))||typeof v.active!=='boolean'||typeof v.complete!=='boolean'||!Number.isInteger(v.visits)||v.visits<0||v.visits>999||!Array.isArray(v.seen)||v.seen.length>MISSION_COUNT||new Set(v.seen).size!==v.seen.length||v.seen.some(id=>!validDeerId(id))||v.complete!==(v.seen.length===MISSION_COUNT)||v.complete&&v.active)return null;
 return{active:v.active,seen:v.seen.slice(),visits:v.visits,complete:v.complete};
}
function sourcePath(path){const pts=path?.points||[];if(pts.length<2)return null;const cumulative=[0];for(let i=1;i<pts.length;i++)cumulative.push(cumulative.at(-1)+dist(pts[i],pts[i-1]));return{points:pts,cumulative,length:cumulative.at(-1)};}
function pathAt(p,d){d=clamp(d,0,p.length);let i=1;while(i<p.cumulative.length-1&&p.cumulative[i]<d)i++;const a=p.points[i-1],b=p.points[i],t=(d-p.cumulative[i-1])/Math.max(.000001,p.cumulative[i]-p.cumulative[i-1]);return{x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,y:(a.y??0)+((b.y??0)-(a.y??0))*t};}
function makeProbe({terrain,roadSurface=null,authoredSurface=null,colliders=[],dynamicObstacles=()=>[],trees=[],groundSample=null}){
 const height=(x,z)=>{const y=groundSample?.(x,z);return Number.isFinite(y)?y:terrain.heightAt(x,z)};
 const index=createColliderQuery({projectBatch:prepareWalkObstacles});index.sync(colliders);
 // A survey can be used without active scene colliders; retain supplied tree
 // positions as genuine trunk envelopes, not canopy-wide invisible walls.
 const treeIndex=createColliderQuery(),treeBoxes=trees.map(t=>aabb(t.x,t.y+5*t.scale,t.z,.62*t.scale,10*t.scale,.62*t.scale));treeIndex.sync(treeBoxes);
 const nearby=(x,z,r,extra=[])=>[...index.near(x,z,r),...treeIndex.near(x,z,r),...extra.filter(b=>b.minX<x+r&&b.maxX>x-r&&b.minZ<z+r&&b.maxZ>z-r)];
 function floor(x,z,prior=null,animal=false,extra=[]){
  if(!terrain||!bounds({x,z},terrain.playableBounds||MOUNTAIN_PLAY_BOUNDS,.7)||terrain.waterAt(x,z,animal?.75:.36))return null;
  // Deer do not enter paths/roads, the cabin footprint, or unstable banks.
  if(animal){const q=mountainRoadHit(x,z);if((q?.edge??Infinity)<2.15||terrain.roadAt?.(x,z,{priorY:null,radius:.4})||x>FOREST_CABIN_SITE.minX-1.4&&x<FOREST_CABIN_SITE.maxX+1.4&&z>FOREST_CABIN_SITE.minZ-1.4&&z<FOREST_CABIN_SITE.maxZ+1.4)return null;
   const y=height(x,z),samples=[height(x-.6,z),height(x+.6,z),height(x,z-.6),height(x,z+.6)];if(!Number.isFinite(y)||Math.max(...samples)-Math.min(...samples)>.58||Number.isFinite(prior)&&Math.abs(prior-y)>.33)return null;
   return pedestrianClear({x,z,y:y+.025},nearby(x,z,1.1,extra),.72)?{x,z,y,kind:'ground'}:null;
  }
  const actualRoad=terrain.roadAt?.(x,z,{priorY:prior,radius:.34});if(actualRoad&&busy(actualRoad.kind))return null;
  const f=resolvePedestrianFloor(x,z,{priorY:prior},{terrain,roadSurface,authoredSurface});if(!f||busy(f.kind))return null;const fy=f.kind==='ground'?height(x,z):f.y;if(Number.isFinite(prior)&&Math.abs(fy-prior)>.32)return null;
  return pedestrianClear({x,z,y:fy+.025},nearby(x,z,.7,extra),.34)?{x,z,y:fy+.025,kind:f.kind}:null;
 }
 function air(x,y,z,extra=[]){if(!bounds({x,z},terrain.playableBounds||MOUNTAIN_PLAY_BOUNDS,.8)||y<height(x,z)+.9||y<(terrain.waterAt(x,z)?.level??-100)+1.0)return false;const point=V(x,y,z);return !nearby(x,z,.65,extra).some(b=>point.x>b.minX-.18&&point.x<b.maxX+.18&&point.y>b.minY-.18&&point.y<b.maxY+.18&&point.z>b.minZ-.18&&point.z<b.maxZ+.18);}
 return{floor,air,ground:height,sync(){index.sync(colliders)},nearby,obstacles:dynamicObstacles};
}
const V=(x,y,z)=>new T.Vector3(x,y,z);
// Survey small contiguous existing walking-link spans and woodland clearings;
// the visual/persistent identity data is cheap and no character is mounted.
export function planPhase5Life({terrain,roadSurface=null,authoredSurface=null,colliders=[],forestTrees=planMountainForest(terrain),paths=[...ORGANIC_CITY.pedestrianLinks,...METRO_ACCESS_PATHS],groundSample=null}={}){
 if(!terrain)throw Error('Phase 5 requires the shared terrain profile');
 const probe=makeProbe({terrain,roadSurface,authoredSurface,colliders,trees:forestTrees,groundSample}),people=[],deer=[],birds=[],habitats=[];
 for(const [i,route] of paths.entries()){
  const p=sourcePath(route.path||route);if(!p||p.length<7)continue;let start=null,best=null;
  for(let d=.4;d<=p.length-.4;d+=.50){const pt=pathAt(p,d),floor=probe.floor(pt.x,pt.z,null);if(floor){if(start===null)start=d;const span=d-start;if(span>=6&&(!best||span>best.end-best.start))best={start,end:d}}else start=null;}
  if(!best)continue;const {start:s,end:e}=best,n=e-s>17?2:1;
  for(let j=0;j<n;j++){const at=s+(e-s)*(j+.5)/n,p0=pathAt(p,at),f=probe.floor(p0.x,p0.z,null);if(!f)continue;people.push({id:'transit-walker-'+i+'-'+j,kind:'walker',...walkerIdentity(i,j),path:p,start:s,end:e,along:at,direction:j?-1:1,x:f.x,y:f.y,z:f.z,phase:hash(i*17+j)*6.28});}
 }
 // Guide stands beside existing cabin in a real dry area; never in the road,
 // on the roof, or inside the house. No fictitious employer/project claims.
 for(const radius of [10,14,19,25,32]){let found=false;for(let i=0;i<20;i++){const a=i*2.39996,x=FOREST_CABIN_SITE.x+Math.cos(a)*radius,z=FOREST_CABIN_SITE.z+Math.sin(a)*radius,pt=probe.floor(x,z,null,true);if(!pt||(mountainRoadHit(x,z)?.edge??Infinity)<4)continue;let approach=null;for(let k=0;k<16;k++){const angle=k*Math.PI/8,q=probe.floor(x+Math.cos(angle)*1.85,z+Math.sin(angle)*1.85,pt.y,true);if(q&&visibleFrom({...q,y:q.y+.025},pt,probe,[])){approach={...q,y:q.y+.025};break}}if(!approach)continue;people.push({...pt,y:pt.y+.025,kind:'guide',variant:guideData.variant,id:guideData.id,phase:.8,approach});found=true;break}if(found)break;}
 // Survey dispersed herd home areas. A deer can only wander within its home
 // radius and actual, dry, collision-clear floor. Keep existing cabin/forest.
 // One existing herd's surveyed clearing is intentionally within the phone's
 // Low wildlife radius of the forest cabin arrival. No new deer IDs or extra
 // resident budget; the same dry, collision-clear floor survey applies.
 const regions=[[-132,-547],[-212,-467],[-34,-421],[-10,-515],[-191,-364],[54,-469]];
 for(const [i,[cx,cz]] of regions.entries()){
  let center=null;for(let r=0;r<=28&&!center;r+=4)for(let k=0;k<16;k++){const a=k*2.39996+i*.8,p=probe.floor(cx+Math.cos(a)*r,cz+Math.sin(a)*r,null,true);if(p&&habitats.every(h=>dist(h,p)>31)){center=p;break}}if(!center)continue;
  const h={id:'woodland-herd-'+i,x:center.x,z:center.z,radius:18.5};habitats.push(h);
  for(let j=0;j<4;j++){let found=null;for(let tryN=0;tryN<24;tryN++){const a=(tryN+j*3)*2.39996,r=2.7+(tryN%5)*1.1,p=probe.floor(h.x+Math.cos(a)*r,h.z+Math.sin(a)*r,null,true);if(p&&deer.every(d=>dist(d,p)>1.8)){found=p;break}}if(!found)continue;deer.push({...found,id:'deer-'+i+'-'+j,kind:'deer',variant:j===0?'stag':'doe',scale:j===3?.80:.92+hash(i*9+j)*.14,home:h,phase:hash(i*23+j)*6.28,seed:i*31+j});}
 }
 // Existing trees provide credible branch perches. Offset from real trunks;
 // no floating platform or additional vegetation required.
 for(let i=3;i<forestTrees.length&&birds.length<38;i+=13){const t=forestTrees[i],a=hash(i)*6.28,r=1.7*t.scale,x=t.x+Math.cos(a)*r,z=t.z+Math.sin(a)*r,y=t.y+(t.kind==='broadleaf'?4.5:3.1)*t.scale;if(!probe.air(x,y,z)||birds.some(p=>dist(p,{x,z})<9))continue;
  birds.push({id:'bird-'+i,kind:'bird',x,y,z,home:{x,y,z},flightY:t.y+(t.kind==='broadleaf'?11:t.kind==='fir'?15:13)*t.scale+1.2,phase:hash(i*3)*6.28,yaw:a,scale:.85+hash(i*7)*.32});}
 return{people,deer,birds,habitats,counts:{people:people.length,deer:deer.length,birds:birds.length}};
}
function missionRecord(progress){
 if(!progress||typeof progress!=='object')throw Error('Progress owner must be supplied');
 const a=progress.wildlife;if(!a||typeof a!=='object'||Array.isArray(a))progress.wildlife={active:false,seen:[],visits:0,complete:false};
 const r=progress.wildlife;r.seen=Array.isArray(r.seen)?[...new Set(r.seen.filter(v=>validDeerId(v)))].slice(0,MISSION_COUNT):[];r.active=!!r.active;r.visits=Math.max(0,Math.min(999,Math.floor(Number(r.visits)||0)));r.complete=r.seen.length>=MISSION_COUNT;r.active=r.active&&!r.complete;return r;
}
export function wildlifeJournal(progress){const q=missionRecord(progress);return{active:q.active,recorded:q.seen.length,total:MISSION_COUNT,complete:q.complete,ids:q.seen.slice(),visits:q.visits};}
export function beginWildlifeJournal(progress,{restart=false}={}){const r=missionRecord(progress);if(restart&&!r.complete)r.seen=[];r.active=!r.complete;return wildlifeJournal(progress);}
export function cancelWildlifeJournal(progress){const r=missionRecord(progress);r.active=false;return wildlifeJournal(progress);}
export function visitWildlifeGuide(progress){const r=missionRecord(progress);r.visits=Math.min(999,r.visits+1);return{...guideData,visits:r.visits,text:r.complete?'Virtual wildlife journal complete! Woodland ko shaant rakhne ke liye shukriya.':r.visits>1?'Phir milkar achha laga. Path se teen alag deer observe karo; unhe disturb mat karo.':'Sat Sri Akal! Yeh fictional wildlife journal hai. Door se teen alag deer record karo; chase ya physical tagging ki zaroorat nahi.',mission:wildlifeJournal(progress)};}
function freshState(a){return{...a,yaw:a.yaw||0,mode:a.kind==='bird'?'perch':'idle',speed:0,target:null,changedAt:-Infinity,active:false,model:null,motion:characterMotion(),decision:0};}
function visibleFrom(player,animal,probe,extra){const a=[player.x,player.y+1.44,player.z],b=[animal.x,animal.y+.91*(animal.scale??1),animal.z];
 const boxes=probe.nearby((a[0]+b[0])/2,(a[2]+b[2])/2,dist(player,animal)*.55+1,extra);
 if(boxes.some(q=>segmentHit(a,b,q,.02)!==null))return false;
 const steps=Math.ceil(dist(player,animal)/1.2);for(let i=1;i<steps;i++){const t=i/steps,x=a[0]+(b[0]-a[0])*t,z=a[2]+(b[2]-a[2])*t,y=a[1]+(b[1]-a[1])*t;if(probe.ground(x,z)>y-.06)return false;}return true;
}
// Optional adapters: caller supplies shared NPC upgrade manager *selection*,
// not another model pool. humanDetailCandidates() returns visible groups to
// merge into cityLife's existing realPeople.setActive list after approval.
export function createPhase5LocalLife(scene,{terrain,roadSurface=null,authoredSurface=null,colliders=[],forestTrees=planMountainForest(terrain),plan=null,dynamicObstacles=()=>[],lite=false,personFactory=makePerson,groundSample=null}={}){
 const root=new T.Group();root.name='AIR Phase 4 local wildlife and transit people';scene.add(root);
 plan??=planPhase5Life({terrain,roadSurface,authoredSurface,colliders,forestTrees,groundSample});
 const probe=makeProbe({terrain,roadSurface,authoredSurface,colliders,trees:forestTrees,dynamicObstacles,groundSample});
 const states=[...plan.people,...plan.deer,...plan.birds].map(freshState),people=states.filter(a=>a.kind==='walker'||a.kind==='guide'),deer=states.filter(a=>a.kind==='deer'),birds=states.filter(a=>a.kind==='bird');
 const animalAssets=createDeerAssets(),birdBatch=createBirdBatch(root,LOCAL_LIFE_BUDGETS.high.birds);
 // One cheap instanced radial contact patch, no texture or additional shadow
 // map on Low. The tangent uses the measured rendered floor, so feet do not
 // look detached against a sloped forest track.
 const shadowGeo=new T.CircleGeometry(1,24);shadowGeo.rotateX(-Math.PI/2);const rgba=new Float32Array(shadowGeo.attributes.position.count*4);for(let i=0;i<shadowGeo.attributes.position.count;i++){rgba.set([.08,.10,.07,i===0?.25:0],i*4)}shadowGeo.setAttribute('color',new T.BufferAttribute(rgba,4));const shadowMat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
 const contacts=new T.InstancedMesh(shadowGeo,shadowMat,LOCAL_LIFE_BUDGETS.high.deer);contacts.name='Woodland deer soft contact shadows';contacts.count=0;contacts.frustumCulled=false;root.add(contacts);const shadowNormal=new T.Vector3(),shadowQ=new T.Quaternion(),shadowMatrix=new T.Matrix4(),shadowPosition=new T.Vector3(),shadowScale=new T.Vector3(),shadowAxis=new T.Vector3(0,1,0),shadowTurn=new T.Quaternion();
 const humanModels=new Map(),deerPool={stag:[],doe:[]};
 let last=-Infinity,tier=lite?'low':'high',closed=false,activePeople=[],activeDeer=[],activeBirds=[],extra=[],lastPlayer=null;
 const stats={people:0,deer:0,birds:0,activeTotal:0,roaming:0,fleeing:0,reactingBirds:0,personRigs:0,deerRigs:0};
 function releaseHuman(a){const obj=a.model;if(!obj||obj.userData.character?.realMesh)return false;obj.userData.character?.mesh?.skeleton.dispose();obj.removeFromParent();humanModels.delete(a.id);a.model=null;return true;}
 function trimHumans(cap){const idle=people.filter(a=>!a.active&&a.model&&!a.model.userData.character?.realMesh);for(const a of idle)if(humanModels.size>cap+1)releaseHuman(a);}
 function loadPerson(a){let o=humanModels.get(a.id);if(!o){o=personFactory(a.variant,a.clothing||null,a.id);humanModels.set(a.id,o);o.name='Phase 4 '+a.id;o.visible=false;root.add(o);o.userData.character.floorClearance=.025;o.userData.character.roleKey=a.roleKey;o.userData.character.appearanceKey=a.id;}return o;}
 const halt=a=>{a.speed=0;a.target=null;a.motion.duration=0;a.motion.nextPose=-Infinity;};
 function hide(a){if(!a.active)return;a.active=false;halt(a);if(a.kind==='deer'&&a.model){a.model.root.visible=false;deerPool[a.variant].push(a.model);a.model=null;}else if(a.model)a.model.visible=false;}
 function enable(a){if(a.active)return true;const f=a.kind==='bird'?null:probe.floor(a.x,a.z,a.y,a.kind==='deer',extra);if(a.kind!=='bird'&&!f)return false;
  a.active=true;if(f)a.y=f.y;if(a.kind==='deer'){const o=deerPool[a.variant].pop()||animalAssets.mount(a.variant);a.model=o;o.root.scale.setScalar(a.scale);if(!o.root.parent)root.add(o.root);o.root.visible=true;o.root.position.set(a.x,a.y,a.z);o.root.rotation.y=a.yaw;}
  if(a.kind==='walker'||a.kind==='guide'){const o=loadPerson(a);a.model=o;o.position.set(a.x,a.y,a.z);o.rotation.y=a.yaw;o.visible=true;}return true;
 }
 function choose(list,p,max,range){return list.map(a=>({a,d:dist(a,p)})).filter(q=>q.d<range+(q.a.active?3:0)).sort((a,b)=>(a.a.kind==='guide'?-3:0)-(b.a.kind==='guide'?-3:0)||a.d-b.d).slice(0,max).map(q=>q.a);}
 function trimDeer(cap){let count=animalAssets.stats().rigs;for(const pool of Object.values(deerPool))while(pool.length&&count>cap){pool.pop().dispose();count--;}}
 function setSelected(list,active){const ids=new Set(active.map(a=>a.id));for(const a of list){if(!ids.has(a.id))hide(a);else if(!enable(a))ids.delete(a.id);}return list.filter(a=>ids.has(a.id)&&a.active);}
 function moveDeer(a,p,t,dt){
  const d=dist(a,p),height=Math.abs((p.y??a.y)-a.y),alert=d<13&&height<7&&(p.walking||['car','bike','cycle','jeep','dirtbike'].includes(p.rideMode)||height<3.5);
  if(alert&&d<7.5){a.mode='flee';a.changedAt=t;a.target=null}else if(a.mode==='flee'&&t-a.changedAt>2.75&&d>9)a.mode='alert';else if(a.mode==='alert'&&d>15){a.mode='wander';a.target=null;}
  if(a.mode==='idle'&&!alert)a.mode='wander';if(a.mode==='idle'&&alert)a.mode='alert';
  const occupied=activeDeer.filter(o=>o!==a).map(o=>aabb(o.x,o.y+.65,o.z,.85,1.35,1.2));
  const valid=(x,z,y)=>dist({x,z},a.home)<=a.home.radius?probe.floor(x,z,y,true,[...extra,...occupied]):null;
  if(!a.target||dist(a,a.target)<.32||t-a.decision>5.5||a.mode==='flee'){
   const away=Math.atan2(a.z-p.z,a.x-p.x);a.decision=t;let target=null;
   for(let i=0;i<15;i++){const angle=a.mode==='flee'?away+(i===0?0:((i%2?1:-1)*Math.ceil(i/2)*.34)):hash(a.seed*17+Math.floor(t*3)+i*5)*6.28,len=a.mode==='flee'?5:2.2+hash(a.seed+i*3+Math.floor(t))*4.8;
    const x=a.x+Math.cos(angle)*len,z=a.z+Math.sin(angle)*len,q=valid(x,z,null);if(q&&(!alert||a.mode!=='flee'||dist(q,p)>d+.6)){target=q;break}}
   a.target=target;
  }
  if(!a.target||a.mode==='alert'){a.speed=0;return}
  const dx=a.target.x-a.x,dz=a.target.z-a.z,L=Math.hypot(dx,dz),speed=a.mode==='flee'?3.1:1.02,step=Math.min(L,speed*dt);if(L<.03){a.speed=0;return}
  // The actual traversed segment is tested, not just its endpoint. Refuse
  // motion across an obstructed trunk, steep step, water or road shoulder.
  const angle=Math.atan2(dz,dx);for(const shift of [0,.46,-.46,.9,-.9,1.55,-1.55]){const q=angle+shift,xx=a.x+Math.cos(q)*step,zz=a.z+Math.sin(q)*step,mid=valid((xx+a.x)/2,(zz+a.z)/2,a.y),end=mid&&valid(xx,zz,mid.y);if(!end)continue;if(a.mode==='flee'&&dist(end,p)<d-.02)continue;if(dist(end,p)<1.15)continue;
   a.x=end.x;a.y=end.y;a.z=end.z;a.yaw=Math.atan2(-Math.cos(q),-Math.sin(q));a.speed=step/Math.max(.001,dt);return;
  }a.speed=0;a.target=null;
 }
 function movePerson(a,p,dt){if(a.kind==='guide'){a.speed=0;if(dist(a,p)<6)a.yaw=Math.atan2(a.x-p.x,a.z-p.z);return;}
  if(dist(a,p)<2.4&&Math.abs(a.y-p.y)<1.0&&p.walking){a.speed=0;a.yaw=Math.atan2(a.x-p.x,a.z-p.z);return}const at=a.along+a.direction*.82*dt,d=clamp(at,a.start,a.end),pos=pathAt(a.path,d),f=probe.floor(pos.x,pos.z,a.y,false,extra);
  const mx=(a.x+pos.x)/2,mz=(a.z+pos.z)/2,mid=f&&probe.floor(mx,mz,a.y,false,extra);
  if(!f||!mid||activePeople.some(o=>o!==a&&dist(o,f)<.75)||dist(f,p)<.85){a.speed=0;a.direction*=-1;return}const dx=f.x-a.x,dz=f.z-a.z;a.along=d;a.x=f.x;a.z=f.z;a.y=f.y;a.speed=Math.hypot(dx,dz)/Math.max(.001,dt);if(a.speed>.05)a.yaw=Math.atan2(-dx,-dz);if(at<=a.start||at>=a.end)a.direction*=-1;
 }
 function moveBird(a,p,t,dt){const near=dist(a,p)<10&&Math.abs(a.y-p.y)<7;
  if(a.mode==='perch'&&near){a.mode='takeoff';a.changedAt=t;a.yaw=Math.atan2(p.x-a.x,p.z-a.z);}
  if(a.mode==='perch')return;
  const away=Math.atan2(a.z-p.z,a.x-p.x),orbit=(a.phase+t*.8),target=a.mode==='takeoff'?{x:a.x+Math.cos(away)*6,z:a.z+Math.sin(away)*6,y:Math.max(a.y+1.1,a.flightY??a.home.y+8)}:t-a.changedAt>7.5&&!near?{...a.home}:{x:a.home.x+Math.cos(orbit)*8,z:a.home.z+Math.sin(orbit)*8,y:a.flightY??a.home.y+8};
  const dz=target.z-a.z,dx=target.x-a.x,L=Math.hypot(dx,dz),step=Math.min(L,dt*3),x=a.x+dx/Math.max(.001,L)*step,z=a.z+dz/Math.max(.001,L)*step,y=a.y+clamp(target.y-a.y,-dt*1.8,dt*3.25);
  if(probe.air(x,y,z,extra)&&probe.air((x+a.x)/2,(y+a.y)/2,(z+a.z)/2,extra)){a.x=x;a.y=y;a.z=z;if(L>.05)a.yaw=Math.atan2(-dx,-dz);}
  if(a.mode==='takeoff'&&t-a.changedAt>1.65)a.mode='flight';if(t-a.changedAt>8&&!near&&dist(a,a.home)<.45&&Math.abs(a.y-a.home.y)<.45){Object.assign(a,a.home);a.mode='perch';}
 }
 function show(a,t){const obj=a.kind==='deer'?a.model.root:a.model,m=a.motion;presentCharacter(obj,m,t);if(duePose(m,t,a.kind==='deer'?LOCAL_LIFE_BUDGETS[tier].pose:residentPoseRate(!!obj.userData.character.realMesh,dist(a,lastPlayer),tier==='low'))){
   if(a.kind==='deer')a.model.animate(t,a.speed,a.mode==='flee'||a.mode==='alert',a.phase);else animateResidentTravel(obj,t,a.speed,a.phase);
  }}
 function update(player,t,context={}){if(closed)return stats;const nextTier=LOCAL_LIFE_BUDGETS[context.quality]?context.quality:tier,tierChanged=nextTier!==tier;tier=nextTier;lastPlayer=player;const b=LOCAL_LIFE_BUDGETS[tier],height=context.heightAboveGround??Math.max(0,player.y-terrain.heightAt(player.x,player.z));
  // A teleport/time discontinuity never runs accumulated movement; budget
  // changes reselect without advancing this ecological simulation.
  const due=t-last>=.10||t<last||height>b.height||context.force===true||tierChanged;if(due){const dt=Number.isFinite(last)&&t>=last?Math.min(.16,t-last):0;last=t;probe.sync();extra=dynamicObstacles(player)||[];
   const pCap=Math.min(b.people,Math.max(0,context.availablePeople??b.people)),dCap=b.deer,air=height>b.height&&!player.walking;
   activePeople=setSelected(people,air?[]:choose(people,player,pCap,b.peopleRadius));activeDeer=setSelected(deer,air?[]:choose(deer,player,dCap,b.deerRadius));activeBirds=setSelected(birds,air?[]:choose(birds,player,b.birds,b.birdRadius));trimHumans(air?0:pCap);trimDeer(air?0:dCap+2);
   for(const a of [...activePeople,...activeDeer]){const obj=a.kind==='deer'?a.model.root:a.model;presentCharacter(obj,a.motion,t);if(a.kind==='deer')moveDeer(a,player,t,dt);else movePerson(a,player,dt);planCharacter(obj,a.motion,t,a.x,a.y,a.z,a.yaw,.10);}
   for(const bird of activeBirds)moveBird(bird,player,t,dt);
   Object.assign(stats,{people:activePeople.length,deer:activeDeer.length,birds:activeBirds.length,activeTotal:activePeople.length+activeDeer.length+activeBirds.length,roaming:activeDeer.filter(a=>a.speed>.1).length,fleeing:activeDeer.filter(a=>a.mode==='flee').length,reactingBirds:activeBirds.filter(a=>a.mode!=='perch').length,personRigs:humanModels.size,deerRigs:animalAssets.stats().rigs});
  }
  for(const a of [...activePeople,...activeDeer])show(a,t);birdBatch.update(activeBirds,t);
  for(let i=0;i<activeDeer.length;i++){const a=activeDeer[i],p=a.model.root.position,dx=probe.ground(p.x+.25,p.z)-probe.ground(p.x-.25,p.z),dz=probe.ground(p.x,p.z+.25)-probe.ground(p.x,p.z-.25);shadowNormal.set(-dx,.5,-dz).normalize();shadowQ.setFromUnitVectors(shadowAxis,shadowNormal).multiply(shadowTurn.setFromAxisAngle(shadowAxis,a.yaw));shadowMatrix.compose(shadowPosition.set(p.x,probe.ground(p.x,p.z)+.041,p.z),shadowQ,shadowScale.set(.35*a.scale,1,.72*a.scale));contacts.setMatrixAt(i,shadowMatrix);a.model.mesh.castShadow=tier==='high'&&dist(a,player)<22;}
  if(contacts.count||activeDeer.length){contacts.count=activeDeer.length;contacts.instanceMatrix.needsUpdate=true;}return stats;
 }
 function nearestResident(player){
  if(!player?.walking)return null;const a=activePeople.filter(a=>a.kind==='walker'&&dist(a,player)<3.8&&Math.abs(a.y-player.y)<.95&&visibleFrom(player,a,probe,extra)).sort((a,b)=>dist(a,player)-dist(b,player))[0];
  return a?{id:a.id,name:a.name,role:a.role,roleKey:a.roleKey,topic:a.topic,project:a.project,obj:a.model,d:{x:0,z:0},x:a.x,y:a.y,z:a.z,distance:dist(a,player)}:null;
 }
 function nearestGuide(player){const a=activePeople.find(a=>a.kind==='guide'&&dist(a,player)<2.65&&Math.abs(a.y-player.y)<.85&&visibleFrom(player,a,probe,extra));return player.walking&&a?{...guideData,distance:dist(a,player),x:a.x,y:a.y,z:a.z,actor:a.model}:null;}
 function interactGuide(player,progress){const q=nearestGuide(player);if(!q)return null;q.actor.userData.character.speak?.();return visitWildlifeGuide(progress);}
 function canRecord(player,a){if(!player.walking||!a?.active||!a.model||a.mode==='flee'||a.mode==='alert'&&dist(a,player)<10)return false;const d=dist(player,a),dot=((a.x-player.x)*-Math.sin(player.yaw||0)+(a.z-player.z)*-Math.cos(player.yaw||0))/Math.max(.01,d);return d>=8&&d<=27&&dot>.25&&Math.abs(a.y-player.y)<5&&visibleFrom(player,a,probe,extra);}
 function sightingCandidate(player,progress){const j=wildlifeJournal(progress);if(!j.active||j.complete)return null;const a=activeDeer.filter(a=>!j.ids.includes(a.id)&&canRecord(player,a)).sort((a,b)=>dist(a,player)-dist(b,player))[0];return a?{id:a.id,kind:'wildlife-sighting',label:'Record wildlife photo sighting',distance:dist(a,player),x:a.x,y:a.y,z:a.z}:null;}
 function recordSighting(player,id,progress){const j=missionRecord(progress),a=activeDeer.find(o=>o.id===id);if(!j.active||j.complete||j.seen.includes(id)||!canRecord(player,a))return {ok:false,reason:'Observe a different deer from a comfortable distance in clear view.'};j.seen.push(id);j.complete=j.seen.length>=MISSION_COUNT;if(j.complete)j.active=false;return{ok:true,recorded:j.seen.length,total:MISSION_COUNT,complete:j.complete};}
 function obstacles(player){return [...activePeople,...activeDeer].filter(a=>dist(a,player)<18).map(a=>({...aabb(a.x,a.y+(a.kind==='deer'?.68:.84),a.z,a.kind==='deer'?1.04:.42,a.kind==='deer'?1.36:1.68,a.kind==='deer'?1.32:.40),kind:a.kind==='deer'?'wildlife':'person',id:a.id}));}
 return{root,plan,states,stats,update,nearestResident,nearestGuide,interactGuide,sightingCandidate,recordSighting,obstacles,
  humanDetailCandidates(player=lastPlayer){return activePeople.filter(a=>player&&dist(a,player)<26).sort((a,b)=>dist(a,player)-dist(b,player)).map(a=>a.model);},
  dispose(){if(closed)return;closed=true;contacts.removeFromParent();shadowGeo.dispose();shadowMat.dispose();birdBatch.dispose();animalAssets.dispose();for(const obj of humanModels.values()){const ch=obj.userData.character;const mesh=ch?.mesh;if(mesh)mesh.skeleton.dispose();obj.removeFromParent();}root.removeFromParent();humanModels.clear();/* Fallback person geometry is shared by cityLife; never dispose it here. */}}
}
