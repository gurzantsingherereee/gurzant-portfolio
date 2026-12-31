// Original distinct road-side settlement on the surveyed dry northern
// verge of the actual West Ridge–Sylvan highway. Coordinates are world metres.
import {createEastReachVillage} from './east-reach-village.js';
import {bazaarPropEnvelope,BAZAAR_PROP_EXTENTS} from './bazaar/layout.js';
export const ORCHARD_RIDGE_VILLAGE=Object.freeze({id:'sylvan-riverbank-town-orchard',name:'Orchard Ridge Village',x:-20500,z:-8110,minX:-20628,maxX:-20372,minZ:-8200,maxZ:-8035});
const S=ORCHARD_RIDGE_VILLAGE,X=[-20600,-20534,-20466,-20400],Z=[-8170,-8110,-8050],H=3.6,W=1.65,C=12;
const clamp=t=>Math.max(0,Math.min(1,t)),smooth=t=>{t=clamp(t);return t*t*(3-2*t)},inside=(b,x,z,r=0)=>x>=b.minX-r&&x<=b.maxX+r&&z>=b.minZ-r&&z<=b.maxZ+r;
const overlap=(a,b,r=0)=>a.minX<b.maxX+r&&a.maxX>b.minX-r&&a.minZ<b.maxZ+r&&a.maxZ>b.minZ-r;
const kit=[['House_2',4.545,7.86,3.425,5.13033],['House_3',4.545,10.51,3.425,5.13033],['House_4',4.545,13.16,3.425,5.13033],['House_Studio',4.485,7.57,3.38,4.1],['House_Cafe',4.485,7.47,3.38,4.15],['House_Dhaba',4.485,7.25,3.38,5.04],['House_Rooftop',4.485,7.47,3.38,4.24]];
function triY(x,z,a,b,c){const u=b.x-a.x,v=b.z-a.z,s=c.x-a.x,t=c.z-a.z,det=u*t-v*s;if(Math.abs(det)<1e-10)return null;const p=((x-a.x)*t-(z-a.z)*s)/det,q=(u*(z-a.z)-v*(x-a.x))/det;return p>=-1e-8&&q>=-1e-8&&p+q<=1.00000001?a.y+p*(b.y-a.y)+q*(c.y-a.y):null;}
export function planOrchardRidgeVillage(base,road,{railReserve=()=>false}={}){
 if(!base?.heightAt||!road?.sample)return null;const oldY=road.sample(S.x,-8020)?.y;if(!Number.isFinite(oldY))return null;
 const grade=(x,z)=>oldY+.0012*(x-S.x)+.0015*(z+8020),parts={road:[],walk:[],paint:[],fascia:[],yard:[],garden:[]},paths=[],solids=[],homes=[],props=[],footways=[],walkerPaths=[],archProps=[],bins=new Map();
 const point=(x,z,r=0)=>({x,z,y:grade(x,z)+r}),key=(x,z)=>Math.floor(x/C)+','+Math.floor(z/C);
 function add(k,t){parts[k].push(t);if(k!=='road'&&k!=='walk')return;for(let i=Math.floor(Math.min(...t.map(p=>p.x))/C);i<=Math.floor(Math.max(...t.map(p=>p.x))/C);i++)for(let j=Math.floor(Math.min(...t.map(p=>p.z))/C);j<=Math.floor(Math.max(...t.map(p=>p.z))/C);j++){const id=i+','+j;if(!bins.has(id))bins.set(id,[]);bins.get(id).push({k,t});}}
 function rect(x,z,X,Z,r,k){if(X<=x||Z<=z)return;const a=point(x,z,r),b=point(X,z,r),c=point(x,Z,r),d=point(X,Z,r);add(k,[a,c,b]);add(k,[b,c,d]);}
 function sample(x,z){let best=null;for(const {k,t} of bins.get(key(x,z))||[]){const y=triY(x,z,...t);if(y!==null&&(!best||y>best.y))best={y,kind:k==='road'?'road':'sidewalk',material:k==='road'?'asphalt':'paving',route:S.id};}return best;}
 const segs=[];function path(x,z,X,Z){const n=Math.ceil(Math.hypot(X-x,Z-z)/2);const out=Array.from({length:n+1},(_,i)=>point(x+(X-x)*i/n,z+(Z-z)*i/n));paths.push(out);segs.push([out[0],out.at(-1)]);return out;}
 // Disjoint carriageway rectangles and actual raised pedestrian pavement.
 for(const z of Z)for(let i=1;i<X.length;i++){const a=X[i-1],b=X[i];rect(a+H,z-H,b-H,z+H,0,'road');path(a,z,b,z);for(const side of [-1,1]){rect(a+H+W,z+Math.min(side*H,side*(H+W)),b-H-W,z+Math.max(side*H,side*(H+W)),.10,'walk');rect(a+H,z+side*3.2-.035,b-H,z+side*3.2+.035,.014,'paint');}for(let x=a+7;x<b-7;x+=7)rect(x,z-.055,x+2.8,z+.055,.014,'paint');}
 for(const x of X)for(let i=1;i<Z.length;i++){const a=Z[i-1],b=Z[i];rect(x-H,a+H,x+H,b-H,0,'road');path(x,a,x,b);for(const side of [-1,1]){rect(x+Math.min(side*H,side*(H+W)),a+H+W,x+Math.max(side*H,side*(H+W)),b-H-W,.10,'walk');rect(x+side*3.2-.035,a+H,x+side*3.2+.035,b-H,.014,'paint');}for(let z=a+7;z<b-7;z+=7)rect(x-.055,z,x+.055,z+2.8,.014,'paint');}
 for(const x of X)for(const z of Z){rect(x-H,z-H,x+H,z+H,0,'road');for(const sx of [-1,1])for(const sz of [-1,1])rect(x+Math.min(sx*H,sx*(H+W)),z+Math.min(sz*H,sz*(H+W)),x+Math.max(sx*H,sx*(H+W)),z+Math.max(sz*H,sz*(H+W)),.10,'walk');}
 // Two surveyed existing highway ties. Join the actual old asphalt edge,
 // smoothly interpolate heights to the first local junction. No regrading
 // existing highway/track or invented disconnected map path.
 let maxApproachGrade=0;for(const x of [X[0],X.at(-1)]){const edge=-8023.98,zEnd=Z.at(-1)+H,n=18;
 function at(px,i){const z=edge+(zEnd-edge)*i/n,old=road.sample(px,edge)?.y;if(!Number.isFinite(old))return null;return {x:px,z,y:old+(grade(px,z)-old)*smooth(i/n)};}
 for(let i=0;i<n;i++){const a=at(x-H,i),b=at(x+H,i),c=at(x-H,i+1),d=at(x+H,i+1);if(!a||!b||!c||!d)return null;maxApproachGrade=Math.max(maxApproachGrade,Math.abs(c.y-a.y)/Math.abs(c.z-a.z),Math.abs(d.y-b.y)/Math.abs(d.z-b.z));add('road',[a,c,b]);add('road',[b,c,d]);}
 const p=path(x,-8020,x,Z.at(-1));p[0].y=road.sample(x,-8020).y;for(const q of p.slice(1)){const r=sample(q.x,q.z)||road.sample(q.x,q.z);if(r)q.y=r.y;}
 for(const side of [-1,1])rect(x+Math.min(side*H,side*(H+W)),Z.at(-1)+H+W,x+Math.max(side*H,side*(H+W)),-8036,.10,'walk');}
 if(maxApproachGrade>.09)return null;
 const roadNear=(x,z,r=0)=>inside(S,x,z,r+20)&&(!!sample(x,z)||segs.some(([a,b])=>{if(x<Math.min(a.x,b.x)-H-W-r||x>Math.max(a.x,b.x)+H+W+r||z<Math.min(a.z,b.z)-H-W-r||z>Math.max(a.z,b.z)+H+W+r)return false;const dx=b.x-a.x,dz=b.z-a.z,l=dx*dx+dz*dz,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/l);return Math.hypot(x-a.x-t*dx,z-a.z-t*dz)<H+W+r;}));
 function heightAt(x,z){const old=base.heightAt(x,z);if(!inside(S,x,z,12)||base.waterAt(x,z)||road.roadNear(x,z,.1)||z>-8028)return old;const d=Math.min(x-S.minX,S.maxX-x,z-S.minZ,S.maxZ-z),t=smooth((d+12)/12)*smooth((-8028-z)/10);return old+(grade(x,z)-.45-old)*t;}
 let dryChecks=0,maxCut=0;for(let x=S.minX-12;x<=S.maxX+12;x+=3)for(let z=S.minZ-12;z<=-8028;z+=3){dryChecks++;if(base.waterAt(x,z,.6)||railReserve(x,z,.7))return null;maxCut=Math.max(maxCut,Math.abs(heightAt(x,z)-base.heightAt(x,z)));}if(maxCut>1.7)return null;
 // Varied human-scale licensed source GLB exteriors. Each front door has
 // measured walk approach, yard and a distinct shop label where relevant.
 const labels=['Orchard provisions','Tea & bakery','Cycle repair','Village tailoring','Seed & grain shop','Local café','Fruit and spices','Village cooperative','Home supplies','Woodcraft studio','Garden shop','Farm kitchen'];let shop=0;
 for(let ix=0;ix<X.length-1;ix++)for(let iz=0;iz<Z.length-1;iz++)for(const side of [-1,1])for(let j=0;j<3;j++){
  if(ix===1&&iz===1&&j===1)continue; // central pedestrian market replaces two lots.
  const idx=homes.length,xa=X[ix],xb=X[ix+1],za=Z[iz],zb=Z[iz+1],x=xa+13+j*(xb-xa-26)/2+Math.sin(idx*2.1)*.7,z=side<0?za+15.5:zb-15.5,face=side,yaw=face>0?0:Math.PI,m=(idx*3+ix+iz)%kit.length,[model,halfW,h,backD,frontD]=kit[m],scale=.79+(idx%5)*.045,w=halfW*scale,back=backD*scale,front=frontD*scale,y=grade(x,z)-.28,id='orchard-house-'+idx,kind=idx%4===0||['House_Cafe','House_Dhaba','House_Studio'].includes(model)?'shop':'home';
  const b={id,kind:'village-building',minX:x-w,maxX:x+w,minZ:z-(face>0?back:front),maxZ:z+(face>0?front:back),minY:y-.26,maxY:y+h*scale};
  if(solids.some(q=>overlap(q,b,.7)))return null;for(let a=b.minX-.3;a<=b.maxX+.3;a+=1)for(let c=b.minZ-.3;c<=b.maxZ+.3;c+=1)if(sample(a,c)||base.waterAt(a,c,.5)||railReserve(a,c,.7)||road.roadNear(a,c,.5))return null;
  homes.push({id,model,x,z,y,scale,yaw,face,w,back,front,kind,label:kind==='shop'?labels[shop++%labels.length]:'Residence',bounds:b});solids.push(b);
  rect(x-7.2,z-6.4,x+7.2,z+6.4,-.426,'yard');rect(x-4.8,z-face*7.7-1.25,x+4.8,z-face*7.7+1.25,-.416,'garden');
  const startZ=face<0?za+H+W:zb-H-W,a=point(x,startZ,.1),q={x,z:z+face*(front+.15),y:y+.018};add('walk',[{...a,x:x-1},{...q,x:x-1},{...a,x:x+1}]);add('walk',[{...a,x:x+1},{...q,x:x-1},{...q,x:x+1}]);footways.push({id:'orchard-frontage-'+idx,points:[a,q],width:2});
 }
 // Shared produce court with two actual public sidewalks and accessible stalls.
 const market={id:'orchard-produce-court',name:'Orchard Ridge produce market',x:S.x,z:-8080,minX:S.x-10,maxX:S.x+10,minZ:-8093,maxZ:-8067};rect(market.minX,market.minZ,market.maxX,market.maxZ,.1,'walk');rect(S.x-1.35,-8110+H+W,S.x+1.35,market.minZ,.1,'walk');rect(S.x-1.35,market.maxZ,S.x+1.35,-8050-H-W,.1,'walk');footways.push({id:'orchard-market-walk',points:[point(S.x,-8110+H+W,.1),point(S.x,-8050-H-W,.1)],width:2.7});
 for(const x of [S.x-6,S.x+6])for(const z of [-8087,-8073]){const y=grade(x,z)+.10,id='orchard-stall-'+x+':'+z;props.push({id,x,z,y,kind:'stall',goods:'produce'});solids.push({id,kind:'market-stall',minX:x-2,maxX:x+2,minZ:z-1.3,maxZ:z+1.3,minY:y,maxY:y+2.5});}
 for(const x of [S.x-2.15,S.x+2.15]){const z=market.minZ+1,y=grade(x,z)+.1,id='orchard-sign-post-'+x;props.push({id,x,z,y,kind:'market-sign-post'});solids.push({id,kind:'market-sign-post',minX:x-.07,maxX:x+.07,minZ:z-.07,maxZ:z+.07,minY:y,maxY:y+2.8});}
 for(const x of [S.x-6,S.x+6]){const z=-8080,y=grade(x,z)+.1,id='orchard-market-seat-'+x;props.push({id,x,z,y,kind:'bench'});solids.push({id,kind:'bench',minX:x-1.15,maxX:x+1.15,minZ:z-.29,maxZ:z+.29,minY:y,maxY:y+.55});}
 function clear(b){if(solids.some(q=>overlap(b,q,.6)))return false;for(let x=b.minX-.15;x<=b.maxX+.16;x+=.3)for(let z=b.minZ-.15;z<=b.maxZ+.16;z+=.3)if(sample(x,z)||railReserve(x,z,.6)||base.waterAt(x,z,.5)||road.roadNear(x,z,.4))return false;return true;}
 function plant(x,z,kind='tree'){const y=heightAt(x,z),r=kind==='tree'?.31:kind==='shrub'?.38:.17,id='orchard-'+kind+'-'+x+':'+z,b={id,kind,minX:x-r,maxX:x+r,minZ:z-r,maxZ:z+r,minY:y,maxY:y+(kind==='tree'?9:kind==='shrub'?.9:3.7)};if(clear(b)){props.push({id,x,z,y,kind});solids.push(b);}}
 // Perimeter orchard and street-side trees; garden rows stay out of highway reservation.
 for(const x of [-20615,-20385])for(let z=-8188;z<=-8041;z+=12)plant(x,z);
 for(let x=-20583;x<=-20417;x+=12)plant(x,-8186);
 for(const z of Z)for(let i=1;i<X.length;i++)for(const side of [-1,1])plant((X[i-1]+X[i])/2+7,z+side*8,side>0?'lamp':'tree');
 // Small lived-in orchard courtyards, distinct from the traffic grid. Mixed
 // fruit-tree/verge clusters and planted ground cover in the five residential blocks.
 for(let ix=0;ix<X.length-1;ix++)for(let iz=0;iz<Z.length-1;iz++){if(ix===1&&iz===1)continue;const cx=(X[ix]+X[ix+1])/2,cz=(Z[iz]+Z[iz+1])/2;for(const dx of [-15,0,14]){plant(cx+dx,cz+(dx===0?2:-1),'tree');plant(cx+dx+3,cz-3,'shrub');}for(const dx of [-12,9]){rect(cx+dx-2,cz-3.8,cx+dx+2,cz-1.6,-.416,'garden');}const x=cx+4,z=cz+3.6,y=heightAt(x,z),id='orchard-yard-seat-'+ix+':'+iz,b={id,kind:'bench',minX:x-1.15,maxX:x+1.15,minZ:z-.29,maxZ:z+.29,minY:y,maxY:y+.55};if(clear(b)){props.push({id,x,z,y,kind:'bench'});solids.push(b);}}
 for(let x=-20586;x<=-20414;x+=12)plant(x,-8036,'tree');
 for(let x=-20617;x<=-20607;x+=3)for(let z=-8148;z<=-8119;z+=4)if(!roadNear(x,z,1))rect(x-.65,z-1.3,x+.65,z+1.3,-.416,'garden');
 for(const [i,h] of homes.entries()){if(i%3!==0)continue;const model=h.kind==='shop'?'Crates':i%2?'ScooterBlue':'ScooterRed',scale=.75,x=h.x+h.w+1.8,z=h.z+h.face*2,y=Math.max(heightAt(x,z),grade(x,z)-.426)+.025-BAZAAR_PROP_EXTENTS[model][0][1]*scale,q={id:'orchard-prop-'+i,model,x,y,z,yaw:h.yaw,scale},b=bazaarPropEnvelope(q);if(clear(b)){archProps.push(q);solids.push({...b,id:q.id,kind:'village-front-prop'});}}
 // Sidewalk route candidates only, with existing licensed human controller.
 for(const z of Z)for(let i=1;i<X.length;i++)for(const side of [-1,1]){const a=X[i-1]+H+W+.5,b=X[i]-H-W-.5,n=Math.ceil((b-a)/3.8);walkerPaths.push({id:'orchard-walk-'+z+':'+i+':'+side,points:Array.from({length:n+1},(_,j)=>point(a+(b-a)*j/n,z+side*4.4,.10))});}
 walkerPaths.push({id:'orchard-market-pedestrian',points:Array.from({length:14},(_,i)=>point(S.x,-8103+i*3.5,.1))});
 for(const x of X.slice(1,3))for(let j=0;j<4;j++)rect(x-2.8+j*1.55,-8110+H+.12,x-2.25+j*1.55,-8110+H+1.3,.014,'paint');
 const nearestRoad=p=>{if(!inside(S,p.x,p.z,40))return null;let best=null;for(const [a,b] of segs){const dx=b.x-a.x,dz=b.z-a.z,l=dx*dx+dz*dz,t=clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/l),x=a.x+t*dx,z=a.z+t*dz,distance=Math.hypot(p.x-x,p.z-z),q=sample(x,z)||road.sample(x,z);if(q&&distance<13&&(!best||distance<best.distance))best={x,z,y:q.y,distance,yaw:Math.atan2(-dx,-dz),road:S.id,lane:{road:{kind:'collector'}}};}return best;};
 const developmentNear=(x,z,r=0)=>inside(S,x,z,r),profile={...base,heightAt,continentSample(x,z){const a=base.continentSample(x,z);return inside(S,x,z,12)?{...a,height:heightAt(x,z)}:a;},capitalDevelopmentNear:(x,z,r=0)=>developmentNear(x,z,r)||!!base.capitalDevelopmentNear?.(x,z,r),continentalRoadNear:(x,z,r=0)=>roadNear(x,z,r)||!!base.continentalRoadNear?.(x,z,r),roadAt(x,z,o){const q=sample(x,z);return q?.kind==='road'?q:base.roadAt?.(x,z,o)},surfaceAt(x,z,o={}){const q=sample(x,z),a=base.surfaceAt?.(x,z,o);if(q&&(!a||a.kind==='ground'||q.y>=a.y)&&(!Number.isFinite(o.priorY)||Math.abs(q.y-o.priorY)<.75))return q;return a?.kind==='ground'&&inside(S,x,z,12)?{...a,y:heightAt(x,z)}:a;},groundMaterialAt(x,z){return sample(x,z)?.material||base.groundMaterialAt?.(x,z)},placeFlight(p,c=2.6){const q=base.placeFlight(p,c);if(!inside(S,p.x,p.z,25))return q;const floor=Math.max(heightAt(p.x,p.z)+c,(sample(p.x,p.z)?.y??-Infinity)+c);const y=Math.max(q.y,floor);return{...q,y,height:Math.max(q.height??q.y,floor)}}};
 return{profile,paths,mapPaths:paths,parts,homes,props,solids,walkerPaths,footways,archProps,market,grade,sample,nearestRoad,developmentNear,zoneAt:(x,z)=>developmentNear(x,z)?S:null,localRoadNear:roadNear,stats:{homes:homes.length,shops:homes.filter(h=>h.kind==='shop').length,connections:2,roads:paths.length,roadLength:segs.reduce((s,[a,b])=>s+Math.hypot(a.x-b.x,a.z-b.z),0),dryChecks,maxCut,maxApproachGrade,frontProps:archProps.length,walkways:footways.length,marketStalls:4,trees:props.filter(p=>p.kind==='tree').length,lamps:props.filter(p=>p.kind==='lamp').length}};
}
export function createOrchardRidgeVillage(scene,{base,road,railReserve,...opts}){return createEastReachVillage(scene,{base,eastReach:road,site:S,planFactory:(b,r)=>planOrchardRidgeVillage(b,r,{railReserve}),...opts});}
