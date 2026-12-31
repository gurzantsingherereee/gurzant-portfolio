// Orchard Lane is a small, actual roadside cooperative west of Orchard Ridge.
// No atlas-only teleport, new rail station, water or old-village alteration.
import {createEastReachVillage} from './east-reach-village.js';
import {bazaarPropEnvelope,BAZAAR_PROP_EXTENTS} from './bazaar/layout.js';
export const ORCHARD_LANE=Object.freeze({id:'sylvan-riverbank-town-orchard-lane',name:'Orchard Lane Cooperative',x:-20800,z:-8084,minX:-20870,maxX:-20730,minZ:-8145,maxZ:-8038});
const S=ORCHARD_LANE,X=[S.minX,S.maxX],Z=[-8120,-8084,-8048],H=3.6,W=1.75,C=12;
const clamp=t=>Math.max(0,Math.min(1,t)),smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
const inside=(b,x,z,r=0)=>x>=b.minX-r&&x<=b.maxX+r&&z>=b.minZ-r&&z<=b.maxZ+r;
const overlap=(a,b,r=0)=>a.minX<b.maxX+r&&a.maxX>b.minX-r&&a.minZ<b.maxZ+r&&a.maxZ>b.minZ-r;
const KIT=[['House_2',4.545,7.86,3.425,5.13033],['House_3',4.545,10.51,3.425,5.13033],['House_Studio',4.485,7.57,3.38,4.1],['House_Cafe',4.485,7.47,3.38,4.15],['House_Dhaba',4.485,7.25,3.38,5.04],['House_Rooftop',4.485,7.47,3.38,4.24],['House_4',4.545,13.16,3.425,5.13033]];
function triY(x,z,a,b,c){const u=b.x-a.x,v=b.z-a.z,s=c.x-a.x,t=c.z-a.z,d=u*t-v*s;if(Math.abs(d)<1e-10)return null;const p=((x-a.x)*t-(z-a.z)*s)/d,q=(u*(z-a.z)-v*(x-a.x))/d;return p>=-1e-8&&q>=-1e-8&&p+q<=1.00000001?a.y+p*(b.y-a.y)+q*(c.y-a.y):null;}
export function planOrchardLane(base,road,{railReserve=()=>false,airfieldReserve=()=>false,oldSolids=[]}={}){
 if(!base?.heightAt||!road?.sample)return null;
 const y0=road.sample(X[0],-8020)?.y,y1=road.sample(X[1],-8020)?.y;if(!Number.isFinite(y0)||!Number.isFinite(y1))return null;
 const grade=(x,z)=>y0+(y1-y0)*(x-X[0])/(X[1]-X[0])+.001*(z+8020);
 const parts={road:[],walk:[],paint:[],fascia:[],yard:[],garden:[]},paths=[],footways=[],homes=[],props=[],solids=[],archProps=[],walkerPaths=[],bins=new Map(),segs=[];
 const point=(x,z,r=0)=>({x,z,y:grade(x,z)+r}),key=(x,z)=>Math.floor(x/C)+','+Math.floor(z/C);
 function add(k,t){parts[k].push(t);if(k!=='road'&&k!=='walk')return;for(let i=Math.floor(Math.min(...t.map(p=>p.x))/C);i<=Math.floor(Math.max(...t.map(p=>p.x))/C);i++)for(let j=Math.floor(Math.min(...t.map(p=>p.z))/C);j<=Math.floor(Math.max(...t.map(p=>p.z))/C);j++){const a=i+','+j;if(!bins.has(a))bins.set(a,[]);bins.get(a).push({k,t});}}
 function rect(x,z,X,Z,r,k){if(X<=x||Z<=z)return;const a=point(x,z,r),b=point(X,z,r),c=point(x,Z,r),d=point(X,Z,r);add(k,[a,c,b]);add(k,[b,c,d]);}
 function sample(x,z){let best=null;for(const {k,t} of bins.get(key(x,z))||[]){const y=triY(x,z,...t);if(y!==null&&(!best||y>best.y))best={y,kind:k==='road'?'road':'sidewalk',material:k==='road'?'asphalt':'paving',route:S.id};}return best;}
 function path(x,z,X,Z){const n=Math.ceil(Math.hypot(X-x,Z-z)/2),out=Array.from({length:n+1},(_,i)=>point(x+(X-x)*i/n,z+(Z-z)*i/n));paths.push(out);segs.push([out[0],out.at(-1)]);return out;}
 // Three actual internal cross streets, two longitudinal streets. Shared
 // intersections covered once; sidewalks stop before street mouths.
 for(const z of Z){rect(X[0]+H,z-H,X[1]-H,z+H,0,'road');path(X[0],z,X[1],z);for(const s of [-1,1]){rect(X[0]+H+W,z+Math.min(s*H,s*(H+W)),X[1]-H-W,z+Math.max(s*H,s*(H+W)),.10,'walk');rect(X[0]+H,z+s*3.2-.035,X[1]-H,z+s*3.2+.035,.014,'paint');}for(let x=X[0]+8;x<X[1]-8;x+=7)rect(x,z-.055,x+2.8,z+.055,.014,'paint');}
 for(const x of X)for(let i=1;i<Z.length;i++){const a=Z[i-1],b=Z[i];rect(x-H,a+H,x+H,b-H,0,'road');path(x,a,x,b);for(const s of [-1,1]){rect(x+Math.min(s*H,s*(H+W)),a+H+W,x+Math.max(s*H,s*(H+W)),b-H-W,.10,'walk');rect(x+s*3.2-.035,a+H,x+s*3.2+.035,b-H,.014,'paint');}}
 for(const x of X)for(const z of Z){rect(x-H,z-H,x+H,z+H,0,'road');for(const sx of [-1,1])for(const sz of [-1,1])rect(x+Math.min(sx*H,sx*(H+W)),z+Math.min(sz*H,sz*(H+W)),x+Math.max(sx*H,sx*(H+W)),z+Math.max(sz*H,sz*(H+W)),.10,'walk');}
 const obstacle=(x,z,r)=>oldSolids.some(b=>inside(b,x,z,r));
 const blocked=(x,z,r)=>!!base.waterAt(x,z,r)||railReserve(x,z,r)||airfieldReserve(x,z,r)||obstacle(x,z,r);
 let approaches=0,maxApproachGrade=0;
 for(const x of X){
  const edge=-8023.98,end=Z.at(-1)+H,n=24;
  function at(px,i){const z=edge+(end-edge)*i/n,old=road.sample(px,edge)?.y;if(!Number.isFinite(old))return null;return{x:px,z,y:old+(grade(px,z)-old)*smooth(i/n)};}
  for(let i=0;i<n;i++){const a=at(x-H,i),b=at(x+H,i),c=at(x-H,i+1),d=at(x+H,i+1);if(!a||!b||!c||!d)return null;maxApproachGrade=Math.max(maxApproachGrade,Math.abs(c.y-a.y)/Math.abs(c.z-a.z),Math.abs(d.y-b.y)/Math.abs(d.z-b.z));add('road',[a,c,b]);add('road',[b,c,d]);}
  for(let z=edge;z>=end;z-=.5)for(let dx=-H;dx<=H+.001;dx+=.6){approaches++;if(blocked(x+dx,z,.6))return null;}
  const p=path(x,-8020,x,Z.at(-1));for(const q of p){const r=sample(q.x,q.z)||road.sample(q.x,q.z);if(r)q.y=r.y;}
  for(const s of [-1,1])rect(x+Math.min(s*H,s*(H+W)),Z.at(-1)+H+W,x+Math.max(s*H,s*(H+W)),-8036,.10,'walk');
 }
 if(maxApproachGrade>.09)return null;
 const develop=(x,z,r=0)=>inside(S,x,z,r)||X.some(q=>Math.abs(x-q)<=H+W+r&&z>=Z.at(-1)-r&&z<=-8024+r);
 function roadNear(x,z,r=0){if(!develop(x,z,r+20))return false;if(sample(x,z))return true;return segs.some(([a,b])=>{const dx=b.x-a.x,dz=b.z-a.z,l=dx*dx+dz*dz,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/l);return Math.hypot(x-a.x-dx*t,z-a.z-dz*t)<H+W+r;});}
 function heightAt(x,z){const old=base.heightAt(x,z);if(!inside(S,x,z,12)||z>-8028||base.waterAt(x,z)||road.roadNear(x,z,.1)||base.capitalDevelopmentNear?.(x,z,.1))return old;const d=Math.min(x-S.minX,S.maxX-x,z-S.minZ,S.maxZ-z),w=smooth((d+12)/12)*smooth((-8028-z)/10);return old+(grade(x,z)-.40-old)*w;}
 let dryChecks=0,maxCut=0;for(let x=S.minX-12;x<=S.maxX+12;x+=2)for(let z=S.minZ-12;z<=S.maxZ;z+=2){dryChecks++;if(blocked(x,z,.6)||base.capitalDevelopmentNear?.(x,z,.4)||base.continentalRoadNear?.(x,z,.4))return null;maxCut=Math.max(maxCut,Math.abs(heightAt(x,z)-base.heightAt(x,z)));}if(maxCut>1.1)return null;
 const cols=[-20847,-20816,-20785,-20754],rows=[{z:-8108,face:-1,road:-8120},{z:-8096,face:1,road:-8084},{z:-8072,face:-1,road:-8084},{z:-8060,face:1,road:-8048}];
 const labels=['Cooperative dairy','Orchard kitchen café','Local provisions','Garden seed shop','Village tailoring','Fruit packing shed'];
 let shop=0;
 for(const [j,r] of rows.entries())for(const [i,x] of cols.entries()){
  if(i===1&&j<2)continue; // courtyard reserved instead of two residential lots
  const idx=homes.length,m=(i*2+j*3)%KIT.length,[model,halfW,h,backD,frontD]=KIT[m],scale=.77+(idx%4)*.045,z=r.z,face=r.face,yaw=face>0?0:Math.PI,w=halfW*scale,back=backD*scale,front=frontD*scale,y=grade(x,z)-.24,id='orchard-lane-home-'+idx;
  const kind=idx%3===1||idx===0?'shop':'home',b={id,kind:'village-building',minX:x-w,maxX:x+w,minZ:z-(face>0?back:front),maxZ:z+(face>0?front:back),minY:y-.20,maxY:y+h*scale};
  if(solids.some(q=>overlap(q,b,.65)))return null;for(let a=b.minX-.25;a<=b.maxX+.25;a+=.75)for(let c=b.minZ-.25;c<=b.maxZ+.25;c+=.75)if(sample(a,c)||blocked(a,c,.45)||road.roadNear(a,c,.5))return null;
  homes.push({id,model,x,z,y,scale,yaw,face,w,back,front,kind,label:kind==='shop'?labels[shop++%labels.length]:'Residence',bounds:b});solids.push(b);
  rect(x-6.8,z-4.8,x+6.8,z+4.8,-.376,'yard');
  const startZ=r.road-face*(H+W),a=point(x,startZ,.10),q={x,z:z+face*(front+.20),y:y+.018};add('walk',[{...a,x:x-1},{...q,x:x-1},{...a,x:x+1}]);add('walk',[{...a,x:x+1},{...q,x:x-1},{...q,x:x+1}]);footways.push({id:id+'-front',points:[a,q],width:2});
  // Small garden strips, not fake agricultural biome/crop fields.
  rect(x+5.6,z-2.4,x+8.2,z+2.4,-.366,'garden');rect(x-8.2,z-2.4,x-5.6,z+2.4,-.366,'garden');
 }
 const market={id:'orchard-lane-cooperative-market',name:'Orchard Lane produce cooperative',x:cols[1],z:-8102,minX:cols[1]-9,maxX:cols[1]+9,minZ:-8114,maxZ:-8090};
 rect(market.minX,market.minZ,market.maxX,market.maxZ,.10,'walk');
 rect(market.x-1.5,-8120+H+W,market.x+1.5,market.minZ,.10,'walk');rect(market.x-1.5,market.maxZ,market.x+1.5,-8084-H-W,.10,'walk');
 footways.push({id:'orchard-lane-court-walk',points:[point(market.x,-8120+H+W,.10),point(market.x,-8084-H-W,.10)],width:3});
 const solidProp=(kind,x,z,w,d,h,extra={})=>{const y=sample(x,z)?.y??heightAt(x,z),id='orchard-lane-'+kind+'-'+x+':'+z,b={id,kind:kind==='stall'?'market-stall':kind,minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2,minY:y,maxY:y+h};if(solids.some(q=>overlap(q,b,.3)))return false;props.push({id,kind,x,z,y,...extra});solids.push(b);return true;};
 for(const s of [-1,1])for(const z of [-8108,-8096])if(!solidProp('stall',market.x+s*5.6,z,4,2.6,2.55,{goods:'produce'}))return null;
 for(const s of [-1,1]){solidProp('bench',market.x+s*5.6,-8102,2.3,.6,.58);solidProp('market-sign-post',market.x+s*2.3,market.minZ+1,.14,.14,2.8);}
 function plant(kind,x,z){const y=heightAt(x,z),w=kind==='tree'?.66:kind==='shrub'?.75:.18,b={minX:x-w/2,maxX:x+w/2,minZ:z-w/2,maxZ:z+w/2};if(roadNear(x,z,kind==='tree'?3.5:.4)||solids.some(q=>overlap(q,b,kind==='tree'?2:.5))||blocked(x,z,.6))return;solidProp(kind,x,z,w,w,kind==='tree'?9:kind==='shrub'?.9:3.7);}
 for(let x=X[0]+12;x<X[1]-8;x+=13)plant('tree',x,S.minZ+9);
 for(const x of [X[0]-7,X[1]+7])for(let z=-8134;z<=-8050;z+=13)plant('tree',x,z);
 for(const r of rows)for(const x of cols){plant('shrub',x+6.9,r.z+2);plant('shrub',x-6.9,r.z-2);}
 for(const z of Z)for(const x of [X[0]+12,S.x,X[1]-12])plant('lamp',x,z+H+W+1.1);
 for(const h of homes.filter((q,i)=>i%3===0)){const model=h.kind==='shop'?'Crates':'ScooterBlue',scale=.72,x=h.x+h.w+1.25,z=h.z+h.face*2,y=Math.max(heightAt(x,z),grade(x,z)-.376)+.025-BAZAAR_PROP_EXTENTS[model][0][1]*scale,p={id:'orchard-lane-prop-'+h.id,model,x,z,y,yaw:h.yaw,scale},b=bazaarPropEnvelope(p);if(!solids.some(q=>overlap(q,b,.35))&&!roadNear(x,z,1)&&!blocked(x,z,1)){archProps.push(p);solids.push({...b,id:p.id,kind:'village-front-prop'});}}
 for(const z of Z)for(const s of [-1,1]){const a=X[0]+H+W+.5,b=X[1]-H-W-.5,n=Math.ceil((b-a)/4);walkerPaths.push({id:'orchard-lane-walk-'+z+':'+s,points:Array.from({length:n+1},(_,i)=>point(a+(b-a)*i/n,z+s*(H+W*.5),.10))});}
 for(const z of Z)for(const x of X)for(let j=0;j<4;j++)rect(x-2.8+j*1.55,z+H+.12,x-2.25+j*1.55,z+H+1.1,.014,'paint');
 const nearestRoad=p=>{if(!develop(p.x,p.z,40))return null;let best=null;for(const [a,b] of segs){const dx=b.x-a.x,dz=b.z-a.z,t=clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz)),x=a.x+t*dx,z=a.z+t*dz,distance=Math.hypot(p.x-x,p.z-z),q=sample(x,z)||road.sample(x,z);if(q&&distance<13&&(!best||distance<best.distance))best={x,z,y:q.y,distance,yaw:Math.atan2(-dx,-dz),road:S.id,lane:{road:{kind:'collector'}}};}return best;};
 const profile={...base,heightAt,continentSample(x,z){const a=base.continentSample(x,z);return inside(S,x,z,12)?{...a,height:heightAt(x,z)}:a;},capitalDevelopmentNear:(x,z,r=0)=>develop(x,z,r)||!!base.capitalDevelopmentNear?.(x,z,r),continentalRoadNear:(x,z,r=0)=>roadNear(x,z,r)||!!base.continentalRoadNear?.(x,z,r),roadAt(x,z,o){const q=sample(x,z);return q?.kind==='road'?q:base.roadAt?.(x,z,o)},surfaceAt(x,z,o={}){const q=sample(x,z),a=base.surfaceAt?.(x,z,o);if(q&&(!a||a.kind==='ground'||q.y>=a.y)&&(!Number.isFinite(o.priorY)||Math.abs(q.y-o.priorY)<.75))return q;return a?.kind==='ground'&&inside(S,x,z,12)?{...a,y:heightAt(x,z)}:a;},groundMaterialAt(x,z){return sample(x,z)?.material||base.groundMaterialAt?.(x,z)},placeFlight(p,c=2.6){const q=base.placeFlight(p,c);if(!develop(p.x,p.z,15))return q;const floor=Math.max(heightAt(p.x,p.z)+c,(sample(p.x,p.z)?.y??-Infinity)+c);const y=Math.max(q.y,floor);return{...q,y,height:Math.max(q.height??q.y,floor)}}};
 return{profile,paths,mapPaths:paths,parts,homes,props,solids,walkerPaths,footways,archProps,market,grade,sample,nearestRoad,developmentNear:develop,zoneAt:(x,z)=>develop(x,z)?S:null,localRoadNear:roadNear,stats:{homes:homes.length,shops:shop,models:new Set(homes.map(h=>h.model)).size,connections:2,roads:paths.length,roadLength:segs.reduce((s,[a,b])=>s+Math.hypot(a.x-b.x,a.z-b.z),0),dryChecks,maxCut,maxApproachGrade,approaches,walkways:footways.length,marketStalls:4,trees:props.filter(p=>p.kind==='tree').length}};
}
export function attachOrchardLane(scene,{base,town,road,railReserve,airfieldReserve,oldSolids=[],...opts}){
 if(!town?.orchard)return null;
 const lane=createEastReachVillage(scene,{base,eastReach:road,site:ORCHARD_LANE,planFactory:(b,r)=>planOrchardLane(b,r,{railReserve,airfieldReserve,oldSolids:[...oldSolids,...town.solids,...town.orchard.solids]}),loadRadius:235,...opts});
 if(!lane)return null;
 town.root.add(lane.root);
 const update=(...a)=>{town.update(...a);lane.update(...a);};
 return {...town,orchardLane:lane,profile:lane.profile,mapPaths:[...town.mapPaths,...lane.mapPaths],sample:(...a)=>town.sample(...a)||lane.sample(...a),nearestRoad:p=>town.nearestRoad(p)||lane.nearestRoad(p),developmentNear:(...a)=>town.developmentNear(...a)||lane.developmentNear(...a),localRoadNear:(...a)=>town.localRoadNear(...a)||lane.localRoadNear(...a),zoneAt:(x,z)=>town.zoneAt(x,z)||lane.zoneAt(x,z),update,prepare:update,setTier:t=>{town.setTier(t);lane.setTier(t)},nearObstacles:(...a)=>[...town.nearObstacles(...a),...lane.nearObstacles(...a)],nearestResident:p=>town.nearestResident(p)||lane.nearestResident(p),interactionAt:(...a)=>town.interactionAt(...a)||lane.interactionAt(...a),get ready(){return lane.stats.loaded?lane.ready:town.ready},dispose(){lane.dispose();town.dispose()}};
}
