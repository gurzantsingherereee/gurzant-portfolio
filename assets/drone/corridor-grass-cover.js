// Original mid-distance verge cover. One draw, bounded deterministic clusters
// of broad bent blades, no collisions/shadows and zero allocations in Low.
import * as T from 'three';
import {corridorMeadowWeight,corridorTileFloor} from './corridor-meadow.js';
const B={low:0,medium:420,high:800};
function h(x,z,k){let n=Math.imul(x,0x45d9f3b)^Math.imul(z,0x27d4eb2d)^k;n=Math.imul(n^(n>>>16),0x45d9f3b);return((n^(n>>>16))>>>0)/4294967296}
function blades(){const pos=[],color=[],indices=[],a=new T.Color('#4b6329'),b=new T.Color('#a0a768');
 for(let i=0;i<9;i++){const angle=i*2.39996,dx=Math.cos(angle),dz=Math.sin(angle),l=.30+h(i,2,3)*.30,w=.028+h(i,4,6)*.028,r=.14+h(i,9,4)*.19,lean=.22+h(i,1,7)*.25,k=pos.length/3,col=a.clone().lerp(b,h(i,8,4)*.5),tip=col.clone().lerp(b,.65);
 for(const [x,y,z,c] of [[dx*r-dz*w,0,dz*r+dx*w,col],[dx*r+dz*w,0,dz*r-dx*w,col],[dx*(r+lean*.32)-dz*w*.62,l*.6,dz*(r+lean*.32)+dx*w*.62,tip],[dx*(r+lean*.32)+dz*w*.62,l*.6,dz*(r+lean*.32)-dx*w*.62,tip],[dx*(r+lean),l,dz*(r+lean),tip]]){pos.push(x,y,z);color.push(c.r,c.g,c.b);}
 indices.push(k,k+1,k+2,k+1,k+3,k+2,k+2,k+3,k+4);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(color,3));g.setIndex(indices);g.computeVertexNormals();return g;}
export function createCorridorGrassCover(root){let mesh=null,signature='',stats={active:0,draws:0,triangles:0},ox=0,oz=0;const dummy=new T.Object3D(),c=new T.Color();
 function hide(){if(mesh){mesh.visible=false;mesh.count=0;}signature='';stats={active:0,draws:0,triangles:0};}
 function update(tiles,p,profile,tier){const q=B[tier]||0,R=tier==='high'?70:52;if(!q||corridorMeadowWeight(p.x,p.z)<.54){if(mesh?.visible)hide();return;}const ground=profile.heightAt(p.x,p.z),alt=(p.y??ground)-ground;if(alt>32){if(mesh?.visible)hide();return;}
 // Invalidate only if the local L1 tiles were replaced, not because a
 // distant streaming tile built. Keeps uploads off ordinary render frames.
 const local=[];for(let z=Math.floor((p.z-R)/280);z<=Math.floor((p.z+R)/280);z++)for(let x=Math.floor((p.x-R)/280);x<=Math.floor((p.x+R)/280);x++){const t=tiles.get(x+':'+z);local.push(t?.lod===1?t.root.uuid:'-');}
 const key=[tier,Math.floor(p.x/8),Math.floor(p.z/8),ox,oz,...local].join(':');if(signature===key)return;signature=key;
 if(!mesh){mesh=new T.InstancedMesh(blades(),new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1}),B.high);mesh.name='Corridor dry verge grass clumps';mesh.castShadow=false;mesh.receiveShadow=false;mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(mesh);}
 const step=2.4,candidates=[];
 for(let j=Math.floor((p.z-R)/step);j<=Math.floor((p.z+R)/step);j++)for(let i=Math.floor((p.x-R)/step);i<=Math.floor((p.x+R)/step);i++){
  const x=(i+.13+h(i,j,77)*.74)*step,z=(j+.13+h(i,j,79)*.74)*step,d=Math.hypot(x-p.x,z-p.z),group=.5+.5*Math.sin(x*.19+Math.sin(z*.11)*2.8)*Math.cos(z*.16+Math.sin(x*.06)*3.3);if(d>R||h(i,j,8)>.20+.65*group)continue;
  candidates.push({i,j,x,z,d});
 }
 // Near-first yields stable dense patches, not a randomly empty near verge.
 candidates.sort((a,b)=>a.d-b.d);let n=0;for(const s of candidates){
  const {x,z,i,j}=s,tile=tiles.get(Math.floor(x/280)+':'+Math.floor(z/280));
  if(!tile||tile.lod!==1||profile.capitalDevelopmentNear?.(x,z,3)||profile.continentalRoadNear?.(x,z,2.5)||profile.roadAt?.(x,z,{radius:1.8})||profile.waterAt(x,z,1.8))continue;
  const y=corridorTileFloor(tile,x,z);if(!Number.isFinite(y))continue;
  const sample=profile.continentSample(x,z);if(sample.distance<2||!['forest','grassland','urban','farmland'].includes(sample.biome))continue;
  const yx=corridorTileFloor(tile,x+.6,z),yz=corridorTileFloor(tile,x,z+.6);if(!Number.isFinite(yx)||!Number.isFinite(yz)||Math.max(Math.abs(yx-y),Math.abs(yz-y))>.24)continue;
  const size=.75+h(i,j,18)*.65;dummy.position.set(x-ox,y+.006,z-oz);dummy.rotation.y=h(i,j,87)*Math.PI*2;dummy.scale.set(size,1+h(i,j,13)*.65,size);dummy.updateMatrix();mesh.setMatrixAt(n,dummy.matrix);const t=.80+h(i,j,65)*.20;c.setRGB(t,.94+.06*t,.72+.28*t);mesh.setColorAt(n,c);if(++n>=q)break;
 }
 mesh.position.set(0,0,0);mesh.count=n;mesh.visible=n>0;mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;stats={active:n,draws:n?1:0,triangles:n*27};}
 return{update,hide,setOrigin(x,z){if(mesh){mesh.position.x+=ox-x;mesh.position.z+=oz-z;}ox=x;oz=z;signature='';},get stats(){return stats;},dispose(){hide();if(mesh){mesh.removeFromParent();mesh.geometry.dispose();mesh.material.dispose();mesh.dispose();mesh=null;}}};
}
