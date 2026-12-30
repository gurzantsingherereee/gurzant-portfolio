// Small original pebble and sedge details on the actual dry lake bank. They
// are ground-cover geometry, not solid blockers and not fake water or coast.
import * as T from 'three';import {WOODLAND_SWIM_SITE as site} from './regional-swim-site.js';
const LIMIT={low:{rock:48,reeds:28},medium:{rock:78,reeds:48},high:{rock:108,reeds:64}},fract=x=>x-Math.floor(x),h=(x,z,k)=>fract(Math.sin(x*127.1+z*311.7+k*78.7)*43758.5453);
function pebble(){const g=new T.IcosahedronGeometry(.5,1),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=.85+.22*h(x,z,4);p.setXYZ(i,x*r,y*.69*r,z*r)}p.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();return g;}
function sedge(){const P=[],C=[];for(let i=0;i<7;i++){const a=i*2.39996,x=Math.cos(a),z=Math.sin(a),l=.28+.22*h(i,5,3),r=.09+.13*h(i,5,4),w=.024+h(i,5,5)*.014,col=new T.Color('#687746').lerp(new T.Color('#8c9b5a'),h(i,5,6));const pts=[[-z*w,0,x*w],[z*w,0,-x*w],[x*r*.38-z*w*.72,l*.55,z*r*.38+x*w*.72],[x*r*.38+z*w*.72,l*.55,z*r*.38-x*w*.72],[x*r,l,z*r]];for(const k of [0,1,2,1,3,2,2,3,4]){P.push(...pts[k]);C.push(col.r,col.g,col.b);}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.computeVertexNormals();g.computeBoundingSphere();return g;}
export function createWoodlandShoreDetail(parent){let root=null,rocks=null,reeds=null,last='',ox=0,oz=0,stats={rocks:0,reeds:0,draws:0,triangles:0};const object=new T.Object3D(),color=new T.Color();
 function mount(){root=new T.Group();root.name='Great Woodland Lake surveyed near shore pebbles and sedges';root.position.set(site.x-ox,0,site.z-oz);parent.add(root);rocks=new T.InstancedMesh(pebble(),new T.MeshStandardMaterial({roughness:.97}),LIMIT.high.rock);reeds=new T.InstancedMesh(sedge(),new T.MeshStandardMaterial({roughness:.98,vertexColors:true,side:T.DoubleSide}),LIMIT.high.reeds);for(const [mesh,n] of [[rocks,'Woodland original shoreline pebbles'],[reeds,'Woodland original shoreline sedges']]){mesh.name=n;mesh.count=0;mesh.visible=false;mesh.frustumCulled=false;root.add(mesh);}}
 function hide(){if(root)root.visible=false;last='';stats={rocks:0,reeds:0,draws:0,triangles:0};}
 function update(p,profile,tier,l1){if(Math.abs(p.x-site.x)>780||Math.abs(p.z-site.z)>920){if(root?.visible)hide();return;}const ground=profile.continentSample(p.x,p.z);if(ground.woodlandSite!=='woodland-lake-bank'||p.y-ground.height>22||ground.distance>60||ground.distance< -55){hide();return;}
  if(!root)mount();root.visible=true;const key=[tier,Math.floor(p.x/6),Math.floor(p.z/6),ox,oz].join(':');if(last===key)return;last=key;const quota=LIMIT[tier]||LIMIT.low,rows=[],R=38,step=2.2;
  for(let iz=Math.floor((p.z-R)/step);iz<=Math.floor((p.z+R)/step);iz++)for(let ix=Math.floor((p.x-R)/step);ix<=Math.floor((p.x+R)/step);ix++){
   const x=(ix+.13+h(ix,iz,2)*.74)*step,z=(iz+.13+h(ix,iz,4)*.74)*step,d=Math.hypot(x-p.x,z-p.z);if(d>R||Math.hypot(x-site.x,z-site.z)<3.4||!l1(x,z))continue;
   const s=profile.continentSample(x,z);if(s.woodlandSite!=='woodland-lake-bank'||s.distance<.6||s.distance>18||profile.waterAt(x,z,.48)||profile.capitalDevelopmentNear?.(x,z,.8)||profile.continentalRoadNear?.(x,z,.8)||profile.roadAt?.(x,z,{radius:.8}))continue;
   const seed=h(ix,iz,5);rows.push({x,z,y:profile.heightAt(x,z),d,seed,yaw:h(ix,iz,6)*Math.PI*2,isSedge:s.distance<8&&seed>.48,scale:.15+seed*.24});
  }rows.sort((a,b)=>a.d-b.d);let rn=0,sn=0;for(const s of rows){const sedge=s.isSedge,m=sedge?reeds:rocks;if(sedge?sn>=quota.reeds:rn>=quota.rock)continue;const i=sedge?sn++:rn++,sc=sedge?.72+s.seed*.66:s.scale;
   object.position.set(s.x-site.x,s.y+(sedge?.012:.035),s.z-site.z);object.rotation.set(sedge?0:(s.seed-.5)*.24,s.yaw,0);object.scale.set(sc,sedge?sc:sc*.54,sc*(sedge?1:.73));object.updateMatrix();m.setMatrixAt(i,object.matrix);if(!sedge){color.set('#828a80').lerp(new T.Color('#b2a38a'),s.seed);m.setColorAt(i,color);}}
  for(const [m,n] of [[rocks,rn],[reeds,sn]]){m.count=n;m.visible=n>0;m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;}
  stats={rocks:rn,reeds:sn,draws:(rn>0?1:0)+(sn>0?1:0),triangles:rn*rocks.geometry.attributes.position.count/3+sn*reeds.geometry.attributes.position.count/3};
 }
 return{update,hide,setOrigin(x,z){ox=x;oz=z;if(root)root.position.set(site.x-ox,0,site.z-oz);last='';},get stats(){return stats},dispose(){hide();if(!root)return;root.removeFromParent();for(const m of [rocks,reeds]){m.geometry.dispose();m.material.dispose();m.dispose()}root=null;}};
}
