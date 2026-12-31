import {createRideVisualMotion,rideVisualLean} from './ride-visual-motion.js';
import {fitVehicleDriver,CAR_DRIVER} from './seated-driver.js';
import {createVehicleLampController} from './vehicle-lighting.js';
import {mountSportsCar,createFleetVisuals} from './vehicle-assets.js';
import {renderVehicleDamage,clearVehicleDamage} from './vehicle-damage.js';
import {closestRoad,distanceToRoadNetwork,ROAD_WIDTH} from './traffic-paths.js';
import * as T from 'three';
import {makePerson} from './npc-characters.js';
import {createPersonalPlayer} from './personal-player.js';
import {walkBodyFacing} from './character-motion.js';
import {seatRealPlayer} from './seated-rider.js';
import {makePersonalBike,posePersonalRider} from './ronin-inspired-bike.js';
import {makeOffroadSUV,makeDirtBike} from './offroad-models.js';
import {DISTRICTS,CONTACT,LAUNCH,ROAD_LINKS,distanceToPad,clamp} from './flight.js';
export const RIDES=['drone','car','bike','cycle','jeep','dirtbike','walk'];
export function stars(progress){return Math.min(5,Math.ceil((progress.reviewed||[]).length/3))}
export function missionFor(project,groups){
 const d=DISTRICTS.find(x=>(groups[x.id]||[]).some(p=>p.id===project.id));
 return {id:project.id,name:project.name,role:project.role,district:d?.id,brief:'GAME FICTION: Explore the '+project.name+' portfolio case study. Review the brief scenario, inspect the actual artwork, and note how the documented '+project.role.toLowerCase()+' contributes to the creative outcome.',image:project.image,url:project.url};
}
export function reviewMission(progress,id){progress.reviewed??=[];if(!progress.reviewed.includes(id))progress.reviewed.push(id);return stars(progress)}
export function zoneCinematicPose(s,p,t){const f=clamp(t/3,0,1),a=f*Math.PI*.8;return {position:[s.x+Math.sin(a)*18,s.y+8+12*Math.sin(Math.PI*f),s.z+20*Math.cos(a)],target:[p.x,Math.max(2,s.y*.25),p.z-9]}}
export function groundAllowed(s){
 if([LAUNCH,...DISTRICTS,CONTACT].some(p=>distanceToPad(s,p)<(p===LAUNCH?20:49)))return true;
 return distanceToRoadNetwork(s)<ROAD_WIDTH/2+2.05
}
export function createRides(scene,lite,{wardrobe,playerOptions={},onWardrobeStatus=()=>{}}={}){
 const mat=c=>new T.MeshStandardMaterial({color:c,roughness:.72});
 function box(g,x,y,z,w,h,d,c){const o=new T.Mesh(new T.BoxGeometry(w,h,d),mat(c));o.position.set(x,y,z);g.add(o);return o}
 function wheel(g,x,y,z,r){const o=new T.Mesh(new T.CylinderGeometry(r,r,.18,14),mat('#23282a'));o.position.set(x,y,z);o.rotation.z=Math.PI/2;g.add(o);return o}
 function head(g,x,y,z,r){const o=new T.Mesh(new T.SphereGeometry(r,12,8),mat('#b4825c'));o.position.set(x,y,z);g.add(o)}
 const lamps=createVehicleLampController(),car=new T.Group(),fleetVisuals=createFleetVisuals(),carFallback=fleetVisuals.proxy('sedan',0,'#d16c38',lite);
 car.add(carFallback);
 const cycle=new T.Group(),cycleWheels=[wheel(cycle,0,.42,-.93,.42),wheel(cycle,0,.42,.93,.42)];box(cycle,0,.76,0,.09,.12,1.7,'#ff752f');box(cycle,0,1,.25,.29,.1,.36,'#181f24');box(cycle,0,1.15,-.48,.72,.047,.05,'#3a4949');
 const cycleHead=box(cycle,0,1.13,-.56,.09,.055,.035,'#e9f5ff'),cycleTail=box(cycle,0,.84,.78,.075,.04,.028,'#a41e1d');cycleHead.material.name='personal-bike-led';cycleTail.material.name='personal-bike-tail';
 const stem=box(cycle,0,.785,-.705,.06,.85,.06,'#4b5554');stem.rotation.x=.55;
 const cycleSeat=new T.Group(),cycleFallback=new T.Group();cycle.add(cycleSeat);cycleSeat.add(cycleFallback);head(cycleFallback,0,2,0,.2);box(cycleFallback,0,1.53,0,.42,.63,.27,'#667d6e');
 cycleSeat.userData.character={mesh:cycleFallback,variant:'player'};
 // Bicycle seat / bars / pedals are actual current ride geometry, not
 // moved to an arbitrary human pose. Two small pedal shapes establish contact.
 for(const side of [-1,1])box(cycle,side*.16,.42,.08,.18,.045,.11,'#27292a');
 const cycleContact={seat:[0,1.11,.25],peg:[.16,.42,.08],grip:[.31,1.15,-.48],lean:.78};
 const bike=makePersonalBike(lite),rider=makePerson('player');bike.add(rider);bike.userData.riderContacts=posePersonalRider(rider,bike);const seated=new T.Group();bike.add(seated);rider.removeFromParent();seated.add(rider);seated.userData.character={mesh:rider,variant:'player',animate:()=>{},seatPose:model=>seatRealPlayer(model,bike)};const walk=makePerson('player');const player=createPersonalPlayer({...playerOptions,lite,initial:wardrobe,onStatus:onWardrobeStatus});
 const carSeat=new T.Group();carSeat.name='driver-cabin-protected';carSeat.userData.character={variant:'player'};car.add(carSeat);
 const slots={car:{group:carSeat,seat:model=>fitVehicleDriver(model,car,CAR_DRIVER)},walk:{group:walk,fallback:walk.userData.character.mesh},bike:{group:seated,fallback:rider,seat:model=>seatRealPlayer(model,bike)},cycle:{group:cycleSeat,fallback:cycleFallback,seat:model=>seatRealPlayer(model,cycle,cycleContact)}};
 const twoWheelMotion=createRideVisualMotion({bikeWheels:bike.userData.wheels,cycleWheels});let sports=null,sportsMotion=null,loadingSports=false,walkFacing=null,lastTime=null,active=true;const fallbackCarParts=car.children.filter(o=>o!==carSeat);const models={car,bike,cycle,walk};Object.entries(models).forEach(([kind,g])=>{g.name='player-'+kind;scene.add(g);g.visible=false;g.traverse(o=>{if(o.isMesh){o.castShadow=!lite;o.receiveShadow=!lite}})});
 // New original models are constructed only on first selection/garage inspection.
 function prepareRide(mode,quality=lite?'low':'high'){
  if(models[mode]||!['jeep','dirtbike'].includes(mode))return models[mode]||null;
  const g=(mode==='jeep'?makeOffroadSUV:makeDirtBike)(quality==='low');g.name='player-'+mode;g.visible=false;scene.add(g);models[mode]=g;
  const seat=new T.Group();seat.name='driver-cabin-protected';seat.userData.character={variant:'player'};g.add(seat);slots[mode]={group:seat,seat:model=>mode==='jeep'?fitVehicleDriver(model,g,g.userData.driverConfig):seatRealPlayer(model,g,g.userData.riderConfig)};
  return g;
 }
 function update(s,mode,t,hideOwn=false,vehicleSlot=null,lightInput={}){const dt=lastTime===null?0:Math.max(0,Math.min(.14,t-lastTime));lastTime=t;const quality=lightInput.quality|| (lite?'low':'high');if(mode!=='walk')walkFacing=null;prepareRide(mode,quality);if(s.parkedRide)prepareRide(s.parkedRide.rideMode,quality);
  if(mode==='car'&&!sports&&!loadingSports){loadingSports=true;mountSportsCar(car,lite,{quality}).then(result=>{if(!active){result.disposeDriverCabin();result.root.removeFromParent();return;}clearVehicleDamage(car);sports=result;sportsMotion=createRideVisualMotion({sportsWheels:sports.wheels});fallbackCarParts.forEach(o=>o.visible=false)}).catch(e=>console.warn('Licensed car fallback:',e?.message))}
  sports?.setQuality?.(quality);
  for(const [k,g] of Object.entries(models)){const parked=s.parkedRide?.rideMode===k&&mode!==k&&Math.hypot(s.x-s.parkedRide.x,s.z-s.parkedRide.z)<100;
   g.visible=parked||mode===k&&!hideOwn;if(k==='jeep'||k==='dirtbike'){if(g.visible&&g.userData.appliedQuality!==quality){g.userData.setQuality?.(quality);g.userData.appliedQuality=quality}}
   if(parked){const p=s.parkedRide;g.position.set(p.x,Math.max(0,p.y-.10),p.z);g.rotation.set(p.pitch||0,p.yaw||0,p.roll||0,'YXZ');if(k==='car'){renderVehicleDamage(car,p.rideDamage);sportsMotion?.update(p,k,0,true)}else if(k==='jeep'||k==='dirtbike'){g.userData.updateMotion(p,0,true);if(k==='jeep')renderVehicleDamage(g,p.rideDamage)}else twoWheelMotion.update(p,k,0,true)}
   if(k!=='walk'&&(parked||mode===k))lamps.update(g,{...lightInput,parked,speed:parked?0:Number.isFinite(s.groundSpeed)?s.groundSpeed:Math.hypot(s.vx||0,s.vz||0),brake:!parked&&lightInput.brake,indicator:parked?null:lightInput.indicator,hazard:!parked&&lightInput.hazard},t);
   if(mode===k){g.position.set(s.x,k==='walk'?s.y:Math.max(0,s.y-.10),s.z);if(k==='walk'){g.userData.controlYaw=s.yaw||0;walkFacing=walkBodyFacing(s,walkFacing,dt);g.rotation.set(0,walkFacing.yaw,0,'YXZ')}else g.rotation.set(s.pitch||0,s.yaw||0,(s.roll||0)+rideVisualLean(s,k),'YXZ');if(k==='car')sportsMotion?.update(s,k,dt);else if(k==='jeep'||k==='dirtbike')g.userData.updateMotion(s,dt);else twoWheelMotion.update(s,k,dt);if(k==='car'||k==='jeep')renderVehicleDamage(g,s.rideDamage);if(k==='walk'&&walk.userData.character.mesh.visible&&!hideOwn){const speed=Math.hypot(s.vx||0,s.vz||0);walk.userData.character.animate(t,speed)}}}
  player.update(hideOwn?null:mode==='boat'?vehicleSlot:mode==='car'&&!sports?null:slots[mode]||null,t,Math.hypot(s.vx||0,s.vz||0),mode==='walk'?s.bodyAction:null);
  // A dismounted two-wheeler remains empty; the controller restores its
  // fallback rider on detach, so explicitly suppress that on parked models.
  for(const k of ['bike','cycle']){const slot=slots[k];slot.fallback.visible=mode===k&&!slot.group.userData.character.realMesh;}
 }
 return {prepareRide,update,setWardrobe:value=>player.choose(value),get wardrobeStatus(){return player.status},dispose(){active=false;lamps.dispose();player.dispose();clearVehicleDamage(car);sports?.disposeDriverCabin();fleetVisuals.dispose();for(const k of ['jeep','dirtbike'])if(models[k]){clearVehicleDamage(models[k]);models[k].userData.dispose?.()}Object.values(models).forEach(g=>g.removeFromParent())}}
}
