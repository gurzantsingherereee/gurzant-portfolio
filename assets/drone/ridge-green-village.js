// A compact green neighbourhood on the rail-opposite side of the actual
// West Ridge highway. One connected loop, a planted pedestrian court and
// original detailed GLB storefronts; no new teleport or separate atlas.
import {createEastReachVillage} from './east-reach-village.js';
import {BAZAAR_PROP_EXTENTS,bazaarPropEnvelope} from './bazaar/layout.js';
export const RIDGE_GREEN=Object.freeze({id:'ridge-green',name:'Ridge Green',x:-17330,z:-7794,minX:-17420,maxX:-17240,minZ:-7860,maxZ:-7735});
const S=RIDGE_GREEN,H=3.6,W=1.65,C=16,X=[-17405,-17355,-17305,-17255],Z=[-7828,-7760];
const clamp=t=>Math.min(1,Math.max(0,t)),smooth=t=>{t=clamp(t);return t*t*(3-2*t)},mix=(a,b,t)=>a+(b-a)*t;
const inside=(x,z,r=0)=>x>=S.minX-r&&x<=S.maxX+r&&z>=S.minZ-r&&z<=S.maxZ+r;
const overlap=(a,b,r=0)=>a.minX<b.maxX+r&&a.maxX>b.minX-r&&a.minZ<b.maxZ+r&&a.maxZ>b.minZ-r;
const kit=[['House_2',4.545,7.86,3.425,5.13033],['House_3',4.545,10.51,3.425,5.13033],['House_Studio',4.485,7.57,3.38,4.10],['House_Cafe',4.485,7.47,3.38,4.15],['House_Dhaba',4.485,7.25,3.38,5.04],['House_Rooftop',4.485,7.47,3.38,4.24]];
const labels=['Ridge bakery','Market provisions','Cycle repair','Tea garden','Local craft studio','Village kitchen','Farm supplies','Tailor & cloth'];
function triY(x,z,a,b,c){const u=b.x-a.x,v=b.z-a.z,s=c.x-a.x,t=c.z-a.z,det=u*t-v*s;if(Math.abs(det)<1e-10)return null;const p=((x-a.x)*t-(z-a.z)*s)/det,q=(u*(z-a.z)-v*(x-a.x))/det;return p>=-1e-8&&q>=-1e-8&&p+q<=1.00000001?a.y+p*(b.y-a.y)+q*(c.y-a.y):null;}
export function planRidgeGreen(base,road,{railReserve=()=>false,airfieldReserve=()=>false,oldSolids=[],debug=[]}={}){
 const fail=(reason,data={})=>{debug.push({reason,...data});return null};
 if(!base?.heightAt||!road?.sample||!road.sections?.length)return null;
 const section=road.sections.reduce((a,b)=>Math.abs(a.d-19505)<Math.abs(b.d-19505)?a:b);
 if(Math.hypot(section.x+17330.736342,section.z+7698.71734)>.1)return null;
 const roadZ=x=>section.z+(x-section.x)*section.dz/section.dx;
 const edge=x=>{const z0=roadZ(x);for(let z=z0-15;z<=z0;z+=.025){const q=road.sample(x,z);if(q?.kind==='road')return {x,z:z+.015,y:road.sample(x,z+.015)?.y??q.y};}return null;};
 const oldY=road.sample(section.x,section.z)?.y,centre=base.heightAt(S.x,S.z);
 if(!Number.isFinite(oldY)||!Number.isFinite(centre))return null;
 const grade=(x,z)=>centre+.001*(x-S.x)-.0015*(z-S.z)+.39;
 const parts={road:[],walk:[],paint:[],fascia:[],yard:[],garden:[]},paths=[],walkways=[],solids=[],homes=[],props=[],footways=[],walkerPaths=[],archProps=[],bins=new Map(),segs=[];
 const point=(x,z,r=0)=>({x,z,y:grade(x,z)+r}),key=(x,z)=>Math.floor(x/C)+','+Math.floor(z/C);
 function add(k,t){parts[k].push(t);if(k!=='road'&&k!=='walk')return;for(let i=Math.floor(Math.min(...t.map(p=>p.x))/C);i<=Math.floor(Math.max(...t.map(p=>p.x))/C);i++)for(let j=Math.floor(Math.min(...t.map(p=>p.z))/C);j<=Math.floor(Math.max(...t.map(p=>p.z))/C);j++){const id=i+','+j;if(!bins.has(id))bins.set(id,[]);bins.get(id).push({k,t});}}
 function quad(k,a,b,c,d){add(k,[a,c,b]);add(k,[b,c,d]);}
 function rect(x,z,A,B,r,k){if(A<=x||B<=z)return;quad(k,point(x,z,r),point(A,z,r),point(x,B,r),point(A,B,r));}
 function sample(x,z){let best=null;for(const{k,t}of bins.get(key(x,z))||[]){const y=triY(x,z,...t);if(y!==null&&(!best||y>best.y))best={y,kind:k==='road'?'road':'sidewalk',material:k==='road'?'asphalt':'paving',route:S.id};}return best;}
 function path(a,b,id){const n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/1.8),out=Array.from({length:n+1},(_,i)=>{const t=i/n,x=mix(a.x,b.x,t),z=mix(a.z,b.z,t);return{x,z,y:sample(x,z)?.y??road.sample(x,z)?.y??grade(x,z),d:Math.hypot(x-a.x,z-a.z)}});out.id=id;paths.push(out);segs.push([a,b]);return out;}
 // A true rectilinear loop with two cross-streets, sidewalks and junction caps.
 for(const z of Z)for(let i=1;i<X.length;i++){const a=X[i-1],b=X[i];rect(a+H,z-H,b-H,z+H,0,'road');for(const s of [-1,1]){rect(a+H+W,z+Math.min(s*H,s*(H+W)),b-H-W,z+Math.max(s*H,s*(H+W)),.10,'walk');rect(a+H,z+s*3.25-.045,b-H,z+s*3.25+.045,.014,'paint');}for(let x=a+7;x<b-7;x+=7)rect(x,z-.055,x+2.8,z+.055,.014,'paint');path(point(a,z),point(b,z),'ridge-green-h-'+z+':'+i);}
 for(const x of X){rect(x-H,Z[0]+H,x+H,Z[1]-H,0,'road');for(const s of [-1,1])rect(x+Math.min(s*H,s*(H+W)),Z[0]+H+W,x+Math.max(s*H,s*(H+W)),Z[1]-H-W,.10,'walk');for(let z=Z[0]+7;z<Z[1]-7;z+=7)rect(x-.055,z,x+.055,z+2.8,.014,'paint');path(point(x,Z[0]),point(x,Z[1]),'ridge-green-v-'+x);}
 for(const x of X)for(const z of Z){rect(x-H,z-H,x+H,z+H,0,'road');for(const sx of [-1,1])for(const sz of [-1,1])rect(x+Math.min(sx*H,sx*(H+W)),z+Math.min(sz*H,sz*(H+W)),x+Math.max(sx*H,sx*(H+W)),z+Math.max(sz*H,sz*(H+W)),.10,'walk');}
 const touches=[],access=[];
 // Each perpendicular approach is measured to the existing diagonal asphalt
 // edge independently across its width. Never change the motorway surface.
 let maxApproachGrade=0;
 for(const x of [X[0],X.at(-1)]){
  const left=edge(x-H),right=edge(x+H),mid=edge(x),start=Z[1]+H;if(!left||!right||!mid||mid.z-start<25)return fail("approach", {x,left,right,mid,start});
  const ramp=(u,t)=>{const t0=clamp((u-(x-H))/(2*H)),e={z:mix(left.z,right.z,t0),y:mix(left.y,right.y,t0)};const z=mix(start,e.z,t),y=mix(grade(u,z),e.y,smooth(t));return {x:u,z,y};};
  const N=Math.ceil((mid.z-start)/1.2);for(let j=0;j<N;j++){const a=ramp(x-H,j/N),b=ramp(x+H,j/N),c=ramp(x-H,(j+1)/N),d=ramp(x+H,(j+1)/N);if(!a||!b||!c||!d)return null;maxApproachGrade=Math.max(maxApproachGrade,Math.abs(c.y-a.y)/(c.z-a.z),Math.abs(d.y-b.y)/(d.z-b.z));quad('road',a,b,c,d);}
  // Pedestrian approaches terminate before the national carriageway, not on it.
  for(const s of [-1,1]){const a=x+Math.min(s*H,s*(H+W)),b=x+Math.max(s*H,s*(H+W));for(let j=0;j<N-9;j++){const q=[ramp(a,j/N),ramp(b,j/N),ramp(a,(j+1)/N),ramp(b,(j+1)/N)];if(q.some(v=>!v))return null;quad('walk',...q.map(v=>({...v,y:v.y+.10})));}}
  const p=path(point(x,Z[1]),{x,z:roadZ(x)},'ridge-green-highway-link-'+x);touches.push(p.at(-1));access.push({x,start,edge:mid.z,ramp,left,right});
 }
 if(maxApproachGrade>.082)return fail("approach grade",{maxApproachGrade});
 // Footprint reservation and earthworks. Keep every existing road/rail/airport
 // physical cell unchanged. Only a modest bounded village platform and the
 // narrow approach shoulders are graded; no change to original water mask.
 function reserved(x,z,r=0){return base.waterAt(x,z,r)||railReserve(x,z,r)||airfieldReserve(x,z,r)||oldSolids.some(b=>x>b.minX-r&&x<b.maxX+r&&z>b.minZ-r&&z<b.maxZ+r);}
 function heightAt(x,z){const old=base.heightAt(x,z);if(!inside(x,z,9)&&!access.some(a=>z>=a.start-1&&z<=a.edge+5&&Math.abs(x-a.x)<=12))return old;if(base.roadAt?.(x,z)||reserved(x,z,0))return old;let w=0,y=old;
  if(inside(x,z,9)&&!base.capitalDevelopmentNear?.(x,z,2)){const d=Math.min(x-S.minX,S.maxX-x,z-S.minZ,S.maxZ-z);w=smooth((d+9)/9);y=mix(old,grade(x,z)-.45,w);}
  for(const a of access){if(z<a.start-1||z>a.edge+5||Math.abs(x-a.x)>12)continue;const e={z:mix(a.left.z,a.right.z,clamp((x-a.x+H)/(2*H)))};const t=clamp((z-a.start)/(e.z-a.start)),p=a.ramp(Math.max(a.x-H,Math.min(a.x+H,x)),t);if(!p)continue;const f=(1-smooth((Math.abs(x-a.x)-6)/6))*(1-smooth((t-.90)/.10));y=mix(y,p.y-.45,f);}
  return y;
 }
 let probes=0,maxCut=0;for(let x=S.minX-9;x<=S.maxX+9;x+=3)for(let z=S.minZ-9;z<=S.maxZ+9;z+=3){probes++;if(reserved(x,z,3)||((base.continentalRoadNear?.(x,z,0)||(base.capitalDevelopmentNear?.(x,z,2)&&!access.some(a=>Math.abs(x-a.x)<=12&&z>=a.start-1&&z<=a.edge+5)))&&Math.abs(heightAt(x,z)-base.heightAt(x,z))>.001))return fail("parcel reservation",{x,z,water:!!base.waterAt(x,z,3),rail:railReserve(x,z,3),air:airfieldReserve(x,z,3),road:base.continentalRoadNear?.(x,z,2),dev:base.capitalDevelopmentNear?.(x,z,2)});maxCut=Math.max(maxCut,Math.abs(heightAt(x,z)-base.heightAt(x,z)));}
 if(maxCut>2.3)return fail("cut",{maxCut});
 for(const a of access){for(let z=a.start;z<a.edge-.1;z+=1)for(let dx=-6;dx<=6;dx+=2){const x=a.x+dx;probes++;if(reserved(x,z,2))return fail("approach reservation",{x,z});if(sample(x,z)?.kind==='road'&&!road.sample(x,z)&&sample(x,z).y<heightAt(x,z)+.04)return fail("approach clipping",{x,z,road:sample(x,z).y,ground:heightAt(x,z)});}}
 const roadNear=(x,z,r=0)=>x>=S.minX-r-8&&x<=S.maxX+r+8&&z>=S.minZ-r-8&&z<=S.maxZ+r+100&&segs.some(([a,b])=>{const dx=b.x-a.x,dz=b.z-a.z,l=dx*dx+dz*dz,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/l);return Math.hypot(x-a.x-t*dx,z-a.z-t*dz)<H+W+r;});
 const developmentNear=(x,z,r=0)=>inside(x,z,r+9)||roadNear(x,z,r+4);
 function clear(b,r=.3){if(solids.some(q=>overlap(b,q,r)))return false;for(let x=b.minX-r;x<=b.maxX+r+.01;x+=.45)for(let z=b.minZ-r;z<=b.maxZ+r+.01;z+=.45){if(sample(x,z)||roadNear(x,z,.15)||reserved(x,z,.7)||base.continentalRoadNear?.(x,z,.5))return false;}return true;}
 let shop=0;
 function house(x,z,face,nearMarket=false){const i=homes.length,m=kit[(i*5+Math.floor((x-S.minX)/40))%kit.length],[model,w0,h,b0,f0]=m,scale=.79+(i%5)*.043,w=w0*scale,back=b0*scale,front=f0*scale,y=grade(x,z)-.28,yaw=face>0?0:Math.PI,id='ridge-green-home-'+i,kind=nearMarket&&i%3!==0||['House_Cafe','House_Studio','House_Dhaba'].includes(model)&&i%2===0?'shop':'home',b={id,kind:'village-building',minX:x-w,maxX:x+w,minZ:z-(face>0?back:front),maxZ:z+(face>0?front:back),minY:y-.26,maxY:y+h*scale};if(!clear(b,.55))return false;
  const rz=face>0?Z[1]-H-W:Z[0]+H+W,roadZ0=z<Z[0]?Z[0]-H-W:z>Z[1]?Z[1]+H+W:rz,from=point(x,roadZ0,.10),to={x,z:z+face*(front+.19),y:y+.018};
  for(let t=0;t<=1.001;t+=.04){const zz=mix(from.z,to.z,t);if(solids.some(q=>x+1>q.minX&&x-1<q.maxX&&zz>q.minZ-.3&&zz<q.maxZ+.3)||reserved(x,zz,1))return false;}
  homes.push({id,model,x,z,y,scale,yaw,face,w,back,front,kind,label:kind==='shop'?labels[shop++%labels.length]:'Residence',bounds:b});solids.push(b);
  quad('walk',{...from,x:x-1},{...from,x:x+1},{...to,x:x-1},{...to,x:x+1});footways.push({id:id+'-walk',points:[from,to],width:2});walkways.push([from,to]);
  rect(x-6.6,z-6,x+6.6,z+6,-.425,'yard');const rear=z-face*7.3;rect(x-4.5,rear-1,x+4.5,rear+1,-.415,'garden');
  return true;
 }
 for(let i=0;i<X.length-1;i++){const a=X[i];for(const dx of [12,25,38]){if(i!==1){house(a+dx,Z[0]+16,-1,i===0);house(a+dx,Z[1]-16,1,i===2);}house(a+dx,Z[0]-15,1,false);house(a+dx,Z[1]+15,-1,i===1);}}
 if(homes.length<22||shop<6)return fail("building acceptance",{homes:homes.length,shop});
 // Central green, pedestrian crossing and two shaded produce stalls. The
 // two sides of the park retain a continuous unobstructed central walkway.
 const market={id:'ridge-green-square',name:'Ridge Green village square',x:-17330,z:-7794,minX:-17347,maxX:-17313,minZ:-7815,maxZ:-7773};
 rect(market.minX,market.minZ,market.maxX,market.maxZ,-.415,'garden');
 rect(market.x-1.6,Z[0]+H+W,market.x+1.6,Z[1]-H-W,.10,'walk');rect(market.minX,market.z-1.6,market.maxX,market.z+1.6,.10,'walk');
 const squareWalk=[point(market.x,Z[0]+H+W,.10),point(market.x,Z[1]-H-W,.10)];footways.push({id:'ridge-green-square-walk',points:squareWalk,width:3.2});walkways.push(squareWalk);
 for(const dx of [-10,10]){const x=market.x+dx,z=market.z-7,y=grade(x,z)+.10,id='ridge-green-stall-'+dx,b={id,kind:'market-stall',minX:x-2,maxX:x+2,minZ:z-1.3,maxZ:z+1.3,minY:y,maxY:y+2.55};if(clear(b)){props.push({id,x,z,y,kind:'stall',goods:'produce'});solids.push(b);rect(x-2.2,z-1.65,x+2.2,z+1.65,.10,'walk');rect(x-.95,z+1.65,x+.95,market.z-1.6,.10,'walk');const a=point(x,z+2.05,.10),dest=point(x,market.z,.10);footways.push({id:id+'-walk',points:[a,dest],width:1.9});walkways.push([a,dest]);}}
 function plant(x,z,kind='tree'){const y=heightAt(x,z),r=kind==='tree'?.32:kind==='shrub'?.4:.28,crown=kind==='tree'?3.5:kind==='shrub'?.8:r,id='ridge-green-'+kind+'-'+x+':'+z,b={id,kind,minX:x-r,maxX:x+r,minZ:z-r,maxZ:z+r,minY:y,maxY:y+(kind==='tree'?9:kind==='shrub'?1.2:3.8)},envelope={...b,minX:x-crown,maxX:x+crown,minZ:z-crown,maxZ:z+crown};if(clear(envelope,.2)){props.push({id,x,z,y,kind});solids.push(b);}}
 for(const x of [market.x-10,market.x+10])for(const z of [market.z-15,market.z+12])plant(x,z);
 for(let x=S.minX+5;x<S.maxX;x+=12)plant(x,S.minZ+4);for(const x of [S.minX+5,S.maxX-5])for(let z=S.minZ+15;z<S.maxZ-5;z+=13)plant(x,z);
 for(const z of Z)for(let i=1;i<X.length;i++){const x=(X[i-1]+X[i])/2;plant(x,z+8,'lamp');plant(x+5,z-9,'shrub');}
 for(const x of [market.x-15,market.x+15])for(const z of [market.z-4,market.z+4])plant(x,z,'lamp');
 for(const x of [market.x-8,market.x+8]){const z=market.z+6,y=grade(x,z)-.415,id='ridge-green-seat-'+x,b={id,kind:'bench',minX:x-1.15,maxX:x+1.15,minZ:z-.29,maxZ:z+.29,minY:y,maxY:y+.55};if(clear(b)){props.push({id,x,z,y,kind:'bench'});solids.push(b);}}
 for(const [i,h]of homes.entries()){if(i%3)continue;const model=h.kind==='shop'?'Crates':i%2?'ScooterBlue':'ScooterRed',scale=.72,x=h.x+h.w+1.7,z=h.z+h.face*1.7,y=heightAt(x,z)+.025-BAZAAR_PROP_EXTENTS[model][0][1]*scale,q={id:'ridge-green-prop-'+i,model,x,y,z,yaw:h.yaw,scale},b=bazaarPropEnvelope(q);if(clear(b)){archProps.push(q);solids.push({...b,id:q.id,kind:'village-front-prop'});}}
 for(const z of Z)for(let i=1;i<X.length;i++)for(const side of [-1,1]){const a=X[i-1]+H+W+.5,b=X[i]-H-W-.5,n=Math.ceil((b-a)/3.6);walkerPaths.push({id:'ridge-green-npc-'+z+':'+i+':'+side,points:Array.from({length:n+1},(_,j)=>point(mix(a,b,j/n),z+side*4.45,.10))});}
 walkerPaths.push({id:'ridge-green-square-npc',points:Array.from({length:14},(_,i)=>point(market.x,mix(market.minZ,market.maxZ,i/13),.10))});
 for(const x of X.slice(1,3))for(let k=0;k<6;k++)rect(x-3.1+k*1.1,Z[0]+H+.2,x-2.6+k*1.1,Z[0]+H+1.1,.014,'paint');
 function nearestRoad(p){if(!developmentNear(p.x,p.z,30))return null;let best=null;for(const[a,b]of segs){const dx=b.x-a.x,dz=b.z-a.z,l=dx*dx+dz*dz,t=clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/l),x=a.x+t*dx,z=a.z+t*dz,distance=Math.hypot(p.x-x,p.z-z),s=sample(x,z)||road.sample(x,z);if(s&&distance<12&&(!best||distance<best.distance))best={x,z,y:s.y,distance,yaw:Math.atan2(-dx,-dz),road:S.id,lane:{road:{kind:'collector'}}};}return best;}
 const profile={...base,heightAt,continentSample(x,z){const a=base.continentSample(x,z);return developmentNear(x,z)?{...a,height:heightAt(x,z)}:a;},capitalDevelopmentNear:(x,z,r=0)=>developmentNear(x,z,r)||!!base.capitalDevelopmentNear?.(x,z,r),continentalRoadNear:(x,z,r=0)=>roadNear(x,z,r)||!!base.continentalRoadNear?.(x,z,r),roadAt(x,z,o){const a=base.roadAt?.(x,z,o);if(a||!developmentNear(x,z,1))return a||null;const q=sample(x,z);return a||q?.kind==='road'&&q||null;},surfaceAt(x,z,o={}){const a=base.surfaceAt?.(x,z,o);if(!developmentNear(x,z,1)||base.roadAt?.(x,z,o))return a;const q=sample(x,z);if(q&&(!a||a.kind==='ground'||q.y>=a.y)&&(!Number.isFinite(o.priorY)||Math.abs(q.y-o.priorY)<.75))return q;return a?.kind==='ground'&&developmentNear(x,z)?{...a,y:heightAt(x,z)}:a;},groundMaterialAt(x,z){return sample(x,z)?.material||base.groundMaterialAt?.(x,z)},placeFlight(p,c=2.6){const q=base.placeFlight(p,c);if(!developmentNear(p.x,p.z,25))return q;return {...q,y:Math.max(q.y,heightAt(p.x,p.z)+c,(sample(p.x,p.z)?.y??-Infinity)+c)};}};
 return{profile,parts,paths,mapPaths:paths,homes,props,solids,walkerPaths,footways,walkways,archProps,market,grade,sample,nearestRoad,developmentNear,zoneAt:(x,z)=>developmentNear(x,z)?S:null,localRoadNear:roadNear,stats:{homes:homes.length,shops:shop,connections:2,roads:paths.length,roadLength:segs.reduce((s,[a,b])=>s+Math.hypot(a.x-b.x,a.z-b.z),0),dryChecks:probes,maxCut,maxApproachGrade,frontProps:archProps.length,walkways:footways.length,marketStalls:props.filter(p=>p.kind==='stall').length,trees:props.filter(p=>p.kind==='tree').length,lamps:props.filter(p=>p.kind==='lamp').length}};
}
export function createRidgeGreen(scene,{base,road,railReserve,airfieldReserve,oldSolids,...opts}){return createEastReachVillage(scene,{base,eastReach:road,site:S,planFactory:(b,r)=>planRidgeGreen(b,r,{railReserve,airfieldReserve,oldSolids}),...opts});}
