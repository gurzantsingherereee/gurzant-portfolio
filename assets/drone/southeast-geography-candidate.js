// Canonical geographic reauthoring. The old plate remains a baseline for
// preserved physical routes and built terrain. World metres, no map-only shift.
import {CONTINENT_BOUNDS,CONTINENT_COAST,CONTINENT_DESTINATIONS,CONTINENT_RIVERS,CONTINENT_LAKES,CONTINENT_ROADS,CONTINENT_RAIL,CONTINENT_PALETTE} from './continent-zoning.js';
import {CAPITAL_BAY_INNER,capitalBayGeography} from './capital-bay-geography.js';
export const SOUTHEAST_COUNTRY_BOUNDS=CONTINENT_BOUNDS;
const metres=p=>Object.freeze(p.map(v=>v*1000)),poly=p=>Object.freeze(p.map(metres));
// Curve only new, unbuilt coast and headwaters. Existing surveyed edges remain exact.
function roundedPath(input,{closed=false,preserve=()=>false,meander=.045,maxAmplitude=8500}={}){
 const out=[],n=input.length,end=closed?n:n-1;
 for(let i=0;i<end;i++){
  const a=input[i],b=input[(i+1)%n],before=input[closed?(i+n-1)%n:Math.max(0,i-1)],after=input[closed?(i+2)%n:Math.min(n-1,i+2)];
  out.push(a);if(preserve(i,a,b))continue;
  const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);if(l<1)continue;
  const count=Math.max(5,Math.ceil(l/10000)),amp=Math.min(maxAmplitude,l*meander),phase=i*2.39996323;
  for(let j=1;j<count;j++){const t=j/count,t2=t*t,t3=t2*t,h00=2*t3-3*t2+1,h10=t3-2*t2+t,h01=-2*t3+3*t2,h11=t3-t2;
   const cx=h00*a[0]+h10*(b[0]-before[0])*.5+h01*b[0]+h11*(after[0]-a[0])*.5,cz=h00*a[1]+h10*(b[1]-before[1])*.5+h01*b[1]+h11*(after[1]-a[1])*.5;
   const wave=(Math.sin(t*Math.PI*4+phase)*.65+Math.sin(t*Math.PI*9+phase*.7)*.35)*Math.sin(Math.PI*t)**2*amp;
   out.push(Object.freeze([a[0]+dx*t+(cx-a[0]-dx*t)*.65-dz/l*wave,a[1]+dz*t+(cz-a[1]-dz*t)*.65+dx/l*wave]));
  }
 }
 if(!closed)out.push(input.at(-1));return Object.freeze(out);
}
const mainlandAnchors=Object.freeze([...poly([
 [-2170,-1900],[-2130,-2070],[-1980,-2180],[-1830,-2110],[-1690,-2160],[-1530,-2080],[-1430,-2190],[-1250,-2120],[-1120,-2190],[-950,-2070],[-780,-2150],[-610,-2020],[-450,-2060],[-300,-1930],[-175,-1850],[-70,-1690],[12,-1550],[26,-1380],[65,-1270],[45,-1110],[108,-995],[82,-850],[134,-710],[110,-565],[146,-450],[134,-330],[155,-245],[130,-120],[120,-45],[110,15],[77,48],[52,64],[20,70]
 ]),...CAPITAL_BAY_INNER.slice(6,23),...poly([
 [-198,256],[-250,315],[-325,377],[-430,322],[-540,358],[-648,275],[-754,330],[-875,290],[-985,355],[-1100,290],[-1190,360],[-1300,290],[-1380,190],[-1505,235],[-1600,155],[-1710,205],[-1810,103],[-1885,12],[-2010,-82],[-1960,-225],[-2090,-326],[-2015,-495],[-2150,-600],[-2090,-775],[-2180,-910],[-2110,-1050],[-2170,-1210],[-2110,-1380],[-2180,-1510],[-2115,-1660]
 ])]);
