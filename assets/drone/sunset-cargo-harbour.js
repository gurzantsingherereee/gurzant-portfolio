// Original fictional civil cargo harbour. All road/surface sampling comes from
// the exact local mesh triangles. No through national transport is fabricated.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {SUNSET_PORT as P,sunsetPortCoord as coord,sunsetPortLocal as local} from './sunset-port-geography.js';
const A=coord(0,180);
export const SUNSET_HARBOUR_SITE=Object.freeze({id:P.id,name:P.name,...A,regionType:'urban',regional:true,majorBuiltSite:true,transportStatus:'local roads and berths only; national routes planned'});
const YAW=Math.atan2(-P.uz,P.ux),CELL=4,WIDTH=8,DECK=3.56;
const HOIST=Object.freeze({u:-165,shipV:-112,quayV:-19,shipY:9.1,quayY:DECK+1.37,highY:21,gantryY:DECK+25.4,cycle:32});
const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
const lerp=(a,b,t)=>a+(b-a)*ease(t);
// One reused crane/container, animated only in the mounted nearby port.
export function sunsetCargoPose(seconds=0){
 const t=((seconds%HOIST.cycle)+HOIST.cycle)%HOIST.cycle;let v=HOIST.shipV,y=HOIST.shipY;
 if(t<5)y=lerp(HOIST.shipY,HOIST.highY,t/5);
 else if(t<10){y=HOIST.highY;v=lerp(HOIST.shipV,HOIST.quayV,(t-5)/5);}
 else if(t<15){v=HOIST.quayV;y=lerp(HOIST.highY,HOIST.quayY,(t-10)/5);}
 else if(t<16){v=HOIST.quayV;y=HOIST.quayY;}
 else if(t<21){v=HOIST.quayV;y=lerp(HOIST.quayY,HOIST.highY,(t-16)/5);}
 else if(t<26){v=lerp(HOIST.quayV,HOIST.shipV,(t-21)/5);y=HOIST.highY;}
 else if(t<31)y=lerp(HOIST.highY,HOIST.shipY,(t-26)/5);
 return {u:HOIST.u,v,y,cableTop:HOIST.gantryY};
}
const clamp=t=>Math.max(0,Math.min(1,t)),finite=(...v)=>v.every(Number.isFinite);
const inside=(u,v,a,b,c,d)=>u>=a&&u<=b&&v>=c&&v<=d;
const ROAD_LINES=[[-420,180,420,180],[-420,530,420,530],[-420,180,-420,530],[0,180,0,530],[420,180,420,530]];
const PORT_LIMIT={minU:-580,maxU:580,minV:-350,maxV:620};
const nearby=(x,z,r=0)=>{if(Math.abs(x-P.shoreX)>1000+r||Math.abs(z-P.shoreZ)>1100+r)return false;const {u,v}=local(x,z);return inside(u,v,PORT_LIMIT.minU-r,PORT_LIMIT.maxU+r,PORT_LIMIT.minV-r,PORT_LIMIT.maxV+r)};
function envelope(id,u,v,w,d,y,h,kind){const corners=[coord(u-w/2,v-d/2),coord(u+w/2,v-d/2),coord(u+w/2,v+d/2),coord(u-w/2,v+d/2)];return{id,kind,corners,minX:Math.min(...corners.map(p=>p.x)),maxX:Math.max(...corners.map(p=>p.x)),minZ:Math.min(...corners.map(p=>p.z)),maxZ:Math.max(...corners.map(p=>p.z)),minY:y-h/2,maxY:y+h/2};}
const overlaps=(b,x,z,r)=>x+r>=b.minX&&x-r<=b.maxX&&z+r>=b.minZ&&z-r<=b.maxZ;
function triangleY(u,v,a,b,c){const px=b.u-a.u,pz=b.v-a.v,qx=c.u-a.u,qz=c.v-a.v,det=px*qz-pz*qx;if(Math.abs(det)<1e-12)return null;const dx=u-a.u,dz=v-a.v,t=(dx*qz-dz*qx)/det,s=(px*dz-pz*dx)/det;return t>=-1e-8&&s>=-1e-8&&t+s<=1.00000001?a.y+t*(b.y-a.y)+s*(c.y-a.y):null;}
export function planSunsetCargoHarbour(profile){
 if(!profile?.continental)return null;
 const triangles=[],bins=new Map(),mapPaths=[],solids=[],props=[],markers=[],decks=[[-450,450,-36,166],[-302,-118,-104,-86],[118,302,-104,-86],[-215,-205,-86,-36],[205,215,-86,-36]],stats={roadLength:0,roadChecks:0,maxGrade:0,minRoadClearance:Infinity,berths:2,dredgedBasin:true};
 const vertex=(u,v)=>{const p=coord(u,v),y=profile.heightAt(p.x,p.z);if(!finite(y)||profile.waterAt(p.x,p.z,.34))throw new Error('Wet/invalid surveyed port road');stats.roadChecks++;return{u,v,y:y+.075};};
 function tri(a,b,c){const t=[a,b,c];triangles.push(t);for(let i=Math.floor(Math.min(a.u,b.u,c.u)/CELL);i<=Math.floor(Math.max(a.u,b.u,c.u)/CELL);i++)for(let j=Math.floor(Math.min(a.v,b.v,c.v)/CELL);j<=Math.floor(Math.max(a.v,b.v,c.v)/CELL);j++){const k=i+':'+j,arr=bins.get(k)||[];arr.push(t);bins.set(k,arr);}}
 try{
 for(const [u0,v0,u1,v1] of ROAD_LINES){
  const len=Math.hypot(u1-u0,v1-v0),n=Math.ceil(len/2),du=(u1-u0)/len,dv=(v1-v0)/len,rows=[],map=[];
  for(let i=0;i<=n;i++){const s=i/n,u=u0+(u1-u0)*s,v=v0+(v1-v0)*s,row=[];for(let side=-WIDTH/2;side<=WIDTH/2;side+=2)row.push(vertex(u-dv*side,v+du*side));const c=row[2];if(i){const old=rows[i-1][2];stats.maxGrade=Math.max(stats.maxGrade,Math.abs(c.y-old.y)/(len/n));}rows.push(row);map.push({...coord(u,v),y:c.y});}
  for(let i=1;i<rows.length;i++)for(let j=0;j<rows[i].length-1;j++){const a=rows[i-1][j],b=rows[i-1][j+1],c=rows[i][j],d=rows[i][j+1];if((b.u-a.u)*(c.v-a.v)-(b.v-a.v)*(c.u-a.u)>0){tri(a,c,b);tri(b,c,d);}else{tri(a,b,c);tri(b,d,c);}}
  stats.roadLength+=len;mapPaths.push(map);
 }
 }catch{return null;}
 if(stats.maxGrade>.052)return null;
 // Check exact physical triangle centroids: no visible road beneath its
 // canonical terrain. Shared intersections have the same sampled grade.
 for(const t of triangles){const u=(t[0].u+t[1].u+t[2].u)/3,v=(t[0].v+t[1].v+t[2].v)/3,y=(t[0].y+t[1].y+t[2].y)/3,p=coord(u,v);stats.minRoadClearance=Math.min(stats.minRoadClearance,y-profile.heightAt(p.x,p.z));}
 if(stats.minRoadClearance<.015)return null;
 const ground=(u,v)=>{const p=coord(u,v);return profile.heightAt(p.x,p.z)};
 const box=(id,u,v,w,d,y,h,material,kind=null)=>{props.push({id,u,v,w,d,y,h,material});if(kind)solids.push(envelope(id,u,v,w,d,y,h,kind));};
 // One supported concrete quay deck; gently meets the dry terrace behind it.
 // Road at v=180 remains clear beyond the deck's back wall at v=166.
 for(const [i,[a,b,c,d]] of decks.entries()){
  box('quay-'+i,(a+b)/2,(c+d)/2,b-a,d-c,DECK-.36,.72,'concrete');
  // Tiled under-surface hulls: not one huge rotated AABB over unrelated water.
  for(let u=a;u<b;u+=10)for(let v=c;v<d;v+=10){const w=Math.min(10,b-u),depth=Math.min(10,d-v);solids.push(envelope('quay-deck-'+i+':'+u+':'+v,u+w/2,v+depth/2,w,depth,DECK-.36,.72,'transport-deck'));}
  if(i)for(let u=a+2;u<b;u+=12)for(let v=c+2;v<d;v+=12){const bed=ground(u,v),h=DECK-.72-bed;if(h>.05)box('berth-pile-'+i+':'+u+':'+v,u,v,1.6,1.6,bed+h/2,h,'concrete','port-pile');}
 }
 for(let u=-440;u<=440;u+=20)for(const v of [-29,35,105]){
  const bed=ground(u,v),height=DECK-.72-bed;if(height>.05)box('pile-'+u+':'+v,u,v,1.5,1.5,bed+height/2,height,'concrete','port-pile');
 }
 // Bollards, edge rail and gangway cues. Bound each collider independently.
 for(let u=-440;u<=440;u+=20){if(Math.abs(Math.abs(u)-210)<8)continue;box('bollard-'+u,u,-29,1.4,1.4,DECK+.48,.96,'dark','port-prop');}
 for(let u=-446;u<446;u+=4){const w=Math.min(4,446-u);if(Math.abs(Math.abs(u+w/2)-210)<7)continue;box('edge-rail-'+u,u+w/2,-35,w,.18,DECK+.68,.18,'dark','port-prop');}
 // Four detailed metal warehouses away from the local road lanes.
 for(const [i,u,v] of [[0,-300,320],[1,-130,320],[2,130,320],[3,300,320]]){
  const w=96,d=72,h=11,levels=[ground(u-w/2,v-d/2),ground(u+w/2,v-d/2),ground(u-w/2,v+d/2),ground(u+w/2,v+d/2)],y=Math.max(...levels)+.06,base=Math.min(...levels)-.1;
  box('warehouse-'+i,u,v,w,d,y+h/2,h,'warehouse','port-building');
  box('warehouse-roof-'+i,u,v,w+2,d+2,y+h+.45,.9,'roof');
  for(let side of [-1,1])for(let j=-3;j<=3;j++){box('facade-rib-'+i+':'+side+':'+j,u+j*13,v+side*(d/2+.08),.64,.22,y+h*.5,h,'steel');}
  for(let j=-2;j<=2;j++)box('cargo-door-'+i+':'+j,u+j*15,v-d/2-.12,10,.30,y+3.5,7,'dark');
  box('warehouse-plinth-'+i,u,v,w+1,d+1,(y+base)/2,y-base,'concrete','port-building');
 }
 // Cargo gantries: framed legs, high cross beams, operator cabins and booms.
 for(let i=0;i<4;i++){const u=[-250,HOIST.u,165,250][i],v=3;
  for(const du of [-9,9])for(const dv of [-8,8])box('crane-leg-'+i+':'+du+':'+dv,u+du,v+dv,2.5,2.5,DECK+13,26,'crane','port-crane');
  for(const du of [-9,9])box('crane-top-'+i+':'+du,u+du,v,2.7,24,DECK+26,2.7,'crane');
  box('crane-cross-'+i,u,v,22,2.8,DECK+27,3,'crane');
  box('crane-boom-'+i,u,-55,3,130,DECK+27,3,'crane');box('operator-'+i,u+5,v-10,5,4,DECK+24,4,'glass');
  if(i!==1){box('crane-cable-'+i,u,-84,.36,.36,DECK+18,16,'dark');box('crane-spreader-'+i,u,-84,10,3,DECK+10,1,'dark');}
 }
 // Fixed visible safety barrier around the only moving-load unloading bay.
 const hx=HOIST.u,hz=HOIST.quayV;
 for(const side of [-1,1]){
  box('hoist-safety-u'+side,hx+side*8,hz,.22,12,DECK+.64,1.28,'crane','port-prop');
  box('hoist-safety-v'+side,hx,hz+side*6,16,.22,DECK+.64,1.28,'crane','port-prop');
 }
 // Stacked standard-sized shipping containers, with corrugated side ribs.
 for(let row=0;row<3;row++)for(let col=0;col<12;col++){
  const u=-260+col*46,v=74+row*20;if(Math.abs(Math.abs(u)-210)<15)continue;for(let i=0;i<(col%3===0?3:2);i++){
   const y=DECK+1.3+i*2.6,color=['red','blue','green','ochre'][(col+row+i)%4],id='container-'+row+':'+col+':'+i;
   box(id,u,v,12.19,2.44,y,2.59,color,'port-container');
   for(const side of [-1,1])for(let j=-5;j<=5;j++)box(id+'-rib'+side+':'+j,u+j*.97,v+side*1.28,.12,.10,y,2.43,color);
  }
 }
 // Construct two original civil cargo hulls from actual depth checked moorings.
 const ships=[];
 for(const [i,u] of [[0,-210],[1,210]]){
  const v=-117,len=i?156:136,w=24,keel=P.sea-6.5;
  for(let a=-len/2;a<=len/2;a+=8)for(let b=-w/2;b<=w/2;b+=4){const p=coord(u+a,v+b),water=profile.waterAt(p.x,p.z);if(!water||profile.heightAt(p.x,p.z)>keel-1)return null;}
  ships.push({id:'cargo-ship-'+i,u,v,len,w,keel});
  // Colliders the full hull only, not the neighboring open water.
  for(let a=-len*.38;a<len*.38;a+=8)solids.push(envelope('cargo-ship-'+i+':'+a,u+a,v,8,w,P.sea-1.3,10.4,'port-ship'));
  box('ship-bridge-'+i,u-len*.32,v,16,17,P.sea+9.1,9,'white','port-ship');
  box('ship-bridge-window-'+i,u-len*.32,v-8.6,13,.2,P.sea+11.3,2.3,'glass');
  box('ship-stack-'+i,u-len*.39,v,5,5,P.sea+15.5,5,'dark');
  for(let j=0;j<6;j++)for(let side of [-1,1]){const cu=u-20+j*13,cv=v+side*5;
   // One stack position stays clear throughout the repeated crane cycle.
   if(i===0&&Math.abs(cu-HOIST.u)<11&&Math.abs(cv-HOIST.shipV)<4)continue;
   box('ship-cargo-'+i+':'+j+':'+side,cu,cv,12.2,7,P.sea+5,4,'blue');
  }
 }
 // Yard roads and deck have independent names in the same coordinate system.
 const roadAt=(x,z)=>{if(!nearby(x,z))return null;const {u,v}=local(x,z);let y=null;for(let i=Math.floor((u-1e-7)/CELL);i<=Math.floor((u+1e-7)/CELL);i++)for(let j=Math.floor((v-1e-7)/CELL);j<=Math.floor((v+1e-7)/CELL);j++)for(const tr of bins.get(i+':'+j)||[]){const q=triangleY(u,v,...tr);if(q!==null&&(y===null||q>y))y=q;}return y===null?null:{y,kind:'road',material:'asphalt',route:'sunset-port-local'};};
 const floorAt=(x,z,o={})=>{if(!nearby(x,z))return null;const {u,v}=local(x,z);if(!decks.some(([a,b,c,d])=>inside(u,v,a,b,c,d)))return null;if(Number.isFinite(o.priorY)&&Math.abs(DECK-o.priorY+.025)>.52||Number.isFinite(o.spawnFromY)&&DECK>o.spawnFromY+.10)return null;return {y:DECK,kind:'port-quay',material:'paving'};};
 const nearestRoad=p=>{if(!nearby(p.x,p.z,15))return null;const q=local(p.x,p.z);let best=null;for(const [u0,v0,u1,v1] of ROAD_LINES){const du=u1-u0,dv=v1-v0,t=clamp(((q.u-u0)*du+(q.v-v0)*dv)/(du*du+dv*dv)),u=u0+t*du,v=v0+t*dv,d=Math.hypot(q.u-u,q.v-v);if(!best||d<best.distance){const pt=coord(u,v),s=roadAt(pt.x,pt.z);best={...pt,y:s.y,distance:d,yaw:Math.atan2(P.ux*du+P.vx*dv,P.uz*du+P.vz*dv)};}}return best?.distance<45?best:null;};
 const reserve=(x,z,r=0)=>nearby(x,z,r);
 for(const [name,u,v] of [['Cargo quay',0,150],['Warehouse apron',0,370],['Upland road junction',0,530],['Berth A',-210,-100],['Berth B',210,-100]])markers.push({id:'sunset-'+name.toLowerCase().replaceAll(' ','-'),name,...coord(u,v),regionType:'urban',regional:true});
 const obstacleBins=new Map();for(const b of solids){for(let i=Math.floor((b.minX-P.shoreX)/20);i<=Math.floor((b.maxX-P.shoreX)/20);i++)for(let j=Math.floor((b.minZ-P.shoreZ)/20);j<=Math.floor((b.maxZ-P.shoreZ)/20);j++){const k=i+':'+j,arr=obstacleBins.get(k)||[];arr.push(b);obstacleBins.set(k,arr);}}
 const nearObstacles=(x,z,r=12)=>{if(!nearby(x,z,r))return[];const set=new Set();for(let i=Math.floor((x-r-P.shoreX)/20);i<=Math.floor((x+r-P.shoreX)/20);i++)for(let j=Math.floor((z-r-P.shoreZ)/20);j<=Math.floor((z+r-P.shoreZ)/20);j++)for(const b of obstacleBins.get(i+':'+j)||[])if(overlaps(b,x,z,r))set.add(b);return [...set];};
 const mapWalks=[-210,210].map(u=>Array.from({length:142},(_,i)=>{const v=180-i*2,q=coord(u,v);return {...q,y:floorAt(q.x,q.z)?.y??roadAt(q.x,q.z)?.y??ground(u,v)};}));
 const mapDecks=decks.map(([a,b,c,d])=>[coord(a,c),coord(b,c),coord(b,d),coord(a,d)]);
 return{triangles,props,solids,ships,mapPaths,mapWalks,mapDecks,markers,roadAt,floorAt,nearObstacles,nearestRoad,reserve,stats,destination:SUNSET_HARBOUR_SITE};
}
const colors={concrete:'#9ba0a3',dark:'#30383e',warehouse:'#aab4b7',roof:'#5c6973',steel:'#7c8a91',crane:'#b9742b',glass:'#325973',red:'#a74832',blue:'#3d6388',green:'#49765e',ochre:'#bba050',white:'#ebebdb',hull:'#284052'};
export function createSunsetCargoHarbour(scene,{profile,plan=planSunsetCargoHarbour(profile),tier='low',physicalTileAt=()=>true}={}){
 if(!plan)return null;const root=new T.Group();root.name='Sunset cargo harbour · local physical district';root.userData.harbourSummary={locations:[plan.destination,...plan.markers],roads:plan.mapPaths,walks:plan.mapWalks,decks:plan.mapDecks,localRoadLength:plan.stats.roadLength,nationalTransport:false};scene.add(root);
 let active=null,disposed=false,quality=tier;
 const stats={...plan.stats,loaded:false,draws:0,triangles:0,hoistFrames:0};
 function mount(){
  const group=new T.Group();group.position.set(P.shoreX,0,P.shoreZ);group.rotation.y=YAW;root.add(group);const mats=[],geos=[],batches=new Map();
  function material(c){const m=new T.MeshStandardMaterial({color:c,roughness:.82,metalness:.2});mats.push(m);return m;}
  const stripePositions=[];for(const [u0,v0,u1,v1] of ROAD_LINES){const len=Math.hypot(u1-u0,v1-v0),du=(u1-u0)/len,dv=(v1-v0)/len;for(let d=7;d<len-7;d+=13){const corners=[];for(const [along,side] of [[d,-.065],[d+5,-.065],[d+5,.065],[d,.065]]){const u=u0+du*along-dv*side,v=v0+dv*along+du*side,pt=coord(u,v),surface=plan.roadAt(pt.x,pt.z);if(surface)corners.push([u,surface.y+.012,v]);}if(corners.length===4)for(const i of [0,2,1,0,3,2])stripePositions.push(...corners[i]);}}
  const stripes=new T.BufferGeometry();stripes.setAttribute('position',new T.Float32BufferAttribute(stripePositions,3));stripes.computeVertexNormals();stripes.computeBoundingSphere();const marks=new T.Mesh(stripes,material('#ded7b6'));marks.material.side=T.DoubleSide;marks.name='Sunset service road markings';group.add(marks);geos.push(stripes);
  const rd=new T.BufferGeometry(),p=[];for(const t of plan.triangles)for(const a of t)p.push(a.u,a.y,a.v);rd.setAttribute('position',new T.Float32BufferAttribute(p,3));rd.computeVertexNormals();rd.computeBoundingSphere();const road=new T.Mesh(rd,material('#353c43'));road.name='Sunset exact service roads';road.receiveShadow=true;group.add(road);geos.push(rd);
  for(const a of plan.props){const src=new T.BoxGeometry(a.w,a.h,a.d),g=src.toNonIndexed();src.dispose();g.translate(a.u,a.y,a.v);const q=batches.get(a.material)||[];q.push(g);batches.set(a.material,q);}
  for(const [k,gs] of batches){const g=mergeGeometries(gs);gs.forEach(q=>q.dispose());if(!g)continue;g.computeBoundingSphere();const m=new T.Mesh(g,material(colors[k]||'#87929b'));m.name='Sunset '+k;m.receiveShadow=true;group.add(m);geos.push(g);}
  // Civil freighter hull: several shaped sections rather than rectangular block.
  for(const s of plan.ships){const ring=[[-.5,0],[-.43,.66],[-.32,1],[.32,1],[.44,.62],[.5,0]],verts=[],inds=[];
   for(const [k,w] of ring){const u=s.u+k*s.len,half=s.w*.5*w;verts.push(u,s.keel,s.v-half*.68,u,P.sea+2.7,s.v-half,u,P.sea+2.7,s.v+half,u,s.keel,s.v+half*.68);}
   for(let i=1;i<ring.length;i++)for(let j=0;j<4;j++){const a=(i-1)*4+j,b=(i-1)*4+(j+1)%4,c=i*4+j,d=i*4+(j+1)%4;inds.push(a,b,c,c,b,d);}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(inds);g.computeVertexNormals();g.computeBoundingSphere();const m=new T.Mesh(g,material(colors.hull));m.material.side=T.DoubleSide;m.name=s.id;group.add(m);geos.push(g);
  }
  const makeMoving=(name,w,h,d,color)=>{const g=new T.BoxGeometry(w,h,d),m=new T.Mesh(g,material(color));m.name=name;group.add(m);geos.push(g);return m;};
  const container=makeMoving('Sunset moving cargo container',12.19,2.59,2.44,colors.ochre),spreader=makeMoving('Sunset moving crane spreader',10,.55,2.3,colors.dark),cable=makeMoving('Sunset moving crane cable',.18,1,.18,colors.dark);
  active={group,mats,geos,container,spreader,cable};stats.loaded=true;poseHoist(0);group.traverse(m=>{if(m.isMesh){m.castShadow=quality!=='low';stats.draws++;stats.triangles+=(m.geometry.index?.count||m.geometry.attributes.position.count)/3;}});
 }
 function poseHoist(t){
  if(!active)return;const p=sunsetCargoPose(t),top=p.y+1.295+.55;
  active.container.position.set(p.u,p.y,p.v);active.spreader.position.set(p.u,p.y+1.295+.275,p.v);
  const l=Math.max(.05,p.cableTop-top);active.cable.position.set(p.u,top+l*.5,p.v);active.cable.scale.y=l;
 }
 function clear(){if(!active)return;const a=active;active=null;a.group.removeFromParent();a.mats.forEach(m=>m.dispose());a.geos.forEach(g=>g.dispose());Object.assign(stats,{loaded:false,draws:0,triangles:0});}
 function update(p,elapsed=0){if(disposed)return;const d=Math.hypot(p.x-P.shoreX,p.z-P.shoreZ);if(d>(active?1500:1250)){clear();return;}if(!active&&physicalTileAt(p.x,p.z))mount();if(active&&d<700&&Number.isFinite(elapsed)){poseHoist(elapsed);stats.hoistFrames++;}}
 return{root,plan,stats,update,setTier(t){quality=t;active?.group.traverse(m=>{if(m.isMesh)m.castShadow=t!=='low';});},sample:(x,z)=>active?(plan.roadAt(x,z)||plan.floorAt(x,z)):null,floorAt:(x,z,o)=>active?plan.floorAt(x,z,o):null,nearestRoad:p=>active?plan.nearestRoad(p):null,nearObstacles:(x,z,r=12)=>active?plan.nearObstacles(x,z,r):[],reserve:plan.reserve,mapPaths:plan.mapPaths,mapWalks:plan.mapWalks,mapDecks:plan.mapDecks,destinations:[plan.destination,...plan.markers],dispose(){disposed=true;clear();root.removeFromParent();}};
}
