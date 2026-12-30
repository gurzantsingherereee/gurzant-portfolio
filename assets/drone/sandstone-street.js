// Original Sandstone market court. The supplied highway and the original four
// stable courtyard houses are unchanged. Every additional mesh is local,
// surveyed on the actual loaded desert terrain; no fake transport destination.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {DESERT_SITE as SITE} from './continent-zoning.js';
import {createVillaProxyPalm} from './coastal-villa-finish.js';
import {meterProjectUV} from './desert-visuals.js';
const plots=[[-23,-6,7.4,5.8,4.1,Math.PI/2,'POTTERY','dome'],[23,-6,7.8,6.1,5.3,-Math.PI/2,'TEA HOUSE','terrace'],[-23,10,7.0,5.6,3.9,Math.PI/2,'WEAVERS','canopy'],[23,10,8.2,6.2,4.9,-Math.PI/2,'GRAIN SHOP','gable'],[-13,25,8.8,6.3,4.5,Math.PI,'CRAFT MARKET','arcade'],[13,25,7.6,5.8,3.8,Math.PI,'WATER & TOOLS','dome']];
const hash=(a,b)=>{let q=Math.sin(a*117.3+b*83.51)*31783.13;return q-Math.floor(q)};
const overlap=(a,b,m=.25)=>a.minX<b.maxX+m&&a.maxX>b.minX-m&&a.minZ<b.maxZ+m&&a.maxZ>b.minZ-m;
const hit=(a,x,z,r=.15)=>x>=a.minX-r&&x<=a.maxX+r&&z>=a.minZ-r&&z<=a.maxZ+r;
const dry=(p,x,z,r=.18)=>Number.isFinite(p.heightAt(x,z))&&p.continentSample(x,z)?.biome==='desert'&&!p.waterAt(x,z,r)&&!p.continentalRoadNear?.(x,z,r)&&!p.roadAt?.(x,z,{radius:r});
export function planSandstoneStreet(profile,old=[],design=null){const buildings=[],props=[],palms=[],all=[...old];let probes=0;
 for(const [i,[u,v,w,d,h,yaw,sign,style]] of (design?.plots||plots).entries()){
  const x=SITE.x+u,z=SITE.z+v,c=Math.abs(Math.cos(yaw)),s=Math.abs(Math.sin(yaw)),rx=(w/2+.36)*c+(d/2+1.0)*s,rz=(w/2+.36)*s+(d/2+1.0)*c,bounds={id:(design?.prefix||'sandstone')+'-frontage-'+i,kind:'sandstone-shop',minX:x-rx,maxX:x+rx,minZ:z-rz,maxZ:z+rz};
  if(all.some(o=>overlap(o,bounds,.78)))continue;let ys=[],safe=true;for(let a=bounds.minX;a<=bounds.maxX+.01;a+=.5)for(let b=bounds.minZ;b<=bounds.maxZ+.01;b+=.5){probes++;ys.push(profile.heightAt(a,b));if(!dry(profile,a,b,.55)||profile.capitalDevelopmentNear?.(a,b,.35))safe=false;}if(!safe||Math.max(...ys)-Math.min(...ys)>.24)continue;
  const y=Math.max(...ys)+.025;bounds.minY=Math.min(...ys)-.05;bounds.maxY=y+h+1.8;const q={id:bounds.id,x,z,y,w,d,h,yaw,sign,style,bounds};buildings.push(q);all.push(bounds);
 }
 // Furniture/market activity sits in surveyed side pockets, never in the
 // retained six metre central passage nor in door approaches/road.
 for(const [i,[u,v,style,rx,rz]] of (design?.props||[[-15,2,'cart',.95,.72],[15,2,'bench',.87,.45],[-8,17,'jars',.75,.58],[8,17,'shade',1.45,1.12],[-19,19,'bench',.87,.45],[19,19,'jars',.75,.58],[-13,14,'shade',1.45,1.12],[13,14,'shade',1.45,1.12]]).entries()){
  const x=SITE.x+u,z=SITE.z+v,bounds={id:(design?.prefix||'sandstone')+'-street-prop-'+i,kind:'sandstone-'+style,minX:x-rx,maxX:x+rx,minZ:z-rz,maxZ:z+rz};if(all.some(o=>overlap(o,bounds,.9)))continue;const ys=[];let safe=true;for(const a of [bounds.minX,x,bounds.maxX])for(const b of [bounds.minZ,z,bounds.maxZ]){probes++;const y=profile.heightAt(a,b);ys.push(y);if(!dry(profile,a,b,.5)||profile.capitalDevelopmentNear?.(a,b,.35))safe=false;}if(!safe||Math.max(...ys)-Math.min(...ys)>.20)continue;const y=Math.max(...ys)+.02;bounds.minY=Math.min(...ys)-.02;bounds.maxY=y+(style==='shade'?2.6:style==='cart'?1.12:style==='bench'?.82:.68);props.push({x,z,y,style,bounds});all.push(bounds);
 }
 // Date palms grow out of actual dry terrain and shade the outer houses,
 // not the approach road, paving corridor or door landing areas. Only
 // measured flexible-leaf trunk envelopes are rigid physical obstacles.
 for(const [i,[u,v]] of (design?.palms||[[-17,-16],[17,-16],[-32,1],[32,1],[-15,32],[15,32],[-4,21],[4,21]]).entries()){
  const x=SITE.x+u,z=SITE.z+v,y=profile.heightAt(x,z),scale=1.6+hash(i,33)*.6,r=.18*scale,bounds={id:(design?.prefix||'sandstone')+'-date-palm-'+i,kind:'sandstone-palm',minX:x-r,maxX:x+r,minZ:z-r,maxZ:z+r,minY:y-.01,maxY:y+3.23*scale};
  if(!dry(profile,x,z,r+1.2)||profile.capitalDevelopmentNear?.(x,z,r+1.4)||all.some(b=>overlap(b,bounds,2.1)))continue;let ok=true;for(const dx of [-r,0,r])for(const dz of [-r,0,r]){probes++;if(!dry(profile,x+dx,z+dz,.35)||Math.abs(y-profile.heightAt(x+dx,z+dz))>.08)ok=false;}if(!ok)continue;palms.push({x,z,y,scale,yaw:i*2.39,bounds});all.push(bounds);
 }
 return{buildings,props,palms,probes,solids:[...buildings.map(q=>q.bounds),...props.map(q=>q.bounds),...palms.map(q=>q.bounds)]};}

