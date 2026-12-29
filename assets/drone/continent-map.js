// One HUD, two map scales: the authored city remains untouched, while the same
// player position is projected onto the continental reference when outside it.
// Geographic inputs use fictional world metres, not latitude/longitude.
const NS='http://www.w3.org/2000/svg',SIZE=200,PAD=15;
const validPoint=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.z);
const asPoint=p=>Array.isArray(p)?{x:p[0],z:p[1]}:p;
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
export function formatMapDistance(m){
  if(!Number.isFinite(m))return '—';
  m=Math.max(0,m);return m<1000?`${Math.round(m)} m`:m<100000?`${(m/1000).toFixed(1)} km`:`${Math.round(m/1000)} km`;
}
export function continentMapProjection(bounds,{size=SIZE,padding=PAD}={}){
  const w=bounds?.maxX-bounds?.minX,h=bounds?.maxZ-bounds?.minZ;
  if(!(w>0&&h>0&&size>padding*2))throw new TypeError('Invalid continent map bounds');
  const scale=(size-padding*2)/Math.max(w,h),ox=(size-w*scale)/2,oz=(size-h*scale)/2;
  return {scale,project(point){const p=asPoint(point);if(!validPoint(p))return null;
    return {x:ox+(clamp(p.x,bounds.minX,bounds.maxX)-bounds.minX)*scale,
      y:oz+(clamp(p.z,bounds.minZ,bounds.maxZ)-bounds.minZ)*scale};}};
}
export function inCityMapBounds(state,bounds){
  return validPoint(state)&&state.x>=bounds.minX&&state.x<=bounds.maxX&&
    state.z>=(bounds.minZ??bounds.far)&&state.z<=(bounds.maxZ??bounds.near);
}
// Existing district selections stay in the same HUD and remain functional when
// city map returns; no world/page switch. Geography is injected by caller to
// keep this module independent of procedural terrain and graph generation.
export function createContinentMap({plot,cityMap,marker,bounds,coast=[],rivers=[],destinations=[],cityBounds,capital={x:0,z:0}}){
  if(!plot||!cityBounds)throw new TypeError('A map plot and city bounds are required');
  const document=plot.ownerDocument,projection=continentMapProjection(bounds);
  const make=(tag,attrs={},text)=>{const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(text!==undefined)n.textContent=text;return n;};
  const svg=make('svg',{viewBox:`0 0 ${SIZE} ${SIZE}`,role:'img','aria-label':'Continental world map','data-continent-map':'',preserveAspectRatio:'xMidYMid meet'});
  Object.assign(svg.style,{position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none',display:'none'});
  svg.append(make('rect',{width:SIZE,height:SIZE,fill:'#102a38'}));
  const title=make('title',{},'Continent · current position, capital and selected destination');svg.append(title);
  const points=pts=>pts.map(projection.project).filter(Boolean).map(p=>`${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ');
  const shore=points(coast);
  if(shore)svg.append(make('polygon',{points:shore,fill:'#365d50',stroke:'#7c9b86','stroke-width':1.4,'stroke-linejoin':'round'}));
  for(const river of rivers){const p=points(Array.isArray(river)?river:river.points||[]);if(p)svg.append(make('polyline',{points:p,fill:'none',stroke:'#65b3c1','stroke-width':1.8,'stroke-linecap':'round','stroke-linejoin':'round'}));}
  // Regional destination dots are discovery markers, not representations of
  // completed buildings. Do not draw unbuilt roads or rail as real infrastructure.
  for(const d of destinations){const p=projection.project(d);if(!p||d.x===capital.x&&d.z===capital.z)continue;const dot=make('circle',{cx:p.x,cy:p.y,r:2.2,fill:'#c8c1a2',opacity:.7});dot.append(make('title',{},d.name||'Geographic destination'));svg.append(dot);}
  const cp=projection.project(capital);
  if(cp){const cap=make('g',{'data-capital':'',transform:`translate(${cp.x} ${cp.y})`});cap.append(make('circle',{r:6.2,fill:'#172330',stroke:'#f9dfa3','stroke-width':1.2}),make('path',{d:'M-3 1L0 -3L3 1L3 3H-3Z',fill:'#f9dfa3'}),make('title',{},'Capital · existing portfolio city'));svg.append(cap);}
  const line=make('line',{'data-regional-guide':'',stroke:'#f7c67d','stroke-width':1.5,'stroke-dasharray':'4 3',opacity:.9,display:'none'}),target=make('circle',{'data-regional-destination':'',r:5,fill:'none',stroke:'#ffb26c','stroke-width':2,display:'none'});
  svg.append(line,target);
  const player=make('g',{'data-regional-player':'',transform:'translate(100 100)'});
  player.append(make('path',{d:'M0 -9L6.5 7L0 4L-6.5 7Z',fill:'#ff7636',stroke:'#fff2da','stroke-width':1.5,'stroke-linejoin':'round'}));svg.append(player);
  svg.append(make('text',{x:100,y:21,fill:'#e3ede6','font-size':12,'font-family':'sans-serif','text-anchor':'middle','font-weight':700},'N'));
  const scale=500000*projection.scale,scaleX=100-scale/2;
  svg.append(make('path',{d:`M${scaleX} 163v5h${scale}v-5`,fill:'none',stroke:'#c5d0c7','stroke-width':1.2}),make('text',{x:100,y:181,fill:'#d9e2d8','font-size':11,'font-family':'sans-serif','text-anchor':'middle'},'500 km'));
  plot.prepend(svg);
  let regional=false,disposed=false;
  const hidden=new Map();
  function hideCity(){for(const el of [cityMap,marker,...plot.querySelectorAll('.flight-map-pad')])if(el&&!hidden.has(el)){hidden.set(el,el.style.display);el.style.display='none';}}
  function restoreCity(){for(const [el,display] of hidden)el.style.display=display;hidden.clear();}
  function update(state,destination){
    if(disposed||!validPoint(state))return false;
    const active=!inCityMapBounds(state,cityBounds);
    if(active){hideCity();svg.style.display='block';}
    else if(regional){restoreCity();svg.style.display='none';}
    regional=active;
    if(!active)return false;
    const p=projection.project(state),d=projection.project(destination);
    const degrees=-((Number.isFinite(state.yaw)?state.yaw:0)*180/Math.PI);
    player.setAttribute('transform',`translate(${p.x.toFixed(2)} ${p.y.toFixed(2)}) rotate(${degrees.toFixed(2)})`);
    if(d){line.removeAttribute('display');target.removeAttribute('display');for(const [k,v] of Object.entries({x1:p.x,y1:p.y,x2:d.x,y2:d.y}))line.setAttribute(k,String(v));target.setAttribute('cx',String(d.x));target.setAttribute('cy',String(d.y));}
    else{line.setAttribute('display','none');target.setAttribute('display','none');}
    return true;
  }
  return{svg,update,get regional(){return regional;},dispose(){if(disposed)return;disposed=true;restoreCity();svg.remove();regional=false;}};
}
