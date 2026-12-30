// Original AIR optical state. Reuse the actual authored GLB lens triangles,
// rather than placing glowing cards through the vehicle or adding point lights.
import * as T from 'three';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const PALETTE={head:['#e4edeb','#f3e4b6'],tail:['#ac2226','#b84037'],signal:['#edab42']};
const colours=Object.fromEntries(Object.entries(PALETTE).map(([k,a])=>[k,a.map(c=>new T.Color(c))]));
const maps=new WeakMap();
const V='varying vec4 vAirLamp;';
export function classifyLampVertex(r,g,b){
 for(const [kind,colors] of Object.entries(colours))for(const c of colors)if(Math.max(Math.abs(c.r-r),Math.abs(c.g-g),Math.abs(c.b-b))<.006)return kind;
 return null;
}
// Original fleet body lenses carry exact baked colours. Close GLB faces +Z
// locally, its wrapper rotates PI; proxy already faces -Z. McLaren and bike
// expose dedicated optical materials; preserve the actual sculpted lenses.
export function maskVehicleLenses(geometry,kind){
 let map=maps.get(geometry);if(!map){map=new Map();maps.set(geometry,map)}if(map.has(kind))return map.get(kind);
 const p=geometry.attributes.position,c=geometry.attributes.color;if(!p)return null;
 const data=new Uint8Array(p.count*4);let count=0,hasSignal=false;
 if(kind==='fleet'&&c)for(let i=0;i<c.count&&!hasSignal;i++)hasSignal=classifyLampVertex(c.getX(i),c.getY(i),c.getZ(i))==='signal';
 for(let i=0;i<p.count;i++){
  const lens=kind==='proxy'||kind==='fleet'?c&&classifyLampVertex(c.getX(i),c.getY(i),c.getZ(i)):kind;
  if(!lens)continue;
  const x=p.getX(i),left=(kind==='fleet'||kind.startsWith('sports-'))?x>0:x<0;
  const name=lens.replace(/^sports-|^bike-/,'');
  const o=i*4;
  if(name==='head')data[o]=255;
  if(name==='tail')data[o+1]=255;
  // Combined rear lamp allows the actual lens to serve as turn signal, without
  // floating an extra plate. Named front amber lenses override on the bike and
  // detailed fleet; proxy/close sports have combined front optical strips.
  if(name==='tail'||name==='signal'||name==='head'&&kind!=='bike-head'&&!hasSignal){
   if(Math.abs(x)>1e-5){data[o+(left?2:3)]=name==='signal'?255:name==='tail'?235:190}
   else if(name==='tail'&&kind==='bike-tail'){/* single central brake lamp */}
  }
  if(kind==='bike-tail'){data[o+2]=data[o+3]=0}
  if(data[o]||data[o+1]||data[o+2]||data[o+3])count++;
 }
 const result=count?{attribute:new T.BufferAttribute(data,4,true),count}:null;map.set(kind,result);return result;
}
export function vehicleLightState(memory={},input={},elapsed=0){
 const speed=Math.abs(Number(input.speed)||0),dt=elapsed-(memory.time??elapsed),prev=memory.speed??speed;
 const decelerating=dt>.005&&dt<.5&&(prev-speed)/dt>.75;
 const brake=!!input.brake||decelerating||(!input.parked&&speed<.09&&input.hold!==false);
 if(brake)memory.brakeUntil=elapsed+.18;
 const direction=input.indicator==='left'||input.indicator==='right'?input.indicator:null;
 const active=!!input.hazard||!!direction;
 // Single 1 Hz synchronized indicator cycle, never a fast flash.
 if(active&&!memory.active)memory.signalAt=elapsed;
 const flash=active&&((elapsed-(memory.signalAt??elapsed))%1+1)%1<.52;
 memory.active=active;memory.speed=speed;memory.time=elapsed;
 const driving=!input.parked,head=driving?(input.time==='night'?1:input.time==='sunset'||['rain','snow'].includes(input.weather)?.65:.16):0;
 return {head,tail:driving?(input.time==='night'||input.time==='sunset'||['rain','snow'].includes(input.weather)?.38:.07):0,brake:driving&&(memory.brakeUntil??-1)>=elapsed?1:0,left:flash&&(input.hazard||direction==='left')?1:0,right:flash&&(input.hazard||direction==='right')?1:0};
}
export function trafficIndicator(slot,network){
 const turn=network?.turnMap?.get(slot?.pending)||network?.turnMap?.get(slot?.arc);
 // angleBetween() uses positive yaw for a left turn in the city coordinate
 // system (forward -Z, left -X). Filter near-straight connectors.
 if(turn&&Math.abs(turn.angle)>.38)return turn.angle>0?'left':'right';
 return null;
}
const kindFor=o=>{
 const n=o.material?.name;
 if(o.name.startsWith('traffic silhouette'))return 'proxy';
 if(n==='FixedFinish')return 'fleet';
 if(n==='_031')return 'sports-head';if(n==='_030')return 'sports-tail';
 if(n==='personal-bike-led'||n==='personal-bike-glass')return n.endsWith('-led')?'bike-head':null;
 if(n==='personal-bike-tail')return 'bike-tail';if(n==='personal-bike-amber')return 'bike-signal';return null;
};
// One material per visible actor optical surface, shared compiled shader.
// No extra mesh, draw, shadow, post-process pass, or texture.
export function createVehicleLampController(){
 const roots=new Map(),bindings=new WeakMap();
 function sync(root){
  let actor=roots.get(root);if(!actor){actor={memory:{},bindings:new Set()};roots.set(root,actor)}
  root.traverse(o=>{
   if(!o.isMesh||!o.geometry||Array.isArray(o.material))return;
   let b=bindings.get(o),kind=b?.kind||kindFor(o);if(!kind)return;
   if(!b||b.geometry!==o.geometry){
    const mask=maskVehicleLenses(o.geometry,kind);if(!mask)return;
    o.geometry.setAttribute('airLampMask',mask.attribute);
    if(b){b.geometry=o.geometry;return}
    const original=o.material,m=original.clone(),u={value:new T.Vector4()};
    // Remove baked always-on emissive on the licensed lenses; real vehicle
    // state controls that surface now. Other materials remain untouched.
    if(m.emissive)m.emissive.set(0);m.emissiveIntensity=0;
    m.onBeforeCompile=shader=>{
     shader.uniforms.airVehicleLights=u;
     shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 airLampMask;\n'+V).replace('#include <begin_vertex>','#include <begin_vertex>\nvAirLamp=airLampMask;');
     shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\n'+V+'\nuniform vec4 airVehicleLights;').replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      float airSignal=clamp(vAirLamp.z*airVehicleLights.z+vAirLamp.w*airVehicleLights.w,0.0,1.0);
      float airHead=vAirLamp.x*airVehicleLights.x;
      float airTail=vAirLamp.y*airVehicleLights.y;
      vec3 airAmber=vec3(1.0,0.24,0.018);
      diffuseColor.rgb=mix(diffuseColor.rgb,airAmber,airSignal);
      totalEmissiveRadiance+=mix(vec3(1.0,0.90,0.72)*airHead+vec3(1.0,0.018,0.006)*airTail,airAmber*1.7,airSignal);
     `);
    };
    m.customProgramCacheKey=()=> 'air-vehicle-optical-v1';o.material=m;
    b={o,kind,geometry:o.geometry,original,material:m,u};bindings.set(o,b);actor.bindings.add(b);
   }
  });return actor;
 }
 function update(root,input,t){const actor=sync(root),s=vehicleLightState(actor.memory,input,t);for(const b of actor.bindings)b.u.value.set(s.head,s.tail+s.brake*1.4,s.left,s.right);return s}
 return {update,dispose(){for(const actor of roots.values())for(const b of actor.bindings){if(b.o.material===b.material)b.o.material=b.original;b.material.dispose()}roots.clear()}};
}
