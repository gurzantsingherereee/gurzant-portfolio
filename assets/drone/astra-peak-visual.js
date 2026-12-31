// Original local snow and summit trail materials; no external texture or
// extra terrain mesh. The sole particle draw is lazy and only near snowline.
import * as T from 'three';
import {ASTRA_PEAK,ASTRA_TRAIL_ANCHOR,astraTrailPoint,astraDistance} from './astra-peak-geography.js';
const {x:X,z:Z,radius:R,snowline:SNOW}=ASTRA_PEAK;
const a0=Math.atan2(ASTRA_TRAIL_ANCHOR.z-Z,ASTRA_TRAIL_ANCHOR.x-X),edge=astraTrailPoint(R);
export function decorateAstraTerrain(shader){
 shader.vertexShader='attribute vec2 airAstraCoord; varying vec3 vAirAstra;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vAirAstra=vec3(airAstraCoord.x,position.y,airAstraCoord.y);');
 shader.fragmentShader='varying vec3 vAirAstra;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 float airAstraSnow=0.;
 float airAstraMicro=0.;
 vec2 airAstraXZ=vAirAstra.xz;
 float airAstraR=length(airAstraXZ);
 if(airAstraR<${R+950}.){
  float airAstraTrail=1.e6;
  if(airAstraR<${R}.){
   float a=atan(airAstraXZ.y,airAstraXZ.x),b=${a0.toFixed(10)}+4.25*log(${R+250}./(airAstraR+250.));
   float angular=abs(atan(sin(a-b),cos(a-b)));
   airAstraTrail=airAstraR*angular/sqrt(1.+pow(4.25*airAstraR/(airAstraR+250.),2.));
  }else{
   vec2 a=vec2(${(ASTRA_TRAIL_ANCHOR.x-X).toFixed(5)},${(ASTRA_TRAIL_ANCHOR.z-Z).toFixed(5)}),b=vec2(${(edge.x-X).toFixed(5)},${(edge.z-Z).toFixed(5)});
   vec2 d=b-a;airAstraTrail=length(airAstraXZ-a-d*clamp(dot(airAstraXZ-a,d)/dot(d,d),0.,1.));
  }
  float path=1.-smoothstep(1.15,1.65,airAstraTrail);
  float grain=.5+.5*sin(airAstraXZ.x*.52+sin(airAstraXZ.y*.29)*2.2);
  float snowVariation=.5+.5*sin(airAstraXZ.x*.074+sin(airAstraXZ.y*.058)*2.3);
  float slope=abs(inverseTransformDirection(normalize(vNormal),viewMatrix).y);
  float cap=smoothstep(${SNOW-25}.,${SNOW+60}.,vAirAstra.y+(snowVariation-.5)*38.)*step(airAstraR,${R}.);
  airAstraSnow=cap*mix(.32,1.,smoothstep(.40,.91,slope))*(1.-path*.9);
  float footprint=max(length(dFdx(airAstraXZ)),length(dFdy(airAstraXZ)));
  airAstraMicro=sin(airAstraXZ.x*8.3+sin(airAstraXZ.y*5.1))*cos(airAstraXZ.y*8.8)*(1.-smoothstep(.08,.45,footprint));
  // Luminous, granular compact snow, not a white-tinted grass texture.
  diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.76,.70,.57),vec3(.55,.67,.78),cap*.86)*(.68+.25*grain),path*.83);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.70,.86,1.)*(.86+.14*grain+.025*airAstraMicro),airAstraSnow);
 }
 `).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.89+.035*airAstraMicro,airAstraSnow);').replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n normal=normalize(mix(normal,nonPerturbedNormal+vec3(airAstraMicro*.025,-airAstraMicro*.018,0.),airAstraSnow*.65));');
}
const BUDGET=Object.freeze({low:180,medium:420,high:820});
const seed=i=>{const v=Math.sin(i*127.1+311.7)*43758.5453;return v-Math.floor(v)};
export function createAstraSnowfall(scene,{profile,tier='low'}={}){
 let geometry=null,material=null,mesh=null,closed=false,current=BUDGET[tier]?tier:'low';
 const clock={value:0};
 function prepare(){
  if(mesh)return;
  geometry=new T.BufferGeometry();
  const pos=new Float32Array(BUDGET.high*3);
  for(let i=0,j=0;i<BUDGET.high;i++,j+=3){pos[j]=(seed(i*3+1)-.5)*42;pos[j+1]=seed(i*3+2)*32;pos[j+2]=(seed(i*3+3)-.5)*42;}
  geometry.setAttribute('position',new T.BufferAttribute(pos,3));geometry.setDrawRange(0,0);
  material=new T.PointsMaterial({color:'#eef7ff',size:.135,sizeAttenuation:true,depthWrite:false,transparent:true,opacity:.74});
  material.onBeforeCompile=s=>{
   s.uniforms.uAstraClock=clock;
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n uniform float uAstraClock;').replace('#include <begin_vertex>',`#include <begin_vertex>
   float t=uAstraClock,p=position.y*.17;
   transformed.y=16.-mod(position.y+t*(1.10+.38*sin(p*7.)),32.);
   transformed.x+=.8*sin(p+t*.48)+.3*cos(p*2.3+t*.91);
   transformed.z+=.5*cos(p+t*.63)+.24*sin(p*2.1+t*.45);
   `).replace('#include <logdepthbuf_vertex>','gl_PointSize=clamp(gl_PointSize,1.,7.);\n#include <logdepthbuf_vertex>');
   s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float flake=dot(gl_PointCoord-.5,gl_PointCoord-.5);
   diffuseColor.a*=1.-smoothstep(.035,.25,flake);
   if(diffuseColor.a<.02)discard;`);
  };
  material.customProgramCacheKey=()=> 'AIR astral local summit snowfall v1';
  mesh=new T.Points(geometry,material);mesh.name='AIR Astra Peak local snow flurries';mesh.frustumCulled=false;mesh.visible=false;scene.add(mesh);
 }
 function update(eye,t=0,weather='clear'){
  if(closed)return;
  const nearby=weather!=='snow'&&Number.isFinite(eye?.x)&&Number.isFinite(eye?.z)&&Number.isFinite(eye?.y)&&astraDistance(eye.x,eye.z)<R&&eye.y>=SNOW-10;
  const ground=nearby?profile.heightAt(eye.x,eye.z):-Infinity,active=nearby&&ground>=SNOW-10&&eye.y>=ground-2&&eye.y-ground<=100;
  if(active){prepare();mesh.position.set(eye.x,eye.y,eye.z);clock.value=(Number.isFinite(t)?t:0)%2400;geometry.setDrawRange(0,BUDGET[current]);mesh.visible=true;}
  else if(mesh){mesh.visible=false;geometry.setDrawRange(0,0);}
 }
 return{update,setTier(t){if(BUDGET[t])current=t;if(mesh?.visible)geometry.setDrawRange(0,BUDGET[current]);},get stats(){return{active:!!mesh?.visible,count:mesh?.visible?BUDGET[current]:0,draws:mesh?.visible?1:0};},dispose(){if(closed)return;closed=true;mesh?.removeFromParent();geometry?.dispose();material?.dispose();}};
}
export function createAstraShoulderVisual(scene,shoulder){
 const root=new T.Group();root.name='AIR Astra Peak physical 3m pedestrian trail ramp';scene.add(root);
 root.position.set(shoulder.start.x,shoulder.start.y,shoulder.start.z);
 const positions=[];
 for(const t of shoulder.triangles){
  const [a,b,c]=t,normalY=(b.z-a.z)*(c.x-a.x)-(b.x-a.x)*(c.z-a.z);
  for(const p of normalY>=0?t:[a,c,b])positions.push(p.x-root.position.x,p.y-root.position.y,p.z-root.position.z);
 }
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));geometry.computeVertexNormals();geometry.computeBoundingSphere();
 const material=new T.MeshStandardMaterial({color:'#b7ad95',roughness:.94,side:T.DoubleSide}),mesh=new T.Mesh(geometry,material);mesh.name='Astra pedestrian ramp shared surveyed triangles';mesh.receiveShadow=true;root.add(mesh);
 root.visible=false;
 return{root,update(eye){root.visible=Number.isFinite(eye?.x)&&Math.hypot(eye.x-shoulder.start.x,eye.z-shoulder.start.z)<450;},dispose(){root.removeFromParent();geometry.dispose();material.dispose();}};
}
