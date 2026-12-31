// Phase B1: original, locally connected civic/logistics neighbourhood on
// the exact existing surveyed Phase A terrace. No new earthwork or national
// route, rail, airport or active bus service is implied by this local plan.
import {SUNSET_PORT,sunsetPortCoord as coord,sunsetPortLocal as local} from './sunset-port-geography.js';
import {INFILL_MODELS} from './infill-layout.js';
const centre=coord(0,610);
export const SUNSET_CITY=Object.freeze({id:'sunset-logistics-city',name:'Sunset Harbour Town',...centre,regional:true,regionType:'urban',majorBuiltSite:true,transportStatus:'connected local streets and passenger road terminal; national routes planned'});
const B={minU:-620,maxU:620,minV:534,maxV:680},H=4,W=2.25,CELL=8,STEP=3;
const roads=[
 ['west-port-link',-400,530,-400,650],['central-port-link',0,530,0,650],['east-port-link',400,530,400,650],
 ['harbour-boulevard',-600,650,600,650],['west-yard-main',-400,550,-600,550],['west-yard-loop',-600,550,-600,650],['east-yard-main',400,550,600,550],['east-yard-loop',600,550,600,650]
];
const ties=[-400,0,400];
const inRect=(r,u,v,m=0)=>u>=r.a-m&&u<=r.b+m&&v>=r.c-m&&v<=r.d+m;
const overlap=(a,b,m=0)=>a.a<b.b+m&&a.b>b.a-m&&a.c<b.d+m&&a.d>b.c-m;
const rect=(a,b,c,d,id='')=>({a,b,c,d,id});
const centreRect=(u,v,w,d,id='')=>rect(u-w/2,u+w/2,v-d/2,v+d/2,id);
// Exact rotated local reserve first uses its immutable world AABB. The
// square local margin may project on both world axes, so pad by sqrt(2).
const corners=[coord(B.minU,B.minV),coord(B.minU,B.maxV),coord(B.maxU,B.minV),coord(B.maxU,B.maxV)];
const bounds={minX:Math.min(...corners.map(p=>p.x)),maxX:Math.max(...corners.map(p=>p.x)),minZ:Math.min(...corners.map(p=>p.z)),maxZ:Math.max(...corners.map(p=>p.z))};
const hit=(x,z,r=0)=>{const pad=Math.max(0,r)*Math.SQRT2;if(x<bounds.minX-pad||x>bounds.maxX+pad||z<bounds.minZ-pad||z>bounds.maxZ+pad)return false;const q=local(x,z);return q.u>=B.minU-r&&q.u<=B.maxU+r&&q.v>=B.minV-r&&q.v<=B.maxV+r;};
function triangleY(u,v,a,b,c){const px=b.u-a.u,pz=b.v-a.v,qx=c.u-a.u,qz=c.v-a.v,det=px*qz-pz*qx;if(Math.abs(det)<1e-12)return null;const dx=u-a.u,dz=v-a.v,t=(dx*qz-dz*qx)/det,s=(px*dz-pz*dx)/det;return t>=-1e-8&&s>=-1e-8&&t+s<=1.00000001?a.y+t*(b.y-a.y)+s*(c.y-a.y):null;}
function worldEnvelope(r,minY,maxY,id,kind){const cs=[coord(r.a,r.c),coord(r.a,r.d),coord(r.b,r.c),coord(r.b,r.d)];return {id,kind,minX:Math.min(...cs.map(p=>p.x)),maxX:Math.max(...cs.map(p=>p.x)),minZ:Math.min(...cs.map(p=>p.z)),maxZ:Math.max(...cs.map(p=>p.z)),minY,maxY};}
function distBox(b,x,z,r){return x+r>=b.minX&&x-r<=b.maxX&&z+r>=b.minZ&&z-r<=b.maxZ;}
const CAFE=['InfillDecoCafe','InfillHeritage','InfillStudio','InfillGallery','InfillHaveli'];
const HOMES=['InfillTownhouse','InfillBalcony','InfillTerrace','InfillHaveli','InfillHeritage'];
const OFFICES=['InfillOffice','InfillScreenOffice','InfillStudio','InfillGallery'];
export function planSunsetLogisticsCity(profile,port,{railReserve=()=>false,airfieldReserve=()=>false,debug=[]}={}){
 const fail=(reason,data={})=>{debug.push({reason,...data});return null};
 if(!profile?.continental||!port?.roadAt||!port?.nearObstacles||port.stats?.roadLength!==2730)return fail('Phase A physical road prerequisite');
 const stats={dryChecks:0,meshChecks:0,maxGrade:0,minClearance:Infinity,publicRoadMetres:0,tieCount:0,privateRoadMetres:0},parts={road:[],sidewalk:[],frontage:[],stripe:[]},bins=new Map(),solids=[],localSolids=[],placements=[],foundations=[],trees=[],workshops=[],trucks=[],props=[],mapPaths=[],mapWalks=[],roadRects=[],walkRects=[],footRoutes=[];
 const ground=(u,v)=>{const q=coord(u,v);return profile.heightAt(q.x,q.z);};
 const dry=(u,v,r=.08)=>{const q=coord(u,v);stats.dryChecks++;return Number.isFinite(profile.heightAt(q.x,q.z))&&!profile.waterAt(q.x,q.z,.35)&&!railReserve(q.x,q.z,r)&&!airfieldReserve(q.x,q.z,r)&&!port.nearObstacles(q.x,q.z,r).length;};
 const point=(u,v,y)=>({u,v,y:y??ground(u,v)+.075});
 const push=(k,t)=>{const [a,b,c]=t;if((b.v-a.v)*(c.u-a.u)-(b.u-a.u)*(c.v-a.v)<0)t=[a,c,b];parts[k].push(t);if(k==='stripe')return;for(let i=Math.floor(Math.min(...t.map(p=>p.u))/CELL);i<=Math.floor(Math.max(...t.map(p=>p.u))/CELL);i++)for(let j=Math.floor(Math.min(...t.map(p=>p.v))/CELL);j<=Math.floor(Math.max(...t.map(p=>p.v))/CELL);j++){const key=i+':'+j,items=bins.get(key)||[];items.push({k,t});bins.set(key,items);}};
 const quad=(k,a,b,c,d)=>{push(k,[a,c,b]);push(k,[b,c,d]);};
 const region=(x,z)=>hit(x,z);
 function sample(x,z,o={}){if(!region(x,z))return null;const {u,v}=local(x,z);let best=null;for(let i=Math.floor((u-1e-7)/CELL);i<=Math.floor((u+1e-7)/CELL);i++)for(let j=Math.floor((v-1e-7)/CELL);j<=Math.floor((v+1e-7)/CELL);j++)for(const {k,t} of bins.get(i+':'+j)||[]){const y=triangleY(u,v,...t);if(y===null||best&&best.y>=y)continue;best={y,kind:k==='road'?'road':'sidewalk',material:k==='road'?'asphalt':'paving',route:SUNSET_CITY.id};}if(best&&Number.isFinite(o.priorY)&&Math.abs(best.y-o.priorY)>.75)return null;return best;}
 function raster(k,r,height,step=STEP){
  for(let u=r.a;u<r.b-1e-8;u+=step)for(let v=r.c;v<r.d-1e-8;v+=step){
   const U=Math.min(r.b,u+step),V=Math.min(r.d,v+step),q=[point(u,v,height(u,v)),point(U,v,height(U,v)),point(u,V,height(u,V)),point(U,V,height(U,V))];
   if(k!=='stripe'){for(const p of q){stats.meshChecks++;if(!dry(p.u,p.v)||p.y<ground(p.u,p.v)+.014)return false;}for(const [a,b] of [[0,1],[0,2],[1,3],[2,3]]){const d=Math.hypot(q[a].u-q[b].u,q[a].v-q[b].v);if(d>1e-7){const g=Math.abs(q[a].y-q[b].y)/d;stats.maxGrade=Math.max(stats.maxGrade,g);}}}
   quad(k,...q);
  }return true;
 }
 const roadY=(u,v)=>ground(u,v)+.075,walkY=(u,v)=>ground(u,v)+.165;
 function roadRect(u,v,U,V,id){
  return u===U?rect(u-H,u+H,Math.max(B.minV,Math.min(v,V)-H),Math.max(v,V)+H,id):rect(Math.min(u,U)-H,Math.max(u,U)+H,v-H,v+H,id);
 }
 function path(u,v,U,V,id,k='public'){
  const len=Math.hypot(U-u,V-v),n=Math.ceil(len/2),pts=[];
  for(let i=0;i<=n;i++){const t=i/n,a=u+(U-u)*t,b=v+(V-v)*t,q=coord(a,b);pts.push({...q,y:roadY(a,b)});}
  mapPaths.push(pts);if(k==='public')stats.publicRoadMetres+=len;else stats.privateRoadMetres+=len;return pts;
 }
 // Real new roads stop at the existing Phase A asphalt's northern boundary.
 for(const u of ties){for(const du of [-H,0,H]){const q=coord(u+du,B.minV),a=port.roadAt(q.x,q.z);if(a?.kind!=='road'||Math.abs(a.y-roadY(u+du,B.minV))>.002)return fail('existing road tie',{u,du,a});}stats.tieCount++;}
 for(const [id,u,v,U,V] of roads){roadRects.push(roadRect(u,v,U,V,id));path(u,v,U,V,id);}
 // Two private loader aprons and through-access terminal loop; all meet actual
 // carriageway edges. Yard and street surfaces are later tessellated as a union.
 for(const u of[-510,510]){
  roadRects.push(centreRect(u,628.7,110,28.6,'freight-yard-'+u),rect(u-7,u+7,641,646,'freight-entrance-'+u));
  path(u,650,u,635,'freight-drive-'+u,'private');
 }
 for(const u of[-110,-40]){roadRects.push(roadRect(u,530,u,579,'terminal-in-'+u));path(u,530,u,579,'terminal-in-'+u,'private');}
 roadRects.push(roadRect(-110,579,-40,579,'terminal-link'),rect(-86,-46,583,608,'terminal-marked-bus-bays'));
 path(-110,579,-40,579,'terminal-link','private');
 // Split union into disjoint rectangles: no double-drawn road intersections
 // and no raised sidewalk across any actual freight or terminal driveway.
 const walkCandidates=roadRects.map(r=>rect(r.a-W,r.b+W,Math.max(B.minV,r.c-W),r.d+W));
 walkCandidates.push(rect(-420,420,534,536.25,'old-road-north-sidewalk'));
 function unionCells(){
  const xs=[...new Set([...roadRects,...walkCandidates].flatMap(r=>[r.a,r.b]))].sort((a,b)=>a-b),zs=[...new Set([...roadRects,...walkCandidates].flatMap(r=>[r.c,r.d]))].sort((a,b)=>a-b);
  for(let i=1;i<xs.length;i++)for(let j=1;j<zs.length;j++){
   const a=xs[i-1],b=xs[i],c=zs[j-1],d=zs[j],u=(a+b)/2,v=(c+d)/2,r=rect(a,b,c,d);
   if(roadRects.some(q=>inRect(q,u,v))){if(!raster('road',r,roadY))return false;}
   else if(walkCandidates.some(q=>inRect(q,u,v))){walkRects.push(r);if(!raster('sidewalk',r,walkY))return false;}
  }return true;
 }
 if(!unionCells())return fail('local surface clipping or old obstacle');
 const roadNear=(u,v,m=0)=>roadRects.some(r=>inRect(r,u,v,m)),walkNear=(u,v,m=0)=>walkRects.some(r=>inRect(r,u,v,m));
 const safeLot=(r,margin=.35)=>!roadRects.some(q=>overlap(q,r,margin))&&!walkRects.some(q=>overlap(q,r,margin))&&!localSolids.some(q=>overlap(q,r,margin));
 function inspectLot(r,margin=.18){
  let min=Infinity,max=-Infinity;for(let u=r.a;u<=r.b+1e-8;u+=3)for(let v=r.c;v<=r.d+1e-8;v+=3){if(!dry(u,v,margin))return null;const h=ground(u,v);min=Math.min(min,h);max=Math.max(max,h);}
  for(const u of [r.a,r.b])for(const v of[r.c,r.d]){const h=ground(u,v);if(!dry(u,v,margin))return null;min=Math.min(min,h);max=Math.max(max,h);}return{min,max};
 }
 function solid(r,minY,maxY,id,kind,tile=4){
  localSolids.push({...r,id,kind});
  // The road controller consumes world AABBs. Small local tiles avoid an
  // oversized single rotated AABB blocking physically separate front paths.
  for(let u=r.a;u<r.b-1e-8;u+=tile)for(let v=r.c;v<r.d-1e-8;v+=tile){const q=rect(u,Math.min(r.b,u+tile),v,Math.min(r.d,v+tile));solids.push(worldEnvelope(q,minY,maxY,id+':'+u.toFixed(3)+':'+v.toFixed(3),kind));}
 }
 function walk(u,v,V,endy,id,w=1.8){
  const n=Math.ceil(Math.abs(V-v)/.75),start=walkY(u,v),dir=Math.sign(V-v),at=(t,x)=>point(u+x,v+(V-v)*t,start+(endy-start)*t);
  for(let i=0;i<n;i++){const a=at(i/n,-w/2),b=at(i/n,w/2),c=at((i+1)/n,-w/2),d=at((i+1)/n,w/2);for(const p of[a,b,c,d])if(!dry(p.u,p.v)||p.y<ground(p.u,p.v)+.012||roadNear(p.u,p.v))return false;quad('frontage',a,b,c,d);}
  const A=coord(u,v),Z=coord(u,V);mapWalks.push([{...A,y:start},{...Z,y:endy}]);footRoutes.push({id,u,v,V});return dir!==0;
 }
 // The two original styled warehouse/factory structures have real loading
 // yards, safe door approach and individually surveyed parked rigid lorries.
 for(const [i,u] of [-510,510].entries()){
  const v=589,w=110,d=44,r=centreRect(u,v,w,d,'sunset-industrial-'+i);
  if(!safeLot(r,.2))return fail('warehouse footprint conflicts',r);
  const b=inspectLot(r);if(!b||b.max-b.min>1.9)return fail('warehouse relief',r);
  const y=b.max+.18,name=i?'SUNSET DISTRIBUTION & REPAIR':'SUNSET MACHINE WORKS';
  workshops.push({id:r.id,name,x:u,z:v,w,d,h:i?10.8:11.6,y,min:b.min,roof:i?'gable':'saw'});
  solid(rect(r.a-.35,r.b+.35,r.c-.35,r.d+.35),b.min-.17,y+14,r.id,'industrial-building',8);
  // Original industrial canopy meshes are mounted over real dock doors;
  // ceiling envelope is high enough for pedestrian approach.
  const dockCount=i?3:4;for(let j=0;j<dockCount;j++){const px=u+(j-(dockCount-1)/2)*(i?10:9),canopy=centreRect(px,v+d/2+1.05,4.2,2.1,r.id+'-canopy-'+j);solid(canopy,y+3.75,y+3.91,canopy.id,'industrial-canopy',3);}
  for(const dx of[-24,-8,8,24]){const x=u+dx,z=627,q=coord(x,z),s=sample(q.x,q.z);if(s?.kind!=='road')return fail('lorry bay surface',{x,z});const t={id:'sunset-lorry-'+i+':'+dx,x,z,y:s.y},r=centreRect(x,z,2.65,8.2,t.id);if(localSolids.some(q=>overlap(q,r,.2)))return fail('lorry bay overlap',r);trucks.push(t);solid(r,s.y,s.y+3.6,t.id,'parked-truck',3);}
 }
 // Two central compact urban street rows, original 10-model PBR kit with
 // genuine frontage and varying silhouette/scale, not repeated plain boxes.
 const columns=[{row:'west-retail',v:560,front:-1,role:'retail',us:Array.from({length:10},(_,i)=>-370+i*25)},
 {row:'west-office',v:628,front:1,role:'office',us:Array.from({length:12},(_,i)=>-370+i*30)},
 {row:'east-mixed',v:560,front:-1,role:'retail',us:Array.from({length:12},(_,i)=>40+i*30)},
 {row:'east-residential',v:628,front:1,role:'home',us:Array.from({length:12},(_,i)=>40+i*30)}];
 for(const {row,v,front,role,us} of columns)for(const [i,u] of us.entries()){
  const palette=role==='home'?HOMES:role==='office'?OFFICES:i%3===0?HOMES:CAFE,model=palette[(i+(row==='east-mixed'?2:0))%palette.length],d=INFILL_MODELS[model],scale=.92+(i%5)*.045;
  const frontD=scale*d.max[2],backD=-scale*d.min[2],left=scale*d.min[0],right=scale*d.max[0],foot=front>0?rect(u+left,u+right,v-backD,v+frontD):rect(u-right,u-left,v-frontD,v+backD);
  const id='sunset-'+row+'-'+i;foot.id=id;if(!safeLot(foot,.6))return fail('building frontage overlap',{id,u,v,foot});
  const b=inspectLot(foot);if(!b||b.max-b.min>.8)return fail('building ground footprint',{id,b});
  const y=b.max+.06;placements.push({id,model,x:u,z:v,y,yaw:front>0?0:Math.PI,scale,district:SUNSET_CITY.id,role,front,bounds:foot});
  foundations.push({id,u:(foot.a+foot.b)/2,v:(foot.c+foot.d)/2,w:foot.b-foot.a,d:foot.d-foot.c,minY:b.min-.04,maxY:y});
  solid(foot,b.min-.04,y+d.max[1]*scale,id,'urban-building',3);
  const walkV=front>0?643.75:536.25,door=v+front*(frontD+1.45),endY=ground(u,door)+.16;
  if(Math.abs(door-walkV)<.5||Math.abs(endY-walkY(u,walkV))/Math.abs(door-walkV)>.075)return fail('building entrance grade',{id,door,walkV});
  if(!walk(u,walkV,door,endY,id))return fail('building front walkway',{id,u,v});
 }
 // Passenger road terminal building and sheltered waiting canopy. The
 // publicly walkable apron joins the two marked driveway entrances; no active
 // bus ride or rail/metro is asserted for this stage.
 const terminal={id:'sunset-passenger-terminal',u:-100,v:599,w:17,d:13};const tr=centreRect(terminal.u,terminal.v,terminal.w,terminal.d,terminal.id);
 if(!safeLot(tr,.3))return fail('terminal hall footprint',tr);
 const th=inspectLot(tr);if(!th)return fail('terminal hall earthwork');terminal.y=th.max+.12;terminal.min=th.min;solid(tr,th.min-.04,terminal.y+6.6,terminal.id,'terminal-building',4);
 const waiting={u:-33,v:600,w:8,d:15,y:ground(-33,600)+.165},wr=centreRect(waiting.u,waiting.v,waiting.w,waiting.d);
 if(!safeLot(wr,.2))return fail('terminal waiting area conflict',wr);
 if(!raster('sidewalk',wr,walkY)||!raster('sidewalk',rect(-43.75,-29,598.8,601.2),walkY))return fail('terminal waiting platform');
 const terminalApproachY=ground(terminal.u,tr.c-1.35)+.16;if(!walk(terminal.u,585.25,tr.c-1.35,terminalApproachY,terminal.id))return fail('terminal walk access');for(const dx of[-waiting.w/2+.35,waiting.w/2-.35])for(const dz of[-waiting.d/2+.35,waiting.d/2-.35]){const u=waiting.u+dx,v=waiting.v+dz,r=centreRect(u,v,.25,.25);solid(r,ground(u,v),waiting.y+3.2,'terminal-post-'+dx+':'+dz,'terminal-post',1);}
 terminal.waiting=waiting;
 const canteen={id:'sunset-harbour-canteen',u:22,v:590,w:16,d:9,y:ground(22,590)+.165},cr=centreRect(canteen.u,canteen.v,canteen.w,canteen.d);
 if(!safeLot(cr,.3)||!raster('sidewalk',cr,walkY)||!raster('sidewalk',rect(6.25,14,588.9,591.1),walkY))return fail('canteen patio and walk connection',cr);
 for(const p of [waiting,canteen]){solid(centreRect(p.u,p.v,p.w+.4,p.d+.4),p.y+3.25,p.y+3.41,'public-pavilion-roof-'+p.u,'pavilion-overhead',4);if(p===canteen)for(const dx of[-p.w/2+.35,p.w/2-.35])for(const dz of[-p.d/2+.35,p.d/2-.35]){const u=p.u+dx,v=p.v+dz;solid(centreRect(u,v,.25,.25),ground(u,v),p.y+3.2,'canteen-post-'+dx+':'+dz,'pavilion-post',1);}
  for(const dz of[-p.d*.28,p.d*.28]){const u=p.u,v=p.v+dz,y=walkY(u,v),r=centreRect(u,v,3.2,.64);props.push({id:(p===waiting?'terminal':'canteen')+'-bench-'+dz,u,v,y,w:3.2,d:.64});solid(r,y,y+.95,r.id||'public-bench-'+u+':'+v,'public-bench',2);}
 }
 // Map only real pedestrian pavements. Preserve interrupted spans at actual
 // driveways/junctions rather than labeling the carriageway as a footpath.
 function mapPavement(u,v,U,V){
  const n=Math.ceil(Math.hypot(U-u,V-v)/2),points=[];
  const flush=()=>{if(points.length>1)mapWalks.push(points.splice(0));else points.length=0;};
  for(let i=0;i<=n;i++){const t=i/n,q=coord(u+(U-u)*t,v+(V-v)*t),a=sample(q.x,q.z);if(a?.kind==='sidewalk')points.push({...q,y:a.y});else flush();}flush();
 }
 mapPavement(-600,655.125,600,655.125);mapPavement(-600,644.875,600,644.875);mapPavement(-419,535.125,419,535.125);
 for(const u of ties)for(const side of[-1,1])mapPavement(u+side*5.125,535,u+side*5.125,645);
 mapPavement(-43.7,600,-29.1,600);mapPavement(6.3,590,22,590);
 // Small urban park strip above the measured boulevard; no trunks/foliage
 // obstruct road, terminal, highway or original port reserve.
 for(let u=-580;u<=580;u+=29){const v=669,r=centreRect(u,v,.66,.66),crown=centreRect(u,v,8.2,8.2);if(!safeLot(crown,.3)||!dry(u,v,.35))continue;const y=ground(u,v),id='sunset-boulevard-tree-'+u;trees.push({id,x:u,y,z:v,kind:'broadleaf',scale:[.72,.72,.72],yaw:u*.043});solid(r,y,y+7.92,id,'tree',1);}
 // Lane paint remains above exact physical road, never a second surface.
 for(const [id,u,v,U,V]of roads){const l=Math.hypot(U-u,V-v),du=(U-u)/l,dv=(V-v)/l;for(let a=12;a<l-10;a+=13){const p=u+du*a,q=v+dv*a;if(roads.some(([other,x,z,X,Z])=>other!==id&&Math.abs((X-x)*(q-z)-(Z-z)*(p-x))/Math.hypot(X-x,Z-z)<9&&p>=Math.min(x,X)-8&&p<=Math.max(x,X)+8&&q>=Math.min(z,Z)-8&&q<=Math.max(z,Z)+8))continue;const r=du?rect(p,p+du*5,q-.06,q+.06):rect(p-.06,p+.06,q,q+dv*5);const a0=Math.min(r.a,r.b),b0=Math.max(r.a,r.b),c0=Math.min(r.c,r.d),d0=Math.max(r.c,r.d);if(!raster('stripe',rect(a0,b0,c0,d0),(u,v)=>roadY(u,v)+.012,5))return fail('lane marks');}}
 // Record exact baked surface-centroid clearance and no additional overlap
 // with Phase A, including the join interval itself.
 for(const k of ['road','sidewalk','frontage'])for(const t of parts[k]){const u=t.reduce((n,q)=>n+q.u,0)/3,v=t.reduce((n,q)=>n+q.v,0)/3,y=t.reduce((n,q)=>n+q.y,0)/3,pt=coord(u,v);stats.minClearance=Math.min(stats.minClearance,y-ground(u,v));if(!dry(u,v)||port.roadAt(pt.x,pt.z))return fail('original port overlap',{u,v,k});}
 if(stats.maxGrade>.075||stats.minClearance<.014)return fail('surface slope/clearance',{...stats});
 const obstacleBins=new Map();for(const b of solids){for(let i=Math.floor((b.minX-centre.x)/20);i<=Math.floor((b.maxX-centre.x)/20);i++)for(let j=Math.floor((b.minZ-centre.z)/20);j<=Math.floor((b.maxZ-centre.z)/20);j++){const k=i+':'+j,a=obstacleBins.get(k)||[];a.push(b);obstacleBins.set(k,a);}}
 const nearObstacles=(x,z,r=12)=>{if(!hit(x,z,r))return[];const set=new Set();for(let i=Math.floor((x-r-centre.x)/20);i<=Math.floor((x+r-centre.x)/20);i++)for(let j=Math.floor((z-r-centre.z)/20);j<=Math.floor((z+r-centre.z)/20);j++)for(const b of obstacleBins.get(i+':'+j)||[])if(distBox(b,x,z,r))set.add(b);return [...set];};
 const markers=[SUNSET_CITY,{id:terminal.id,name:'Sunset passenger road terminal',...coord(terminal.u,terminal.v),regional:true,regionType:'urban'},{id:'sunset-industrial-west',name:'Sunset machine works',...coord(-510,590),regional:true,regionType:'urban'},{id:canteen.id,name:'Sunset workers’ canteen',...coord(canteen.u,canteen.v),regional:true,regionType:'urban'},{id:'sunset-industrial-east',name:'Sunset distribution yard',...coord(510,590),regional:true,regionType:'urban'}];
 const nearestRoad=p=>{if(!hit(p.x,p.z,35))return null;const q=local(p.x,p.z);let best=null;for(const a of mapPaths){const A=local(a[0].x,a[0].z),Z=local(a.at(-1).x,a.at(-1).z),du=Z.u-A.u,dv=Z.v-A.v,t=Math.max(0,Math.min(1,((q.u-A.u)*du+(q.v-A.v)*dv)/(du*du+dv*dv))),u=A.u+du*t,v=A.v+dv*t,D=Math.hypot(q.u-u,q.v-v),pt=coord(u,v),s=sample(pt.x,pt.z)||port.roadAt(pt.x,pt.z);if(s?.kind==='road'&&D<32&&(!best||D<best.distance))best={...pt,y:s.y,distance:D,yaw:Math.atan2(SUNSET_PORT.ux*du+SUNSET_PORT.vx*dv,SUNSET_PORT.uz*du+SUNSET_PORT.vz*dv),road:SUNSET_CITY.id};}return best;};
 return {site:SUNSET_CITY,parts,placements,foundations,workshops,trucks,terminal,canteen,trees,props,solids,localSolids,nearObstacles,sample,nearestRoad,mapPaths,mapWalks,roadRects,walkRects,markers,reserve:hit,stats:{...stats,buildings:placements.length,modelFamilies:new Set(placements.map(p=>p.model)).size,workshops:workshops.length,truckBays:trucks.length,trees:trees.length,footways:mapWalks.length,physicalRoadPaths:mapPaths.length},destination:SUNSET_CITY};
}
