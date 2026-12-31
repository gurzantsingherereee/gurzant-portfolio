// Continental geography foundation. Coordinates are fictional local meters,
// not GPS. Adapted from the project's own atlas branch 7d355ed461ac7a9bcfffdef432055a0ccb3a5cec
// (tools/air-atlas/geography.js): exact reference coast, rivers, sites and rail.
// Capital remains the existing playable city at (0,0). All other sites are
// planned geography, not a claim of finished playable models or physical rail.
export const DESERT_SITE=Object.freeze({x:20000,z:20000,radius:4200,id:'sandstone-hamlet',name:'Sandstone Hamlet'});
const METRES_PER_PIXEL = 2000000 / 1300;
const CAPITAL_PIXEL = Object.freeze([966,455]);
const toWorld = ([u,v]) => [(u-CAPITAL_PIXEL[0])*METRES_PER_PIXEL,
  (v-CAPITAL_PIXEL[1])*METRES_PER_PIXEL];
const toPixel = (x,z) => [x/METRES_PER_PIXEL+CAPITAL_PIXEL[0],z/METRES_PER_PIXEL+CAPITAL_PIXEL[1]];
export const LEGACY_CONTINENT_BOUNDS = Object.freeze({
  minX: (100-966)*METRES_PER_PIXEL, maxX: (1400-966)*METRES_PER_PIXEL,
  minZ: (80-455)*METRES_PER_PIXEL, maxZ: (80-455)*METRES_PER_PIXEL+1125000,
  width: 2000000, depth: 1125000,
});
// Canonical playable planning envelope; original plate is the preserved baseline.
export const CONTINENT_BOUNDS=Object.freeze({minX:-2200000,maxX:520000,minZ:-2240000,maxZ:560000,width:2720000,depth:2800000});
export const CONTINENT_CENSUS = 44500000;
export const continentBoundsContains = (x,z) =>
  Number.isFinite(x)&&Number.isFinite(z)&&x>=CONTINENT_BOUNDS.minX&&x<=CONTINENT_BOUNDS.maxX&&
  z>=CONTINENT_BOUNDS.minZ&&z<=CONTINENT_BOUNDS.maxZ;

const SITE_PLATE = [
 ["Capital Metro District",966,455,"Central rail terminal",18500000,100],
 ["The Grand Mansion Estate",1076,254,"Ridge landing pad",120,0],
 ["Great Central Woodland Reserve",969,165,"Woodland survey",1800000,0],
 ["Tech & Commerce Hub",1119,361,"Drone sky-port",3800000,49],
 ["Eastern Coastal Terminal & Metro",1261,510,"Deepwater docks",11400000,68],
 ["Southern Forest & Coast",1110,697,"Coastal survey",4400000,0],
 ["Riverfront Market & Port",915,677,"Delta freight",380000,34],
 ["Central Agricultural Basin",695,404,"Crop survey",5800000,0],
 ["Central Harvest Market Town",729,550,"Grain silos",1100000,26],
 ["Riverside Trade Metro",470,673,"River docks",2500000,37],
 ["West Coast Port & Hub",276,607,"Freight terminal",4600000,49],
 ["Western Coast Territory",219,350,"Golden Sands",7500000,38],
 ["Ancient Whispering Forest",399,365,"Old-growth survey",350000,0],
 ["Forest Trade Bazaar",586,340,"Trading post",320000,20],
 ["Dense Primeval Boreal Forest",422,189,"Boreal pass",1200000,0],
 ["Northern Forest District",744,137,"Fire lookout",2100000,0],
 ["Grand Trade Bazaar",781,214,"Market crossing",398000,25],
 ["West Valley Farmlands",364,554,"Orchard survey",null,0],
 ["River Delta Crop Lands",655,631,"Irrigation channels",null,0],
 ["Southern Canopy Rainforest",771,735,"Canopy survey",null,0],
 ["Deepwood Wilderness",1057,621,"Woodland survey",null,0],
 ["Coral Haven Beach",1238,638,"Coastal survey",null,0],
 ["Sunset Surf Beach",1201,422,"Eastern shore",null,0],
 ["Golden Sands Beach",197,329,"Western shore",null,0]
];
const RAIL_PLATE = [
 [[276,607],[348,635],[467,625],[529,612],[590,571],[729,550],[815,526],[966,455],[1021,484],[1110,521],[1199,520],[1261,510]],
 [[966,455],[910,367],[843,310],[781,214],[706,180],[655,148],[626,96]],
 [[966,455],[940,556],[888,611],[915,677],[831,715],[771,735]],
 [[276,607],[212,521],[205,415],[219,350],[197,285],[137,241],[157,165],[114,103]]
];
const RIVER_PLATE = [
 [[404,95],[557,125],[670,177],[744,201],[798,240],[825,297],[862,345],[871,375],[927,423],[967,472],[944,523],[884,555],[831,599],[850,642],[897,698],[891,813]],
 [[171,212],[241,232],[289,294],[315,403],[425,443],[544,477],[561,530],[510,580],[490,632],[543,670],[643,702],[711,820]],
 [[831,599],[785,648],[789,700],[770,760],[756,818]],[[831,599],[828,679],[864,770]],
 [[510,580],[467,615],[425,657],[443,763]],[[167,212],[162,144],[250,128],[404,95]]
];
const COAST_PLATE = [[100,80],[1192,80],[1188,98],[1132,195],[1159,238],[1120,283],[1167,324],[1151,366],[1184,398],[1228,421],[1273,391],[1311,406],[1358,351],[1376,376],[1350,422],[1391,466],[1400,486],[1383,498],[1361,486],[1305,511],[1297,568],[1343,586],[1311,604],[1326,657],[1265,603],[1242,651],[1188,684],[1163,750],[1101,719],[1057,757],[973,737],[926,705],[862,760],[769,797],[697,755],[640,708],[577,751],[511,703],[420,721],[393,683],[336,706],[243,740],[220,769],[263,641],[196,555],[127,495],[205,432],[201,361],[195,301],[122,248],[140,184],[125,139]];

