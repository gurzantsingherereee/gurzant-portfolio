import {attrIfChanged,styleIfChanged,textIfChanged} from './hud-dom.js';
// One HUD, shared world metres at capital, nearby, built-rail and country zooms.
// The authored district controls remain available at capital zoom.
// Geographic inputs use fictional world metres, not latitude/longitude.
// Local regional navigation uses only actually authored/measured road geometry.
const NS='http://www.w3.org/2000/svg',SIZE=200,PAD=15,LOCAL_VIEW_METRES=440;
const validPoint=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.z);
const asPoint=p=>Array.isArray(p)?{x:p[0],z:p[1]}:p;
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
export function formatMapDistance(m){
  if(!Number.isFinite(m))return '—';
  m=Math.max(0,m);return m<1000?`${Math.round(m)} m`:m<100000?`${(m/1000).toFixed(1)} km`:`${Math.round(m/1000)} km`;
}
export function niceMapScale(value){const p=10**Math.floor(Math.log10(Math.max(1,value))),n=value/p;return p*(n>=5?5:n>=2?2:1);}
export function continentMapProjection(bounds,{size=SIZE,padding=PAD}={}){
  const w=bounds?.maxX-bounds?.minX,h=bounds?.maxZ-bounds?.minZ;
  if(!(w>0&&h>0&&size>padding*2))throw new TypeError('Invalid continent map bounds');
  const scale=(size-padding*2)/Math.max(w,h),ox=(size-w*scale)/2,oz=(size-h*scale)/2;
  return {scale,project(point){const p=asPoint(point);if(!validPoint(p))return null;
    return {x:ox+(clamp(p.x,bounds.minX,bounds.maxX)-bounds.minX)*scale,
      y:oz+(clamp(p.z,bounds.minZ,bounds.maxZ)-bounds.minZ)*scale};}};
}
// Split invalid gaps and keep every separately measured path separate.
// A crossing on a map is not a claim that train services join there.
export function physicalRailRuns(paths=[]){
 const out=[];for(const path of paths){const pts=Array.isArray(path)?path:path?.sections||path?.points||[];let run=[];
  for(const raw of pts){const p=asPoint(raw);if(!validPoint(p)){if(run.length>=2)out.push(run);run=[];continue;}run.push({x:p.x,z:p.z});}
  if(run.length>=2)out.push(run);
 }return out;
}
export function railMapBounds(rails=[],stations=[],capitalBounds){
 let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity;
 const add=p=>{if(validPoint(p)){minX=Math.min(minX,p.x);maxX=Math.max(maxX,p.x);minZ=Math.min(minZ,p.z);maxZ=Math.max(maxZ,p.z);}};
 rails.forEach(r=>r.forEach(add));stations.forEach(add);
 if(capitalBounds){add({x:capitalBounds.minX,z:capitalBounds.minZ??capitalBounds.far});add({x:capitalBounds.maxX,z:capitalBounds.maxZ??capitalBounds.near});}
 if(!Number.isFinite(minX))return {minX:-500,maxX:500,minZ:-500,maxZ:500};
 const pad=Math.max(250,Math.max(maxX-minX,maxZ-minZ)*.025);
 return {minX:minX-pad,maxX:maxX+pad,minZ:minZ-pad,maxZ:maxZ+pad};
}
// Spatial bins make local HUD coverage follow exact rail segments, even
// between stations and far from surveyed roadway.
export function createRailMapProximity(rails,{radius=220,cell=512}={}){
 const bins=new Map(),r2=radius*radius,pad=Math.ceil(radius/cell)+1,key=(x,z)=>x+':'+z;
 for(const path of rails)for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],dx=b.x-a.x,dz=b.z-a.z,l2=dx*dx+dz*dz;if(!l2)continue;
  const seg={a,dx,dz,l2},covered=new Set(),n=Math.max(1,Math.ceil(Math.sqrt(l2)/(cell*.6)));
  for(let j=0;j<=n;j++){const ix=Math.floor((a.x+dx*j/n)/cell),iz=Math.floor((a.z+dz*j/n)/cell);for(let x=ix-pad;x<=ix+pad;x++)for(let z=iz-pad;z<=iz+pad;z++){const k=key(x,z);if(covered.has(k))continue;covered.add(k);const v=bins.get(k)||[];v.push(seg);bins.set(k,v);}}
 }
 return p=>validPoint(p)&&(bins.get(key(Math.floor(p.x/cell),Math.floor(p.z/cell)))||[]).some(({a,dx,dz,l2})=>{const t=clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/l2,0,1);return(p.x-a.x-dx*t)**2+(p.z-a.z-dz*t)**2<=r2});
}
function cityRailData(svg){
 const paths=Array.from(svg?.querySelectorAll?.('[data-map-city-rail]')||[]).map(n=>(n.getAttribute('points')||'').trim().split(/\s+/).map(t=>{const [x,z]=t.split(',').map(Number);return{x,z}}));
 const stations=Array.from(svg?.querySelectorAll?.('[data-map-city-station]')||[]).map(n=>({x:Number(n.getAttribute('cx')),z:Number(n.getAttribute('cy')),id:n.getAttribute('data-map-city-station'),name:n.getAttribute('data-map-station-name')||'Capital metro station'}));
 return{paths,stations};
}
function uniqueStations(stations){const seen=new Set();return stations.filter(s=>{if(!validPoint(s))return false;const id=s.id||s.name+':'+s.x+':'+s.z;if(seen.has(id))return false;seen.add(id);return true;});}
export function inCityMapBounds(state,bounds){
  return validPoint(state)&&state.x>=bounds.minX&&state.x<=bounds.maxX&&
    state.z>=(bounds.minZ??bounds.far)&&state.z<=(bounds.maxZ??bounds.near);
}
// Map only rendered geometry, not an invented river line. The capital
// water meshes store actual world-metre vertices; this compact single path
// per mesh preserves the clipped shore and is generated once, not per frame.
export function physicalWaterPath(mesh){
 const g=mesh?.geometry,a=g?.attributes?.position;if(!a||a.itemSize!==3)return '';
 const index=g.index,count=index?.count??a.count,parts=[];
 const v=i=>{const j=index?index.getX(i):i,x=a.getX(j),z=a.getZ(j);return Number.isFinite(x)&&Number.isFinite(z)?x.toFixed(2)+','+z.toFixed(2):null;};
 for(let i=0;i+2<count;i+=3){const p=v(i),q=v(i+1),r=v(i+2);if(p&&q&&r)parts.push('M'+p+'L'+q+'L'+r+'Z');}
 return parts.join('');
}
// A single camera, always in real world metres. Full country / neighbourhood
// are zoom positions, never alternative maps. Interactive camera persists
// across menu toggles; the same SVG follows the player when the menu is shut.
export function createMapViewport(bounds,{minSpan=120,size=SIZE}={}){
 const extent=Math.max(bounds.maxX-bounds.minX,bounds.maxZ-bounds.minZ),maxSpan=extent*size/(size-PAD*2),mid={x:(bounds.minX+bounds.maxX)/2,z:(bounds.minZ+bounds.maxZ)/2};
 let view={...mid,span:maxSpan};
 function set(x,z,span){if(!Number.isFinite(x)||!Number.isFinite(z)||!Number.isFinite(span))return snapshot();span=clamp(span,minSpan,maxSpan);const half=span/2;
  const axis=(v,min,max)=>max-min<=span?(min+max)/2:clamp(v,min+half,max-half);
  view={x:axis(x,bounds.minX,bounds.maxX),z:axis(z,bounds.minZ,bounds.maxZ),span};return snapshot();}
 function snapshot(){return {...view,scale:size/view.span};}
 function project(p){p=asPoint(p);return validPoint(p)?{x:size/2+(p.x-view.x)*size/view.span,y:size/2+(p.z-view.z)*size/view.span}:null;}
 function unproject(x,y){return{x:view.x+(x-size/2)*view.span/size,z:view.z+(y-size/2)*view.span/size};}
 function zoom(factor,x=size/2,y=size/2){if(!Number.isFinite(factor)||factor<=0)return snapshot();const anchor=unproject(x,y),span=clamp(view.span/factor,minSpan,maxSpan);return set(anchor.x-(x-size/2)*span/size,anchor.z-(y-size/2)*span/size,span);}
 return{set,snapshot,project,unproject,zoom,pan(dx,dy){return set(view.x-dx*view.span/size,view.z-dy*view.span/size,view.span);},fit(){return set(mid.x,mid.z,maxSpan)},minSpan,maxSpan};
}
function worldPoints(path){return path.map(p=>asPoint(p)).filter(validPoint).map(p=>p.x.toFixed(2)+','+p.z.toFixed(2)).join(' ');}
const insideView=(p,pad=0)=>p&&p.x>=pad&&p.x<=SIZE-pad&&p.y>=pad&&p.y<=SIZE-pad;
// Local cartography uses actual physical signed-water queries. The outer
// 140m grid covers the full 840m capital + 1,800m terrain stitch; a nested
// 28m grid preserves the playable coast. The same sampled land/water shape
// remains in the shared map at all zooms. No square city background seam.
export function physicalTerrainWetMap(sample,{outer=2800,step=140,inner=840,fine=28}={}){
 if(typeof sample!=='function')return {path:'',samples:0};
 const cache=new Map(),pieces=[],shadeBins=new Map();const point=(x,z)=>{const k=x+':'+z;if(cache.has(k))return cache.get(k);const q=sample(x,z),metric=Number.isFinite(q?.distance)?q.distance:q?.kind?-1:1,p={x,z,d:metric,h:Number.isFinite(q?.height)?q.height:null};cache.set(k,p);return p;};
 const cross=(a,b)=>{const t=clamp(a.d/(a.d-b.d),0,1);return{x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t};};
 function triangle(points){const out=[];for(let i=0;i<3;i++){const a=points[i],b=points[(i+1)%3],wa=a.d<0,wb=b.d<0;if(wa)out.push(a);if(wa!==wb)out.push(cross(a,b));}if(out.length>=3)pieces.push('M'+out.map(p=>p.x.toFixed(2)+','+p.z.toFixed(2)).join('L')+'Z');}
 function cell(x,z,d){const a=point(x,z),b=point(x+d,z),c=point(x,z+d),e=point(x+d,z+d);
  // Same real terrain samples, no additional reads. Bin subtle relief tints
  // into a handful of paths; exact wet triangle overlay still owns shoreline.
  if([a,b,c,e].every(p=>p.h!==null)&&[a,b,c,e].some(p=>p.d>=0)){
   const dx=(b.h+e.h-a.h-c.h)/(2*d),dz=(c.h+e.h-a.h-b.h)/(2*d),h=(a.h+b.h+c.h+e.h)/4;
   const tone=Math.round(clamp((dx+dz)*.7+h*.006,-1.6,2.4)*2),bin=shadeBins.get(tone)||'';
   shadeBins.set(tone,bin+'M'+x+' '+z+'h'+d+'v'+d+'h-'+d+'Z');
  }
  triangle([a,b,c]);triangle([e,c,b]);
 }
 for(let z=-outer;z<outer;z+=step)for(let x=-outer;x<outer;x+=step){if(x>=-inner&&x<inner&&z>=-inner&&z<inner)continue;cell(x,z,step);}
 for(let z=-inner;z<inner;z+=fine)for(let x=-inner;x<inner;x+=fine)cell(x,z,fine);
 return{path:pieces.join(''),shades:[...shadeBins].map(([tone,d])=>({d,color:'rgb('+[80+tone*3,110+tone*2,70+tone*2].join(',')+')'})),samples:cache.size,outer,step,inner,fine};
}
const atlasReliefURL=new URL('./atlas-relief.webp',import.meta.url).href;
const regionalReliefURL=new URL('./atlas-capital-region.webp',import.meta.url).href;
const isAuthoredAtlas=b=>b.minX===-2200000&&b.maxX===520000&&b.minZ===-2240000&&b.maxZ===560000;
const biomeColors={forest:'#48694f',farmland:'#b5aa64',mountain:'#99978e',desert:'#ccac77',urban:'#a99483',grassland:'#82946e',coast:'#d5c398'};
const siteColors={forest:'#a5d596',farmland:'#e3cc7f',coast:'#aad4dd',desert:'#eac08f',urban:'#f7dfbb'};
// Concise atlas captions preserve the complete names in accessible titles.
const atlasNames={capital:'Capital Metro','grand-mansion':'Grand Mansion','woodland-reserve':'Woodland Reserve','tech-hub':'Tech & Commerce','eastern-terminal':'Eastern Terminal','southern-coast':'Southern Coast','riverfront-port':'Riverfront Port','central-basin':'Agricultural Basin','harvest-town':'Harvest Town','riverside-metro':'Riverside Metro','west-port':'West Port','western-coast':'Western Coast','whispering-forest':'Whispering Forest','forest-bazaar':'Forest Bazaar','boreal-forest':'Boreal Forest','north-forest':'Northern Forest','grand-bazaar':'Grand Trade Bazaar','west-farms':'West Valley Farms','delta-farms':'Delta Crop Lands','rainforest':'Southern Rainforest','deepwood':'Deepwood','coral-haven':'Coral Haven','sunset-surf':'Sunset Surf','golden-sands':'Golden Sands'};
const majorSites=new Set(['capital','eastern-terminal','west-port','riverside-metro','tech-hub','harvest-town','central-basin','north-forest','boreal-forest','woodland-reserve','southern-coast','rainforest','riverfront-port','whispering-forest']);
const labelPriority=s=>s.id==='capital'?100:s.station?90:s.majorBuiltSite&&!s.planned?85:!s.planned?70:majorSites.has(s.id)?50:s.regionType==='urban'?35:15;

