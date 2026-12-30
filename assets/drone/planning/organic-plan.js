import {attrIfChanged} from '../hud-dom.js';
// Approved organic masterplan branch: authoritative source shared by all scene/road/traffic modules.
// It does not mount the old radial streets, and cannot publish by itself.
import graphData from './organic-city-graph.json' with {type:'json'};
import {coastX,coastZ,NORTH_BANK,SOUTH_BANK} from './organic-geography-v3.js';
import {MOUNTAIN_PLAY_BOUNDS,MOUNTAIN_ROADS,LAKE_RESERVOIR_SHORE,FOREST_CABIN_SITE} from './mountain-geography.js';
import {RIVER_RECT,LAKE_SHORE,PALM_QUAY} from './organic-terrain.js';
// Keep surveyed positions and stable district ids; update the displayed identity only.
export const ORGANIC_CITY={...graphData,anchors:graphData.anchors.map(a=>a.id==='village'?{...a,name:'Harvest Village'}:a)};
export const organicBounds=MOUNTAIN_PLAY_BOUNDS;
export const organicRoads=ORGANIC_CITY.roads;
export const organicWalks=ORGANIC_CITY.pedestrianLinks||[];
const extents=new WeakMap();
function routeExtent(r){if(extents.has(r))return extents.get(r);const q=r.path.points,m=Math.max(r.width,...(r.widthSamples||[]))/2+4;const b={minX:Math.min(...q.map(p=>p.x))-m,maxX:Math.max(...q.map(p=>p.x))+m,minZ:Math.min(...q.map(p=>p.z))-m,maxZ:Math.max(...q.map(p=>p.z))+m};extents.set(r,b);return b}
function withinExtent(p,r){const b=routeExtent(r);return p.x>=b.minX&&p.x<=b.maxX&&p.z>=b.minZ&&p.z<=b.maxZ}

export function organicWidthAt(r,d){
 if(!r.widthSamples?.length)return r.width;
 const a=r.path.cumulative,w=r.widthSamples;
 if(d<=0)return w[0];if(d>=r.path.length)return w.at(-1);
 let lo=0,hi=a.length-1;while(hi-lo>1){const n=(lo+hi)>>1;if(a[n]<=d)lo=n;else hi=n}
 const f=(d-a[lo])/Math.max(.001,a[hi]-a[lo]);return w[lo]+(w[hi]-w[lo])*f;
}
export function planNearest(p,r){
 let best=null;for(let i=1;i<r.path.points.length;i++){
  const a=r.path.points[i-1],b=r.path.points[i],dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1,ux=dx/l,uz=dz/l,t=Math.max(0,Math.min(l,(p.x-a.x)*ux+(p.z-a.z)*uz)),x=a.x+t*ux,z=a.z+t*uz,y=a.y+(b.y-a.y)*t/l,d=Math.hypot(p.x-x,p.z-z),along=r.path.cumulative[i-1]+t;
  if(!best||d<best.distance)best={x,z,y,distance:d,along,dx:ux,dz:uz,yaw:Math.atan2(-ux,-uz),id:r.id,width:organicWidthAt(r,along)};
 }return best;
}
// Built elevation, not a flat plane. Prior Y disambiguates underpass and bridge levels.
export function organicGroundFloor(p,priorY=null){
 let best=null;for(const r of [...organicRoads,...organicWalks]){
  if(!withinExtent(p,r))continue;const h=planNearest(p,r);if(!h)continue;const isWalk=r.kind==='walk',roadWidth=h.width/2,walkWidth=!isWalk&&!r.grade?(r.sidewalk??(r.kind==='local'?1.1:1.8)):0;
  if(h.distance>roadWidth+walkWidth+.06)continue;
  const side=h.distance>roadWidth,kind=isWalk||side?'sidewalk':r.grade&&h.y>1?'flyover':'road',y=h.y+(side?.094:isWalk?.05:0);
  if(priorY!==null&&Math.abs(priorY-y)>.47)continue;
  const score=(priorY===null?Math.max(0,y)*.1:Math.abs(priorY-y))+(side?.05:0)+(isWalk?.1:0);
  if(!best||score<best.score)best={...h,y,kind,score};
 }return best;
}
export function organicRoadDistance(p){let d=Infinity;for(const r of organicRoads){const b=routeExtent(r);if(Math.hypot(Math.max(b.minX-p.x,0,p.x-b.maxX),Math.max(b.minZ-p.z,0,p.z-b.maxZ))>d)continue;const h=planNearest(p,r);if(h)d=Math.min(d,h.distance)}return d;}
export function organicClosestRoad(p,{levelAware=Number.isFinite(p.y)&&p.y<3.2}={}){
 let best=null;for(const r of organicRoads){const b=routeExtent(r);if(best&&Math.hypot(Math.max(b.minX-p.x,0,p.x-b.maxX),Math.max(b.minZ-p.z,0,p.z-b.maxZ))>best.distance+4)continue;const h=planNearest(p,r);if(!h||(levelAware&&Math.abs(h.y-(p.y-.1))>.65))continue;
  // The actual road width determines the nearest valid directional lane.
  const offset=Math.min(3.15,h.width*.25),side=((p.x-h.x)*h.dz-(p.z-h.z)*h.dx)>=0?1:-1;
  const x=h.x+h.dz*offset*side,z=h.z-h.dx*offset*side,distance=Math.hypot(p.x-x,p.z-z),yaw=h.yaw+(side===1?0:Math.PI);
  if(!best||distance<best.distance)best={...h,x,z,distance,yaw,road:r.id,side};
 }return best;
}

