// Original sandstone courtyard settlement for AIR. Geometry, colour and
// material created here; no externally sourced asset, logo or population claim.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createSandstoneMaps,meterProjectUV} from './desert-visuals.js';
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
export function buildDesertHouse(o,anchor,maps=null){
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
 // Distinct rooflines inside the original conservative AABB. The taller
 // two houses have a stepped parapet and cornice; the low dwellings are
 // flat roofed with coping and gabled stone crown.
 const rim=d/2-.09;
 if(v===0||v===3){
  const roof=new T.Shape();roof.moveTo(-w*.43,0);roof.lineTo(w*.43,0);roof.lineTo(w*.43,.12);roof.lineTo(w*.28,.12);roof.lineTo(w*.28,.25);roof.lineTo(w*.135,.25);roof.lineTo(w*.135,.43);roof.lineTo(-w*.135,.43);roof.lineTo(-w*.135,.25);roof.lineTo(-w*.28,.25);roof.lineTo(-w*.28,.12);roof.lineTo(-w*.43,.12);roof.closePath();
  add(shapeGeo(roof,.14),2,0,h+.06,rim-.07);
 }else if(v===1){
  for(let i=0;i<8;i++)box(2,.32,.38,.22,-w*.42+i*w*.12,h+.20,rim);
 }else{
  for(let k=0;k<5;k++)box(1,w*(.7-k*.09),.065,.23,0,h+.09+k*.07,rim);
 }
 // Wider overhangs and repeated carved cornice make the original facade
 // believable at walking distance without changing its collision envelope.
 box(2,w+.22,.10,.27,0,h-.35,d/2+.025);
 box(1,w+.1,.08,.12,0,h-.48,d/2+.025);
 for(const side of [-1,1])for(let j=0;j<5;j++){
  box(2,.18,.095,.17,side*(w/2-.08),h-.70-j*.35,d/2+.02);
  box(2,.17,.095,.19,side*(w/2-.015),h-.70-j*.35,-d/2+.08);
 }
 // Deep shadow arch and springline with individually projected sandstone voussoirs.
 const front=d/2+.011,entryW=.96,entryH=2.05,r=entryW/2,sy=entryH-r;
 add(shapeGeo(arch(entryW+.32,entryH+.16),.11),2,0,0,front);
 add(shapeGeo(arch(entryW,entryH),.135),4,0,0,front+.011);
 for(let i=0;i<11;i++){const a=(i+.5)*Math.PI/11,inner=r+.028,outer=r+.16;const s=new T.Shape();s.moveTo(Math.cos(a-.125)*inner,Math.sin(a-.125)*inner);s.lineTo(Math.cos(a+.125)*inner,Math.sin(a+.125)*inner);s.lineTo(Math.cos(a+.125)*outer,Math.sin(a+.125)*outer);s.lineTo(Math.cos(a-.125)*outer,Math.sin(a-.125)*outer);s.closePath();add(shapeGeo(s,.15),i%2?1:2,0,sy,front+.04);}
 // An actual carved wooden door behind the arch relief, with frame
 // grooves, hardware and varying colour; not a fake black opening.
 const doorMaterial=v===2?6:3;
 for(let k=0;k<5;k++){const x=-.36+k*.18,hh=sy+Math.sqrt(Math.max(0,r*r-x*x))-.035;box(doorMaterial,.164,hh-.06,.038,x,hh/2,front+.153);}
 for(const yy of [.38,1.04])box(1,.87,.07,.07,0,yy,front+.176);
 add(new T.TorusGeometry(.048,.012,6,14),2,.27,1.15,front+.204);
 for(const xx of [-.53,.53])box(2,.12,1.43,.17,xx,.735,front+.08);
 // Deep carved upper-storey stonework and small jharokha terraces make the
 // four original stable houses individually recognisable. Every projection
 // stays inside the original measured solid envelope.
 if(v===1||v===3){const Y=h-.94;for(const X of [-w*.26,w*.26]){
  box(2,1.38,.14,.48,X,Y-.58,front+.20);add(shapeGeo(arch(1.02,1.17),.14),2,X,Y-.54,front+.03);add(shapeGeo(arch(.79,.91),.15),4,X,Y-.43,front+.13);
  for(let k=-2;k<=2;k++)box(3,.045,.71,.065,X+k*.14,Y-.04,front+.29);for(let k=0;k<4;k++)box(6,.76,.038,.065,X,Y-.30+k*.19,front+.29);
  box(2,1.31,.12,.70,X,Y-.48,front+.31);for(let j=0;j<7;j++)box(3,.05,.42,.06,X-.53+j*.177,Y-.22,front+.64);box(1,1.22,.065,.09,X,Y-.02,front+.64);
 }}else{for(const X of [-w*.31,w*.31]){const Y=h-.71;add(shapeGeo(arch(.64,.70),.08),2,X,Y-.47,front+.015);add(shapeGeo(arch(.44,.45),.09),4,X,Y-.39,front+.07);for(let j=-1;j<=1;j++)box(3,.045,.34,.065,X+j*.13,Y-.2,front+.19);}}
 for(let j=0;j<10;j++)box(j%2?1:2,.15,.12,.25,-w*.43+j*w*.096,h-.16,front+.055);
 // Distinct street shade/canvas treatments: light ochre on one dwelling,
 // teal timber on another, deeper braced pergolas on the remaining pair.
 if(v===1||v===2){
  for(let i=0;i<10;i++)box(i%2?7:5,.15,.035,.73,-.675+i*.15,2.46,front+.355);
  box(3,1.57,.10,.07,0,2.40,front+.69);
  for(const xx of [-.70,.70])box(3,.065,.75,.065,xx,2.12,front+.66);
 }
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
  if(v!==0){const sideZ=(v===1?-.16:.19)*d;box(2,.15,.97,1.03,side*(w/2+.034),1.76,sideZ);box(3,.16,.78,.8,side*(w/2+.054),1.76,sideZ);for(let k=0;k<5;k++)box(v===2?6:3,.04,.085,.77,side*(w/2+.15),1.44+k*.16,sideZ);box(2,.23,.10,1.11,side*(w/2+.07),1.24,sideZ);}
 }
 for(let i=0;i<8;i++){const sx=-w*.44+i*w*.125;box(i%2?1:2,.14,.16,.11,sx,h+.36,d/2-.04);}
 // Slatted sun shade over entrance, braces and terrace water jar.
 if(v===0||v===3){for(let i=0;i<11;i++)box(i%2?5:7,.12,.08,.78,-.75+i*.15,2.43,front+.36);for(const s of [-1,1]){box(3,.065,.065,.80,s*.72,2.35,front+.35);box(3,.055,.07,.45,s*.72,2.13,front+.24);}}
 
 add(new T.LatheGeometry([new T.Vector2(.17,0),new T.Vector2(.25,.12),new T.Vector2(.23,.26),new T.Vector2(.14,.34),new T.Vector2(.17,.39)],12),5,w*.32,h+.04,-d*.24);
 // Deterministic sparse weathered sandstone relief (no expensive textures).
 for(let i=0;i<18;i++){let px=(hash(v*20+i,3)-.5)*w*.45,yy=.4+Math.abs(hash(i,v+2))*(h-.7);if(Math.abs(px)<.8||yy>1&&yy<2)continue;box(i%2?1:2,.16+Math.abs(hash(i,9))*.2,.05,.012,px,yy,front+.002);}
 const group=new T.Group();group.position.set(o.x-anchor.x,o.y,o.z-anchor.z);group.name='Original carved sandstone house '+(v+1);
 for(let i=0;i<parts.length;i++){if(!parts[i].length)continue;const g=mergeGeometries(parts[i],false);parts[i].forEach(p=>p.dispose());const stone=i<3;const mat=new T.MeshStandardMaterial({color:materialColors[i],roughness:.93});if(stone&&maps){meterProjectUV(g);mat.map=maps.map;mat.normalMap=maps.normal;mat.normalScale.set(.52,.52);mat.aoMap=maps.arm;mat.roughnessMap=maps.arm;mat.aoMapIntensity=.47;}const mesh=new T.Mesh(g,mat);mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);}
 return group;
}
export function disposeDesertHouse(group){group.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});group.removeFromParent();}
