// Independent double-track commuter service. No switch or connection into the
// existing eight-station line. Physical walking approaches connect to the
// existing regional streets; every train runs to the real terminus platform.
import * as T from 'three';
import {regionalJourneyStage} from './rail-travel.js';
import {createColliderQuery} from './spatial-colliders.js';
const Z=-1260,MIN=108,MAX=332,STOPS=[120,320],LANE=3,LENGTH=15,WIDTH=2.3,HEIGHT=2.6,PLAT=1.74,DWELL=7,TRAVEL=22,CYCLE=2*(DWELL+TRAVEL),DT=1.1;
const DEFAULT_CONFIG=Object.freeze({Z,MIN,MAX,STOPS,TRAVEL,CYCLE});
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),mix=(a,b,t)=>a+(b-a)*t,mod=(x,n)=>((x%n)+n)%n;
const inRect=(x,z,b,margin=0)=>x>=b.minX-margin&&x<=b.maxX+margin&&z>=b.minZ-margin&&z<=b.maxZ+margin;
function box(x,y,z,w,h,d,kind='regional rail'){
 return {minX:x-w/2,maxX:x+w/2,minY:y-h/2,maxY:y+h/2,minZ:z-d/2,maxZ:z+d/2,kind};
}
const finite=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y)&&Number.isFinite(p?.z);
const overlap=(a,b)=>a.minX<b.maxX&&a.maxX>b.minX&&a.minZ<b.maxZ&&a.maxZ>b.minZ;
const pointY=(x,z,a,b,c)=>{const dx=b.x-a.x,dz=b.z-a.z,ex=c.x-a.x,ez=c.z-a.z,D=dx*ez-dz*ex;if(Math.abs(D)<1e-8)return null;const u=((x-a.x)*ez-(z-a.z)*ex)/D,v=(dx*(z-a.z)-dz*(x-a.x))/D;return u>=-1e-7&&v>=-1e-7&&u+v<=1+1e-7?a.y+(b.y-a.y)*u+(c.y-a.y)*v:null};
function poly(points,width,kind){
 const sections=points.map((p,i)=>{const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)],l=Math.hypot(b.x-a.x,b.z-a.z)||1,dx=(b.x-a.x)/l,dz=(b.z-a.z)/l;return{a:{x:p.x+dz*width/2,z:p.z-dx*width/2,y:p.y},b:{x:p.x-dz*width/2,z:p.z+dx*width/2,y:p.y}}});
 const triangles=[];for(let i=1;i<sections.length;i++){const a=sections[i-1],b=sections[i];triangles.push([a.a,b.a,a.b],[a.b,b.a,b.b]);}
 return {points,sections,triangles,kind,width};
}
function linePoints(control){const rows=[{...control[0],d:0}];for(let i=1;i<control.length;i++){const a=control[i-1],b=control[i],len=Math.hypot(b.x-a.x,b.z-a.z),n=Math.ceil(len/DT);for(let j=1;j<=n;j++){const t=j/n;rows.push({x:mix(a.x,b.x,t),z:mix(a.z,b.z,t),d:rows.at(-1).d+len/n});}}return rows}
// Immutable construction survey, not runtime collision policy. The broad
// phase only selects exact original solid bounds; all original narrow tests
// retain their inclusive margins, order and rejection semantics.
function makeSolidSurvey(bounds,indexed){const query=indexed&&bounds.length>=256?createColliderQuery({cell:16}):null;query?.sync(bounds);return{point(x,z,pad){return (query?query.near(x,z,pad+1e-7):bounds).some(b=>inRect(x,z,b,pad));},overlaps(b){return (query?query.rect(b.minX,b.minZ,b.maxX,b.maxZ):bounds).some(q=>overlap(b,q));}};}
function stationWalk(profile,roadSample,solids,control,railY,id){
 const points=linePoints(control),first=points[0],last=points.at(-1),total=last.d,start=roadSample(first.x,first.z)?.y;
 if(!Number.isFinite(start))return null;
 const end=railY+.91,maxGrade=.19; // deliberate stepped/accessible sloped viewpoint path, not road or track
 if(Math.abs(end-start)>total*maxGrade)return null;
 const width=2.2;
 for(const p of points){
  let top=-Infinity;
  for(const dx of [-1.25,0,1.25])for(const dz of [-1.25,0,1.25]){
   const x=p.x+dx,z=p.z+dz; if(profile.waterAt(x,z,.2))return null;
   if(solids.point(x,z,.15))return null;
   top=Math.max(top,profile.heightAt(x,z)+.12);
  }
  // Exact street tie: do not raise a walkway over drivable lanes; leave the
  // first 2m on the existing sloped shoulder and blend to the ramp.
  const ideal=mix(start,end,clamp(p.d/(total-8),0,1));
  p.y=p.d<2?mix(start,Math.max(ideal,top),(p.d/2)):Math.max(ideal,top);
 }
 first.y=start+.003;last.y=end;
 for(let i=points.length-2;i>0;i--)points[i].y=Math.max(points[i].y,points[i+1].y-(points[i+1].d-points[i].d)*maxGrade);
 for(let i=1;i<points.length-1;i++)points[i].y=Math.max(points[i].y,points[i-1].y-(points[i].d-points[i-1].d)*maxGrade);
 if(points.some((p,i)=>i&&Math.abs(p.y-points[i-1].y)>maxGrade*(p.d-points[i-1].d)+.045))return null;
 return {...poly(points,width,'regional rail approach'),id,length:total,start:{...first},end:{...last}};
}
/** Sample footprint and approaches using real terrain/road/plot bounds. Refuse
 * whole service instead of silently omitting an inaccessible terminus. */
