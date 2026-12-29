import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {HIGHWAY_DECK,HIGHWAY_WIDTH,HIGHWAY_DEPTH,HIGHWAY_LANES,HIGHWAY_MEDIAN,downtownHighway,districtStreetRoutes,trafficRoutes,railRoutes,nearestPathPoint,samplePath,closestRoad,ROAD_WIDTH,roadRoutes} from '../assets/drone/traffic-paths.js';
import {walkSurface} from '../assets/drone/pedestrian.js';
import {AVENUE_HOUSES,avenueBounds} from '../assets/drone/avenue/layout.js';
import * as T from 'three';
import {activeTransport} from './active-transport-fixture.mjs';
import {METRO_TRACKS,metroSample,METRO_LOOP} from '../assets/drone/metro-network.js';
import {METRO_DETAIL,metroMaterials,buildMetroInfrastructure} from '../assets/drone/metro-detail.js';
import {sampleLane,vehicleSpec,vehicleOverlap} from '../assets/drone/planning/organic-lane-network.js';
const ramps=districtStreetRoutes().filter(r=>r.id.startsWith('downtown-flyover-'));
test('four directional lanes, median and long graded ramps leave actual bus-height ground clearance',()=>{
 assert.equal(HIGHWAY_WIDTH,14.2);assert(HIGHWAY_LANES[1]-HIGHWAY_LANES[0]>=3.15-1e-9);assert(HIGHWAY_WIDTH/2-HIGHWAY_LANES[1]>1.2);assert(HIGHWAY_LANES[0]-HIGHWAY_MEDIAN/2>1.2);
 assert(HIGHWAY_DECK-HIGHWAY_DEPTH-.058>5.8);
 for(const r of ramps){assert(r.path.length>70);let grade=0;for(let i=1;i<r.path.points.length;i++){const a=r.path.points[i-1],b=r.path.points[i];grade=Math.max(grade,Math.abs(a.y-b.y)/Math.hypot(a.x-b.x,a.z-b.z))}assert(grade<.116,r.id+' '+grade)}
 // Palm Avenue crosses beneath the high deck on its actual existing grade, not on a floating bridge.
 const palm=roadRoutes().find(r=>r.a.id==='tech'&&r.b.id==='studio'),p=samplePath(palm.path,.75),hit=nearestPathPoint(p,downtownHighway);
 assert(hit.distance<HIGHWAY_WIDTH/2);assert.equal(closestRoad({...p,y:p.y+.10,levelAware:true}).y,.058);
 const top={x:hit.x,z:hit.z,y:HIGHWAY_DECK+.10,levelAware:true};assert.equal(closestRoad(top).y,HIGHWAY_DECK);assert.equal(walkSurface(top.x,top.z,{priorY:HIGHWAY_DECK+.025}).y,HIGHWAY_DECK);
});
test('Active road vehicle volumes clear the actual constructed metro supports, deck and swept passenger carriages',()=>{
 const f=activeTransport({mesh:true}),oldDoc=globalThis.document;
 globalThis.document={createElement:()=>({width:640,height:160,getContext:()=>({fillRect(){},fillText(){}})})};
 const root=new T.Group();f.scene.add(root);const M=metroMaterials(),colliders=[],railPillars=[],signTextures=[];
 const metro=buildMetroInfrastructure({scene:f.scene,root,lite:true,materials:M,colliders,railPillars,signTextures});
 try{
  assert.equal(metro.stats.stations,8);assert(railPillars.length>80);assert.equal(railPillars.length,metro.stats.piers);
  f.scene.updateMatrixWorld(true);
  const train={w:METRO_DETAIL.carWidth,l:METRO_DETAIL.carLength,h:METRO_DETAIL.carHeight},cells=new Map();
  const put=(p)=>{const k=Math.floor(p.x/8)+','+Math.floor(p.z/8),l=cells.get(k)||[];l.push(p);cells.set(k,l)};
  for(const t of METRO_TRACKS)for(let d=0;d<t.path.length;d+=.5)put({...metroSample(t.path,d),visible:true});
  // Indexed actual rendered triangles: same vertical intersection as a ray,
  // without walking the entire 1.5km rail mesh for each local travel sample.
  const triCells=new Map(),V=new T.Vector3(),cell=5;let triangles=0;
  root.traverse(o=>{if(!o.isMesh||o.isInstancedMesh)return;const attr=o.geometry.attributes.position,ind=o.geometry.index;
   for(let i=0;i<(ind?.count??attr.count);i+=3){const pts=[0,1,2].map(j=>{V.fromBufferAttribute(attr,ind?ind.getX(i+j):i+j).applyMatrix4(o.matrixWorld);return{x:V.x,y:V.y,z:V.z}});
    const [a,b,c]=pts,dx=b.x-a.x,dz=b.z-a.z,ex=c.x-a.x,ez=c.z-a.z,D=dx*ez-dz*ex;if(Math.abs(D)<1e-8)continue;const tri={a,b,c,dx,dz,ex,ez,D};triangles++;
    for(let x=Math.floor(Math.min(a.x,b.x,c.x)/cell);x<=Math.floor(Math.max(a.x,b.x,c.x)/cell);x++)for(let z=Math.floor(Math.min(a.z,b.z,c.z)/cell);z<=Math.floor(Math.max(a.z,b.z,c.z)/cell);z++){const k=x+','+z,list=triCells.get(k)||[];list.push(tri);triCells.set(k,list);}
   }
  });
  const blocked=(x,z,lo,hi)=>{for(const t of triCells.get(Math.floor(x/cell)+','+Math.floor(z/cell))||[]){const {a,b,c,dx,dz,ex,ez,D}=t,px=x-a.x,pz=z-a.z,u=(px*ez-pz*ex)/D,v=(dx*pz-dz*px)/D;if(u< -1e-6||v< -1e-6||u+v>1.000001)continue;const y=a.y+(b.y-a.y)*u+(c.y-a.y)*v;if(y>lo&&y<hi)return true;}return false;};
  let roadProbes=0,railPairs=0,overheadProbes=0;
  for(const l of f.network.lanes)for(let d=.45;d<l.path.length-.3;d+=.9){
   const p={...sampleLane(l.path,d),visible:true},cx=Math.floor(p.x/8),cz=Math.floor(p.z/8),shape=l.spawnTypes.includes('bus')?vehicleSpec('bus'):l.spawnTypes.includes('suv')?vehicleSpec('suv'):vehicleSpec('sedan');
   roadProbes++;
   let nearRail=false;
   for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const q of cells.get((cx+a)+','+(cz+b))||[]){
    if(Math.hypot(p.x-q.x,p.z-q.z)>shape.l/2+train.l/2+2)continue;
    nearRail=true;railPairs++;assert(!vehicleOverlap(p,q,shape,train),'actual vehicle/metro carriage envelope overlap '+l.id);
   }
   for(const b of railPillars){const q={x:(b.minX+b.maxX)/2,y:b.minY,z:(b.minZ+b.maxZ)/2,yaw:0,visible:true};
    if(Math.hypot(p.x-q.x,p.z-q.z)>shape.l/2+1.8)continue;assert(!vehicleOverlap(p,q,shape,{w:b.maxX-b.minX,l:b.maxZ-b.minZ,h:b.maxY-b.minY}),'actual metro support in active lane '+l.id);}
   // Measure real mesh headroom at the near-track lane centre and wheel-width
   // samples. Separate grades are accepted only if physical clearance exists;
   // the legacy planar road-vs-rail distance was not a valid underpass test.
   if(nearRail)for(const off of [-shape.w*.45,0,shape.w*.45]){
    const x=p.x+p.dz*off,z=p.z-p.dx*off;
    assert(!blocked(x,z,p.y+.12,p.y+shape.h),'actual metro mesh over active travel lane '+l.id);overheadProbes++;
   }
  }
  assert(roadProbes>18000&&railPairs>1000&&overheadProbes>1000);console.log('Active transport volume checks',roadProbes,'train poses',railPairs,'physical overhead rays',overheadProbes,'support boxes',railPillars.length,'metro triangles',triangles);
 }finally{
  metro.dispose();root.traverse(o=>{if(o.isMesh)o.geometry.dispose()});Object.values(M).forEach(m=>m.dispose());signTextures.forEach(t=>t.dispose());f.dispose();if(oldDoc)globalThis.document=oldDoc;else delete globalThis.document;
 }
});
test('inside and outside traffic paths run fully through each ramp and merge in the correct left-hand direction',()=>{
 const all=trafficRoutes().filter(r=>r.highway);assert.equal(all.length,4);
 for(const s of [-1,1]){
 const inner=all.find(r=>r.id==='downtown-flyover-'+s),outer=all.find(r=>r.id==='downtown-highway-outer-'+s);
 assert(inner.path.length>290&&outer.path.length>290);
 for(const i of [0,-1]){const a=inner.path.points.at(i),b=outer.path.points.at(i);assert(Math.hypot(a.x-b.x,a.z-b.z)<.001)}
 for(const r of [inner,outer]){const q=samplePath(r.path,r.path.length*.5),h=nearestPathPoint(q,downtownHighway),p=samplePath(downtownHighway,h.along);const signed=(q.x-p.x)*p.dz-(q.z-p.z)*p.dx;assert(signed*s>1.5);assert(Math.abs(signed)<6);assert.equal(q.y,HIGHWAY_DECK)}
 }
});
