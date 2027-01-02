import {METRO_TRACKS,metroSample,metroTrain} from './metro-network.js';
import {metroMaterials,buildMetroInfrastructure,buildMetroTrain} from './metro-detail.js';
import * as T from 'three';
import {createVehicleLampController,trafficIndicator} from './vehicle-lighting.js';
import {mountSportsCar,createFleetVisuals} from './vehicle-assets.js';
import {fleetDetailWanted,FLEET_BODY_BOUNDS,FLEET_VARIANTS,trafficPaint} from './fleet-visuals.js';
import {applyRideDamage,groundShape} from './manual-traffic.js';
import {renderVehicleDamage,clearVehicleDamage} from './vehicle-damage.js';
import {vehicleSpec} from './planning/organic-lane-network.js';
import {createRoadSurfaceSampler,fitVehicleGrounding,wheelContactGeometry} from './vehicle-grounding.js';
import {activeTerrain} from './planning/organic-runtime.js';
import {trafficRoutes,railRoutes,vehicleMotion,trainMotion,nearestRailRide,RAIL_SURFACE,tickFleet,vehicleFootprint,distanceToRoadNetwork,stationPedestrianLinks,ROAD_WIDTH} from './traffic-paths.js';
import {aabb} from './collision.js';
import {externalTrafficPoses,externalVehicleBounds} from './external-traffic.js';
import {RESIDENTS,makePerson,makeGoldie} from './npc-characters.js';
import {fallbackFaceStyle} from './npc-appearance.js';
import {createBeachPets} from './coastal-beach-pets.js';
import {beachPetBudget} from './coastal-beach-layout.js';
import {createHumanUpgrader} from './rocketbox-human.js';
import {streamBudget,createDistrictStream} from './streaming-policy.js';
import {selectVisibleResidents} from './resident-budget.js';
import {companionSpot,companionStep} from './companion-navigation.js';
import {planDowntownAmbientRoutes} from './downtown-walkers.js';
import {createColliderQuery} from './spatial-colliders.js';
import {characterMotion,presentCharacter,planCharacter,duePose,residentPoseRate,animateResidentTravel} from './character-motion.js';
import {walkSurface,resolvePedestrianFloor,prepareWalkObstacles,pedestrianClear,safeWalkSpawn,companionInReach} from './pedestrian.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createStaticTriangleStream} from './static-triangle-stream.js';
import {createAuthoredCityLookup} from './authored-city-lookup.js';
import { DISTRICTS,CONTACT,LAUNCH,ROAD_LINKS,distanceToPad,nearestPad } from './flight.js';
export const characters=RESIDENTS;
export function createCityLife(scene,lite,textures=new Map(),colliders=[],traffic=null,beachSites=[],authoredWalk=null,authoredDistricts=null){
 const authoredLookup=createAuthoredCityLookup(scene,authoredDistricts);
 const beachPets=createBeachPets(scene);const mats=new Map(),groups=new Map(),coreGroups=new Map(),vehicles=[],npcs=[],dogs=[],birds=[],trains=[],signals=[],railPillars=[],metroSigns=[];const realPeople=createHumanUpgrader({lite,limit:lite?3:4});let lastHumanSelection=-Infinity,localLife=null;
 const m=c=>{if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.82}));return mats.get(c)};
 const box=(g,x,y,z,w,h,d,c)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m(c));o.position.set(x,y,z);g.add(o);return o};
 const sphere=(g,x,y,z,r,c)=>{const o=new T.Mesh(new T.SphereGeometry(r,8,6),m(c));o.position.set(x,y,z);g.add(o);return o};
 const wheel=(g,x,y,z,r)=>{const o=new T.Mesh(new T.CylinderGeometry(r,r,.19,10),m('#202827'));o.rotation.z=Math.PI/2;o.position.set(x,y,z);g.add(o);return o};
 function person(g,x,z,color,variant='ambient',identity=null,faceStyle=null){const p=makePerson(variant,color,identity,faceStyle);p.position.set(x,0,z);g.add(p);return p}
 function spawnResident(g,d,c,x,z,color,ambient=false,beach=null,route=null){
  const validFloor=(wx,wz,opts)=>{const f=route?route.floor(wx,wz):walkSurface(wx,wz,opts);return f&&!['road','raised road','bridge','flyover'].includes(f.kind)?f:null};
  const nearby=colliders.filter(b=>b.maxX>d.x+x-14&&b.minX<d.x+x+14&&b.maxZ>d.z+z-14&&b.minZ<d.z+z+14);
  let place;if(route){const f=validFloor(route.x,route.z,{});if(f&&pedestrianClear({x:route.x,z:route.z,y:f.y+.025},prepareWalkObstacles(nearby)))place={x:route.x,z:route.z,y:f.y+.025}}else if(beach){const f=validFloor(beach.x,beach.z,{});if(f&&pedestrianClear({x:beach.x,z:beach.z,y:f.y+.025},nearby))place={x:beach.x,z:beach.z,y:f.y+.025}}else place=safeWalkSpawn({x:d.x+x,z:d.z+z},nearby,validFloor,8);if(!place)return;
  const identity=c?.id||beach?.id||route?.id||d.id+':'+x+':'+z;
  // Allow distant districts to reuse the bounded meshes; nearby permanent
  // residents reserve different face geometry before any licensed upgrade.
  const occupied=new Set(npcs.filter(n=>Math.hypot(n.d.x+n.obj.position.x-place.x,n.d.z+n.obj.position.z-place.z)<100).map(n=>n.obj.userData.character.faceStyle));
  const obj=person(g,place.x-d.x,place.z-d.z,color,beach?.variant||c?.variant||'ambient',identity,fallbackFaceStyle(identity,occupied));obj.userData.character.roleKey=c?.roleKey;obj.userData.character.appearanceKey=identity;if(route){obj.name='Surveyed Downtown walker '+route.id;obj.userData.downtownAmbientRoute=route.id;}obj.position.y=place.y;obj.userData.character.floorClearance=.025;obj.rotation.y=(x+z)*.17;if(c){obj.name='NPC '+c.id;obj.userData.residentId=c.id;}if(beach){obj.name='Coastal walker '+beach.id;obj.userData.beachResident=beach.id;}
  npcs.push({...c,obj,d,beach,baseX:obj.position.x,baseZ:obj.position.z,ambient,nearby,validFloor,route,phase:(x+z)*.37,lastMotion:-Infinity,motion:characterMotion()});
 }
 const fleetVisuals=createFleetVisuals(),vehicleLamps=createVehicleLampController();
 function vehicle(g,type,col,slot){
  const v=new T.Group();g.add(v);
  if(type==='cycle'){wheel(v,0,.4,-.85,.4);wheel(v,0,.4,.85,.4);person(v,0,0,col)}
  else{const silhouette=fleetVisuals.proxy(type,slot,col,lite);v.add(silhouette);v.userData.variant=silhouette.userData.variant;}
  v.userData.wheels=[];v.userData.type=type;return v;
 }
  function buildZone(d){const g=new T.Group();g.position.set(d.x,0,d.z);scene.add(g);groups.set(d.id,g);if(!d.residents)coreGroups.set(d.id,g);
  if(d.residents){for(const r of d.residents)spawnResident(g,d,null,r.x-d.x,r.z-d.z,r.tone,true,r);return g}
  characters.filter(c=>c.district===d.id).forEach((c,i)=>spawnResident(g,d,c,-10+i*5,8+i*3,null));
  if(d.id==='tech'&&traffic)g.userData.downtownAmbientPending=true;else for(let i=0;i<(lite?2:4);i++)spawnResident(g,d,null,-18+i*6,15,i%2?'#b94d58':'#38867b',true);
  // Goldie is a single companion, never duplicated across districts.
  for(let i=0;i<4;i++){const bird=new T.Group();g.add(bird);box(bird,-.22,0,0,.44,.06,.12,'#384453');box(bird,.22,0,0,.44,.06,.12,'#384453');birds.push({obj:bird,d,i})}
  // Station and elevated platforms; coastal lines share the road corridor.

  if(!traffic){const c1=new T.Mesh(new T.SphereGeometry(.22,8,6),new T.MeshBasicMaterial({color:'#68e17f'}));c1.position.set(13,3,12);g.add(c1);box(g,13,1.4,12,.12,2.8,.12,'#425958');signals.push(c1);}
  if(d.id==='village'){box(g,26,2.8,-4,9,5.6,6,'#cfb18b');box(g,26,5.7,-4,10,.3,7,'#b45539');box(g,26,1.75,-.92,2.5,3.5,.15,'#513c2d');box(g,26,3.75,-.78,4.5,.8,.1,'#ba7f48')}
  return g;
 }
 const goldie=makeGoldie({deferFallback:true}),village=DISTRICTS.find(d=>d.id==='village');scene.add(goldie);goldie.visible=false;let goldiePlaced=false,lastGoldie=-1,dogSide=1;const dogMotion=characterMotion(),dogBuildings=createColliderQuery({projectBatch:prepareWalkObstacles});
 const roadG=new T.Group(),renderStreams=[];roadG.name='AIR Metro static structure';scene.add(roadG);const artwork=[...textures.values()];
 const types=['sedan','suv','bus','sport','compact','cycle'],colors=['#b34c36','#315b7f','#e9bd64','#f38a2c','#d6d7cd','#54966a'];
 if(traffic){for(const [i,slot] of traffic.vehicles.entries()){const type=slot.type,police=i===0&&type==='sedan',colour=police?'#e2e4e0':trafficPaint(type,i),v=vehicle(scene,type,colour,i);v.visible=false;const fallback=v.children.slice();let policeMarker=null;if(police){policeMarker=new T.Group();policeMarker.name='fictional-traffic-patrol';policeMarker.position.y=1.26;v.add(policeMarker);box(policeMarker,0,.05,0,.8,.11,.25,'#183a69');box(policeMarker,-.23,.12,0,.32,.14,.22,'#3b78d7');box(policeMarker,.23,.12,0,.32,.14,.22,'#d7593b');if(typeof document!=='undefined'){const c=document.createElement('canvas');c.width=256;c.height=64;const ctx=c.getContext('2d');if(ctx){ctx.fillStyle='#183a69';ctx.fillRect(0,0,256,64);ctx.fillStyle='#ffffff';ctx.font='bold 26px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('AIR TRAFFIC',128,32);const tex=new T.CanvasTexture(c),label=new T.Mesh(new T.PlaneGeometry(.86,.215),new T.MeshBasicMaterial({map:tex}));label.name='fictional-traffic-label';label.position.set(0,.63,2.012);v.add(label);const rearLabel=label;policeMarker.userData.rearLabel=rearLabel;}}}vehicles.push({v,type,slot,pose:slot.pose,special:false,police,policeMarker,colour,fallback})}}else for(const [i,route] of trafficRoutes().entries())for(let k=0;k<(lite?Math.min(2,route.count):route.count);k++){
  const special=route.id==='downtown-flyover-1'&&k===0,type=special?'sport':route.highway?(route.outer&&k===0?'bus':['sedan','suv','compact'][(i+k)%3]):route.local?(i%3===0?'cycle':'compact'):types[(i+k)%types.length],v=vehicle(scene,type,colors[(i+k)%colors.length],i+k);
  if(type==='bus'&&artwork.length){const t=artwork[(i+k)%artwork.length];for(let side of [-1,1]){const ad=new T.Mesh(new T.PlaneGeometry(3.8,.5),new T.MeshBasicMaterial({map:t}));ad.rotation.y=side*Math.PI/2;ad.position.set(side*1.083,.53,0);v.add(ad)}}
  vehicles.push({v,route,index:k,count:lite?Math.min(2,route.count):route.count,type,special,colour:colors[(i+k)%colors.length],fallback:v.children.slice()});
 }
 // Detailed modular infrastructure follows the unchanged continuous dual-track network.
 const metroMats=metroMaterials(),metroDetail=buildMetroInfrastructure({scene,root:roadG,lite,materials:metroMats,colliders,railPillars,signTextures:metroSigns});
 for(const [i,track] of METRO_TRACKS.entries())trains.push(buildMetroTrain(scene,track,lite,metroMats,i));
 // Batch static rail pieces by material (ties, decks, pillars, platforms); no per-sleeper draw calls.
 roadG.updateMatrixWorld(true);metroDetail.repeatRoot.removeFromParent();const staticParts=new Map();roadG.traverse(o=>{if(!o.isMesh||o.isInstancedMesh)return;const k=o.material.uuid,g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(o.matrixWorld);if(!staticParts.has(k))staticParts.set(k,{material:o.material,geometry:[]});staticParts.get(k).geometry.push(g);});
 roadG.clear();roadG.add(metroDetail.repeatRoot);for(const {material,geometry} of staticParts.values()){const merged=mergeGeometries(geometry,false);geometry.forEach(g=>g.dispose());if(merged){const mesh=new T.Mesh(merged,material);mesh.castShadow=!lite;mesh.receiveShadow=!lite;roadG.add(mesh);const stream=createStaticTriangleStream(mesh,{tier:lite?'low':'high'});if(stream)renderStreams.push(stream)}}
 const roadSurface=traffic?createRoadSurfaceSampler(scene):null;let bazaarGroundAdded=false,downtownGroundAdded=false;
 const downtownWalkerSolids=createColliderQuery({projectBatch:prepareWalkObstacles});
 const peopleStream=createDistrictStream([LAUNCH,...DISTRICTS,CONTACT,...beachSites],groups,buildZone),residentFrustum=new T.Frustum(),frustumMatrix=new T.Matrix4(),residentSphere=new T.Sphere(new T.Vector3(),1.3);let active=true,lastTrafficTime=null;let lastFleetSelection=-Infinity,lastFleetX=Infinity,lastFleetZ=Infinity,lastFleetY=Infinity,lastFleetTier=null;const fleetCandidates=[];function update(s,t,context={}){
  if(roadSurface&&!bazaarGroundAdded&&Math.hypot(s.x-DISTRICTS[0].x,s.z-DISTRICTS[0].z)<400){const authored=authoredLookup.bazaar();if(authored){roadSurface.addRoot(authored);bazaarGroundAdded=true;}}
  if(roadSurface&&!downtownGroundAdded){const d=DISTRICTS.find(q=>q.id==='tech');if(d&&Math.hypot(s.x-d.x,s.z-d.z)<400){const authored=authoredLookup.downtown();if(authored?.userData.legacyHighwayTrianglesRemoved!==undefined){roadSurface.addRoot(authored);downtownGroundAdded=true;}}}
  const tier=context.quality||(lite?'low':'high'),budget=streamBudget(tier),height=Number.isFinite(context.heightAboveGround)?context.heightAboveGround:Math.max(0,(s.y||0)-(activeTerrain()?.heightAt(s.x,s.z)||0));
  if(s.walking||height<=budget.npcHeight)peopleStream.update(s,t,tier,{height,visible:(_g,d,p,h)=>distanceToPad(s,d)<p.npcRadius+29});else for(const g of groups.values())g.visible=false;
  // Wait for actual authored model decode; do not reserve a fake sidewalk or
  // spawn a second ambient population. Use original 2 Low / 4 High candidates.
  const downtownGroup=groups.get('tech');
  if(downtownGroup?.visible&&downtownGroup.userData.downtownAmbientPending){const downtownHost=authoredLookup.downtownHost();if(!Number.isFinite(downtownGroup.userData.ambientPendingSince))downtownGroup.userData.ambientPendingSince=t;
  if(downtownHost||t-downtownGroup.userData.ambientPendingSince>10){const d=DISTRICTS.find(q=>q.id==='tech'),limit=lite?2:4;
   const routes=planDowntownAmbientRoutes(d,downtownHost,colliders,{limit});downtownGroup.userData.downtownAmbientPending=false;
   const before=npcs.length;for(const [i,r] of routes.entries())spawnResident(downtownGroup,d,null,r.x-d.x,r.z-d.z,i%2?'#b94d58':'#38867b',true,null,r);
   const mounted=npcs.length-before;for(let i=mounted;i<limit;i++)spawnResident(downtownGroup,d,null,-18+i*6,15,i%2?'#b94d58':'#38867b',true);
   downtownGroup.userData.downtownAmbientRoutes=routes.filter(r=>npcs.some(n=>n.route===r)).map(r=>({id:r.id,x:r.x,y:r.y,z:r.z,axis:r.axis,half:r.half,walkClearance:r.walkClearance,samples:r.samples}));
  }}
  const candidates=npcs.map(n=>({id:n.obj.uuid,n,ambient:n.ambient,wasVisible:n.obj.visible,eligible:!!n.obj.parent.visible,distance:Math.hypot(s.x-n.d.x-n.obj.position.x,s.z-n.d.z-n.obj.position.z)}));
  const camera=context.cam;if(camera?.isCamera){camera.updateMatrixWorld();residentFrustum.setFromProjectionMatrix(frustumMatrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));}
  const petReserve=candidates.some(o=>o.n.beach?.pet&&o.distance<30)?beachPetBudget(tier):0;
  const visible=selectVisibleResidents(candidates,{radius:budget.npcRadius,max:Math.max(0,Math.min(budget.npcMax,Number.isFinite(context.npcBudget)?context.npcBudget:budget.npcMax)-petReserve),maxHeight:budget.npcHeight,heightAboveGround:s.walking?0:height,walking:!!s.walking,
   inView:o=>!camera?.isCamera||residentFrustum.intersectsSphere(residentSphere.set(residentSphere.center.set(o.n.d.x+o.n.obj.position.x,o.n.obj.position.y+.9,o.n.d.z+o.n.obj.position.z),1.3))});
  if(t-lastHumanSelection>.40||t<lastHumanSelection||height>budget.npcHeight){lastHumanSelection=t;const close=height<16||s.walking?candidates.filter(o=>visible.has(o.id)&&o.distance<(lite?28:40)).sort((a,b)=>(a.distance+(a.ambient?5:0)-(a.n.obj.userData.character.realMesh?2:0))-(b.distance+(b.ambient?5:0)-(b.n.obj.userData.character.realMesh?2:0))):[];const existingClose=close.filter(o=>!o.ambient).map(o=>o.n.obj),ambientClose=close.filter(o=>o.ambient).map(o=>o.n.obj),localClose=localLife?.humanDetailCandidates(s)||[];realPeople.setActive([...existingClose,...localClose,...ambientClose]);}
  const residentMoving=[...movingObstacles(s),...(localLife?.obstacles(s)||[])];if(downtownGroup?.visible)downtownWalkerSolids.sync(colliders);
  for(const n of npcs){
   n.obj.visible=visible.has(n.obj.uuid);if(!n.obj.visible)continue;
   const obj=n.obj,ch=obj.userData.character,motion=n.motion;
   if(t<motion.seenAt||t-motion.seenAt>.45){motion.duration=0;motion.nextPose=-Infinity;n.lastMotion=-Infinity}motion.seenAt=t;
   presentCharacter(obj,motion,t);const p=obj.position,dx=s.x-n.d.x-p.x,dz=s.z-n.d.z-p.z,dist=Math.hypot(dx,dz);
   if(t-n.lastMotion>=.17){
    n.lastMotion=t;const stop=dist<5&&!n.ambient,walk=!stop&&(n.ambient||n.id==='post'||n.id==='photo');motion.speed=0;
    let x=p.x,y=p.y,z=p.z,yaw=obj.rotation.y;
    if(stop)yaw=Math.atan2(-dx,-dz);
    else if(walk){
     // Return to a routine gradually when a chunk wakes. Never jump from the
     // old location straight across a wall to a distant animation phase.
     const swing=Math.sin((t+.17)*.31+n.phase),gx=n.baseX+(n.route?(n.route.axis==='x'?swing*n.route.half*.94:0):Math.sin((t+.17)*.24+n.phase)*(n.beach?.30:1.45)),gz=n.baseZ+(n.route?(n.route.axis==='z'?swing*n.route.half*.94:0):Math.cos((t+.17)*.24+n.phase)*(n.beach?2.5:1.45)),ax=gx-p.x,az=gz-p.z,d=Math.hypot(ax,az),step=Math.min(d,.13);
     if(d>.001){const nx=p.x+ax/d*step,nz=p.z+az/d*step,wx=n.d.x+nx,wz=n.d.z+nz;
      const floor=n.validFloor(wx,wz,{priorY:p.y}),qy=(floor?.y??-999)+.025;
      const staticNear=n.route?downtownWalkerSolids.near(wx,wz,1.1):n.nearby,localPeople=n.route?baseWalkerObstacles(s).filter(b=>b.id!=='person-'+n.obj.uuid):[];
      if(floor&&Math.abs(qy-p.y)<.42&&pedestrianClear({x:wx,z:wz,y:qy},[...staticNear,...localPeople,...residentMoving.filter(b=>b.minX<wx+.6&&b.maxX>wx-.6&&b.minZ<wz+.6&&b.maxZ>wz-.6)])){x=nx;y=qy;z=nz;yaw=Math.atan2(-ax,-az);motion.speed=step/.17}
     }
    }
    planCharacter(obj,motion,t,x,y,z,yaw,.17)
   }
   if(duePose(motion,t,residentPoseRate(!!ch.realMesh,dist,tier==='low')))animateResidentTravel(obj,t,motion.speed,n.phase)
  }
  beachPets.update(candidates,visible,s,t,tier,height);
  updateGoldie(s,t,tier,context.companionTerrain||null,context.companionTerrain?context.companionObstacleQuery:null);
  for(const b of birds){b.obj.visible=b.obj.parent.visible&&height<45&&distanceToPad(s,b.d)<budget.propRadius;if(!b.obj.visible)continue;const scatter=distanceToPad(s,b.d)<20?5:1;b.obj.position.set(Math.sin(t*.3+b.i)*13*scatter,7+b.i*.9+Math.sin(t+b.i),Math.cos(t*.3+b.i)*13*scatter);b.obj.rotation.y=t*.5+b.i;b.obj.children[0].rotation.z=Math.sin(t*9+b.i)*.5;b.obj.children[1].rotation.z=-Math.sin(t*9+b.i)*.5}
  const dt=lastTrafficTime===null?0:Math.min(.13,Math.max(0,t-lastTrafficTime));lastTrafficTime=t;if(traffic){const obstacles=['car','bike','cycle','jeep','dirtbike'].includes(s.rideMode)?[{x:s.x,y:s.y-.10,z:s.z,yaw:s.yaw||0,visible:true,footprint:groundShape(s.rideMode)}]:[];if(s.parkedRide){const p=s.parkedRide;obstacles.push({x:p.x,y:p.y-.10,z:p.z,yaw:p.yaw,visible:true,footprint:groundShape(p.rideMode)})}obstacles.push(...externalTrafficPoses(s));traffic.update(s,dt,t,s.walking?s:null,obstacles);for(const v of vehicles)v.pose=v.slot.pose;}else tickFleet(vehicles,dt,t,s.walking?s:null);
  // LOD selection is bounded and hysteretic: an aerial tour or a hidden
  // pool entry never wakes a detailed mesh. Re-evaluate at 5Hz, immediately
  // after a teleport or quality change. All visible traffic keeps its proxy.
  if(t-lastFleetSelection>=.2||tier!==lastFleetTier||Math.abs(s.x-lastFleetX)+Math.abs(s.z-lastFleetZ)+Math.abs(s.y-lastFleetY)>10){
   lastFleetSelection=t;lastFleetX=s.x;lastFleetZ=s.z;lastFleetY=s.y;lastFleetTier=tier;fleetCandidates.length=0;
   for(const v of vehicles){
    v.wantDetail=false;v.wantProxy='far';if(!v.pose?.visible||v.special||!v.v.userData.variant)continue;
    const p=v.pose,range=Math.hypot(s.x-p.x,s.y-p.y,s.z-p.z);
    if(FLEET_VARIANTS[v.v.userData.variant]?.threeLOD&&range<(tier==='low'?44:tier==='medium'?73:100))v.wantProxy='medium';
    if(fleetDetailWanted(tier,range,!!v.fleet?.root.visible)){v.detailRange=range;fleetCandidates.push(v)}
   }
   fleetCandidates.sort((a,b)=>a.detailRange-b.detailRange);const cap=tier==='low'?4:tier==='medium'?7:10;
   for(let i=0;i<Math.min(cap,fleetCandidates.length);i++)fleetCandidates[i].wantDetail=true;
  }
  for(const v of vehicles){const p=v.pose;v.v.visible=p.visible&&Math.hypot(s.x-p.x,s.z-p.z)<290;if(!v.v.visible)continue;
   if(roadSurface){const slot=v.slot,net=traffic.network,arc=slot.bay?.phase==='inside'?slot.bay.bay:net?.allArcs.get(slot.arc);const path=arc?.path;
    const authored=arc?.road?.authored||arc?.fromLane&&net?.laneMap.get(arc.fromLane)?.road?.authored||arc?.toLane&&net?.laneMap.get(arc.toLane)?.road?.authored;
    const fallback=authored?(x,z,y)=>activeTerrain()?.roadAt(x,z,{priorY:y,radius:0,allowWalk:false})?.y??null:null;
    const g=fitVehicleGrounding(p,v.type,!!v.v.userData.variant,roadSurface,path,slot.dist,fallback,v.v.userData.variant);v.grounding=g;v.v.position.set(p.x,g.y,p.z);v.v.rotation.set(g.pitch,p.yaw,g.roll,'YXZ');
   }else{v.v.position.set(p.x,p.y,p.z);v.v.rotation.set(0,p.yaw,0,'YXZ')}
   if(v.wantDetail&&!v.fleet&&!v.fleetLoading&&t>=(v.retryAt??-Infinity)){
    v.fleetLoading=true;fleetVisuals.closeModel(v.v,v.v.userData.variant,tier==='low',v.colour).then(model=>{
     if(!model)return;if(!active){model.root.removeFromParent();return;}
     model.root.visible=false;v.fleet=model;
    }).catch(e=>{v.retryAt=t+22;console.warn('Traffic uses road silhouette:',e?.message)}).finally(()=>{v.fleetLoading=false});
   }
   const proxy=v.fallback[0];if(FLEET_VARIANTS[v.v.userData.variant]?.threeLOD&&!v.wantDetail&&proxy?.userData.lod!==v.wantProxy){clearVehicleDamage(v.v);fleetVisuals.setProxyLOD(proxy,v.colour,v.wantProxy)}
   if(v.fleet&&v.wantDetail)v.fleet.setShadows(tier!=='low');
   if(v.fleet&&v.fleet.root.visible!==v.wantDetail){clearVehicleDamage(v.v);v.fleet.root.visible=v.wantDetail;for(const o of v.fallback)o.visible=!v.wantDetail;v.v.userData.wheels=v.wantDetail?v.fleet.wheels:[]}
   if(v.special&&!v.licensed&&!v.loading&&!lite&&Math.hypot(s.x-p.x,s.z-p.z)<65){v.loading=true;mountSportsCar(v.v,lite).then(model=>{if(!active){model.root.removeFromParent();return;}clearVehicleDamage(v.v);v.licensed=model;v.fallback.forEach(o=>o.visible=false);v.v.userData.wheels=model.wheels}).catch(e=>console.warn('Traffic sports car fallback:',e?.message))}
   // Close GLBs face +Z before their 180° mount. Spin in *their* axle
   // coordinates, using their measured rolling radius rather than a fixed .36m.
   const spinners=v.v.userData.wheels;if(spinners?.length){const r=v.licensed?.34:wheelContactGeometry(v.type,true,v.v.userData.variant).radius;for(const pivot of spinners)pivot.rotation.x=p.distance/r}
   if(v.slot?.damage)renderVehicleDamage(v.v,v.slot.damage);else clearVehicleDamage(v.v)
   if(v.type!=='cycle')vehicleLamps.update(v.v,{speed:p.velocity,time:context.time,weather:context.weather,indicator:trafficIndicator(v.slot,traffic?.network),brake:!!v.slot?.wait||p.velocity<.08},t);
  }
  for(const v of trains){const p=metroTrain(v.track,Number.isFinite(s.metroTime)?s.metroTime:t,v.offset);for(const d of v.doors)d.door.position.z=d.z+(p.open?d.leaf*.4:0);v.train.visible=Math.hypot(s.x-p.x,s.z-p.z)<400;for(const {car,k} of v.cars){const q=metroSample(v.track.path,p.along+k*4.05*v.track.direction);car.position.set(q.x,RAIL_SURFACE,q.z);car.rotation.y=q.yaw+(v.track.direction<0?Math.PI:0)}}

   signals.forEach((sig,i)=>sig.material.color.set(Math.floor(t/8+i)%2?'#ff5c42':'#64e484'));
 }
 // Outside the authored capital, preserve the player's real companion without
 // waking city NPCs, traffic, metro, or their GLB selection loops. The streamed
 // profile remains the authority for dry ground and optional trunk colliders.
 let companionTerrain=null,companionObstacleQuery=null;
 function companionFloor(x,z,priorY){
  if(!companionTerrain)return authoredWalk?.(x,z,{priorY})??resolvePedestrianFloor(x,z,{priorY},{terrain:activeTerrain(),roadSurface});
  const wet=companionTerrain.waterAt?.(x,z,.30);if(wet)return null;
  const q=companionTerrain.surfaceAt?.(x,z,{priorY,radius:.30})??{y:companionTerrain.heightAt?.(x,z),kind:'ground'};
  if(!Number.isFinite(q.y)||Number.isFinite(priorY)&&Math.abs(q.y-priorY)>.5)return null;
  return q;
 }
 function updateGoldie(s,t,tier,terrain=null,nearObstacles=null){
  companionTerrain=terrain;companionObstacleQuery=nearObstacles;
  if(goldie.visible&&goldiePlaced)presentCharacter(goldie,dogMotion,t);
  if(t<lastGoldie||t-lastGoldie>=.10){
   const elapsed=lastGoldie<0?0:Math.min(.22,Math.max(0,t-lastGoldie));lastGoldie=t;goldie.visible=!!s.walking||Math.hypot(s.x-village.x,s.z-village.z)<55&&s.y<35;
   if(goldie.visible){
    dogBuildings.sync(colliders);const occupied=[...movingObstacles(s),...walkerObstacles(s),...beachPets.obstacles(s)];
    const floorAt=(x,z,priorY)=>companionFloor(x,z,priorY);
    const probe=(x,z,priorY,ignoreObstacles=false)=>{const f=floorAt(x,z,priorY);if(!f)return null;const point={x,z,y:f.y,kind:f.kind};
     if(!ignoreObstacles){const near=[...dogBuildings.near(x,z,.52),...(companionObstacleQuery?.(x,z,.52)||companionTerrain?.obstaclesNear?.(x,z,.52)||[])];for(const b of occupied)if(b.minX<=x+.52&&b.maxX>=x-.52&&b.minZ<=z+.52&&b.maxZ>=z-.52)near.push(b);
      if(!pedestrianClear({...point,y:f.y+.025},near,.30))return null}return point};
    const playerFloor=s.walking?floorAt(s.x,s.z,s.y):null,target=s.walking?companionSpot(s,dogSide,probe,playerFloor):probe(village.x+8,village.z+8,null);
    const p=goldie.position,pet=goldie.userData.character,clearGround=pet.action?probe(p.x,p.z,p.y):null;
    const hold=!!pet.action&&s.walking&&companionInReach(s,p)&&clearGround&&!/road|bridge|flyover|highway|junction|rail/i.test(clearGround.kind||'');
    if(pet.action&&!hold)pet.command?.('follow');
    const relocate=!goldiePlaced||(s.walking&&Math.hypot(p.x-s.x,p.z-s.z)>32)||(!s.walking&&target&&Math.hypot(p.x-target.x,p.z-target.z)>32);
    dogMotion.speed=0;
    if(hold){dogMotion.duration=0;planCharacter(goldie,dogMotion,t,p.x,p.y,p.z,Math.atan2(p.x-s.x,p.z-s.z),.18)}
    else if(target){dogSide=target.side||dogSide;if(relocate){p.set(target.x,target.y,target.z);goldie.rotation.y=s.yaw||0;goldiePlaced=true;dogMotion.duration=0;dogMotion.nextPose=-Infinity}
     else{const step=companionStep(p,target,s.walking?s:target,elapsed,probe,playerFloor);if(step){planCharacter(goldie,dogMotion,t,step.x,step.y,step.z,step.yaw,elapsed||.1);dogMotion.speed=step.speed}
      else if(s.walking&&Math.hypot(p.x-target.x,p.z-target.z)<.18)planCharacter(goldie,dogMotion,t,p.x,p.y,p.z,s.yaw||0,.16)}
    }
    if(!goldiePlaced||relocate&&!target)goldie.visible=false;
   }else{if(goldie.userData.character.action)goldie.userData.character.command?.('follow');dogMotion.duration=0;dogMotion.nextPose=-Infinity}
  }
  if(goldie.visible&&goldiePlaced){const d=Math.hypot(s.x-goldie.position.x,s.z-goldie.position.z);if(duePose(dogMotion,t,d<10?(tier==='low'?18:24):10))goldie.userData.character.animate(t,dogMotion.speed)}
 }
 function nearest(s){return npcs.filter(n=>!n.ambient&&n.obj.visible&&n.obj.parent.visible&&Math.abs((s.y||0)-n.obj.position.y)<4).map(n=>({...n,distance:Math.hypot(s.x-n.d.x-n.obj.position.x,s.z-n.d.z-n.obj.position.z)})).sort((a,b)=>a.distance-b.distance)[0]||null}
 function movingObstacles(s){return [...vehicles.filter(v=>v.pose?.visible&&Math.hypot(s.x-v.pose.x,s.z-v.pose.z)<24).map(v=>{const p=v.pose,f=FLEET_BODY_BOUNDS[v.v.userData.variant]||vehicleFootprint(v.type),c=Math.abs(Math.cos(p.yaw)),q=Math.abs(Math.sin(p.yaw)),h=f.h||(v.type==='bus'?2.5:1.6);return aabb(p.x,p.y+h/2,p.z,c*f.w+q*f.l,h,q*f.w+c*f.l)}),...externalVehicleBounds(s)]}
 function baseWalkerObstacles(s){return npcs.filter(n=>n.obj.visible&&n.obj.parent.visible&&Math.hypot(s.x-n.d.x-n.obj.position.x,s.z-n.d.z-n.obj.position.z)<18).map(n=>({...aabb(n.d.x+n.obj.position.x,n.obj.position.y+.85,n.d.z+n.obj.position.z,.45,1.7,.4),kind:'person',id:'person-'+n.obj.uuid}))}
 function walkerObstacles(s){return [...baseWalkerObstacles(s),...(localLife?.obstacles(s)||[])]}
 function pedestrianObstacles(s,includeLocal=true){return [...movingObstacles(s),...(includeLocal?walkerObstacles(s):baseWalkerObstacles(s)),...beachPets.obstacles(s)]}
 function goldieContext(s){const ch=goldie.userData.character,p={name:'Goldie',type:'companion',x:goldie.position.x,y:goldie.position.y,z:goldie.position.z};return goldie.visible&&goldiePlaced&&ch.mesh?.visible&&companionInReach(s,p)?p:null}
 function greetGoldie(){goldie.userData.character.greet?.()}
 function commandGoldie(s,name){
  const ch=goldie.userData.character;if(name==='follow'){ch.command?.(name);return true}
  if(!s.walking||!goldieContext(s))return false;
  const p=goldie.position,f=companionFloor(p.x,p.z,p.y);
  if(!f||/road|bridge|flyover|highway|junction|rail/i.test(f.kind||''))return false;
  dogBuildings.sync(colliders);const near=[...dogBuildings.near(p.x,p.z,.7),...(companionObstacleQuery?.(p.x,p.z,.7)||companionTerrain?.obstaclesNear?.(p.x,p.z,.7)||[])];
  for(const b of pedestrianObstacles(s))if(b.minX<=p.x+.7&&b.maxX>=p.x-.7&&b.minZ<=p.z+.7&&b.maxZ>=p.z-.7)near.push(b);
  if(!pedestrianClear({...p,y:f.y+.025},near,.40))return false;
  if(!ch.command?.(name))return false;dogMotion.duration=0;dogMotion.speed=0;dogMotion.nextPose=-Infinity;return true
 }
 function trafficNear(s){return vehicles.filter(v=>v.pose?.visible&&Math.hypot(s.x-v.pose.x,s.z-v.pose.z)<16).map(v=>({id:v.slot?.id,pose:v.pose,shape:FLEET_BODY_BOUNDS[v.v.userData.variant]||vehicleSpec(v.type),type:v.type,police:!!v.police}))}
 function impactTraffic(id,side,impact){const v=vehicles.find(v=>v.slot?.id===id);if(!v||!v.slot.active||!side)return false;v.slot.damage=applyRideDamage(v.slot.damage,side,impact);v.slot.speed=0;v.slot.pose={...v.slot.pose,velocity:0};v.slot.wait=Math.max(v.slot.wait||0,Math.min(2.2,.25+impact*.16));return true}
 function policeNear(s){return vehicles.some(v=>v.police&&v.pose?.visible&&Math.hypot(s.x-v.pose.x,s.z-v.pose.z)<40)}
 return{update,metroRoot:roadG,updateCompanion(s,t,{quality=lite?'low':'high',terrain,nearObstacles}={}){updateGoldie(s,t,quality,terrain,nearObstacles)},suspendCity(){for(const g of groups.values())g.visible=false;for(const v of vehicles)v.v.visible=false;for(const v of trains)v.train.visible=false;realPeople.setActive([]);lastHumanSelection=-Infinity;lastTrafficTime=null;lastFleetSelection=-Infinity;},nearest,renderStreams,setRenderTier(tier){renderStreams.forEach(s=>s.setTier(tier))},restoreRenderStreams(){renderStreams.forEach(s=>s.restore())},setLocalLife(value){localLife=value;lastHumanSelection=-Infinity},groups:coreGroups,beachGroups:groups,vehicles,trains,beachPets,pedestrianStats(){return{constructed:npcs.length,visible:npcs.filter(n=>n.obj.visible&&n.obj.parent.visible).length,localPeople:localLife?.stats.people||0,groups:coreGroups.size,beachGroups:groups.size-coreGroups.size}},goldie,goldieContext,greetGoldie,commandGoldie,roadSurface:roadSurface?{sample:roadSurface.sample,sampleKind:roadSurface.sampleKind,sampleLayers:roadSurface.sampleLayers,get count(){return roadSurface.count}}:null,movingObstacles,pedestrianObstacles,walkerObstacles,trafficNear,impactTraffic,policeNear,railPillars,metroDetail,dispose(){active=false;vehicleLamps.dispose();beachPets.dispose();realPeople.dispose();localLife=null;goldie.userData.character.dispose?.();traffic?.reset();metroDetail.dispose();const mset=new Set(Object.values(metroMats));roadG.traverse(o=>{if(o.isMesh){o.geometry.dispose();if(!mset.has(o.material))o.material.dispose()}});for(const v of trains){v.train.traverse(o=>{if(o.isMesh)o.geometry.dispose()});v.train.removeFromParent()}mset.forEach(m=>m.dispose());metroSigns.forEach(t=>t.dispose());roadG.removeFromParent();for(const v of vehicles){clearVehicleDamage(v.v);const label=v.policeMarker?.userData.rearLabel;if(label){label.material.map?.dispose();label.material.dispose();label.geometry.dispose()}v.v.removeFromParent()}fleetVisuals.dispose()}};
}
export function ridePose(a,b,progress){return nearestRailRide(a,b,progress)}
