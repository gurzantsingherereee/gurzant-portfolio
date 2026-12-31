import * as T from 'three';
import {makePerson} from './npc-characters.js';
import {createHumanUpgrader} from './rocketbox-human.js';
import {venueForRoom,nearVenueContext} from './venue-events.js';
// Exactly one optional near-room resident. No extra scene/model before entry,
// no hidden background NPCs, no new music or network requests for a conversation.
export function createVenueHost({room,interactionId,scene,camera,walkable,addBlocker}){
 const event=venueForRoom(room,interactionId);if(!event)return null;
 const anchors=[[2.7,3.7],[2.7,4.4],[2.45,5.1],[3.35,3.65],[-2.7,3.7]];
 const fits=(x,z)=>[[0,0],[.44,0],[-.44,0],[0,.44],[0,-.44]].every(([dx,dz])=>walkable(x+dx,z+dz));
 // The marker is bound to the actual visible character, on the existing clear
 // floor, not an arbitrary portal or area-wide trigger.
 const loc=anchors.find(([x,z])=>fits(x,z)&&[[0,1.25],[-1.25,0],[1.25,0],[0,-1.25]].some(([dx,dz])=>fits(x+dx,z+dz)));
 if(!loc)return null;
 const [x,z]=loc,host=makePerson(event.variant,event.variant==='photographer'?'#607065':'#88725a','venue:'+event.variant+':'+x+':'+z),ch=host.userData.character;
 // The fallback rig shares its cached source in the outdoor city; this room
 // owns cloned resources and cannot invalidate the live city on exit.
 ch.mesh.geometry=ch.mesh.geometry.clone();ch.mesh.material=ch.mesh.material.clone();ch.mesh.castShadow=false;
 host.name='Venue guide '+event.id;host.position.set(x,0,z);host.rotation.y=Math.PI;scene.add(host);
 addBlocker(new T.Box3(new T.Vector3(x-.24,0,z-.20),new T.Vector3(x+.24,1.75,z+.20)));
 const upgrader=createHumanUpgrader({lite:true,limit:1});
 const look=new T.Vector3(),point={id:event.id,kind:'guide',x,z,label:'Talk · '+event.role,event};
 let nextUpdate=0,requested=false;
 const reachable=(eye,p,d)=>{for(let at=.24;at<d-.60;at+=.24){const f=at/d;if(!walkable(eye.x+(p.x-eye.x)*f,eye.z+(p.z-eye.z)*f))return false}return true};
 function context(){camera.getWorldDirection(look);const horizontal=Math.hypot(look.x,look.z)||1;look.x/=horizontal;look.z/=horizontal;return nearVenueContext(camera.position,look,[point],reachable)}
 return{host,event,context,greet(){ch.speak?.()},update(t){
  const d=Math.hypot(camera.position.x-x,camera.position.z-z);
  if(d>8||t<nextUpdate)return;nextUpdate=t+.095;
  if(d<5.5&&!requested){requested=true;upgrader.setActive([host])}
  // Idle / turn toward a genuinely nearby visitor, capped at ten updates/s.
  if(d<4){const target=Math.atan2(-(camera.position.x-x),-(camera.position.z-z));host.rotation.y+=Math.atan2(Math.sin(target-host.rotation.y),Math.cos(target-host.rotation.y))*.25}
  ch.animate(t,0,.23)
 },stats(){return{residents:1,activeRig:upgrader.activeCount,cachedSources:upgrader.cachedCount}},dispose(){upgrader.dispose()}};
}