export function createContinentMap({plot,cityMap,marker,bounds,coast=[],islands=[],airportSurveys=[],rivers=[],lakes=[],destinations=[],biomeAt=null,cove=null,terrainSample=null,capitalTerrainSample=null,cityBounds,capital={x:0,z:0},districtPads=[],localRoads=[],localRails=[],localRailStations=[],localRunways=[],localWaterMeshes=[],localSites=[],localWalks=[],localTerrainContours=[],localFacilityDecks=[],countryRoads=[],plannedRoads=[],plannedRails=[]}){
 if(!plot||!cityBounds)throw new TypeError('A map plot and city bounds are required');
 const document=plot.ownerDocument,cityRail=cityRailData(cityMap),camera=createMapViewport(bounds),interactive=createMapViewport(bounds),padPositions=new Map(districtPads.map(p=>[p.id,p]));
 const panel=plot.closest?.('.flight-map'),mapHeading=panel?.querySelector('.flight-map-head span'),countryButton=panel?.querySelector('[data-map-cmd="fit"]'),nearbyButton=panel?.querySelector('[data-map-cmd="locate"]');
 if(countryButton){textIfChanged(countryButton,'Country');attrIfChanged(countryButton,'aria-label','Fit full country');}
 if(nearbyButton){textIfChanged(nearbyButton,'You nearby');attrIfChanged(nearbyButton,'aria-label','Zoom to your current location');}

 const make=(tag,attrs={},text)=>{const n=document.createElementNS(NS,tag);for(const[k,v]of Object.entries(attrs))n.setAttribute(k,String(v));if(text!==undefined)n.textContent=text;return n;};
 const svg=make('svg',{viewBox:'0 0 200 200',role:'img','aria-label':'One continuous country map','data-continent-map':'',preserveAspectRatio:'xMidYMid meet'});
 Object.assign(svg.style,{position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none',display:'block'});
 const world=make('g',{'data-map-world':''}),futureLayer=make('g',{'data-map-planned-corridors':'',display:'none','aria-label':'Proposed routes; not playable'}),atlas=make('g',{'data-atlas-geography':''}),physicalCapital=make('g',{'data-map-physical-capital-terrain':''}),localCity=make('g',{'data-local-city-footprint':''}),waterLayer=make('g',{'data-local-physical-water':''}),roadsLayer=make('g',{'data-local-physical-roads':''}),railLayer=make('g',{'data-local-physical-rails':''}),runwayLayer=make('g',{'data-local-physical-runways':''}),walkLayer=make('g',{'data-physical-walks':''}),facilityDeckLayer=make('g',{'data-map-physical-facility-decks':''});
 const screen=make('g',{'data-map-screen':''}),stationLayer=make('g',{'data-map-stations':''}),siteLayer=make('g',{'data-map-sites':''}),labelLayer=make('g',{'data-map-labels':''});
 svg.append(make('title',{},'Continuous geography and surveyed transport; planned destinations are not complete cities'),make('rect',{width:SIZE,height:SIZE,fill:'#132f40'}),world,screen);
 world.append(atlas,physicalCapital,localCity,futureLayer,waterLayer,...(localFacilityDecks.length?[facilityDeckLayer]:[]),roadsLayer,walkLayer,runwayLayer,railLayer);
 for(const [list,color,dash] of [[plannedRoads,'#e3bd83','2 2'],[plannedRails,'#d1b3e8','3 2']])for(const [i,run] of physicalRailRuns(list).entries())futureLayer.append(make('polyline',{points:worldPoints(run),fill:'none',stroke:color,'stroke-width':1,'data-map-stroke':'.8','data-map-planned-dash':dash,'stroke-linejoin':'round','stroke-linecap':'round','data-map-planned-route':i}));
 const shore=worldPoints(coast),islandShores=islands.map(worldPoints).filter(Boolean);
 if(shore){atlas.append(make('polygon',{points:shore,fill:'#506e46','data-map-shoreline':''}));const defs=make('defs'),clip=make('clipPath',{id:'air-atlas-land-clip','clipPathUnits':'userSpaceOnUse'});clip.append(make('polygon',{points:shore}));for(const p of islandShores){clip.append(make('polygon',{points:p}));atlas.append(make('polygon',{points:p,fill:'#506e46','data-map-island-shoreline':''}));}defs.append(clip);svg.prepend(defs);
  // The precomputed, original 1536×864 relief raster samples the authored
  // macro profile once offline, rather than 2,304 per-entry biome queries
  // plus runtime SVG blur. Exact coast and physical water remain vector data.
  if(biomeAt&&isAuthoredAtlas(bounds)){
   const layer=make('g',{'clip-path':'url(#air-atlas-land-clip)','data-atlas-biomes':'','data-atlas-relief':'authored-macro-samples'});
   layer.append(make('image',{x:bounds.minX,y:bounds.minZ,width:bounds.maxX-bounds.minX,height:bounds.maxZ-bounds.minZ,href:atlasReliefURL,preserveAspectRatio:'none','data-atlas-relief-image':''}));
   layer.append(make('image',{x:-120000,y:-130000,width:240000,height:180000,href:regionalReliefURL,preserveAspectRatio:'none',display:'none','data-atlas-regional-relief':''}));
   atlas.append(layer);
  }else if(biomeAt){const colors=new Map(),nx=64,nz=36,w=(bounds.maxX-bounds.minX)/nx,h=(bounds.maxZ-bounds.minZ)/nz;for(let iz=0;iz<nz;iz++)for(let ix=0;ix<nx;ix++){const x=bounds.minX+ix*w,z=bounds.minZ+iz*h,g=biomeAt(x+w/2,z+h/2),color=biomeColors[g?.biome];if(color)colors.set(color,(colors.get(color)||'')+'M'+x+' '+z+'h'+w+'v'+h+'h-'+w+'Z');}const layer=make('g',{'clip-path':'url(#air-atlas-land-clip)','data-atlas-biomes':''});const soft=make('filter',{id:'air-atlas-biome-soft',filterUnits:'objectBoundingBox',x:'-4%',y:'-4%',width:'108%',height:'108%','color-interpolation-filters':'sRGB'});soft.append(make('feGaussianBlur',{stdDeviation:10000}));defs.append(soft);const blend=make('g',{filter:'url(#air-atlas-biome-soft)'});for(const [color,d]of colors)blend.append(make('path',{d,fill:color,stroke:color,'stroke-width':1000,'stroke-linejoin':'round'}));layer.append(blend);atlas.append(layer);}
  atlas.append(make('polygon',{points:shore,fill:'none',stroke:'#c6c8a6','stroke-width':1.15,'data-map-stroke':'.38','stroke-linejoin':'round'}));for(const p of islandShores)atlas.append(make('polygon',{points:p,fill:'none',stroke:'#c6c8a6','stroke-width':1.15,'data-map-stroke':'.38','stroke-linejoin':'round'}));
 }
 if(localTerrainContours.length){const relief=make('g',{'data-atlas-summit-relief':'','aria-label':'Surveyed physical summit relief'});for(const q of localTerrainContours){const points=worldPoints(q.points);if(points)relief.append(make('polygon',{points,fill:q.color,'data-map-contour-metres':q.height,'stroke-linejoin':'round'}));}atlas.append(relief);}
 // Ocean classification takes priority over historical inland river lines.
 // The same physical country polygon clips schematic hydrography, including
 // rivers absorbed by the new southern sea inlet. No floating river overlay.
 const atlasHydro=make('g',{'data-map-atlas-hydro':''});if(shore)atlasHydro.setAttribute('clip-path','url(#air-atlas-land-clip)');atlas.append(atlasHydro);
 for(const river of rivers){const pts=river.points||river;if(!pts?.length)continue;const p=worldPoints(pts);if(p)atlasHydro.append(make('polyline',{points:p,fill:'none',stroke:'#5592a3','stroke-width':Math.max(60,(river.widthStart||600)),'data-map-river-width':Math.max(60,(river.widthStart||600)),'stroke-linecap':'round','stroke-linejoin':'round','data-map-river':''}));}
 for(const l of lakes)if(validPoint(l)&&l.rx>0&&l.rz>0)atlasHydro.append(make('ellipse',{cx:l.x,cy:l.z,rx:l.rx,ry:l.rz,fill:'#50879b','data-map-lake':l.id||'lake'}));
 // Sample the existing Coral Cove physical raised terrain, not a fictional
 // archipelago. Coarse visual shoreline cells have no collision consequences.
 const islandPoints=[];
 if(cove&&terrainSample&&biomeAt){let dry='';const step=30,span=Math.min(650,cove.span||650);for(let z=cove.z-span;z<cove.z+span;z+=step)for(let x=cove.x-span;x<cove.x+span;x+=step){const cx=x+step/2,cz=z+step/2,g=biomeAt(cx,cz),t=terrainSample(cx,cz);if(t&&g?.waterKind==='ocean'&&t.distance>=0){dry+='M'+x+' '+z+'h'+step+'v'+step+'h-'+step+'Z';islandPoints.push({x:cx,z:cz});}}if(dry)atlas.append(make('path',{d:dry,fill:'#859a72','data-map-physical-coastal-land':''}));}
 let islandSite=null;if(islandPoints.length){const centre=cove.islandCenter||cove,near=islandPoints.filter(p=>Math.hypot(p.x-centre.x,p.z-centre.z)<95);if(near.length){const nearest=near.reduce((a,b)=>Math.hypot(b.x-centre.x,b.z-centre.z)<Math.hypot(a.x-centre.x,a.z-centre.z)?b:a);islandSite={...nearest,id:'coral-rocky-island',name:'Coral Cove island',state:'physical-coast',regionType:'coast'};}}
 // Keep actual city geometry in the unified geographic group. The source
 // city SVG is retained only for compatibility, never simultaneously visible.
 const actualCapital=physicalTerrainWetMap(capitalTerrainSample);if(actualCapital.samples){const o=actualCapital.outer;physicalCapital.dataset.samples=String(actualCapital.samples);physicalCapital.append(make('rect',{x:-o,y:-o,width:o*2,height:o*2,fill:'#506e46','data-map-capital-ground':''}));const shade=make('g',{'data-map-physical-relief':''});for(const q of actualCapital.shades)shade.append(make('path',{d:q.d,fill:q.color}));physicalCapital.append(shade,make('path',{d:actualCapital.path,fill:'#132f40','data-map-sampled-water':''}));}
 let cityCount=0;const dynamicCity=[];function syncCity(){const nodes=cityMap?.children||[];for(let i=cityCount;i<nodes.length;i++){const n=nodes[i];if(n.localName==='line'||n.hasAttribute('data-map-city-rail')||n.hasAttribute('data-map-city-station')||actualCapital.samples&&(i===0&&n.localName==='rect'||(i===1||i===2)&&n.localName==='polygon'&&n.getAttribute('fill')==='#193f55'))continue;const copy=n.cloneNode(true);localCity.append(copy);if(cityCount>0)dynamicCity.push([n,copy]);}cityCount=nodes.length;for(const [n,copy]of dynamicCity)attrIfChanged(copy,'display',n.getAttribute('display')||'inline');}
 syncCity();
 for(const mesh of localWaterMeshes){const d=physicalWaterPath(mesh);if(d)waterLayer.append(make('path',{d,fill:'#34768d','data-physical-water':mesh.name||'river'}));}
 const roadRuns=[],highwayKeys=new Set(physicalRailRuns(countryRoads).map(run=>{const a=run[0],b=run.at(-1);return [run.length,a.x,a.z,b.x,b.z].join(':')}));function setLocalRoads(roads=[]){roadsLayer.replaceChildren();roadRuns.length=0;const seen=new Set();for(const run of physicalRailRuns([...roads,...countryRoads])){const a=run[0],b=run.at(-1),key=[run.length,a.x,a.z,b.x,b.z].join(':');if(seen.has(key))continue;seen.add(key);const isHighway=highwayKeys.has(key);let last=null;const pts=[];for(const p of run){if(!last||p===b||Math.hypot(p.x-last.x,p.z-last.z)>=6){pts.push(p);last=p;}}const attrs={points:worldPoints(pts),fill:'none','stroke-linejoin':'round','stroke-linecap':'round'};roadsLayer.append(make('polyline',{...attrs,stroke:'#25353b','stroke-width':1.8,'data-map-stroke':'1.6'}),make('polyline',{...attrs,stroke:isHighway?'#f5bc74':'#f5e0ad','stroke-width':isHighway?1.15:.9,'data-map-stroke':isHighway?'1.15':'.9','data-map-physical-road':roadRuns.length,...(isHighway?{'data-map-physical-highway':''}:{})}));roadRuns.push(run);}}
 setLocalRoads(localRoads);
 let railStations=[],runs=[],stationNodes=[];
 function setLocalRails(rails=[],stations=localRailStations){railLayer.replaceChildren();stationLayer.replaceChildren();runs=physicalRailRuns([...cityRail.paths,...rails]);railStations=uniqueStations([...cityRail.stations,...stations]);for(const [i,path]of runs.entries()){const attrs={points:worldPoints(path),fill:'none','stroke-linecap':'round','stroke-linejoin':'round'};railLayer.append(make('polyline',{...attrs,stroke:'#17353f','stroke-width':2.0,'data-map-stroke':'2.0'}),make('polyline',{...attrs,stroke:i<cityRail.paths.length?'#d4eaff':'#93eef0','stroke-width':1.4,'data-map-stroke':'1.15','data-metro-dash':i<cityRail.paths.length?'true':'false','data-physical-rail-run':i}));}stationNodes=railStations.map(s=>{const n=make('circle',{r:1.9,fill:'#f4fff7',stroke:'#1b4650','stroke-width':.6,'data-map-rail-station':s.id||s.name||'station'});n.append(make('title',{},s.name||'Physical station'));stationLayer.append(n);return n;});}
 setLocalRails(localRails);
 for(const [i,run] of physicalRailRuns(localRunways).entries()){const attrs={points:worldPoints(run),fill:'none','stroke-linecap':'butt','stroke-linejoin':'round'};runwayLayer.append(make('polyline',{...attrs,stroke:'#42555d','data-map-stroke':'2.8','stroke-width':2.8}),make('polyline',{...attrs,stroke:'#f1f0de','data-map-stroke':'1.2','stroke-width':1.2,'data-map-physical-runway':i}));}
 for(const deck of localFacilityDecks){const points=worldPoints(deck);if(points)facilityDeckLayer.append(make('polygon',{points,fill:'#9ba0a3',stroke:'#50666d','stroke-width':.3,'data-map-stroke':'.3','data-map-facility-deck':''}));}
 for(const path of physicalRailRuns(localWalks))walkLayer.append(make('polyline',{points:worldPoints(path),fill:'none',stroke:'#c7bd99','stroke-width':2,'stroke-dasharray':'3 3'}));
 const globalSites=destinations.filter(validPoint).map(s=>({...s,planned:s.state!=='existing-capital'&&s.state!=='local-hamlet'})),builtSites=localSites.filter(validPoint).map(s=>({...s,planned:false})),allSites=uniqueStations([...builtSites,...globalSites,...airportSurveys.filter(s=>validPoint(s)&&!builtSites.some(b=>b.builtAirport&&Math.hypot(s.x-b.x,s.z-b.z)<3000)).map(s=>({...s,planned:true,airportSurvey:true})),...(islandSite?[islandSite]:[])]);
 const siteOrder=allSites.map((s,i)=>({s,i})).sort((a,b)=>labelPriority(b.s)-labelPriority(a.s));
 const siteNodes=allSites.map(s=>{const n=make('circle',{r:s.id==='capital'?3.7:s.majorBuiltSite&&!s.planned?2.5:majorSites.has(s.id)?1.9:1.35,fill:s.planned?'#263d3d':siteColors[s.regionType]||'#e5d9c0',stroke:s.builtAirport?'#f1f0de':s.airportSurvey?'#ffa89a':s.planned?'#f0e0be':'#17353f','stroke-width':.7,'stroke-dasharray':s.planned?'1.2 1':'none','data-map-site':s.id||s.name||'site','data-planned':String(!!s.planned),...(s.airportSurvey?{'data-map-airport-survey':''}:s.builtAirport?{'data-map-built-airport':''}:s.majorBuiltSite&&!s.planned?{'data-map-major-built-site':''}:{})});n.append(make('title',{},(s.name||'Regional site')+(s.airportSurvey?' · survey only, not built':s.planned?' · planned geography':s.transportStatus?' · '+s.transportStatus:' · surveyed site')));siteLayer.append(n);return n;});
 const line=make('line',{stroke:'#f8ad6e','stroke-width':1.2,'stroke-dasharray':'3 3',opacity:.85,display:'none','data-regional-guide':''}),target=make('circle',{r:3.5,fill:'none',stroke:'#f8ad6e','stroke-width':1.3,display:'none','data-regional-destination':''}),player=make('g',{'data-regional-player':''});player.append(make('path',{d:'M0 -5L3.8 4L0 2.3L-3.8 4Z',fill:'#ff7636',stroke:'#fff2da','stroke-width':1,'stroke-linejoin':'round'}));
 screen.append(siteLayer,stationLayer,labelLayer,line,target,player);
 const north=make('text',{x:188,y:14,fill:'#e3ede6','font-size':8,'font-family':'sans-serif','text-anchor':'middle','font-weight':700},'N'),scaleBar=make('path',{fill:'none',stroke:'#c5d0c7','stroke-width':1}),scaleLabel=make('text',{x:31,y:190,fill:'#e3ede6','font-size':7,'font-family':'sans-serif','text-anchor':'middle'},'');screen.append(north,scaleBar,scaleLabel);
 plot.prepend(svg);
 const savedDisplays=new Map();function hide(el){if(!el)return;if(!savedDisplays.has(el))savedDisplays.set(el,el.style.display);styleIfChanged(el,'display','none');}
 hide(cityMap);hide(marker);
 let showFuture=false,disposed=false,isMenu=false,lastState=capital,lastDestination=null,lastView='',lastSpan=-1,mapMode='country',drag=new Map(),lastPinch=null;
 function labels(project,candidates,wide){candidates.sort((a,b)=>labelPriority(b)-labelPriority(a)||String(a.name).localeCompare(String(b.name)));const signature=wide+':'+candidates.map(c=>c.name+':'+c.p.x.toFixed(1)+':'+c.p.y.toFixed(1)).join('|');if(labelLayer.dataset.signature===signature)return;labelLayer.dataset.signature=signature;labelLayer.replaceChildren();const used=[[2,173,58,197],[178,1,198,21]],names=new Set();for(const c of candidates){const p=c.p;if(!insideView(p,7))continue;const name=(c.name||'').replace(/\s*\(.*\)$/,'');if(!name||names.has(name))continue;const caption=wide?(atlasNames[c.id]||name):name,max=wide?23:23,text=caption.length>max?caption.slice(0,max-1)+'…':caption,font=c.id==='capital'?6.6:wide?(majorSites.has(c.id)||c.majorBuiltSite?5.7:4.8):5.5,w=text.length*font*.56+1.5,h=font+2;const choices=[[p.x+3,p.y-3],[p.x-w-3,p.y-3],[p.x+3,p.y+h],[p.x-w-3,p.y+h],[p.x-w/2,p.y-5],[p.x-w/2,p.y+h+2]];let selected=null;for(const [x,y]of choices){const box=[x-1,y-h,x+w,y+1];if(box[0]<2||box[2]>198||box[1]<2||box[3]>197||used.some(b=>!(b[2]+.8<box[0]||box[2]+.8<b[0]||b[3]+.8<box[1]||box[3]+.8<b[1])))continue;selected={x,y,box};break;}if(!selected)continue;const{x,y,box}=selected;used.push(box);names.add(name);const node=make('text',{x,y,fill:c.planned?'#f7eed3':'#f6f7e9','font-size':font,'font-family':'sans-serif','font-weight':c.id==='capital'||majorSites.has(c.id)?700:500,'paint-order':'stroke','stroke':'#233d39','stroke-width':1.2,'stroke-linejoin':'round','data-map-label':name,'aria-label':name},text);labelLayer.append(node);if(used.length>=20)break;}}
 function paint(state,destination,menu){
  const v=camera.snapshot(),key=[v.x.toFixed(2),v.z.toFixed(2),v.span.toFixed(2),menu,showFuture].join(':');const changed=key!==lastView;lastView=key;
  if(changed){attrIfChanged(world,'transform',`translate(100 100) scale(${v.scale}) translate(${-v.x} ${-v.z})`);attrIfChanged(futureLayer,'display',menu&&showFuture&&v.span>80000?'inline':'none');if(lastSpan!==v.span){lastSpan=v.span;for(const n of world.querySelectorAll('[data-map-stroke]'))attrIfChanged(n,'stroke-width',Number(n.dataset.mapStroke)/v.scale);for(const n of futureLayer.querySelectorAll('[data-map-planned-dash]'))attrIfChanged(n,'stroke-dasharray',n.dataset.mapPlannedDash.split(' ').map(x=>Number(x)/v.scale).join(' '));for(const n of world.querySelectorAll('[data-metro-dash="true"]'))attrIfChanged(n,'stroke-dasharray',2/v.scale+' '+1.4/v.scale);for(const n of atlas.querySelectorAll('[data-map-river-width]'))attrIfChanged(n,'stroke-width',Math.max(Number(n.dataset.mapRiverWidth),.8/v.scale));const biomes=atlas.querySelector('[data-atlas-biomes]');if(biomes)attrIfChanged(biomes,'display',biomes.hasAttribute('data-atlas-relief')||v.span>200000?'inline':'none');const regionalRelief=atlas.querySelector('[data-atlas-regional-relief]');if(regionalRelief)attrIfChanged(regionalRelief,'display',v.span<260000?'inline':'none');if(actualCapital.samples)attrIfChanged(physicalCapital,'display',v.span<16000?'inline':'none');}const cityVisible=v.span<18000&&Math.abs(v.x)<v.span/2+1200&&Math.abs(v.z)<v.span/2+1200;attrIfChanged(localCity,'display',cityVisible?'inline':'none');attrIfChanged(waterLayer,'display',cityVisible?'inline':'none');attrIfChanged(walkLayer,'display',v.span<12000?'inline':'none');if(localFacilityDecks.length)attrIfChanged(facilityDeckLayer,'display',v.span<12000?'inline':'none');
   mapMode=v.span<2500?'neighbourhood':v.span<150000?'region':'country';svg.dataset.mapScale=mapMode;svg.dataset.mapSpan=String(v.span);
   // A local navigation crop must never masquerade as the country overview.
   const viewMode=!menu?'follow':Math.abs(v.span-camera.maxSpan)<.01?'full-country':v.span<2500?'nearby-detail':'regional-detail',title=viewMode==='follow'?'Nearby navigation':viewMode==='full-country'?'Country overview':viewMode==='nearby-detail'?'Nearby detail':'Regional detail';
   attrIfChanged(svg,'data-map-view',viewMode);attrIfChanged(svg,'aria-label',title);
   if(panel){attrIfChanged(panel,'data-map-view',viewMode);attrIfChanged(panel,'aria-label',title);}
   if(mapHeading)textIfChanged(mapHeading,title);

   const u=niceMapScale(45/v.scale),width=u*v.scale;attrIfChanged(scaleBar,'d',`M${31-width/2} 177v4h${width}v-4`);scaleLabel.textContent=formatMapDistance(u);
   const candidates=[],cluster=[];for(const {s,i} of siteOrder){const p=camera.project(s),active=insideView(p,3)&&(s.airportSurvey?menu&&showFuture&&v.span<340000:s.planned?v.span>80000:v.span<180000||s.id==='capital'||s.majorBuiltSite||s===islandSite)&&(!(v.span>180000)||!cluster.some(q=>Math.hypot(q.x-p.x,q.y-p.y)<4));const n=siteNodes[i];attrIfChanged(n,'display',active?'inline':'none');if(active){cluster.push(p);attrIfChanged(n,'cx',p.x);attrIfChanged(n,'cy',p.y);if(menu)candidates.push({name:s.name,id:s.id,regionType:s.regionType,p,planned:s.planned,majorBuiltSite:s.majorBuiltSite});}}
   for(let i=0;i<railStations.length;i++){const s=railStations[i],p=camera.project(s),n=stationNodes[i];const visible=insideView(p,1);attrIfChanged(n,'display',visible&&v.span<180000?'inline':'none');if(visible){attrIfChanged(n,'cx',p.x);attrIfChanged(n,'cy',p.y);if(menu&&v.span<35000&&insideView(p,4))candidates.unshift({name:s.name,id:s.id,station:true,p});}}
   if(menu||labelLayer.children.length)labels(camera.project,candidates,v.span>180000);
  }
  syncCity();
  for(const b of plot.querySelectorAll('.flight-map-pad')){if(!savedDisplays.has(b))savedDisplays.set(b,b.style.display);const p=camera.project(padPositions.get(b.dataset.pad)),active=v.span<3500&&insideView(p,6);styleIfChanged(b,'display',active?'grid':'none');if(active){styleIfChanged(b,'left',(p.x/SIZE*100)+'%');styleIfChanged(b,'top',(p.y/SIZE*100)+'%');}}
  const p=camera.project(state),d=camera.project(destination),seen=insideView(p,1);attrIfChanged(player,'display',seen?'inline':'none');if(p)attrIfChanged(player,'transform',`translate(${p.x.toFixed(2)} ${p.y.toFixed(2)}) rotate(${(-((Number.isFinite(state.yaw)?state.yaw:0)*180/Math.PI)).toFixed(2)})`);
  if(seen&&d){const dx=d.x-p.x,dy=d.y-p.y,fit=Math.min(1,Math.abs(dx)>1e-8?(dx>0?SIZE-5-p.x:5-p.x)/dx:1,Math.abs(dy)>1e-8?(dy>0?SIZE-5-p.y:5-p.y)/dy:1);attrIfChanged(line,'display','inline');for(const [k,n]of Object.entries({x1:p.x,y1:p.y,x2:p.x+dx*Math.max(0,fit),y2:p.y+dy*Math.max(0,fit)}))attrIfChanged(line,k,n);attrIfChanged(target,'display',insideView(d,4)?'inline':'none');attrIfChanged(target,'cx',d.x);attrIfChanged(target,'cy',d.y);}else{attrIfChanged(line,'display','none');attrIfChanged(target,'display','none');}
 }
 function update(state,destination,menu=false){if(disposed||!validPoint(state))return false;lastState=state;lastDestination=destination;const nextMenu=menu===true||menu==='interactive';
  // Every new menu session opens the approved full-country geography. Manual
  // pan/zoom still persists for the whole *open* session, while the small
  // circular HUD follows the player's actual coordinates.
  if(nextMenu&&!isMenu)interactive.fit();isMenu=nextMenu;
  if(isMenu){const v=interactive.snapshot();camera.set(v.x,v.z,v.span);}else camera.set(state.x,state.z,LOCAL_VIEW_METRES);paint(state,destination,isMenu);return true;}
 function refresh(){if(!isMenu)return;const v=interactive.snapshot();camera.set(v.x,v.z,v.span);paint(lastState,lastDestination,true);}
 function zoom(f,x=100,y=100){if(!isMenu)return;interactive.zoom(f,x,y);refresh();}
 function setSpan(span){if(!isMenu||!Number.isFinite(span))return;const v=interactive.snapshot();interactive.set(v.x,v.z,span);refresh();}
 function fit(){interactive.fit();refresh();}
 function locate(){interactive.set(lastState.x,lastState.z,1300);refresh();}
 function pan(dx,dy){if(!isMenu)return;interactive.pan(dx,dy);refresh();}
 const listeners=[];function on(el,event,fn,opts){el.addEventListener(event,fn,opts);listeners.push(()=>el.removeEventListener(event,fn,opts));}
 function pointer(e){const r=plot.getBoundingClientRect(),w=Math.min(r.width,r.height);if(!(w>0)||!Number.isFinite(e.clientX)||!Number.isFinite(e.clientY))return{x:SIZE/2,y:SIZE/2};return{x:(e.clientX-r.left-(r.width-w)/2)*SIZE/w,y:(e.clientY-r.top-(r.height-w)/2)*SIZE/w};}
 on(plot,'wheel',e=>{if(!isMenu)return;e.preventDefault();e.stopPropagation();const p=pointer(e);zoom(Math.exp(clamp(-e.deltaY*.002,-.8,.8)),p.x,p.y);},{passive:false});
 on(plot,'pointerdown',e=>{if(!isMenu||e.target.closest?.('.flight-map-pad')||e.button>0)return;e.preventDefault();drag.set(e.pointerId,pointer(e));plot.setPointerCapture?.(e.pointerId);if(drag.size===2){const [a,b]=drag.values();lastPinch={distance:Math.hypot(a.x-b.x,a.y-b.y),x:(a.x+b.x)/2,y:(a.y+b.y)/2};}});
 on(plot,'pointermove',e=>{if(!isMenu||!drag.has(e.pointerId))return;const p=pointer(e),old=drag.get(e.pointerId);drag.set(e.pointerId,p);if(drag.size===1)pan(p.x-old.x,p.y-old.y);else if(drag.size===2){const [a,b]=drag.values(),n={distance:Math.max(.1,Math.hypot(a.x-b.x,a.y-b.y)),x:(a.x+b.x)/2,y:(a.y+b.y)/2};if(lastPinch){pan(n.x-lastPinch.x,n.y-lastPinch.y);zoom(n.distance/Math.max(.1,lastPinch.distance),n.x,n.y);}lastPinch=n;}});
 for(const type of ['pointerup','pointercancel','lostpointercapture'])on(plot,type,e=>{drag.delete(e.pointerId);lastPinch=null;});
 on(plot,'keydown',e=>{if(!isMenu||e.target.closest?.('.flight-map-pad'))return;const move={ArrowLeft:[35,0],ArrowRight:[-35,0],ArrowUp:[0,35],ArrowDown:[0,-35]}[e.key];if(move){e.preventDefault();e.stopPropagation();pan(...move);}else if(['+','=','-','_','Home','End'].includes(e.key)){e.preventDefault();e.stopPropagation();if(e.key==='Home')fit();else if(e.key==='End')locate();else zoom(['+','='].includes(e.key)?2:.5);}});
 return{svg,update,setFutureVisible(value){showFuture=!!value;refresh()},get futureVisible(){return showFuture},setLocalRoads,setLocalRails,zoom,setSpan,fit,locate,pan,get viewport(){return camera.snapshot()},get maxSpan(){return camera.maxSpan},get minSpan(){return camera.minSpan},get mapMode(){return mapMode},get regional(){return true},dispose(){if(disposed)return;disposed=true;for(const remove of listeners)remove();for(const [el,display]of savedDisplays)el.style.display=display;svg.remove();}};
}