const bayStart=mainlandAnchors.indexOf(CAPITAL_BAY_INNER[6]),bayEnd=mainlandAnchors.indexOf(CAPITAL_BAY_INNER[22]);
export const SOUTHEAST_MAINLAND=roundedPath(mainlandAnchors,{closed:true,preserve:i=>i>=bayStart-1&&i<=bayEnd});
export const SOUTHEAST_ISLANDS=Object.freeze([
 roundedPath(Object.freeze([...poly([[398,193],[443,201]]),...CONTINENT_COAST.slice(24,27),...poly([[308,321],[302,264],[342,204]])]),{closed:true,preserve:i=>i>=1&&i<=4,meander:.032,maxAmplitude:3500}),
 roundedPath(poly([[88,179],[156,169],[206,206],[248,274],[272,335],[208,406],[140,465],[95,380],[78,289],[95,245]]),{closed:true,meander:.04,maxAmplitude:4000}),
 roundedPath(poly([[-229,405],[-180,395],[-142,425],[-161,463],[-229,470],[-253,445]]),{closed:true,meander:.04,maxAmplitude:2300})
]);
const polygons=[SOUTHEAST_MAINLAND,...SOUTHEAST_ISLANDS];
const edge=(a,b,w=0)=>{const dx=b[0]-a[0],dz=b[1]-a[1];return{ax:a[0],az:a[1],bx:b[0],bz:b[1],dx,dz,l:dx*dx+dz*dz,w,minX:Math.min(a[0],b[0]),maxX:Math.max(a[0],b[0]),minZ:Math.min(a[1],b[1]),maxZ:Math.max(a[1],b[1])}};
const boxDist=(x,z,n)=>Math.max(n.minX-x,0,x-n.maxX)**2+Math.max(n.minZ-z,0,z-n.maxZ)**2;
const edgeDist=(x,z,e)=>{const t=Math.max(0,Math.min(1,((x-e.ax)*e.dx+(z-e.az)*e.dz)/e.l));return (x-e.ax-e.dx*t)**2+(z-e.az-e.dz*t)**2};
function edgeTree(items){
 const n={minX:Infinity,minZ:Infinity,maxX:-Infinity,maxZ:-Infinity,maxW:0};for(const e of items){n.minX=Math.min(n.minX,e.minX);n.maxX=Math.max(n.maxX,e.maxX);n.minZ=Math.min(n.minZ,e.minZ);n.maxZ=Math.max(n.maxZ,e.maxZ);n.maxW=Math.max(n.maxW,e.w);}
 if(items.length<=8)return{...n,items};const axis=n.maxX-n.minX>n.maxZ-n.minZ?'X':'Z',ordered=[...items].sort((a,b)=>a['min'+axis]+a['max'+axis]-b['min'+axis]-b['max'+axis]),mid=ordered.length>>1;
 return{...n,left:edgeTree(ordered.slice(0,mid)),right:edgeTree(ordered.slice(mid))};
}
const coastEdges=polygons.flatMap(p=>p.map((a,i)=>edge(a,p[(i+1)%p.length]))),coastTree=edgeTree(coastEdges),ZBIN=20000,coastBins=new Map();
for(const e of coastEdges)for(let j=Math.floor(e.minZ/ZBIN);j<=Math.floor(e.maxZ/ZBIN);j++){const a=coastBins.get(j)||[];a.push(e);coastBins.set(j,a)}
function nearestCoast(x,z){
 let best=Infinity;const visit=n=>{if(boxDist(x,z,n)>best)return;if(n.items){for(const e of n.items)best=Math.min(best,edgeDist(x,z,e));return;}const l=boxDist(x,z,n.left),r=boxDist(x,z,n.right);if(l<=r){visit(n.left);visit(n.right)}else{visit(n.right);visit(n.left)}};
 visit(coastTree);return Math.sqrt(best);
}
export function southeastCoast(x,z){let inside=false;for(const e of coastBins.get(Math.floor(z/ZBIN))||[]){if((e.az>z)!==(e.bz>z)&&x<(e.bx-e.ax)*(z-e.az)/(e.bz-e.az)+e.ax)inside=!inside}const d=nearestCoast(x,z);return{inside,distance:inside?d:-d};}
// Existing road/rail/airport support and original coastal sites preserve old exact profile.
export function isProtectedSoutheastPhysical(x,z){return (x>=-520000&&x<=100000&&z>=-470000&&z<=(x>70000?20000:48000))||Math.hypot(x-431102.54197708465,z-287979.7971784627)<18000||Math.hypot(x-140000,z-255384.61538461537)<24000;}
function coastAnchor(x,z,inset=1800){
 let best=Infinity,px=x,pz=z,nx=0,nz=0;
 for(let i=0;i<SOUTHEAST_MAINLAND.length;i++){const a=SOUTHEAST_MAINLAND[i],b=SOUTHEAST_MAINLAND[(i+1)%SOUTHEAST_MAINLAND.length],e=edge(a,b),t=Math.max(0,Math.min(1,((x-e.ax)*e.dx+(z-e.az)*e.dz)/e.l)),qx=e.ax+e.dx*t,qz=e.az+e.dz*t,d=(x-qx)**2+(z-qz)**2;if(d<best){best=d;px=qx;pz=qz;const l=Math.sqrt(e.l);nx=-e.dz/l;nz=e.dx/l;}}
 for(const sign of [1,-1]){const a=px+sign*nx*inset,b=pz+sign*nz*inset;if(southeastCoast(a,b).inside)return[a,b];}
 return[x,z];
}
const coastalPlans=new Set(['eastern-terminal','riverfront-port','west-port','sunset-surf','golden-sands']);
const relocated={'grand-mansion':[80,-130],'tech-hub':[-210,-425],'eastern-terminal':[68,-960],'riverfront-port':[-315,260],'harvest-town':[-560,-210],'riverside-metro':[-950,-410],'west-port':[-1830,-120],'western-coast':[-2030,-940],'whispering-forest':[-1400,-1050],'forest-bazaar':[-1050,-850],'boreal-forest':[-1500,-1750],'north-forest':[-850,-1900],'grand-bazaar':[-680,-1200],'west-farms':[-1600,-500],'delta-farms':[-550,20],'rainforest':[-950,-50],'sunset-surf':[10,-1500],'golden-sands':[-2050,-700]};
export const SOUTHEAST_DESTINATIONS=Object.freeze(CONTINENT_DESTINATIONS.map(s=>{const p=relocated[s.id];if(!p)return s;const target=metres(p),[x,z]=coastalPlans.has(s.id)?coastAnchor(...target,s.regionType==='coast'?1200:2400):target;return Object.freeze({...s,x,z,atlasX:x,atlasZ:z,state:'planned-geography'});}));
const byId=new Map(SOUTHEAST_DESTINATIONS.map(s=>[s.id,s])),oldById=new Map(CONTINENT_DESTINATIONS.map(s=>[s.id,s]));
const route=r=>{const a=byId.get(r.from),b=byId.get(r.to),oa=oldById.get(r.from),ob=oldById.get(r.to),da=a&&oa?[a.x-oa.x,a.z-oa.z]:[0,0],db=b&&ob?[b.x-ob.x,b.z-ob.z]:da;
 const points=r.points.map((p,i)=>{const t=i/(r.points.length-1);return Object.freeze([p[0]+da[0]*(1-t)+db[0]*t,p[1]+da[1]*(1-t)+db[1]*t]);});
 return Object.freeze({...r,points:Object.freeze(points),lengthMeters:points.slice(1).reduce((n,p,i)=>n+Math.hypot(p[0]-points[i][0],p[1]-points[i][1]),0),state:'planned-corridor'});};
