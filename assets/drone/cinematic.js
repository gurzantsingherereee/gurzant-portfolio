import {mountSportsCar} from './vehicle-assets.js';
import {renderVehicleDamage,clearVehicleDamage} from './vehicle-damage.js';
import {closestRoad,distanceToRoadNetwork,ROAD_WIDTH} from './traffic-paths.js';
import * as T from 'three';
import {makePerson} from './npc-characters.js';
import {makePersonalBike} from './ronin-inspired-bike.js';
import {DISTRICTS,CONTACT,LAUNCH,ROAD_LINKS,distanceToPad,clamp} from './flight.js';
export const RIDES=['drone','car','bike','cycle','walk'];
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
export function createRides(scene,lite){
 const mat=c=>new T.MeshStandardMaterial({color:c,roughness:.72});
 function box(g,x,y,z,w,h,d,c){const o=new T.Mesh(new T.BoxGeometry(w,h,d),mat(c));o.position.set(x,y,z);g.add(o);return o}
 function wheel(g,x,y,z,r){const o=new T.Mesh(new T.CylinderGeometry(r,r,.18,14),mat('#23282a'));o.position.set(x,y,z);o.rotation.z=Math.PI/2;g.add(o);return o}
 function head(g,x,y,z,r){const o=new T.Mesh(new T.SphereGeometry(r,12,8),mat('#b4825c'));o.position.set(x,y,z);g.add(o)}
 const car=new T.Group();box(car,0,.75,0,1.82,.72,3.8,'#eb632f');box(car,0,1.32,-.12,1.53,.65,1.95,'#82959d');box(car,0,1.7,-.1,1.62,.11,2,'#eb632f');for(let x of [-.9,.9])for(let z of [-1.22,1.22])wheel(car,x,.4,z,.4);for(let x of [-.65,.65])box(car,x,.82,-1.95,.45,.21,.05,'#fff0b0');
 const cycle=new T.Group();wheel(cycle,0,.42,-.93,.42);wheel(cycle,0,.42,.93,.42);box(cycle,0,.76,0,.09,.12,1.7,'#ff752f');box(cycle,0,1,.25,.29,.1,.36,'#181f24');box(cycle,0,.9,-.72,.92,.09,.1,'#3a4949');head(cycle,0,2,0,.2);box(cycle,0,1.53,0,.42,.63,.27,'#667d6e');
 const bike=makePersonalBike(lite),rider=makePerson('player');rider.position.set(0,.28,.13);rider.rotation.x=-.12;
 const riderBones=rider.userData.character.mesh.skeleton.bones;
 for(const bone of riderBones){if(/Thigh/.test(bone.name))bone.rotation.x=-1.15;if(/Knee/.test(bone.name))bone.rotation.x=.95;if(/Shoulder/.test(bone.name))bone.rotation.x=.75;if(/Elbow/.test(bone.name))bone.rotation.x=.35;}
 bike.add(rider);const walk=makePerson('player'); 
 let sports=null,loadingSports=false,spin=0,walkCycle=0,lastTime=null,active=true;const fallbackCarParts=car.children.slice();const models={car,bike,cycle,walk};Object.entries(models).forEach(([kind,g])=>{g.name='player-'+kind;scene.add(g);g.visible=false;g.traverse(o=>{if(o.isMesh){o.castShadow=!lite;o.receiveShadow=!lite}})});
 function update(s,mode,t,hideOwn=false){const dt=lastTime===null?0:Math.max(0,Math.min(.14,t-lastTime));lastTime=t;
  if(mode==='car'&&!sports&&!loadingSports){loadingSports=true;mountSportsCar(car,lite).then(result=>{if(!active){result.root.removeFromParent();return;}clearVehicleDamage(car);sports=result;fallbackCarParts.forEach(o=>o.visible=false)}).catch(e=>console.warn('Licensed car fallback:',e?.message))}
  if(sports&&mode==='car'){spin+=Math.hypot(s.vx||0,s.vz||0)*dt/.34;for(const w of sports.wheels)w.rotation.x=spin}
  for(const [k,g] of Object.entries(models)){g.visible=mode===k&&!hideOwn;if(mode===k){g.position.set(s.x,k==='walk'?s.y:Math.max(0,s.y-.10),s.z);if(k==='walk')g.rotation.set(0,s.yaw||0,0,'YXZ');else g.rotation.set(s.pitch||0,s.yaw||0,s.roll||0,'YXZ');if(k==='car')renderVehicleDamage(car,s.rideDamage);if(k==='walk'){const speed=Math.hypot(s.vx||0,s.vz||0);walk.userData.character.animate(t,speed)}if(k==='bike'){const speed=Math.hypot(s.vx||0,s.vz||0);walkCycle+=speed*dt/.302;for(const w of bike.userData.wheels)w.rotation.x=walkCycle}}}}
 return {update,dispose(){active=false;clearVehicleDamage(car);Object.values(models).forEach(g=>g.removeFromParent())}}
}
