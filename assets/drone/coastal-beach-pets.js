// These dogs belong to ambient beach walkers; the player's sole companion,
// Goldie, is still managed exclusively by city-life. Shared licensed rig data,
// a bounded nearby selection and no invisible full-city animation.
import * as T from 'three';
import {makeGoldie} from './npc-characters.js';
import {beachPetBudget} from './coastal-beach-layout.js';
import {characterMotion,presentCharacter,planCharacter,duePose} from './character-motion.js';
import {pedestrianClear} from './pedestrian.js';
export function createBeachPets(scene){
 const active=new Map(),root=new T.Group();root.name='Beach pets · resident companions';scene.add(root);
 const lineMaterial=new T.LineBasicMaterial({color:'#53453a',transparent:true,opacity:.8,depthWrite:true});
 function spawn(n,t){
  const dog=makeGoldie({deferFallback:true});dog.name='Resident beach dog '+n.beach.id;dog.userData.beachOwner=n.beach.id;dog.scale.setScalar(n.beach.petSize);root.add(dog);
  const leashGeo=new T.BufferGeometry();leashGeo.setAttribute('position',new T.BufferAttribute(new Float32Array(9),3));const leash=new T.Line(leashGeo,lineMaterial);leash.name='Resident dog lead';leash.frustumCulled=false;root.add(leash);
  return{dog,leash,n,last:t,pose:characterMotion(),readyPosition:false,lastMove:-Infinity,colourApplied:false};
 }
 function release(p){p.dog.userData.character.dispose?.();p.leash.geometry.dispose();p.leash.removeFromParent();active.delete(p.n.beach.id)}
 function update(candidates,visible,s,t,tier,height){
  const range=tier==='low'?15:tier==='medium'?20:28,limit=beachPetBudget(tier);
  const owners=height<17||s.walking?candidates.filter(c=>c.n.beach?.pet&&visible.has(c.id)&&c.distance<=range).sort((a,b)=>a.distance-b.distance).slice(0,limit):[];
  const wanted=new Set(owners.map(c=>c.n.beach.id));
  // Retire stale rig clones immediately when the visibility selection is full
  // or when changing graphics quality; keep at most the current tier's cap.
  for(const p of [...active.values()])if(!wanted.has(p.n.beach.id))release(p);
  for(const {n,distance} of owners){
   const p=active.get(n.beach.id)||spawn(n,t);active.set(n.beach.id,p);const owner=n.obj.position,wx=n.d.x+owner.x,wz=n.d.z+owner.z,dog=p.dog,m=p.pose;
   // A landward lead keeps the pair parallel to the beach rather than pulling
   // the pet through breaking surf. Their whole swept route was surveyed.
   const target={x:wx+1.05,z:wz+.25},floor=n.validFloor(target.x,target.z,{priorY:owner.y});
   const allowed=!!floor&&pedestrianClear({x:target.x,z:target.z,y:floor.y+.023},n.nearby,.27);
   if(!allowed){dog.visible=false;p.leash.visible=false;continue}
   if(!p.readyPosition||t<p.last||t-p.last>1.0){dog.position.set(target.x,floor.y+.012,target.z);dog.rotation.y=n.obj.rotation.y;p.readyPosition=true;m.duration=0;m.nextPose=-Infinity;p.lastMove=-Infinity}
   p.last=t;presentCharacter(dog,m,t);dog.visible=true;
   if(t-p.lastMove>=.17){
    p.lastMove=t;const q=dog.position,ax=target.x-q.x,az=target.z-q.z,len=Math.hypot(ax,az),step=Math.min(.19,len),x=len>.001?q.x+ax/len*step:q.x,z=len>.001?q.z+az/len*step:q.z;
    const f=n.validFloor(x,z,{priorY:q.y});m.speed=0;
    if(f&&Math.abs(f.y-q.y)<.22&&pedestrianClear({x,z,y:f.y+.018},n.nearby,.27)){
     m.speed=step/.17;planCharacter(dog,m,t,x,f.y+.012,z,len>.07?Math.atan2(-ax,-az):n.obj.rotation.y,.17)
    }
   }
   const ch=dog.userData.character;
   if(duePose(m,t,distance<9?(tier==='low'?12:18):8))ch.animate(t,m.speed);
   if(!p.colourApplied&&ch.status==='realistic'&&ch.mesh){
    // Each instance already owns cloned materials (shared geometry/images).
    // Small golden/cream coat variations are fictional different pets.
    for(const mat of [].concat(ch.mesh.material))mat.color.multiply(new T.Color(n.beach.petTint).lerp(new T.Color(0xffffff),.68));
    p.colourApplied=true;
   }
   p.leash.visible=!!ch.mesh?.visible&&distance<17;
   if(p.leash.visible){
    // Hand height and landward hand of the walking model; link to collar
    // rather than head/back. Three points create a natural slack lead.
    const x=dog.position.x,y=dog.position.y+.48*n.beach.petSize,z=dog.position.z;
    const ox=wx+.18,oy=owner.y+.83,oz=wz,arr=p.leash.geometry.attributes.position;
    arr.setXYZ(0,ox,oy,oz);arr.setXYZ(1,(ox+x)/2,Math.min(oy,y)-.12,(oz+z)/2);arr.setXYZ(2,x,y,z);arr.needsUpdate=true;
   }
  }
 }
 return{root,update,stats(){return{active:active.size,visible:[...active.values()].filter(x=>x.dog.visible).length,realistic:[...active.values()].filter(x=>x.dog.userData.character.status==='realistic').length}},obstacles(s){return[...active.values()].filter(p=>p.dog.visible&&p.dog.userData.character.mesh?.visible&&Math.hypot(p.dog.position.x-s.x,p.dog.position.z-s.z)<18).map(({dog})=>({minX:dog.position.x-.39,maxX:dog.position.x+.39,minY:dog.position.y,maxY:dog.position.y+.62,minZ:dog.position.z-.56,maxZ:dog.position.z+.56}))},dispose(){for(const p of [...active.values()])release(p);lineMaterial.dispose();root.removeFromParent()}};
}