export function organicWalkDistance(p){let d=Infinity;for(const r of organicWalks){const h=planNearest(p,r);if(h)d=Math.min(d,h.distance)}return d;}
// Square view volume fits the physical playable bounds inside the circular HUD.
export const organicMapBounds=(()=>{
 const b=MOUNTAIN_PLAY_BOUNDS,cx=(b.minX+b.maxX)/2,cz=(b.minZ+b.maxZ)/2;
 const half=Math.hypot((b.maxX-b.minX)/2,(b.maxZ-b.minZ)/2)+16;
 return {minX:cx-half,minZ:cz-half,span:half*2};
})();
export function organicMapPercent(x,z){
 const b=organicMapBounds;return {left:100*(x-b.minX)/b.span,top:100*(z-b.minZ)/b.span};
}
export function organicMinimap(doc,metroData=null){
 const ns='http://www.w3.org/2000/svg',e=(tag,attrs)=>{const x=doc.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))x.setAttribute(k,String(v));return x};
 const b=organicMapBounds;
 const svg=e('svg',{viewBox:`${b.minX} ${b.minZ} ${b.span} ${b.span}`,class:'flight-city-map','aria-hidden':true});
 // The map shares actual V3 coast and channel banks with the terrain renderer.
 const right=b.minX+b.span,bottom=b.minZ+b.span,samples=80;
 const poly=(points,fill)=>e('polygon',{points:points.map(p=>p.join(',')).join(' '),fill});
 svg.append(e('rect',{x:b.minX,y:b.minZ,width:b.span,height:b.span,fill:'#233f38'}));
 svg.append(poly([[b.minX,b.minZ],...Array.from({length:samples+1},(_,i)=>{const z=b.minZ+i*b.span/samples;return [Math.max(b.minX,Math.min(right,coastX(z))),z]}),[b.minX,bottom]],'#193f55'));
 svg.append(poly([[b.minX,bottom],...Array.from({length:samples+1},(_,i)=>{const x=b.minX+i*b.span/samples;return [x,Math.max(b.minZ,Math.min(bottom,coastZ(x)))]}),[right,bottom]],'#193f55'));
 svg.append(poly(NORTH_BANK.polygon,'#2692ab'),poly(SOUTH_BANK.polygon,'#2692ab'));
 svg.append(e('rect',{x:RIVER_RECT.minX,y:RIVER_RECT.minZ,width:RIVER_RECT.maxX-RIVER_RECT.minX,height:RIVER_RECT.maxZ-RIVER_RECT.minZ,fill:'#2692ab'}),poly(LAKE_SHORE,'#2692ab'),poly(LAKE_RESERVOIR_SHORE,'#4196a0'));
 // Existing authored Palm quay is dry foundation land in the same profile.
 svg.append(e('rect',{x:PALM_QUAY.minX,y:PALM_QUAY.minZ,width:PALM_QUAY.maxX-PALM_QUAY.minX,height:PALM_QUAY.maxZ-PALM_QUAY.minZ,fill:'#233f38'}));
 for(const r of [...organicRoads,...MOUNTAIN_ROADS]){svg.append(e('polyline',{points:r.path.points.map(p=>p.x+','+p.z).join(' '),stroke:r.kind==='expressway'?'#d6b78b':r.kind==='arterial'?'#819fac':'#536d76','stroke-width':Math.max(1,r.width*.56),'stroke-linecap':'round','stroke-linejoin':'round',fill:'none'}))}
 for(const r of organicWalks)svg.append(e('polyline',{points:r.path.points.map(p=>p.x+','+p.z).join(' '),stroke:'#c3daa8','stroke-width':1,'stroke-dasharray':'2 2',fill:'none'}));
 const line=metroData?.loop?.points||metroData?.points||[];if(line.length)svg.append(e('polyline',{points:line.map(p=>p.x+','+p.z).join(' '),stroke:'#6be1e1','stroke-width':2,fill:'none','stroke-linejoin':'round'}));
 for(const s of metroData?.stations||[])svg.append(e('circle',{cx:s.x,cy:s.z,r:2.6,fill:'#b6f4fa',stroke:'#15424c','stroke-width':.7}));
 for(const d of ORGANIC_CITY.anchors)svg.append(e('circle',{cx:d.x,cy:d.z,r:10,fill:'none',stroke:'#8db9bd','stroke-width':1.2,opacity:.7}));
 svg.append(e('circle',{cx:FOREST_CABIN_SITE.x,cy:FOREST_CABIN_SITE.z,r:4.5,fill:'#f0bd88',stroke:'#203b32','stroke-width':1.3}));
 const guide=e('line',{stroke:'#f6ad78','stroke-width':2.5,'stroke-dasharray':'5 5',opacity:.9});svg.append(guide);
 return{svg,guide(s,d){attrIfChanged(guide,'x1',s.x);attrIfChanged(guide,'y1',s.z);attrIfChanged(guide,'x2',d?.x??s.x);attrIfChanged(guide,'y2',d?.z??s.z)},percent:organicMapPercent};
}
