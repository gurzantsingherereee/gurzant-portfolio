// Original small ground cover using AIR's existing botanical blade geometry.
// A single bounded instanced draw, never in Low or from aerial flight.
import * as T from 'three';
import {createGrassGeometry} from './grass-detail.js';
const BUDGETS=Object.freeze({low:{count:0,radius:0,height:0},medium:{count:280,radius:10,height:6},high:{count:620,radius:14,height:10}});
const CELL=.60;
const hash=(x,z,s)=>{let n=Math.imul(x,374761393)^Math.imul(z,668265263)^Math.imul(s,1274126177);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296};
const valid=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.z)&&Number.isFinite(p?.y);
const inOldGround=(x,z)=>Math.max(Math.abs(x),Math.abs(z))<=840;
const grassBiome=t=>['forest','grassland','mountain'].includes(t);
export function regionalGrassSites(p,{profile,nearby=[],radius=12,count=620}={}){
 if(!valid(p)||!profile||count<=0||radius<=0||inOldGround(p.x,p.z))return [];
 // One inexpensive macro classification at the eye plus individual water/road checks.
 const centre=profile.continentSample?.(p.x,p.z);if(!centre||!grassBiome(centre.biome))return [];
 const candidates=[],ci=Math.floor(p.x/CELL),cj=Math.floor(p.z/CELL),range=Math.ceil(radius/CELL),r2=radius*radius;
 for(let j=cj-range;j<=cj+range;j++)for(let i=ci-range;i<=ci+range;i++){
  const x=(i+.15+.7*hash(i,j,31))*CELL,z=(j+.15+.7*hash(i,j,61))*CELL,d=(x-p.x)**2+(z-p.z)**2;
  if(d>r2||inOldGround(x,z)||hash(i,j,21)>.78)continue;candidates.push({i,j,x,z,d});
 }
 candidates.sort((a,b)=>a.d-b.d||a.i-b.i||a.j-b.j);const out=[];
 for(const c of candidates){if(nearby.some(b=>c.x>b.minX-.15&&c.x<b.maxX+.15&&c.z>b.minZ-.15&&c.z<b.maxZ+.15)||profile.capitalDevelopmentNear?.(c.x,c.z,.42)&&!profile.capitalGrassAllowed?.(c.x,c.z)||profile.continentalRoadNear?.(c.x,c.z,.42)||profile.waterAt(c.x,c.z,.32)||profile.astraVegetationBlocked?.(c.x,c.z,.42))continue;
  const y=profile.heightAt(c.x,c.z);if(!Number.isFinite(y))continue;
  const slope=Math.max(Math.abs(profile.heightAt(c.x+.35,c.z)-y),Math.abs(profile.heightAt(c.x,c.z+.35)-y));if(slope>.30)continue;
  const h=.55+hash(c.i,c.j,41)*.85,scale=.68+hash(c.i,c.j,83)*.55,angle=hash(c.i,c.j,97)*Math.PI*2,tint=.82+hash(c.i,c.j,173)*.18;
  out.push({x:c.x,y:y+.012,z:c.z,h,scale,angle,tint});if(out.length>=count)break;
 }
 return out;
}
export function createRegionalGrass(scene,{profile,tier='low',nearObstacles=()=>[]}={}){
 const root=new T.Group();root.name='Regional close ground cover';scene.add(root);
 let mesh=null,geometry=null,material=null,clock={value:0},last=null,current=BUDGETS[tier]?tier:'low',closed=false,uploads=0,count=0;
 function make(){if(mesh)return;geometry=createGrassGeometry();material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.94,metalness:0});
  material.onBeforeCompile=shader=>{shader.uniforms.regionalGrassClock=clock;shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nuniform float regionalGrassClock;').replace('#include <begin_vertex>',`#include <begin_vertex>
  #ifdef USE_INSTANCING
   float stem=clamp(position.y/.36,0.,1.);vec3 a=instanceMatrix[3].xyz;
   transformed.x+=sin(a.x*.52+a.z*.42+regionalGrassClock*1.8)*stem*stem*.027;
   transformed.z+=cos(a.z*.73+regionalGrassClock*1.35)*stem*stem*.020;
  #endif`);};material.customProgramCacheKey=()=> 'air-regional-grass-v1';
  mesh=new T.InstancedMesh(geometry,material,BUDGETS.high.count);mesh.name='Instanced regional grass blades';mesh.castShadow=false;mesh.receiveShadow=current==='high';mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;mesh.visible=false;mesh.count=0;root.add(mesh);
 }
 function clear(){count=0;if(mesh){mesh.visible=false;mesh.count=0;}last=null;}
 function update(p,t,{heightAboveGround=Infinity}={}){
  if(closed)return;clock.value=Number.isFinite(t)?t:0;const b=BUDGETS[current];
  if(!valid(p)||!b.count||heightAboveGround>b.height||inOldGround(p.x,p.z)){clear();return;}
  if(last&&Math.hypot(p.x-last.x,p.z-last.z)<3&&t-last.t<1.35&&t>=last.t)return;
  if(last&&t-last.t<.22&&Math.hypot(p.x-last.x,p.z-last.z)<10)return;
  const near=nearObstacles(p,b.radius+2)||[],sites=regionalGrassSites(p,{profile,nearby:near,radius:b.radius,count:b.count});last={x:p.x,z:p.z,t};
  if(!sites.length){if(mesh){mesh.count=0;mesh.visible=false;}count=0;return;}make();
  const ox=Math.floor(p.x/64)*64,oz=Math.floor(p.z/64)*64,oy=Math.floor(profile.heightAt(p.x,p.z)/32)*32;root.position.set(ox,oy,oz);
  const dummy=new T.Object3D(),c=new T.Color();let n=0;
  for(const s of sites){dummy.position.set(s.x-ox,s.y-oy,s.z-oz);dummy.rotation.y=s.angle;dummy.scale.set(s.scale,s.h,s.scale);dummy.updateMatrix();mesh.setMatrixAt(n,dummy.matrix);c.setRGB(s.tint,s.tint,.85*s.tint);mesh.setColorAt(n,c);n++}
  mesh.count=count=n;mesh.visible=!!n;mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;uploads++;
 }
 return{root,update,clear,setTier(t){if(closed||!BUDGETS[t]||t===current)return;current=t;clear();if(mesh)mesh.receiveShadow=current==='high';},get stats(){return {tier:current,count,draws:count?1:0,triangles:count?count*(geometry.index.count/3):0,uploads};},dispose(){if(closed)return;closed=true;clear();root.removeFromParent();mesh?.dispose();geometry?.dispose();material?.dispose();}};
}
