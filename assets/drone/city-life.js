import {METRO_TRACKS,metroSample,metroTrain} from './metro-network.js';
import {metroMaterials,buildMetroInfrastructure,buildMetroTrain} from './metro-detail.js';
import * as T from 'three';
import {mountSportsCar,mountFleetVehicle} from './vehicle-assets.js';
import {applyRideDamage,groundShape} from './manual-traffic.js';
import {renderVehicleDamage,clearVehicleDamage} from './vehicle-damage.js';
import {vehicleSpec} from './planning/organic-lane-network.js';
import {createRoadSurfaceSampler,fitVehicleGrounding} from './vehicle-grounding.js';
import {activeTerrain} from './planning/organic-runtime.js';
import {trafficRoutes,railRoutes,vehicleMotion,trainMotion,nearestRailRide,RAIL_SURFACE,tickFleet,vehicleFootprint,distanceToRoadNetwork,stationPedestrianLinks,ROAD_WIDTH} from './traffic-paths.js';
import {aabb} from './collision.js';
import {RESIDENTS,makePerson,makeGoldie} from './npc-characters.js';
import {createHumanUpgrader} from './rocketbox-human.js';
import {streamBudget,createDistrictStream} from './streaming-policy.js';
import {selectVisibleResidents} from './resident-budget.js';
import {walkSurface,pedestrianClear,safeWalkSpawn} from './pedestrian.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { DISTRICTS,CONTACT,LAUNCH,ROAD_LINKS,distanceToPad,nearestPad } from './flight.js';
export const characters=RESIDENTS;
export function createCityLife(scene,lite,textures=new Map(),colliders=[],traffic=null){
 const mats=new Map(),groups=new Map(),vehicles=[],npcs=[],dogs=[],birds=[],trains=[],signals=[],railPillars=[],metroSigns=[];const realPeople=createHumanUpgrader({lite,limit:lite?3:4});let lastHumanSelection=-Infinity;
 const m=c=>{if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.82}));return mats.get(c)};
 const box=(g,x,y,z,w,h,d,c)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m(c));o.position.set(x,y,z);g.add(o);return o};
 const sphere=(g,x,y,z,r,c)=>{const o=new T.Mesh(new T.SphereGeometry(r,8,6),m(c));o.position.set(x,y,z);g.add(o);return o};
 const wheel=(g,x,y,z,r)=>{const o=new T.Mesh(new T.CylinderGeometry(r,r,.19,10),m('#202827'));o.rotation.z=Math.PI/2;o.position.set(x,y,z);g.add(o);return o};
 function person(g,x,z,color,variant='ambient'){const p=makePerson(variant,color);p.position.set(x,0,z);g.add(p);return p}
 function spawnResident(g,d,c,x,z,color,ambient=false){
  const validFloor=(wx,wz,opts)=>{const f=walkSurface(wx,wz,opts);return f&&!['road','raised road','bridge','flyover'].includes(f.kind)?f:null};
  const nearby=colliders.filter(b=>b.maxX>d.x+x-14&&b.minX<d.x+x+14&&b.maxZ>d.z+z-14&&b.minZ<d.z+z+14);
  const place=safeWalkSpawn({x:d.x+x,z:d.z+z},nearby,validFloor,8);if(!place)return;
  const obj=person(g,place.x-d.x,place.z-d.z,color,c?.variant||'ambient');obj.position.y=place.y;obj.rotation.y=(x+z)*.17;if(c){obj.name='NPC '+c.id;obj.userData.residentId=c.id;}
  npcs.push({...c,obj,d,baseX:obj.position.x,baseZ:obj.position.z,ambient,nearby,validFloor,phase:(x+z)*.37,lastMotion:-1});
 }
 function vehicle(g,type,col){
  const v=new T.Group();g.add(v);const bus=type==='bus',suv=type==='suv',cycle=type==='cycle',sport=type==='sport',d=bus?6.5:cycle?2.3:sport?4.55:4.1,w=cycle?.35:bus?2.15:sport?1.95:1.78;
  const wheels=[];const body=(x,y,z,w,h,d,color,metal=.15,rough=.32)=>{const o=new T.Mesh(new RoundedBoxGeometry(w,h,d,2,Math.min(.16,h*.27)),new T.MeshStandardMaterial({color,metalness:metal,roughness:rough}));o.position.set(x,y,z);v.add(o);o.castShadow=!lite;o.receiveShadow=!lite;return o};
  if(cycle){wheel(v,0,.4,-.85,.4);wheel(v,0,.4,.85,.4);person(v,0,0,col)}
  else{
   body(0,.52,0,w,.63,d,col);let height=bus?1.6:suv?.86:sport?.49:.66;
   body(0,.82+height*.5,bus?0:.15,w*.88,height,d*(bus?.90:suv?.64:sport?.48:.55),'#344d59',.5,.2);
   body(0,.85+height,bus?0:.15,w*.91,.13,d*(bus?.93:suv?.68:sport?.49:.58),col);
   if(bus){for(let k=-2;k<=2;k++)for(const side of [-1,1])body(side*w*.45,1.55,k*.99,.035,.82,.78,'#9fb2ba',.4,.24);}
   else{body(0,.71,-d*.32,w*.9,.18,d*.30,col);body(0,.7,d*.34,w*.9,.18,d*.22,col);}
   for(const side of [-1,1])for(const zz of [-d*.31,d*.32]){const pivot=new T.Group();pivot.position.set(side*w*.49,.36,zz);v.add(pivot);const tire=wheel(pivot,0,0,0,.36);const hub=new T.Mesh(new T.CylinderGeometry(.20,.20,.205,10),m('#b9c2c5'));hub.rotation.z=Math.PI/2;pivot.add(hub);wheels.push(pivot)}
   for(const sign of [-1,1]){body(sign*w*.32,.60,-d*.5,.34,.17,.05,'#f4f5d9',.12,.31);body(sign*w*.32,.58,d*.5,.28,.16,.05,'#c43b27',.12,.3)}
   body(0,.40,-d*.5,w*.56,.20,.05,'#202827');body(0,.32,d*.5,w*.4,.12,.05,'#1f2526');
  }
  v.userData.wheels=wheels;v.userData.type=type;return v;
 }
  function buildZone(d){const g=new T.Group();g.position.set(d.x,0,d.z);scene.add(g);groups.set(d.id,g);
  characters.filter(c=>c.district===d.id).forEach((c,i)=>spawnResident(g,d,c,-10+i*5,8+i*3,null));
  for(let i=0;i<(lite?2:4);i++)spawnResident(g,d,null,-18+i*6,15,i%2?'#b94d58':'#38867b',true);
  // Goldie is a single companion, never duplicated across districts.
  for(let i=0;i<4;i++){const bird=new T.Group();g.add(bird);box(bird,-.22,0,0,.44,.06,.12,'#384453');box(bird,.22,0,0,.44,.06,.12,'#384453');birds.push({obj:bird,d,i})}
  // Station and elevated platforms; coastal lines share the road corridor.

  if(!traffic){const c1=new T.Mesh(new T.SphereGeometry(.22,8,6),new T.MeshBasicMaterial({color:'#68e17f'}));c1.position.set(13,3,12);g.add(c1);box(g,13,1.4,12,.12,2.8,.12,'#425958');signals.push(c1);}
  if(d.id==='village'){box(g,26,2.8,-4,9,5.6,6,'#cfb18b');box(g,26,5.7,-4,10,.3,7,'#b45539');box(g,26,1.75,-.92,2.5,3.5,.15,'#513c2d');box(g,26,3.75,-.78,4.5,.8,.1,'#ba7f48')}
  return g;
 }
 const goldie=makeGoldie(),village=DISTRICTS.find(d=>d.id==='village');scene.add(goldie);goldie.visible=false;let goldiePlaced=false,lastGoldie=-1;
 const roadG=new T.Group();scene.add(roadG);const artwork=[...textures.values()];
 const types=['sedan','suv','bus','sport','compact','cycle'],colors=['#b34c36','#315b7f','#e9bd64','#f38a2c','#d6d7cd','#54966a'];
 if(traffic){for(const [i,slot] of traffic.vehicles.entries()){const type=slot.type,police=i===0&&type==='sedan',colour=police?'#e2e4e0':colors[i%colors.length],v=vehicle(scene,type,colour);v.visible=false;const fallback=v.children.slice();let policeMarker=null;if(police){policeMarker=new T.Group();policeMarker.name='fictional-traffic-patrol';policeMarker.position.y=1.60;v.add(policeMarker);box(policeMarker,0,.05,0,.8,.11,.25,'#183a69');box(policeMarker,-.23,.12,0,.32,.14,.22,'#3b78d7');box(policeMarker,.23,.12,0,.32,.14,.22,'#d7593b');if(typeof document!=='undefined'){const c=document.createElement('canvas');c.width=256;c.height=64;const ctx=c.getContext('2d');if(ctx){ctx.fillStyle='#183a69';ctx.fillRect(0,0,256,64);ctx.fillStyle='#ffffff';ctx.font='bold 26px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('AIR TRAFFIC',128,32);const tex=new T.CanvasTexture(c),label=new T.Mesh(new T.PlaneGeometry(.86,.215),new T.MeshBasicMaterial({map:tex}));label.name='fictional-traffic-label';label.position.set(0,.63,2.065);v.add(label);const rearLabel=label;policeMarker.userData.rearLabel=rearLabel;}}}vehicles.push({v,type,slot,pose:slot.pose,special:false,police,policeMarker,colour,fallback})}}else for(const [i,route] of trafficRoutes().entries())for(let k=0;k<(lite?Math.min(2,route.count):route.count);k++){
  const special=route.id==='downtown-flyover-1'&&k===0,type=special?'sport':route.highway?(route.outer&&k===0?'bus':['sedan','suv','compact'][(i+k)%3]):route.local?(i%3===0?'cycle':'compact'):types[(i+k)%types.length],v=vehicle(scene,type,colors[(i+k)%colors.length]);
  if(type==='bus'&&artwork.length){const t=artwork[(i+k)%artwork.length];for(let side of [-1,1]){const ad=new T.Mesh(new T.PlaneGeometry(3.8,.5),new T.MeshBasicMaterial({map:t}));ad.rotation.y=side*Math.PI/2;ad.position.set(side*1.083,.53,0);v.add(ad)}}
  vehicles.push({v,route,index:k,count:lite?Math.min(2,route.count):route.count,type,special,colour:colors[(i+k)%colors.length],fallback:v.children.slice()});
 }
 // Detailed modular infrastructure follows the unchanged continuous dual-track network.
 const metroMats=metroMaterials(),metroDetail=buildMetroInfrastructure({scene,root:roadG,lite,materials:metroMats,colliders,railPillars,signTextures:metroSigns});
 for(const [i,track] of METRO_TRACKS.entries())trains.push(buildMetroTrain(scene,track,lite,metroMats,i));
 // Batch static rail pieces by material (ties, decks, pillars, platforms); no per-sleeper draw calls.
 roadG.updateMatrixWorld(true);metroDetail.repeatRoot.removeFromParent();const staticParts=new Map();roadG.traverse(o=>{if(!o.isMesh||o.isInstancedMesh)return;const k=o.material.uuid,g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(o.matrixWorld);if(!staticParts.has(k))staticParts.set(k,{material:o.material,geometry:[]});staticParts.get(k).geometry.push(g);});
 roadG.clear();roadG.add(metroDetail.repeatRoot);for(const {material,geometry} of staticParts.values()){const merged=mergeGeometries(geometry,false);geometry.forEach(g=>g.dispose());if(merged){const mesh=new T.Mesh(merged,material);mesh.castShadow=!lite;mesh.receiveShadow=!lite;roadG.add(mesh)}}
 const roadSurface=traffic?createRoadSurfaceSampler(scene):null;let bazaarGroundAdded=false,downtownGroundAdded=false;
 const peopleStream=createDistrictStream([LAUNCH,...DISTRICTS,CONTACT],groups,buildZone),residentFrustum=new T.Frustum(),frustumMatrix=new T.Matrix4(),residentSphere=new T.Sphere(new T.Vector3(),1.3);let active=true,lastTrafficTime=null;function update(s,t,context={}){
  if(roadSurface&&!bazaarGroundAdded&&Math.hypot(s.x-DISTRICTS[0].x,s.z-DISTRICTS[0].z)<400){const authored=scene.getObjectByName('old-bazaar-original-art');if(authored){roadSurface.addRoot(authored);bazaarGroundAdded=true;}}
  if(roadSurface&&!downtownGroundAdded){const d=DISTRICTS.find(q=>q.id==='tech');if(d&&Math.hypot(s.x-d.x,s.z-d.z)<400){const authored=scene.getObjectByName('coastal-downtown-stage1');if(authored?.userData.legacyHighwayTrianglesRemoved!==undefined){roadSurface.addRoot(authored);downtownGroundAdded=true;}}}
  const tier=context.quality||(lite?'low':'high'),budget=streamBudget(tier),height=Number.isFinite(context.heightAboveGround)?context.heightAboveGround:Math.max(0,(s.y||0)-(activeTerrain()?.heightAt(s.x,s.z)||0));
  if(s.walking||height<=budget.npcHeight)peopleStream.update(s,t,tier,{height,visible:(_g,d,p,h)=>distanceToPad(s,d)<p.npcRadius+29});else for(const g of groups.values())g.visible=false;
  const candidates=npcs.map(n=>({id:n.obj.uuid,n,ambient:n.ambient,eligible:!!n.obj.parent.visible,distance:Math.hypot(s.x-n.d.x-n.obj.position.x,s.z-n.d.z-n.obj.position.z)}));
  const camera=context.cam;if(camera?.isCamera){camera.updateMatrixWorld();residentFrustum.setFromProjectionMatrix(frustumMatrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));}
  const visible=selectVisibleResidents(candidates,{radius:budget.npcRadius,max:Math.min(budget.npcMax,Number.isFinite(context.npcBudget)?context.npcBudget:budget.npcMax),maxHeight:budget.npcHeight,heightAboveGround:s.walking?0:height,
   inView:o=>!camera?.isCamera||residentFrustum.intersectsSphere(residentSphere.set(residentSphere.center.set(o.n.d.x+o.n.obj.position.x,o.n.obj.position.y+.9,o.n.d.z+o.n.obj.position.z),1.3))});
  if(t-lastHumanSelection>.40||t<lastHumanSelection||height>budget.npcHeight){lastHumanSelection=t;const close=height<16||s.walking?candidates.filter(o=>visible.has(o.id)&&o.distance<(lite?28:40)).sort((a,b)=>(a.distance+(a.ambient?5:0))-(b.distance+(b.ambient?5:0))):[];realPeople.setActive(close.map(o=>o.n.obj));}
  for(const n of npcs){
   const dx=s.x-n.d.x-n.obj.position.x,dz=s.z-n.d.z-n.obj.position.z,dist=Math.hypot(dx,dz);
   n.obj.visible=visible.has(n.obj.uuid);if(!n.obj.visible||t-n.lastMotion<.17)continue;
   n.lastMotion=t;const walk=n.ambient||n.id==='post'||n.id==='photo',r=walk?1.45:0;
   const nx=n.baseX+Math.sin(t*.24+n.phase)*r,nz=n.baseZ+Math.cos(t*.24+n.phase)*r,wx=n.d.x+nx,wz=n.d.z+nz;
   const floor=n.validFloor(wx,wz,{priorY:n.obj.position.y}),q={x:wx,z:wz,y:(floor?.y??-999)+.025};
   if(dist<5&&!n.ambient){n.obj.rotation.y=Math.atan2(-dx,-dz);n.obj.userData.character.animate(t,0,n.phase)}
   else if(floor&&Math.abs(q.y-n.obj.position.y)<.42&&pedestrianClear(q,n.nearby)){const ax=nx-n.obj.position.x,az=nz-n.obj.position.z;n.obj.position.set(nx,q.y,nz);if(Math.hypot(ax,az)>.01)n.obj.rotation.y=Math.atan2(-ax,-az);n.obj.userData.character.animate(t,walk?.65:0,n.phase)}
  }
  if(t-lastGoldie>=.10){
   const elapsed=lastGoldie<0?0:Math.min(.22,t-lastGoldie);lastGoldie=t;goldie.visible=!!s.walking||Math.hypot(s.x-village.x,s.z-village.z)<55&&s.y<35;
   if(goldie.visible){
    const yaw=s.yaw||0,target=s.walking?{x:s.x+Math.cos(yaw)*1.55+Math.sin(yaw)*1.35,z:s.z-Math.sin(yaw)*1.55+Math.cos(yaw)*1.35}:{x:village.x+8,z:village.z+8};
    const floor=walkSurface(target.x,target.z,{priorY:s.walking?s.y:null}),safe=floor&&pedestrianClear({x:target.x,z:target.z,y:floor.y+.025},colliders,.22);
    if(safe&&(!goldiePlaced||Math.hypot(goldie.position.x-target.x,goldie.position.z-target.z)>32)){goldie.position.set(target.x,floor.y+.024,target.z);goldiePlaced=true;}
    const dX=target.x-goldie.position.x,dZ=target.z-goldie.position.z,d=Math.hypot(dX,dZ);
    let dogSpeed=0;
    if(safe&&goldiePlaced&&d>.18){const followSpeed=Math.max(.65,Math.min(3.6,(d-.20)*1.55)),step=Math.min(d,elapsed*followSpeed),x=goldie.position.x+dX/d*step,z=goldie.position.z+dZ/d*step,f=walkSurface(x,z,{priorY:goldie.position.y});if(f&&Math.abs(f.y-goldie.position.y)<.42&&pedestrianClear({x,z,y:f.y+.025},colliders,.22)){goldie.position.set(x,f.y+.024,z);goldie.rotation.y=Math.atan2(-dX,-dZ);dogSpeed=step/Math.max(elapsed,.01);}}
    if(goldiePlaced)goldie.userData.character.animate(t,dogSpeed);else goldie.visible=false;
   }
  }
  for(const b of birds){b.obj.visible=b.obj.parent.visible&&height<45&&distanceToPad(s,b.d)<budget.propRadius;if(!b.obj.visible)continue;const scatter=distanceToPad(s,b.d)<20?5:1;b.obj.position.set(Math.sin(t*.3+b.i)*13*scatter,7+b.i*.9+Math.sin(t+b.i),Math.cos(t*.3+b.i)*13*scatter);b.obj.rotation.y=t*.5+b.i;b.obj.children[0].rotation.z=Math.sin(t*9+b.i)*.5;b.obj.children[1].rotation.z=-Math.sin(t*9+b.i)*.5}
  const dt=lastTrafficTime===null?0:Math.min(.13,Math.max(0,t-lastTrafficTime));lastTrafficTime=t;if(traffic){const obstacles=['car','bike','cycle'].includes(s.rideMode)?[{x:s.x,y:s.y-.10,z:s.z,yaw:s.yaw||0,visible:true,footprint:groundShape(s.rideMode)}]:[];traffic.update(s,dt,t,s.walking?s:null,obstacles);for(const v of vehicles)v.pose=v.slot.pose;}else tickFleet(vehicles,dt,t,s.walking?s:null);
  for(const v of vehicles){const p=v.pose;v.v.visible=p.visible&&Math.hypot(s.x-p.x,s.z-p.z)<290;if(roadSurface&&v.v.visible){const slot=v.slot,net=traffic.network,arc=slot.bay?.phase==='inside'?slot.bay.bay:net?.allArcs.get(slot.arc);const path=arc?.path;
    const authored=arc?.road?.authored||arc?.fromLane&&net?.laneMap.get(arc.fromLane)?.road?.authored||arc?.toLane&&net?.laneMap.get(arc.toLane)?.road?.authored;
    const fallback=authored?(x,z,y)=>activeTerrain()?.roadAt(x,z,{priorY:y,radius:0,allowWalk:false})?.y??null:null;
    const g=fitVehicleGrounding(p,v.type,!!v.fleet,roadSurface,path,slot.dist,fallback);v.grounding=g;v.v.position.set(p.x,g.y,p.z);v.v.rotation.set(g.pitch,p.yaw,g.roll,'YXZ');
   }else{v.v.position.set(p.x,p.y,p.z);v.v.rotation.set(0,p.yaw,0,'YXZ')}if(!v.special&&v.type!=='cycle'&&!v.fleet&&!v.fleetLoading&&Math.hypot(s.x-p.x,s.z-p.z)<160){v.fleetLoading=true;mountFleetVehicle(v.v,v.type,lite,v.colour).then(model=>{if(!model)return;if(!active){model.root.removeFromParent();return;}clearVehicleDamage(v.v);v.fleet=model;if(v.policeMarker){v.policeMarker.position.y=1.26;if(v.policeMarker.userData.rearLabel)v.policeMarker.userData.rearLabel.position.z=2.012;}v.fallback.forEach(o=>o.visible=false);v.v.userData.wheels=model.wheels}).catch(e=>console.warn('Original fleet fallback:',e?.message))}if(v.special&&!v.licensed&&!v.loading&&!lite&&Math.hypot(s.x-p.x,s.z-p.z)<65){v.loading=true;mountSportsCar(v.v,lite).then(model=>{if(!active){model.root.removeFromParent();return;}v.licensed=model;v.fallback.forEach(o=>o.visible=false);v.v.userData.wheels=model.wheels}).catch(e=>console.warn('Traffic sports car fallback:',e?.message))}for(const pivot of v.v.userData.wheels||[])pivot.rotation.x=-p.distance/.36;if(v.slot?.damage&&v.v.visible)renderVehicleDamage(v.v,v.slot.damage);else if(!v.slot?.damage)clearVehicleDamage(v.v)}
  for(const v of trains){const p=metroTrain(v.track,t,v.offset);for(const d of v.doors)d.door.position.z=d.z+(p.open?d.leaf*.4:0);v.train.visible=Math.hypot(s.x-p.x,s.z-p.z)<400;for(const {car,k} of v.cars){const q=metroSample(v.track.path,p.along+k*4.05*v.track.direction);car.position.set(q.x,RAIL_SURFACE,q.z);car.rotation.y=q.yaw+(v.track.direction<0?Math.PI:0)}}

   signals.forEach((sig,i)=>sig.material.color.set(Math.floor(t/8+i)%2?'#ff5c42':'#64e484'));
 }
 function nearest(s){return npcs.filter(n=>!n.ambient&&n.obj.visible&&n.obj.parent.visible&&Math.abs((s.y||0)-n.obj.position.y)<4).map(n=>({...n,distance:Math.hypot(s.x-n.d.x-n.obj.position.x,s.z-n.d.z-n.obj.position.z)})).sort((a,b)=>a.distance-b.distance)[0]||null}
 function movingObstacles(s){return vehicles.filter(v=>v.pose?.visible&&Math.hypot(s.x-v.pose.x,s.z-v.pose.z)<24).map(v=>{const p=v.pose,f=vehicleFootprint(v.type),c=Math.abs(Math.cos(p.yaw)),q=Math.abs(Math.sin(p.yaw)),h=v.type==='bus'?2.5:1.6;return aabb(p.x,p.y+h/2,p.z,c*f.w+q*f.l,h,q*f.w+c*f.l)})}
 function walkerObstacles(s){return npcs.filter(n=>n.obj.visible&&n.obj.parent.visible&&Math.hypot(s.x-n.d.x-n.obj.position.x,s.z-n.d.z-n.obj.position.z)<18).map(n=>aabb(n.d.x+n.obj.position.x,n.obj.position.y+.85,n.d.z+n.obj.position.z,.45,1.7,.4))}
 function pedestrianObstacles(s){return [...movingObstacles(s),...walkerObstacles(s)]}
 function goldieContext(s){return goldie.visible&&goldiePlaced&&Math.hypot(goldie.position.x-s.x,goldie.position.z-s.z)<5?{name:'Goldie',type:'companion',x:goldie.position.x,y:goldie.position.y,z:goldie.position.z}:null}
 function greetGoldie(){goldie.userData.character.greet?.()}
 function trafficNear(s){return vehicles.filter(v=>v.pose?.visible&&Math.hypot(s.x-v.pose.x,s.z-v.pose.z)<16).map(v=>({id:v.slot?.id,pose:v.pose,shape:vehicleSpec(v.type),type:v.type,police:!!v.police}))}
 function impactTraffic(id,side,impact){const v=vehicles.find(v=>v.slot?.id===id);if(!v||!v.slot.active||!side)return false;v.slot.damage=applyRideDamage(v.slot.damage,side,impact);v.slot.speed=0;v.slot.pose={...v.slot.pose,velocity:0};v.slot.wait=Math.max(v.slot.wait||0,Math.min(2.2,.25+impact*.16));return true}
 function policeNear(s){return vehicles.some(v=>v.police&&v.pose?.visible&&Math.hypot(s.x-v.pose.x,s.z-v.pose.z)<40)}
 return{update,nearest,groups,vehicles,trains,pedestrianStats(){return{constructed:npcs.length,visible:npcs.filter(n=>n.obj.visible&&n.obj.parent.visible).length,groups:groups.size}},goldie,goldieContext,greetGoldie,roadSurface:roadSurface?{sample:roadSurface.sample,sampleKind:roadSurface.sampleKind,sampleLayers:roadSurface.sampleLayers,get count(){return roadSurface.count}}:null,movingObstacles,pedestrianObstacles,walkerObstacles,trafficNear,impactTraffic,policeNear,railPillars,metroDetail,dispose(){active=false;realPeople.dispose();goldie.userData.character.dispose?.();traffic?.reset();metroDetail.dispose();const mset=new Set(Object.values(metroMats));roadG.traverse(o=>{if(o.isMesh){o.geometry.dispose();if(!mset.has(o.material))o.material.dispose()}});for(const v of trains){v.train.traverse(o=>{if(o.isMesh)o.geometry.dispose()});v.train.removeFromParent()}mset.forEach(m=>m.dispose());metroSigns.forEach(t=>t.dispose());roadG.removeFromParent();for(const v of vehicles){clearVehicleDamage(v.v);const label=v.policeMarker?.userData.rearLabel;if(label){label.material.map?.dispose();label.material.dispose();label.geometry.dispose()}v.v.removeFromParent()}}};
}
export function ridePose(a,b,progress){return nearestRailRide(a,b,progress)}
