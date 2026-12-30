// Original subtle ambient dust, independent of collision and weather. Fixed
// CPU/GPU buffers; double-precision world positions and local mesh coordinates
// cooperate with AIR's render-only floating origin. No imported assets.
import * as T from 'three';
export const DUST_CAP=Object.freeze({low:0,medium:24,high:40});
const MAX=40,TAU=Math.PI*2,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const finite=Number.isFinite;
const isGroundRide=mode=>['car','bike','cycle','jeep','dirtbike'].includes(mode);
const sand=new T.Color('#b8a48a'),earth=new T.Color('#9d927f'),asphalt=new T.Color('#a8a8a0');
const colorFor=kind=>kind==='sand'?sand:kind==='asphalt'||kind==='road'?asphalt:earth;
const looseGround=kind=>['sand','gravel','dirt','earth','soil','trail'].includes(kind);
export function createAmbientDust(scene,{terrain,tier='low',seed=0x2bec54d1}={}){
 let quality=tier in DUST_CAP?tier:'low',closed=false,active=0,seq=0,carry=0,lastX=null,lastZ=null,lastElapsed=null,rng=seed>>>0||1;
 const terrainAt=()=>typeof terrain==='function'?terrain():terrain;
 const root=new T.Group();root.name='AIR original subtle rotor and tyre dust';scene.add(root);
 const geometry=new T.BufferGeometry(),position=new Float32Array(MAX*3),color=new Float32Array(MAX*3),size=new Float32Array(MAX),opacity=new Float32Array(MAX);
 for(const [name,a,n] of [['position',position,3],['aDustColor',color,3],['aDustSize',size,1],['aDustOpacity',opacity,1]]){
  const attr=new T.BufferAttribute(a,n);attr.setUsage(T.DynamicDrawUsage);geometry.setAttribute(name,attr);
 }
 geometry.setDrawRange(0,0);
 const material=new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:true,toneMapped:true,fog:true,
  uniforms:T.UniformsUtils.merge([T.UniformsLib.fog]),
  vertexShader:`
   #include <fog_pars_vertex>
   attribute vec3 aDustColor; attribute float aDustSize; attribute float aDustOpacity;
   varying vec3 vDustColor; varying float vDustOpacity;
   void main(){vDustColor=aDustColor;vDustOpacity=aDustOpacity;
    vec4 mvPosition=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;
    gl_PointSize=clamp(aDustSize*260./max(.5,-mvPosition.z),1.,27.);
    #include <fog_vertex>
   }
  `,
  fragmentShader:`
   #include <fog_pars_fragment>
   varying vec3 vDustColor; varying float vDustOpacity;
   void main(){vec2 uv=gl_PointCoord-.5;float radius=length(uv)*2.;
    float shape=1.-smoothstep(.14,1.,radius);
    float grain=.82+.18*sin((uv.x*41.+uv.y*23.)+sin(uv.y*46.));
    float a=vDustOpacity*shape*shape*grain;if(a<.004)discard;
    gl_FragColor=vec4(vDustColor,a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
   }
  `});
 const mesh=new T.Points(geometry,material);mesh.name='Bounded rotor and tyre dust particles';mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=3;root.add(mesh);
 const pool=Array.from({length:MAX},()=>({live:false,x:0,y:0,z:0,vx:0,vy:0,vz:0,life:0,age:0,baseY:0,tint:earth,alpha:0,size:0,seq:0}));
 function random(){rng^=rng<<13;rng^=rng>>>17;rng^=rng<<5;return(rng>>>0)/4294967296}
 function clear(){for(const p of pool)p.live=false;active=0;carry=0;mesh.visible=false;geometry.setDrawRange(0,0)}
 function release(p){if(p.live){p.live=false;active--;}}
 function rebuild(x,z){
  const ox=Math.round(x/16)*16,oz=Math.round(z/16)*16;mesh.position.set(ox,0,oz);let n=0;
  for(const p of pool)if(p.live){
   const t=clamp(p.age/p.life,0,1),fade=Math.sin(Math.PI*Math.min(1,t+.05))*(1-t);
   position[n*3]=p.x-ox;position[n*3+1]=p.y;position[n*3+2]=p.z-oz;
   color[n*3]=p.tint.r;color[n*3+1]=p.tint.g;color[n*3+2]=p.tint.b;
   size[n]=p.size*(1+t*1.6);opacity[n]=p.alpha*fade;n++;
  }
  geometry.setDrawRange(0,n);mesh.visible=n>0;
  if(n)for(const [name,width] of [['position',3],['aDustColor',3],['aDustSize',1],['aDustOpacity',1]]){
   const attr=geometry.getAttribute(name);attr.clearUpdateRanges();attr.addUpdateRange(0,n*width);attr.needsUpdate=true;
  }
 }
 function dryFloor(profile,x,z,expectedY){
  if(!profile||profile.waterAt?.(x,z,.12))return null;const ground=profile.heightAt?.(x,z);
  if(!finite(ground))return null;
  // Dust belongs to the ground, not the roof of a high overhead bridge.
  // A gently elevated drivable paved road may use its actual surface.
  const surface=profile.surfaceAt?.(x,z,{priorY:expectedY,radius:.12});
  return surface&&surface.y-ground<.55?Math.max(ground,surface.y):ground;
 }
 function emit(profile,player,mode,speed,clearance){
  if(active>=DUST_CAP[quality])return false;const p=pool.find(v=>!v.live);if(!p)return false;
  const drone=mode==='drone',walker=mode==='walk',wind=mode==='wind',yaw=player.yaw||0,angle=random()*TAU,dirX=Math.cos(angle),dirZ=Math.sin(angle),radius=wind?1.1+random()*2.8:walker?.10+random()*.22:.26+random()*(drone?1.25:.42);
  // Model convention: forward = (-sin(yaw), -cos(yaw)); tyre trail is aft.
  const trailing=drone||wind?0:walker?.16:(['car','jeep'].includes(mode)?1.45:.68),side=drone||wind?0:(random()>.5?1:-1)*(['car','jeep'].includes(mode)?.62:.09);
  const x=player.x+(drone?0:Math.sin(yaw)*trailing+Math.cos(yaw)*side)+dirX*radius,
   z=player.z+(drone?0:Math.cos(yaw)*trailing-Math.sin(yaw)*side)+dirZ*radius;
  const floor=dryFloor(profile,x,z,player.y);if(floor===null||Math.abs(floor-player.y)>6.5)return false;
  const kind=profile.groundMaterialAt?.(x,z)??'grass';if(kind===null||walker&&!looseGround(kind)||wind&&kind!=='sand')return false;
  const road=kind==='asphalt'||kind==='road'||kind==='paving';
  const energy=drone?clamp(1.7-clearance*.18,.25,1.5):clamp(speed*.15,.25,1.4);
  p.live=true;p.seq=++seq;p.age=0;p.life=wind?1.7+random()*.7:walker?.38+random()*.33:.65+random()*.6;
  p.x=x;p.y=p.baseY=floor+.09+random()*.035;p.z=z;
  p.vx=dirX*(.25+random()*.65)*energy+(player.vx||0)*(drone?.05:.11);
  p.vz=dirZ*(.25+random()*.65)*energy+(player.vz||0)*(drone?.05:.11);
  p.vy=wind?.045+random()*.08:walker?.07+random()*.16:.12+random()*.30;p.tint=colorFor(kind);
  if(wind){p.vx=.65+random()*.55;p.vz=.15+random()*.20;}
  p.alpha=(road?.12:.20)*(drone?Math.max(.24,1-clearance/6):Math.min(1,.4+speed*.04));
  if(walker)p.alpha*=.60;if(wind)p.alpha=.09;
  p.size=wind?.27+random()*.27:walker?.12+random()*.09:.25+random()*.22;active++;return true;
 }
 function update(player,elapsed,dt,{mode=player?.rideMode||'drone',weather='clear'}={}){
  if(closed)return;
  if(!player||![player.x,player.y,player.z,elapsed,dt].every(finite)||dt<0){clear();return;}
  const jumped=lastX!==null&&Math.hypot(player.x-lastX,player.z-lastZ)>32;
  if(jumped||dt>.45||lastElapsed!==null&&(elapsed<lastElapsed||elapsed-lastElapsed>.55))clear();
  lastX=player.x;lastZ=player.z;lastElapsed=elapsed;
  if(!DUST_CAP[quality]||['rain','snow'].includes(weather)){clear();return}
  dt=Math.min(.10,dt);const profile=terrainAt();
  // Hide and remove old dust instantly when entering wet terrain.
  const floor=dryFloor(profile,player.x,player.z,player.y);
  if(floor===null){clear();return;}
  const clearance=player.y-floor,speed=Math.hypot(player.vx||0,player.vz||0),drone=mode==='drone',walking=mode==='walk';
  const groundKind=profile.groundMaterialAt?.(player.x,player.z)??'grass';
  // Only genuine movement on loose dry material generates a footstep puff.
  // Station floors, paving, asphalt and vegetation stay clean. High-tier
  // sand breeze is independent of speed, using the same fixed GPU buffers.
  const footstep=walking&&clearance>=-.08&&clearance<.36&&speed>=.7&&looseGround(groundKind);
  const breeze=quality==='high'&&walking&&clearance>=-.08&&clearance<.36&&groundKind==='sand'&&!footstep;
  const eligible=drone?clearance>=.35&&clearance<=5.25:footstep||breeze||isGroundRide(mode)&&clearance>=-.08&&clearance<.7&&speed>=2.5;
  for(const p of pool)if(p.live){p.age+=dt;if(p.age>=p.life){release(p);continue;}
   const drag=Math.exp(-1.35*dt);p.vx*=drag;p.vz*=drag;p.vy*=drag;p.x+=p.vx*dt;p.z+=p.vz*dt;p.y=Math.max(p.baseY,p.y+p.vy*dt-.065*dt);
  }
  if(eligible){
   const kind=groundKind,road=kind==='asphalt'||kind==='road'||kind==='paving';
   const rate=footstep?Math.min(quality==='high'?9:5,Math.max(2,speed*1.8)):breeze?1.5:drone?(quality==='high'?19:12)*clamp(1.12-clearance*.15,.2,1):Math.min(quality==='high'?16:10,(road?.55:1.4)*speed);
   carry=Math.min(3,carry+rate*dt);let tries=0;
   while(carry>=1&&tries++<3){carry--;emit(profile,player,breeze?'wind':mode,speed,clearance)}
  }else carry=0;
  rebuild(player.x,player.z);
 }
 function setTier(next){if(closed||!(next in DUST_CAP))return;quality=next;if(!DUST_CAP[next]){clear();return;}
  while(active>DUST_CAP[next]){let oldest=null;for(const p of pool)if(p.live&&(!oldest||p.seq<oldest.seq))oldest=p;if(!oldest)break;release(oldest)}
  rebuild(lastX??0,lastZ??0);
 }
 function dispose(){if(closed)return;clear();closed=true;root.removeFromParent();geometry.dispose();material.dispose();}
 return {root,mesh,update,setTier,clear,dispose,get stats(){return{tier:quality,active,cap:DUST_CAP[quality],allocated:MAX,draws:mesh.visible?1:0,closed}}};
}
