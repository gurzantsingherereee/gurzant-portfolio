import * as T from 'three';
import {segmentHit} from './collision.js';
import {FLEET_BODY_BOUNDS} from './fleet-visuals.js';
// One disciplined lighting pass: no live reflection camera, no point-light shadows,
// bounded screen/scene work and an explicit non-HDR path on low-end WebGL.
export const VISUAL_TIERS=Object.freeze({
 low:Object.freeze({detail:0,shadowSize:0,shadowHz:0,lamps:2,lampRadius:44,contactCount:16,contactRadius:45,rainCount:240,selectionHz:8,envSize:0}),
 medium:Object.freeze({detail:1,shadowSize:1024,shadowHz:8,lamps:3,lampRadius:52,contactCount:18,contactRadius:56,rainCount:420,selectionHz:12,envSize:128}),
 high:Object.freeze({detail:2,shadowSize:2048,shadowHz:15,lamps:5,lampRadius:65,contactCount:20,contactRadius:64,rainCount:850,selectionHz:20,envSize:256})
});
// Desired world azimuth is retained, but sunset and moon elevations match the
// measured bundled CC0 sky panoramas (6.152° and 41.133° respectively).
const direction=(az,elev)=>[Math.cos(az)*Math.cos(elev),Math.sin(elev),Math.sin(az)*Math.cos(elev)];
export const MOODS={
 sunset:{dir:direction(Math.atan2(-.55,-.82),6.15234375*Math.PI/180),sky:'#567caa',horizon:'#e9b198',fog:'#c6a39c',light:'#ffd2a1',power:3.3,ambient:1.24,hemi:'#c7dcf5',ground:'#a58b78',ocean:'#2c697b',env:.73},
 day:{dir:[-.46,.82,-.33],sky:'#247ecd',horizon:'#abd5ec',fog:'#b4c7d3',light:'#fff4e7',power:3.45,ambient:1.48,hemi:'#d5e7fa',ground:'#a3a092',ocean:'#287c90',env:.78},
 night:{dir:direction(Math.atan2(-.78,-.45),41.1328125*Math.PI/180),sky:'#15243a',horizon:'#435269',fog:'#394961',light:'#bbd1f6',power:.48,ambient:.99,hemi:'#a8bbdc',ground:'#6b7080',ocean:'#1d384c',env:.48}
};
// Three's PMREM world-normal lookup rotates an environmental panorama by
// the inverse scene.environmentRotation. Its azimuth delta therefore matches
// the visible sky's equirectangular sampling rotation.
export function environmentAzimuth(sourceAz,worldSun){
 const worldAz=Math.atan2(worldSun.z,worldSun.x),a=sourceAz-worldAz;
 return Math.atan2(Math.sin(a),Math.cos(a));
}
// Contact-tightening bias tied to actual shadow texel world size. No extra
// cascade or shadow renders; large aerial view retains enough slope offset.
export function shadowNormalBias(range,size){
 return Math.max(.032,Math.min(.075,.025+(2*range/Math.max(1,size))*.64));
}
export function tierBudget(t){return VISUAL_TIERS[t]||VISUAL_TIERS.low}
export function moodFor(time,weather,tier){
 const p=MOODS[time]||MOODS.sunset,storm=weather==='rain'?1:weather==='fog'?.65:weather==='snow'?.53:0;
 return{...p,...(weather==='snow'?{sky:time==='night'?'#243b53':'#8a9fb4',horizon:time==='night'?'#46546c':'#bac8d4'}:{}),storm,direct:p.power*(1-storm*.65),ambient:Math.max(.83,p.ambient*(1-storm*.12)),fogColor:weather==='snow'?(time==='night'?'#516477':'#d4e1e9'):weather==='fog'?(time==='night'?'#586579':'#b3bfc6'):weather==='rain'?(time==='night'?'#435466':'#939ea9'):p.fog,
  fogDensity:weather==='snow'?.0048:weather==='fog'?.010:weather==='rain'?.0052:time==='night'?.0041:time==='day'?.00165:.00195,
  reflection:p.env*(1-storm*.23),tier:tierBudget(tier)};
}
export function supportsReflection(renderer){
 // PMREM uses an off-screen half-float render target. Some constrained GPUs
 // expose WebGL2 but cannot render floating-point colors. Stay analytic then.
 if(!renderer?.capabilities?.isWebGL2||renderer.capabilities.maxTextureSize<512)return false;
 return !!renderer.extensions?.has?.('EXT_color_buffer_float')||!!renderer.extensions?.has?.('EXT_color_buffer_half_float');
}
export function makeVisualReadability(){
 const original=new Map();let environment=false;
 const apply=(m,b)=>{m.metalness=environment?b:Math.min(b,.52)};
 const onDispose=e=>{const m=e.target;m.metalness=original.get(m);original.delete(m);m.removeEventListener('dispose',onDispose)};
 function track(m){
  if(!m?.isMeshStandardMaterial||m.userData?.excludeVisualFallback||!Number.isFinite(m.metalness)||original.has(m)||m.metalness<=.52)return;
  const b=m.metalness;original.set(m,b);apply(m,b);m.addEventListener('dispose',onDispose);
 }
 return{
  track,scan(root){root?.traverse(o=>{if(o.isMesh){if(Array.isArray(o.material)){for(const m of o.material)track(m)}else track(o.material)}})},
  setEnvironment(value){const on=!!value;if(on===environment)return;environment=on;for(const [m,b] of original)apply(m,b)},
  dispose(){for(const [m,b] of original){m.removeEventListener('dispose',onDispose);m.metalness=b}original.clear()},
  get size(){return original.size}
 };
}
export function shouldRefreshSelection(last,position,forward,elapsed,tier){
 if(!last||elapsed<last.t)return true;
 const dot=last.forward.x*forward.x+last.forward.y*forward.y+last.forward.z*forward.z;
 return elapsed-last.t>=1/tierBudget(tier).selectionHz||Math.hypot(position.x-last.x,position.z-last.z)>3.5||Math.abs(position.y-last.y)>3||dot<.985;
}
// Cheap original procedural contact map uses existing radial alpha gradient.
// Every shadow plane sits at real sampled road grade, never at world y=0.
export function createTrafficContacts(scene,texture){
 const geo=new T.PlaneGeometry(1,1);geo.rotateX(-Math.PI/2);
 const mat=new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,opacity:.42,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 const mesh=new T.InstancedMesh(geo,mat,20);mesh.name='nearby-vehicle-contact-shadows';mesh.count=0;mesh.visible=false;mesh.frustumCulled=false;mesh.renderOrder=4;scene.add(mesh);
 const matrix=new T.Matrix4(),v=new T.Vector3(),q=new T.Quaternion(),scale=new T.Vector3(),e=new T.Euler(0,0,0,'YXZ');let tier='low',time='sunset';
 return{mesh,set(t,p){tier=t;time=p;mat.opacity=t==='low'?(p==='night'?.23:.42):(p==='night'?.16:p==='sunset'?.26:.28)},update(cars,roadSurface,observer){
   const b=tierBudget(tier);let count=0;
   for(const item of cars||[]){const p=item.pose;if(count>=b.contactCount||!p?.visible||!Number.isFinite(p.y)||Math.hypot(p.x-observer.x,p.z-observer.z)>b.contactRadius)continue;
    const y=roadSurface?.sample?.(p.x,p.z,p.y);if(!Number.isFinite(y)||Math.abs(y-p.y)>.25)continue;
    const bus=item.type==='bus',cycle=item.type==='cycle';e.set(item.grounding?.contact?item.grounding.pitch:0,p.yaw||0,item.grounding?.contact?item.grounding.roll:0,'YXZ');q.setFromEuler(e);
    v.set(p.x,y+.033,p.z);scale.set(bus?3.5:cycle?1.1:2.8,1,bus?6.8:cycle?2.3:4.9);mesh.setMatrixAt(count++,matrix.compose(v,q,scale));
   }
   mesh.count=count;mesh.visible=count>0;if(count)mesh.instanceMatrix.needsUpdate=true;
 },dispose(){mesh.removeFromParent();mesh.dispose();geo.dispose();mat.dispose();}};
}

