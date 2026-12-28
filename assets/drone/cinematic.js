import * as T from 'three';
import {DISTRICTS,CONTACT,LAUNCH,ROAD_LINKS,distanceToPad,clamp} from './flight.js';
export const RIDES=['drone','car','cycle','walk'];
export function stars(progress){return Math.min(5,Math.ceil((progress.reviewed||[]).length/3))}
export function missionFor(project,groups){
 const d=DISTRICTS.find(x=>(groups[x.id]||[]).some(p=>p.id===project.id));
 return {id:project.id,name:project.name,role:project.role,district:d?.id,brief:'GAME FICTION: Explore the '+project.name+' portfolio case study. Review the brief scenario, inspect the actual artwork, and note how the documented '+project.role.toLowerCase()+' contributes to the creative outcome.',image:project.image,url:project.url};
}
export function reviewMission(progress,id){progress.reviewed??=[];if(!progress.reviewed.includes(id))progress.reviewed.push(id);return stars(progress)}
export function zoneCinematicPose(s,p,t){const f=clamp(t/3,0,1),a=f*Math.PI*.8;return {position:[s.x+Math.sin(a)*18,s.y+8+12*Math.sin(Math.PI*f),s.z+20*Math.cos(a)],target:[p.x,Math.max(2,s.y*.25),p.z-9]}}
export function groundAllowed(s){
 if([LAUNCH,...DISTRICTS,CONTACT].some(p=>distanceToPad(s,p)<(p===LAUNCH?20:49)))return true;
 for(const [a,b] of ROAD_LINKS){const dx=b.x-a.x,dz=b.z-a.z,len=dx*dx+dz*dz,t=clamp(((s.x-a.x)*dx+(s.z-a.z)*dz)/len,0,1);if(Math.hypot(s.x-a.x-t*dx,s.z-a.z-t*dz)<7.9)return true}return false
}
export function createRides(scene,lite){
 const mat=c=>new T.MeshStandardMaterial({color:c,roughness:.72});
 function box(g,x,y,z,w,h,d,c){const o=new T.Mesh(new T.BoxGeometry(w,h,d),mat(c));o.position.set(x,y,z);g.add(o);return o}
 function wheel(g,x,y,z,r){const o=new T.Mesh(new T.CylinderGeometry(r,r,.18,14),mat('#23282a'));o.position.set(x,y,z);o.rotation.z=Math.PI/2;g.add(o);return o}
 function head(g,x,y,z,r){const o=new T.Mesh(new T.SphereGeometry(r,12,8),mat('#b4825c'));o.position.set(x,y,z);g.add(o)}
 const car=new T.Group();box(car,0,.75,0,1.82,.72,3.8,'#eb632f');box(car,0,1.32,-.12,1.53,.65,1.95,'#82959d');box(car,0,1.7,-.1,1.62,.11,2,'#eb632f');for(let x of [-.9,.9])for(let z of [-1.22,1.22])wheel(car,x,.4,z,.4);for(let x of [-.65,.65])box(car,x,.82,-1.95,.45,.21,.05,'#fff0b0');
 const cycle=new T.Group();wheel(cycle,0,.42,-.93,.42);wheel(cycle,0,.42,.93,.42);box(cycle,0,.76,0,.09,.12,1.7,'#ff752f');box(cycle,0,1,.25,.29,.1,.36,'#181f24');box(cycle,0,.9,-.72,.92,.09,.1,'#3a4949');head(cycle,0,2,0,.2);box(cycle,0,1.53,0,.42,.63,.27,'#667d6e');
 const walk=new T.Group();head(walk,0,1.59,0,.23);box(walk,0,1.07,0,.46,.74,.34,'#e66d39');const a=box(walk,-.13,.38,0,.17,.75,.2,'#37444e'),b=box(walk,.13,.38,0,.17,.75,.2,'#37444e');for(let i of [-1,1])box(walk,i*.32,1.05,0,.13,.57,.17,'#b4825c');
 const models={car,cycle,walk};Object.values(models).forEach(g=>{scene.add(g);g.visible=false;g.traverse(o=>{if(o.isMesh){o.castShadow=!lite;o.receiveShadow=!lite}})});
 function update(s,mode,t){for(const [k,g] of Object.entries(models)){g.visible=mode===k;if(g.visible){g.position.set(s.x,.26,s.z);if(Math.hypot(s.vx,s.vz)>.1)g.rotation.y=Math.atan2(-s.vx,-s.vz);if(k==='walk'){a.rotation.x=Math.sin(t*8)*.35;b.rotation.x=-a.rotation.x}}}}
 return {update}
}
