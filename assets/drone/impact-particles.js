// Original, non-graphic vehicle-contact visuals. No gameplay integration,
// audio, collision authoring, physics engine, or persistent debris bodies.
// Fixed-size GPU instance buffers and one reusable CPU particle pool.
import * as T from 'three';
const CAP={low:16,medium:28,high:40},MAX=40;
const finite=v=>Number.isFinite(v),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const VISUAL_SURFACES=new Set(['building','vehicle']);
const RESTITUTION={building:.12,vehicle:.19,road:.06,ground:.10};
function normalized(n){
 const x=finite(n?.x)?n.x:0,y=finite(n?.y)?n.y:0,z=finite(n?.z)?n.z:0,l=Math.hypot(x,y,z);
 return l>.0001?{x:x/l,y:y/l,z:z/l}:{x:0,y:1,z:0};
}
// Optional, bounded visual camera/body recoil data; this is not the actual
// driving response. Callers keep all physical collision/ride state authoritative.
export function visualImpactReaction({speed=0,normal,surface='building'}={}){
 const s=finite(speed)?clamp(Math.abs(speed),0,35):0,n=normalized(normal),e=RESTITUTION[surface]??.12;
 const impulse=s<1.2?0:Math.min(5.5,s*.26*(1+e)),recoil=Math.min(.18,impulse*.035);
 return{normal:n,restitution:e,impulse,recoil,offset:{x:n.x*recoil,y:n.y*recoil,z:n.z*recoil}};
}
export function createImpactParticles(scene,{tier='low',seed=0x6b34275f}={}){
 let quality=CAP[tier]?tier:'low',active=0,closed=false,seq=0,clock=0,rng=seed>>>0||1,lastContact=null;
 const root=new T.Group();root.name='Original non-graphic vehicle collision particles';scene.add(root);
 const pool=Array.from({length:MAX},()=>({live:false,kind:0,x:0,y:0,z:0,vx:0,vy:0,vz:0,age:0,life:0,size:0,spin:0,angle:0,floor:0,order:0}));
 const meshes=[
  new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({color:'#ffba65',toneMapped:false}),MAX),
  new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshStandardMaterial({color:'#a9a39a',roughness:1,transparent:true,opacity:.25,depthWrite:false}),MAX),
  new T.InstancedMesh(new T.TetrahedronGeometry(1,0),new T.MeshStandardMaterial({color:'#a6b5bd',roughness:.72,metalness:.11}),MAX)
 ];
 const names=['Impact short sparks','Impact road dust','Impact small paint/metal fragments'];
 for(let i=0;i<meshes.length;i++){const m=meshes[i];m.name=names[i];m.count=0;m.visible=false;m.castShadow=false;m.receiveShadow=false;m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(m);}
 const pos=new T.Vector3(),scale=new T.Vector3(),rotation=new T.Quaternion(),matrix=new T.Matrix4(),axis=new T.Vector3(0,1,0),vel=new T.Vector3();
 const random=()=>{rng^=rng<<13;rng^=rng>>>17;rng^=rng<<5;return(rng>>>0)/4294967296;};
 function release(p){if(p.live){p.live=false;active--;}}
 // No new arrays/meshes/materials allocated in the frame path.
 function rebuild(){
  for(const m of meshes)m.count=0;
  for(const p of pool){if(!p.live)continue;const m=meshes[p.kind],t=clamp(p.age/p.life,0,1),fade=1-t;
   pos.set(p.x,p.y,p.z);
   if(p.kind===0){vel.set(p.vx,p.vy,p.vz);const l=vel.length();rotation.setFromUnitVectors(axis,l>.0001?vel.normalize():axis);scale.set(p.size*fade,p.size*Math.min(6,2.2+l*.42)*fade,p.size*fade);}
   else{rotation.setFromAxisAngle(axis,p.angle);const s=p.size*(p.kind===1?(1+t*.95)*Math.sqrt(fade):Math.sqrt(fade));scale.setScalar(s);}
   matrix.compose(pos,rotation,scale);m.setMatrixAt(m.count++,matrix);
  }
  for(const m of meshes){m.visible=m.count>0;if(m.count){m.instanceMatrix.clearUpdateRanges();m.instanceMatrix.addUpdateRange(0,m.count*16);m.instanceMatrix.needsUpdate=true;}}
 }
 function emit({x,y,z,normal,speed=0,surface='building',floorY}={}){
  if(closed||!VISUAL_SURFACES.has(surface)||![x,y,z,speed].every(finite)||Math.abs(speed)<1.8)return 0;
  const power=clamp(Math.abs(speed),1.8,27),n=normalized(normal);
  // Repeated contact callbacks at the same visible location cannot create
  // continuous spark streams while a player rests against a wall.
  if(lastContact&&clock-lastContact.t<.12&&Math.hypot(x-lastContact.x,y-lastContact.y,z-lastContact.z)<.4)return 0;
  lastContact={x,y,z,t:clock};
  const budget=CAP[quality],desired=clamp(Math.round(3+power*(quality==='low'?.65:quality==='medium'?.88:1.15)),4,budget);
  let added=0;
  for(let i=0;i<desired&&active<budget;i++){
   const p=pool.find(v=>!v.live);if(!p)break;
   const kind=i%5===0?1:i%5===4&&power>5?2:0,energy=Math.min(6.5,1.1+power*.23),forward=energy*(.28+random()*.55);
   p.live=true;p.kind=kind;p.order=++seq;p.age=0;p.x=x+n.x*.04;p.y=y+n.y*.04;p.z=z+n.z*.04;
   p.floor=finite(floorY)?Math.min(floorY,p.y-.025):p.y-.8;
   p.vx=n.x*forward+(random()-.5)*energy*.7;p.vy=n.y*forward+.45+random()*energy*.54;p.vz=n.z*forward+(random()-.5)*energy*.7;
   // Ensure debris starts outward from the collision, not inside the mesh.
   const dot=p.vx*n.x+p.vy*n.y+p.vz*n.z;if(dot<.14){p.vx+=n.x*(.14-dot);p.vy+=n.y*(.14-dot);p.vz+=n.z*(.14-dot);}
   p.life=kind===0?.17+random()*.19:kind===1?.32+random()*.38:.28+random()*.35;
   p.size=kind===0?.016+random()*.013:kind===1?.065+random()*.07:.026+random()*.022;
   p.angle=random()*Math.PI*2;p.spin=(random()-.5)*12;active++;added++;
  }
  if(added)rebuild();return added;
 }
 function update(dt){
  if(closed||!finite(dt)||dt<=0)return;
  // A suspended tab may resume with an arbitrarily large dt; never advance
  // stale debris through surfaces. Clear expired effects in one operation.
  clock+=Math.min(dt,4);if(dt>.8){clear();return;}if(!active)return;
  const step=Math.min(dt,.05),substeps=Math.ceil(dt/step),h=dt/substeps;
  for(let j=0;j<substeps;j++)for(const p of pool){if(!p.live)continue;p.age+=h;if(p.age>=p.life){release(p);continue;}
   const drag=p.kind===1?5.3:1.25,damp=Math.exp(-drag*h),gravity=p.kind===1?.55:8.8;
   p.vx*=damp;p.vy=p.vy*damp-gravity*h;p.vz*=damp;
   p.x+=p.vx*h;p.y+=p.vy*h;p.z+=p.vz*h;p.angle+=p.spin*h;
   if(p.y<p.floor){p.y=p.floor;p.vy=p.kind===1?0:Math.max(0,-p.vy*.20);p.vx*=.55;p.vz*=.55;}
  }
  rebuild();
 }
 function setTier(next){if(closed||!CAP[next])return;quality=next;while(active>CAP[quality]){let oldest=null;for(const p of pool)if(p.live&&(!oldest||p.order<oldest.order))oldest=p;if(!oldest)break;release(oldest);}rebuild();}
 function clear(){for(const p of pool)p.live=false;active=0;lastContact=null;rebuild();}
 function dispose(){if(closed)return;clear();closed=true;root.removeFromParent();for(const m of meshes){m.geometry.dispose();m.material.dispose();m.dispose();}}
 return{root,emit,update,setTier,clear,dispose,get stats(){return{tier:quality,active,cap:CAP[quality],draws:meshes.filter(m=>m.visible).length,instances:meshes.map(m=>m.count),allocated:MAX,closed}}};
}