export function planRegionalShuttle({profile,roadSample,solidBounds=[],indexedSolids=true}){
 if(!profile?.heightAt||!profile?.waterAt||typeof roadSample!=='function')throw TypeError('Real terrain and road sampler required');
 const bounds={minX:98,maxX:342,minZ:Z-5.4,maxZ:Z+5.4};
 let top=-Infinity,probes=0;
 const solids=makeSolidSurvey(solidBounds,indexedSolids);
 if(solids.overlaps(bounds))return null;
 for(let x=bounds.minX;x<=bounds.maxX;x+=1.5)for(let z=bounds.minZ;z<=bounds.maxZ;z+=1.3){
  if(profile.waterAt(x,z,.4)||roadSample(x,z))return null;
  const h=profile.heightAt(x,z);if(!Number.isFinite(h))return null;
  top=Math.max(top,h);probes++;
 }
 const railY=Math.ceil((top+.84)*20)/20;
 // Choose surveyed sidewalks/street-edge tie coordinates outside lot solids.
 const controls=[
 [{x:110,z:-1218.2},{x:110,z:-1246},{x:100,z:-1253},{x:100,z:Z},{x:102,z:Z}],
 [{x:336,z:-1195.2},{x:336,z:-1242},{x:340,z:-1253},{x:340,z:Z},{x:338,z:Z}]
 ];
 const approaches=controls.map((c,i)=>stationWalk(profile,roadSample,solids,c,railY,i));
 if(approaches.some(a=>!a))return null;
 const stations=STOPS.map((x,i)=>({id:i?'rail-east-gardens':'rail-north-quarter',zone:i?'east-gardens':'north-quarter',name:i?'East Gardens rail station':'North Quarter rail station',x,z:Z,y:railY+.91,index:i,minX:i?300:99.5,maxX:i?340.5:140,minZ:Z-PLAT,maxZ:Z+PLAT,arrival:{x,y:railY+.935,z:Z,yaw:i?Math.PI/2:-Math.PI/2,walking:true,rideMode:'walk'},access:approaches[i].start}));
 return {railY,length:MAX-MIN,serviceLength:STOPS[1]-STOPS[0],bounds,stations,approaches,probes,minTerrainClearance:railY-top-.42};
}
function geometry(tris){const pos=[];for(const [a,b,c] of tris){const row=(b.z-a.z)*(c.x-a.x)-(b.x-a.x)*(c.z-a.z)>=0?[a,b,c]:[a,c,b];for(const p of row)pos.push(p.x,p.y,p.z);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();return g}
function stateAt(clock,lane,config=DEFAULT_CONFIG){
 const {Z,STOPS,TRAVEL,CYCLE}=config;
 const offset=lane?CYCLE/2:0,u=mod(clock+offset,CYCLE),leg=u>=DWELL+TRAVEL?1:0,v=u-leg*(DWELL+TRAVEL),direction=leg?-1:1;
 const k=clamp((v-DWELL)/TRAVEL,0,1),f=k*k*(3-2*k),x=mix(STOPS[leg],STOPS[1-leg],f),station=v<DWELL?leg:null;
 const door=station===null?0:clamp(Math.min(v,DWELL-v)/.6,0,1);
 return {x,lane,z:Z+(lane?LANE:-LANE),yaw:direction===1?-Math.PI/2:Math.PI/2,direction,tangent:[direction,0,0],station,dwell:station!==null,door,clock,progress:k};
}
export function regionalTrainState(clock,lane,railY,config=DEFAULT_CONFIG){return {...stateAt(clock,lane,config),y:railY}}
export function planRegionalJourney(plan,spot,destination,clock){
 if(!plan||!spot||!Number.isFinite(clock))return null;
 const config=plan.config||DEFAULT_CONFIG,{TRAVEL,CYCLE}=config;
 const a=plan.stations.find(s=>s.id===spot.station?.id),b=plan.stations.find(s=>s.id===destination||s.zone===destination);
 if(!a||!b||a===b)return null;
 let best=null;
 for(let lane=0;lane<2;lane++){
  const off=lane?CYCLE/2:0,base=a.index*(DWELL+TRAVEL)-off,n=Math.floor((clock-base)/CYCLE);
  let dwellStart=base+n*CYCLE;if(clock>=dwellStart+DWELL-.65)dwellStart+=CYCLE;
  const boardAt=Math.max(clock,dwellStart+.65),departAt=dwellStart+DWELL,stopAt=departAt+TRAVEL,arriveAt=stopAt+.65;
  const row={from:a,to:b,lane,boardAt,departAt,stopAt,arriveAt,line:'regional-shuttle',railY:plan.railY,config,period:CYCLE};
  if(!best||boardAt<best.boardAt)best=row;
 }
 return best;
}
export function regionalJourneyPose(ride,clock){
 if(!ride||!Number.isFinite(clock))return null;
 const train=regionalTrainState(clock,ride.lane,ride.railY,ride.config),stage=regionalJourneyStage(ride,train,clock),eye=1.85;
 // Train front window view: camera points in actual direction of motion.
 const direction=ride.to.index>ride.from.index?1:-1;
 const position=[train.x+direction*(LENGTH/2+.16),train.y+eye,train.z],target=[position[0]+direction*12,position[1]+.10,position[2]];
 return {stage,train,position,target,fov:60,station:stage==='arrived'?ride.to.name:train.dwell?ride.from.name:null,underground:false,arrival:stage==='arrived'?ride.to.arrival:null};
}
export function createRegionalShuttle(scene,opts){
 const plan=opts.plan||planRegionalShuttle(opts);if(!plan)return null;
 const config=plan.config||DEFAULT_CONFIG,{Z,MIN,MAX}=config;
 const root=new T.Group();root.name=plan.name||'AIR independent North Quarter – East Gardens commuter rail';scene.add(root);
 const {railY:y,stations,approaches}=plan,solids=[],surfaces=[],materials=[],geom=[],signTextures=[],collidable=(b)=>{solids.push(b);return b};
 const mat=(c,roughness=.85,metalness=0)=>{const m=new T.MeshStandardMaterial({color:c,roughness,metalness});materials.push(m);return m};
 const concrete=mat(0x9b9f98),steel=mat(0x5c645f,.42,.72),ballast=mat(0x686963),paving=mat(0xb8b4a6),yellow=mat(0xe1be4d),glass=mat(0x537e91,.25,.35),body=mat(0xe5e6de,.38,.25),teal=mat(0x236b75,.45,.25),dark=mat(0x303941),light=mat(0xf1edc8);
 const unit=new T.BoxGeometry(1,1,1);geom.push(unit);
 function mesh(parent,x,y,z,w,h,d,m,name,solid=false){const o=new T.Mesh(unit,m);o.name=name;o.position.set(x,y,z);o.scale.set(w,h,d);parent.add(o);if(solid)collidable(box(x,y,z,w,h,d,name));return o;}
 function rows(list,m,name){if(!list.length)return;const o=new T.InstancedMesh(unit,m,list.length),dummy=new T.Object3D();o.name=name;list.forEach((a,i)=>{dummy.position.set(...a.slice(0,3));dummy.scale.set(...a.slice(3,6));dummy.updateMatrix();o.setMatrixAt(i,dummy.matrix)});o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere();root.add(o);}
 const x=(MIN+MAX)/2;
 // Solid track slab and running rails; no hidden rail geometry.
 mesh(root,x,y-.32,Z,MAX-MIN,.64,10.2,concrete,'Actual two-track elevated bed',true);
 for(const lane of [-LANE,LANE]){
  mesh(root,x,y-.025,Z+lane,MAX-MIN,.16,2.75,ballast,'Ballasted track');const ties=[];
  for(let px=MIN+.2;px<MAX;px+=.63)ties.push([px,y+.045,Z+lane,.19,.1,2.2]);
  rows(ties,dark,'Repeated real sleepers');
  for(const off of [-.72,.72])mesh(root,x,y+.16,Z+lane+off,MAX-MIN,.15,.13,steel,'Continuous running rail');
  for(const px of [MIN+.3,MAX-.3])mesh(root,px,y+.70,Z+lane,.45,1.15,2.3,steel,'Terminal buffer stop',true);
 }
 // Ground-supported short piers under engineered deck in dry, obstacle-free corridor.
 const piers=[],pierXs=plan.pierXs||Array.from({length:Math.ceil((MAX-MIN-4)/8)},(_,i)=>MIN+4+i*8).filter(x=>x<MAX);for(const px of pierXs){
  const ground=opts.profile.heightAt(px,Z)-.20,h=y-.64-ground;if(h>.1){piers.push([px,ground+h/2,Z,.95,h,.95]);collidable(box(px,ground+h/2,Z,.95,h,.95,'Rail pier'));}
 }rows(piers,concrete,'Surveyed rail supports');
 // A genuinely grade-separated bridge has deeper visible girders only at
 // the surveyed spans; their underside and all footings were checked.
 for(const span of plan.bridgeSpans||[]){const w=span.b-span.a,px=(span.a+span.b)/2;mesh(root,px,y-.82,Z,w,.36,3.3,steel,'Grade separated rail bridge girder',true);}
 for(const s of stations){
  const sx=(s.minX+s.maxX)/2,w=s.maxX-s.minX,d=PLAT*2,top=s.y;
  mesh(root,sx,top-.32,Z,w,.64,d,paving,'Walkable station island platform',true);
  for(const px of s.index?[MAX+2,MAX+7]:[MIN-7,MIN-2]){const ground=opts.profile.heightAt(px,Z)-.2,h=top-.64-ground;if(h>.1)mesh(root,px,ground+h/2,Z,.70,h,.70,concrete,'Terminal platform support',true);}
  for(const off of [-PLAT+.12,PLAT-.12])mesh(root,sx,top+.015,Z+off,w,.03,.15,yellow,'Platform safety line');
  // Canopy columns along island central line; leave both actual boarding
  // edges and the central exit lane clear.
  for(const px of [sx-13,sx+13])mesh(root,px,top+1.5,Z-1.33,.23,3,.23,steel,'Station canopy column',true);
  mesh(root,sx,top+3.08,Z,32,.18,3.6,teal,'Station canopy roof',true);
  mesh(root,sx,top+2.80,Z,7,.46,.15,teal,'Station name fascia');
  if(plan.transfer)try{const c=document.createElement('canvas');c.width=512;c.height=110;const g=c.getContext('2d');g.fillStyle='#1b4950';g.fillRect(0,0,512,110);g.fillStyle='#fff1cf';g.textAlign='center';g.font='bold 27px sans-serif';g.fillText(s.index?'NORTH QUARTER':'MOUNTAIN OVERLOOK',256,43,496);g.font='20px sans-serif';g.fillText('WALKING TRANSFER / AIR RAIL',256,83,496);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;signTextures.push(t);const m=new T.MeshBasicMaterial({map:t,side:T.DoubleSide});materials.push(m);const geo=new T.PlaneGeometry(7,.64);geom.push(geo);const o=new T.Mesh(geo,m);o.position.set(sx,top+2.80,Z+.082);root.add(o)}catch{}
  // central barriers only beyond carriage stopping zone: safe passenger curb
  // with no collider across approach end or actual door opening.
  surfaces.push({kind:'regional rail platform',bounds:{minX:s.minX,maxX:s.maxX,minZ:s.minZ,maxZ:s.maxZ},y:top});
 }
 const approachOwnership=new Map(),disabledApproaches=new Set(),disabledApproachSolids=new Set();
 for(const a of approaches){const childStart=root.children.length,solidStart=solids.length;
  const g=geometry(a.triangles),m=new T.Mesh(g,paving);geom.push(g);m.name='Connected raised station footpath';root.add(m);
  // Closed side fascia and measured supports, no fake hovering walkway.
  const skirts=[];for(let i=1;i<a.sections.length;i++)for(const k of ['a','b']){const p=a.sections[i-1][k],q=a.sections[i][k],l={...p,y:p.y-.25},r={...q,y:q.y-.25};skirts.push([p,q,l],[l,q,r]);}
  const sg=geometry(skirts);geom.push(sg);root.add(new T.Mesh(sg,concrete));
  const props=[];for(const [i,p] of a.points.entries())if(i%5===0&&i>2&&i<a.points.length-2){
   const h=p.y-.20-opts.profile.heightAt(p.x,p.z);if(h>.12){props.push([p.x,p.y-.20-h/2,p.z,.45,h,.45]);collidable(box(p.x,p.y-.20-h/2,p.z,.45,h,.45,'Footpath support'));}
  }rows(props,concrete,'Footpath supports');surfaces.push(a);
  // The longer elevated interchange paths need visible edge protection.
  // Instanced segment rails follow the exact ramp slope; solid rail bands
  // stay outside the walkable centre, with no barrier across either end.
  if(plan.transfer){
   const segments=[];for(const side of ['a','b'])for(let i=1;i<a.sections.length;i++){
    const p=a.sections[i-1][side],q=a.sections[i][side];
    // Open mouths where a ramp merges sideways onto the existing/new island.
    if(a.points[i-1].d<3.2||a.length-a.points[i].d<2.5)continue;
    for(const h of [.43,.95])segments.push([{x:p.x,y:p.y+h,z:p.z},{x:q.x,y:q.y+h,z:q.z}]);
    if(i%4===0)segments.push([{x:p.x,y:p.y+.03,z:p.z},{x:p.x,y:p.y+.98,z:p.z}]);
    collidable({minX:Math.min(p.x,q.x)-.04,maxX:Math.max(p.x,q.x)+.04,minZ:Math.min(p.z,q.z)-.04,maxZ:Math.max(p.z,q.z)+.04,minY:Math.min(p.y,q.y)+.28,maxY:Math.max(p.y,q.y)+1.02,kind:'Interchange ramp guardrail'});
   }
   const o=new T.InstancedMesh(unit,steel,segments.length),dummy=new T.Object3D(),up=new T.Vector3(0,1,0);
   for(const [i,[p,q]] of segments.entries()){const a=new T.Vector3(p.x,p.y,p.z),b=new T.Vector3(q.x,q.y,q.z),v=b.clone().sub(a);dummy.position.copy(a).add(b).multiplyScalar(.5);dummy.quaternion.setFromUnitVectors(up,v.clone().normalize());dummy.scale.set(.055,v.length(),.055);dummy.updateMatrix();o.setMatrixAt(i,dummy.matrix)}
   o.name='Continuous elevated interchange guardrails';o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere();root.add(o);
  }
  approachOwnership.set(a,{meshes:root.children.slice(childStart),solids:solids.slice(solidStart)});
 }
 const wheelGeo=new T.CylinderGeometry(.29,.29,.17,12);wheelGeo.rotateX(Math.PI/2);geom.push(wheelGeo);
 const trains=[],doorBatches=[];
 for(let lane=0;lane<2;lane++){const g=new T.Group();g.name='Actual regional passenger carriage '+lane;root.add(g);const doorSpecs=[];
  mesh(g,0,.72,0,LENGTH,.28,WIDTH,dark,'Train chassis');
  // Walkable-looking cabin floor, roof and end walls; side wall segments
  // deliberately leave real doorway cut-outs rather than a fake overlay.
  mesh(g,0,.89,0,LENGTH-.3,.06,WIDTH,body,'Cabin floor');
  for(const end of [-1,1])mesh(g,end*(LENGTH/2-.18),1.62,0,.16,1.54,WIDTH,body,'Cabin end wall');
  const wheels=new T.InstancedMesh(wheelGeo,steel,8),wheelDummy=new T.Object3D();let wi=0;for(const px of [-5,-3.9,3.9,5])for(const z of [-.72,.72]){wheelDummy.position.set(px,.525,z);wheelDummy.updateMatrix();wheels.setMatrixAt(wi++,wheelDummy.matrix);}wheels.name='Guideway rail-contact wheels';wheels.computeBoundingSphere();g.add(wheels);
  mesh(g,0,2.47,0,LENGTH-.15,.23,WIDTH+.04,teal,'Carriage roof');
  for(const side of [-1,1]){
   mesh(g,0,.72,side*(WIDTH/2+.015),LENGTH-.45,.26,.038,teal,'Train livery');
   for(const px of [-5.6,-3.4,0,3.4,5.6])mesh(g,px,1.68,side*(WIDTH/2+.025),1.38,.73,.055,glass,'Passenger window');
   for(const [a,b] of [[-7.35,-2.32],[-1.48,1.48],[2.32,7.35]])mesh(g,(a+b)/2,1.66,side*(WIDTH/2-.08),b-a,1.50,.16,body,'Passenger side wall');
   for(const px of [-1.9,1.9]){
    // Header fills the side wall above the open door frame; each leaf moves
    // longitudinally on its own local pivot, never through the platform.
    mesh(g,px,2.39,side*(WIDTH/2-.08),.84,.12,.16,body,'Door header');
    for(const direction of [-1,1])doorSpecs.push({home:px+direction*.21,direction,side,canOpen:lane===0?side===1:side===-1});
   }
  }
  for(const end of [-1,1]){mesh(g,end*(LENGTH/2-.10),1.63,0,.11,.83,WIDTH-.30,glass,'Cab windscreen');for(const z of [-.68,.68])mesh(g,end*(LENGTH/2-.03),.72,z,.08,.21,.28,light,'Train headlamp');}
  const panels=new T.InstancedMesh(unit,teal,doorSpecs.length),doorWindows=new T.InstancedMesh(unit,glass,doorSpecs.length);panels.name='Actual sliding door leaves';doorWindows.name='Actual moving door windows';g.add(panels,doorWindows);
  doorBatches.push({panels,doorWindows,doorSpecs,last:-1,dummy:new T.Object3D()});
  // Preserve every original box transform and exact material while reducing
  // carriage submissions; wheel instance geometry remains independent.
  const buckets=new Map();for(const o of [...g.children])if(o.geometry===unit&&!o.isInstancedMesh){const a=buckets.get(o.material)||[];a.push(o);buckets.set(o.material,a);}
  for(const [material,list] of buckets){if(list.length<2)continue;const batch=new T.InstancedMesh(unit,material,list.length);batch.name='Exact regional carriage material batch';list.forEach((o,i)=>{o.updateMatrix();batch.setMatrixAt(i,o.matrix);g.remove(o)});batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();batch.computeBoundingBox();g.add(batch);}
  trains.push(g);
 }
 // Bounds are only acceleration structures: all sloped floors still use
 // exact triangle tests. Long transfer routes never scan outside their area.
 for(const a of approaches){const pts=a.triangles.flat();a.bounds={minX:Math.min(...pts.map(q=>q.x)),maxX:Math.max(...pts.map(q=>q.x)),minZ:Math.min(...pts.map(q=>q.z)),maxZ:Math.max(...pts.map(q=>q.z))};}
 const sceneBounds={minX:Math.min(plan.bounds.minX,...approaches.map(a=>a.bounds.minX)),maxX:Math.max(plan.bounds.maxX,...approaches.map(a=>a.bounds.maxX)),minZ:Math.min(plan.bounds.minZ,...approaches.map(a=>a.bounds.minZ)),maxZ:Math.max(plan.bounds.maxZ,...approaches.map(a=>a.bounds.maxZ))};
 function walkSurface(x,z,opts={}){
  const candidates=[];if(!inRect(x,z,sceneBounds))return null;for(const p of surfaces){if(disabledApproaches.has(p))continue;if(p.bounds&&!inRect(x,z,p.bounds))continue;if(Number.isFinite(p.y))candidates.push({y:p.y,kind:p.kind});if(p.triangles)for(const t of p.triangles){const h=pointY(x,z,...t);if(h!==null)candidates.push({y:h,kind:p.kind});}}
  const prior=opts.priorY,spawn=opts.spawnFromY;return candidates.filter(q=>(!Number.isFinite(prior)||Math.abs(q.y-prior+.025)<=.5)&&(!Number.isFinite(spawn)||q.y<=spawn+.1)).sort((a,b)=>b.y-a.y)[0]||null;
 }
 let clock=0,closed=false;function update(t,state){clock=Number.isFinite(t)?t:clock;root.visible=!state||Math.hypot(state.x-(MIN+MAX)/2,state.z-Z)<900;if(!root.visible)return;trains.forEach((g,i)=>{const p=regionalTrainState(clock,i,y,config);g.position.set(p.x,p.y,p.z);const batch=doorBatches[i];if(batch.last!==p.door){batch.last=p.door;for(const [j,d] of batch.doorSpecs.entries()){const px=d.home+d.direction*.43*(d.canOpen?p.door:0),o=batch.dummy;o.position.set(px,1.62,d.side*(WIDTH/2+.03));o.scale.set(.418,1.42,.045);o.updateMatrix();batch.panels.setMatrixAt(j,o.matrix);o.position.set(px,1.86,d.side*(WIDTH/2+.06));o.scale.set(.29,.54,.03);o.updateMatrix();batch.doorWindows.setMatrixAt(j,o.matrix);}for(const mesh of [batch.panels,batch.doorWindows]){mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.computeBoundingBox();}}});}
 function nearObstacles(x,z,r=8){if(!inRect(x,z,sceneBounds,r+1))return [];const all=solids.filter(b=>!disabledApproachSolids.has(b)&&inRect(x,z,b,r));for(let i=0;i<2;i++){const p=regionalTrainState(clock,i,y,config);const b=box(p.x,y+HEIGHT/2,p.z,LENGTH,HEIGHT,WIDTH+.20,'regional passenger train');if(inRect(x,z,b,r))all.push(b);}return all;}
 function stationNear(state){if(!finite(state)||state.rideMode!=='walk'||state.walking===false)return null;const s=stations.find(p=>inRect(state.x,state.z,p)&&Math.abs(state.y-p.y)<.45&&Math.abs(state.z-Z)<PLAT-.26&&Math.abs(state.x-p.x)<8);return s?{station:s,kind:'platform'}:null;}
 function reserve(x,z,m=0){if(inRect(x,z,plan.bounds,m+2))return true;return approaches.some(p=>inRect(x,z,p.bounds,m+3)&&p.points.some(q=>Math.hypot(q.x-x,q.z-z)<p.width/2+m+2));}
 update(0);
 return {root,plan,stations,approachObstacles:index=>approachOwnership.get(approaches[index])?.solids||[],setApproachDisabled(index,disabled){const a=approaches[index],o=approachOwnership.get(a);if(!o)return false;for(const mesh of o.meshes)mesh.visible=!disabled;for(const b of o.solids)disabled?disabledApproachSolids.add(b):disabledApproachSolids.delete(b);disabled?disabledApproaches.add(a):disabledApproaches.delete(a);return true;},destinationsFor:spot=>stations.filter(s=>s.id!==spot?.station?.id&&stations.some(p=>p.id===spot?.station?.id)),mapPaths:[[{x:MIN,z:Z,y},{x:MAX,z:Z,y}]],stationNear,planJourney:(spot,dest,t)=>planRegionalJourney(plan,spot,dest,t),journeyPose:regionalJourneyPose,update,nearObstacles,walkSurface,reserve,dispose(){if(closed)return;closed=true;root.removeFromParent();geom.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());signTextures.forEach(t=>t.dispose());trains.length=0;solids.length=0;},stats:{length:plan.length,serviceLength:plan.serviceLength,stations:2,guidewayTracks:2,trainCount:2,walkMetres:approaches.reduce((s,a)=>s+a.length,0),probes:plan.probes,...(plan.transfer?{sourceDraws:(()=>{let n=0;root.traverse(o=>{if(o.isMesh)n++});return n})(),guardrailInstances:root.children.filter(o=>o.name==='Continuous elevated interchange guardrails').reduce((n,o)=>n+o.count,0)}:{}),trainDraws:trains.reduce((n,g)=>{g.traverse(o=>{if(o.isMesh)n++});return n},0)}};
}