// Descriptive zone classes; populations are overlapping metro catchments. Do
// not sum them as independent simulated citizens. Census is fictional design data.
const IDS = [
  'capital','grand-mansion','woodland-reserve','tech-hub','eastern-terminal','southern-coast',
  'riverfront-port','central-basin','harvest-town','riverside-metro','west-port','western-coast',
  'whispering-forest','forest-bazaar','boreal-forest','north-forest','grand-bazaar','west-farms',
  'delta-farms','rainforest','deepwood','coral-haven','sunset-surf','golden-sands'
];
const TYPES = [
  'urban','forest','forest','urban','urban','forest','urban','farmland','urban','urban','urban',
  'urban','forest','urban','forest','forest','urban','farmland','farmland','forest','forest','coast','coast','coast'
];
export const CONTINENT_COAST = Object.freeze(COAST_PLATE.map(p=>Object.freeze(toWorld(p))));
// The atlas beach pins are illustrative (one lies just offshore and others
// inland). Snap their actual arrival anchors to the nearest dry coast, while
// preserving atlas coordinates separately for a map overlay.
function coastArrival(x,z){
  let nearest=null,best=Infinity;
  for(let i=0;i<CONTINENT_COAST.length;i++){
    const [ax,az]=CONTINENT_COAST[i],[bx,bz]=CONTINENT_COAST[(i+1)%CONTINENT_COAST.length];
    const dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)));
    const px=ax+t*dx,pz=az+t*dz,d=(x-px)**2+(z-pz)**2;
    if(d<best){nearest=[px,pz];best=d;}
  }
  const inside=(x,z)=>CONTINENT_COAST.reduce((hit,[ax,az],i)=>{
    const [bx,bz]=CONTINENT_COAST[(i+1)%CONTINENT_COAST.length];
    return ((az>z)!==(bz>z))&&(x<(bx-ax)*(z-az)/(bz-az)+ax)?!hit:hit
  },false);
  // Select a 350m inward anchor from the nearest boundary point.
  for(let a=0;a<32;a++){
    const theta=a*Math.PI/16,px=nearest[0]+350*Math.cos(theta),pz=nearest[1]+350*Math.sin(theta);
    if(inside(px,pz))return [px,pz];
  }
  return [x,z];
}
export const CONTINENT_DESTINATIONS = Object.freeze([...SITE_PLATE.map(([name,u,v,role,population,r],i)=>{
  const [atlasX,atlasZ]=toWorld([u,v]);
  const [x,z]=TYPES[i]==='coast'?coastArrival(atlasX,atlasZ):[atlasX,atlasZ];
  return Object.freeze({id:IDS[i],name,x,z,atlasX,atlasZ,role,population,
    regionType:TYPES[i],metroRadius:r*METRES_PER_PIXEL,
    state:i===0?'existing-capital':'planned-geography'});
}),Object.freeze({...DESERT_SITE,atlasX:DESERT_SITE.x,atlasZ:DESERT_SITE.z,role:'Desert sandstone hamlet',population:null,regionType:'desert',metroRadius:0,state:'local-hamlet'})]);
const destinationById=new Map(CONTINENT_DESTINATIONS.map(s=>[s.id,s]));
const makeLine = pts => pts.map(p=>Object.freeze(toWorld(p)));
const length = points => points.slice(1).reduce((a,p,i)=>a+Math.hypot(p[0]-points[i][0],p[1]-points[i][1]),0);
const route=(id,kind,pts,from=null,to=null)=>{
  const points=makeLine(pts);
  const start=destinationById.get(from),end=destinationById.get(to);
  if(start)points[0]=Object.freeze([start.x,start.z]);
  if(end)points[points.length-1]=Object.freeze([end.x,end.z]);
  Object.freeze(points);
  return Object.freeze({id,kind,from,to,points,lengthMeters:length(points),state:'planned-corridor'});
};
export const CONTINENT_RAIL = Object.freeze([
  route('transcontinental-mainline','dual-track',RAIL_PLATE[0],'west-port','eastern-terminal'),
  route('northern-boreal-freight','rail-branch',RAIL_PLATE[1],'capital','northern-boreal-pass'),
  route('southern-rainforest-spur','rail-branch',RAIL_PLATE[2],'capital','rainforest'),
  route('west-coast-spur','rail-branch',RAIL_PLATE[3],'west-port','western-coast-north')
]);

