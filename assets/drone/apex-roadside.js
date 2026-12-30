// Original road engineering kit, derived from the existing surveyed road.
// Nothing modifies the driveable road, lane graph, speed envelopes or terrain.
import * as T from 'three';
const lerp=(a,b,t)=>a+(b-a)*t;
export function createApexRoadside(plan){
 const root=new T.Group();root.name='Apex mountain approach roadside infrastructure';
 const spans=[],posts=[],reflectors=[],stones=[],signs=[],solids=[];
 const at=d=>{const i=Math.floor(d/5),a=plan.sections[i],b=plan.sections[i+1];return lerp(a.y,b.y,(d-a.d)/5)};
 const heights=new Map(),axes=new Map(),tile=280,step=14;
 function interval(v,axis){const lo=Math.floor(v/tile)*tile,key=axis+lo;let a=axes.get(key);if(!a){a=plan.profile.continentAxes?.(lo,lo+tile,step,axis)||Array.from({length:21},(_,i)=>lo+i*step);axes.set(key,a)}let j=1;while(j<a.length-1&&v>a[j])j++;return[a[j-1],a[j]];}
 function vertex(x,z){const k=x+','+z;if(!heights.has(k))heights.set(k,plan.profile.heightAt(x,z));return heights.get(k);}
 // Ground objects against the actual Low tier triangular terrain grid, with
 // buried bases deep enough for minor grid refinements on other graphics tiers.
 const height=(x,z)=>{const[a,b]=interval(x,'x'),[c,d]=interval(z,'z'),u=(x-a)/(b-a),v=(z-c)/(d-c);return u+v<=1?vertex(a,c)*(1-u-v)+vertex(a,d)*v+vertex(b,c)*u:vertex(b,d)*(u+v-1)+vertex(a,d)*(1-u)+vertex(b,c)*(1-v)};
 // Start beyond the widening junction, stop at an open verge beyond the first
 // kilometre. Rails never protrude into asphalt and leave the old junction free.
 for(const side of [-1,1]){
  const x=plan.x+side*10.72;
  for(let d=135;d<=1235;d+=5){
   const z=plan.z0-d,y=at(d),floor=Math.min(y-.25,height(x,z))-.12;
   posts.push({x,y:(floor+y+.66)/2,z,h:y+.66-floor});
   if(d%25===10)reflectors.push({x:x-side*.14,y:y+.64,z});
   if(d<1235){const y2=at(d+5),z2=z-5;
    spans.push({x,y:(y+y2)/2+.62,z:(z+z2)/2,slope:Math.atan2(y2-y,5),length:Math.hypot(y2-y,5)+.03});
    solids.push({id:`apex rail ${side} ${d}`,kind:'guardrail',minX:x-.22,maxX:x+.22,minY:Math.min(y,y2)-.1,maxY:Math.max(y,y2)+.88,minZ:z2,maxZ:z});
   }
   // Low roadside riprap, varying weathered rock sizes; no new road obstacles.
   if(d%20===15){const xx=plan.x+side*(14.0+Math.sin(d*.19)*1.5),zz=z+1,ground=height(xx,zz);if(Number.isFinite(ground)&&!plan.profile.waterAt(xx,zz,.5)){const r=.52+.4*(.5+.5*Math.sin(d*.31));stones.push({x:xx,y:ground-.22,z:zz,r,angle:d*.61});solids.push({id:`apex roadside rock ${side} ${d}`,kind:'rock',minX:xx-r*.75,maxX:xx+r*.75,minY:ground-.3,maxY:ground+r*.49,minZ:zz-r*.65,maxZ:zz+r*.65});}}
  }
 }
 // Marker assemblies face incoming traffic. Surface character from red/white
 // chevrons and distance panels is legible at speed without text textures.
 for(const d of [135,385,635,885,1135])for(const side of [-1,1]){
  const x=plan.x+side*13.2,z=plan.z0-d,y=height(x,z);if(!Number.isFinite(y)||plan.profile.waterAt(x,z,.5))continue;
  signs.push({x,y,z,side});solids.push({id:`apex marker ${side} ${d}`,kind:'post',minX:x-.15,maxX:x+.15,minY:y-.3,maxY:y+2.1,minZ:z-.15,maxZ:z+.15});
 }
 const materials=[],geometries=[];
 const mat=(color,roughness,metalness=0)=>{const m=new T.MeshStandardMaterial({color,roughness,metalness});materials.push(m);return m;};
 const steel=mat(0xaca8a0,.53,.65),dark=mat(0x66605a,.83,.3),reflect=mat(0xe9c26e,.32,.12),rock=mat(0x807564,.95),white=mat(0xe2dfcd,.72),ruby=mat(0xa5492e,.58);
 function mesh(data,g,m,name,pose){geometries.push(g);if(!data.length)return;const a=new T.InstancedMesh(g,m,data.length),o=new T.Object3D();a.name=name;for(let i=0;i<data.length;i++){o.position.set(0,0,0);o.rotation.set(0,0,0);o.scale.set(1,1,1);pose(o,data[i]);o.updateMatrix();a.setMatrixAt(i,o.matrix);}a.instanceMatrix.needsUpdate=true;a.computeBoundingSphere();root.add(a);}
 // Corrugated W-beam cross-section (not a solid featureless block).
 const shape=new T.Shape();shape.moveTo(-.11,-.17);shape.lineTo(.025,-.12);shape.lineTo(-.04,0);shape.lineTo(.025,.12);shape.lineTo(-.11,.17);shape.lineTo(-.14,.15);shape.lineTo(-.005,.10);shape.lineTo(-.07,0);shape.lineTo(-.005,-.10);shape.lineTo(-.14,-.15);shape.closePath();
 const beam=new T.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false,steps:1});beam.translate(0,0,-.5);
 mesh(spans,beam,steel,'Corrugated galvanised W-beam roadside guardrails',(o,p)=>{o.position.set(p.x,p.y,p.z);o.rotation.x=p.slope;o.scale.z=p.length;});
 mesh(posts,new T.BoxGeometry(.13,1,.13),dark,'Driven steel guardrail posts',(o,p)=>{o.position.set(p.x,p.y,p.z);o.scale.y=p.h;});
 mesh(reflectors,new T.BoxGeometry(.07,.1,.19),reflect,'Amber road reflectors',(o,p)=>o.position.set(p.x,p.y,p.z));
 const rg=new T.IcosahedronGeometry(1,1),pos=rg.attributes.position;for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),s=1+.16*Math.sin(x*14+y*9+z*11);pos.setXYZ(i,x*s,y*s,z*s)}rg.computeVertexNormals();
 mesh(stones,rg,rock,'Weathered roadside riprap',(o,p)=>{o.position.set(p.x,p.y,p.z);o.rotation.y=p.angle;o.scale.set(p.r,p.r*.75,p.r*.83);});
 mesh(signs,new T.CylinderGeometry(.06,.08,2.6,7),dark,'Route marker posts',(o,p)=>o.position.set(p.x,p.y+.98,p.z));
 mesh(signs,new T.BoxGeometry(.6,.72,.055),white,'Reflective verge marker plates',(o,p)=>o.position.set(p.x,p.y+2.05,p.z));
 mesh(signs,new T.BoxGeometry(.48,.115,.06),ruby,'Red stripe on road markers',(o,p)=>o.position.set(p.x,p.y+2.23,p.z-p.side*.032));
 let disposed=false;
 return{root,stats:{railLength:spans.length*5,posts:posts.length,reflectors:reflectors.length,rocks:stones.length,markers:signs.length,draws:root.children.length,solids:solids.length},nearObstacles(x,z,r=12){return disposed?[]:solids.filter(b=>b.minX<=x+r&&b.maxX>=x-r&&b.minZ<=z+r&&b.maxZ>=z-r);},dispose(){if(disposed)return;disposed=true;root.removeFromParent();geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());}};
}
