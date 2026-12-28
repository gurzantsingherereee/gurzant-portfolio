import * as T from 'three';
import {careerForRoom} from './career-story.js';
// Fictional room sets anchored to the public career chapters. Original
// architectural details and workspaces, not copied employer floorplans.
const schemes={
 'office-bestor':{accent:'#9e674d',fabric:'#a7a99b',desktop:'#93745a',panel:'#394b50',archive:'PRODUCT DESIGN / ARCHIVE',props:'product'},
 'office-shftx':{accent:'#587482',fabric:'#788e92',desktop:'#796d61',panel:'#31424d',archive:'CREATIVE LEADERSHIP / ROOM',props:'process'},
 'office-loveinstore':{accent:'#8c7a58',fabric:'#a9aa9b',desktop:'#967d64',panel:'#4d4f41',archive:'E-COMMERCE / WORKROOM',props:'retail'}
};
export function buildCareerOffice({type,scene,screen,label,box,cyl,mesh,textures,kit}){
 const ch=careerForRoom(type),s=schemes[type];if(!ch||!s||!kit)return false;
 const {mat,rounded,wood,metal,brass,rug,plant,sofa,table,chair,link,cylinder}=kit;
 const accent=mat(s.accent,.78),cloth=kit.textured('fabric',s.fabric,2,2),
  dark=mat('#2d3637',.56),board=mat(s.panel,.82),surface=kit.textured('wood',s.desktop,2,1),
  plastic=mat('#424848',.52),pale=mat('#c2b8a6',.89);
 // Slim plaster/wood-paneled rear reception wall with restrained lettering.
 box(0,1.87,-9.68,14.9,3.42,.08,mat('#ddd5c7'));
 for(const side of [-1,1])for(let i=0;i<10;i++)box(side*(5.25+i*.23),1.86,-9.61,.105,3.38,.10,surface);
 label(ch.place.toUpperCase(),0,3.18,-9.59,7.7,.39);
 label('ORIGINAL GAME-FICTION OFFICE',0,2.77,-9.59,4.8,.24);
 rounded(0,1.72,-9.59,4.55,1.67,.13,board,.045);
 label(s.archive,0,1.71,-9.49,4.29,.37);
 // Finer metal-framed office windows have translucent glazing. They face
 // the shared architectural shell, not a fabricated real employer outlook.
 const glass=new T.MeshStandardMaterial({color:'#abc8ca',metalness:.05,roughness:.36,transparent:true,opacity:.20,side:T.DoubleSide});
 for(const side of [-1,1]){
  for(let i=0;i<4;i++){
   const z=-7.6+i*3.25;box(side*7.68,2.07,z,.038,2.54,3.05,glass);box(side*7.64,2.07,z-1.58,.10,2.68,.075,metal);
  }
  box(side*7.64,.82,-2.74,.10,.075,13.0,metal);box(side*7.64,3.39,-2.74,.10,.075,13.0,metal);
 }
 function workstation(x,z,yaw){
  rug(x,z+.25,3.25,2.68,'#969284');
  // Desk, modesty rail and chamfered edges scaled against 1.65m camera.
  rounded(x,.755,z,2.62,.105,1.25,surface,.035,yaw);
  for(const a of [-1,1])for(const b of [-1,1])link([x+a*1.10,.72,z+b*.48],[x+a*1.10,.035,z+b*.48],.032,metal);
  box(x,.43,z-.50,2.23,.53,.075,dark);
  rounded(x,.84,z-.08,1.1,.05,.78,plastic,.025);
  box(x,1.01,z-.39,.12,.37,.115,metal);rounded(x,1.245,z-.39,1.07,.64,.09,dark,.045);
  box(x,1.245,z-.335,.99,.56,.024,mat(s.panel,.48));
  rounded(x,.83,z+.27,.72,.047,.30,plastic,.012);rounded(x+.56,.84,z+.30,.125,.06,.20,mat('#313836',.46),.022);
  rounded(x-.86,.85,z+.27,.36,.08,.29,pale,.015);box(x-.91,.90,z+.28,.03,.016,.21,brass);
  cylinder(x+.91,.84,z-.33,.14,.15,.055,metal);
  link([x+.91,.87,z-.33],[x+.91,1.25,z-.30],.019,metal);link([x+.91,1.25,z-.30],[x+.66,1.38,z-.22],.019,metal);
  cylinder(x+.66,1.36,z-.22,.13,.17,.12,metal);
  // Five-star task chair, separate real upholstered seat and back.
  rounded(x,.49,z+1.02,.61,.17,.60,cloth,.06);rounded(x,.91,z+1.29,.60,.67,.16,cloth,.07);
  for(const side of [-1,1]){link([x+side*.30,.48,z+1.05],[x+side*.30,.72,z+1.05],.023,metal);rounded(x+side*.30,.72,z+1.05,.10,.06,.46,plastic,.025)}
  cylinder(x,.28,z+1.02,.038,.048,.34,metal);
  for(let k=0;k<5;k++){const a=k*2*Math.PI/5,dx=Math.cos(a)*.32,dz=Math.sin(a)*.32;link([x,.11,z+1.02],[x+dx,.10,z+1.02+dz],.025,metal);const wheel=mesh(new T.SphereGeometry(.057,8,5),dark,x+dx,.064,z+1.02+dz);wheel.scale.y=.85}
 }
 for(const x of [-4.78,4.78])for(const z of [-4.85,-.70])workstation(x,z,0);
 // Front waiting/lounge groups stay out of the direct entrance-to-story aisle.
 for(const side of [-1,1]){sofa(side*6.12,4.08,2.6,-side*Math.PI/2,cloth);table(side*4.86,4.08,.52,.47);plant(side*7.03,5.18,.26,1)}
 // Rear display alternatives use only existing public case-study artwork or
 // deliberately generic fictional presentation props.
 if(s.props==='product'){
  const tex=textures.get('bestor');if(tex){rounded(-4.87,2.14,-9.59,3.0,2.34,.12,board,.05);screen(tex,-4.87,2.14,-9.50,2.80,2.13)}
  label('Public Bestor portfolio case',-4.87,.89,-9.48,3.0,.27);
  rounded(4.9,.55,-7.82,2.95,1.05,1.4,surface,.04);
  rounded(4.9,1.10,-7.82,3.08,.10,1.48,accent,.025);
  for(let j=0;j<3;j++){rounded(3.93+j*.96,1.34,-7.84,.68,.43,.55,plastic,.045);for(let i=0;i<3;i++)box(3.74+j*.96+i*.19,1.35,-7.55,.085,.083,.02,metal)}
 }else if(s.props==='process'){
  rounded(-4.87,2.12,-9.59,3.08,2.16,.10,board,.03);
  // Original public identity work, not a claim about a private employer wall.
  const identity=textures.get('newatoms');if(identity)screen(identity,-4.87,2.12,-9.50,2.88,1.99);
  else label('Public identity case · view from archive',-4.87,2.12,-9.48,2.82,.35);
  label('NEWATOMS / PUBLIC IDENTITY STUDY',-4.87,1.00,-9.48,2.95,.24);
 }else {
  // These are existing public portfolio case assets. The room itself does
  // not claim that the employer's actual office displays these images.
  for(const [id,x] of [['haldirams',-4.87],['everyuth',4.87]]){
   const tex=textures.get(id);if(!tex)continue;
   rounded(x,2.02,-9.59,3.18,2.12,.12,board,.05);screen(tex,x,2.02,-9.49,2.94,1.94);label('Public portfolio work',x,.84,-9.49,2.9,.26);
  }
 }
 label(ch.title.toUpperCase(),0,.74,-9.49,4.5,.30);
 plant(-6.88,-8.22,.28,1.08);plant(6.83,-8.22,.28,1.1);
 return true;
}
