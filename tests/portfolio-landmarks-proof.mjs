// Original source art aspect, four cardinal approach directions, no footprint growth,
// and no accidental ownership of shared campaign media. Run from repository root.
import assert from 'node:assert/strict';
import * as T from 'three';
import {createPortfolioLandmark} from '../assets/drone/portfolio-landmarks.js';
import {mediaAspect} from '../assets/drone/campaign-media.js';
globalThis.document={createElement(){return{getContext(){return{fillRect(){},fillText(){},measureText(){return{width:100}}}}}}};
const specs=[['khoob','Khoob',3.7,21.1],['nat-habit','Nat Habit',1.12,3.55],['everyuth','Everyuth',1.12,3.55],['28-black','28 BLACK',4.4,18.425],['newatoms','NEWATOMS',4.4,18.425]];
let tris=0,draws=0;const parent=new T.Group();
for(const [id,name,r,h] of specs){
 const item={id,name},texture=new T.CanvasTexture({width:512,height:512});texture.colorSpace=T.SRGBColorSpace;let disposed=false;texture.addEventListener('dispose',()=>disposed=true);
 const l=createPortfolioLandmark(parent,{item,texture,x:0,z:0,r,h});parent.updateMatrixWorld(true);
 assert.equal(l.artwork.material.map,texture);assert.equal(l.artwork.material.toneMapped,false);assert(Math.abs(l.art.w/l.art.h-mediaAspect(id))<1e-8);
 const parts=l.parts;assert.equal(parts.length,5);draws+=parts.length;
 for(const p of parts){const pos=p.geometry.attributes.position;for(let i=0;i<pos.count;i++){assert(Math.hypot(pos.getX(i),pos.getZ(i))<=r*1.025,id+' envelope');assert(pos.getY(i)>=-.001&&pos.getY(i)<=h+r*.015,id+' vertical envelope');}tris+=(p.geometry.index?.count||pos.count)/3;}
 // At four cardinal directions and each artwork quadrant, the nearest intersection is
 // always the original art surface, not trim or body; no reverse-facing UV or stretch.
 for(let q=0;q<4;q++){const a=q*Math.PI/2,n=new T.Vector3(Math.sin(a),0,Math.cos(a)),right=new T.Vector3(Math.cos(a),0,-Math.sin(a));for(const u of [-.4,0,.4])for(const v of [-.4,0,.4]){
  const aim=new T.Vector3(0,h*.48+v*l.art.h,0).addScaledVector(right,u*l.art.w).addScaledVector(n,r*.798),eye=aim.clone().addScaledVector(n,r*4);
  const hits=new T.Raycaster(eye,n.clone().negate()).intersectObjects(parts);assert(hits[0]?.object===l.artwork,id+' approach '+q);
 }}
 const uv=l.artwork.geometry.attributes.uv;const crop=()=>{const us=[],vs=[];for(let i=0;i<uv.count;i++){us.push(uv.getX(i));vs.push(uv.getY(i));}return[Math.max(...us)-Math.min(...us),Math.max(...vs)-Math.min(...vs)]};
 const a=mediaAspect(id);assert(Math.abs(crop()[0]-Math.min(1,a))<1e-6);assert(Math.abs(crop()[1]-Math.min(1,1/a))<1e-6);
 const native=new T.Texture({width:1600,height:900});l.setArt(native);assert.deepEqual(crop(),[1,1]);assert.equal(l.artwork.material.map,native);
 l.dispose();assert(!disposed,'shared source texture must not be disposed');assert.equal(l.root.parent,null);
}
assert(draws<=25&&tris<=2200, 'landmark geometry budget');
console.log(JSON.stringify({projects:specs.length,quadrantRays:5*4*9,draws,triangles:tris,textureBytes:5*512*256*4},null,2));
