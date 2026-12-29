// Original fictional Punjabi kothi. A playable interpretation, not a survey of
// Gurzant's real home or a claim about the personal furniture or family rooms.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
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
 const plaster='#e6dbc7',wood='#825437',deep='#563b2a',gold='#af935a',cream='#dfceb4',green='#536b57',teal='#446761';
 const ownTextures=[],woodTrim='#977653',stone='#e4d7bd',linen='#ebe5d7',ink='#252b2b';
 // Reusable softened volumes at furniture scale, not a boxy proxy silhouette.
 // The existing house batching merges these by material after capturing each
 // individual collision volume. Generated textures are original and local.
 const round=(x,y,z,w,h,d,c,r=.045)=>mesh(new RoundedBoxGeometry(w,h,d,2,Math.min(r,w*.27,h*.27,d*.27)),c,x,y,z);
 const seed=(i)=>{const n=Math.sin(i*711.19+12.91)*43758.5453;return n-Math.floor(n)};
 function surface(color,kind,repeatX=1,repeatY=1){
  const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d');
  ctx.fillStyle=color;ctx.fillRect(0,0,256,256);
  const noise=kind==='timber'?980:kind==='cloth'?1150:1400;
  for(let i=0;i<noise;i++){const x=seed(4*i)*256,y=seed(4*i+1)*256,a=.028+seed(i*4+2)*.10;ctx.fillStyle=seed(i*4+3)>.52?'rgba(68,38,20,'+a+')':'rgba(255,250,223,'+a+')';ctx.fillRect(x,y,kind==='timber'?1.2:1+seed(i)*4,kind==='timber'?12+seed(i+8)*110:kind==='cloth'?1.2:1+seed(i+8)*4);}
  if(kind==='ceramic'){
   ctx.fillStyle='rgba(92,71,48,.16)';ctx.fillRect(0,0,2,256);ctx.fillRect(0,0,256,2);
   ctx.fillStyle='rgba(255,255,255,.28)';ctx.fillRect(3,3,250,1);ctx.fillRect(3,3,1,250);
  }else if(kind==='stone'){
   for(let n=0;n<9;n++){const a=seed(n*8)*256,width=1+seed(n*8+1)*2.8;ctx.fillStyle='rgba(130,100,73,.07)';for(let k=0;k<90;k++)ctx.fillRect(k*2.85,(a+k*.64+Math.sin(k*.13+n)*7)%256,3.1,width)}
   ctx.fillStyle='rgba(115,93,62,.18)';ctx.fillRect(0,0,2,256);ctx.fillRect(0,0,256,2);
  }else if(kind==='timber'){
   ctx.fillStyle='rgba(56,34,23,.24)';for(const x of [0,84,168])ctx.fillRect(x,0,1.8,256);
   for(let j=0;j<3;j++)ctx.fillRect(j*84,(j*83)%256,84,1.8);
  }
  const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.repeat.set(repeatX,repeatY);tx.anisotropy=4;ownTextures.push(tx);
  return new T.MeshStandardMaterial({map:tx,roughness:kind==='cloth'?.96:kind==='ceramic'?.54:kind==='stone'?.66:.72,bumpMap:tx,bumpScale:kind==='cloth'?.004:.009});
 }
 const brass=new T.MeshStandardMaterial({color:gold,metalness:.64,roughness:.38});
 const steel=new T.MeshStandardMaterial({color:'#a1aca7',metalness:.65,roughness:.28});
 const litShade=new T.MeshStandardMaterial({color:'#f5dfad',emissive:'#ffd69a',emissiveIntensity:.58,roughness:.72});
 const plasterSurface=surface('#e1d4bb','cloth',3,2);plasterSurface.map=null;plasterSurface.color.set(plaster);plasterSurface.bumpScale=.006;plasterSurface.roughness=.9;
 const wallH=3.28,wallY=wallH/2;
 const wall=(x,z,w,d)=>box(x,wallY,z,w,wallH,d,plasterSurface);
 const wallZ=(x,a,b)=>{if(b>a)wall(x,(a+b)/2,.19,b-a)};
 const wallX=(z,a,b)=>{if(b>a)wall((a+b)/2,z,b-a,.19)};
 // Deliberately shared floor coordinates with a 2.8m central gallery hall.
 const floor=(x,z,w,d,c,kind='stone')=>{const m=surface(c,kind,w/(kind==='timber'?1.05:.84),d/(kind==='timber'?1.95:.84));const o=box(x,.009,z,w,.018,d,m);o.name='Kothi '+kind+' floor' };
 floor(0,2.98,15.6,6.2,'#cdb89f');
 floor(-4.55,-2.02,5.8,4.52,'#bcbaab','ceramic');floor(4.55,-2.02,5.8,4.52,'#af895e','timber');
 floor(-4.55,-7.14,5.8,4.75,'#b48b63','timber');floor(4.55,-7.14,5.8,4.75,'#a68061','timber');
 floor(0,-4.65,2.75,10.2,'#e1cdb0');
 // An enclosed street-facing entry. Keep the original entry coordinate and
 // clear 2.8m hall, but give a real rear view instead of a void when turning.
 box(0,1.64,6.47,15.65,3.28,.18,plaster);
 round(0,1.24,6.35,1.82,2.48,.09,deep,.06);
 for(const x of [-.57,.57])for(const y of [.59,1.66])round(x,y,6.286,.63,.85,.065,wood,.045);
 for(const x of [-.11,.11])cyl(x,1.08,6.23,.06,.16,brass);
 box(0,2.65,6.29,2.05,.16,.20,woodTrim);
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
   box(x,2.91,doorZ,.31,.13,1.94,woodTrim);
   for(const dz of [-.98,.98])box(x,2.34,doorZ+dz,.29,.16,.20,woodTrim);
  }
  for(const z of [-8.78,-4.50,-.35])box(x,3.18,z,.25,.13,1.88,woodTrim);
 }
 // Ceiling and perimeter: warm limewashed plaster with restrained wood trim.
 box(0,3.40,-2,15.8,.12,16.6,'#f5ead8');
 box(0,1.64,-9.78,15.62,3.28,.055,plasterSurface);
 for(const side of [-1,1]){
  box(side*7.80,1.64,-1.65,.055,3.28,16.15,plasterSurface);
  box(side*7.65,3.17,-1.64,.18,.14,16.08,woodTrim);
 }
 box(0,3.17,-9.66,15.50,.14,.17,woodTrim);
 box(0,3.17,6.27,15.50,.14,.17,woodTrim);
 for(const z of [-9.7,-4.49,.36])for(const side of [-1,1])box(side*4.6,.095,z,6.3,.19,.11,deep);
 for(const side of [-1,1])box(side*7.7,.095,-1.7,.10,.19,16,deep);
 // True central hall sightline. Decorative runners have original geometric textile motifs.
 function rug(x,z,w,d,c='#8c5147'){
  const m=surface(c,'cloth'),tx=m.map,ctx=tx.image.getContext('2d');
  // Original Punjabi phulkari-inspired geometric textile; not a reproduction
  // of an identifiable private family item.
  for(const [pad,colour] of [[10,'#dbb673'],[16,'#473e33'],[21,'#cc9b62']]){
   ctx.fillStyle=colour;ctx.fillRect(pad,pad,256-pad*2,2);ctx.fillRect(pad,254-pad,256-pad*2,2);ctx.fillRect(pad,pad,2,256-pad*2);ctx.fillRect(254-pad,pad,2,256-pad*2);
  }
  for(let y=40;y<=216;y+=35)for(let x=40;x<=216;x+=35){
   for(let i=-9;i<=9;i+=3){const s=9-Math.abs(i);ctx.fillStyle=(i===0)?'#d8be83':((x+y)%70?'#ac8862':'#e5c79a');ctx.fillRect(x-s,y+i,2*s+3,2);}
   ctx.fillStyle='#684b3c';ctx.fillRect(x-2,y-2,5,5);
  }tx.needsUpdate=true;
  const r=box(x,.032,z,w,.024,d,m);r.name='Original woven phulkari-inspired rug';
 }
 rug(0,-4.65,1.74,9.0,'#925744');rug(-4.1,3.0,4.0,3.0,'#816b50');
 // House-only warm architectural lighting, with only four actual local lights
 // (other room fixtures are emissive, not extra per-pixel sources).
 scene.traverse(o=>{if(o.isHemisphereLight){o.intensity=1.08;o.color.set('#fff0de');o.groundColor.set('#8f826c')}else if(o.isDirectionalLight){o.intensity=.88;o.color.set('#ffe5bd')}});
 const roomLight=(x,z)=>{cyl(x,3.18,z,.18,.14,brass);cyl(x,2.98,z,.075,.27,brass);const shade=mesh(new T.CylinderGeometry(.18,.36,.27,24,1,true),litShade,x,2.81,z);shade.material.side=T.DoubleSide;cyl(x,2.68,z,.23,.045,litShade);};
 for(const [x,z] of [[-4.8,3.7],[4.8,3.7],[-4.55,-2.15],[4.55,-2.15],[-4.55,-7.0],[4.55,-7.0],[0,-5.2]])roomLight(x,z);
 for(const [x,z,power] of [[0,3.1,38],[-4.5,-2.1,22],[4.5,-2.1,24],[0,-7.0,37]]){const o=new T.PointLight('#ffdfb2',power,8,2);o.position.set(x,2.79,z);o.name='House warm room illumination';scene.add(o);}
 // Wall window frames, soft glazing and softly pleated curtain panels.
 const glass=new T.MeshStandardMaterial({color:'#b9b1a0',emissive:'#dbcda8',emissiveIntensity:.24,metalness:.08,roughness:.4});
 function windowOnSide(side,z,y=1.82){
  const x=side*7.65;round(x,y,z,.16,1.63,2.04,deep,.035);box(x-side*.10,y,z,.065,1.43,1.83,glass);
  for(const end of [-1,1])box(x-side*.15,y,z+end*.95,.14,1.58,.073,woodTrim);
  box(x-side*.16,y,z,.12,.058,1.88,woodTrim);box(x-side*.16,y,z,.12,1.44,.061,woodTrim);
  box(x-side*.13,y+1.00,z,.14,.09,2.68,brass);box(x-side*.05,y-.86,z,.28,.10,2.13,stone);
  for(const q of [-1,1])for(let k=0;k<5;k++){const o=round(x-side*(.23+.045*(k%2)),y,z+q*(.89+.12*k),.12,1.65,.16,linen,.025);o.rotation.y=side*.09;}
 }
 windowOnSide(-1,3.02);windowOnSide(1,1.7);windowOnSide(-1,-7.4);windowOnSide(1,-7.4);
 // Living room / entry, clear 2.8m centre route from the street door.
 const sofa=(x,z,w,d,facing)=>{
  round(x,.28,z,w,.48,d,teal,.15);round(x,.84,z-facing*d*.38,w,.72,.31,teal,.13);
  for(const dx of [-w*.43,w*.43])round(x+dx,.60,z,.35,.65,d-.05,teal,.12);
  const cw=(w-.83)/3;for(let i=0;i<3;i++){const k=x+(i-1)*cw;
   round(k,.56,z+facing*.045,cw-.055,.19,d*.63,'#657f72',.08);
   const cushion=round(k,.91,z-facing*d*.24,cw-.10,.60,.19,'#739083',.075);cushion.rotation.x=facing*.12;
  }
  for(const [i,dx] of [-w*.29,w*.29].entries()){const o=round(x+dx,.84,z-facing*d*.04,.48,.47,.20,i?'#dbcbb0':'#b98b58',.09);o.rotation.z=(i?1:-1)*.16;}
  for(const a of [-1,1])for(const b of [-1,1])cyl(x+a*w*.39,.09,z+b*d*.33,.065,.14,deep);
 };
 sofa(-4.7,4.8,4.05,1.3,-1);sofa(-4.7,1.36,3.8,1.15,1);
 round(-4.65,.50,3.02,2.10,.15,1.06,wood,.065);for(const a of [-1,1])for(const b of [-1,1]){const leg=mesh(new T.CylinderGeometry(.055,.078,.44,12),deep,-4.65+a*.89,.23,3.02+b*.40);leg.rotation.z=a*.09;}
 round(-4.75,.61,3.0,.58,.045,.39,'#d8c7a5',.012);round(-4.78,.649,3.0,.51,.028,.35,'#6c6c55',.009);
 cyl(-4.02,.60,2.80,.16,.036,linen);cyl(-4.02,.70,2.80,.11,.15,'#914d37');const cup=mesh(new T.TorusGeometry(.066,.016,7,17,Math.PI*1.55),'#914d37',-3.90,.71,2.80);cup.rotation.z=-.25;

 // Display cabinet / actual portrait, framed work; no claimed photographs of rooms.
 round(5.6,.59,1.10,3.3,1.12,.66,deep,.045);round(5.6,1.18,1.10,3.45,.10,.75,wood,.035);
 for(const x of [4.55,5.6,6.65]){round(x,.65,1.456,.94,.85,.065,wood,.024);box(x,.64,1.50,.39,.039,.058,brass);}
 round(5.6,2.05,.57,2.66,1.49,.10,ink,.035);round(5.6,2.05,.635,2.52,1.34,.045,'#354741',.018);
 // Authentic selected artwork doubles as the living room screen when still.
 const featured=projects.find(p=>p.id==='haldirams');const tv=workScreen(featured,5.6,2.05,.670,2.46,1.29);if(tv)tv.name='Living display · actual Haldiram campaign';
 if(portraitTexture){const f=screen(portraitTexture,7.54,2.05,4.5,1.26,1.58);f.rotation.y=-Math.PI/2;const frame=round(7.615,2.05,4.5,.10,1.72,1.40,deep,.02);frame.name='Framed supplied portfolio portrait';}
 const portraitLabel=label('GURZANT SINGH',7.50,1.09,4.5,1.46,.22);portraitLabel.rotation.y=-Math.PI/2;
 const entrySign=label('PUNJABI KOTHI / FICTIONAL HOME',0,3.04,-9.63,2.60,.27);
 // Low console and potted greenery on side walls keep the actual central
 // entry and door paths completely free.
 for(const [x,z] of [[6.67,5.35],[-6.89,1.0]]){
  cyl(x,.23,z,.27,.46,'#a77553');cyl(x,.50,z,.055,.54,'#79664b');
  for(let i=0;i<7;i++){const a=i*2.399963;const leaf=mesh(new T.SphereGeometry(.23,10,7),i%2?'#5f845a':'#46694b',x+Math.cos(a)*.23,.64+(i%3)*.15,z+Math.sin(a)*.23);leaf.scale.set(1.25,.38,.68);leaf.rotation.y=a;leaf.rotation.z=.35*Math.cos(a);}
 }
 // A single static Goldie likeness in the home scene, not another outdoor-moving
 // companion. The city scene is not rendered while inside. Clone its material so
 // disposing the room cannot dispose the live outdoor character's shared material.
 const dog=makeGoldie({stationary:true});dog.position.set(5.4,0,4.4);dog.rotation.y=-.7;dog.userData.character.animate(0,0);dog.name='Goldie · illustrative home figure';scene.add(dog);dog.userData.collisionBounds={minX:5.10,maxX:5.70,minY:0,maxY:.68,minZ:3.86,maxZ:4.94};
 rug(5.4,4.4,1.4,1.7,'#aa7454');const gl=label('GOLDIE · original stylised likeness',7.35,1.35,4.4,1.72,.23);gl.rotation.y=-Math.PI/2;
 // Kitchen with U-shaped cabinetry, actual sink, stove and fridge geometry.
 round(-6.96,.46,-2.05,1.20,.90,3.75,green,.035);round(-6.96,.94,-2.05,1.30,.12,3.84,stone,.04);
 for(let z=-3.55;z<=-.55;z+=.6){round(-6.345,.48,z,.065,.75,.49,'#70856d',.022);box(-6.290,.61,z,.065,.047,.24,brass);}
 // A tiled backsplash, inset sink rim, tap, real burner geometry and hood.
 const backsplash=surface('#e8dbca','ceramic',6,2.5);const backtile=box(-7.64,1.52,-2.04,.035,.94,3.72,backsplash);backtile.name='Kitchen glazed tile backsplash';
 round(-6.99,1.008,-1.82,.77,.035,.72,steel,.034);round(-7.0,1.032,-1.82,.59,.018,.55,'#4b5855',.035);
 const faucet=mesh(new T.TorusGeometry(.17,.027,9,24,Math.PI),steel,-7.24,1.235,-1.82);faucet.rotation.y=Math.PI/2;
 cyl(-7.24,1.14,-1.99,.034,.22,steel);cyl(-7.24,1.14,-1.65,.034,.22,steel);
 round(-6.97,1.028,-3.25,.74,.04,.91,ink,.025);for(const dz of [-.22,.22])for(const dx of [-.18,.18]){cyl(-6.97+dx,1.056,-3.25+dz,.10,.027,steel);cyl(-6.97+dx,1.085,-3.25+dz,.067,.034,'#323734');const ring=mesh(new T.TorusGeometry(.10,.010,6,20),ink,-6.97+dx,1.10,-3.25+dz);ring.rotation.x=Math.PI/2;}
 round(-7.10,2.12,-1.89,.62,.78,2.10,green,.03);for(const z of [-2.52,-1.84,-1.16]){round(-6.76,2.12,z,.06,.67,.61,'#738573',.018);box(-6.71,1.91,z,.045,.04,.17,brass);}
 round(-7.09,1.98,-3.29,.81,.14,1.05,steel,.04);round(-7.35,2.29,-3.29,.26,.46,.45,steel,.018);
 for(const [z,r,c] of [[-.70,.105,'#9a7155'],[-.97,.13,'#bea066']]){cyl(-7.17,1.125,z,r,.22,c);cyl(-7.17,1.245,z,r*.94,.025,woodTrim);}
 round(-5.18,.99,-.24,1.02,1.98,.91,'#b8c4bf',.08);round(-4.63,1.34,-.24,.09,1.23,.83,'#d6ddd7',.045);round(-4.63,.38,-.24,.09,.66,.83,'#cbd6cf',.04);
 box(-4.545,1.37,.07,.065,.46,.045,steel);box(-4.545,.43,.07,.065,.25,.045,steel);box(-4.51,1.76,-.24,.03,.12,.21,ink);
 const under=box(-6.76,1.70,-1.72,.054,.035,1.70,litShade);under.name='Kitchen under-cabinet light';
 // compact dining table near rear wall, with a clear entry aisle.
 round(-4.50,.77,-3.26,1.72,.13,1.05,wood,.05);for(const a of [-1,1])for(const b of [-1,1])cyl(-4.50+a*.72,.35,-3.26+b*.42,.06,.69,deep);
 for(const dx of [-.53,.53]){const x=-4.50+dx;round(x,.46,-3.93,.47,.10,.47,cream,.04);round(x,.79,-4.14,.47,.58,.13,wood,.04);for(const a of [-1,1])for(const b of [-1,1])cyl(x+a*.17,.235,-3.93+b*.16,.023,.43,wood);cyl(x,.852,-3.20,.18,.018,linen);}
 const bowl=mesh(new T.SphereGeometry(.19,20,12,0,Math.PI*2,Math.PI*.5,Math.PI*.5),cream,-4.5,1.01,-3.30);bowl.scale.y=.58;
 const print=label('KITCHEN / DINING',-4.43,2.50,-4.38,1.68,.22);
 // Independent studio. All displayed portfolio work is selected from the real catalog.
 const by=id=>projects.find(p=>p.id===id);
 round(6.75,.80,-2.04,1.23,.11,2.90,wood,.04);for(const z of [-3.23,-.87])for(const x of [6.26,7.21])cyl(x,.39,z,.043,.76,ink);
 round(6.95,.34,-2.17,.63,.61,1.0,deep,.035);for(const y of [.20,.40,.59]){round(6.60,y,-2.17,.045,.16,.89,wood,.015);box(6.56,y+.023,-2.17,.046,.024,.24,brass)}
 const monitor=round(6.79,1.40,-2.35,.12,.80,1.36,ink,.035);
 round(6.85,1.06,-2.35,.11,.36,.16,steel,.025);round(6.79,.893,-2.35,.41,.045,.62,steel,.014);
 const mid=workScreen(by('haldirams-motion'),6.715,1.40,-2.35,1.22,.68);if(mid){mid.rotation.y=-Math.PI/2;mid.name='Desk monitor · original campaign still';}
 round(6.25,.887,-1.88,.32,.055,.76,'#a3a59b',.02);
 for(let j=0;j<5;j++)for(let k=0;k<14;k++)box(6.13+j*.05,.922,-2.20+k*.048,.038,.019,.038,'#d6d8ca');
 round(6.23,.894,-1.34,.15,.060,.24,'#d5d6cc',.023);
 // Original camera and cylindrical lens, focus rings, viewfinder, headphones.
 round(6.96,1.02,-1.03,.30,.24,.40,ink,.04);round(6.99,1.13,-1.18,.17,.11,.14,ink,.024);
 const lens=(y,z,r,h,c,x=6.74)=>{const o=cyl(x,y,z,r,h,c);o.rotation.z=Math.PI/2;return o};
 lens(1.035,-1.02,.107,.26,ink);lens(1.035,-1.02,.111,.033,'#777d78',6.615);lens(1.035,-1.02,.082,.024,'#486164',6.591);
 lens(1.035,-1.02,.119,.05,'#343837',6.72);
 const phones=mesh(new T.TorusGeometry(.19,.028,8,20,Math.PI),ink,6.94,1.22,-.61);phones.rotation.y=Math.PI/2;
 for(const dz of [-.18,.18]){round(6.94,1.10,-.61+dz,.14,.20,.11,'#343b3b',.036);round(6.94,1.10,-.61+dz*.72,.13,.15,.055,'#505654',.018);}
 // Ergonomic chair with a broad padded back, arms and actual five-leg caster base.
 round(5.35,.50,-2.10,.61,.14,.65,'#58625b',.065);const chairback=round(5.09,.93,-2.10,.14,.81,.60,'#68786c',.065);chairback.rotation.z=.11;
 cyl(5.35,.25,-2.10,.068,.46,steel);for(let k=0;k<5;k++){const a=k*Math.PI*2/5;const leg=box(5.35+Math.cos(a)*.14,.095,-2.10+Math.sin(a)*.14,.33,.045,.055,ink);leg.rotation.y=-a;mesh(new T.SphereGeometry(.046,10,6),ink,5.35+Math.cos(a)*.3,.064,-2.10+Math.sin(a)*.3);}
 for(const dz of [-.33,.33]){box(5.34,.74,-2.10+dz,.40,.06,.065,ink);box(5.22,.61,-2.10+dz,.052,.25,.06,ink);}

 for(const [i,id] of ['khoob','bestor','newatoms'].entries()){
  const x=2.77+i*1.54;round(x,2.08,-4.341,1.45,1.28,.09,deep,.03);round(x,2.08,-4.285,1.35,1.15,.025,'#f1e5ce',.016);
  const f=workScreen(by(id),x,2.08,-4.265,1.28,1.075,{motion:id==='bestor'});if(f)f.name='Studio framed original work · '+id;
 }
 label('SELECTED CREATIVE WORK',4.42,2.99,-4.35,3.02,.27);
 round(7.0,.76,-3.83,1.15,1.52,.72,deep,.025);for(let i=0;i<3;i++){round(6.96,.22+i*.46,-3.83,1.2,.05,.78,wood,.018);round(6.73,.41+i*.46,-3.49,.51,.29,.08,woodTrim,.012)}
 round(7.01,1.65,-3.83,.57,.18,.48,deep,.018);
 const plaque=round(7.05,1.98,-3.83,.07,.56,.45,brass,.025);plaque.rotation.z=-.12;
 const award=label('Bestor · Employee of the Month',6.98,2.36,-3.76,1.32,.19);award.rotation.y=-Math.PI/2;
 // Two separately accessible bedrooms, no personal family claims or invented residents.
 function bedroom(side,name,c){
  const x=side*5.65,z=-7.65;
  round(x,.27,z,2.35,.43,2.80,deep,.06);round(x,.54,z,2.45,.25,2.80,linen,.10);
  round(x,.68,z+.29,2.48,.16,2.06,c,.075);
  // Rounded duvet drops softly over the foot and each side, plus a folded throw.
  round(x,.68,z+1.29,2.47,.24,.20,c,.05);
  for(const a of [-1,1])round(x+a*1.20,.52,z+.25,.10,.29,1.94,c,.041);
  round(x,.79,z+.86,2.40,.09,.62,side<0?'#ab9d79':'#967755',.032);
  round(x,1.01,-9.12,2.43,1.18,.20,wood,.07);
  for(let j=0;j<6;j++)round(x+(j-2.5)*.36,1.10,-8.995,.30,.82,.09,'#ac9275',.028);
  for(const dx of [-.55,.55]){const pillow=round(x+dx,.79,-8.53,.84,.26,.55,linen,.11);pillow.rotation.z=dx*.13;}
  for(const a of [-1,1]){const sx=x+a*1.60;round(sx,.47,-8.70,.62,.86,.57,deep,.036);
   for(const y of [.34,.66]){round(sx,y,-8.391,.55,.25,.06,wood,.018);box(sx,y+.06,-8.35,.19,.035,.05,brass);}
   cyl(sx,.99,-8.70,.16,.055,brass);cyl(sx,1.10,-8.70,.046,.25,brass);mesh(new T.CylinderGeometry(.14,.23,.30,24,1,true),litShade,sx,1.29,-8.70);
  }
  round(side*7.06,1.25,-5.50,.97,2.50,1.54,wood,.035);
  for(const dz of [-.36,.36]){round(side*6.54,1.26,-5.50+dz,.065,2.30,.69,'#997859',.022);for(const y of [.60,1.73])box(side*6.49,y,-5.50+dz,.040,.65,.53,deep);box(side*6.43,1.28,-5.50+dz,.045,.30,.045,brass);}
  rug(side*3.53,-7.92,1.1,2.30,side<0?'#89674f':'#987a54');
  label(name,x,2.61,-9.65,2.35,.23);
 }
 bedroom(-1,'BEDROOM / ILLUSTRATIVE','#658070');bedroom(1,'GUEST BEDROOM / ILLUSTRATIVE','#bd785e');return {dispose:()=>{ownTextures.forEach(t=>t.dispose());dog.userData.character.dispose()},update:t=>dog.userData.character.animate(t,0),greet:()=>dog.userData.character.greet?.(),command:name=>dog.userData.character.command?.(name)};
}