function atlas(buildings){const cv=document.createElement('canvas');cv.width=512;cv.height=128*buildings.length;const c=cv.getContext('2d');for(let i=0;i<buildings.length;i++){c.fillStyle=i%2?'#254e46':'#6e362a';c.fillRect(0,i*128,512,128);c.strokeStyle='#ead7a7';c.lineWidth=6;c.strokeRect?.(10,i*128+10,492,108);c.fillStyle='#f7e6b8';c.textAlign='center';c.textBaseline='middle';c.font='bold 41px serif';c.fillText(buildings[i].sign||'',256,i*128+65,462);}const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.needsUpdate=true;return tex;}
function arch(w,h){const r=w/2,s=new T.Shape();s.moveTo(-r,0);s.lineTo(r,0);s.lineTo(r,h-r);s.absarc(0,h-r,r,0,Math.PI,false);s.closePath();return new T.ExtrudeGeometry(s,{depth:.12,bevelEnabled:false,curveSegments:10});}
// The existing country terminal is 0.6m above desert terrain. A short,
// surveyed grade-matched stone apron physically connects the deck to ground.
// No ramp is built if the actual national road sampler is absent.
export function planSandstoneEntry(profile,old=[]){const x=SITE.x,z0=SITE.z-19,z1=SITE.z-10,half=2.25,road=profile.roadAt?.(x,z0,{radius:.01}),ground=profile.heightAt(x,z1);
 if(!road||road.kind!=='road'||!Number.isFinite(ground)||road.y<ground+.12||road.y-ground>.95)return null;const y0=road.y-.003,y1=ground+.037;
 const yAt=z=>y0+(y1-y0)*(z-z0)/(z1-z0);let checked=0;
 for(let z=z0;z<=z1;z+=.25)for(let a=x-half;a<=x+half;a+=.25){checked++;if(profile.waterAt(a,z,.2)||old.some(b=>hit(b,a,z,.1))||yAt(z)<profile.heightAt(a,z)-.025)return null;}
 return {x,z0,z1,half,y0,y1,checked,grade:Math.abs(y1-y0)/(z1-z0),sample(a,z){return Math.abs(a-x)<=half&&z>=z0&&z<=z1?{y:yAt(z),kind:'road',material:'stone',route:'sandstone-courtyard-access'}:null}};}