// High-level road network. Paths trace separate planned corridors rather than
// sharing the exact railway alignment. A bridge or tunnel still needs a physical
// mesh, driveable lanes and collision before the corridor becomes playable.
const roadPlate = [
  ['west-port','riverside-metro',[[276,607],[327,590],[400,625],[470,673]]],
  ['riverside-metro','harvest-town',[[470,673],[535,652],[596,608],[670,568],[729,550]]],
  ['harvest-town','capital',[[729,550],[802,505],[865,487],[911,469],[966,455]]],
  ['capital','tech-hub',[[966,455],[1015,424],[1068,395],[1119,361]]],
  ['tech-hub','eastern-terminal',[[1119,361],[1152,408],[1194,452],[1224,485],[1261,510]]],
  ['capital','riverfront-port',[[966,455],[1004,518],[987,586],[958,641],[915,677]]],
  ['riverfront-port','southern-coast',[[915,677],[965,686],[1043,710],[1110,697]]],
  ['southern-coast','eastern-terminal',[[1110,697],[1157,650],[1210,603],[1250,553],[1261,510]]],
  ['capital','grand-mansion',[[966,455],[1007,401],[1035,318],[1076,254]]],
  ['grand-mansion','woodland-reserve',[[1076,254],[1053,204],[1007,189],[969,165]]],
  ['woodland-reserve','north-forest',[[969,165],[891,139],[826,116],[744,137]]],
  ['north-forest','grand-bazaar',[[744,137],[761,175],[781,214]]],
  ['grand-bazaar','capital',[[781,214],[832,275],[898,338],[946,401],[966,455]]],
  ['grand-bazaar','forest-bazaar',[[781,214],[725,258],[670,306],[586,340]]],
  ['forest-bazaar','central-basin',[[586,340],[641,360],[695,404]]],
  ['central-basin','harvest-town',[[695,404],[704,459],[720,511],[729,550]]],
  ['forest-bazaar','whispering-forest',[[586,340],[517,350],[450,344],[399,365]]],
  ['whispering-forest','boreal-forest',[[399,365],[365,311],[386,252],[422,189]]],
  ['boreal-forest','north-forest',[[422,189],[510,167],[591,151],[666,143],[744,137]]],
  ['whispering-forest','western-coast',[[399,365],[335,362],[276,355],[219,350]]],
  ['western-coast','west-port',[[219,350],[232,414],[266,468],[288,526],[276,607]]],
  ['west-port','west-farms',[[276,607],[313,575],[364,554]]],
  ['west-farms','central-basin',[[364,554],[450,519],[526,493],[611,442],[695,404]]],
  ['harvest-town','delta-farms',[[729,550],[697,589],[655,631]]],
  ['delta-farms','riverfront-port',[[655,631],[747,645],[828,669],[915,677]]],
  ['delta-farms','rainforest',[[655,631],[697,692],[771,735]]],
  ['rainforest','riverfront-port',[[771,735],[822,714],[869,697],[915,677]]],
  ['riverfront-port','deepwood',[[915,677],[977,657],[1057,621]]],
  ['deepwood','southern-coast',[[1057,621],[1095,664],[1110,697]]],
  ['southern-coast','coral-haven',[[1110,697],[1183,664],[1238,638]]],
  ['eastern-terminal','sunset-surf',[[1261,510],[1237,453],[1201,422]]],
  ['western-coast','golden-sands',[[219,350],[204,341],[197,329]]],
  ['golden-sands','whispering-forest',[[197,329],[248,322],[326,336],[399,365]]],
  ['sunset-surf','tech-hub',[[1201,422],[1175,410],[1154,381],[1119,361]]],
  ['coral-haven','eastern-terminal',[[1238,638],[1243,602],[1275,557],[1261,510]]],
  ['capital','sandstone-hamlet',[[966,455],[979,468]]],
  ['sandstone-hamlet','tech-hub',[[979,468],[1000,430],[1068,395],[1119,361]]],
];
export const CONTINENT_ROADS = Object.freeze(roadPlate.map(([from,to,p],i)=>
  route('road-'+String(i+1).padStart(2,'0'),i<8?'trunk-highway':'regional-road',p,from,to)));

