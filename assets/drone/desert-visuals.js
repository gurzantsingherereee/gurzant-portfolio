// Original material and dry scrub generated deterministically from code.
// No external image, asset download, or extra rendering pass.
import * as T from 'three';
import {DESERT_SITE} from './continent-zoning.js';
const SIZE=256,TAU=Math.PI*2,fract=x=>x-Math.floor(x),hash=(a,b,s=0)=>fract(Math.sin(a*127.1+b*311.7+s*43.3)*43758.5453123);
const clamp=n=>Math.min(255,Math.max(0,n));
const smooth=v=>v*v*(3-2*v);
const mod=(a,n)=>((a%n)+n)%n;
function noise(x,y,n,seed){x*=n;y*=n;let a=Math.floor(x),b=Math.floor(y),u=smooth(fract(x)),v=smooth(fract(y)),h=(i,j)=>hash(mod(i,n),mod(j,n),seed),lerp=(p,q,t)=>p+(q-p)*t;return lerp(lerp(h(a,b),h(a+1,b),u),lerp(h(a,b+1),h(a+1,b+1),u),v)}
export function sandstonePixels(){
 const n=SIZE,base=new Uint8Array(n*n*4),normal=new Uint8Array(n*n*4),arm=new Uint8Array(n*n*4),height=new Float32Array(n*n);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const u=x/n,v=y/n,k=y*n+x,i=k*4;
  const weather=noise(u,v,5,17),micro=noise(u,v,40,29),grain=hash(x,y,7),strata=noise(u,v,12,3),jitter=(noise(u,v,16,43)-.5)*.025;
  const course=Math.floor((v+jitter)*8),jointY=Math.abs(fract((v+jitter)*8)-.5),jointX=Math.abs(fract((u+(course%2)*.125+jitter)*4)-.5);
  const blocks=hash(mod(Math.floor((u+(course%2)*.125+jitter)*4),4),mod(course,8),91);
  const relief=Math.min(1,Math.min(jointY*18,jointX*13)),mortar=1-relief,pock=Math.pow(1-micro,5);
  const lum=205+29*(weather-.5)+27*(blocks-.5)+18*(strata-.5)+16*(grain-.5)-42*mortar;
  base[i]=clamp(lum+8);base[i+1]=clamp(lum+1);base[i+2]=clamp(lum-9);base[i+3]=255;
  height[k]=relief*.18+.035*strata+.02*micro-.08*pock;
  arm[i]=clamp(238-72*mortar-12*pock);arm[i+1]=clamp(217+20*weather+10*mortar);arm[i+2]=0;arm[i+3]=255;
 }
 const at=(x,y)=>height[mod(y,n)*n+mod(x,n)];
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=(y*n+x)*4,dx=2.8*(at(x+1,y)-at(x-1,y)),dy=2.8*(at(x,y+1)-at(x,y-1)),l=Math.hypot(dx,dy,1);normal[i]=127.5*(1-dx/l);normal[i+1]=127.5*(1-dy/l);normal[i+2]=127.5*(1+1/l);normal[i+3]=255;}
 return {base,normal,arm};
}
export function createSandstoneMaps(lite=false){
 const maps=sandstonePixels(),make=(data,srgb,label)=>{const t=new T.DataTexture(data,SIZE,SIZE,T.RGBAFormat);t.name=label;t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=2;t.needsUpdate=true;return t;};
 const map=make(maps.base,true,'AIR weathered sandstone albedo'),normal=lite?null:make(maps.normal,false,'AIR sandstone normal'),arm=lite?null:make(maps.arm,false,'AIR sandstone AO roughness');
 return {map,normal,arm,dispose(){map.dispose();normal?.dispose();arm?.dispose()}};
}
export function meterProjectUV(g,scale=2.0){
 const p=g.attributes.position,n=g.attributes.normal,uv=new Float32Array(p.count*2);
 for(let i=0;i<p.count;i++){const x=Math.abs(n.getX(i)),y=Math.abs(n.getY(i)),z=Math.abs(n.getZ(i));let a,b;if(y>x&&y>z){a=p.getX(i);b=p.getZ(i)}else if(x>z){a=p.getZ(i);b=p.getY(i)}else{a=p.getX(i);b=p.getY(i)}uv[i*2]=a/scale;uv[i*2+1]=b/scale;}
 g.setAttribute('uv',new T.BufferAttribute(uv,2));
}
// Low scrub and gravel outside the established paths and buildings. Plants
// are small flexible ground cover, not an invisible rigid obstacle.
export function buildDesertScrub(profile,anchor,lite=false,occupied=[]){
 const group=new T.Group();group.name='Sandstone canyon dry scrub and talus detail';
 const p0=DESERT_SITE,plantRows=[],gravelRows=[];
 for(let j=-18;j<=18;j++)for(let i=-18;i<=18;i++){
  const x=p0.x+i*6+hash(i,j,1)*4,z=p0.z+j*6+hash(i,j,2)*4,u=x-p0.x,v=z-p0.z;
  if(Math.abs(u)<21||Math.abs(v)<21||Math.hypot(u,v)>110||hash(i,j,4)>.66||profile.waterAt(x,z,.5)||profile.continentalRoadNear?.(x,z,1))continue;
  if(occupied.some(b=>x>=b.minX-.5&&x<=b.maxX+.5&&z>=b.minZ-.5&&z<=b.maxZ+.5))continue;
  let y=profile.heightAt(x,z);if(!Number.isFinite(y)||Math.abs(profile.heightAt(x+.5,z)-y)>.22||Math.abs(profile.heightAt(x,z+.5)-y)>.22)continue;
  const row={x:x-anchor.x,y,z:z-anchor.z,scale:.57+.43*hash(i,j,11),a:hash(i,j,9)*TAU};
  (hash(i,j,8)>.44?plantRows:gravelRows).push(row);
 }
 // Extra sparse plants shoulder the marked approach, but the actual
 // walk/driving centre stays open and every existing house is untouched.
 for(let j=-20;j<=20;j++)for(const side of [-1,1]){
  const v=j*3.8+hash(j,side,65)*2;
  if(Math.abs(v)<17)continue;
  const u=side*(5.8+hash(j,side,21)*4.5),x=p0.x+u,z=p0.z+v;
  if(profile.waterAt(x,z,.4)||profile.continentalRoadNear?.(x,z,1))continue;
  if(occupied.some(b=>x>=b.minX-.5&&x<=b.maxX+.5&&z>=b.minZ-.5&&z<=b.maxZ+.5))continue;
  const y=profile.heightAt(x,z);if(!Number.isFinite(y))continue;
  plantRows.unshift({x:x-anchor.x,y,z:z-anchor.z,scale:.8+.35*hash(j,side,31),a:hash(j,side,45)*TAU});
 }
 // Ground-hugging dusty tread strip, not a raised roadway or different
 // physical surface. Narrow worn wheel ruts follow exact sampled height.
 const vp=[],vc=[],tint=new T.Color(0xbb8e61),edge=new T.Color(0xd7ac73),dark=new T.Color(0x99734f);
 const bands=[-3.9,-3.1,-1.15,-.94,-.67,0,.67,.94,1.15,3.1,3.9];
 const row=(z,index)=>{const a=z-p0.z;return p0.x+Math.sin(a*.047)*Math.min(1.35,Math.max(0,(Math.abs(a)-20)*.03))+bands[index]};
 const colorAt=(index,z)=>{const rut=index===3||index===7,outer=index===0||index===10,base=(rut?dark:outer?edge:tint).clone();return base.multiplyScalar(.94+.10*hash(index,Math.floor(z),77));};
 for(let z=p0.z-92;z<p0.z+92;z+=1){for(let k=0;k<bands.length-1;k++){
  const points=[[row(z,k),z,k],[row(z+1,k),z+1,k],[row(z,k+1),z,k+1],[row(z+1,k+1),z+1,k+1]];
  if(points.some(([x,zz])=>!Number.isFinite(profile.heightAt(x,zz))||profile.waterAt(x,zz,.08)))continue;
  for(const i of [0,1,2,2,1,3]){const [x,zz,j]=points[i],c=colorAt(j,zz);vp.push(x-anchor.x,profile.heightAt(x,zz)+.032,zz-anchor.z);const falloff=Math.max(0,Math.min(1,(92-Math.abs(zz-p0.z))/17)),rut=j===3||j===7,edge=j===0||j===10,a=(rut?.40:edge?0:.065)*falloff*(.72+.28*hash(j,Math.floor(zz),13));vc.push(c.r,c.g,c.b,a);}
 }}
 const track=new T.BufferGeometry();track.setAttribute('position',new T.Float32BufferAttribute(vp,3));track.setAttribute('color',new T.Float32BufferAttribute(vc,4));track.computeVertexNormals();
 const tm=new T.Mesh(track,new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide,transparent:true,depthWrite:false}));tm.name='Dry worn approach tracks (same sand traction)';tm.receiveShadow=true;group.add(tm);
 // Create a leaf/branch geometry with soft nested clumps rather than grass
 // cards: tapering grass blades and angular sage leaves in true 3D.
 const pos=[],color=[],olive=new T.Color(0x7b8353),dry=new T.Color(0xb59b66);
 for(let k=0;k<22;k++){
  const a=k*2.399963,r=.08+.15*hash(k,3),h=.19+.39*hash(k,6),x=Math.sin(a)*r,z=Math.cos(a)*r,dx=Math.cos(a)*.014,dz=Math.sin(a)*.014;
  pos.push(-dx,0,-dz,dx,0,dz,x,h,z);let c=olive.clone().lerp(dry,hash(k,0));for(let q=0;q<3;q++)color.push(c.r,c.g,c.b);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(color,3));g.computeVertexNormals();
 const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1}),rGeo=new T.IcosahedronGeometry(.12,0),rMat=new T.MeshStandardMaterial({color:0xb88b67,roughness:1});
 const add=(geo,mat,rows,cap,rock)=>{rows=rows.slice(0,cap);const batch=new T.InstancedMesh(geo,mat,rows.length),o=new T.Object3D();batch.name=rock?'Scattered low gravel':'Low arid grass and sage clumps';for(let i=0;i<rows.length;i++){const q=rows[i];o.position.set(q.x,q.y+(rock?.035:0),q.z);o.rotation.y=q.a;o.scale.set(q.scale*(rock?1.15:1),q.scale*(rock?.45:1),q.scale);o.updateMatrix();batch.setMatrixAt(i,o.matrix);}batch.computeBoundingSphere();batch.castShadow=false;batch.receiveShadow=true;group.add(batch);};
 add(g,material,plantRows,lite?90:160,false);add(rGeo,rMat,gravelRows,lite?100:160,true);
 return group;
}
export function disposeScrub(group){group.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();if(o.isInstancedMesh)o.dispose()}});group.removeFromParent();}