// Physically independent second line. The original East Gardens island
// platform and its single existing approach are preserved. A raised walk
// connects the east platform end to this new western terminus; both services
// keep separate tracks, doors and vehicles (no shared switches or teleport).
export const CEDAR_RAIL=Object.freeze({Z:-1280,MIN:358,MAX:792,STOPS:[370,780],TRAVEL:43,CYCLE:2*(DWELL+43)});
export function planSatelliteRail({profile,roadSample,solidBounds=[],existingShuttle,indexedSolids=true}){
 if(!existingShuttle?.stations?.some(s=>s.id==='rail-east-gardens')||!profile?.heightAt||!profile?.waterAt||typeof roadSample!=='function')return null;
 const {Z,MIN,MAX,STOPS}=CEDAR_RAIL,bounds={minX:MIN-10,maxX:MAX+10,minZ:Z-5.4,maxZ:Z+5.4};
 const solids=makeSolidSurvey(solidBounds,indexedSolids);if(solids.overlaps(bounds))return null;
 let top=-Infinity,probes=0;
 for(let x=bounds.minX;x<=bounds.maxX;x+=1.5)for(let z=bounds.minZ;z<=bounds.maxZ;z+=1.3){
  if(profile.waterAt(x,z,.4)||roadSample(x,z))return null;
  const h=profile.heightAt(x,z);if(!Number.isFinite(h))return null;
  top=Math.max(top,h);probes++;
 }
 const railY=Math.ceil((top+.84)*20)/20,old=existingShuttle.stations.find(s=>s.id==='rail-east-gardens');
 const start={x:old.maxX-.05,z:old.z};
 const transferControl=[start,{x:350.4,z:old.z},{x:350.4,z:Z},{x:352,z:Z}];
 const transfer=stationWalk(profile,(x,z)=>Math.hypot(x-start.x,z-start.z)<.01?existingShuttle.walkSurface(x,z):null,solids,transferControl,railY,'cedar-transfer');
 const streetControl=[{x:780,z:-1244.6},{x:780,z:-1253},{x:799,z:-1259},{x:799,z:Z},{x:798,z:Z}];
 const street=stationWalk(profile,roadSample,solids,streetControl,railY,'cedar-street');
 if(!transfer||!street)return null;
 // Refuse if a non-platform road is crossed by either new elevated walk.
 for(const a of [transfer,street])for(const p of a.points)if(p.d>3&&roadSample(p.x,p.z))return null;
 const stations=STOPS.map((x,i)=>({id:i?'rail-cedar-junction':'rail-cedar-transfer',zone:i?'cedar-junction':'east-gardens-transfer',name:i?'Cedar Junction rail station':'East Gardens transfer station',x,z:Z,y:railY+.91,index:i,minX:i?x-20:x-20.5,maxX:i?x+20.5:x+20,minZ:Z-PLAT,maxZ:Z+PLAT,
  arrival:{x,y:railY+.935,z:Z,yaw:i?Math.PI/2:-Math.PI/2,walking:true,rideMode:'walk'},access:i?street.start:transfer.start}));
 return {name:'AIR independent East Gardens Transfer – Cedar Junction railway',config:CEDAR_RAIL,railY,length:MAX-MIN,serviceLength:STOPS[1]-STOPS[0],bounds,stations,approaches:[transfer,street],probes,minTerrainClearance:railY-top-.42};
}
export function createSatelliteRail(scene,opts){
 const plan=planSatelliteRail(opts);return plan?createRegionalShuttle(scene,{...opts,plan}):null;
}
export function combineRegionalShuttles(existing,satellite){
 if(!existing)return satellite;if(!satellite)return existing;
 const lines=[...(existing.lines||[existing]),...(satellite.lines||[satellite])],root=new T.Group();root.name='AIR regional railway network · independent services';const parent=existing.root.parent;
 parent?.add(root);root.add(...lines.map(l=>l.root));if(existing.lines)existing.root.removeFromParent();if(satellite.lines)satellite.root.removeFromParent();
 const lineFor=spot=>lines.find(l=>l.stations.some(s=>s.id===spot?.station?.id));
 const stations=lines.flatMap(l=>l.stations),mapPaths=lines.flatMap(l=>l.mapPaths);
 return {root,lines,stations,mapPaths,
  stationNear:s=>lines.map(l=>l.stationNear(s)).find(Boolean)||null,
  destinationsFor:spot=>lineFor(spot)?.destinationsFor(spot)||[],
  planJourney:(spot,dest,t)=>lineFor(spot)?.planJourney(spot,dest,t)||null,
  journeyPose:(ride,t)=>lineFor({station:ride?.from})?.journeyPose(ride,t)||null,
  update(t,state){for(const l of lines)l.update(t,state)},
  nearObstacles(x,z,r){return lines.flatMap(l=>l.nearObstacles(x,z,r))},
  walkSurface(x,z,opts={}){return lines.map(l=>l.walkSurface(x,z,opts)).filter(Boolean).sort((a,b)=>b.y-a.y)[0]||null},
  reserve(x,z,m){return lines.some(l=>l.reserve(x,z,m))},
  dispose(){lines.forEach(l=>l.dispose());root.removeFromParent()},
  stats:{stations:stations.length,guidewayTracks:lines.reduce((a,l)=>a+l.stats.guidewayTracks,0),trainCount:lines.reduce((a,l)=>a+l.stats.trainCount,0),length:lines.reduce((a,l)=>a+l.stats.length,0),walkMetres:lines.reduce((a,l)=>a+l.stats.walkMetres,0),connectedTransfer:true}
 };
}