// Water widths in physical metres. The plate's original strokes are schematic
// cartographic widths; using those as literal 6-11 km rivers would be excessive.
const riverWidths = [[320,3400],[190,2400],[900,1250],[700,1250],[420,900],[140,450]];
const riverNames = ['Great Sylvan River','Thunder River','Sylvan western delta','Sylvan eastern delta',
  'Thunder estuary','Northern tributary'];
export const CONTINENT_RIVERS = Object.freeze(RIVER_PLATE.map((pts,i)=>Object.freeze({
  id:'river-'+(i+1),name:riverNames[i],points:Object.freeze(makeLine(pts)),
  widthStart:riverWidths[i][0],widthEnd:riverWidths[i][1],
})));
const lakePlate = [
  ['woodland-lake','Great Woodland Lake',[932,198],9000,5300],
  ['alpine-lake','North Ridge Lake',[643,119],4200,2800],
  ['valley-lake','West Valley Reservoir',[430,519],5200,3400],
];
export const CONTINENT_LAKES=Object.freeze(lakePlate.map(([id,name,p,rx,rz])=>{
  const [x,z]=toWorld(p);return Object.freeze({id,name,x,z,rx,rz});
}));

const segment=(a,b)=>{const [ax,az]=a,[bx,bz]=b;const dx=bx-ax,dz=bz-az;return {a,b,ax,az,bx,bz,dx,dz,d:dx*dx+dz*dz,minX:Math.min(ax,bx),maxX:Math.max(ax,bx),minZ:Math.min(az,bz),maxZ:Math.max(az,bz)};};
const coastEdges=CONTINENT_COAST.map((a,i)=>segment(a,CONTINENT_COAST[(i+1)%CONTINENT_COAST.length]));
function boxDistanceSq(x,z,e){const dx=Math.max(e.minX-x,0,x-e.maxX),dz=Math.max(e.minZ-z,0,z-e.maxZ);return dx*dx+dz*dz;}
function segmentDistanceSq(x,z,e){const {ax,az,dx,dz,d}=e;const t=d?Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/d)):0;const tx=x-ax-dx*t,tz=z-az-dz*t;return tx*tx+tz*tz;}
const riverEdges=CONTINENT_RIVERS.flatMap(r=>{
  const n=r.points.length-1;
  return r.points.slice(1).map((b,i)=>({...segment(r.points[i],b),width:r.widthStart+(r.widthEnd-r.widthStart)*(i+.5)/n,id:r.id,name:r.name}));
});
// Segment AABB distance is a lower bound; compare with a conservative floating-point margin. Keep original edge order for exact tie behavior.
const coastInfo=(x,z)=>{
  let inside=false,minSq=Infinity;
  for(const e of coastEdges){
    const {ax,az,bx,bz}=e;
    if(((az>z)!==(bz>z))&&(x<(bx-ax)*(z-az)/(bz-az)+ax))inside=!inside;
    if(boxDistanceSq(x,z,e)<=minSq+Math.max(1,minSq)*1e-12)minSq=Math.min(minSq,segmentDistanceSq(x,z,e));
  }
  const distance=Math.sqrt(minSq);
  return {inside,distance:inside?distance:-distance};
};
const riverInfo=(x,z)=>{
  let centerSq=Infinity,shore=Infinity,width=0,id=null,name=null;
  for(const e of riverEdges){
    const bound=boxDistanceSq(x,z,e),shoreLimit=shore+e.width*.5;
    const reach=Math.max(centerSq,shoreLimit<0?0:shoreLimit*shoreLimit);
    if(bound>reach+Math.max(1,reach)*1e-12)continue;
    const sq=segmentDistanceSq(x,z,e);
    centerSq=Math.min(centerSq,sq);
    if(shoreLimit>=0&&sq<=shoreLimit*shoreLimit+Math.max(1,shoreLimit*shoreLimit)*1e-12){
      const edge=Math.sqrt(sq)-e.width*.5;
      if(edge<shore){shore=edge;width=e.width;id=e.id;name=e.name;}
    }
  }
  return {center:Math.sqrt(centerSq),shore,width,id,name};
};
// Ellipse-based basin distance approximation, continuous including centre.
const lakeInfo=(x,z)=>{
  let shore=Infinity,width=0,id=null,name=null;
  for(const l of CONTINENT_LAKES){
    const q=Math.hypot((x-l.x)/l.rx,(z-l.z)/l.rz);
    const edge=(q-1)*Math.min(l.rx,l.rz);
    if(edge<shore){shore=edge;width=2*Math.min(l.rx,l.rz);id=l.id;name=l.name;}
  }
  return {shore,width,id,name};
};
const waterInfo=(x,z)=>{
  const coast=coastInfo(x,z),river=riverInfo(x,z),lake=lakeInfo(x,z);
  const distance=Math.min(coast.distance,river.shore,lake.shore);
  // Coast classification prevails in estuaries and outside the national grid.
  const kind=!coast.inside?'ocean':lake.shore<=0&&lake.shore<=river.shore?'lake':river.shore<=0?'river':null;
  return {kind,distance,width:kind==='lake'?lake.width:kind==='river'?river.width:0,
    id:kind==='lake'?lake.id:kind==='river'?river.id:null,name:kind==='lake'?lake.name:kind==='river'?river.name:null,
    coastDistance:coast.distance,riverDistance:river.center,riverShoreDistance:river.shore,lakeShoreDistance:lake.shore};
};

