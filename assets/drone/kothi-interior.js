// Original fictional Punjabi kothi. A playable interpretation, not a survey of
// Gurzant's real home or a claim about the personal furniture or family rooms.
import * as T from 'three';
import {makeGoldie} from './npc-characters.js';
export const KOTHI_ROOMS=Object.freeze([
 {id:'living',name:'Living room',x:0,z:3.1},
 {id:'kitchen',name:'Kitchen / dining',x:-2.95,z:-1.85},
 {id:'studio',name:'Independent creative studio',x:2.95,z:-1.85},
 {id:'bedroom',name:'Bedroom',x:-2.95,z:-6.75},
 {id:'guest',name:'Guest bedroom',x:2.95,z:-6.75}
]);
export const KOTHI_DOORS=Object.freeze([
 {room:'kitchen',x:-1.5,z:-2.05,w:1.9},{room:'studio',x:1.5,z:-2.05,w:1.9},
 {room:'bedroom',x:-1.5,z:-6.75,w:1.9},{room:'guest',x:1.5,z:-6.75,w:1.9}
]);
export function buildKothi({scene,box,cyl,mesh,label,screen,workScreen,projects,logo,portraitTexture}){
 const plaster='#f4e5cc',wood='#87553e',deep='#633e2d',gold='#b99651',cream='#d9c4a4',green='#55705a',teal='#456965';
 const wallH=3.28,wallY=wallH/2;
 const wall=(x,z,w,d)=>box(x,wallY,z,w,wallH,d,plaster);
 const wallZ=(x,a,b)=>{if(b>a)wall(x,(a+b)/2,.19,b-a)};
 const wallX=(z,a,b)=>{if(b>a)wall((a+b)/2,z,b-a,.19)};
 // Deliberately shared floor coordinates with a 2.8m central gallery hall.
 const floor=(x,z,w,d,c)=>box(x,.009,z,w,.018,d,c);
 floor(0,2.98,15.6,6.2,'#d5bfa1');
 floor(-4.55,-2.02,5.8,4.52,'#c4c4ae');floor(4.55,-2.02,5.8,4.52,'#c8b49a');
 floor(-4.55,-7.14,5.8,4.75,'#c9ac87');floor(4.55,-7.14,5.8,4.75,'#c6b197');
 floor(0,-4.65,2.75,10.2,'#e2d4b9');
 // Partition walls don't cross the hall or the 1.9m door openings.
 for(const side of [-1,1]){
  const x=side*1.5;
  wallX(.36,side<0?-7.79:1.5,side<0?-1.5:7.79);
  wallX(-4.49,side<0?-7.79:1.5,side<0?-1.5:7.79);
  wallZ(x,-9.83,-7.70);wallZ(x,-5.80,-3.00);wallZ(x,-1.10,.36);
  for(const doorZ of [-6.75,-2.05]){
   box(x,3.04,doorZ,.19,.48,1.90,plaster);
   for(const dz of [-.98,.98])box(x,1.02,doorZ+dz,.28,2.04,.12,deep);
   const arch=mesh(new T.TorusGeometry(.94,.085,6,26,Math.PI),wood,x,2.02,doorZ);arch.rotation.y=Math.PI/2;
   box(x,3.03,doorZ,.27,.05,1.85,gold);
  }
 }
 // Ceiling and perimeter: warm limewashed plaster with restrained wood trim.
 box(0,3.40,-2,15.8,.12,16.6,'#f5ead8');
 for(const z of [-9.7,-4.49,.36])for(const side of [-1,1])box(side*4.6,.095,z,6.3,.19,.11,deep);
 for(const side of [-1,1])box(side*7.7,.095,-1.7,.10,.19,16,deep);
 // True central hall sightline. Decorative runners have original geometric textile motifs.
 function rug(x,z,w,d,c='#8c5147'){
  box(x,.032,z,w,.024,d,c);for(const dx of [-w*.43,w*.43])box(x+dx,.048,z,.07,.012,d*.9,gold);
  for(const dz of [-d*.43,d*.43])box(x,.048,z+dz,w*.90,.012,.07,gold);
  for(let i=0;i<5;i++){const o=box(x,.052,z-d*.32+i*d*.16,.19,.014,.19,cream);o.rotation.y=Math.PI/4;}
 }
 rug(0,-4.65,1.74,9.0,'#9b5249');rug(-4.1,3.0,4.0,3.0,'#7d4840');
 const roomLight=(x,z)=>{cyl(x,3.04,z,.16,.12,gold);cyl(x,2.90,z,.24,.13,'#ead09a');};
 for(const [x,z] of [[-4.8,3.7],[4.8,3.7],[-4.55,-2.15],[4.55,-2.15],[-4.55,-7.0],[4.55,-7.0],[0,-5.2]])roomLight(x,z);
 // Living room / entry, clear 2.8m centre route from the street door.
 const sofa=(x,z,w,d)=>{box(x,.34,z,w,.55,d,teal);box(x,.70,z-d*.36,w,.56,.22,teal);for(const dx of [-w*.43,w*.43])box(x+dx,.57,z,.22,.58,d,teal);for(let i=0;i<3;i++){const k=x+(i-1)*w*.25;box(k,.64,z+.06,w*.22,.17,d*.58,i===1?'#c79a63':'#e4caa3')}};
 sofa(-4.7,4.8,4.05,1.3);sofa(-4.7,1.36,3.8,1.15);
 box(-4.65,.50,3.02,2.10,.16,1.06,wood);for(const a of [-1,1])for(const b of [-1,1])box(-4.65+a*.89,.23,3.02+b*.42,.12,.44,.12,deep);
 box(-4.6,.64,3.0,.55,.04,.35,'#ded1b1');
 // Display cabinet / actual portrait, framed work; no claimed photographs of rooms.
 box(5.6,.65,1.1,3.3,1.3,.66,deep);box(5.6,1.36,1.1,3.45,.11,.75,wood);
 box(5.6,2.17,.65,2.64,1.48,.10,'#2a3332');label('LIVING / ORIGINAL HOME CONCEPT',5.6,2.95,.73,3.5,.26);
 if(portraitTexture){const f=screen(portraitTexture,6.9,2.05,4.5,1.28,1.65);f.rotation.y=-Math.PI/2}
 const portraitLabel=label('GURZANT SINGH',6.88,1.07,4.5,1.55,.29);portraitLabel.rotation.y=-Math.PI/2;
 const entrySign=label('AIR / PUNJABI KOTHI · FICTIONAL HOME',0,2.85,.42,3.0,.30);entrySign.position.z=.48;
 // A single static Goldie likeness in the home scene, not another outdoor-moving
 // companion. The city scene is not rendered while inside. Clone its material so
 // disposing the room cannot dispose the live outdoor character's shared material.
 const dog=makeGoldie({stationary:true});dog.position.set(5.4,0,4.4);dog.rotation.y=-.7;dog.userData.character.animate(0,0);dog.name='Goldie · illustrative home figure';scene.add(dog);dog.userData.collisionBounds={minX:5.10,maxX:5.70,minY:0,maxY:.68,minZ:3.86,maxZ:4.94};
 rug(5.4,4.4,1.4,1.7,'#aa7454');const gl=label('GOLDIE · original stylised likeness',7.35,1.35,4.4,1.72,.23);gl.rotation.y=-Math.PI/2;
 // Kitchen with U-shaped cabinetry, actual sink, stove and fridge geometry.
 box(-6.96,.46,-2.05,1.20,.92,3.75,green);box(-6.96,.96,-2.05,1.30,.12,3.84,'#c5b08f');
 for(let z=-3.55;z<=-.55;z+=.6){box(-6.345,.48,z,.065,.75,.49,'#819777');box(-6.292,.59,z,.06,.045,.28,gold);}
 box(-6.99,1.04,-1.82,.77,.055,.72,'#818e8c');box(-7.0,1.09,-1.82,.59,.035,.55,'#a7b3af');const faucet=mesh(new T.TorusGeometry(.17,.027,5,12,Math.PI),'#839594',-7.38,1.27,-1.82);faucet.rotation.y=Math.PI/2;
 box(-6.97,1.05,-3.25,.74,.045,.91,'#313b39');for(const dz of [-.22,.22])for(const dx of [-.18,.18])cyl(-6.97+dx,1.08,-3.25+dz,.095,.032,'#a4a8a0');
 box(-7.10,2.10,-2.08,.62,.86,2.7,cream);box(-6.76,2.10,-2.08,.06,.74,2.6,green);
 box(-5.18,.99,-.24,1.02,1.98,.91,'#d9dfd7');box(-4.63,1.27,-.24,.09,1.25,.83,'#b9c6c0');box(-4.54,1.30,.07,.06,.44,.055,deep);
 // compact dining table near rear wall, with a clear entry aisle.
 box(-4.50,.77,-3.26,1.72,.13,1.05,wood);for(const a of [-1,1])for(const b of [-1,1])box(-4.50+a*.72,.35,-3.26+b*.42,.10,.69,.10,deep);
 for(const dx of [-.74,.74]){box(-4.50+dx,.46,-3.95,.55,.1,.48,cream);box(-4.50+dx,.68,-4.18,.55,.35,.09,wood);}
 label('KITCHEN / DINING',-4.43,2.64,-4.38,2.6,.29);
 // Independent studio. All displayed portfolio work is selected from the real catalog.
 const by=id=>projects.find(p=>p.id===id);
 box(6.75,.80,-2.04,1.23,.15,2.90,wood);for(const z of [-3.23,-.87])box(6.75,.39,z,1.12,.72,.11,deep);
 const monitor=box(6.64,1.25,-2.33,.11,.73,1.25,'#262f31');const mid=workScreen(by('haldirams-motion'),6.566,1.25,-2.33,1.10,.61);if(mid)mid.rotation.y=-Math.PI/2;
 box(6.25,.93,-1.88,.30,.07,.75,'#d5d6cc');box(6.94,.99,-1.05,.34,.24,.46,'#2c3332');box(6.92,1.14,-1.02,.13,.26,.23,'#222829');cyl(6.75,1.09,-.80,.13,.23,'#444b48');
 box(5.35,.47,-2.10,.55,.13,.59,'#67726c');box(5.14,.76,-2.10,.12,.66,.60,'#536260');cyl(5.35,.24,-2.10,.075,.44,'#55564b');
 for(const [i,id] of ['khoob','bestor','newatoms'].entries()){const x=3.4+i*1.68;box(x,1.78,-4.34,1.52,1.30,.09,deep);workScreen(by(id),x,1.78,-4.27,1.39,1.17,{motion:id==='bestor'});}
 label('CREATIVE STUDIO / REAL PORTFOLIO WORK',4.70,2.75,-4.35,4.35,.32);
 box(7.0,.76,-3.83,1.15,1.52,.72,deep);for(let i=0;i<3;i++)box(6.96,.22+i*.46,-3.83,1.2,.05,.78,wood);
 const award=label('Bestor · Employee of the Month',7.12,2.0,-3.76,1.60,.24);award.rotation.y=-Math.PI/2;
 // Two separately accessible bedrooms, no personal family claims or invented residents.
 function bedroom(side,name,c){
  const x=side*5.65,z=-7.65;box(x,.27,z,2.35,.43,2.80,deep);box(x,.54,z,2.45,.25,2.80,cream);box(x,.69,z+.32,2.42,.13,2.04,c);box(x,.99,-9.18,2.43,1.15,.18,wood);
  for(const dx of [-.55,.55])box(x+dx,.78,-8.56,.83,.18,.53,'#ebd9b4');
  for(const a of [-1,1]){box(x+a*1.60,.49,-8.70,.62,.95,.57,deep);cyl(x+a*1.60,1.03,-8.70,.09,.16,gold);cyl(x+a*1.60,1.23,-8.70,.20,.30,'#f5d8a5');}
  box(side*7.06,1.25,-5.50,.97,2.5,1.54,wood);for(const dz of [-.36,.36]){box(side*6.54,1.25,-5.50+dz,.055,2.36,.69,deep);box(side*6.49,1.29,-5.50+dz,.045,.32,.045,gold);}
  rug(side*3.53,-7.92,1.1,2.30,'#82514b');
  label(name,x,2.55,-9.69,3.3,.33);
 }
 bedroom(-1,'BEDROOM / ILLUSTRATIVE','#658070');bedroom(1,'GUEST BEDROOM / ILLUSTRATIVE','#bd785e');return {dispose:()=>dog.userData.character.dispose(),update:t=>dog.userData.character.animate(t,0),greet:()=>dog.userData.character.greet?.()};
}
