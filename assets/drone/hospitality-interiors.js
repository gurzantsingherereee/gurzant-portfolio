// AIR's original fictional hospitality rooms. No external imagery, albums,
// recordings or real businesses. Furniture stays in the same modeled 16m
// envelope; original campaign screens remain routed through workScreen.
// Small material palettes, planar decoration and shared batches deliberately
// replace the older many-part furniture. No custom shader/postpass.
import * as T from 'three';

export const HOSPITALITY_THEMES=Object.freeze({
 cafe:Object.freeze({wall:'#ddd0bb',trim:'#74543b',floor:'#d0c2ac',ceiling:'#e5ddca',wood:'#8c6140',accent:'#64816b',fabric:'#819583',oneLight:true,hemi:1.58,hemiSky:'#fff0db',hemiGround:'#b8aa92',key:31,light:'#ffdfb4',background:'#d0c2ac'}),
 disco:Object.freeze({wall:'#4e495b',trim:'#665a73',floor:'#514b5a',ceiling:'#494556',wood:'#5d4c57',accent:'#6f476b',fabric:'#655871',oneLight:true,hemi:2.0,hemiSky:'#d9c9ed',hemiGround:'#b6aabf',key:31,light:'#ffd0bb',background:'#25232c'}),
 music:Object.freeze({wall:'#d6cbb8',trim:'#665244',floor:'#ad947a',ceiling:'#e1d2b8',wood:'#806044',accent:'#486562',fabric:'#836c59',oneLight:true,hemi:1.58,hemiSky:'#fff0db',hemiGround:'#b8aa92',key:31,light:'#ffe2b7',background:'#c0aa91'})
});
export function buildHospitality({type,scene,kit,box,mesh,label,wallWork,workScreen,roundedPanel,projects,addRoomPerson,rotating,floorLights}){
 const mat=kit.mat,wood=kit.wood,metal=kit.metal,cream=kit.cream,brass=kit.brass;
 const finish=mat(type==='disco'?'#66576f':'#be9c76',.52),dark=mat(type==='disco'?'#383443':'#3d3c38',.77);
 const art=(id)=>projects.find(p=>p.id===id);
 // The extra face above 1.55m is a wall graphic, not furniture/collision.
 // Cap and shoulder use just a few segments. A shallow border reads as
 // architectural joinery while preserving an unobstructed route at eye level.
 function arch(x,y,z,w,h,colour,border){
  const shape=new T.Shape(),r=w/2,base=y-h/2,k=base+h-r;
  shape.moveTo(-r,base);shape.lineTo(-r,k);shape.absarc(0,k,r,Math.PI,0,true);shape.lineTo(r,base);shape.lineTo(-r,base);
  const g=new T.ShapeGeometry(shape,10);mesh(g,border,x,0,z);
  const inner=new T.Shape(),q=r-.075;inner.moveTo(-q,base+.075);inner.lineTo(-q,k);inner.absarc(0,k,q,Math.PI,0,true);inner.lineTo(q,base+.075);inner.lineTo(-q,base+.075);
  mesh(new T.ShapeGeometry(inner,10),colour,x,0,z+.009);
 }
 // Low-complexity solid lounge furniture: soft seat edge, distinct upholstery
 // base/back, slender legs. Existing physical per-part blockers remain.
 function sofa(x,z,w,yaw,c=kit.fabric){
  const at=(u,v)=>[x+Math.cos(yaw)*u+Math.sin(yaw)*v,z-Math.sin(yaw)*u+Math.cos(yaw)*v];
  function part(u,y,v,a,b,d,m,rounded=false){const [xx,zz]=at(u,v);const o=rounded?kit.rounded(xx,y,zz,a,b,d,m,.07,yaw):box(xx,y,zz,a,b,d,m);if(!rounded)o.rotation.y=yaw;return o}
  part(0,.26,0,w,.36,.86,wood);part(0,.48,.025,w-.16,.23,.70,c,true);part(0,.79,-.35,w-.10,.57,.19,c,true);
  for(const s of [-1,1]){part(s*(w/2-.09),.61,0,.18,.39,.85,c,true);for(const v of [-.27,.27])part(s*(w/2-.19),.071,v,.09,.14,.09,metal)}
  // Only two soft accent cushions per lounge, not densely subdivided meshes.
  for(const s of [-1,1])part(s*(w*.29),.76,-.24,.29,.33,.14,cream,true);
 }
 function chair(x,z,yaw,c=kit.fabric){
  const at=(u,v)=>[x+Math.cos(yaw)*u+Math.sin(yaw)*v,z-Math.sin(yaw)*u+Math.cos(yaw)*v];
  const seat=box(x,.49,z,.52,.12,.52,c);seat.rotation.y=yaw;const [bx,bz]=at(0,-.245);const back=kit.rounded(bx,.80,bz,.53,.46,.085,c,.045,yaw);
  for(const a of [-1,1])for(const d of [-1,1]){const [px,pz]=at(a*.20,d*.20);const leg=box(px,.24,pz,.047,.46,.047,metal);leg.rotation.y=yaw}
  return back;
 }
 function table(x,z,r=.58,h=.75){
  kit.cylinder(x,h-.045,z,r,r,.09,wood,16);
  kit.cylinder(x,h*.46,z,.065,.10,h*.83,metal,10);
  kit.cylinder(x,.048,z,r*.53,r*.60,.07,metal,14);
 }
 function cup(x,y,z){kit.cylinder(x,y+.06,z,.073,.056,.12,cream,10);kit.cylinder(x,y+.121,z,.058,.058,.005,mat('#73523b'),10)}
 function slats(x,y,z,count,step,h,m){for(let i=0;i<count;i++)box(x+i*step,y,z,.075,h,.025,m)}
 const warm=kit.emitter('#ffdfa5',.65);
 if(type==='cafe'){
  const green=mat('#506a58',.77),panel=mat('#c7b59a',.65),marble=kit.textured('stone','#e8dec9',2.4,1.3);
  // Foreground walnut counter with honed pale top, warm recessed toe line and
  // fine vertical joinery. Clear 4m central arrival route remains behind tables.
  kit.rounded(0,.58,-7.33,7.25,1.12,1.27,wood,.065);
  kit.rounded(0,1.168,-7.33,7.49,.095,1.45,marble,.04);
  box(0,.13,-6.669,7.20,.04,.03,warm);
  slats(-3.35,.63,-6.665,20,.352,.92,finish);
  // A single architectural display niche with a physical back shelf.
  arch(0,2.46,-9.702,2.66,1.90,green,finish);
  label('AIR / CHAI & NOTES',0,2.74,-9.665,2.22,.30);
  arch(-4.53,2.53,-9.702,2.55,1.57,cream,wood);arch(4.53,2.53,-9.702,2.55,1.57,cream,wood);
  label('JOURNAL / DESIGN NOTES',-4.53,2.62,-9.646,2.36,.31);
  label('CHAI · COFFEE',4.53,2.62,-9.646,2.18,.31);
  box(0,.51,-9.14,7.25,.99,.93,wood);box(0,1.04,-9.14,7.43,.07,1.06,marble);
  kit.rounded(-2.25,1.33,-9.08,.92,.49,.48,metal,.055);
  kit.cylinder(-2.25,1.622,-9.08,.37,.37,.065,brass,16);
  for(let i=0;i<2;i++){box(2.1,1.67+i*.55,-9.42,2.65,.08,.42,wood);for(let j=0;j<3;j++)cup(1.32+j*.72,1.72+i*.55,-9.39)}
  for(let i=0;i<3;i++)cup(-1.9+i*1.9,1.22,-7.20);
  // Warm plaster and retained original two public campaign mounts.
  for(const side of [-1,1]){
   // Finger-width picture rail stays on walls, no body-height obstruction.
   box(side*7.78,2.96,-.7,.035,.10,10.6,wood);
   for(const z of [-3.4,.1,3.65]){
    sofa(side*6.26,z,2.58,-side*Math.PI/2,kit.fabric);table(side*4.66,z,.56);
    chair(side*3.61,z,side*Math.PI/2);
    cup(side*4.66,.765,z+.17);
   }
   kit.plant(side*6.9,5.10,.30,.92);
  }
  // Uncluttered central tables pair with spare seating and a continuous aisle.
  for(const side of [-1,1]){table(side*1.75,1.18,.52);chair(side*1.75,2.14,Math.PI);cup(side*1.75,.765,1.18)}
  kit.rug(0,4.67,3.85,1.68,'#9e947d');
  wallWork(art('haldirams'),-1,-4.60,2.41,2.0,1.46);
  wallWork(art('act-ii'),1,-4.60,2.41,2.0,1.46);
  // Slatted canopy with small amber glass bulbs (no separate dynamic lights).
  for(const z of [-4.9,-1.5,1.9,5.1])box(0,3.42,z,14.1,.12,.12,wood);
  for(const z of [-.4,3.2])for(let i=0;i<=11;i++)mesh(new T.SphereGeometry(.038,6,4),warm,-6.4+i*1.16,3.24-Math.sin(Math.PI*i/11)*.20,z);
 }else if(type==='disco'){
  const violet=kit.emitter('#a375c6',.83),blue=kit.emitter('#67a8c7',.79),stage=mat('#3a3546',.55),rose=kit.emitter('#d7a18f',.5);
  // Large restrained symmetrical nightclub stage. Original campaign motion
  // screens retain native proportions and original opt-in media controls.
  label('AIR / NIGHT SESSION',0,3.78,-9.68,5.3,.34);
  roundedPanel(0,2.55,-9.69,4.54,1.79,.13,'#181922');
  for(const x of [-2.03,2.03])box(x,2.55,-9.605,.047,1.63,.028,violet);
  for(const y of [1.76,3.34])box(0,y,-9.605,4.08,.047,.028,blue);
  for(let j=0;j<9;j++){const h=.40+(j%3)*.25;box(-1.6+j*.40,2.45,-9.565,.076,h,.02,j%2?blue:violet)}
  box(0,.105,-7.95,7,.21,3.40,stage);
  box(0,.23,-6.23,6.8,.035,.035,rose);
  kit.rounded(0,.805,-7.30,4.05,1.08,1.31,dark,.065);
  box(0,1.37,-7.30,4.22,.09,1.42,brass);
  box(0,.90,-6.63,3.61,.045,.020,violet);
  for(const x of [-.91,.91]){box(x,1.438,-7.40,1.20,.064,.77,stage);kit.cylinder(x,1.50,-7.40,.29,.29,.022,metal,18)}
  for(let j=0;j<5;j++)kit.cylinder(-.30+j*.15,1.486,-6.90,.027,.027,.03,cream,8);
  addRoomPerson('post',0,-8.22,false,.22).rotation.y=Math.PI;
  const mb=mesh(new T.IcosahedronGeometry(.43,1),mat('#c8c8da',.27,.55),0,3.45,-2.4);rotating.push(mb);
  kit.link([0,3.86,-2.4],[0,4.20,-2.4],.014,metal);
  const floor=box(0,.027,-2.32,7.45,.045,7.20,stage);floor.name='Recessed dance floor';
  // Just twelve calmly illuminated surface tiles rather than 49.
  const mats=['#5b4976','#365a71'].map(c=>new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.25,roughness:.58}));
  for(let i=0;i<4;i++)for(let j=0;j<3;j++)floorLights.push(box(-2.73+i*1.82,.054,-4.68+j*2.36,1.76,.016,2.30,mats[(i+j)%2]));
  for(const x of [-3.56,3.56])box(x,.057,-2.34,.038,.014,7.10,blue);
  // Original physically mounted step-floor cue, not a screen-space sticker.
  const cue=label('STEP SESSION  /  WALK ONTO FLOOR',0,.084,.96,3.45,.28);cue.rotation.x=-Math.PI/2;cue.userData.visualOverlayOnly=true;
  for(const x of [-.73,.73]){for(const z of [-.30,.52])box(x,.073,z,1.08,.018,.032,rose);for(const sx of [-1,1])box(x+sx*.524,.073,.11,.032,.018,.82,rose);}
  // Two low-cost articulated dancers; DJ remains separate. Animation budget
  // throttled to ten updates/sec by room dispatcher.
  for(let j=0;j<2;j++)addRoomPerson(j?'photographer':'performer',-1.75+j*3.5,-1.58-j*1.3,true,.085);
  for(const side of [-1,1]){
   for(const z of [-2.0,2.8]){sofa(side*6.24,z,3.0,-side*Math.PI/2);table(side*5.08,z,.43,.45)}
   // Cloth acoustic panels with one continuous ceiling wash, no strobe.
   for(let i=0;i<7;i++)box(side*7.70,2.47,-5.84+i*.91,.095,1.57,.54,mat(i%2?'#595265':'#6a5877'));
   box(side*7.60,3.31,-3.05,.025,.036,6.18,side<0?violet:blue);
   const item=art(side<0?'haldirams-motion':'bestor');
   roundedPanel(side*5.58,2.7,-9.69,3.15,2.15,.10,'#171b23');
   if(item)workScreen(item,side*5.58,2.7,-9.60,2.94,1.94,{motion:true});
  }
  box(-5.65,.56,-8.25,3.8,1.06,1.15,wood);
  kit.rounded(-5.65,1.09,-8.25,4.0,.12,1.31,mat('#4f5962',.45),.045);
  box(-5.65,.66,-7.658,3.62,.045,.025,rose);
 }else if(type==='music'){
  const teal=mat('#456660',.72),sleeves=[mat('#ac7254',.82),teal,mat('#cfb582',.82),mat('#657178',.82)];
  // All sleeve faces are tiny abstract colour compositions created here;
  // no album, logo, artist or track name is invented or reproduced.
  label('AIR / RECORDS & LISTENING',0,3.37,-9.67,6.5,.37);
  arch(0,2.45,-9.71,2.9,1.69,teal,finish);
  label('LISTEN / EXPLORE',0,2.68,-9.67,2.10,.28);
  label('Original shop · portfolio soundtrack via existing controls',0,1.83,-9.67,2.58,.22);
  const discMat=mat('#22282b',.48),centerMat=brass;
  for(const side of [-1,1]){
   for(let i=0;i<2;i++){
    const x=side*(2.65+i*3.0),z=-8.82;
    box(x,.53,z,2.66,1.05,.80,wood);box(x,1.09,z,2.77,.075,.89,finish);
    for(let j=0;j<3;j++){
     const xx=x-.82+j*.82;box(xx,1.445,z-.05,.68,.59,.105,sleeves[(i+j)%4]);
     box(xx+.16,1.57,z+.01,.16,.17,.009,cream);
     const d=kit.cylinder(xx,1.45,z+.015,.24,.24,.018,discMat,14);d.rotation.x=Math.PI/2;
     const mid=kit.cylinder(xx,1.45,z+.027,.065,.065,.012,centerMat,12);mid.rotation.x=Math.PI/2;
    }
    box(x,.72,z+.415,2.38,.048,.024,brass);
   }
   // Slim original speaker columns and a quiet listening nook.
   box(side*6.35,.94,-3.4,1.24,1.85,.62,wood);
   for(const y of [.63,1.20]){const r=y<1?.27:.19;const d=kit.cylinder(side*6.35,y,-3.071,r,r,.045,discMat,18);d.rotation.x=Math.PI/2}
   sofa(side*5.75,1.65,2.85,-side*Math.PI/2);
   table(side*4.47,1.65,.47,.48);kit.plant(side*6.86,4.94,.30,1.05);
   for(let j=0;j<9;j++)box(side*7.74,2.5,-2.8+j*.53,.034,1.72,.25,wood);
  }
  // Realistic physical listening table with original turntable, arm and deck.
  kit.rounded(0,.52,-4.8,3.18,.98,1.5,wood,.065);
  kit.rounded(0,1.02,-4.8,3.32,.09,1.62,finish,.035);
  box(0,1.111,-4.8,1.36,.12,.96,discMat);
  kit.cylinder(-.12,1.18,-4.82,.36,.36,.035,discMat,20);
  kit.cylinder(-.12,1.204,-4.82,.055,.055,.012,centerMat,12);
  kit.link([.47,1.18,-5.08],[.30,1.23,-4.88],.023,brass);
  kit.link([.30,1.23,-4.88],[.12,1.19,-4.72],.015,brass);
  box(0,.60,-4.04,2.83,.045,.02,warm);
  for(const x of [-1.3,1.3])kit.rounded(x,1.087,-4.57,.48,.055,.29,cream,.018);
 }
}
