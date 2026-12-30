// Original procedural detail over the existing surveyed road. The base asphalt
// retains the shared Poly Haven Asphalt 01 CC0 normal/diffuse/ARM materials.
// These overlays never enter the physical road sampler or change drive grade.
import * as T from 'three';
const rnd=n=>{let x=Math.imul(n+127,0x45d9f3b);x=Math.imul(x^(x>>>16),0x45d9f3b);return ((x^(x>>>16))>>>0)/4294967295;};
const lerp=(a,b,t)=>a+(b-a)*t;
function detailTexture(gravel){const w=32,h=128,data=new Uint8Array(w*h*4);for(let z=0;z<h;z++)for(let x=0;x<w;x++){const i=(z*w+x)*4,n=rnd(i),fade=Math.sin(Math.PI*(x+.5)/w)**(gravel?.5:1.65),grain=gravel?56+Math.floor(n*80):26+Math.floor(n*24),variation=.70+.3*Math.sin(z*.048+Math.sin(z*.21)*.5);data.set([grain+(gravel?13:0),grain+(gravel?8:0),grain,Math.floor(fade*variation*(gravel?100+n*125:12+n*43))],i);}const t=new T.DataTexture(data,w,h);t.colorSpace=T.SRGBColorSpace;t.wrapS=T.ClampToEdgeWrapping;t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;}
function actualHeight(profile){const heights=new Map(),axes=new Map();function br(v,axis){const lo=Math.floor(v/280)*280,key=axis+lo;let a=axes.get(key);if(!a){a=profile.continentAxes?.(lo,lo+280,14,axis)||Array.from({length:21},(_,i)=>lo+i*14);axes.set(key,a)}let j=1;while(j<a.length-1&&v>a[j])j++;return[a[j-1],a[j]]}function at(x,z){const k=x+','+z;if(!heights.has(k))heights.set(k,profile.heightAt(x,z));return heights.get(k);}return(x,z)=>{const[a,b]=br(x,'x'),[c,d]=br(z,'z'),u=(x-a)/(b-a),v=(z-c)/(d-c);return u+v<=1?at(a,c)*(1-u-v)+at(a,d)*v+at(b,c)*u:at(b,d)*(u+v-1)+at(a,d)*(1-u)+at(b,c)*(1-v);};}
export function createNorthernRoadFinish(plan,loop){const root=new T.Group();root.name='Northern corridor asphalt wear and roadside detail';const combined=loop||plan,ground=actualHeight(combined.profile),tracks=[],gravel=[],posts=[],stones=[],solids=[];
 function point(p,o,y=.019){return{x:p.x+p.dz*o,y:p.y+y,z:p.z-p.dx*o};}
 function strip(rows,a,b,offset,width){const a0=point(a,offset-width/2),a1=point(a,offset+width/2),b0=point(b,offset-width/2),b1=point(b,offset+width/2);rows.push([a0,b0,a1,[[0,a.d/4],[0,b.d/4],[1,a.d/4]]],[a1,b0,b1,[[1,a.d/4],[0,b.d/4],[1,b.d/4]]]);}
 for(const route of [plan,loop].filter(Boolean)){
  let next=42;
  for(let i=1;i<route.sections.length;i++){
   const a=route.sections[i-1],b=route.sections[i];if(a.z> -845||b.z> -845||a.d<28||b.d>route.length-28)continue;
   // Thin bands within existing asphalt. Keep paint visible by never touching
   // the 2.70m edge stripe or 0m centreline.
   for(const off of [-2.03,-.91,.91,2.03])strip(tracks,a,b,off,.25+.065*Math.sin(a.d*.036));
   for(const off of [-2.91,2.91])strip(gravel,a,b,off,.16);
   if(a.d<next)continue;next=a.d+22;
   for(const side of [-1,1]){
    const p=point(a,side*3.9,0),r=combined.roadNear(p.x,p.z,.25);if(r||combined.profile.waterAt(p.x,p.z,.4))continue;
    // Do not place near the actual connector/loop junction or the separately
    // widened Apex approach north of the junction. Existing trees are purged
    // from the narrow road envelope; no extra forest placements are made.
    if(Math.hypot(p.x-plan.last.x,p.z-plan.last.z)<24||loop&&Math.hypot(p.x-loop.rejoin.x,p.z-loop.rejoin.z)<30||p.z<-1230&&p.x<-99)continue;
    const y=ground(p.x,p.z);if(!Number.isFinite(y))continue;posts.push({...p,y,side,yaw:Math.atan2(a.dx,a.dz)});solids.push({id:`north post ${side} ${Math.round(a.d)} ${Math.round(a.x)}`,kind:'post',minX:p.x-.13,maxX:p.x+.13,minY:y-.35,maxY:y+.90,minZ:p.z-.13,maxZ:p.z+.13});
    if(i%2===0){const s=point(a,side*5.0,0),h=ground(s.x,s.z);if(!combined.roadNear(s.x,s.z,.8)&&!combined.profile.waterAt(s.x,s.z,.6)&&Number.isFinite(h)){const size=.30+rnd(i+side)*.26;stones.push({...s,y:h-.15,size,yaw:i*.78});solids.push({id:`north rock ${side} ${Math.round(a.d)} ${Math.round(a.x)}`,kind:'rock',minX:s.x-size*.7,maxX:s.x+size*.7,minY:h-.3,maxY:h+size*.5,minZ:s.z-size*.7,maxZ:s.z+size*.7});}}
   }
  }
 }
 const mats=[],geos=[],textures=[];function overlay(rows,tex,name){if(!rows.length)return;const p=[],u=[];for(const [a,b,c,uv] of rows){const reverse=(b.z-a.z)*(c.x-a.x)-(b.x-a.x)*(c.z-a.z)<0;for(const i of reverse?[0,2,1]:[0,1,2]){const q=[a,b,c][i];p.push(q.x,q.y,q.z);u.push(...uv[i]);}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.computeVertexNormals();const m=new T.MeshStandardMaterial({map:tex,transparent:true,opacity:1,depthWrite:false,roughness:.92,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});textures.push(tex);mats.push(m);geos.push(g);const o=new T.Mesh(g,m);o.name=name;o.receiveShadow=true;root.add(o);}
 overlay(tracks,detailTexture(false),'Weathered faint wheel-path abrasion');overlay(gravel,detailTexture(true),'Worn asphalt aggregate at shoulder seams');
 function inst(rows,g,color,name,pose,metalness=0){geos.push(g);if(!rows.length)return;const m=new T.MeshStandardMaterial({color,roughness:.86,metalness});mats.push(m);const a=new T.InstancedMesh(g,m,rows.length),o=new T.Object3D();a.name=name;for(let i=0;i<rows.length;i++){o.position.set(0,0,0);o.rotation.set(0,0,0);o.scale.set(1,1,1);pose(o,rows[i]);o.updateMatrix();a.setMatrixAt(i,o.matrix);}a.instanceMatrix.needsUpdate=true;a.computeBoundingSphere();root.add(a);}
 inst(posts,new T.BoxGeometry(.13,1.04,.085),0xe3dfce,'Reflective roadside delineator posts',(o,p)=>{o.position.set(p.x,p.y+.38,p.z);o.rotation.y=p.yaw});
 inst(posts,new T.BoxGeometry(.104,.20,.091),0x42484a,'Dark delineator inset',(o,p)=>{o.position.set(p.x,p.y+.69,p.z);o.rotation.y=p.yaw});
 inst(posts,new T.BoxGeometry(.075,.12,.096),0xe5b565,'Amber retroreflector',(o,p)=>{o.position.set(p.x,p.y+.69,p.z);o.rotation.y=p.yaw},.15);
 const rg=new T.IcosahedronGeometry(1,1),rp=rg.attributes.position;for(let i=0;i<rp.count;i++){const x=rp.getX(i),y=rp.getY(i),z=rp.getZ(i),s=1+.19*Math.sin(9*x+6*y+8*z);rp.setXYZ(i,x*s,y*s,z*s);}rg.computeVertexNormals();inst(stones,rg,0x817b6e,'Angular exposed roadside rock fragments',(o,p)=>{o.position.set(p.x,p.y,p.z);o.rotation.y=p.yaw;o.scale.set(p.size,p.size*.8,p.size*.91)});
 let disposed=false;return {root,stats:{trackTriangles:tracks.length,aggregateTriangles:gravel.length,posts:posts.length,rocks:stones.length,draws:root.children.length},nearObstacles(x,z,r=12){return disposed?[]:solids.filter(b=>b.minX<=x+r&&b.maxX>=x-r&&b.minZ<=z+r&&b.maxZ>=z-r);},dispose(){if(disposed)return;disposed=true;root.removeFromParent();geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());}};
}
