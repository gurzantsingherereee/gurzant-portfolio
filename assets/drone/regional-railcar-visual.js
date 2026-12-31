// Original visual shell for the actual 10m regional passenger carriages.
// Only static render geometry changes: existing doors, wheels, timetable,
// pivot, collision envelopes, guideway and camera remain exactly where they were.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createRailPassengers} from './regional-rail-passengers.js';
const HALF=5,W=2.32,HW=W/2,CL=HALF-.73,DOOR=.6;
const NAME=/^Actual scenic blue mountain passenger train [01]$/;
const material=(color,roughness=.55,metalness=.1)=>new T.MeshStandardMaterial({color,roughness,metalness});
function createSignMaterial(){if(typeof document==='undefined')return null;const c=document.createElement('canvas');c.width=512;c.height=128;const ctx=c.getContext('2d');if(!ctx)return null;ctx.fillStyle='#213949';ctx.fillRect(0,0,512,128);ctx.fillStyle='#efc27e';ctx.fillRect(0,0,512,6);ctx.fillStyle='#fff5e7';ctx.font='bold 46px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('AIR REGIONAL',256,50);ctx.font='24px sans-serif';ctx.fillText('SCENIC EXPRESS',256,98);const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;const mat=new T.MeshStandardMaterial({map,roughness:.85});return {mat,map};}
function buildKit({north=false}={}){
 const mats={ivory:material(0xe5d9c1,.38,.20),navy:material(0x173f5a,.36,.24),accent:material(0xce8643,.45,.16),metal:material(0x69787e,.42,.55),charcoal:material(0x1f2830,.77,.18),trim:material(0x303b43,.38,.24),seat:material(0x596b71,.92,0),cabin:material(0xbcb49f,.8,.08),glass:new T.MeshStandardMaterial({color:0x507e94,roughness:.21,metalness:.18,transparent:true,opacity:.52,depthWrite:false,side:T.DoubleSide}),wind:new T.MeshStandardMaterial({color:0x244e66,roughness:.20,metalness:.22}),light:new T.MeshStandardMaterial({color:0xffe9b1,emissive:0xffd39a,emissiveIntensity:.65,roughness:.26}),tail:new T.MeshStandardMaterial({color:0x991f2c,emissive:0x8a1520,emissiveIntensity:.35,roughness:.33})};
 // The original North Ridge express takes its visual language from contemporary
 // passenger rolling stock: continuous polished steel belt, broad windows,
 // contrasting dark cab and restrained amber safety stripe. No brand assets.
 if(north){mats.ivory.color.setHex(0xb9c7c9);mats.ivory.roughness=.39;mats.ivory.metalness=.38;mats.navy.color.setHex(0x174460);mats.navy.roughness=.35;mats.navy.metalness=.32;mats.accent.color.setHex(0xd2a252);mats.metal.color.setHex(0x72858c);mats.metal.roughness=.34;mats.metal.metalness=.68;mats.wind.color.setHex(0x345966);mats.wind.roughness=.16;mats.wind.metalness=.16;mats.glass.color.setHex(0x8fb8bf);mats.glass.opacity=.37;mats.trim.color.setHex(0x263943);mats.light.emissiveIntensity=1.15;}
 const doorNavy=north?mats.navy.clone():null; // Moving instanced door geometry has no baked color attribute.
 // The lofted nose uses one-sided polygons mirrored at each end; opaque
 // body material is double-sided so both curved surfaces shade correctly.
 for(const m of [mats.ivory,mats.navy,mats.wind])m.side=T.DoubleSide;
 const bins=new Map();const push=(g,m)=>{let a=bins.get(m);if(!a){a=[];bins.set(m,a);}if(g.index){const q=g.toNonIndexed();g.dispose();g=q;}bins.get(m).push(g)};
 function box(x,y,z,w,h,d,m){const g=new T.BoxGeometry(w,h,d);g.translate(x,y,z);push(g,m);}
 function quad(a,b,c,d,m){const p=new Float32Array([...a,...b,...c,...c,...b,...d]),g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,0,1,0,1,1,0,1,1],2));g.computeVertexNormals();push(g,m);}
 function cyl(x,y,z,r,h,m,axis='y',segments=8){const g=new T.CylinderGeometry(r,r,h,segments);if(axis==='z')g.rotateX(Math.PI/2);if(axis==='x')g.rotateZ(Math.PI/2);g.translate(x,y,z);push(g,m);}
 // Lower frame and real floor are continuous through the original doorway.
 box(0,.70,0,10,.26,2.30,mats.charcoal);box(0,.90,0,9.82,.06,2.26,mats.cabin);
 // True curved roof: polygonized 12-section rounded arch, flat side seam,
 // kept strictly within the original 2.6275m roof-equipment top.
 const arch=Array.from({length:13},(_,i)=>{const a=Math.PI*i/12;return{z:Math.cos(a)*1.145,y:2.40+Math.sin(a)*.18}});
 for(let i=1;i<arch.length;i++){const a=arch[i-1],b=arch[i];quad([-CL,a.y,a.z],[CL,a.y,a.z],[-CL,b.y,b.z],[CL,b.y,b.z],mats.navy);}
 // Rounded cab shoulders at both ends extend from same roof arch. No
 // opposing-facing train gets an oversized hood or altered guideway pivot.
 const rings=north?[{x:CL,scale:1,y:0},{x:4.58,scale:.985,y:-.015},{x:4.74,scale:.94,y:-.057},{x:4.84,scale:.86,y:-.10}]:[{x:CL,scale:1,y:0},{x:4.58,scale:.985,y:-.015},{x:4.84,scale:.94,y:-.057},{x:4.99,scale:.86,y:-.13}];
 for(const end of [-1,1])for(let j=1;j<rings.length;j++)for(let i=1;i<arch.length;i++){const a=arch[i-1],b=arch[i],l=rings[j-1],r=rings[j],A=[end*l.x,a.y+l.y,a.z*l.scale],B=[end*r.x,a.y+r.y,a.z*r.scale],C=[end*l.x,b.y+l.y,b.z*l.scale],D=[end*r.x,b.y+r.y,b.z*r.scale];if(end>0)quad(A,B,C,D,mats.navy);else quad(B,A,D,C,mats.navy);}
 for(const side of [-1,1]){
  // Actual transparent openings between posts, not a painted slab. Central
  // door gap 1.20m and header are same as legacy animated leaves.
  const z=side*(HW-.045),out=side*(HW-.014),band=[[-CL,-DOOR],[DOOR,CL]];
  for(const [a,b] of band){const mid=(a+b)/2,len=b-a;box(mid,1.13,z,len,.46,.085,mats.ivory);box(mid,1.43,out,len,.12,.034,mats.navy);box(mid,2.30,z,len,.19,.085,mats.ivory);box(mid,2.19,out,len,.075,.030,mats.navy);box(mid,1.26,out,len,.052,.025,mats.accent);}
  // Original windows occupy same approximate centers, with real frame
  // surrounds and flush blue tinted glass. A 5–7cm post closes each edge.
  const windows=north?[-3.54,-1.98,1.98,3.54]:[-3.65,-2,2,3.65],width=north?1.32:1.18,midY=1.805;
  for(const x of windows){box(x,midY-.35,z,width+.10,.064,.090,mats.trim);box(x,midY+.35,z,width+.10,.064,.090,mats.trim);for(const e of [-1,1])box(x+e*(width/2+.018),midY,z,.055,.71,.090,mats.trim);box(x,midY,side*(HW-.054),width,.64,.015,mats.glass);if(!north)box(x,midY,side*(HW-.027),.025,.64,.025,mats.trim);else box(x,midY-.31,side*(HW-.019),width+.08,.025,.03,mats.metal);}
  const infill=north?band.flatMap(([a,b])=>{let last=a;const out=[];for(const c of windows.filter(c=>c>a&&c<b)){out.push([last,c-width/2-.04]);last=c+width/2+.04;}out.push([last,b]);return out;}):[[-CL,-4.28],[-3.01,-2.64],[-1.36,-DOOR],[DOOR,1.36],[2.64,3.01],[4.28,CL]];
  for(const [a,b] of infill)if(b>a)box((a+b)/2,1.805,z,b-a,.71,.085,mats.ivory);
  if(north)for(const [a,b] of band){const mid=(a+b)/2,len=b-a;box(mid,1.385,out,len,.025,.025,mats.metal);box(mid,2.265,out,len,.036,.027,mats.metal);box(mid,1.01,out,len,.028,.026,mats.trim);}
  // Tall jambs match the legacy frame, and keep the moving open door area
  // empty between x=-.6 and x=.6. Steps are inset from platform envelope.
  box(0,2.38,side*(HW-.065),1.20,.14,.13,mats.ivory);for(const x of [-.64,.64]){box(x,1.60,side*(HW-.025),.065,1.43,.10,mats.trim);box(x,1.57,side*(HW-.083),.045,.85,.055,mats.accent);}box(0,.90,side*(HW-.06),1.19,.06,.12,mats.metal);
  // Below-window skirt, drainage seam and visible bogie assemblies.
  box(0,.78,side*(HW-.025),9.25,.15,.035,mats.navy);for(const x of [-3.15,3.15]){box(x,.57,side*.70,1.48,.26,.18,mats.charcoal);for(const dx of [-.48,.48]){box(x+dx,.54,side*.79,.36,.24,.10,mats.metal);cyl(x+dx,.69,side*.67,.10,.19,mats.trim);}}
  for(const x of [-1.1,1.1])box(x,.72,side*.56,.84,.24,.40,mats.trim);
  if(north){
   // Render-only underframe details aligned to the actual four axle positions.
   // Original instanced wheels and every moving door matrix remain untouched.
   for(const px of [-3.65,-2.65,2.65,3.65]){cyl(px,.525,side*.821,.185,.036,mats.metal,'z',10);cyl(px,.525,side*.847,.075,.023,mats.trim,'z',8);}
   for(const x of [-3.15,3.15]){box(x,.58,side*.84,1.34,.135,.075,mats.trim);for(const dx of [-.45,.45])cyl(x+dx,.72,side*.73,.085,.20,mats.metal,'y',8);}
   box(0,.61,side*.60,1.65,.24,.38,mats.charcoal);for(const x of [-.65,0,.65])box(x,.60,side*.801,.035,.15,.024,mats.metal);
   // Discrete mechanical service-door panel, vents and recessed stirrup.
   for(const px of [-3,3]){box(px,1.12,out,.37,.19,.021,mats.trim);for(let i=0;i<3;i++)box(px,1.06+i*.052,out+side*.013,.29,.013,.013,mats.metal);}
   for(const px of [-.71,.71])box(px,1.04,side*(HW-.038),.035,.21,.028,mats.metal);
  }
  // Tapered nose side: lower body and true dark cab-side glazing inside
  // the rounded face, not rectangular slabs extending the original length.
  for(const end of [-1,1]){const x0=end*CL,x1=end*4.87,z0=side*(HW-.019),z1=side*.99;quad([x0,.92,z0],[x1,.97,z1],[x0,1.49,z0],[x1,1.52,z1],mats.ivory);quad([x0,1.49,z0],[x1,1.52,z1],[x0,2.17,z0],[x1,2.16,z1],mats.wind);quad([x0,2.17,z0],[x1,2.16,z1],[x0,2.40,z0],[x1,2.34,z1],mats.navy);}
 }
 // Blunt tapered front profile, broad sloped windscreen, two lamps, grille,
 // narrow rubber bumper and wipers. Original car length is 10m; nothing
 // reaches past the original cab lamps (x=±5.0325m).
 for(const end of [-1,1]){if(north){
  // Sculpted original three-dimensional cab face with a raked windshield,
  // rounded side returns, fascia and bumper. Every level stays inside the
  // original length, width and height. The windshield is not a flat decal.
  const levels=[{y:.91,x:4.98,w:1.0},{y:1.12,x:5.0,w:1.025},{y:1.39,x:4.99,w:1.02},{y:1.52,x:4.97,w:1.0},{y:2.14,x:4.81,w:.96},{y:2.30,x:4.84,w:.91}];
  const step=[-1,-.74,-.025,.025,.74,1];const at=(l,z)=>[end*(l.x-.10*z*z),l.y,z*l.w];
  const edge=(a,b,w,d,m)=>{const v=new T.Vector3(...a),u=new T.Vector3(...b),delta=u.clone().sub(v),g=new T.BoxGeometry(w,delta.length(),d);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize()));g.translate(...v.add(u).multiplyScalar(.5).toArray());push(g,m);};
  for(let j=1;j<levels.length;j++){const a=levels[j-1],b=levels[j];for(let k=1;k<step.length;k++){const A=at(a,step[k-1]),B=at(a,step[k]),C=at(b,step[k-1]),D=at(b,step[k]);let m=j===4?(k===1||k===3||k===5?mats.trim:mats.wind):j===3?mats.navy:j===5?mats.navy:mats.ivory;quad(A,B,C,D,m);}
   // Narrow tapered side return closes the original nose shell seams.
   for(const side of [-1,1])quad(at(a,side),[end*4.87,a.y,side*.99],at(b,side),[end*4.87,b.y,side*.99],j===4?mats.wind:j===3||j===5?mats.navy:mats.ivory);
  }
  // Close the rounded roof-to-forehead transition using the exact final
  // arch ring; the old separate shell left daylight at the cab corner.
  const crown=levels.at(-1);for(let k=1;k<arch.length;k++){const a=arch[k-1],b=arch[k],u=[end*4.84,a.y-.10,a.z*.86],v=[end*4.84,b.y-.10,b.z*.86],c=at(crown,Math.max(-1,Math.min(1,u[2]/crown.w))),d=at(crown,Math.max(-1,Math.min(1,v[2]/crown.w)));quad(u,v,c,d,mats.navy);}
  // Windshield rubber perimeter, centre mullion, two rested wipers.
  const bottom=levels[3],top=levels[4];for(const c of [-.75,0,.75])edge(at(bottom,c),at(top,c),.035,.034,mats.trim);
  for(const level of [bottom,top])for(let i=1;i<step.length;i++)edge(at(level,step[i-1]),at(level,step[i]),.031,.034,mats.trim);
  for(const c of [-.45,.45])edge([end*4.96,1.55,c*.98],[end*4.89,1.71,(c+Math.sign(c)*.22)*.98],.022,.024,mats.trim);
  // Lamps have individual glass projectors and recessed graphite housings.
  for(const zz of [-.69,.69]){box(end*4.991,1.12,zz,.032,.17,.27,mats.trim);cyl(end*5.013,1.115,zz,.067,.027,mats.light,'x',12);cyl(end*4.998,1.32,zz,.038,.022,mats.tail,'x',10);}
  box(end*5.006,.91,0,.049,.105,1.73,mats.charcoal);box(end*5.004,1.005,0,.034,.16,.58,mats.trim);for(let i=0;i<4;i++)box(end*5.02,.951+i*.034,0,.013,.013,.51,mats.metal);
  for(let i=1;i<step.length;i++)edge(at(levels[2],step[i-1]),at(levels[2],step[i]),.029,.038,mats.accent);
  continue;
 }const x0=end*4.87,x1=end*4.995,x2=end*4.945,x3=end*4.885;
  quad([x1,.96,-.98],[x1,.96,.98],[x1,1.30,-1.02],[x1,1.30,1.02],mats.ivory);quad([x1,1.30,-1.02],[x1,1.30,1.02],[x2,1.49,-1.00],[x2,1.49,1.00],mats.navy);quad([x2,1.49,-1.00],[x2,1.49,1.00],[x3,2.18,-.94],[x3,2.18,.94],mats.wind);quad([x3,2.18,-.94],[x3,2.18,.94],[x0,2.33,-.88],[x0,2.33,.88],mats.navy);
  // Thin cab windscreen surround and wipers follow its gentle backward rake.
  for(const z of [-.985,.985])box(end*4.94,1.82,z,.10,.68,.055,mats.trim);box(end*4.927,1.85,0,.035,.64,.065,mats.trim);box(end*4.96,1.48,0,.045,.055,1.99,mats.trim);box(end*4.99,.88,0,.055,.10,1.72,mats.charcoal);box(end*5.0,1.02,0,.035,.16,.60,mats.trim);for(let j=0;j<4;j++)box(end*5.02,1.00+j*.035,0,.012,.014,.53,mats.metal);
  for(const z of [-.73,.73]){box(end*4.995,1.11,z,.035,.145,.26,mats.trim);box(end*5.01,1.11,z,.025,.10,.21,mats.light);box(end*4.995,1.33,z,.030,.065,.105,mats.tail);const g=new T.BoxGeometry(.028,.025,.37);g.rotateX(.55);g.translate(end*4.94,1.67,z*.65);push(g,mats.trim);}

 }
 // Original shallow rooftop equipment envelope: no overhead-clearance loss.
 for(const x of [-2.05,2.05]){box(x,2.602,0,1.34,.045,.58,mats.metal);for(let i=0;i<7;i++)box(x-.53+i*.175,2.624,0,.035,.007,.44,mats.charcoal);}
 box(0,2.597,0,.55,.042,.37,mats.trim);
 // Small seating cabin, visible from genuine window openings and open door.
 // Keep the original center doorway and aisle clear; these are rendered
 // details only (no new walking claims or altered original train collisions).
 box(0,.959,0,8.1,.035,1.95,mats.cabin);
 for(const side of [-1,1])for(const x of [-3.55,-2.15,2.15,3.55]){box(x,1.34,side*.70,1.08,.12,.57,mats.seat);box(x,1.73,side*.91,1.08,.65,.12,mats.seat);box(x,1.125,side*.72,.80,.28,.38,mats.charcoal);box(x+.48,1.55,side*.56,.045,.24,.35,mats.metal);}
 for(const x of [-3.2,-1.2,1.2,3.2])cyl(x,2.30,0,.026,1.12,mats.metal,'z');
 const sign=createSignMaterial();if(sign)for(const side of [-1,1]){const g=new T.PlaneGeometry(1.26,.315);if(side<0)g.rotateY(Math.PI);g.translate(side*2.20,1.11,side*(HW+.003));push(g,sign.mat);}
 // Bake deterministic restrained grime and brushing into existing merged
 // vertex colors instead of a new texture or shader draw. Darker skirt and
 // lower cab, subtle repeating panel variation; color remains linear.
 function finishMetal(g,m){if(!north||![mats.ivory,mats.navy,mats.metal,mats.trim,mats.charcoal].includes(m))return;const p=g.attributes.position,a=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),grime=Math.max(0,Math.min(1,(1.44-y)/.9)),grain=.014*Math.sin(x*18.5+z*8.3)+.017*Math.sin(x*3.9+z*17.3),shade=Math.max(.72,Math.min(1,.97-grime*.13+grain));a[i*3]=shade;a[i*3+1]=shade*(1-grime*.018);a[i*3+2]=shade*(1-grime*.044);}g.setAttribute('color',new T.BufferAttribute(a,3));m.vertexColors=true;}
 const parts=[];for(const [m,gs] of bins){const g=mergeGeometries(gs);gs.forEach(q=>q.dispose());if(!g)throw Error('Original railcar material merge failed');finishMetal(g,m);g.computeBoundingBox();g.computeBoundingSphere();parts.push({g,m});}
 const stats={draws:parts.length,triangles:parts.reduce((n,{g})=>n+g.attributes.position.count/3,0)};
 return {parts,mats,doorNavy,stats,dispose(){doorNavy?.dispose();parts.forEach(({g})=>g.dispose());Object.values(mats).forEach(m=>m.dispose());if(sign){sign.mat.dispose();sign.map.dispose();}}};
}
// A future through-service may change its service ID as surveyed lines are
// joined. Preserve this visual design if it still physically calls at both
// original North Ridge line endpoints; never infer it from a nearby railway.
export function northRidgeVisualLine(line){if(line?.plan?.serviceId==='north-ridge-west-through')return true;const ids=new Set((line?.stations||line?.plan?.stations||[]).map(s=>s.id));return ids.has('rail-westbound-transfer')&&ids.has('rail-west-ridge-market');}
// Idempotent and only affects explicitly named original scenic regional train
// groups. The older 15m straight commuter rolling stock remains distinct.
export function upgradeRegionalRailcars(shuttle,{passengerOptions}={}){if(!shuttle?.root||shuttle.railcarVisuals)return shuttle?.railcarVisuals||null;const groups=[];shuttle.root.traverse(o=>{if(o.isGroup&&(NAME.test(o.name)||o.userData?.cedarCoupledCoach===true))groups.push(o);});if(!groups.length)return null;const kit=buildKit(),northRoot=shuttle.lines?.find(northRidgeVisualLine)?.root||shuttle.northRidgeThrough?.root,northCars=northRoot?groups.filter(g=>g.parent===northRoot):[],northKit=northCars.length?buildKit({north:true}):null,records=[];
 for(const g of groups){const visual=northCars.includes(g)?northKit:kit,originals=[];for(const o of [...g.children]){const door=o.name==='Actual mountain station sliding doors'||o.name==='Moving door glazing',wheel=o.isInstancedMesh&&o.geometry?.type==='CylinderGeometry';if(door){originals.push({o,visible:o.visible,material:o.material});o.material=o.name==='Actual mountain station sliding doors'?(visual.doorNavy||visual.mats.navy):visual.mats.glass;continue;}if(wheel)continue;originals.push({o,visible:o.visible,material:o.material});o.visible=false;}
  const detail=new T.Group();detail.name='Original AIR regional scenic carriage detail';detail.userData.northRidgeVisual=visual===northKit;for(const {g:geo,m} of visual.parts){const o=new T.Mesh(geo,m);o.name='Regional carriage material detail';o.castShadow=false;o.receiveShadow=true;detail.add(o);}g.add(detail);records.push({g,detail,originals});}
 const passengers=createRailPassengers(groups,passengerOptions),priorUpdate=shuttle.update;
 const wrappedUpdate=function(t,state){const out=priorUpdate?.call(this,t,state);passengers.update(state);return out};shuttle.update=wrappedUpdate;
 const originalDispose=shuttle.dispose?.bind(shuttle);let disposed=false;const stats={...kit.stats,carriages:records.length,sharedGeometry:true,...(northKit?{northRidge:{...northKit.stats,carriages:northCars.length}}:{})};const result={stats,passengers,restore(){if(disposed)return;disposed=true;passengers.dispose();if(shuttle.update===wrappedUpdate)shuttle.update=priorUpdate;for(const {g,detail,originals} of records){g.remove(detail);for(const p of originals){p.o.visible=p.visible;p.o.material=p.material;}}kit.dispose();northKit?.dispose();delete shuttle.railcarVisuals;},records};shuttle.railcarVisuals=result;shuttle.dispose=()=>{result.restore();originalDispose?.();};return result;}