// Planned bridge sites at every route/river centreline intersection. These
// mark the physical design work that still needs deck, embankments, collision
// and lane tests; crossings are not fabricated physical bridge meshes.
function intersectLines(a,b,c,d){
  const rx=b[0]-a[0],rz=b[1]-a[1],sx=d[0]-c[0],sz=d[1]-c[1],det=rx*sz-rz*sx;
  if(Math.abs(det)<1e-8)return null;
  const qx=c[0]-a[0],qz=c[1]-a[1],t=(qx*sz-qz*sx)/det,u=(qx*rz-qz*rx)/det;
  if(t<0||t>1||u<0||u>1)return null;
  return [a[0]+t*rx,a[1]+t*rz];
}
export const CONTINENT_BRIDGE_SITES=Object.freeze([...CONTINENT_ROADS,...CONTINENT_RAIL].flatMap(r=>{
  const crossings=[];
  for(let i=1;i<r.points.length;i++)for(const e of riverEdges){
    const pos=intersectLines(r.points[i-1],r.points[i],e.a,e.b);
    if(!pos||!coastInfo(pos[0],pos[1]).inside)continue;
    if(crossings.some(c=>Math.hypot(c.x-pos[0],c.z-pos[1])<20))continue;
    crossings.push(Object.freeze({routeId:r.id,riverId:e.id,x:pos[0],z:pos[1],width:e.width,state:'planned-crossing'}));
  }
  return crossings;
}));

