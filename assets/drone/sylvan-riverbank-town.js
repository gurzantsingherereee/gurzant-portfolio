// Original licensed-kit river approach neighbourhood. No change to the highway,
// river bed or existing bridge. Two surveyed at-grade connections.
import {bazaarPropEnvelope,BAZAAR_PROP_EXTENTS} from './bazaar/layout.js';
import {createEastReachVillage} from './east-reach-village.js';
import {createSylvanResidents} from './sylvan-residents.js';
import {createOrchardRidgeVillage} from './orchard-ridge-village.js';
const SITE=Object.freeze({id:'sylvan-riverbank-town',name:'Sylvan Riverside',x:-23100,z:-8090});
export {SITE as SYLVAN_RIVERSIDE};
const X=[-23160,-23040],Z0=-8020,Z1=-8090,Z2=-8044,H=3.6,W=1.65;
const models=['House_2','House_Dhaba','House_3','House_Cafe','House_Rooftop','House_Studio','House_4'];
const heights=[7.86,7.25,10.51,7.47,7.47,7.57,13.16],fronts=[5.13033,5.04,5.13033,4.15,4.24,4.1,5.13033],widths=[4.545,4.485,4.545,4.485,4.485,4.485,4.545],backs=[3.425,3.38,3.425,3.38,3.38,3.38,3.425];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
function triY(x,z,a,b,c){const ux=b.x-a.x,uz=b.z-a.z,vx=c.x-a.x,vz=c.z-a.z,det=ux*vz-uz*vx;if(Math.abs(det)<1e-9)return null;const px=x-a.x,pz=z-a.z,u=(px*vz-pz*vx)/det,v=(ux*pz-uz*px)/det;return u>=-1e-7&&v>=-1e-7&&u+v<=1.0000001?a.y+u*(b.y-a.y)+v*(c.y-a.y):null;}
export function planSylvanRiverside(base,road,{railReserve=()=>false}={}){
 if(!base?.heightAt||!road?.sample)return null;
 const g0=road.sample(SITE.x,Z0)?.y;if(!Number.isFinite(g0))return null;
 const grade=(x,z)=>g0+.005*(x-SITE.x)+.002*(z-Z0);
 const parts={road:[],walk:[],paint:[],fascia:[],yard:[],garden:[]},paths=[],homes=[],props=[],solids=[],walkerPaths=[],footways=[],archProps=[];
 const point=(x,z,r=0)=>({x,z,y:grade(x,z)+r});
 function rect(x1,z1,x2,z2,r,kind){const a=point(x1,z1,r),b=point(x2,z1,r),c=point(x1,z2,r),d=point(x2,z2,r);parts[kind].push([a,c,b],[b,c,d]);}
 function sample(x,z){if(x<X[0]-10||x>X[1]+10||z<Z1-27||z>Z0)return null;let best=null;for(const k of ['road','walk'])for(const t of parts[k]){const y=triY(x,z,...t);if(y!==null&&(!best||y>best.y))best={y,kind:k==='road'?'road':'sidewalk',material:k==='road'?'asphalt':'paving',route:SITE.id};}return best;}
 // Old road is sampled directly on its actual mesh edge at each junction.
 for(const x of X){
  const edge=Z0-3.98;for(let i=0;i<12;i++){const z=edge-(edge-Z1-H)*i/12,zz=edge-(edge-Z1-H)*(i+1)/12;const endY=q=>grade(q,zz),startY=q=>i?grade(q,z):(road.sample(q,z)?.y??NaN);const a={x:x-H,z,y:startY(x-H)},b={x:x+H,z,y:startY(x+H)},c={x:x-H,z:zz,y:endY(x-H)},d={x:x+H,z:zz,y:endY(x+H)};if(![a,b,c,d].every(p=>Number.isFinite(p.y)))return null;parts.road.push([a,c,b],[b,c,d]);}
  for(const sign of [-1,1])for(const [lo,hi] of [[Z1+H+W,Z2-H],[Z2+H,Z0-10]])rect(x+Math.min(sign*H,sign*(H+W)),lo,x+Math.max(sign*H,sign*(H+W)),hi,.10,'walk');
  paths.push(Array.from({length:36},(_,i)=>point(x,Z0+(Z1-Z0)*i/35)));
 }
 rect(X[0]-H,Z1-H,X[1]+H,Z1+H,0,'road');
 for(const sign of [-1,1]){rect(X[0]+H+W,Z1+Math.min(sign*H,sign*(H+W)),X[1]-H-W,Z1+Math.max(sign*H,sign*(H+W)),.10,'walk');rect(X[0]+6,Z1+sign*3.1-.04,X[1]-6,Z1+sign*3.1+.04,.014,'paint');}
 for(let x=X[0]+8;x<X[1]-8;x+=8)rect(x,Z1-.065,x+3,Z1+.065,.014,'paint');
 paths.push(Array.from({length:61},(_,i)=>point(X[0]+2*i,Z1)));
 // 12 diverse building exteriors, distinct rooflines, with actual 2m paths.
 for(const side of [-1,1])for(let i=0;i<6;i++){
  const id='sylvan-house-'+homes.length,m=(i+3*(side+1))%7,x=X[0]+15+i*18,z=Z1+side*17,yaw=side>0?Math.PI:0,scale=.82+(i%3)*.06,w=widths[m]*scale,front=fronts[m]*scale,back=backs[m]*scale,y=grade(x,z)-.28,face=-side;
  const b={id,kind:'village-building',minX:x-w,maxX:x+w,minZ:z-(face>0?back:front),maxZ:z+(face>0?front:back),minY:y-.3,maxY:y+heights[m]*scale};
  homes.push({id,model:models[m],x,z,y,yaw,scale,kind:i%3===1?'shop':'home',label:i%3===1?['River tea','Local supplies','Riverside café','Craft workshop'][homes.filter(h=>h.kind==='shop').length]:'Residence',bounds:b,face,w,front,back});solids.push(b);
  const a=point(x,Z1+side*(H+W),.1),q={x,z:z+face*(front+.15),y:y+.018};parts.walk.push([{...a,x:x-1},{...q,x:x-1},{...a,x:x+1}],[{...a,x:x+1},{...q,x:x-1},{...q,x:x+1}]);footways.push({points:[a,q],width:2});
  rect(x-7,z-6,x+7,z+6,-.426,'yard');
 }

 // Inner high street completes the formerly empty block without expanding
 // the highway or settlement envelope. Both junctions are real shared
 // carriageways, and the previous raised sidewalks are clipped at mouths.
 rect(X[0]-H,Z2-H,X[1]+H,Z2+H,0,'road');
 for(const side of [-1,1]){
  rect(X[0]+H+W,Z2+Math.min(side*H,side*(H+W)),X[1]-H-W,Z2+Math.max(side*H,side*(H+W)),.10,'walk');
  rect(X[0]+6,Z2+side*3.1-.04,X[1]-6,Z2+side*3.1+.04,.014,'paint');
 }
 for(let x=X[0]+8;x<X[1]-8;x+=8)rect(x,Z2-.065,x+3,Z2+.065,.014,'paint');
 // Mark compact pedestrian crossings just inside the street, not over any
 // existing highway lane. No decorative paint is collision geometry.
 for(const x of [X[0]+7.8,X[1]-8.2])for(let z=Z2-H+.55;z<Z2+H-.3;z+=.87)rect(x-.38,z,x+.38,z+.36,.015,'paint');
 paths.push(Array.from({length:61},(_,i)=>point(X[0]+2*i,Z2)));
 const newLabels=['Travel café','Riverside books','Bicycle repair','Bakery','Local textiles','Garden provisions','River crafts','Lunch counter'];
 for(const side of [-1,1])for(let i=0;i<5;i++){
  if(side<0&&i===2)continue; // pocket garden instead of another structure
  const id='sylvan-inner-'+homes.length,m=(i+3*(side+1)+2)%7,x=X[0]+16+i*22,z=Z2+(side<0?-14:14),yaw=side>0?Math.PI:0,scale=.87+(i%3)*.045,w=widths[m]*scale,front=fronts[m]*scale,back=backs[m]*scale,y=grade(x,z)-.28,face=-side;
  const b={id,kind:'village-building',minX:x-w,maxX:x+w,minZ:z-(face>0?back:front),maxZ:z+(face>0?front:back),minY:y-.3,maxY:y+heights[m]*scale};
  if(solids.some(q=>b.minX<q.maxX+.7&&b.maxX>q.minX-.7&&b.minZ<q.maxZ+.7&&b.maxZ>q.minZ-.7))return null;
  const shop=!(side>0&&i===3);
  homes.push({id,model:models[m],x,z,y,yaw,scale,kind:shop?'shop':'home',label:shop?newLabels[homes.filter(h=>h.kind==='shop').length-4]:'Residence',bounds:b,face,w,front,back});solids.push(b);
  const a=point(x,Z2+side*(H+W),.1),q={x,z:z+face*(front+.15),y:y+.018};parts.walk.push([{...a,x:x-1.15},{...q,x:x-1.15},{...a,x:x+1.15}],[{...a,x:x+1.15},{...q,x:x-1.15},{...q,x:x+1.15}]);footways.push({points:[a,q],width:2.3});
  // Tight paved forecourts only where adjacent to the building, avoiding
  // the highway reservation, neighbouring façades and sidewalk.
  rect(x-7,z-5.8,x+7,z+5.8,-.426,'yard');
 }
 // Public pocket green / actual paving loop. Bench and tree footprints are
 // surveyed below, so the central clear footway remains fully traversable.
 rect(SITE.x-8.2,Z2-19,SITE.x+8.2,Z2-5.25,-.416,'garden');
 rect(SITE.x-1.7,Z2-18,SITE.x+1.7,Z2-5.25,.10,'walk');
 rect(SITE.x-5.5,Z2-18,SITE.x+5.5,Z2-15,.10,'walk');
 footways.push({points:[point(SITE.x,Z2-5.25,.1),point(SITE.x,Z2-16.5,.1)],width:3.4});
 const market=null;
 // Market location is a garden pocket, not a claimed interior.
 for(let i=0;i<5;i++){const x=X[0]+24+i*18,z=Z1+25,y=grade(x,z)-.43,id='sylvan-tree-'+i;props.push({id,x,z,y,kind:'tree'});solids.push({id,kind:'tree',minX:x-.3,maxX:x+.3,minZ:z-.3,maxZ:z+.3,minY:y,maxY:y+10});}
 for(let i=0;i<10;i++){const x=X[0]+6+i*11,z=Z1-9,y=grade(x,z)-.43,id='sylvan-shrub-'+i;props.push({id,x,z,y,kind:'shrub'});}
 const near=(x,z,r=0)=>x>=X[0]-9-r&&x<=X[1]+9+r&&z>=Z1-26-r&&z<=Z0-5+r;
 const heightAt=(x,z)=>{const old=base.heightAt(x,z);if(!near(x,z,20)||base.waterAt(x,z)||road.roadNear(x,z,.1))return old;const d=Math.min(x-X[0]+9,X[1]+9-x,z-Z1+26,Z0-5-z),t=smooth((d+20)/20)*smooth((Z0-4-z)/5);return old+(grade(x,z)-.45-old)*t;};
 let dryChecks=0,maxCut=0;for(let x=X[0]-10;x<=X[1]+10;x+=2)for(let z=Z1-24;z<=Z0-4;z+=2){if(base.waterAt(x,z,.5)||railReserve(x,z,.5))return null;maxCut=Math.max(maxCut,Math.abs(heightAt(x,z)-base.heightAt(x,z)));dryChecks++;}if(maxCut>3)return null;

 // Survey original cart and scooter GLB model envelopes in open side yards.
 const overlaps=(a,b,m=.25)=>a.minX<b.maxX+m&&a.maxX>b.minX-m&&a.minZ<b.maxZ+m&&a.maxZ>b.minZ-m;
 function clean(b){if(solids.some(q=>overlaps(b,q,.4)))return false;for(let x=b.minX-.2;x<=b.maxX+.21;x+=.3)for(let z=b.minZ-.2;z<=b.maxZ+.21;z+=.3)if(sample(x,z)||road.roadNear(x,z,.6)||base.waterAt(x,z,.4)||railReserve(x,z,.6))return false;return true;}
 for(const [i,h] of homes.entries()){
  const model=h.kind==='shop'?(i%2?'TeaCart':'Crates'):(i%2?'ScooterRed':'ScooterBlue'),scale=model==='TeaCart'?.8:model==='Crates'?.85:.85;
  for(const sign of [i%2?1:-1,i%2?-1:1]){
   const x=h.x+sign*(h.w+2),z=h.z+h.face*2,y=Math.max(heightAt(x,z),grade(x,z)-.426)+.025-BAZAAR_PROP_EXTENTS[model][0][1]*scale,p={id:'sylvan-prop-'+i,model,x,y,z,yaw:h.yaw,scale},b=bazaarPropEnvelope(p);
   if(!clean(b))continue;archProps.push(p);solids.push({...b,id:p.id,kind:'village-front-prop'});break;
  }
 }
 // Alternate planted verge and lights. Trim every footprint to the actual
 // sidewalk/drive envelope; visible leaves never create fake colliders.
 for(const side of [-1,1])for(let i=0;i<5;i++){
  const x=X[0]+24+i*18,z=Z1+side*8.1,y=heightAt(x,z),kind=i%2?'lamp':'tree',radius=kind==='lamp'?.19:.3,id='sylvan-verge-'+side+':'+i,b={id,kind,minX:x-radius,maxX:x+radius,minZ:z-radius,maxZ:z+radius,minY:y-.08,maxY:y+(kind==='lamp'?3.7:9)};
  if(!clean(b))continue;props.push({id,x,z,y,kind});solids.push(b);
 }

 // A public planted pocket with two real seats and a clear central path.
 // Existing renderer's bench geometry is 2.3m wide x .55m deep.
 for(const side of [-1,1]){
  const x=SITE.x+side*4.15,z=Z2-12.2,y=heightAt(x,z),id='sylvan-pocket-seat-'+side,b={id,kind:'bench',minX:x-1.15,maxX:x+1.15,minZ:z-.275,maxZ:z+.275,minY:y,maxY:y+.52};
  if(clean(b)){props.push({id,x,z,y,kind:'bench'});solids.push(b);}
  const xx=SITE.x+side*6.2,zz=Z2-9.2,yy=heightAt(xx,zz),tree={id:'sylvan-pocket-tree-'+side,kind:'tree',minX:xx-.3,maxX:xx+.3,minZ:zz-.3,maxZ:zz+.3,minY:yy,maxY:yy+10};
  if(clean(tree)){props.push({id:tree.id,x:xx,z:zz,y:yy,kind:'tree'});solids.push(tree);}
 }
 // Fine-grained greenery and lamps occupy the gaps between shop lots and
 // sidewalks, not in the connecting road or pedestrian entrance paths.
 for(const side of [-1,1])for(let i=0;i<4;i++){
  const x=X[0]+27+i*22,z=Z2+side*8.1,y=heightAt(x,z),kind=(i+Number(side>0))%2?'lamp':'tree',radius=kind==='lamp'?.19:.3,id='sylvan-inner-verge-'+side+':'+i,b={id,kind,minX:x-radius,maxX:x+radius,minZ:z-radius,maxZ:z+radius,minY:y-.08,maxY:y+(kind==='lamp'?3.7:9)};
  if(clean(b)){props.push({id,x,z,y,kind});solids.push(b);}
 }
 for(const b of solids)for(const x of [b.minX,b.maxX])for(const z of [b.minZ,b.maxZ])if(sample(x,z)||road.roadNear(x,z,1)||base.waterAt(x,z,.5)||railReserve(x,z,1))return null;
 for(const zz of [Z1,Z2])for(const side of [-1,1])walkerPaths.push({id:'sylvan-walk-'+zz+':'+side,points:Array.from({length:23},(_,i)=>point(X[0]+7+i*4.7,zz+side*4.35,.1))});
 const profile={...base,heightAt,continentSample(x,z){return {...base.continentSample(x,z),height:heightAt(x,z)}},capitalDevelopmentNear:(x,z,r=0)=>near(x,z,r)||!!base.capitalDevelopmentNear?.(x,z,r),continentalRoadNear:(x,z,r=0)=>!!sample(x,z)||!!base.continentalRoadNear?.(x,z,r),surfaceAt(x,z,o={}){const q=sample(x,z),a=base.surfaceAt?.(x,z,o);return q&&(!a||a.kind==='ground'||q.y>=a.y)?q:a?.kind==='ground'?{...a,y:heightAt(x,z)}:a;},roadAt(x,z,o){return sample(x,z)||base.roadAt?.(x,z,o)}};
 const nearestRoad=p=>{let best;for(const path of paths)for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz),t=clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/(l*l),0,1),x=a.x+t*dx,z=a.z+t*dz,distance=Math.hypot(x-p.x,z-p.z);if(distance<12&&(!best||distance<best.distance))best={x,z,y:grade(x,z),distance,yaw:Math.atan2(-dx,-dz),lane:{road:{kind:'local'}},road:SITE.id};}return best||null;};
 return {profile,paths,mapPaths:paths,parts,homes,props,solids,walkerPaths,footways,archProps,market,grade,sample,nearestRoad,residentRailReserve:railReserve,developmentNear:near,zoneAt:(x,z)=>near(x,z)?SITE:null,localRoadNear:(x,z,r=0)=>!!sample(x,z)||!!(r&&nearestRoad({x,z})?.distance<r+H),stats:{homes:homes.length,shops:homes.filter(h=>h.kind==='shop').length,connections:2,innerJunctions:2,roadLength:380,dryChecks,maxCut,frontProps:archProps.length,trees:props.filter(p=>p.kind==='tree').length,lamps:props.filter(p=>p.kind==='lamp').length,benches:props.filter(p=>p.kind==='bench').length}};
}
export function createSylvanRiverside(scene,{base,road,railReserve,...opts}){
 const river=createEastReachVillage(scene,{base,eastReach:road,site:SITE,planFactory:(b,r)=>planSylvanRiverside(b,r,{railReserve}),residentFactory:createSylvanResidents,...opts});if(!river)return null;
 const orchard=createOrchardRidgeVillage(scene,{base:river.profile,road,railReserve,...opts});if(!orchard)return river;river.root.add(orchard.root);
 const update=(...args)=>{river.update(...args);orchard.update(...args);};return {...river,orchard,profile:orchard.profile,mapPaths:[...river.mapPaths,...orchard.mapPaths],sample:(...args)=>river.sample(...args)||orchard.sample(...args),nearestRoad:p=>river.nearestRoad(p)||orchard.nearestRoad(p),developmentNear:(...args)=>river.developmentNear(...args)||orchard.developmentNear(...args),localRoadNear:(...args)=>river.localRoadNear(...args)||orchard.localRoadNear(...args),zoneAt:(x,z)=>river.zoneAt(x,z)||orchard.zoneAt(x,z),update,prepare:update,setTier:t=>{river.setTier(t);orchard.setTier(t);},nearObstacles:(...args)=>[...river.nearObstacles(...args),...orchard.nearObstacles(...args)],nearestResident:p=>river.nearestResident(p)||orchard.nearestResident(p),interactionAt:(...args)=>river.interactionAt(...args)||orchard.interactionAt(...args),get ready(){return orchard.stats.loaded?orchard.ready:river.ready;},dispose(){orchard.dispose();river.dispose();}};
}
