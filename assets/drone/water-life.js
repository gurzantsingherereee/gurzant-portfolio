// Optional bounded original water-life visuals. Fish are translucent projected
// underwater silhouettes so they remain legible on the current opaque water
// shader. These visuals have no collision body, no per-fish rig and no assets.
import * as T from 'three';
import {waterFlowAt} from './water-flow.js';
export const WATER_LIFE_BUDGETS=Object.freeze({
 low:{fish:16,wakes:8,radius:28,cadence:.125,maxDist:52},
 medium:{fish:28,wakes:14,radius:40,cadence:.085,maxDist:76},
 high:{fish:44,wakes:24,radius:54,cadence:.067,maxDist:106}
});
const cap=WATER_LIFE_BUDGETS.high;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rand=i=>{const v=Math.sin(i*127.1+31.17)*43758.5453;return v-Math.floor(v)};
function material(color){
 return new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{color:{value:new T.Color(color)}},
 vertexShader:`attribute float instanceAlpha;varying float a;varying vec2 uvv;void main(){a=instanceAlpha;uvv=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform vec3 color;varying float a;varying vec2 uvv;void main(){float f=smoothstep(0.,.12,uvv.x)*smoothstep(0.,.12,1.-uvv.x);gl_FragColor=vec4(color,a*mix(.65,1.,f));}`});
}
function fishGeometry(){
 // Original tapered fish outline in the XZ plane: long head/body, pointed
 // pectoral/dorsal fins and a forked tail. Bow points -Z like the launch.
 const vertices=[0,-.53,-.13,-.22,-.13,.10,-.04,.31,-.20,.53,0,.41,.20,.53,.04,.31,.13,.10,.13,-.22,
 -0.18,.07,-.25,.19,-.07,.13, .18,.07,.25,.19,.07,.13];
 const p=[],uv=[];for(let i=0;i<vertices.length;i+=2){p.push(vertices[i],0,vertices[i+1]);uv.push(vertices[i]+.5,vertices[i+1]+.5);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setIndex([0,1,9,1,2,9,2,3,7,2,7,9,3,4,5,3,5,7,5,6,7,7,8,9,10,11,12,13,14,15]);return g;
}
function wakeGeometry(){
 const p=[-.08,0,-.5,-.11,0,-.38,-.43,0,.5,-.5,0,.5,.08,0,-.5,.11,0,-.38,.43,0,.5,.5,0,.5];
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute([.42,0,.39,.2,.07,1,0,1,.58,0,.61,.2,.93,1,1,1],2));g.setIndex([0,1,2,1,3,2,4,6,5,5,6,7]);return g;
}
function batch(root,geometry,color,n,name){
 const alpha=new Float32Array(n);geometry.setAttribute('instanceAlpha',new T.InstancedBufferAttribute(alpha,1).setUsage(T.DynamicDrawUsage));
 const mesh=new T.InstancedMesh(geometry,material(color),n);mesh.name=name;mesh.frustumCulled=false;mesh.count=0;mesh.visible=false;mesh.renderOrder=7;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(mesh);
 return{mesh,alpha};
}
export function createWaterLife(scene,{terrain,tier='low'}={}){
 if(!terrain?.waterAt)throw Error('shared terrain required');
 const root=new T.Group();root.name='Optional original marine wake and subsurface fish';scene.add(root);
 const fresh=batch(root,fishGeometry(),'#37675b',cap.fish,'River/lake subsurface fish silhouettes'),sea=batch(root,fishGeometry(),'#285764',cap.fish,'Larger sea fish silhouettes'),wake=batch(root,wakeGeometry(),'#e9f7f1',cap.wakes,'Boat wake pool');
 const fish=Array.from({length:cap.fish},()=>({active:false})),ripples=Array.from({length:cap.wakes},()=>({age:Infinity}));
 const stat={fish:0,seaFish:0,riverFish:0,wakes:0,draws:0,tier};
 const P=new T.Vector3(),R=new T.Quaternion(),S=new T.Vector3(),M=new T.Matrix4(),axis=new T.Vector3(0,1,0);
 let clock=-Infinity,last=null,nextWake=0,lastEmit=null,seed=0,disposed=false;
 const budget=()=>WATER_LIFE_BUDGETS[tier]||WATER_LIFE_BUDGETS.low;
 function waterPoint(x,z,minDepth=.35){
  const f=waterFlowAt(terrain,x,z);if(!f)return null;const depth=f.level-terrain.heightAt(x,z);return depth>=minDepth?{...f,depth}:null;
 }
 function setTier(t){if(!WATER_LIFE_BUDGETS[t]||tier===t)return;tier=t;stat.tier=t;clock=-Infinity;for(let i=budget().fish;i<fish.length;i++)fish[i].active=false;for(let i=budget().wakes;i<ripples.length;i++)ripples[i].age=Infinity;}
 function reset(){fish.forEach(f=>f.active=false);ripples.forEach(w=>w.age=Infinity);clock=-Infinity;last=null;lastEmit=null;nextWake=0;for(const b of [fresh,sea,wake]){b.mesh.count=0;b.mesh.visible=false}Object.assign(stat,{fish:0,seaFish:0,riverFish:0,wakes:0,draws:0});}
 function placeFish(q,player,b){
  // A few fixed attempts, not an unbounded loop on dry land. Near-shore fish
  // never get invented on roads/pads. Small river/lake silhouettes, larger sea.
  for(let n=0;n<5;n++){
   const k=++seed,a=rand(k+5)*Math.PI*2,d=5+rand(k+6)*(b.radius-5),x=player.x+Math.cos(a)*d,z=player.z+Math.sin(a)*d,f=waterPoint(x,z,.65);
   if(!f)continue;const marine=f.kind==='sea',size=marine?.74+rand(k+7)*.62:.26+rand(k+7)*.33;
   Object.assign(q,{active:true,x,z,yaw:rand(k+8)*Math.PI*2,size,kind:f.kind,phase:rand(k+9)*6.28,depth:Math.min(f.depth-.17,.2+rand(k+10)*.62),level:f.level});return true;
  }q.active=false;return false;
 }
 function show(b,i,x,y,z,yaw,w,l,a){
  M.compose(P.set(x,y,z),R.setFromAxisAngle(axis,yaw),S.set(w,1,l));b.mesh.setMatrixAt(i,M);b.alpha[i]=a;
 }
 function flush(b,n){b.mesh.count=n;b.mesh.visible=n>0;if(n){b.mesh.instanceMatrix.needsUpdate=true;b.mesh.geometry.attributes.instanceAlpha.needsUpdate=true}}
 function update(player,time,{boat=null}={}){
  if(disposed||!player||!Number.isFinite(time))return stat;
  const b=budget(),step=Math.max(0,Math.min(.20,last===null?0:time-last));last=time;
  if(time<clock)reset();
  // One bounded wake sample at a time, only on actual water and only while
  // moving. Preserve old foam briefly as the boat travels.
  if(boat&&Math.abs(boat.speed)>.75&&(!lastEmit||Math.hypot(boat.x-lastEmit.x,boat.z-lastEmit.z)>.55)){
   const x=boat.x+Math.sin(boat.yaw)*2.16,z=boat.z+Math.cos(boat.yaw)*2.16,f=waterPoint(x,z,.18);
   if(f){const q=ripples[nextWake++%b.wakes];Object.assign(q,{age:0,x,z,level:f.level,yaw:boat.yaw,speed:Math.abs(boat.speed),kind:f.kind});lastEmit={x:boat.x,z:boat.z}}
  }
  if(time-clock<b.cadence)return stat;
  const dt=Number.isFinite(clock)?Math.max(0,Math.min(.22,time-clock)):step;clock=time;
  let nf=0,ns=0,nw=0;
  for(let i=0;i<b.fish;i++){
   const q=fish[i];
   if(!q.active||Math.hypot(q.x-player.x,q.z-player.z)>b.radius*1.25){if(!placeFish(q,player,b))continue;}
   const f=waterPoint(q.x,q.z,.65);if(!f||f.kind!==q.kind){q.active=false;continue}
   q.yaw+=Math.sin(time*.42+q.phase)*dt*.23;
   const swim=q.kind==='sea'?.60:.36,xx=q.x-Math.sin(q.yaw)*swim*dt+f.x*dt*.25,zz=q.z-Math.cos(q.yaw)*swim*dt+f.z*dt*.25,wet=waterPoint(xx,zz,.65);
   if(wet?.kind===q.kind){q.x=xx;q.z=zz;q.level=wet.level}else q.yaw+=Math.PI*.7;
   // Keep the whole projected silhouette on water, not just its centroid.
   const edge=Math.max(.3,q.size*.55);if([[edge,0],[-edge,0],[0,edge],[0,-edge]].some(([dx,dz])=>!waterPoint(q.x+dx,q.z+dz,.45))){q.active=false;continue}
   const alpha=clamp((1-q.depth*.92)*(.12+.10*Math.sin(q.phase+time*.7)),.025,.20);
   const render=q.kind==='sea'?sea:fresh,index=q.kind==='sea'?ns++:nf++;
   show(render,index,q.x,q.level+.012,q.z,q.yaw,q.size,q.size,alpha);
  }
  for(let i=0;i<b.wakes;i++){
   const q=ripples[i];q.age+=dt;if(q.age>3||Math.hypot(q.x-player.x,q.z-player.z)>b.maxDist)continue;
   const f=waterPoint(q.x,q.z,.12);if(!f||f.kind!==q.kind){q.age=Infinity;continue}
   q.x+=f.x*dt*.34;q.z+=f.z*dt*.34;
   const w=.85+q.age*.62,l=.65+Math.min(2.7,q.speed*.20)+q.age*.20;
   // Don't spray a cosmetic quad onto a shoreline, road or pier.
   if([[w/2,l/2],[-w/2,l/2],[w/2,-l/2],[-w/2,-l/2]].some(([x,z])=>!waterPoint(q.x+x*Math.cos(q.yaw)+z*Math.sin(q.yaw),q.z-x*Math.sin(q.yaw)+z*Math.cos(q.yaw),.12))){q.age=Infinity;continue}
   show(wake,nw++,q.x,f.level+.022,q.z,q.yaw,w,l,(1-q.age/3)*.40);
  }
  flush(fresh,nf);flush(sea,ns);flush(wake,nw);
  Object.assign(stat,{fish:nf+ns,seaFish:ns,riverFish:nf,wakes:nw,draws:Number(nf>0)+Number(ns>0)+Number(nw>0)});return stat;
 }
 return{root,stats:stat,update,setTier,reset,dispose(){if(disposed)return;disposed=true;for(const b of [fresh,sea,wake]){b.mesh.geometry.dispose();b.mesh.material.dispose();b.mesh.dispose()}root.removeFromParent();},get capacity(){return{fish:cap.fish,wakes:cap.wakes}}};
}