export const SOUTHEAST_PLANNED_ROADS=Object.freeze(CONTINENT_ROADS.map(route));
export const SOUTHEAST_PLANNED_RAIL=Object.freeze(CONTINENT_RAIL.map(route));
const tribut=(id,name,points,end,widthStart,widthEnd)=>Object.freeze({id,name,points:roundedPath(Object.freeze([...poly(points),end]),{meander:.050,maxAmplitude:9000}),widthStart,widthEnd});
export const SOUTHEAST_RIVERS=Object.freeze([...CONTINENT_RIVERS,tribut('northwest-sylvan','Sylvan northern headwaters',[[-1140,-1910],[-940,-1690],[-1020,-1470],[-910,-1250],[-1020,-1070],[-850,-820]],CONTINENT_RIVERS[0].points[0],340,1650),tribut('northwest-thunder','Thunder northern headwaters',[[-1770,-1860],[-1650,-1680],[-1730,-1450],[-1510,-1230],[-1610,-1010],[-1390,-820],[-1270,-640]],CONTINENT_RIVERS[1].points[0],260,1300)]);
export const SOUTHEAST_LAKES=CONTINENT_LAKES;
const edges=SOUTHEAST_RIVERS.flatMap(r=>r.points.slice(1).map((b,i)=>edge(r.points[i],b,r.widthStart+(r.widthEnd-r.widthStart)*(i+.5)/(r.points.length-1)))),riverTree=edgeTree(edges);
function riverInfo(x,z){let shore=Infinity,distanceSq=Infinity,width=0;const visit=n=>{const bound=boxDist(x,z,n),reach=shore+n.maxW*.5;if(bound>distanceSq&&bound>Math.max(0,reach)**2)return;if(n.items){for(const e of n.items){const sq=edgeDist(x,z,e),d=Math.sqrt(sq),s=d-e.w*.5;distanceSq=Math.min(distanceSq,sq);if(s<shore){shore=s;width=e.w;}}return;}const l=boxDist(x,z,n.left),r=boxDist(x,z,n.right);if(l<=r){visit(n.left);visit(n.right)}else{visit(n.right);visit(n.left)}};visit(riverTree);return{shore,distance:Math.sqrt(distanceSq),width};}
function lakeInfo(x,z){let shore=Infinity,width=0;for(const l of SOUTHEAST_LAKES){const s=(Math.hypot((x-l.x)/l.rx,(z-l.z)/l.rz)-1)*Math.min(l.rx,l.rz);if(s<shore){shore=s;width=2*Math.min(l.rx,l.rz)}}return{shore,width}}
const bioHash=(x,z)=>{let h=(Math.imul(x,1597334677)^Math.imul(z,3812015801))>>>0;h=Math.imul(h^(h>>>16),0x7feb352d)>>>0;return h/4294967295};
const bioNoise=(x,z,scale)=>{const a=x/scale,b=z/scale,i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j,tu=u*u*(3-2*u),tv=v*v*(3-2*v);return (1-tv)*((1-tu)*bioHash(i,j)+tu*bioHash(i+1,j))+tv*((1-tu)*bioHash(i,j+1)+tu*bioHash(i+1,j+1))};
function regionAt(x,z){let best=SOUTHEAST_DESTINATIONS[0],d0=Infinity;for(const r of SOUTHEAST_DESTINATIONS){const d=Math.hypot(x-r.x,z-r.z)/(50000+Math.min(r.metroRadius||0,90000)*.35);if(d<d0){d0=d;best=r}}return best;}
export function southeastGeographyCandidate(x,z){
 if(isProtectedSoutheastPhysical(x,z))return capitalBayGeography(x,z);
 const c=southeastCoast(x,z),r=riverInfo(x,z),l=lakeInfo(x,z),region=regionAt(x,z);
 const waterKind=!c.inside?'ocean':l.shore<=0&&l.shore<=r.shore?'lake':r.shore<=0?'river':null,waterDistance=Math.min(c.distance,r.shore,l.shore);
 let biome=waterKind;
 if(!biome){const metro=region.regionType==='urban'&&Math.hypot(x-region.x,z-region.z)<Math.min((region.metroRadius||0)*.13,18000);
 biome=c.distance<3600?'coast':metro?'urban':region.regionType==='farmland'?'farmland':region.regionType==='forest'?(z<-1150000&&bioNoise(x,z,185000)>.52?'mountain':'forest'):z<-1450000&&bioNoise(x,z,185000)>.42?'mountain':z<-900000?'forest':'grassland';}
 return{biome,regionId:region.id,regionName:region.name,isLand:!waterKind,isWater:!!waterKind,waterKind,waterDistance,coastDistance:c.distance,riverDistance:r.distance,riverShoreDistance:r.shore,lakeShoreDistance:l.shore,waterWidth:waterKind==='lake'?l.width:waterKind==='river'?r.width:0,agricultural:biome==='farmland',color:CONTINENT_PALETTE[biome]};
}
export const SOUTHEAST_AIRPORT_SURVEYS=Object.freeze([{id:'capital-airport-survey',name:'Capital primary airport survey',x:-5022.059,z:-5250.021,status:'survey only'},{id:'west-airport-survey',name:'West Ridge airport survey',x:-13927.047,z:-7544.557,status:'survey only'},{id:'east-airport-survey',name:'East Reach airport survey',x:70432.549,z:-18099.870,status:'survey only'}].map(Object.freeze));
