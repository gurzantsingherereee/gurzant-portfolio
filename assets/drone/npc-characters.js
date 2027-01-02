// Original game-fiction residents, designed for one draw per articulated model.
// No copied assets, logos, or claims that these characters are real colleagues.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {fallbackFaceStyle} from './npc-appearance.js';
import {attachRealGoldie} from './real-goldie.js';
export const RESIDENTS=Object.freeze([
 {id:'chai',name:'Harjit',role:'Chai seller',district:'food',project:'haldirams',variant:'chai',topic:'Food storytelling',line:'Sat Sri Akal, Gurzant! At the Haldiram’s gallery you can see how pack, food and headline work together. Which detail catches your eye first?'},
 {id:'shop',name:'Meher',role:'Beauty shop curator',district:'beauty',project:'khoob',variant:'curator',topic:'Product attention',line:'Hello Gurzant! Take a look at the Khoob campaign and the way the product takes centre stage. The case study shows the actual artwork, not a recreated ad.'},
 {id:'photo',name:'Armaan',role:'Street photographer',district:'tech',project:'bestor',variant:'photographer',topic:'Product perspective',line:'Hey Gurzant! The Bestor case study shows your product imagery and three-dimensional views. Try a different angle and notice the light and silhouette.'},
 {id:'post',name:'Baldev',role:'Postman',district:'village',project:null,variant:'post',topic:'Creative journey',line:'Sat Sri Akal! This is the fictional village where your creative journey begins. The About page has the actual career timeline.'},
 {id:'performer',name:'Simran',role:'Street performer',district:'drinks',project:'28-black',variant:'performer',topic:'Brand energy',line:'Hi Gurzant! Explore the 28 BLACK artwork in the Night District. Notice the contrast and hierarchy before moving to the next piece.'},
 {id:'officer',name:'Inspector Kaur',role:'Traffic officer',district:'tech',project:null,variant:'officer',topic:'Road courtesy',line:'Hi! Keep left on the road, slow down around people, and give the other vehicle room. If you want to admire a campaign, park before looking at it.'},
 {id:'studio-guide',name:'Noor',role:'Studio gallery guide',district:'studio',project:'studies',variant:'gallery',topic:'Creative process',line:'Welcome, Gurzant. The gallery contains selected campaigns and motion studies. Open a case study to see the real artwork and documented role.'}
]);
export function registerVisit(progress,id){
 if(!progress||!RESIDENTS.some(r=>r.id===id))return 0;
 const record=progress.npcVisits&&typeof progress.npcVisits==='object'&&!Array.isArray(progress.npcVisits)?progress.npcVisits:(progress.npcVisits={});
 return record[id]=Math.min(999,Math.max(0,Number(record[id])||0)+1);
}
export const residentDialogue=(resident,count=1)=>({caption:'GAME FICTION · Original city resident',greeting:count>1?'Good to see you again! ': '',text:resident.line,topic:resident.topic,projectId:resident.project,visits:count});
const palette={
 chai:['#b37a50','#dfb880','#574234','#3b3028','#f4e4c7'],
 curator:['#a96848','#176f73','#262d3d','#221a1b','#d79f47'],
 gallery:['#b88359','#7863a0','#413c47','#372920','#e9c3a2'],
 photographer:['#a57251','#5a7081','#26373f','#292421','#d3b399'],
 post:['#9e694a','#bca46c','#434337','#30231c','#806b3f'],
 performer:['#9c6344','#b2475e','#30303c','#211a20','#eda651'],
 officer:['#b17b52','#c7af76','#a38d58','#272222','#4d4340'],
 player:['#aa7249','#df713d','#273744','#232326','#2a292e'],
 doctor:['#ad7652','#e6e8e3','#445862','#342825','#295e68'],
 ranger:['#9d6846','#647b52','#4b5340','#312720','#a59a64'],
 ambient:['#a86d4c','#477a77','#35424a','#292020','#cdab79']
};
const col=new T.Color();
const sharedMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.88,metalness:0});
// Near upgrades retain their original fallback for streaming. Repeated residents
// can share its immutable rest mesh/vertex colours; bones and motion never share.
// Weak references let a completed city release the buffers. The key map is bounded.
const fallbackShapes=new Map(),noop=()=>{};
function rememberShape(key,geo){if(!key||typeof WeakRef!=='function')return;if(fallbackShapes.size>=24)fallbackShapes.delete(fallbackShapes.keys().next().value);fallbackShapes.set(key,new WeakRef(geo))}
function makeRig(name,cacheKey=null){
 const existing=cacheKey?fallbackShapes.get(cacheKey)?.deref():null;
 const root=new T.Bone(),bones=[root],parts=[];root.name='root';
 const child=(name,parent,x,y,z)=>{const bone=new T.Bone();bone.name=name;bone.position.set(x,y,z);parent.add(bone);bones.push(bone);return bone};
 const part=(geometry,color,bone,x=0,y=0,z=0,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0)=>{
  let g=geometry.index?geometry.toNonIndexed():geometry; if(g!==geometry)geometry.dispose();
  g.deleteAttribute('uv');g.deleteAttribute('uv1');g.scale(sx,sy,sz);g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z);
  root.updateMatrixWorld(true);g.applyMatrix4(bone.matrixWorld);
  const n=g.attributes.position.count,colors=new Float32Array(n*3),indexes=new Uint16Array(n*4),weights=new Float32Array(n*4),i=bones.indexOf(bone);col.set(color);
  for(let k=0;k<n;k++){colors.set([col.r,col.g,col.b],k*3);indexes[k*4]=i;weights[k*4]=1;}
  g.setAttribute('color',new T.BufferAttribute(colors,3));g.setAttribute('skinIndex',new T.BufferAttribute(indexes,4));g.setAttribute('skinWeight',new T.BufferAttribute(weights,4));parts.push(g);
 };
 const ball=(color,bone,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0)=>part(new T.SphereGeometry(1,8,6),color,bone,x,y,z,sx,sy,sz,rx,ry,rz);
 const taper=(color,bone,x,y,z,top,bottom,h,sz=1,rx=0,rz=0)=>part(new T.CylinderGeometry(top,bottom,h,8,1),color,bone,x,y,z,1,1,sz,rx,0,rz);
 const ring=(color,bone,x,y,z,r,t,rx=0,ry=0,rz=0)=>part(new T.TorusGeometry(r,t,4,10),color,bone,x,y,z,1,1,1,rx,ry,rz);
 function finish(){
  const geo=existing||mergeGeometries(parts,false);parts.forEach(p=>p.dispose());
  if(!geo)throw Error('Cannot merge character parts');if(!existing)rememberShape(cacheKey,geo);
  const mesh=new T.SkinnedMesh(geo,sharedMat);mesh.name=name;mesh.add(root);mesh.bind(new T.Skeleton(bones));mesh.frustumCulled=false;
  return mesh;
 }
 return {root,child,ball:existing?noop:ball,taper:existing?noop:taper,ring:existing?noop:ring,finish};
}
export function makePerson(variant='ambient',clothingOverride=null,identity=null,assignedStyle=null){
 const p=palette[variant]||palette.ambient,[baseSkin,defaultShirt,pants,baseHair,accent]=p,style=variant==='player'?0:(Number.isInteger(assignedStyle)&&assignedStyle>=1&&assignedStyle<=64?assignedStyle:fallbackFaceStyle(identity)),skin=style?['#ac795b','#926445','#c68d65','#9d6c50','#c99e79','#7c5139','#b9875d'][(style-1)%7]:baseSkin,hair=style%8===4?'#55483d':style%8===7?'#66594c':baseHair,shirt=variant==='doctor'||variant==='ranger'?defaultShirt:clothingOverride||defaultShirt;
 const r=makeRig('air-original-person:'+variant,variant+'|'+shirt+'|'+style),{root,child,ball,taper,ring}=r;
 const spine=child('hips',root,0,.91,0),head=child('head',spine,0,.54,0);
 ball(pants,spine,0,-.01,0,.18,.14,.116);taper(shirt,spine,0,.205,0,.208,.156,.39,.62);
 ball(shirt,spine,0,.38,0,.225,.105,.126);taper(skin,spine,0,.476,0,.061,.067,.12);
 const legs=[],knees=[],arms=[],elbows=[];
 for(const side of [-1,1]){
  const leg=child(side===-1?'leftThigh':'rightThigh',spine,side*.102,-.075,0),knee=child(side===-1?'leftKnee':'rightKnee',leg,0,-.405,0);legs.push(leg);knees.push(knee);
  taper(pants,leg,0,-.194,0,.087,.069,.40,.93);ball(pants,knee,0,.015,0,.072,.09,.071);taper(pants,knee,0,-.165,0,.067,.045,.35,.94);
  ball('#292b2b',knee,0,-.377,-.045,.069,.055,.122);ball('#45484a',knee,0,-.41,-.047,.075,.019,.126);
  const arm=child(side===-1?'leftShoulder':'rightShoulder',spine,side*.20,.35,0),elbow=child(side===-1?'leftElbow':'rightElbow',arm,side*.028,-.255,0);arms.push(arm);elbows.push(elbow);
  ball(shirt,arm,0,-.022,0,.084,.106,.084);taper(shirt,arm,side*.012,-.142,0,.068,.048,.23);
  taper(['post','officer','doctor','ranger'].includes(variant)?shirt:skin,elbow,0,-.108,0,.046,.036,.215);ball(skin,elbow,0,-.24,0,.042,.069,.033);
  arm.rotation.z=0;
 }
 // Stable facial proportions, not just different colours. Six independent
 // geometric bits give 64 bounded rest-mesh combinations; player unchanged.
 const fbits=style?style-1:0,variation=style!==0;
 const faceWidth=variation?((fbits&1)?1.075:.935):1,faceHeight=variation?((fbits&2)?1.065:.95):1;
 const eyes=variation?((fbits&4)?.047:.036):.041,jaw=variation?((fbits&8)?.093:.073):.081,nose=variation?((fbits&16)?.031:.021):.025,brow=variation?((fbits&32)?.182:.167):.174;
 ball(skin,head,0,.127,0,.108*faceWidth,.139*faceHeight,.099);ball(skin,head,0,.048,-.004,jaw,.076,.078);
 ball(skin,head,0,.115,-.096,nose,.035,.031*(variation&&fbits&16?1.11:1));
 for(const side of [-1,1]){
  ball(skin,head,side*.107*faceWidth,.115,.002,.021,.040,.026);
  ball('#ede3d6',head,side*eyes,.15,-.088,.025,.015,.01);
  ball('#28201e',head,side*eyes,.15,-.097,.009,.012,.007);
  ball(hair,head,side*eyes,brow,-.087,.035,.008,.009);
 }
 ball('#704034',head,0,.071,-.084,variation&&fbits&8?.041:.037,.009,.012);
 if(variant==='player'||variant==='chai'){
  // Layered headwear, beard and personal styling (stylised; not a portrait scan).
  const cloth=variant==='player'?'#1f2026':'#a06737';
  ball(cloth,head,0,.25,.005,.145,.115,.126);ring(accent,head,0,.225,.007,.125,.006,Math.PI/2,0,.12);
  const fold=variant==='player'?'#32323a':'#bc8e59';for(let i=0;i<3;i++)ring(fold,head,0,.232+i*.025,-.005,.126-i*.012,.006,Math.PI/2-.19,0,(i%2?-.18:.19));
  ball(hair,head,0,.036,-.041,.082,.087,.074);
  if(variant==='player')for(const side of [-1,1])ring('#a9aaa5',head,side*.045,.145,-.102,.028,.0035);
 }else{
  ball(hair,head,0,.218,.012,.113,.069,.104);
  if(['curator','gallery','performer'].includes(variant)){ball(hair,head,0,.116,.075,.105,.166,.064);ball(hair,head,0,-.018,.078,.087,.09,.062);}
  if(variant==='post'||variant==='officer'||variant==='ranger'){ball(accent,head,0,.245,.007,.124,.045,.108);ball(accent,head,0,.217,-.09,.111,.012,.075)}
 }
 if(variant==='photographer'){ball('#20272f',spine,0,.20,-.139,.087,.064,.054);ring('#a3a9ac',spine,0,.20,-.193,.04,.009);ball('#33383d',spine,0,.20,-.194,.035,.035,.014);}
 if(variant==='officer'||variant==='post'||variant==='ranger'){ball(accent,spine,0,.055,-.114,.162,.026,.018);ball('#d8cfae',spine,.083,.32,-.132,.021,.034,.007);}
 if(variant==='curator'||variant==='gallery'||variant==='performer'){ball(accent,spine,-.115,.236,-.104,.055,.167,.026,0,0,-.18);}
 if(variant==='doctor'){for(const side of [-1,1])ball('#d1d7d4',spine,side*.048,.286,-.138,.026,.117,.012,0,0,side*.24);ball('#526d77',spine,.09,.22,-.138,.036,.04,.008);ring('#31444a',spine,0,.33,-.137,.076,.006,0,0,0);ball('#879ca3',spine,.025,.233,-.145,.018,.018,.008);ball('#c0dbd6',spine,-.09,.36,-.135,.024,.034,.008);}if(variant==='ranger'){ball('#3e5940',spine,0,.235,-.105,.16,.17,.04);ball('#b9b17b',spine,-.082,.334,-.149,.022,.027,.006);ball('#252d2e',spine,.095,.337,-.145,.029,.047,.015);taper('#252d2e',spine,.096,.395,-.145,.004,.004,.069);}if(style&&(style%8===3||style%8===6))ball(hair,head,0,.075,-.075,.065,.036,.024);
 const mesh=r.finish(),g=new T.Group();g.name='Resident '+variant;g.add(mesh);
 // Reset neutral limb stance, then animate only near the visitor.
 function animate(time,speed=0,phase=0){
   const sprint=variant==='player'&&speed>=2.15,w=Math.min(sprint?.98:.68,Math.max(0,speed)*.26),s=Math.sin(time*(sprint?10.8:5.3)+phase),breath=Math.sin(time*1.7+phase);
   spine.position.y=.91+Math.abs(s)*w*(sprint?.035:.023)+breath*.003;head.rotation.y=Math.sin(time*.6+phase)*.09;
   legs.forEach((l,i)=>{const dir=i?1:-1;l.rotation.x=dir*s*w;knees[i].rotation.x=Math.max(0,-dir*s)*w*(sprint?1.08:.72);arms[i].rotation.x=-dir*s*w*.75+breath*.02;arms[i].rotation.z=dir*.10;elbows[i].rotation.x=sprint?-1.05-Math.max(0,dir*s)*.25:-.07-Math.max(0,dir*s)*w*.22;});
 }
 g.userData.character={mesh,animate,variant,appearanceKey:identity,faceStyle:style};animate(0);return g;
}
// Golden retriever silhouette with layered tapered fur tufts, feathered tail,
// hanging ears, shaped muzzle and articulated legs. One skinned draw, no hair sim.
function goldieFallback(options){
 const r=makeRig('air-original-golden-retriever'),{root,child,ball,taper}=r;
 const body=child('body',root,0,.57,0),head=child('head',body,0,.195,-.47),tail=child('tail',body,0,.06,.55),legs=[];
 const gold='#c58a45',cream='#e6b974',shadow='#aa6f37';
 ball(gold,body,0,0,0,.235,.245,.535);ball(gold,body,0,.065,-.30,.249,.27,.28);ball(cream,body,0,-.075,-.40,.21,.23,.22);
 ball(gold,head,0,.078,-.045,.17,.168,.18);ball(cream,head,0,-.018,-.185,.133,.101,.176);ball('#302724',head,0,.018,-.314,.075,.047,.052);
 for(const side of [-1,1]){
   ball('#a96b32',head,side*.151,.003,-.004,.048,.176,.086,.2,0,side*.20);
   ball('#302820',head,side*.091,.112,-.162,.024,.021,.012);
   for(let i=0;i<5;i++)ball(i%2?gold:cream,body,side*(.18+i*.007),-.07-i*.022,-.35+i*.12,.052,.10,.12,0,0,side*.35);
 }
 for(const x of [-.155,.155])for(const z of [-.31,.33]){
   const leg=child('leg'+legs.length,body,x,-.13,z);legs.push(leg);
   taper(gold,leg,0,-.11,0,.067,.044,.22,.9);
   taper(shadow,leg,0,-.288,.015,.042,.035,.145,.9);
   ball(cream,leg,0,-.385,-.043,.069,.047,.115);
 }
 ball(gold,tail,0,.08,.14,.072,.085,.23,-.36);
 ball(cream,tail,0,.15,.35,.075,.092,.23,-.38);
 ball(gold,tail,0,.24,.51,.042,.055,.15,-.45);
 const mesh=r.finish();mesh.scale.setScalar(.78); // The real imported adult is already fitted in metres.
 function animate(time,speed=1.0,phase=0){const w=Math.min(.54,Math.max(0,speed)*.28);legs.forEach((l,i)=>{l.rotation.x=Math.sin(time*6+phase+(i===1||i===2?Math.PI:0))*w});tail.rotation.y=Math.sin(time*7)*.48;head.rotation.y=Math.sin(time*1.5)*.12;body.position.y=.57+Math.abs(Math.sin(time*6))*w*.028;}
 animate(0,0);if(options.stationary)mesh.material=mesh.material.clone();return {mesh,animate};
}
export function makeGoldie(options={}){
 const g=new T.Group();g.name='Goldie · original stylised golden retriever';const createFallback=()=>{const f=goldieFallback(options);g.add(f.mesh);return f};
 const fallback=options.deferFallback||options.stationary?null:createFallback();g.userData.character={mesh:fallback?.mesh||null,animate:fallback?.animate||noop,variant:'goldie'};
 return attachRealGoldie(g,fallback?.mesh,fallback?.animate,{...options,createFallback});
}
