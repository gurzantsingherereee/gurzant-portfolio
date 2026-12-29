// Original, procedural AIR landscape: clipped, locally streamed grass blades. No external assets.
import * as T from 'three';
import {createColliderQuery} from './spatial-colliders.js';

export const GRASS_BUDGETS=Object.freeze({low:{capacity:0,radius:0,height:0,build:0},medium:{capacity:1450,radius:12,height:8,build:1},high:{capacity:4200,radius:19,height:13,build:1}});
const CELL=6,STEPS=20,PAD=.46,CACHE_LIMIT=40;
const hash=n=>{let v=n|0;v=Math.imul(v^(v>>>16),0x45d9f3b);v=Math.imul(v^(v>>>16),0x45d9f3b);return((v^(v>>>16))>>>0)/4294967296};
const validRect=b=>b&&[b.minX,b.maxX,b.minZ,b.maxZ].every(Number.isFinite);
const contains=(b,x,z,pad=PAD)=>b.minX-pad<x&&b.maxX+pad>x&&b.minZ-pad<z&&b.maxZ+pad>z;
const segmentDistance=(x,z,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,l=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/l));return Math.hypot(x-a.x-t*dx,z-a.z-t*dz)};
function indexExtraPaths(paths){const cells=new Map();for(const {points,width} of paths)for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],margin=width+PAD;for(let cx=Math.floor((Math.min(a.x,b.x)-margin)/CELL);cx<=Math.floor((Math.max(a.x,b.x)+margin)/CELL);cx++)for(let cz=Math.floor((Math.min(a.z,b.z)-margin)/CELL);cz<=Math.floor((Math.max(a.z,b.z)+margin)/CELL);cz++){const k=cx+','+cz;let list=cells.get(k);if(!list)cells.set(k,list=[]);list.push({a,b,margin});}}return cells;}
function extraPathClear(x,z,segments){return segments.every(s=>segmentDistance(x,z,s.a,s.b)>=s.margin);}
// Conservatively use each physical segment's largest sampled width, including
// its actual sidewalk and verge clearance. The independent test checks the
// exact interpolated road profile; no nearest-road objects are allocated per blade.
function pavementPaths(graph){const result=[];for(const r of [...graph.roads,...(graph.pedestrianLinks||[])]){const points=r.path?.points||r.points||[],sw=r.kind==='walk'||r.grade?0:r.kind==='arterial'?1.85:r.kind==='local'?1.12:1.5;for(let i=1;i<points.length;i++){const w=r.widthSamples?.length===points.length?Math.max(r.widthSamples[i-1],r.widthSamples[i]):r.width||8;result.push({points:[points[i-1],points[i]],width:w/2+sw+.25});}}return result;}
// Rendered mesh, not ideal analytic ground, anchors blades to the actual triangle surface.
export function grassMeshHeight(ground,grid,x,z){
 const a=ground.geometry.attributes.position.array,nx=grid[0],nz=grid[1];
 const bound=(value,n,coord)=>{let lo=0,hi=n-1;if(value<coord(lo)||value>coord(hi))return -1;while(hi-lo>1){const mid=(lo+hi)>>1;if(coord(mid)<=value)lo=mid;else hi=mid}return lo;};
 const X=i=>a[i*3],Z=j=>a[j*nx*3+2];let ix=bound(x,nx,X),iz=bound(z,nz,Z);if(ix<0||iz<0)return null;const local=ground.userData.adaptiveHeightAt?.(x,z,ix,iz);if(Number.isFinite(local))return local;
 const u=(x-X(ix))/(X(ix+1)-X(ix)),v=(z-Z(iz))/(Z(iz+1)-Z(iz)),k=(iz*nx+ix)*3,y=a[k+1],right=a[k+4],down=a[k+nx*3+1],diag=a[k+nx*3+4];
 return u+v<=1?y+(right-y)*u+(down-y)*v:diag+(down-diag)*(1-u)+(right-diag)*(1-v);
}
export function createGrassGeometry(){
 const p=[],col=[],idx=[];const dark=new T.Color('#405126'),middle=new T.Color('#87983f'),tips=new T.Color('#b9b96e');
 for(let i=0;i<6;i++){
  const seed=i*323+4321,angle=i*2.39996,dx=Math.cos(angle),dz=Math.sin(angle),bx=dx*(.018+hash(seed+1)*.095),bz=dz*(.018+hash(seed+1)*.095),h=.18+hash(seed+2)*.20,w=.009+hash(seed+3)*.011,lean=.045+hash(seed+4)*.12;
  const b=p.length/3,color=dark.clone().lerp(middle,hash(seed+5)*.20),green=middle.clone().lerp(tips,hash(seed+6)*.27);
  for(const [t,half] of [[0,w],[.42,w*.83],[.76,w*.39]]){
   const xx=bx+dx*lean*t*t,zz=bz+dz*lean*t*t,c=color.clone().lerp(green,t);p.push(xx-dz*half,h*t,zz+dx*half,xx+dz*half,h*t,zz-dx*half);col.push(c.r,c.g,c.b,c.r,c.g,c.b);
  }
  p.push(bx+dx*lean,h,bz+dz*lean);const c=green.clone().lerp(tips,.28);col.push(c.r,c.g,c.b);idx.push(b,b+1,b+2,b+1,b+3,b+2,b+2,b+3,b+4,b+3,b+5,b+4,b+4,b+5,b+6);
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.setIndex(idx);geo.computeVertexNormals();const n=geo.attributes.normal,tmp=new T.Vector3();for(let i=0;i<n.count;i++){tmp.fromBufferAttribute(n,i);tmp.y+=.48;tmp.normalize();n.setXYZ(i,tmp.x,tmp.y,tmp.z)}return geo;
}
function grassMaterial(clock,eye,weather,radius){
 const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.93,metalness:0});
 mat.onBeforeCompile=s=>{s.uniforms.airGrassClock=clock;s.uniforms.airGrassEye=eye;s.uniforms.airGrassWeather=weather;s.uniforms.airGrassRadius=radius;
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float airGrassClock; uniform vec3 airGrassEye; uniform float airGrassWeather; uniform float airGrassRadius; varying float airGrassStem;')
   .replace('#include <begin_vertex>',`#include <begin_vertex>
    #ifdef USE_INSTANCING
     vec3 anchor=instanceMatrix[3].xyz; float stem=clamp(position.y/.38,0.0,1.0); float bend=stem*stem; airGrassStem=stem;
     float sweep=sin(anchor.x*.37+anchor.z*.18+airGrassClock*1.9)*.52+sin(anchor.z*.93-airGrassClock*3.1)*.30;
     transformed.x+=sweep*bend*(.045+.055*airGrassWeather); transformed.z+=cos(anchor.z*.32+anchor.x*.28+airGrassClock*2.25)*bend*.034;
     float fade=1.0-smoothstep(airGrassRadius-4.5,airGrassRadius,length(anchor.xz-airGrassEye.xz)); transformed*=fade;
    #endif
   `);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float airGrassWeather; varying float airGrassStem;')
   .replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=mix(1.,.86,airGrassWeather);')
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.61,airGrassWeather*.72);')
   .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
    // Thin living leaves transmit a little of the actual key light; the effect
    // disappears with its intensity at night and isn't an emissive green glow.
    #if NUM_DIR_LIGHTS > 0
     float airBack=max(0.,dot(-normal,directionalLights[0].direction));
     reflectedLight.directDiffuse+=directionalLights[0].color*diffuseColor.rgb*airBack*(.045+.11*airGrassStem);
    #endif
   `);};mat.customProgramCacheKey=()=> 'air-procedural-grass-v2';return mat;
}
/** Only static visible-surface facts from the existing city may admit a clump. */
export function createGrassLayer(scene,{graph,terrain,ground,grid,blockers=[],colliders=[],railPaths=[],accessPaths=[],parks=[],extraBlocked=()=>false,lite=false}={}){
 const root=new T.Group();root.name='AIR local living grass detail';scene.add(root);const geometry=createGrassGeometry(),clock={value:0},eye={value:new T.Vector3()},weather={value:0},radius={value:GRASS_BUDGETS.high.radius};const material=grassMaterial(clock,eye,weather,radius);
 const mesh=new T.InstancedMesh(geometry,material,GRASS_BUDGETS.high.capacity);mesh.name='Procedural grass blade clumps';mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(GRASS_BUDGETS.high.capacity*3),3).setUsage(T.DynamicDrawUsage);mesh.castShadow=false;mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.count=0;mesh.visible=false;root.add(mesh);
 const fixed=blockers.filter(validRect),staticQuery=createColliderQuery({cell:12}),dynamicQuery=createColliderQuery({cell:12});staticQuery.sync(fixed);
 const rail=railPaths.map(p=>({points:p.path?.points||p.points||p,width:4.9})),access=accessPaths.map(p=>({points:p.path?.points||p.points||p,width:1.10})),parkBounds=parks.map(p=>p.bounds||p).filter(validRect);
 const pathCells=indexExtraPaths([...pavementPaths(graph),...rail,...access]);const cache=new Map(),stats={active:0,triangles:0,chunks:0,built:0,uploads:0,enabled:false,pending:false,updates:0,lastRefreshMs:0,maxRefreshMs:0,totalRefreshMs:0};const matrixArray=mesh.instanceMatrix.array,colorArray=mesh.instanceColor.array;
 let tier=lite?'low':'high',lastX=Infinity,lastZ=Infinity,lastAt=-Infinity,lastColliderCount=-1,lastRevision=-1,pending=true,disposed=false;const bounds=graph.bounds;
 function isSafe(x,z,nearFixed,nearPaths){if(x<bounds.minX+.4||x>bounds.maxX-.4||z<bounds.minZ+.4||z>bounds.maxZ-.4||extraBlocked(x,z)||nearFixed.some(b=>contains(b,x,z)))return false;
  if(!extraPathClear(x,z,nearPaths)||terrain.waterAt(x,z,.48)||terrain.seaSigned(x,z)<3.8)return false;
  return true;
 }
 function build(cx,cz){const key=cx+','+cz,t=[],nearPaths=pathCells.get(key)||[];const x0=cx*CELL,z0=cz*CELL,nearFixed=staticQuery.rect(x0-PAD,z0-PAD,x0+CELL+PAD,z0+CELL+PAD);const inPark=(x,z)=>parkBounds.some(b=>contains(b,x,z,0));
  for(let iz=0;iz<STEPS;iz++)for(let ix=0;ix<STEPS;ix++){
   const seed=Math.imul(cx*STEPS+ix,0x27d4eb2d)^Math.imul(cz*STEPS+iz,0x85ebca6b),x=x0+(ix+.2+hash(seed+58)*.60)*CELL/STEPS,z=z0+(iz+.2+hash(seed+70)*.60)*CELL/STEPS;
   // Natural density varies continuously, leaving subtle earth between grass colonies.
   const amount=.57+.30*Math.sin(x*.32+z*.22)*Math.sin(z*.21-x*.16),park=inPark(x,z);if(hash(seed+29)>(park?.93:amount))continue;if(!isSafe(x,z,nearFixed,nearPaths))continue;
   const y=grassMeshHeight(ground,grid,x,z);if(y===null||!Number.isFinite(y))continue;
   const yaw=hash(seed+100)*Math.PI*2,scale=.66+hash(seed+76)*.60;
   t.push({x,y:y+.004,z,cos:Math.cos(yaw)*scale,sin:Math.sin(yaw)*scale,h:.65+hash(seed+89)*.50,thin:hash(seed+173),r:.78+hash(seed+325)*.22,g:.82+hash(seed+451)*.18,b:.67+hash(seed+875)*.30});
  }
  cache.set(key,t);stats.built++;return t;
 }
 function hide(){mesh.count=0;mesh.visible=false;root.visible=false;stats.active=stats.triangles=0;stats.enabled=false;stats.pending=false;}
 function refresh(view,elapsed,height){const b=GRASS_BUDGETS[tier]||GRASS_BUDGETS.low;if(!b.capacity||height>b.height){if(mesh.visible)hide();pending=true;return;}
  if(!pending&&Math.hypot(view.x-lastX,view.z-lastZ)<2.7&&colliders.length===lastColliderCount&&(colliders.revision??0)===lastRevision)return;
  if(elapsed>=lastAt&&elapsed-lastAt<.10&&Number.isFinite(lastX)&&Math.hypot(view.x-lastX,view.z-lastZ)<15)return;
  const start=performance.now();lastX=view.x;lastZ=view.z;lastAt=elapsed;lastColliderCount=colliders.length;lastRevision=colliders.revision??0;dynamicQuery.sync(colliders);
  const cx=Math.floor(view.x/CELL),cz=Math.floor(view.z/CELL),r=Math.ceil(b.radius/CELL),todo=[];for(let i=cx-r;i<=cx+r;i++)for(let j=cz-r;j<=cz+r;j++){
   const x=i*CELL,z=j*CELL,d=Math.hypot(Math.max(x-view.x,0,view.x-x-CELL),Math.max(z-view.z,0,view.z-z-CELL));if(d<b.radius)todo.push({key:i+','+j,i,j,d});
  }todo.sort((a,b)=>a.d-b.d||a.i-b.i||a.j-b.j);if(todo.length>CACHE_LIMIT)todo.length=CACHE_LIMIT;let builds=0;pending=false;
  for(const c of todo){if(!cache.has(c.key)){if(builds>=b.build){pending=true;continue}build(c.i,c.j);builds++}}
  // Nearest chunk budget fills first; no density or memory growth as the player travels.
  let count=0;const tierscale=tier==='medium'?.83:1;const radius2=b.radius*b.radius;
  outer:for(const c of todo){const rows=cache.get(c.key);if(!rows)continue;const x0=c.i*CELL,z0=c.j*CELL,obstacles=dynamicQuery.rect(x0-PAD,z0-PAD,x0+CELL+PAD,z0+CELL+PAD);
   for(const p of rows){if((p.x-view.x)**2+(p.z-view.z)**2>radius2||obstacles.some(q=>contains(q,p.x,p.z)&&((q.minY??-100)<p.y+.65)))continue;
    if(tier==='medium'&&p.thin<.33)continue;
    // Cached, packed Y-rotation/scale/translation and RGB; direct copies avoid
    // per-refresh quaternion, matrix and hash work for every occupied slot.
    const o=count*16,k=count*3;matrixArray[o]=p.cos;matrixArray[o+1]=0;matrixArray[o+2]=-p.sin;matrixArray[o+3]=0;matrixArray[o+4]=0;matrixArray[o+5]=p.h*tierscale;matrixArray[o+6]=0;matrixArray[o+7]=0;matrixArray[o+8]=p.sin;matrixArray[o+9]=0;matrixArray[o+10]=p.cos;matrixArray[o+11]=0;matrixArray[o+12]=p.x;matrixArray[o+13]=p.y;matrixArray[o+14]=p.z;matrixArray[o+15]=1;colorArray[k]=p.r;colorArray[k+1]=p.g;colorArray[k+2]=p.b;if(++count>=b.capacity)break outer;
   }
  }
  const keep=new Set(todo.map(c=>c.key));for(const k of cache.keys())if(cache.size>CACHE_LIMIT&&!keep.has(k))cache.delete(k);
  mesh.count=count;mesh.visible=count>0;root.visible=true;stats.active=count;stats.triangles=count*geometry.index.count/3;stats.enabled=true;stats.pending=pending;stats.chunks=cache.size;stats.updates++;if(count){mesh.instanceMatrix.clearUpdateRanges();mesh.instanceMatrix.addUpdateRange(0,count*16);mesh.instanceColor.clearUpdateRanges();mesh.instanceColor.addUpdateRange(0,count*3);mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;stats.uploads++;}
  const ms=performance.now()-start;stats.lastRefreshMs=ms;stats.maxRefreshMs=Math.max(stats.maxRefreshMs,ms);stats.totalRefreshMs+=ms;
 }
 return{root,mesh,stats,get tier(){return tier},update(view,elapsed,height){if(disposed)return;clock.value=elapsed;eye.value.set(view.x,view.y,view.z);refresh(view,elapsed,height)},setWeather(value){weather.value=value==='rain'?1:0},setTier(value){if(value===tier||!GRASS_BUDGETS[value])return;tier=value;radius.value=GRASS_BUDGETS[tier].radius;mesh.receiveShadow=tier==='high';pending=true;lastAt=-Infinity;if(tier==='low')hide()},dispose(){disposed=true;cache.clear();root.removeFromParent();mesh.dispose();geometry.dispose();material.dispose()}};
}
