// Optional next-phase shared water-current and normal foundation. Derive river
// direction from the original bank centreline, not one global sine direction.
// World positions are metres in the virtual AIR scene; these are art effects,
// not a real hydrodynamics model.
import {NORTH_SAMPLES,SOUTH_SAMPLES} from './planning/organic-geography-v3.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const unit=(x,z)=>{const d=Math.hypot(x,z)||1;return{x:x/d,z:z/d}};
function nearestFlow(x,z,points,sign=1){
 let best=null;
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],dx=b[0]-a[0],dz=b[1]-a[1],d2=dx*dx+dz*dz;if(d2<1e-6)continue;
  const f=clamp(((x-a[0])*dx+(z-a[1])*dz)/d2,0,1),distance=(x-a[0]-dx*f)**2+(z-a[1]-dz*f)**2;
  if(!best||distance<best.distance)best={...unit(dx*sign,dz*sign),distance};
 }
 return best||{x:0,z:1};
}
export function waterFlowAt(terrain,x,z){
 const w=terrain.waterAt(x,z);if(!w)return null;
 if(w.kind==='lake')return{...w,x:.12,z:.035,speed:.10,wave:.12};
 if(w.kind==='sea'){const s=.20,a=.55+.19*Math.sin(x*.015+z*.007);return{...w,x:Math.cos(a)*s,z:Math.sin(a)*s,speed:s,wave:1};}
 let v= z<-134?nearestFlow(x,z,NORTH_SAMPLES,-1):z>-46?nearestFlow(x,z,SOUTH_SAMPLES,1):{x:0,z:1};
 // Blend smoothly near the preserved downtown channel's original straight
 // section. The north channel points are authored from city outward; reverse
 // that tangent so conjoined virtual river flows downstream into the south sea.
 const mix=clamp(Math.min(Math.abs(z+134),Math.abs(z+46))/10,0,1);
 v=unit(v.x*mix,v.z*mix+(1-mix));const speed=.48+.18*clamp((z+134)/370,0,1);
 return{...w,x:v.x*speed,z:v.z*speed,speed,wave:.42};
}
// Same directional phase formula for shader use and lightweight CPU tests.
// Material integration can supply a per-vertex or local cached flow vector;
// there is no requirement for a per-pixel path scan or dynamic texture.
export const WATER_FLOW_GLSL=`
vec3 airDirectionalWaterNormal(vec2 xz, float t, vec2 flow, float wave) {
 vec2 f=normalize(flow+vec2(0.00001)),s=vec2(-f.y,f.x);
 vec2 a=f*.52+s*.21,b=f*.19-s*.72,c=f*.88+s*.11;
 float sa=length(flow),pa=dot(xz,a)-t*(.28+sa*1.1);
 float pb=dot(xz,b)-t*(.18+sa*.64),pc=dot(xz,c)-t*(.4+sa*1.45);
 vec2 gradient=wave*(a*(.075*cos(pa))+b*(.034*cos(pb))+c*(.018*cos(pc)));
 return normalize(vec3(-gradient.x,1.,-gradient.y));
}`;
export function waterWaveNormal(x,z,t,flow){
 const f=unit(flow.x+.00001,flow.z+.00001),s={x:-f.z,z:f.x};
 const components=[[.52,.21,.075,.28,1.1],[.19,-.72,.034,.18,.64],[.88,.11,.018,.4,1.45]];
 let gx=0,gz=0;for(const [u,v,amp,offset,mul] of components){const ax=f.x*u+s.x*v,az=f.z*u+s.z*v,d=Math.cos(x*ax+z*az-t*(offset+Math.hypot(flow.x,flow.z)*mul))*amp*flow.wave;gx+=ax*d;gz+=az*d;}
 const inv=1/Math.hypot(gx,1,gz);return[-gx*inv,inv,-gz*inv];
}
