import * as T from 'three';
import {careerForRoom} from './career-story.js';
// Original modular office sets: no copied real employer reception, logo, or floorplan.
const schemes={
 'office-bestor':{wall:'#ddd4c4',floor:'#76675a',accent:'#c55d3e',desk:'#95684d',display:'#263d47',light:'#ffd7ac',archive:'PRODUCT DESIGN / ARCHIVE',props:'product'},
 'office-shftx':{wall:'#aebac8',floor:'#475563',accent:'#6d91bb',desk:'#384c57',display:'#182939',light:'#a8dfff',archive:'CREATIVE LEADERSHIP / ROOM',props:'process'},
 'office-loveinstore':{wall:'#ddd2bc',floor:'#82796b',accent:'#af7954',desk:'#6b554b',display:'#292d35',light:'#f7d4a0',archive:'E-COMMERCE / WORKROOM',props:'retail'}
};
export function buildCareerOffice({type,scene,screen,label,box,cyl,mesh,textures,own}){
 const ch=careerForRoom(type),s=schemes[type];if(!ch||!s)return false;
 // Layer architectural details in front of existing shared interior shell.
 box(0,3,-9.69,15.8,5.95,.18,s.wall);box(0,-.03,-2,15.6,.12,16,s.floor);
 const metal=new T.MeshStandardMaterial({color:'#939ba0',metalness:.65,roughness:.28});
 const glass=new T.MeshStandardMaterial({color:'#709ead',metalness:.1,roughness:.18,transparent:true,opacity:.22,side:T.DoubleSide});
 const vinyl=new T.MeshStandardMaterial({color:'#252c33',roughness:.4});
 // Floor joints, raised ceiling fixtures, warm integrated architectural wash.
 for(let x=-7;x<8;x+=1.35)box(x,.04,-2,.017,.008,15,'#877e74');
 for(let z=-9;z<6;z+=1.35)box(0,.04,z,15,.008,.017,'#877e74');
 for(let x=-6;x<=6;x+=3){box(x,5.18,-3,.055,.12,12,'#3e4852');box(x,5.09,-3,.22,.08,6,new T.MeshStandardMaterial({color:s.light,emissive:s.light,emissiveIntensity:.55,roughness:.35}))}
 const key=new T.PointLight(s.light,28,14,2);key.position.set(-4,4.5,-5);scene.add(key);
 const fill=new T.PointLight('#aacbff',12,11,2);fill.position.set(4,4,-1);scene.add(fill);
 // Distinct reception sign & framed story archive.
 box(0,4.72,-9.47,12,.95,.1,s.display);label(ch.place.toUpperCase(),0,4.72,-9.38,11.5,.72);
 label('ORIGINAL GAME-FICTION OFFICE',0,3.95,-9.42,6,.52);
 box(4.35,2.62,-9.43,5.45,1.8,.1,s.display);label(s.archive,4.35,3.15,-9.29,5.1,.65);
 label('ROLE / TIMELINE ARCHIVE',4.35,2.3,-9.29,5.1,.55);
 // Glass division with frames, floor-to-ceiling windows; transparent surfaces have physical sheen.
 for(let i=0;i<3;i++){const z=-6+i*2.65;box(-7.35,2.75,z,.085,4.9,2.5,glass);box(-7.41,2.75,z+1.3,.13,5.05,.08,metal)}
 box(-7.4,5.18,-3.35,.16,.14,8,metal);box(-7.4,.35,-3.35,.16,.14,8,metal);
 function desk(x,z,shade=s.desk){
  box(x,.95,z,3.3,.17,1.6,shade);for(const dx of [-1.4,1.4])for(const dz of [-.62,.62])box(x+dx,.46,z+dz,.12,.86,.12,metal);
  box(x,.99,z-.08,1.3,.06,.78,vinyl);box(x,1.28,z-.42,.16,.55,.16,metal);
  box(x,1.69,z-.42,1.4,.84,.105,vinyl);
  box(x,1.69,z-.35,1.29,.73,.035,s.display);
  box(x,.99,z+.42,.7,.06,.32,'#29353c');box(x+.64,1.01,z+.43,.15,.09,.22,'#2e363e');
  box(x,0.69,z+1.18,.64,.15,.62,vinyl);box(x,1.14,z+1.42,.67,.77,.12,vinyl);cyl(x,.35,z+1.18,.07,.62,metal);
  for(let j=0;j<4;j++){const a=j*Math.PI*.5;const o=box(x+Math.cos(a)*.13,.14,z+1.18+Math.sin(a)*.13,.31,.09,.08,metal);o.rotation.y=-a;mesh(new T.SphereGeometry(.075,8,6),vinyl,x+Math.cos(a)*.3,.11,z+1.18+Math.sin(a)*.3)}
 }
 for(const x of [-4.75,-.75])for(const z of [-5.5,-1.4])desk(x,z);
 // Archive island at right, with desk objects designed for chapter. No authored client copy.
 box(4.35,.53,-5.2,4.5,1.04,2.15,s.desk);box(4.35,1.11,-5.2,4.6,.13,2.3,s.accent);
 for(let j=0;j<4;j++){box(2.7+j*1.1,.53,-4.07,1.03,.83,.05,s.display);box(2.7+j*1.1,.77,-4.02,.5,.08,.06,metal)}
 if(s.props==='product'){
  const tex=textures.get('bestor');if(tex){box(0,2.5,-9.38,4.65,2.3,.11,s.display);screen(tex,0,2.5,-9.24,4.45,2.1)}
  for(let j=0;j<3;j++){box(3+j*1.25,1.42,-5.2,.86,.48,.9,vinyl);for(let k=0;k<3;k++)box(2.72+j*1.25+k*.27,1.42,-4.72,.12,.12,.045,metal)}
 }else if(s.props==='process'){
  box(0,2.5,-9.37,4.7,2.3,.11,s.display);
  for(let j=0;j<3;j++){box(-1.45+j*1.45,2.6,-9.28,1.27,1.65,.12,['#e1a75d','#96b5ba','#d2c7ac'][j]);for(let k=0;k<3;k++)box(-1.45+j*1.45,2.85-k*.27,-9.19,.81,.06,.055,'#344652')}
  label('LEAD / PLAN / CREATE',0,1.21,-9.23,4.45,.55);
  for(let j=0;j<4;j++)box(3+j*.67,1.21+j*.035,-5.2,.56,.12+j*.07,.78,['#c6a36d','#8ca5a5','#b0c0cc','#ddbca2'][j])
 }else {
  box(0,2.5,-9.37,4.7,2.3,.11,s.display);label('PRODUCT / DISPLAY SYSTEMS',0,3.2,-9.22,4.45,.6);
  for(let j=0;j<4;j++){box(-1.55+j*1.05,2.44,-9.19,.84,1.12,.12,['#be7c4c','#a3b79f','#d9c69d','#d69977'][j]);box(-1.55+j*1.05,2.44,-9.08,.48,.12,.045,'#ece7d7')}
  for(let j=0;j<4;j++)box(3+j*.85,1.39,-5.2,.64,.43+j*.13,.7,['#b8865c','#d6bc91','#8e9f92','#c69a75'][j])
 }
 for(const [x,z] of [[6.5,2.7],[-6.7,-8],[6,-8]]){cyl(x,.35,z,.27,.7,'#a28c78');for(let j=0;j<5;j++){const a=j*1.257;const leaf=mesh(new T.SphereGeometry(.33,12,8),'#426c4e',x+Math.cos(a)*.32,1.15+j%2*.12,z+Math.sin(a)*.32);leaf.scale.set(.65,1.65,.65);leaf.rotation.z=Math.cos(a)*.5}}
 // Flat original relief timeline along the side of the set.
 box(-5.3,2.5,-9.36,3.6,1.9,.13,s.display);label(ch.title.toUpperCase(),-5.3,3.08,-9.19,3.4,.52);
 label('PUBLIC ROLE / CAREER STORY',-5.3,2.33,-9.19,3.3,.5);
 return true;
}