export function continentWater(x,z){
  if(!Number.isFinite(x)||!Number.isFinite(z))throw new TypeError('continentWater requires finite local metres');
  return waterInfo(x,z);
}

const palette=Object.freeze({
  ocean:0x174954,river:0x477d73,lake:0x426b68,coast:0xb5a779,mountain:0x77796d,
  desert:0xcda16a,forest:0x385f43,farmland:0x9aa65c,urban:0x6f736b,grassland:0x80936b
});
export const CONTINENT_PALETTE=palette;
const inEllipse=(u,v,cx,cz,rx,rz,angle)=>{
  const x=u-cx,z=v-cz,c=Math.cos(angle),s=Math.sin(angle);
  return ((x*c+z*s)/rx)**2+((-x*s+z*c)/rz)**2<1;
};
const farmMask=(u,v)=>inEllipse(u,v,688,479,192,235,-.28)||
  inEllipse(u,v,403,584,147,119,.19);
const mountainMask=(u,v)=>inEllipse(u,v,570,134,380,85,-.13)||
  inEllipse(u,v,305,170,110,105,.2)||inEllipse(u,v,1051,157,120,73,.1);

// The L-infinity distance is a conservative lower bound for Euclidean
// distance. Precompute the immutable catchment denominators; preserve original
// candidate order and exact Math.hypot/division for every possible winner.
// A small outward floating point margin avoids discarding near ties.
const regionCandidates=CONTINENT_DESTINATIONS.filter(r=>r.regionType!=='desert')
  .map(r=>({r,denominator:50000+Math.min(r.metroRadius,90000)*.35}));
const metroCandidates=CONTINENT_DESTINATIONS.filter(s=>s.metroRadius)
  .map(s=>({s,radius:Math.min(s.metroRadius*.13,18000)}));
const nearestRegion=(x,z)=>{
  let best=CONTINENT_DESTINATIONS[0],score=Infinity;
  for(const {r,denominator} of regionCandidates){
    const dx=x-r.x,dz=z-r.z,reach=score*denominator;
    if(Math.max(Math.abs(dx),Math.abs(dz))>reach+Math.max(1,reach)*1e-12)continue;
    const d=Math.hypot(dx,dz)/denominator;
    if(d<score){score=d;best=r;}
  }
  return best;
};
const nearMetro=(x,z)=>metroCandidates.some(({s,radius})=>{
  const dx=x-s.x,dz=z-s.z;
  return Math.abs(dx)<radius&&Math.abs(dz)<radius&&Math.hypot(dx,dz)<radius;
});
export function continentGeography(x,z){
  const w=continentWater(x,z),isDesert=Math.hypot(x-DESERT_SITE.x,z-DESERT_SITE.z)<DESERT_SITE.radius,r=isDesert?destinationById.get(DESERT_SITE.id):nearestRegion(x,z),[u,v]=toPixel(x,z);
  let biome,agricultural=false;
  if(w.kind){biome=w.kind;}
  else if(isDesert){biome='desert';}
  else if(w.coastDistance<3600){biome='coast';}
  else if(nearMetro(x,z)){
    // Designed metropolitan catchment, not a claim that distant city scenes exist.
    biome='urban';
  }else if(farmMask(u,v)||r.regionType==='farmland'){biome='farmland';agricultural=true;}
  else if(mountainMask(u,v)){biome='mountain';}
  else if(r.regionType==='forest'||v<285){biome='forest';}
  else biome='grassland';
  return {biome,regionId:r.id,regionName:r.name,isLand:!w.kind,isWater:!!w.kind,
    waterKind:w.kind,waterDistance:w.distance,coastDistance:w.coastDistance,riverDistance:w.riverDistance,
    riverShoreDistance:w.riverShoreDistance,lakeShoreDistance:w.lakeShoreDistance,waterWidth:w.width,
    agricultural,color:palette[biome]};
}

export function continentDestination(id){return destinationById.get(id)||null;}