// Colour is shared by every near and distant frontage type so the LOD
// transition maintains the same recognisable building.
export function sandstoneFrontageFinish(style,i){
 const warm=['#dcbd90','#c99272','#e6d4b5','#be8b65','#bdb69a','#d6b27f'];
 const colors={dome:['#c49c6f','#f3d8a8','#5b7166'],terrace:['#deccac','#c59969','#69584d'],canopy:['#cfa78a','#ebd0aa','#8e5343'],gable:['#dcc19f','#a78264','#667773'],arcade:['#d2b280','#f0dab5','#788075']};
 const scheme=colors[style]||colors.dome;
 return{stone:new T.Color(scheme[0]).lerp(new T.Color(warm[i%warm.length]),.32),trim:scheme[1],accent:scheme[2]};
}
export function createSandstoneStreet(parent,{profile,anchor,old=[],maps,lite=false,customPlan=null,core=true,label=null}){
 const root=new T.Group();root.name=label||'Sandstone actual expanded courtyard street and public market';parent.add(root);const plan=customPlan||planSandstoneStreet(profile,old),entry=core?planSandstoneEntry(profile,[...old,...plan.solids]):null,parts=[[],[],[]],signs=[],mats=[];
 function place(g,color,bucket,x,y,z,yaw=0,rx=0,rz=0){if(g.index){const prev=g;g=g.toNonIndexed();prev.dispose();}g.rotateX(rx);g.rotateZ(rz);g.rotateY(yaw);g.translate(x-anchor.x,y,z-anchor.z);const vc=[],c=new T.Color(color);for(let i=0;i<g.attributes.position.count;i++)vc.push(c.r,c.g,c.b);g.setAttribute('color',new T.Float32BufferAttribute(vc,3));parts[bucket].push(g);}
 for(const [i,q] of plan.buildings.entries()){
  const {x,y,z,yaw,w,d,h,style}=q,c=Math.cos(yaw),s=Math.sin(yaw),{stone,trim,accent}=sandstoneFrontageFinish(style,i);
  function part(g,col,bucket,X,Y,Z,rx=0,rz=0){place(g,col,bucket,x+X*c+Z*s,y+Y,z-X*s+Z*c,yaw,rx,rz);}
  const box=(W,H,D,X,Y,Z,col,bucket=0,rx=0,rz=0)=>part(new T.BoxGeometry(W,H,D),col,bucket,X,Y,Z,rx,rz);
  const cy=(a,b,H,X,Y,Z,col,bucket=0,n=12)=>part(new T.CylinderGeometry(a,b,H,n),col,bucket,X,Y,Z);
  const baseY=q.y-q.bounds.minY;box(w+.22,baseY+.12,d+.20,0,-baseY/2,0,'#9e815e');box(w,h,d,0,h/2,0,stone);box(w+.22,.20,d+.2,0,h-.13,0,trim);
  // Store bays have real layered arched door frames, timber slats, mullions
  // and shadows. Private/craft workrooms are closed solids, no fake entry.
  const f=d/2+.04;for(const X of [-w*.31,0,w*.31]){
   const central=X===0,W=central?1.42:1.20,H=central?2.55:1.96,Y=central?.05:.48;
   part(arch(W+.26,H+.16),trim,0,X,Y,f);part(arch(W,H),central?'#523d2d':'#4a4138',1,X,Y+.05,f+.09);
   for(let j=-2;j<=2;j++)box(.055,H*.66,.07,X+j*(W/6),Y+.43*H,f+.235,central?'#a08058':'#c19a65',1);
   if(!central)for(let k=0;k<4;k++)box(W*.83,.045,.055,X,Y+.22+k*.28,f+.28,'#8d6540',1);
   else{for(const yy of [.41,1.18])box(W*.86,.085,.08,X,Y+yy,f+.25,'#b0915c',1);cy(.045,.045,.12,X+.36,Y+1.12,f+.28,'#caa060',1,8);}
   box(W+.34,.14,.25,X,Y-.035,f+.08,trim);
  }
  for(const X of [-w/2+.18,w/2-.18]){box(.22,h-.18,.28,X,h/2,f+.05,trim);for(let j=0;j<Math.floor(h/.48);j++)box(.27,.08,.32,X,.3+j*.48,f+.07,stone);}
  // Layered original jali-style decorative screens and door panels.
  // These are solid exterior doors, not fake accessible shop interiors.
  // Every ornament stays shallower than the existing shutter/awning.
  for(const X of [-w*.31,w*.31]){
   if(style==='dome'||style==='arcade'){for(const side of [-1,1])for(let k=-1;k<=1;k++){box(.048,.52,.033,X+k*.22,.98,f+.29,accent,1,0,side*.64);}for(const Y of [.69,1.51])box(.96,.045,.044,X,Y,f+.29,accent,1);}
   else{for(const side of [-1,1]){box(.14,1.20,.055,X+side*.44,1.18,f+.28,accent,1);box(.22,.045,.065,X+side*.44,1.70,f+.28,trim,1);}}
  }
  for(const X of [-.32,.32])for(const Y of [.72,1.63]){box(.47,.43,.048,X,Y,f+.27,accent,1);box(.36,.31,.05,X,Y,f+.30,'#66503b',1);}
  // Architectural return on rear walls: smaller fitted framed windows
  // under the cornice. No more entirely featureless rectilinear back wall.
  for(const X of [-w*.30,w*.30]){box(1.29,1.43,.10,X,1.63,-f-.045,trim,0);box(1.04,1.18,.085,X,1.63,-f-.114,accent,1);
   for(let j=-2;j<=2;j++)box(.045,1.03,.055,X+j*.18,1.63,-f-.17,'#80684d',1);box(1.41,.12,.21,X,.96,-f-.07,trim,0);}
  // Distinct clay belt and geometric (non-branded) ceramic inlay under
  // parapets, existing fascia dimensions retained.
  box(w*.92,.11,.10,0,h-.31,f+.015,accent,1);
  for(let j=0;j<Math.floor(w/.54);j++){const X=-w*.42+j*(w*.84/Math.floor(w/.54));box(.15,.15,.05,X,h-.29,f+.09,trim,1,0,Math.PI/4);}
  // Stone wall bands and side-window relief, projecting carved eaves and
  // chunky brackets, distinct taller shop balconies and roof forms.
  for(const sz of [-1,1]){box(w+.12,.13,.21,0,h-.46,sz*(d/2+.045),trim);for(let j=0;j<8;j++)box(.17,.22,.26,-w*.42+j*w*.12,h-.62,sz*(d/2+.035),stone);}
  for(const sx of [-1,1])for(const Z of [-d*.27,d*.27]){box(.19,1.12,1.31,sx*(w/2+.05),1.68,Z,trim);box(.12,.87,1.02,sx*(w/2+.17),1.68,Z,'#514133',1);for(let j=-2;j<=2;j++)box(.07,.85,.053,sx*(w/2+.24),1.68,Z+j*.17,'#9d7c50',1);}
  if(style==='terrace'||style==='gable'){
   for(const X of [-w*.28,w*.28]){part(arch(1.05,1.22),trim,0,X,h-1.88,f);part(arch(.83,1.04),'#496260',1,X,h-1.82,f+.12);for(let k=-2;k<=2;k++)box(.05,.65,.06,X+k*.16,h-1.38,f+.30,'#bc965f',1);}
   box(w*.79,.12,.76,0,h-2.0,f+.34,trim);for(let j=0;j<13;j++)box(.05,.55,.06,-w*.385+j*w*.064,h-1.69,f+.67,'#856843',1);box(w*.81,.09,.11,0,h-1.38,f+.67,trim);
  }
  for(const sx of [-1,1]){box(.16,.48,d, sx*(w/2-.10),h+.16,0,trim);box(w,.48,.16,0,h+.16,sx*(d/2-.10),trim);}
  // The two market styles have their own small stepped parapet caps,
  // which sit entirely within the reserved roof and lot envelope.
  if(style==='arcade'||style==='canopy'){for(let k=0;k<7;k++){const X=-w*.39+k*w*.13;box(w*.067,.18,.15,X,h+.48,d/2-.10,trim);box(w*.045,.08,.11,X,h+.61,d/2-.10,accent,1);}}
  if(style==='dome'){const rr=.89,points=[new T.Vector2(.96,0),new T.Vector2(.96,.18),new T.Vector2(rr,.45),new T.Vector2(.70,.76),new T.Vector2(.39,1.02),new T.Vector2(.06,1.14)];cy(1.0,1.04,.26,0,h+.12,-.85,stone);part(new T.LatheGeometry(points,lite?14:24),trim,0,0,h+.25,-.85);cy(.04,.07,.23,0,h+1.50,-.85,'#ae8156',1,8);}
  else if(style==='gable'){const shape=new T.Shape();shape.moveTo(-w*.39,0);shape.lineTo(w*.39,0);shape.lineTo(w*.24,.46);shape.lineTo(0,.83);shape.lineTo(-w*.24,.46);shape.closePath();part(new T.ExtrudeGeometry(shape,{depth:.32,bevelEnabled:false}),trim,0,0,h+.39,d/2-.28);}
  else if(style==='terrace'){box(w*.40,.97,d*.48,0,h+.49,-d*.19,stone);box(w*.43,.12,d*.50,0,h+1.00,-d*.19,trim);}
  // Pitched retractable market shade on real wooden rafters; one material
  // per grouped cloth/wood kit, no high cost light or emissive overlay.
  const shadeW=style==='arcade'||style==='canopy'?w*.91:w*.45;if(style==='arcade'||style==='canopy'||style==='dome'){
   for(let j=0;j<12;j++)box(shadeW/12+.02,.045,.86,-shadeW/2+(j+.5)*shadeW/12,2.94,f+.41,j%2?'#e4c99a':accent,2,.19);
   box(shadeW+.08,.11,.12,0,2.86,f+.81,'#64432e',1);for(const X of [-shadeW/2+.1,shadeW/2-.1]){box(.075,.75,.075,X,2.52,f+.72,'#654a35',1,0,.17);box(.08,.65,.08,X,2.52,f+.15,'#654a35',1);}
  }
  if(q.sign){const plane=new T.PlaneGeometry(Math.min(3.25,w*.57),.75),uv=plane.attributes.uv;for(let j=0;j<uv.count;j++)uv.setY(j,(plan.buildings.length-1-i+uv.getY(j))/plan.buildings.length);plane.rotateY(yaw);plane.translate(x-anchor.x+f*s+.03*s,y+3.22,z-anchor.z+f*c+.03*c);signs.push(plane.index?plane.toNonIndexed():plane);if(plane.index)plane.dispose();}
 }
 // Real stone pavement and marked walking passage; never claim a newly
 // drivable highway. Surface follows the sampled physical ground exactly.
 const pv=[],pc=[],puv=[];let paving=0;
 const tiles=(a,b,c,d)=>{for(let u=a;u<b;u+=1.15)for(let v=c;v<d;v+=.85){let X=Math.min(b,u+1.10),Z=Math.min(d,v+.80),p=[[SITE.x+u,SITE.z+v],[SITE.x+u,SITE.z+Z],[SITE.x+X,SITE.z+v],[SITE.x+X,SITE.z+Z]];if(p.some(([x,z])=>!dry(profile,x,z,.04)||[...old,...plan.solids].some(o=>hit(o,x,z,.04))))continue;const color=new T.Color('#c8b28b').lerp(new T.Color('#a89071'),hash(u,v)*.6);for(const i of [0,1,2,2,1,3]){const[x,z]=p[i];pv.push(x-anchor.x,profile.heightAt(x,z)+.036,z-anchor.z);pc.push(color.r,color.g,color.b);puv.push((x-anchor.x)*.6,(z-anchor.z)*.6);}paving+=2;}};
 if(core){tiles(-2.5,2.5,entry?-9.9:-16.5,22);tiles(-18,18,-1,2.0);tiles(-16,16,15,20);}
 if(entry){
  // Exact same planes are supplied to the ground/vehicle samplers. The
  // road disc remains the highest layer across the overlap, then the apron
  // slopes down continuously. Narrow taper skirts close the side profile.
  const {x,z0,z1,half}=entry;for(let z=z0;z<z1;z+=.5){const Z=Math.min(z+.5,z1),p=[[x-half,z],[x-half,Z],[x+half,z],[x+half,Z]],cc=new T.Color('#b6a083');for(const i of [0,1,2,2,1,3]){const[a,b]=p[i];pv.push(a-anchor.x,entry.sample(a,b).y,b-anchor.z);pc.push(cc.r,cc.g,cc.b);puv.push((a-anchor.x)*.6,(b-anchor.z)*.6);}paving+=2;
   for(const side of [-1,1]){const a=x+half*side,b=x+(half+.55)*side,verts=[[a,entry.sample(a,z).y,z],[a,entry.sample(a,Z).y,Z],[b,profile.heightAt(b,z)+.015,z],[b,profile.heightAt(b,Z)+.015,Z]];for(const i of (side===1?[0,1,2,2,1,3]:[0,2,1,2,3,1])){const [u,v,w]=verts[i];pv.push(u-anchor.x,v,w-anchor.z);pc.push(cc.r*.92,cc.g*.92,cc.b*.92);puv.push((u-anchor.x)*.6,(w-anchor.z)*.6);}paving+=2;}
  }
 }
 if(pv.length){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pv,3));g.setAttribute('color',new T.Float32BufferAttribute(pc,3));g.setAttribute('uv',new T.Float32BufferAttribute(puv,2));g.computeVertexNormals();parts[0].push(g);}
 for(const [i,q] of plan.props.entries()){
  const {x,y,z,style}=q;const box=(w,h,d,X,Y,Z,col,b=1)=>place(new T.BoxGeometry(w,h,d),col,b,x+X,y+Y,z+Z);
  const cy=(a,b,h,X,Y,Z,col,bucket=1)=>place(new T.CylinderGeometry(a,b,h,10),col,bucket,x+X,y+Y,z+Z);
  if(style==='bench'){box(1.63,.12,.57,0,.46,0,'#9e744c');for(const s of [-1,1]){box(.16,.45,.45,s*.62,.22,0,'#836951',0);box(.08,.30,.08,s*.70,.66,-.22,'#715739');}box(1.64,.18,.10,0,.72,-.24,'#b18a57');}
  else if(style==='cart'){box(1.68,.15,.85,0,.51,0,'#875734');for(const s of [-1,1]){place(new T.CylinderGeometry(.36,.36,.105,14), '#544b3d',1,x,y+.36,z+s*.58,0,Math.PI/2);box(.13,.33,.62,s*.67,.72,0,'#9f7748');}for(let k=0;k<6;k++)box(.25,.25,.27,-.5+(k%3)*.38,.78,-.18+Math.floor(k/3)*.36,k%2?'#c1a269':'#926b45');}
  else if(style==='jars'){for(let j=0;j<3;j++){const X=x-.43+j*.42,Z=z+(j%2)*.17,pts=[new T.Vector2(.13,0),new T.Vector2(.22,.12),new T.Vector2(.24,.34),new T.Vector2(.16,.45),new T.Vector2(.13,.52)];place(new T.LatheGeometry(pts,12),'#b66c47',1,X,y,Z);cy(.125,.125,.035,X-x,.48,Z-z,'#655a39');if(j!==1){const pv=[],uv=[];for(let k=0;k<9;k++){const angle=k*2.399,dx=Math.cos(angle),dz=Math.sin(angle),len=.14+hash(i,k)*.10,w=.036;for(const p of [[0,0,0],[dx*len*.4-dz*w,.10,dz*len*.4+dx*w],[dx*len,.16,dz*len],[0,0,0],[dx*len,.16,dz*len],[dx*len*.4+dz*w,.10,dz*len*.4-dx*w]]){pv.push(...p);uv.push(0,0);}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pv,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();place(g,'#738949',2,X,y+.50,Z);}}}
  else {for(const sx of [-1,1])for(const sz of [-1,1]){cy(.05,.065,2.45,sx*1.20,1.225,sz*.87,'#6f5438');}for(let j=0;j<8;j++)box(.32,.065,2.05,-1.12+j*.32,2.48,0,j%2?'#d3b47d':'#658578',2);box(1.26,.12,.63,0,.85,0,'#947043');for(const s of [-1,1]){box(.10,.85,.10,s*.51,.425,0,'#674a33');box(.81,.10,.28,s*.13,.43,s*.60,'#b09567');box(.09,.42,.12,s*.38,.21,s*.60,'#795b3c');}for(let j=0;j<4;j++)box(.24,.20,.22,-.42+j*.28,1.01,.06,j%2?'#aa8255':'#a45f38');}
 }
 let draws=0,triangles=0;for(let i=0;i<parts.length;i++){if(!parts[i].length)continue;const g=mergeGeometries(parts[i]);parts[i].forEach(q=>q.dispose());if(!g)continue;const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.95,side:i===2?T.DoubleSide:T.FrontSide});if(i===0&&maps){meterProjectUV(g,2);mat.map=maps.map;mat.normalMap=maps.normal;mat.normalScale.set(.60,.60);mat.roughnessMap=maps.arm;mat.aoMap=maps.arm;mat.aoMapIntensity=.4;}mats.push(mat);const mesh=new T.Mesh(g,mat);mesh.name='Sandstone street batched '+i;mesh.castShadow=!lite;mesh.receiveShadow=true;root.add(mesh);draws++;triangles+=g.attributes.position.count/3;}
 let signTex=null;if(signs.length){const g=mergeGeometries(signs);signs.forEach(q=>q.dispose());signTex=atlas(plan.buildings);const m=new T.MeshStandardMaterial({map:signTex,roughness:.94,side:T.DoubleSide});mats.push(m);const mesh=new T.Mesh(g,m);mesh.name='Sandstone original fictional craft storefront signs';root.add(mesh);draws++;triangles+=g.attributes.position.count/3;}
 // One shared existing original palm mesh kit; two instanced draws total,
 // stable across Low/High. Dry-place trees cast local shade, not rainforest.
 const palmBatches=[];if(plan.palms.length){const kit=createVillaProxyPalm(5783),trunkMat=new T.MeshStandardMaterial({color:'#96734d',roughness:1}),leafMat=new T.MeshStandardMaterial({vertexColors:true,color:'#bbc08e',roughness:.94,side:T.DoubleSide});mats.push(trunkMat,leafMat);const trunk=new T.InstancedMesh(kit.trunk,trunkMat,plan.palms.length),fronds=new T.InstancedMesh(kit.fronds,leafMat,plan.palms.length),dummy=new T.Object3D();trunk.name='Sandstone surveyed date palm trunks';fronds.name='Sandstone actual foliage crowns';fronds.userData.flexibleFoliage=true;
  for(const [i,t] of plan.palms.entries()){dummy.position.set(t.x-anchor.x,t.y,t.z-anchor.z);dummy.rotation.y=t.yaw;dummy.scale.setScalar(t.scale);dummy.updateMatrix();trunk.setMatrixAt(i,dummy.matrix);fronds.setMatrixAt(i,dummy.matrix);}for(const batch of [trunk,fronds]){batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();batch.castShadow=!lite;batch.receiveShadow=true;root.add(batch);palmBatches.push(batch);draws++;triangles+=(batch.geometry.index?.count??batch.geometry.attributes.position.count)/3*batch.count;}}
 return{root,plan,solids:plan.solids,sampleSurface:(x,z)=>entry?.sample(x,z)||null,stats:{entry:entry?{checked:entry.checked,grade:entry.grade}:null,buildings:plan.buildings.length,props:plan.props.length,palms:plan.palms.length,probes:plan.probes,paving,draws,triangles},dispose(){for(const o of root.children){o.geometry.dispose();if(o.isInstancedMesh)o.dispose();}mats.forEach(m=>m.dispose());signTex?.dispose();root.removeFromParent();root.clear();}};
}
