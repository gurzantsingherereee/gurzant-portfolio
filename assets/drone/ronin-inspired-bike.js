// Original stylised retro roadster inspired by Gurzant's provided motorcycle
// photograph and public TVS Ronin specifications; no copied CAD, branding,
// registration plate, or texture. 2.04 m long, 0.805 m wide approx.
// Reference: https://www.tvsmotor.com/tvs-ronin/features
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const colors={tyre:'#242629',metal:'#858c8d',chrome:'#a7a9a5',gold:'#bd9c54',tank:'#87857a',red:'#cc4835',black:'#202427',light:'#f6eac6',tail:'#bd392e',seat:'#353839',screen:'#313c40',bag:'#394139'};
function material(c){return new T.MeshStandardMaterial({color:colors[c],roughness:c==='tank'?.37:c==='chrome'?.33:.75,metalness:['tank','chrome','metal','gold'].includes(c)?.45:0,emissive:c==='light'?'#8b764e':c==='tail'?'#672221':'#000',emissiveIntensity:c==='light'?.5:c==='tail'?.35:0})}
export function makePersonalBike(lite=true){
 const body=new T.Group();body.name='Original roadster inspired by Gurzant’s Ronin';const surfaces=new Map(),mats=new Map();
 const mat=c=>{if(!mats.has(c))mats.set(c,material(c));return mats.get(c)};
 function collect(geo,c,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0){
  const g=geo.index?geo.toNonIndexed():geo;if(g!==geo)geo.dispose();g.scale(sx,sy,sz);g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z);
  if(!surfaces.has(c))surfaces.set(c,[]);surfaces.get(c).push(g);
 }
 const ball=(c,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0)=>collect(new T.SphereGeometry(1,12,8),c,x,y,z,sx,sy,sz,rx,ry,rz);
 const tube=(c,a,b,r)=>{const va=new T.Vector3(...a),vb=new T.Vector3(...b),v=vb.clone().sub(va),g=new T.CylinderGeometry(r,r,v.length(),8);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()));const p=va.lerp(vb,.5);collect(g,c,p.x,p.y,p.z)};
 const box=(c,x,y,z,w,h,d)=>collect(new T.BoxGeometry(w,h,d),c,x,y,z);
 const wheelbase=1.36,r=.302,wheels=[];
 for(const z of [-wheelbase/2,wheelbase/2]){
  const pivot=new T.Group();pivot.position.set(0,r,z);body.add(pivot);
  const tyre=new T.Mesh(new T.TorusGeometry(.247,.055,8,24),mat('tyre'));tyre.rotation.y=Math.PI/2;tyre.scale.z=1.18;pivot.add(tyre);
  const hub=new T.Mesh(new T.CylinderGeometry(.063,.063,.125,12),mat('chrome'));hub.rotation.z=Math.PI/2;pivot.add(hub);
  const rim=new T.Mesh(new T.TorusGeometry(.206,.017,5,20),mat('metal'));rim.rotation.y=Math.PI/2;pivot.add(rim);
  const spoke=new T.InstancedMesh(new T.CylinderGeometry(.009,.009,.34,5),mat('metal'),8);
  const o=new T.Object3D();for(let i=0;i<8;i++){const theta=i*Math.PI/4;o.position.set(0,Math.sin(theta)*.10,Math.cos(theta)*.10);o.rotation.x=Math.PI/2-theta;o.updateMatrix();spoke.setMatrixAt(i,o.matrix)}pivot.add(spoke);wheels.push(pivot);
 }
 // Sculpted tank and user reference's contrasting stripe.
 ball('tank',0,.81,-.19,.212,.22,.345,.07);ball('tank',0,.88,-.11,.192,.16,.27);
 for(const side of [-1,1])ball('red',side*.192,.82,-.095,.024,.176,.054,0,0,-side*.12);
 ball('chrome',0,1.012,-.2,.058,.012,.058);
 ball('seat',0,.815,.33,.195,.058,.36);
 ball('black',0,.845,.68,.16,.035,.17);
 // Rear touring bag and carrier (derived from the owner's supplied photo).
 ball('bag',0,.965,.54,.22,.16,.27);tube('gold',[-.17,1.05,.35],[-.17,.91,.76],.018);tube('gold',[.17,1.05,.35],[.17,.91,.76],.018);
 for(const x of [-.13,.13]){
  tube('black',[x,.61,-.39],[x,.34,.59],.027);tube('black',[x,.71,.22],[x,.37,-.17],.027);tube('black',[x,.63,.42],[x,.34,.66],.032);
  tube('gold',[x,.32,-.68],[x,.96,-.48],.026);tube('metal',[x,.32,-.68],[x,.63,-.59],.034);
  tube('chrome',[x,.40,.02],[x,.30,.80],.035);
 }
 ball('black',0,.45,-.02,.156,.21,.25);ball('metal',0,.53,.03,.165,.12,.16);
 for(let i=0;i<5;i++)box('metal',0,.54+i*.032,.02,.31,.012,.26);
 // Rounded fenders, front black flyscreen, T-style headlamp interpretation.
 ball('black',0,.59,-.68,.125,.045,.275);ball('black',0,.59,.68,.136,.055,.26);
 ball('screen',0,1.01,-.60,.173,.175,.073,-.19);ball('light',0,.87,-.70,.105,.09,.035);
 box('black',0,.88,-.735,.027,.15,.014);box('black',0,.92,-.735,.18,.02,.014);
 ball('tail',0,.76,.92,.105,.041,.018);
 for(const side of [-1,1]){
  tube('chrome',[0,.99,-.42],[side*.39,1.05,-.45],.015);
  tube('black',[side*.27,1.05,-.45],[side*.402,1.05,-.45],.028);
  tube('metal',[side*.29,1.07,-.46],[side*.39,1.23,-.44],.010);
  ball('screen',side*.39,1.235,-.44,.074,.035,.033,.05);
 }
 for(const [c,gs] of surfaces){const g=mergeGeometries(gs);gs.forEach(x=>x.dispose());if(g){const mesh=new T.Mesh(g,mat(c));mesh.castShadow=!lite;mesh.receiveShadow=!lite;body.add(mesh)}}
 body.userData.wheels=wheels;return body;
}