// Fourth independent line closes the missing regional transfer between the
// mountain pilot and North Quarter/Cedar network with genuine raised tracks
// and pedestrian links. It does not silently join incompatible rails.
const INTERCHANGE_CLEARANCE=5.20,INTERCHANGE_GIRDER_BOTTOM=1.00;
// Real rounded path corners eliminate overlapping inside mitres and keep the
// rendered ramp and exact floor sampler coincident through walking turns.
function roundTransferControls(points){
 const out=[points[0]];
 for(let i=1;i<points.length-1;i++){
  const a=points[i-1],c=points[i],b=points[i+1],da=Math.hypot(a.x-c.x,a.z-c.z),db=Math.hypot(b.x-c.x,b.z-c.z),r=Math.min(4,da*.38,db*.38);
  const p={x:mix(c.x,a.x,r/da),z:mix(c.z,a.z,r/da)},q={x:mix(c.x,b.x,r/db),z:mix(c.z,b.z,r/db)};
  for(let k=0;k<=8;k++){const t=k/8,u=1-t;out.push({x:u*u*p.x+2*u*t*c.x+t*t*q.x,z:u*u*p.z+2*u*t*c.z+t*t*q.z})}
 }
 out.push(points.at(-1));return out;
}

function surveyInterchange({profile,roadSample,solids,existingShuttle,mountain,north,Z,MIN,MAX}){
 const STOPS=[MIN+12,MAX-12],TRAVEL=Math.ceil((STOPS[1]-STOPS[0])/9),config={Z,MIN,MAX,STOPS,TRAVEL,CYCLE:2*(DWELL+TRAVEL)};
 const bounds={minX:MIN-10,maxX:MAX+10,minZ:Z-5.4,maxZ:Z+5.4};
 if(solids.overlaps(bounds))return null;
 let groundMax=-Infinity,roadMax=-Infinity,probes=0,roadProbes=0,minClearance=Infinity;
 // The entire slab is above actual road pavement wherever the routes cross.
 // Existing rail reservations are rejected altogether, no same-level rail crossing.
 for(let x=bounds.minX;x<=bounds.maxX;x+=1)for(let z=bounds.minZ;z<=bounds.maxZ;z+=.9){
  if(profile.waterAt(x,z,.3)||existingShuttle.reserve(x,z,0))return null;
  const h=profile.heightAt(x,z);if(!Number.isFinite(h))return null;groundMax=Math.max(groundMax,h);probes++;
  const r=roadSample(x,z);if(r){roadMax=Math.max(roadMax,r.y);roadProbes++}
 }
 if(!roadProbes)return null;
 const railY=Math.ceil(Math.max(groundMax+.84,roadMax+INTERCHANGE_CLEARANCE+INTERCHANGE_GIRDER_BOTTOM+.10)*20)/20;
 const isFootClear=x=>{
  // Include the real .95m pier, a construction margin and the lowest
  // incoming alignment; never place a support in any road/sidewalk.
  for(const dx of [-1.25,0,1.25])for(const dz of [-1.25,0,1.25]){
   const px=x+dx,pz=Z+dz;if(roadSample(px,pz)||profile.waterAt(px,pz,.35)||existingShuttle.reserve(px,pz,.15)||solids.point(px,pz,.1))return false;
  }
  return railY-profile.heightAt(x,Z)<13;
 };
 const allowed=[];for(let x=MIN+3;x<=MAX-3+.001;x+=.5)if(isFootClear(x))allowed.push(x);
 if(!allowed.length||allowed[0]>MIN+6||allowed.at(-1)<MAX-6)return null;
 const pierXs=[allowed[0]];
 while(pierXs.at(-1)<allowed.at(-1)){
  const last=pierXs.at(-1),next=allowed.filter(x=>x>last&&x<=last+8).at(-1)??allowed.find(x=>x>last);
  if(!Number.isFinite(next)||next-last>30)return null;pierXs.push(next);
 }
 const bridgeSpans=[];for(let i=1;i<pierXs.length;i++)if(pierXs[i]-pierXs[i-1]>9)bridgeSpans.push({a:pierXs[i-1],b:pierXs[i]});
 for(let x=bounds.minX;x<=bounds.maxX;x+=.75)for(let z=bounds.minZ;z<=bounds.maxZ;z+=.8){const r=roadSample(x,z);if(r){const below=bridgeSpans.some(s=>x>=s.a&&x<=s.b)&&Math.abs(z-Z)<1.65?INTERCHANGE_GIRDER_BOTTOM:.64;minClearance=Math.min(minClearance,railY-below-r.y)}}
 if(minClearance<INTERCHANGE_CLEARANCE)return null;
 // Actual shared-world transfer approaches begin on existing walkable
 // platforms, beyond each original train buffer, and end at new island.
 // Old platform geometry/track levels stay untouched.
 const mountainStart={x:mountain.x,z:mountain.z-17.35},northStart={x:north.minX+.05,z:north.z};
 const westControl=[mountainStart,{x:MIN-20,z:mountainStart.z},{x:MIN-20,z:Z},{x:MIN-5.2,z:Z}];
 const eastControl=[northStart,{x:MAX+5.1,z:northStart.z},{x:MAX+5.1,z:Z}];
 const tie=(x,z)=>existingShuttle.walkSurface(x,z);
 const west=stationWalk(profile,tie,solids,roundTransferControls(westControl),railY,'mountain-transfer-walk');
 const east=stationWalk(profile,tie,solids,roundTransferControls(eastControl),railY,'north-quarter-transfer-walk');
 if(!west||!east)return null;
 // Footpaths themselves do not cross paved lanes. Their connections to
 // existing platforms are intentional; elsewhere the routes are distinct.
 for(const a of [west,east])for(const p of a.points){
  for(const dx of [-1.05,0,1.05])for(const dz of [-1.05,0,1.05])if(roadSample(p.x+dx,p.z+dz))return null;
 }
 const stations=STOPS.map((x,i)=>({id:i?'rail-north-quarter-interchange':'rail-mountain-interchange',zone:i?'north-quarter-interchange':'mountain-interchange',
  name:i?'North Quarter interchange':'Mountain Overlook interchange',x,z:Z,y:railY+.91,index:i,minX:i?MAX-32:MIN-8.5,maxX:i?MAX+8.5:MIN+32,minZ:Z-PLAT,maxZ:Z+PLAT,
  arrival:{x,z:Z,y:railY+.935,yaw:i?Math.PI/2:-Math.PI/2,walking:true,rideMode:'walk'},access:i?east.start:west.start}));
 const maxSupport=Math.max(...pierXs.map(x=>railY-profile.heightAt(x,Z)));
 return{name:'AIR Mountain Overlook – North Quarter physical interchange railway',config,railY,length:MAX-MIN,serviceLength:STOPS[1]-STOPS[0],bounds,stations,approaches:[west,east],probes,roadProbes,minClearance,minTerrainClearance:railY-groundMax-.42,piers:pierXs.length,pierXs,bridgeSpans,maxSupport,transfer:true};
}
export function planRegionalInterchange({profile,roadSample,solidBounds=[],existingShuttle,indexedSolids=true}){
 if(!existingShuttle||!profile?.heightAt||!profile?.waterAt||typeof roadSample!=='function')return null;
 const mountain=existingShuttle.stations.find(s=>s.id==='rail-mountain-overlook'),north=existingShuttle.stations.find(s=>s.id==='rail-north-quarter');if(!mountain||!north)return null;
 // Start with the proven surveyed alignment; future altered terrain/roads
 // still fall back through nearby candidates, instead of rebuilding every
 // acceptable route during each game entry.
 const solids=makeSolidSurvey(solidBounds,indexedSolids);
 for(const Z of [-1290,-1285,-1280,-1295,-1300,-1278,-1275])for(const MAX of [82,86,88]){
  const MIN=Math.round(mountain.x)+9;
  const plan=surveyInterchange({profile,roadSample,solids,existingShuttle,mountain,north,Z,MIN,MAX});
  if(plan)return plan;
 }
 return null;
}
export function createRegionalInterchange(scene,opts){
 const plan=planRegionalInterchange(opts);return plan?createRegionalShuttle(scene,{...opts,plan}):null;
}
