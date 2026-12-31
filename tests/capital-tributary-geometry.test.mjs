import test from 'node:test';import assert from 'node:assert/strict';import * as T from 'three';
import {ORGANIC_CITY as plan} from '../assets/drone/planning/organic-plan.js';
import {createOrganicTerrainProfile,createOrganicTerrain,auditOrganicTerrain} from '../assets/drone/planning/organic-terrain.js';
import {tributarySection,tributaryDistance,tributaryLevel,tributaryScope,TRIBUTARY_SECTIONS,TRIBUTARY_JOIN_X,TRIBUTARY_CLIP_PAD,tributaryGeometrySections} from '../assets/drone/planning/north-tributary-geography.js';
import {grassMeshHeight} from '../assets/drone/grass-detail.js';
import {createRenderedBedSampler,createSwimNavigation} from '../assets/drone/swim-navigation.js';
import {CAPITAL_TRIBUTARY_POOL_BANK,capitalRiverSwimTerrain} from '../assets/drone/capital-river-swim.js';
import {LIMITS} from '../assets/drone/flight.js';
const names=['Upper Capital river continuous terrain-clipped reach','Capital mountain cascade physical water','Capital upper mountain pool physical water','Capital tributary mountain spring','Capital tributary descending cascade'];
for(const lite of [true,false])test('actual source spring, descending tributary and equal-level main river merge '+(lite?'Low':'High'),()=>{
 const scene=new T.Scene(),profile=createOrganicTerrainProfile(plan),terrain=createOrganicTerrain(scene,plan,{profile,lite,reservoirVisuals:false}),meshes=names.map(n=>terrain.root.getObjectByName(n)),ray=new T.Raycaster();
 try{
  assert(meshes.every(Boolean));scene.updateMatrixWorld(true);
  const sample=(x,z,objects=meshes)=>{ray.set(new T.Vector3(x,120,z),new T.Vector3(0,-1,0));return ray.intersectObjects(objects,false)};
  let centers=0,columns=0,minDepth=Infinity,maxError=0,overlaps=0,clipEdges=0,area=0,triangles=0,wetMismatch=0,groundMismatch=0;const dryMismatches=[];
  for(let x=269;x<=434;x+=.5){const [,z]=tributarySection(x),w=profile.waterAt(x,z),hits=sample(x,z);assert.equal(w?.kind,'river',JSON.stringify({x,z,w,lite}));assert(hits.length,JSON.stringify({x,z,lite}));const y=grassMeshHeight(terrain.ground,terrain.stats.grid,x,z),depth=hits[0].point.y-y;
   assert(depth>.05,JSON.stringify({x,z,depth,lite}));minDepth=Math.min(minDepth,depth);maxError=Math.max(maxError,Math.abs(hits[0].point.y-(w.level-.012)));centers++;
  }
  for(let x=260.13;x<=437;x+=.9){const [,cz]=tributarySection(x);for(let z=cz-18.37;z<=cz+18;z+=.9){
   const w=profile.waterAt(x,z),hits=sample(x,z),h=grassMeshHeight(terrain.ground,terrain.stats.grid,x,z);
   if(tributaryScope(x,z,16)&&Math.abs(profile.heightAt(x,z)-h)>1e-6)groundMismatch++;
   if(!!w!==!!hits.length){wetMismatch++;if(dryMismatches.length<5)dryMismatches.push({x,z,w,h,hits:hits.length})}
   if(!hits.length)continue;
   assert(w?.kind==='river');const y=hits[0].point.y;maxError=Math.max(maxError,Math.abs(y-(w.level-.012)));
   if(new Set(hits.map(a=>a.object.name)).size>1)overlaps++;
   assert(y>=h-1e-4);columns++;
  }}
  const parents=[],vertices=new Map();const root=k=>{while(parents[k]!==k){parents[k]=parents[parents[k]];k=parents[k]}return k;};
  for(const [i,m] of meshes.entries()){
   const a=m.geometry.attributes.position.array;
   for(let k=0;k<a.length;k+=9){const id=parents.length;parents.push(id);triangles++;for(let j=0;j<9;j+=3){const x=a[k+j],y=a[k+j+1],z=a[k+j+2],key=[x,y,z].join(':');
    if(vertices.has(key))parents[root(id)]=root(vertices.get(key));else vertices.set(key,id);
    if(i>=3&&x<TRIBUTARY_JOIN_X-.001){const [,cz,w]=tributarySection(x);if(Math.abs(Math.abs(z-cz)-(w+TRIBUTARY_CLIP_PAD))<.001||Math.abs(x-tributaryGeometrySections()[0][0])<.001)clipEdges++;}
   }
   if(i===3)area+=Math.abs((a[k+3]-a[k])*(a[k+8]-a[k+2])-(a[k+6]-a[k])*(a[k+5]-a[k+2]))*.5;
   }
  }
  const components=new Set(parents.map((_,i)=>root(i))).size;
  console.log({lite,centers,columns,minDepth,maxError,overlaps,wetMismatch,groundMismatch,clipEdges,area,triangles,components,dryMismatches});
  assert.equal(components,1);assert.equal(overlaps,0);assert.equal(wetMismatch,0);assert.equal(groundMismatch,0);assert.equal(clipEdges,0);assert(maxError<.00003);assert(area>270&&area<450);
  // Actual water controller enters from a dry terrain-backed bank, follows
  // the spring, dives and returns, and cannot swim through the grade break.
  const site=CAPITAL_TRIBUTARY_POOL_BANK,bank={x:site.x,z:site.z,y:profile.heightAt(site.x,site.z)+.025,yaw:0},domain=capitalRiverSwimTerrain(profile,LIMITS);
  assert(!profile.waterAt(bank.x,bank.z,.34));
  const nav=createSwimNavigation({terrain:domain.terrain,bounds:domain.bounds,bedAt:createRenderedBedSampler(terrain.ground,terrain.stats.grid,profile),walkFloor:(x,z)=>profile.waterAt(x,z,.34)?null:{y:profile.heightAt(x,z),kind:'ground'}});
  const swimmer=nav.entry(bank);assert(swimmer);const before={...swimmer};let distance=0;
  function move(tx,tz,{stopAtBarrier=false}={}){for(let i=0;i<400;i++){const dx=tx-swimmer.x,dz=tz-swimmer.z;if(Math.hypot(dx,dz)<.15)return true;swimmer.yaw=Math.atan2(-dx,-dz);const old={...swimmer};if(!nav.step(swimmer,{forward:1,boost:true},.06)){if(stopAtBarrier)return false;throw Error('unexpected swim barrier '+JSON.stringify(swimmer));}distance+=Math.hypot(swimmer.x-old.x,swimmer.z-old.z);}throw Error('swim timeout');}
  move(280,-450);move(275,-450);move(286,-450);
  const surface=swimmer.y;for(let i=0;i<12;i++)assert(nav.step(swimmer,{vertical:-1},.1));const depth=surface-swimmer.y;assert(depth>.7);
  for(let i=0;i<20;i++)assert(nav.step(swimmer,{vertical:1},.1));
  assert.equal(move(300,-457,{stopAtBarrier:true}),false);assert(swimmer.x<291);
  move(280,-450);move(before.x,before.z);assert(nav.exit(swimmer));console.log({lite,swimDistance:distance,diveDepth:depth,returned:[swimmer.x,swimmer.z]});
  const audit=auditOrganicTerrain(profile,{step:1.5});assert.equal(audit.wetGround.length,0);assert.equal(audit.heightIntersections.length,0);assert.equal(audit.bridges.filter(b=>b.road!=='mountain-south-lakeshore').length,8);assert(audit.bridges.find(b=>b.road==='mountain-south-lakeshore')?.minClearance>1.2);
 }finally{terrain.dispose();}
 assert.equal(scene.children.length,0);
});
