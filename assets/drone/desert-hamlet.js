// Original sandstone courtyard settlement for AIR. Geometry, colour and
// material created here; no externally sourced asset, logo or population claim.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {DESERT_SITE} from './continent-zoning.js';
export const desertDistance=(x,z)=>Math.hypot(x-DESERT_SITE.x,z-DESERT_SITE.z);
const footprints=[[-8,-6,5.8,4.7,3.65], [8,-6,6.5,5.7,4.25],[-8,7,5.3,4.9,3.4],[9,7,6.7,4.5,3.85]];
const hash=(i,j)=>{const n=Math.sin(i*94.71+j*41.13)*12347.31;return n-Math.floor(n);};
const materialColors=[0xdca66e,0xbf8050,0xe5bb83,0x74533f,0x383232,0xcc7849,0x54736c,0xb8a27c];
export function planDesertHamlet(p,profile,{allow}={}){
 // A single fixed settlement, surveyed on deterministic nearby terrain. No
 // per-cell house multiplication, no changing placement when camera moves.
 if(desertDistance(p.x,p.z)>150)return null;
 const {x,z}=DESERT_SITE,items=[];
 for(let i=0;i<footprints.length;i++){
  const [dx,dz,w,d,h]=footprints[i],px=x+dx,pz=z+dz,y=profile.heightAt(px,pz),bounds={minX:px-w/2-.42,maxX:px+w/2+.42,minZ:pz-d/2-.42,maxZ:pz+d/2+.92,minY:y-.22,maxY:y+h+.54,id:'desert-house-'+i};
  if(!Number.isFinite(y)||!allow?.(bounds,'desert',items.map(q=>q.bounds)))return null;
  const slope=Math.max(...[bounds.minX,bounds.maxX].flatMap(xx=>[bounds.minZ,bounds.maxZ].map(zz=>Math.abs(profile.heightAt(xx,zz)-y))));
  if(slope>.20)return null;
  items.push({id:bounds.id,model:'DesertHouse',x:px,y,z:pz,w,d,h,variant:i,bounds});
 }
 return {id:'desert-hamlet',biome:'desert',x,z,items};
}
function shapeGeo(shape,depth){return new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:12});}
function arch(width,height){const r=width/2,y=height-r,s=new T.Shape();s.moveTo(-r,0);s.lineTo(r,0);s.lineTo(r,y);s.absarc(0,y,r,0,Math.PI,false);s.lineTo(-r,0);return s;}
function wall(w,h,d){const s=new T.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(w/2,h);s.lineTo(-w/2,h);s.closePath();return shapeGeo(s,d);}
export function buildDesertHouse(o,anchor){
 const {w,d,h,variant:v}=o;const parts=materialColors.map(()=>[]);
 function add(g,m,x=0,y=0,z=0,rx=0,ry=0,rz=0){if(g.index){let old=g;g=g.toNonIndexed();old.dispose()}g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z);parts[m].push(g);}
 const box=(m,ww,hh,dd,x,y,z)=>add(new T.BoxGeometry(ww,hh,dd),m,x,y,z);
 // Solid stepped adobe envelope with individual relief bands.
 add(wall(w,h,d),v%2,0,0,-d/2);
 box(2,w+.22,.18,d+.24,0,h-.02,0);
 box(1,w+.12,.32,d+.14,0,-.05,0);
 box(2,w,.28,.16,0,h+.23,d/2-.09);
 box(2,w,.28,.16,0,h+.23,-d/2+.09);
 box(2,.16,.28,d,-w/2+.09,h+.23,0);
 box(2,.16,.28,d,w/2-.09,h+.23,0);
 // Deep shadow arch and springline with individually projected sandstone voussoirs.
 const front=d/2+.011,entryW=.96,entryH=2.05,r=entryW/2,sy=entryH-r;
 add(shapeGeo(arch(entryW+.32,entryH+.16),.11),2,0,0,front);
 add(shapeGeo(arch(entryW,entryH),.135),4,0,0,front+.011);
 for(let i=0;i<11;i++){const a=(i+.5)*Math.PI/11,inner=r+.028,outer=r+.16;const s=new T.Shape();s.moveTo(Math.cos(a-.125)*inner,Math.sin(a-.125)*inner);s.lineTo(Math.cos(a+.125)*inner,Math.sin(a+.125)*inner);s.lineTo(Math.cos(a+.125)*outer,Math.sin(a+.125)*outer);s.lineTo(Math.cos(a-.125)*outer,Math.sin(a-.125)*outer);s.closePath();add(shapeGeo(s,.15),i%2?1:2,0,sy,front+.04);}
 for(const side of [-1,1]){
  const wx=side*w*.29,wy=1.28+v*.045;
  box(2,1.16,1.12,.16,wx,wy,front);
  box(4,.9,.86,.18,wx,wy,front+.01);
  for(let i=-2;i<=2;i++)box(6,.067,.86,.055,wx+i*.17,wy,front+.13);
  for(let i=-2;i<=2;i++)box(3,.90,.047,.05,wx,wy+i*.16,front+.16);
  box(2,1.28,.10,.25,wx,wy-.57,front+.05);
  // Small side vent grills and ornamental stone relief, both elevations.
  box(3,.065,.56,.46,side*(w/2+.035),h-.65,-d*.22);
  for(let j=0;j<4;j++)box(2,.09,.025,.46,side*(w/2+.06),h-.86+j*.12,-d*.22);
 }
 for(let i=0;i<8;i++){const sx=-w*.44+i*w*.125;box(i%2?1:2,.14,.16,.11,sx,h+.36,d/2-.04);}
 // Slatted sun shade over entrance, braces and terrace water jar.
 if(v%2===0){for(let i=0;i<11;i++)box(i%2?5:7,.12,.08,.78,-.75+i*.15,2.43,front+.36);for(const s of [-1,1]){box(3,.065,.065,.80,s*.72,2.35,front+.35);box(3,.055,.07,.45,s*.72,2.13,front+.24);}}
 else {box(1,1.70,.15,.8,0,2.42,front+.3);box(7,1.76,.055,.83,0,2.5,front+.3);}
 add(new T.LatheGeometry([new T.Vector2(.17,0),new T.Vector2(.25,.12),new T.Vector2(.23,.26),new T.Vector2(.14,.34),new T.Vector2(.17,.39)],12),5,w*.32,h+.04,-d*.24);
 // Deterministic sparse weathered sandstone relief (no expensive textures).
 for(let i=0;i<18;i++){let px=(hash(v*20+i,3)-.5)*w*.45,yy=.4+Math.abs(hash(i,v+2))*(h-.7);if(Math.abs(px)<.8||yy>1&&yy<2)continue;box(i%2?1:2,.16+Math.abs(hash(i,9))*.2,.05,.012,px,yy,front+.002);}
 const group=new T.Group();group.position.set(o.x-anchor.x,o.y,o.z-anchor.z);group.name='Original carved sandstone house '+(v+1);
 for(let i=0;i<parts.length;i++){if(!parts[i].length)continue;const g=mergeGeometries(parts[i],false);parts[i].forEach(p=>p.dispose());const mesh=new T.Mesh(g,new T.MeshStandardMaterial({color:materialColors[i],roughness:.93}));mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);}
 return group;
}
export function disposeDesertHouse(group){group.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});group.removeFromParent();}
