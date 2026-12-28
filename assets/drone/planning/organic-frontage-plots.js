// REVIEW MODULE: deterministic road-facing city plots for the approved organic masterplan.
// Not mounted by the live portfolio. No campaign or zone content is created here.
import {samplePath} from '../traffic-paths.js';
import {planInfillBuilding} from '../infill-layout.js';
const range=(min,max)=>Math.max(0,max-min);
const distanceBox=(p,b)=>Math.hypot(Math.max(b.minX-p.x,0,p.x-b.maxX),Math.max(b.minZ-p.z,0,p.z-b.maxZ));
const overlaps=(a,b,pad=0)=>a.minX<b.maxX+pad&&a.maxX>b.minX-pad&&a.minZ<b.maxZ+pad&&a.maxZ>b.minZ-pad;
const box=(x,z,w,d)=>({minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2});
function hash(s){let n=2166136261;for(const c of s)n=Math.imul(n^c.charCodeAt(0),16777619);return(n>>>0)/4294967296}
const footprint=(x,z,w,d,dx,dz)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>({x:x+a*dx*w/2+b*dz*d/2,z:z+a*dz*w/2-b*dx*d/2}));
const boundary=(corners)=>({minX:Math.min(...corners.map(p=>p.x)),maxX:Math.max(...corners.map(p=>p.x)),minZ:Math.min(...corners.map(p=>p.z)),maxZ:Math.max(...corners.map(p=>p.z))});
function nearAnchor(p,anchors){return anchors.reduce((a,b)=>Math.hypot(p.x-a.x,p.z-a.z)<=Math.hypot(p.x-b.x,p.z-b.z)?a:b)}
const types={food:{frontage:7.8,depth:8,h:10,step:10},beauty:{frontage:9.6,depth:10,h:12,step:13},tech:{frontage:11.2,depth:11.4,h:17,step:15},drinks:{frontage:8.6,depth:9,h:11,step:12},studio:{frontage:10.6,depth:9.8,h:13,step:14},village:{frontage:8,depth:8,h:6,step:18},contact:{frontage:8.2,depth:8,h:8,step:18},launch:{frontage:9,depth:9,h:11,step:12}};
export function routeCorridors(roads,{widthAt=(r,_d)=>r.width,spacing=.9}={}){
 const out=[];for(const r of roads){
  const samples=[];for(let d=0;d<r.path.length;d+=spacing)samples.push({...samplePath(r.path,d),half:widthAt(r,d)/2});
  samples.push({...samplePath(r.path,r.path.length),half:widthAt(r,r.path.length)/2});
  const b=boundary(samples),w=Math.max(...samples.map(p=>p.half))+3;
  out.push({id:r.id,samples,bounds:{minX:b.minX-w,maxX:b.maxX+w,minZ:b.minZ-w,maxZ:b.maxZ+w}});
 }
 return out;
}
export function parcelConflicts(bounds,corridors,fixed=[],occupied=[],{margin=1.8}={}){
 for(const c of corridors){if(!overlaps(bounds,c.bounds,0))continue;for(const p of c.samples)if(distanceBox(p,bounds)<p.half+margin)return{type:'road',id:c.id};}
 for(const b of fixed)if(overlaps(bounds,b,.75))return{type:'fixed'};
 for(const b of occupied)if(overlaps(bounds,b,1.25))return{type:'parcel'};
 return null;
}
export function planOrganicFrontageLots(roads,anchors,{fixed=[],rails=[],protectedArea=()=>false,widthAt=(r,_d)=>r.width,bounds={minX:-205,maxX:205,minZ:-205,maxZ:205},limit=500}={}){
 const corridors=routeCorridors([...roads,...rails],{widthAt,spacing:1}),lots=[],occupied=[];
 // Arterials provide meaningful larger-scale frontage. Local streets receive smaller structures.
 const order={arterial:0,collector:1,local:2},sorted=roads.filter(r=>r.kind in order&&!r.grade&&!r.authored).slice().sort((a,b)=>order[a.kind]-order[b.kind]||a.id.localeCompare(b.id));
 let rejected=0;
 for(const r of sorted){
  const mid=samplePath(r.path,r.path.length/2),base=types[nearAnchor(mid,anchors).id]||types.launch;
  const step=base.step;for(let d=Math.min(7,r.path.length*.3);d<=r.path.length-6;d+=step){
   const p=samplePath(r.path,d),zone=nearAnchor(p,anchors),t=types[zone.id]||types.launch;
   for(const side of [-1,1]){
    if(lots.length>=limit)break;
    const noise=hash(r.id+':'+d.toFixed(2)+':'+side),originalFront=t.frontage*(.83+noise*.22),originalDepth=t.depth*(.85+.2*hash(r.id+'depth'+d)),half=widthAt(r,d)/2;
    let accepted=null;
    // Fit an actual parcel against the whole corridor. Try compact row-house footprints
    // and slightly deeper setbacks at curves rather than discarding an entire block.
    outer:for(const shrink of [1,.87,.74])for(const setback of [3,4.5,6,7.5]){
     const front=originalFront*shrink,dep=originalDepth*shrink,off=half+setback+dep/2;
     const x=p.x+p.dz*off*side,z=p.z-p.dx*off*side,corners=footprint(x,z,front,dep,p.dx,p.dz),b=boundary(corners);
     const envelope=[{x:b.minX,z:b.minZ},{x:b.maxX,z:b.minZ},{x:b.maxX,z:b.maxZ},{x:b.minX,z:b.maxZ}];
     if(b.minX<bounds.minX||b.maxX>bounds.maxX||b.minZ<bounds.minZ||b.maxZ>bounds.maxZ||protectedArea({x,z})||corners.some(protectedArea)||envelope.some(protectedArea))continue;
     const row=[x,z,t.h*(.88+noise*.25)*shrink,b.maxX-b.minX,b.maxZ-b.minZ];
     const building=planInfillBuilding(row,lots.length,p),actual=box(building.lotX,building.lotZ,Math.max(building.w,building.fallbackW),Math.max(building.d,building.fallbackD));
     if(parcelConflicts(actual,corridors,fixed,occupied))continue;
     accepted={id:'plot-'+r.id+'-'+Math.round(d)+'-'+side,road:r.id,side,along:d,zone:zone.id,frontage:{x:p.x,z:p.z},corners,bounds:actual,building};break outer;
    }
    if(!accepted){rejected++;continue}
    lots.push(accepted);occupied.push(accepted.bounds);
   }
  }
 }
 return{lots,rejected,corridorCount:corridors.length,groundStreetCount:sorted.length};
}
