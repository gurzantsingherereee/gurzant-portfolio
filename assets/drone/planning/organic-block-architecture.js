// Original Indian street architecture: real GLB envelopes and continuous corridor clearance.
import {samplePath} from '../traffic-paths.js';
import {INFILL_MODELS,variedInfillModel} from '../infill-layout.js';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const box=(x,z,w,d)=>({minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2});
const overlap=(a,b,p=0)=>a.minX<b.maxX+p&&a.maxX>b.minX-p&&a.minZ<b.maxZ+p&&a.maxZ>b.minZ-p;
const h=s=>{let n=2166136261;for(const c of s)n=Math.imul(n^c.charCodeAt(0),16777619);return(n>>>0)/4294967296};
const bounds=pts=>({minX:Math.min(...pts.map(p=>p.x)),maxX:Math.max(...pts.map(p=>p.x)),minZ:Math.min(...pts.map(p=>p.z)),maxZ:Math.max(...pts.map(p=>p.z))});
const palettes={food:['InfillHeritage','InfillDecoCafe','InfillBalcony'],beauty:['InfillBalcony','InfillDecoCafe'],tech:['InfillOffice','InfillStudio','InfillOffice'],drinks:['InfillDecoCafe','InfillBalcony','InfillStudio'],studio:['InfillStudio','InfillBalcony'],village:['InfillHeritage','InfillDecoCafe'],contact:['InfillBalcony','InfillDecoCafe'],launch:['InfillDecoCafe','InfillHeritage','InfillStudio']};
function segPoint(a,b,p){const dx=b.x-a.x,dz=b.z-a.z,v=clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1),0,1);return Math.hypot(p.x-a.x-v*dx,p.z-a.z-v*dz)}
function pointBox(p,b){return Math.hypot(Math.max(b.minX-p.x,0,p.x-b.maxX),Math.max(b.minZ-p.z,0,p.z-b.maxZ))}
function segmentBox(a,b,r){
 let lo=0,hi=1;for(const [v,d,m,M] of [[a.x,b.x-a.x,r.minX,r.maxX],[a.z,b.z-a.z,r.minZ,r.maxZ]]){if(!d){if(v<m||v>M){lo=1;hi=0;break}}else{let u=(m-v)/d,w=(M-v)/d;if(u>w)[u,w]=[w,u];lo=Math.max(lo,u);hi=Math.min(hi,w);}}
 if(lo<=hi)return 0;
 return Math.min(pointBox(a,r),pointBox(b,r),...[[r.minX,r.minZ],[r.minX,r.maxZ],[r.maxX,r.minZ],[r.maxX,r.maxZ]].map(([x,z])=>segPoint(a,b,{x,z})))
}
function widthAt(r,d){let p=r.path;if(!r.widthSamples?.length)return r.width||4;let j=1;while(j<p.cumulative.length&&p.cumulative[j]<d)j++;j=Math.min(j,p.cumulative.length-1);const u=clamp((d-p.cumulative[j-1])/(p.cumulative[j]-p.cumulative[j-1]||1),0,1);return r.widthSamples[j-1]*(1-u)+r.widthSamples[j]*u;}
export function makeArchitectureCorridors(routes,margin=1.8){
 const out=[];for(const r of routes){const pts=r.path?.points;if(!pts||pts.length<2)continue;for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],half=Math.max(r.widthSamples?.[i-1]||r.width||4,r.widthSamples?.[i]||r.width||4)/2+margin;const bb=bounds([a,b]);out.push({id:r.id,a,b,half,bounds:{minX:bb.minX-half,maxX:bb.maxX+half,minZ:bb.minZ-half,maxZ:bb.maxZ+half}});}}return out;
}
export function corridorConflict(b,corridors){for(const c of corridors)if(overlap(b,c.bounds,.001)&&segmentBox(c.a,c.b,b)<c.half-1e-6)return c.id;return null;}
const nearest=(p,anchors)=>anchors.reduce((a,b)=>Math.hypot(p.x-a.x,p.z-a.z)<=Math.hypot(p.x-b.x,p.z-b.z)?a:b);
function actualGLB(model,x,z,yaw,scale){const {min,max}=INFILL_MODELS[model],c=Math.cos(yaw),s=Math.sin(yaw),mx=(min[0]+max[0])/2,mz=(min[2]+max[2])/2,px=x-scale*(c*mx+s*mz),pz=z-scale*(-s*mx+c*mz);const corners=[[min[0],min[2]],[max[0],min[2]],[max[0],max[2]],[min[0],max[2]]].map(([u,v])=>({x:px+scale*(u*c+v*s),z:pz+scale*(-u*s+v*c)}));return{model:variedInfillModel(model,x,z),x:px,z:pz,yaw,scale,h:(max[1]-min[1])*scale,corners,bounds:bounds(corners)}}
export function planOrganicArchitecture({roads,anchors,rail=[],pedestrian=[],fixed=[],protectedArea=()=>false,terrainHeight=()=>0,worldBounds={minX:-232,maxX:232,minZ:-252,maxZ:232},limit=700}){
 const corridors=makeArchitectureCorridors([...roads,...rail,...pedestrian]),lots=[],occupied=[],rejected={road:0,fixed:0,parcel:0,land:0,slope:0};const rank={arterial:0,collector:1,local:2};
 const ordered=roads.filter(r=>r.kind in rank&&!r.grade&&r.path.length>8).sort((a,b)=>rank[a.kind]-rank[b.kind]||a.id.localeCompare(b.id));
 const probe=b=>{let low=Infinity,high=-Infinity;for(let x=b.minX;x<=b.maxX+1e-6;x=Math.min(x+1,b.maxX)){for(let z=b.minZ;z<=b.maxZ+1e-6;z=Math.min(z+1,b.maxZ)){if(protectedArea({x,z}))return{why:'land'};const y=terrainHeight(x,z);low=Math.min(low,y);high=Math.max(high,y);if(z===b.maxZ)break}if(x===b.maxX)break}return high-low>.65?{why:'slope'}:{y:high}};
 for(const r of ordered){const start=Math.min(5.5,r.path.length*.22);for(let d=start;d<r.path.length-4;d+=7.9){const p=samplePath(r.path,d),zone=nearest(p,anchors).id,options=palettes[zone]||palettes.launch;for(const side of [-1,1]){
 if(lots.length>=limit)break;const key=r.id+'/'+d.toFixed(2)+'/'+side,random=h(key),model=options[Math.floor(random*options.length)],dims=INFILL_MODELS[model],half=widthAt(r,d)/2;
 // Ground-floor shops and upper residential stories face the street; setbacks form rear courtyards.
 const rural=zone==='village'||zone==='contact',scaleBase=(rural?.65:zone==='tech'?1.02:.90)*(.88+.21*h(key+'scale'));
 let found=false,last='parcel';outer:for(const shrink of [1,.9,.8,.70,.60])for(const setback of [2.7,3.9,5.2,6.6,8.2]){
 const scale=scaleBase*shrink;if(scale<.48)continue;
 const off=half+setback+scale*(dims.max[2]-dims.min[2])/2,x=p.x+p.dz*off*side,z=p.z-p.dx*off*side,yaw=Math.atan2(p.x-x,p.z-z),building=actualGLB(model,x,z,yaw,scale),b=building.bounds;
 if(b.minX<worldBounds.minX||b.maxX>worldBounds.maxX||b.minZ<worldBounds.minZ||b.maxZ>worldBounds.maxZ){last='land';continue}
 if(corridorConflict(b,corridors)){last='road';continue}
 if(fixed.some(v=>overlap(b,v,1.0))){last='fixed';continue}
 if(occupied.some(v=>overlap(b,v,1.05))){last='parcel';continue}
 const terrain=probe(b);if(terrain.why){last=terrain.why;continue}
 const parcel={id:'architecture-'+key,road:r.id,side,along:d,zone,frontage:{x:p.x,z:p.z},bounds:b,corners:building.corners,building:{...building,y:terrain.y,lotX:x,lotZ:z,w:b.maxX-b.minX,d:b.maxZ-b.minZ,district:zone,frontageSetback:setback},courtyard:{x:x+p.dz*side*scale*2,z:z-p.dx*side*scale*2}};
 lots.push(parcel);occupied.push(b);found=true;break outer;
 }if(!found)rejected[last]++;
 }}}
 return{lots,rejected,corridorCount:corridors.length,groundStreetCount:ordered.length,colliders:lots.map(l=>({...l.bounds,minY:l.building.y,maxY:l.building.y+l.building.h,id:l.id}))};
}