// Original low-cost headlight pools inspired by Gurugram's illuminated streets.
// Their softness is precomputed once, not another dynamic shadow/light pass.
function headlightField(){
 const w=64,h=64,data=new Uint8Array(w*h*4),clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const t=(y+.5)/h,u=(x+.5)/w*2-1,spread=.24+t*.30,fade=smooth(t/.10)*smooth((1-t)/.42)*Math.exp(-1.6*t);
  const beam=Math.exp(-Math.pow((u-.25)/spread,2))+Math.exp(-Math.pow((u+.25)/spread,2)),envelope=smooth((1-Math.abs(u))/.18);
  const i=(y*w+x)*4;data.set([255,244,221,Math.round(clamp(beam*.62*fade*envelope)*255)],i);
 }
 const texture=new T.DataTexture(data,w,h,T.RGBAFormat,T.UnsignedByteType);texture.colorSpace=T.SRGBColorSpace;texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearFilter;texture.needsUpdate=true;return texture;
}
// Conservative same-grade wall test: the whole cast is suppressed where any
// real opaque static solid could sit between lens and illuminated pavement.
export function headlightPathClear(origin,corners,queryBoxes){
 if(!queryBoxes)return true;const xs=[origin[0],...corners.map(p=>p[0])],zs=[origin[2],...corners.map(p=>p[2])];
 const boxes=queryBoxes(Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs));
 for(const b of boxes||[]){
  if(b.maxY<=Math.min(...corners.map(p=>p[1]))+.06)continue;
  for(const c of corners){const hit=segmentHit(origin,c,b,.035);if(hit!==null&&hit<.99)return false;}
  // Cover narrow obstructions between sampled rays (conservative AABB).
  if(b.minX<=Math.max(...xs)&&b.maxX>=Math.min(...xs)&&b.minZ<=Math.max(...zs)&&b.maxZ>=Math.min(...zs)&&b.minY<origin[1]&&b.maxY>Math.min(...corners.map(p=>p[1]))+.1)return false;
 }return true;
}
export function createTrafficHeadlights(scene,{queryBoxes}={}){
 const texture=headlightField(),geo=new T.PlaneGeometry(1,1);geo.rotateX(-Math.PI/2);
 const mat=new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,opacity:.65,blending:T.AdditiveBlending,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});const mesh=new T.InstancedMesh(geo,mat,12);mesh.name='nearby-vehicle-headlight-pools';mesh.count=0;mesh.visible=false;mesh.frustumCulled=false;mesh.renderOrder=5;scene.add(mesh);
 const v=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3(),m=new T.Matrix4(),e=new T.Euler(0,0,0,'YXZ');let time='sunset',tier='low';
 return{mesh,set(t,p){tier=t;time=p;mat.opacity=p==='night'?.60:.19},update(cars,surface,eye){
  if(time==='day'){mesh.count=0;mesh.visible=false;return}
  const cap=tier==='low'?6:tier==='medium'?9:12,radius=tier==='low'?28:tier==='medium'?42:55;
  let count=0;for(const c of cars||[]){const p=c.pose;if(count>=cap||!p?.visible||!Number.isFinite(p.y)||Math.hypot(p.x-eye.x,p.z-eye.z)>radius)continue;
   const yaw=p.yaw||0,front=c.front??(FLEET_BODY_BOUNDS[c.v?.userData?.variant]?.l*.5||(c.type==='bus'?2.5:c.type==='cycle'?1:c.type==='bike'?.62:1.8)),length=c.type==='cycle'||c.type==='bike'?4.6:6.8,width=c.type==='cycle'||c.type==='bike'?1.25:2.85,shift=front+length*.50,pitch=c.grounding?.contact?c.grounding.pitch:0,roll=c.grounding?.contact?c.grounding.roll:0;
   const dx=-Math.sin(yaw),dz=-Math.cos(yaw),rightX=Math.cos(yaw),rightZ=-Math.sin(yaw),x=p.x+dx*shift,z=p.z+dz*shift;
   const expected=p.y+shift*Math.sin(pitch),y=surface?.sample?.(x,z,expected);if(!Number.isFinite(y)||Math.abs(y-expected)>.18)continue;
   // Reject off-pavement, over-kerb or overlapping grade samples. No glowing
   // water, crossing bridge undersides, or projection through a building.
   let safe=true;for(const l of [-length*.42,length*.42])for(const w of [-width*.42,width*.42]){
    const h=y+l*Math.sin(pitch)+w*Math.sin(roll),hit=surface.sample(x+dx*l+rightX*w,z+dz*l+rightZ*w,h);
    if(!Number.isFinite(hit)||Math.abs(hit-h)>.13)safe=false;
   }
   if(!safe)continue;
   const origin=[p.x+dx*front,p.y+(c.type==='bike'?.85:.65),p.z+dz*front],corners=[];for(const l of [-length*.5,length*.5])for(const w of [-width*.5,width*.5])corners.push([x+dx*l+rightX*w,y+l*Math.sin(pitch)+w*Math.sin(roll)+.05,z+dz*l+rightZ*w]);
   if(!headlightPathClear(origin,corners,queryBoxes))continue;e.set(pitch,yaw,roll,'YXZ');q.setFromEuler(e);v.set(x,y+.048,z);s.set(width,1,length);mesh.setMatrixAt(count++,m.compose(v,q,s));
  }mesh.count=count;mesh.visible=count>0;if(count)mesh.instanceMatrix.needsUpdate=true;
 },dispose(){mesh.removeFromParent();mesh.dispose();geo.dispose();mat.dispose();texture.dispose()}};
}
