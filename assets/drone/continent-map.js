import {attrIfChanged,removeAttrIfPresent,styleIfChanged} from './hud-dom.js';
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
// Existing district selections stay in the same HUD and remain functional when
// city map returns; no world/page switch. Geography is injected by caller to
// keep this module independent of procedural terrain and graph generation.
export function createContinentMap({plot,cityMap,marker,bounds,coast=[],rivers=[],destinations=[],cityBounds,capital={x:0,z:0},localRoads=[],localRails=[],localRailStations=[],localWaterMeshes=[],localSites=[],localWalks=[],localRange=3000,countryRoads=[],localCorridorNear=()=>false}){
  if(!plot||!cityBounds)throw new TypeError('A map plot and city bounds are required');
  const document=plot.ownerDocument,projection=continentMapProjection(bounds),cityRail=cityRailData(cityMap);
  const make=(tag,attrs={},text)=>{const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(text!==undefined)n.textContent=text;return n;};
  const svg=make('svg',{viewBox:`0 0 ${SIZE} ${SIZE}`,role:'img','aria-label':'Continental world map','data-continent-map':'',preserveAspectRatio:'xMidYMid meet'});
  Object.assign(svg.style,{position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none',display:'none'});
  const continentalLayer=make('g',{'data-continent-overview':''}),networkLayer=make('g',{'data-rail-network-overview':'',display:'none'}),localLayer=make('g',{'data-regional-local':'',display:'none'});
  continentalLayer.append(make('rect',{width:SIZE,height:SIZE,fill:'#102a38'}));networkLayer.append(make('rect',{width:SIZE,height:SIZE,fill:'#28443a'}));svg.append(continentalLayer,networkLayer,localLayer);
  const title=make('title',{},'Continent · current position, capital and selected destination');svg.append(title);
  const points=pts=>pts.map(projection.project).filter(Boolean).map(p=>`${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ');
  const shore=points(coast);
  if(shore)continentalLayer.append(make('polygon',{points:shore,fill:'#365d50',stroke:'#7c9b86','stroke-width':1.4,'stroke-linejoin':'round'}));
  for(const river of rivers){const p=points(Array.isArray(river)?river:river.points||[]);if(p)continentalLayer.append(make('polyline',{points:p,fill:'none',stroke:'#65b3c1','stroke-width':1.8,'stroke-linecap':'round','stroke-linejoin':'round'}));}
  for(const path of countryRoads){const p=points((path||[]).map(asPoint));if(p)continentalLayer.append(make('polyline',{points:p,fill:'none',stroke:'#f5d49b','stroke-width':1.1,'stroke-linecap':'round','data-overview-physical-road':''}));}
  // Regional destination dots are discovery markers, not representations of
  // completed buildings. Do not draw unbuilt roads or rail as real infrastructure.
  for(const d of destinations){const p=projection.project(d);if(!p||d.x===capital.x&&d.z===capital.z)continue;const dot=make('circle',{cx:p.x,cy:p.y,r:2.2,fill:'#c8c1a2',opacity:.7});dot.append(make('title',{},d.name||'Geographic destination'));continentalLayer.append(dot);}
  const cp=projection.project(capital);
  if(cp){const cap=make('g',{'data-capital':'',transform:`translate(${cp.x} ${cp.y})`});cap.append(make('circle',{r:6.2,fill:'#172330',stroke:'#f9dfa3','stroke-width':1.2}),make('path',{d:'M-3 1L0 -3L3 1L3 3H-3Z',fill:'#f9dfa3'}),make('title',{},'Capital · existing portfolio city'));continentalLayer.append(cap);}
  // Country and fitted built-network views share the same measured
  // runs. At country scale the urban region is genuinely tiny; the fitted
  // view makes that built footprint legible without fictional links.
  const countryRailLayer=make('g',{'data-overview-physical-rails':''}),networkRailLayer=make('g',{'data-network-physical-rails':''});
  continentalLayer.append(countryRailLayer);networkLayer.append(networkRailLayer);
  let networkProjection=null,railNear=()=>false,railStations=[];
  const projectedPoints=(pts,p)=>{const out=[];let last=null;for(const q of pts){const v=p.project(q);if(!v)continue;const k=v.x.toFixed(6)+','+v.y.toFixed(6);if(k!==last){out.push(k);last=k;}}return out.join(' ');};
  function overviewRails(layer,p,rails,stations,network=false){
   layer.replaceChildren();
   rails.forEach((path,i)=>{const pts=projectedPoints(path,p);if(!pts.includes(' '))return;
    layer.append(make('polyline',{points:pts,fill:'none',stroke:'#102733','stroke-width':network?2.6:2.0,'stroke-linecap':'round','stroke-linejoin':'round'}),make('polyline',{points:pts,fill:'none',stroke:'#8de8ef','stroke-width':network?1.25:.9,'stroke-linecap':'round','stroke-linejoin':'round','data-physical-rail-run':i}));
   });
   for(const s of stations){const q=p.project(s);if(!q)continue;const dot=make('circle',{cx:q.x,cy:q.y,r:network?1.7:1.1,fill:'#f4fff7',stroke:'#163b48','stroke-width':.55,'data-map-rail-station':s.id||s.name||'station'});dot.append(make('title',{},s.name||'Physical rail station'));layer.append(dot);}
  }
  // Local layer pans in world metres around the same player. Clone the actual
  // original city cartographic geometry (not its dynamic guide line). Connector
  // lines are supplied from the physical road sections, never atlas plans.
  localLayer.append(make('rect',{width:SIZE,height:SIZE,fill:'#28443a'}));
  const localWorld=make('g',{'data-local-world':''});localLayer.append(localWorld);
  const localCity=make('g',{'data-local-city-footprint':''});
  for(const child of Array.from(cityMap?.children||[]))if(child.localName!=='line'&&!child.hasAttribute('data-map-city-rail')&&!child.hasAttribute('data-map-city-station'))localCity.append(child.cloneNode(true));
  if(!localCity.children.length)localCity.append(make('rect',{x:cityBounds.minX,y:cityBounds.minZ??cityBounds.far,width:cityBounds.maxX-cityBounds.minX,height:(cityBounds.maxZ??cityBounds.near)-(cityBounds.minZ??cityBounds.far),fill:'#365d50',stroke:'#8eac99','stroke-width':3}));
  localWorld.append(localCity);
  const waterLayer=make('g',{'data-local-physical-water':''});
  for(const mesh of localWaterMeshes){const d=physicalWaterPath(mesh);if(d)waterLayer.append(make('path',{d,fill:'#65b3c1','data-physical-water':mesh.name||'river'}));}
  localWorld.append(waterLayer);
  const roadsLayer=make('g',{'data-local-physical-roads':''});localWorld.append(roadsLayer);
  function setLocalRoads(roads=[]){
    roadsLayer.replaceChildren();
    for(const path of roads){
      const pts=(Array.isArray(path)?path:path?.sections||path?.points||[]).map(asPoint).filter(validPoint);
      if(pts.length<2)continue;let last=null;const reduced=[];
      for(let i=0;i<pts.length;i++){const p=pts[i];if(!last||i===pts.length-1||Math.hypot(p.x-last.x,p.z-last.z)>=6){reduced.push(p);last=p;}}
      const pointString=reduced.map(p=>p.x.toFixed(2)+','+p.z.toFixed(2)).join(' ');
      const attrs={points:pointString,fill:'none','stroke-linejoin':'round','stroke-linecap':'round'};
      roadsLayer.append(make('polyline',{...attrs,stroke:'#102733','stroke-width':14}),make('polyline',{...attrs,stroke:'#d7c39f','stroke-width':8}));
    }
  }
  setLocalRoads(localRoads);
  const railLayer=make('g',{'data-local-physical-rails':''});localWorld.append(railLayer);
  function setLocalRails(rails=[],stations=localRailStations){
   railLayer.replaceChildren();const runs=physicalRailRuns([...cityRail.paths,...rails]);railStations=uniqueStations([...cityRail.stations,...stations]);
   railNear=createRailMapProximity(runs);const box=railMapBounds(runs,railStations,cityBounds);networkProjection={...continentMapProjection(box),bounds:box};
   for(const [i,path] of runs.entries()){const points=path.map(p=>p.x.toFixed(2)+','+p.z.toFixed(2)).join(' ');railLayer.append(make('polyline',{points,fill:'none',stroke:'#163b48','stroke-width':6,'stroke-linecap':'round'}),make('polyline',{points,fill:'none',stroke:'#86dfed','stroke-width':2.8,'stroke-dasharray':'4 2','stroke-linecap':'round','data-physical-rail-run':i}));}
   for(const s of railStations){const dot=make('circle',{cx:s.x,cy:s.z,r:4.2,fill:'#f4fff7',stroke:'#163b48','stroke-width':1.2,'data-map-rail-station':s.id||s.name||'station'});dot.append(make('title',{},s.name||'Physical rail station'));railLayer.append(dot);}
   overviewRails(countryRailLayer,projection,runs,railStations);overviewRails(networkRailLayer,networkProjection,runs,railStations,true);const cap=networkProjection.project(capital);networkRailLayer.append(make('circle',{cx:cap.x,cy:cap.y,r:4,stroke:'#f9dfa3','stroke-width':.8,fill:'none','data-rail-capital':''}));
  }
  setLocalRails(localRails);
  for(const route of localWalks){const pts=(route||[]).map(asPoint).filter(validPoint);if(pts.length<2)continue;localWorld.append(make('polyline',{points:pts.map(p=>p.x.toFixed(2)+','+p.z.toFixed(2)).join(' '),fill:'none',stroke:'#c0a989','stroke-width':3,'stroke-linecap':'round','stroke-linejoin':'round'}));}
  const line=make('line',{'data-regional-guide':'',stroke:'#f7c67d','stroke-width':1.5,'stroke-dasharray':'4 3',opacity:.9,display:'none'}),target=make('circle',{'data-regional-destination':'',r:5,fill:'none',stroke:'#ffb26c','stroke-width':2,display:'none'});
  svg.append(line,target);
  const player=make('g',{'data-regional-player':'',transform:'translate(100 100)'});
  player.append(make('path',{d:'M0 -9L6.5 7L0 4L-6.5 7Z',fill:'#ff7636',stroke:'#fff2da','stroke-width':1.5,'stroke-linejoin':'round'}));svg.append(player);
  svg.append(make('text',{x:100,y:21,fill:'#e3ede6','font-size':12,'font-family':'sans-serif','text-anchor':'middle','font-weight':700},'N'));
  const scale=500000*projection.scale,scaleX=100-scale/2;
  const scaleBar=make('path',{d:`M${scaleX} 163v5h${scale}v-5`,fill:'none',stroke:'#c5d0c7','stroke-width':1.2}),scaleLabel=make('text',{x:100,y:181,fill:'#d9e2d8','font-size':11,'font-family':'sans-serif','text-anchor':'middle'},'500 km');
  svg.append(scaleBar,scaleLabel);
  plot.prepend(svg);
  let regional=false,disposed=false,mapMode='city';
  const hidden=new Map();
  function hideCity(){for(const el of hidden.keys())if(!el.isConnected)hidden.delete(el);for(const el of [cityMap,marker,...plot.querySelectorAll('.flight-map-pad')])if(el&&!hidden.has(el)){hidden.set(el,el.style.display);el.style.display='none';}}
  function restoreCity(){for(const [el,display] of hidden)el.style.display=display;hidden.clear();}
  function update(state,destination,overview=false){
    if(disposed||!validPoint(state))return false;
    const inside=inCityMapBounds(state,cityBounds),requested=typeof overview==='string'?overview:overview?'continent':'auto';
    const active=!inside||requested==='continent'||requested==='rail';
    if(active){hideCity();styleIfChanged(svg,'display','block');}
    else if(regional){restoreCity();styleIfChanged(svg,'display','none');}
    regional=active;
    if(!active){mapMode='city';return false;}
    const local=requested!=='continent'&&requested!=='rail'&&(Math.hypot(state.x-capital.x,state.z-capital.z)<=localRange||localSites.some(p=>Math.hypot(state.x-p.x,state.z-p.z)<=localRange)||railStations.some(p=>Math.hypot(state.x-p.x,state.z-p.z)<=220)||localCorridorNear(state)||railNear(state));
    const mode=requested==='rail'?'rail':local?'local':'continent';
    let p,d,targetInView=true;
    if(mode!==mapMode){
      continentalLayer.setAttribute('display',mode==='continent'?'inline':'none');networkLayer.setAttribute('display',mode==='rail'?'inline':'none');localLayer.setAttribute('display',local?'inline':'none');
      const m=local?SIZE/LOCAL_VIEW_METRES:mode==='rail'?networkProjection.scale:projection.scale;
      const unit=local?100:mode==='rail'?niceMapScale(42/m):500000,barLength=unit*m;
      scaleBar.setAttribute('d','M'+(100-barLength/2)+' 163v5h'+barLength+'v-5');scaleLabel.textContent=formatMapDistance(unit);
      svg.setAttribute('aria-label',local?'Local regional navigation map':mode==='rail'?'Built railway network map':'Continental world map');svg.dataset.mapScale=mode;mapMode=mode;
    }
    if(local){
      const m=SIZE/LOCAL_VIEW_METRES;attrIfChanged(localWorld,'transform',`translate(100 100) scale(${m}) translate(${-state.x} ${-state.z})`);
      p={x:100,y:100};
      if(validPoint(destination)){const dx=(destination.x-state.x)*m,dy=(destination.z-state.z)*m,len=Math.hypot(dx,dy),k=Math.min(1,81/Math.max(.001,len));d={x:100+dx*k,y:100+dy*k};targetInView=len<=81;}
    }else{const proj=mode==='rail'?networkProjection:projection;p=proj.project(state);d=projection.project(destination);if(mode==='rail')d=validPoint(destination)&&inCityMapBounds(destination,networkProjection.bounds)?proj.project(destination):null;}

    const inNetwork=mode!=='rail'||inCityMapBounds(state,networkProjection.bounds);attrIfChanged(player,'data-map-outside',inNetwork?'false':'true');if(inNetwork)removeAttrIfPresent(player,'display');else attrIfChanged(player,'display','none');
    const degrees=-((Number.isFinite(state.yaw)?state.yaw:0)*180/Math.PI);
    attrIfChanged(player,'transform',`translate(${p.x.toFixed(2)} ${p.y.toFixed(2)}) rotate(${degrees.toFixed(2)})`);
    if(d&&inNetwork){removeAttrIfPresent(line,'display');if(targetInView)removeAttrIfPresent(target,'display');else attrIfChanged(target,'display','none');for(const [k,v] of Object.entries({x1:p.x,y1:p.y,x2:d.x,y2:d.y}))attrIfChanged(line,k,v);attrIfChanged(target,'cx',d.x);attrIfChanged(target,'cy',d.y);}
    else{attrIfChanged(line,'display','none');attrIfChanged(target,'display','none');}
    return true;
  }
  return{svg,update,setLocalRoads,setLocalRails,get regional(){return regional;},get mapMode(){return mapMode;},get playerOutsideRailNetwork(){return player.getAttribute('data-map-outside')==='true';},dispose(){if(disposed)return;disposed=true;restoreCity();svg.remove();regional=false;}};
}
