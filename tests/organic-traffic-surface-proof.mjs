// Adversarial rendered-road probe. Tests actual merged Three triangles in travel volumes,
// rather than accepting any pavement triangle near a source centreline (which masked the
// endcap across the bus in the reported screenshot). No claims about browser FPS.
import * as T from 'three';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {ORGANIC_CITY,organicWidthAt} from '../assets/drone/planning/organic-plan.js';
import {createOrganicRoads,organicSample} from '../assets/drone/planning/organic-roads.js';
import {createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {buildOrganicLaneNetwork,sampleLane,vehicleSpec} from '../assets/drone/planning/organic-lane-network.js';
import {createOrganicBusBays} from '../assets/drone/organic-bus-bays.js';
import parcelData from '../assets/drone/planning/organic-architecture-data.json' with {type:'json'};
import backlotData from '../assets/drone/planning/organic-backlot-data.json' with {type:'json'};
import rawBays from '../assets/drone/planning/organic-bus-bay-data.json' with {type:'json'};
import metroProtected from '../assets/drone/planning/metro-station-ground-protected.json' with {type:'json'};
import {gunzipSync} from 'node:zlib';
const laneCache=JSON.parse(gunzipSync(fs.readFileSync(new URL('../assets/drone/planning/organic-lane-cache-data.json.gz',import.meta.url))));
const args=process.argv.slice(2),integrated=args.includes('--integrated'),override=args.find(a=>a.startsWith('--graph='))?.slice(8),graph=override?JSON.parse(fs.readFileSync(override)):ORGANIC_CITY,graphFile=override||new URL('../assets/drone/planning/organic-city-graph.json',import.meta.url),graphSHA=createHash('sha256').update(fs.readFileSync(graphFile)).digest('hex'),roads=new Map(graph.roads.map(r=>[r.id,r])),f=v=>Math.round(1000*v)/1000;
let terrain=integrated?null:createOrganicTerrainProfile(graph,{plots:[...parcelData.lots,...backlotData.lots].map(l=>({...l.bounds,y:l.building.y})),protectedBounds:[...parcelData.fixed,...metroProtected]});
let net=integrated?null:buildOrganicLaneNetwork(graph,{widthAt:organicWidthAt,busBays:rawBays.busBays,cache:laneCache,cacheValidation:terrain.cfg,isPaved:p=>{const w=terrain.waterAt(p.x,p.z);return !w||p.y>=w.level+.42}});
const mats=Object.fromEntries(['asphalt','concrete','stone','white','steel','yellow','paver','median'].map(k=>[k,new T.MeshBasicMaterial({name:k})]));
let root=new T.Group(),model=integrated?null:createOrganicRoads(root,graph,mats,[],{lite:!args.includes('--high'),terrain,busBays:rawBays.busBays});
let bays=integrated?null:createOrganicBusBays(root,rawBays.busBays,{asphalt:mats.asphalt,paving:mats.paver,kerbMaterial:mats.stone,markingMaterial:mats.yellow});
let auditedRoots=[root],actualScene=null,server=null,cacheDir=null,renderedMaterial=null;
if(integrated){
 if(override)throw Error('Integrated scene must render the exact active graph, not a candidate override.');
 const {installGLTFTestTransport}=await import('./drone-gltf-fetch.mjs');installGLTFTestTransport();
 const gradient=()=>({addColorStop(){}}),ctx={createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},createRadialGradient:gradient,createLinearGradient:gradient,measureText(t){return{width:String(t).length*12}}};
 globalThis.document={createElement(tag){if(tag==='video')return{play:async()=>{},pause(){},removeAttribute(){},load(){},addEventListener(){},removeEventListener(){}};return{width:512,height:512,getContext:()=>new Proxy(ctx,{get:(o,k)=>k in o?o[k]:()=>{}})}},createElementNS(){return{addEventListener(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}};
 const {createServer}=await import('vite');cacheDir=fs.mkdtempSync(path.join(os.tmpdir(),'air-swept-'));
 server=await createServer({root:process.cwd(),configFile:false,cacheDir,logLevel:'error',server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]},appType:'custom'});
 const load=id=>server.ssrLoadModule('/assets/drone/'+id+'.js'),[{buildScene},{projects},{LAUNCH,DISTRICTS,CONTACT}]=await Promise.all(['scene','projects','flight'].map(load));
 actualScene=buildScene(null,new Map(projects.filter(p=>p.image).map(p=>[p.id,new T.Texture({width:512,height:512})])),new T.Texture(),!args.includes('--high'),{deferHDR:true,laneCache});
 model?.dispose();bays?.dispose();model=actualScene.transport;bays=actualScene.busBays;terrain=actualScene.terrainProfile;net=actualScene.organicLaneNetwork;assert.equal(JSON.stringify(net.roads.map(r=>[r.id,r.path])),JSON.stringify(graph.roads.map(r=>[r.id,r.path])),'active scene graph changed while starting integrated proof');
 let clock=0;for(const d of [LAUNCH,...DISTRICTS,CONTACT])for(let i=0;i<3;i++){actualScene.camera.position.set(d.x,10,d.z+5);actualScene.update({x:d.x,y:7,z:d.z},clock+=.12,actualScene.camera);}
 await Promise.all([actualScene.avenue.ready,actualScene.infill.ready,actualScene.streetDetails.ready]);
 const bazaar=actualScene.scene.getObjectByName('old-bazaar-original-art'),downtown=actualScene.scene.getObjectByName('coastal-downtown-stage1');
 for(let i=0;i<100&&downtown?.userData.legacyHighwayTrianglesRemoved===undefined;i++)await new Promise(resolve=>setTimeout(resolve,50));
 assert(bazaar&&downtown&&downtown.userData.legacyHighwayTrianglesRemoved!==undefined,'actual authored road scenes not loaded');
 auditedRoots=[model.group,bays.root,bazaar,downtown,actualScene.avenue.root,actualScene.organicTerrain.ground,actualScene.cityLife.metroDetail.repeatRoot.parent];
 renderedMaterial=o=>{if(o===actualScene.organicTerrain.ground)return'terrain';const m=o.material;
  if(m===actualScene.roadMaterial.material||m===actualScene.avenueRoad.material||/asphalt|road surface/i.test(m.name)||o.geometry.parameters?.width===12.45&&o.geometry.parameters?.height===117)return'asphalt';
  return m.name||o.name||m.type;};
}
const cell=5,grid=new Map(),triangles=[],cellKey=(x,z)=>x+','+z;
function range(x,z,xx,zz,fn){for(let a=Math.floor(x/cell);a<=Math.floor(xx/cell);a++)for(let b=Math.floor(z/cell);b<=Math.floor(zz/cell);b++)fn(cellKey(a,b))}
const relevant=new Map();
for(const r of graph.roads)for(let i=1;i<r.path.points.length;i++){const a=r.path.points[i-1],b=r.path.points[i],pad=Math.max(r.width,...(r.widthSamples||[]))/2+4,minY=Math.min(a.y,b.y)-1.10,maxY=Math.max(a.y,b.y)+8;
 range(Math.min(a.x,b.x)-pad,Math.min(a.z,b.z)-pad,Math.max(a.x,b.x)+pad,Math.max(a.z,b.z)+pad,k=>{const old=relevant.get(k);if(old){old[0]=Math.min(old[0],minY);old[1]=Math.max(old[1],maxY);}else relevant.set(k,[minY,maxY]);});
}
for(const audited of auditedRoots){audited.updateWorldMatrix(true,true);audited.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||!o.visible||o.material.transparent||o.material.name?.includes('water'))return;const g=o.geometry,p=g.attributes.position,ix=g.index,m=renderedMaterial?renderedMaterial(o):o.material.name||o.name||o.material.type;
 // Pure paint polygons, not physical obstructions. All actual walls, fascias, kerbs,
 // raised medians, guardrail pieces, intersection tops and pier caps remain.
 if(m==='white'||m==='yellow')return;
 const v=[new T.Vector3(),new T.Vector3(),new T.Vector3()];
 for(let i=0;i<(ix?.count??p.count);i+=3){for(let j=0;j<3;j++)v[j].fromBufferAttribute(p,ix?ix.getX(i+j):i+j).applyMatrix4(o.matrixWorld);
  const [a,b,c]=v,ux=b.x-a.x,uy=b.y-a.y,uz=b.z-a.z,vx=c.x-a.x,vy=c.y-a.y,vz=c.z-a.z,ny=uz*vx-ux*vz,n=Math.hypot(uy*vz-uz*vy,ny,ux*vy-uy*vx);
  if(n<1e-9)continue;const t={id:triangles.length,p:v.map(q=>[q.x,q.y,q.z]),m,mesh:o.name||o.parent?.name||audited.name||'unnamed mesh',parent:o.parent?.name||audited.name||'unnamed group',ny:ny/n,
   minX:Math.min(a.x,b.x,c.x),maxX:Math.max(a.x,b.x,c.x),minY:Math.min(a.y,b.y,c.y),maxY:Math.max(a.y,b.y,c.y),minZ:Math.min(a.z,b.z,c.z),maxZ:Math.max(a.z,b.z,c.z)};
  let added=false;range(t.minX,t.minZ,t.maxX,t.maxZ,k=>{const limits=relevant.get(k);if(!limits||t.maxY<limits[0]||t.minY>limits[1])return;added=true;if(!grid.has(k))grid.set(k,[]);grid.get(k).push(t)});if(added)triangles.push(t);
 }
});}
function query(x,z,xx,zz){if(Math.floor(x/cell)===Math.floor(xx/cell)&&Math.floor(z/cell)===Math.floor(zz/cell))return grid.get(cellKey(Math.floor(x/cell),Math.floor(z/cell)))||[];const set=new Set();range(x,z,xx,zz,k=>{for(const t of grid.get(k)||[])set.add(t)});return set}
function surfaceAt(x,z,base,h){
 let nearest=null,highest=null,highestAsphalt=null,overhead=null,land=terrain.heightAt(x,z);
 for(const t of query(x,z,x,z)){
  if(t.ny<.12||x<t.minX-1e-5||x>t.maxX+1e-5||z<t.minZ-1e-5||z>t.maxZ+1e-5)continue;
  const [[a,ay,b],[c,cy,d],[e,ey,g]]=t.p,ux=c-a,uz=d-b,vx=e-a,vz=g-b,D=ux*vz-uz*vx;
  if(Math.abs(D)<1e-9)continue;const s=((x-a)*vz-(z-b)*vx)/D,q=(ux*(z-b)-uz*(x-a))/D;if(s<-.00001||q<-.00001||s+q>1.00001)continue;
  const y=ay+(cy-ay)*s+(ey-ay)*q;
  if(y>base+h+.08){if(!overhead||y<overhead.y)overhead={y,t};continue;}
  if(y<base-1.0)continue;
  if(t.m==='asphalt'){if(!nearest||Math.abs(y-base)<Math.abs(nearest.y-base))nearest={y,t};if(!highestAsphalt||y>highestAsphalt.y)highestAsphalt={y,t};}
  if(!highest||y>highest.y)highest={y,t};
 }
 return{nearest,highest,highestAsphalt,overhead,land};
}
// Exact continuous sweep clipping of an arbitrary triangle against the Y-relative
// vehicle envelope of one travel segment. This catches vertical faces with ZERO
// projected XZ area. Each corridor carries its actual grade; safe under/overpasses
// are removed only by vertical clearance, not by planar overlap or road labels.
function clip(poly,axis,value,sign){
 if(!poly.length)return poly;const out=[];
 for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],d=(a[axis]-value)*sign,e=(b[axis]-value)*sign;
  if(d>=-1e-7)out.push(a);if((d>=-1e-7)!==(e>=-1e-7)){const k=d/(d-e||1);out.push(a.map((x,j)=>x+(b[j]-x)*k));}
 }return out;
}
function penetration(a,b,half,height,t){
 const dx=(b.x-a.x),dz=(b.z-a.z),L=Math.hypot(dx,dz);if(L<.001)return null;const u=dx/L,v=dz/L,grade=(b.y-a.y)/L;
 let p=t.p.map(([x,y,z])=>{const h=(x-a.x)*u+(z-a.z)*v;return[h,(x-a.x)*v-(z-a.z)*u,y-a.y-grade*h]});
 for(const [axis,val,sign] of [[0,0,1],[0,L,-1],[1,-half,1],[1,half,-1],[2,.15,1],[2,height+.06,-1]]){p=clip(p,axis,val,sign);if(!p.length)return null;}
 if(p.length<3)return null;let area=0;for(let i=1;i+1<p.length;i++){const [a,b,c]=[p[0],p[i],p[i+1]],x=b.map((n,j)=>n-a[j]),y=c.map((n,j)=>n-a[j]);area+=Math.hypot(x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0])/2;}
 if(area<.000025)return null;
 const pt=p.reduce((a,b)=>a.map((n,i)=>n+b[i]/p.length),[0,0,0]),x=a.x+u*pt[0]+v*pt[1],z=a.z+v*pt[0]-u*pt[1],y=a.y+grade*pt[0]+pt[2];
 return{xyz:[f(x),f(y),f(z)],relativeHeight:f(pt[2]),maxRelative:f(Math.max(...p.map(q=>q[2]))),normalY:f(t.ny),material:t.m,mesh:t.mesh,parent:t.parent,area:f(area),triangle:t.p.map(q=>q.map(f))};
}
// Regression fixtures independently prove that degenerate XZ projection does not
// hide a wall, a sloped carriageway is not an intrusion, and a truly clear
// elevated bridge does not trigger a lower traffic path.
const fa={x:0,y:0,z:0},fb={x:0,y:0,z:2};
const testTri=p=>({p,m:'fixture',ny:0});
assert(penetration(fa,fb,1.1,2.85,testTri([[-2,.55,1],[2,.55,1],[-2,.15,1]])),'vertical fascia must intersect continuous swept volume');
assert(!penetration(fa,fb,1.1,2.85,testTri([[-2,3.2,0],[2,3.2,2],[-2,3.2,2]])),'clear separated bridge must not collide');
assert(!penetration(fa,{x:0,y:.28,z:2},1.1,2.85,testTri([[-2,0,0],[2,.28,2],[-2,.28,2]])),'correct source grade must not collide');
const bad=new Map(),floors=new Map(),counts={arcs:0,laneCentres:0,turnArcs:0,bayArcs:0,continuousSegments:0,verticalSurfaceProbes:0,gradeSeparatedOverheadProbes:0,missingAuthoredFloorProbes:0,bodyHits:0,floorHits:0};
function update(map,k,p){let prev=map.get(k);if(!prev){prev={...p,count:0};map.set(k,prev)}prev.count++;if((p.maxRelative??p.error)>(prev.maxRelative??prev.error))Object.assign(prev,p);}
const isAuthored=r=>roads.get(r)?.authored===true;
const byLane=net.laneMap,types=['compact','sedan','suv','bus'];
const arcs=[...net.lanes,...net.turns,...net.bays.map(b=>({...b,kind:'bay',types:['bus']}))];
function arcRoads(a){return a.kind==='lane'?[a.roadId]:a.kind==='bay'?[byLane.get(a.lane).roadId]:[byLane.get(a.fromLane).roadId,byLane.get(a.toLane).roadId]}
const radius=.48,requested=args.find(s=>s.startsWith('--road='))?.slice(7);
for(const arc of arcs){
 const rs=arcRoads(arc);if(requested&&!rs.some(r=>r.includes(requested)))continue;
 const type=types.filter(t=>arc.types.includes(t)).at(-1)||'cycle',veh=vehicleSpec(type),half=veh.w/2-.06;
 const n=Math.max(1,Math.ceil(arc.path.length/radius));counts.arcs++;counts[arc.kind==='lane'?'laneCentres':arc.kind==='bay'?'bayArcs':'turnArcs']++;
 let prev=null;const lastWheels=new Map();
 for(let i=0;i<=n;i++){const along=arc.path.length*i/n,p=sampleLane(arc.path,along);if(prev){counts.continuousSegments++;
   const x=Math.min(prev.x,p.x)-half,z=Math.min(prev.z,p.z)-half,xx=Math.max(prev.x,p.x)+half,zz=Math.max(prev.z,p.z)+half,minY=Math.min(prev.y,p.y)+.15,maxY=Math.max(prev.y,p.y)+veh.h+.06;
   for(const t of query(x,z,xx,zz)){if(t.minX>xx||t.maxX<x||t.minZ>zz||t.maxZ<z||t.minY>maxY||t.maxY<minY)continue;
    const hit=penetration(prev,p,half,veh.h,t);if(hit){counts.bodyHits++;update(bad,arc.id+'|'+hit.material+'|'+(Math.abs(hit.normalY)<.2?'wall':'face'),{arc:arc.id,roads:rs,type,along:f(along),...hit});}
   }
  }prev=p;
  for(const track of [0,-half*.80,half*.80]){const x=p.x+p.dz*track,z=p.z-p.dx*track,r=surfaceAt(x,z,p.y,veh.h);counts.verticalSurfaceProbes++;
   if(r.overhead)counts.gradeSeparatedOverheadProbes++;
   // True underlying road top should be within 12cm. Authored pavement is
   // not part of this generated-only mesh; count explicitly rather than fake a pass.
   const top=r.highest,err=top?top.y-p.y:null,nearest=r.nearest;
   let reason=null;if(!nearest||Math.abs(nearest.y-p.y)>.12){if(!actualScene&&rs.some(isAuthored)){counts.missingAuthoredFloorProbes++;}else if(!top||Math.abs(err)>.12)reason='no wheel-contact asphalt';}
   if(top&&err>.15)reason='upper face inside vehicle';
   if(r.land>p.y+.15)reason='terrain through vehicle';
   const old=lastWheels.get(track),stepDelta=old&&top?Math.abs(err-old.err):0;
   if(top&&old&&Math.abs(err)<=.15&&Math.abs(old.err)<=.15&&stepDelta>.125)reason='wheel-contact grade step';
   if(top)lastWheels.set(track,{err});else lastWheels.delete(track);
   if(reason){counts.floorHits++;update(floors,arc.id+'|'+reason,{arc:arc.id,roads:rs,type,along:f(along),track:f(track),xyz:[f(x),f(p.y),f(z)],observed:top?f(top.y):null,material:top?.t?.m??'none',mesh:top?.t?.mesh??null,parent:top?.t?.parent??null,terrain:f(r.land),error:f(reason==='wheel-contact grade step'?stepDelta:Math.abs(err??1)),stepDelta:f(stepDelta),reason});}
  }
 }
}
// Independent full-width road survey: compare the highest actual *asphalt*
// surface, not any lower matching triangle hidden underneath. Five widths traverse
// the shared overlaps even when the lane graph trims ends near a junction.
const widths=new Map();let widthProbes=0;
for(const r of graph.roads){if(requested&&!r.id.includes(requested))continue;if(r.authored)continue;
 const seg=model.stats.roadSegments.find(s=>s.id===r.id);if(!seg)continue;
 const n=Math.ceil((seg.to-seg.from)/.75);
 for(let i=0;i<=n;i++){const along=seg.from+(seg.to-seg.from)*i/Math.max(1,n),q=organicSample(r,along);
  for(const u of [0,-.25,.25,-.42,.42]){const x=q.x+q.dz*q.width*u,z=q.z-q.dx*q.width*u,s=surfaceAt(x,z,q.y,2.85);widthProbes++;
   const best=s.highestAsphalt,err=best?best.y-q.y:0;
   if(err>.15)update(widths,r.id,{road:r.id,along:f(along),widthFraction:u,xyz:[f(x),f(q.y),f(z)],observed:f(best.y),error:f(err),reason:'upper asphalt sheet hides the matching grade'});
  }
 }
}
counts.fullWidthSurfaceProbes=widthProbes;const widthErrors=[...widths.values()].sort((a,b)=>b.error-a.error);
const hits=[...bad.values()].sort((a,b)=>b.maxRelative-a.maxRelative),wheel=[...floors.values()].sort((a,b)=>b.error-a.error);
assert.equal(createHash('sha256').update(fs.readFileSync(graphFile)).digest('hex'),graphSHA,'source graph changed during proof; rerun');
const report={graphSHA,counts,triangles:triangles.length,graphRoads:graph.roads.length,laneCache:net.cacheHit,bodyAffectedArcs:new Set(hits.map(x=>x.arc)).size,wheelAffectedArcs:new Set(wheel.map(x=>x.arc)).size,bodyHits:hits,wheelErrors:wheel,widthErrors,scope:actualScene?'actual integrated authored/generated transport, physical bus bays, actual ground triangles, fixed avenue/metro noninstanced meshes; continuous triangle clipping, not browser FPS':'actual merged generated transport, physical bus bays and terrain profile; authored pavement floor gaps counted separately; continuous triangle clipping, not rendered FPS'};
const save=args.find(s=>s.startsWith('--out='))?.slice(6);if(save)fs.writeFileSync(save,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({...report,bodyHits:hits.slice(0,8),wheelErrors:wheel.slice(0,8),widthErrors:widthErrors.slice(0,8)},null,2));
if(actualScene){actualScene.dispose();await server.close();fs.rmSync(cacheDir,{recursive:true,force:true});}else{model.dispose();bays.dispose?.();}Object.values(mats).forEach(m=>m.dispose());
if(!args.includes('--report-only')&&(hits.length||wheel.length||widthErrors.length))process.exitCode=1;
