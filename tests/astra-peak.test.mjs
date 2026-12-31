import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createContinentalProfile,createContinentalTerrain} from '../assets/drone/planning/continental-terrain.js';
import {southeastGeographyCandidate} from '../assets/drone/southeast-geography-candidate.js';
import {sunsetPortCoord} from '../assets/drone/sunset-port-geography.js';
import {ASTRA_PEAK,ASTRA_TRAIL_ANCHOR,createAstraPeakProfile,astraTrailPoint,planAstraShoulder,astraMapTrail,astraMapContours,astraDistance} from '../assets/drone/astra-peak-geography.js';
import {createAstraSnowfall,createAstraShoulderVisual,decorateAstraTerrain} from '../assets/drone/astra-peak-visual.js';
const base=createContinentalProfile({heightAt:()=>5,waterAt:()=>null},{geography:southeastGeographyCandidate});
const C=ASTRA_PEAK,R=C.radius,A=ASTRA_TRAIL_ANCHOR,H=106.26357857304569,dl=Math.hypot(A.x-C.x,A.z-C.z);
const out={x:(C.x-A.x)/dl,z:(C.z-A.z)/dl},tan={x:out.z,z:-out.x},half=4.1;
const tie={...A,y:H,dx:tan.x,dz:tan.z,left:{x:A.x+out.x*half,z:A.z+out.z*half,y:H},right:{x:A.x-out.x*half,z:A.z-out.z*half,y:H}};
const flat={...base,heightAt:(x,z)=>Math.hypot(x-A.x,z-A.z)<30?H-.5:base.heightAt(x,z)};
const road={sections:[tie],sample:(x,z)=>Math.abs((x-A.x)*out.x+(z-A.z)*out.z)<=half+1e-6?{y:H}:null};
const ramp=planAstraShoulder(flat,road);assert(ramp);
const p=createAstraPeakProfile(base,{shoulder:ramp});
test('highest actual 14m terrain vertex, dry measured trail and bounded unchanged terrain',()=>{
 assert.equal(p.heightAt(C.x,C.z),1450);
 let last,up=0,down=0,cross=0,length=0;
 for(let r=R;r>=0;r--){const {x,z}=astraTrailPoint(r),y=p.heightAt(x,z);assert(!p.waterAt(x,z,1.5));assert(y<=1450+1e-8);
  if(last){const d=Math.hypot(x-last.x,z-last.z),g=(y-last.y)/d,dx=(x-last.x)/d,dz=(z-last.z)/d;length+=d;up=Math.max(up,g);down=Math.min(down,g);cross=Math.max(cross,Math.abs(p.heightAt(x-dz*1.5,z+dx*1.5)-p.heightAt(x+dz*1.5,z-dx*1.5))/3);}
  last={x,y,z};
 }
 assert(up<.25&&down>-.02&&cross<.025);assert(length>9400&&length<9450);
 for(const a of [[0,0],[20000,20000],[-13916,-7585],[C.x-R-21,C.z],[C.x+R+21,C.z],[C.x,C.z-R-21],[C.x,C.z+R+21]])assert.equal(p.heightAt(...a),base.heightAt(...a));
 assert.equal(p.waterAt,base.waterAt);assert.equal(p.roadAt,base.roadAt);
 assert(p.astraVegetationBlocked(C.x,C.z,3));assert(!p.astraVegetationBlocked(0,0,3));
 console.log('physical trail grade',JSON.stringify({length,up,down,cross,summit:1450}));
});
test('pedestrian ramp bridges original 0.5m road shoulder with exact shared raycast triangles',()=>{
 assert.equal(ramp.width,3);assert.equal(ramp.length,4.5);assert(ramp.maxGrade<=.17);
 assert.equal(planAstraShoulder(flat,road,{reserve:()=>true}),null);
 assert.equal(planAstraShoulder(flat,road,{airfieldNear:()=>true}),null);
 const scene=new T.Scene(),visual=createAstraShoulderVisual(scene,ramp),ray=new T.Raycaster();
 visual.update(ramp.start);scene.updateMatrixWorld(true);
 let n=0,maxError=0;
 for(const t of ramp.triangles)for(const w of [[.34,.33,.33],[.10,.45,.45],[.45,.10,.45]]){
  const sample={x:t.reduce((s,p,i)=>s+p.x*w[i],0),z:t.reduce((s,p,i)=>s+p.z*w[i],0),y:t.reduce((s,p,i)=>s+p.y*w[i],0)};
  const q=ramp.sample(sample.x,sample.z);assert(q);ray.set(new T.Vector3(sample.x,sample.y+4,sample.z),new T.Vector3(0,-1,0));
  const hit=ray.intersectObject(visual.root,true)[0];assert(hit);
  maxError=Math.max(maxError,Math.abs(q.y-hit.point.y));n++;
 }
 assert(maxError<1e-5);
 assert.equal(ramp.sample(A.x,A.z),null);
 visual.update({x:C.x,z:C.z});assert(!visual.root.visible);visual.dispose();assert(!visual.root.parent);
 console.log('ramp exact shared raycast',JSON.stringify({n,maxError,grade:ramp.maxGrade,triangles:ramp.triangles.length}));
});
test('map contour and walk line share actual sampled coordinates',()=>{
 const contours=astraMapContours(p.heightAt);
 assert.equal(contours.length,6);for(const c of contours){assert.equal(c.points.length,72);for(const pt of c.points)assert(p.heightAt(pt.x,pt.z)>=c.height-.001&&astraDistance(pt.x,pt.z)<=R);}
 const trail=astraMapTrail(p.heightAt,ramp);
 assert.deepEqual(trail[0],ramp.start);assert.deepEqual(trail[1],ramp.end);assert.equal(trail.at(-1).x,C.x);assert.equal(trail.at(-1).z,C.z);assert.equal(trail.at(-1).y,C.height);
});
test('streamed low tier physical terrain matches highest peak and slope at shared grid',()=>{
 const scene=new T.Scene(),terrain=createContinentalTerrain(scene,{profile:p,tier:'low',photoFoliage:false});
 try{terrain.update({x:C.x,y:1454,z:C.z});scene.updateMatrixWorld(true);
  let max=-Infinity,meshCount=0;const world=new T.Vector3();
  terrain.root.traverse(o=>{if(o.name==='Continental terrain (sampled physical floor)'){assert(o.geometry.hasAttribute('airAstraCoord'));const a=o.geometry.attributes.position;for(let i=0;i<a.count;i++){world.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);max=Math.max(max,world.y);}meshCount++;}});
  assert(meshCount>0);assert.equal(max,1450);assert.equal(terrain.renderedHeightAt(C.x,C.z),1450);
 }finally{terrain.dispose();}
});
test('summit snow GPU draw only near high ground and respects manual snow mode',()=>{
 const scene=new T.Scene(),snow=createAstraSnowfall(scene,{profile:p,tier:'low'});
 snow.update({x:0,y:5,z:0},1,'clear');assert.deepEqual(snow.stats,{active:false,count:0,draws:0});
 snow.update({x:C.x,y:1456,z:C.z},2,'clear');assert.deepEqual(snow.stats,{active:true,count:180,draws:1});
 snow.setTier('high');assert.equal(snow.stats.count,820);snow.update({x:C.x,y:1600,z:C.z},3,'clear');assert.equal(snow.stats.draws,0);
 snow.update({x:C.x,y:1456,z:C.z},4,'snow');assert.equal(snow.stats.draws,0);
 snow.update({x:C.x,y:1456,z:C.z},5,'clear');assert.equal(snow.stats.draws,1);snow.dispose();assert.equal(scene.children.length,0);
});
test('material decoration composes with the existing map and normal chunks',()=>{
 const shader={vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};
 decorateAstraTerrain(shader);
 assert(shader.vertexShader.includes('attribute vec2 airAstraCoord'));
 assert(shader.fragmentShader.includes('roughnessFactor=mix(roughnessFactor,.89+.035*airAstraMicro,airAstraSnow)'));
 assert(shader.fragmentShader.includes('normal=normalize(mix(normal,nonPerturbedNormal'));
 assert(shader.fragmentShader.includes('float airAstraSnow=0.'));
});

test('live Sunset Port earthworks, water and native map terrain coexist unchanged',()=>{
 const port=createContinentalProfile({heightAt:()=>5,waterAt:()=>null},{geography:southeastGeographyCandidate,sunsetPortDetail:true});
 const withAstra=createAstraPeakProfile(port,{shoulder:ramp});
 let samples=0;
 for(let u=-700;u<=700;u+=70)for(let v=-4500;v<=650;v+=70){
  const {x,z}=sunsetPortCoord(u,v);
  assert.equal(withAstra.heightAt(x,z),port.heightAt(x,z));
  assert.deepEqual(withAstra.continentSample(x,z),port.continentSample(x,z));
  assert.deepEqual(withAstra.waterAt(x,z,.34),port.waterAt(x,z,.34));
  assert(!withAstra.astraVegetationBlocked(x,z,3));samples++;
 }
 console.log('Sunset Port exact coexistence samples',samples);
});

test('mixed alpine visual edges share exact 14m vertices and horizon rectangles never overlap',()=>{
 const scene=new T.Scene(),terrain=createContinentalTerrain(scene,{profile:p,tier:'high',photoFoliage:false});
 const a=astraTrailPoint(2500),player={x:a.x,z:a.z,y:p.heightAt(a.x,a.z)+330};
 try{
  for(let i=0;i<95;i++){terrain.prepare(player,{frameToken:i});terrain.update(player,{frameToken:i});}
  const map=new Map(),bounds=[];
  for(const tile of terrain.root.children){
   const mesh=tile.children.find(o=>o.isMesh&&o.geometry.userData.surfaceIndexCount);
   if(!mesh)continue;const g=mesh.geometry,pts=[],norm=g.attributes.normal,pos=g.attributes.position,lim=g.userData.surfaceVertexCount;
   let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity;
   for(let i=0;i<lim;i++){const x=pos.getX(i)+tile.position.x,z=pos.getZ(i)+tile.position.z,y=pos.getY(i);minX=Math.min(minX,x);maxX=Math.max(maxX,x);minZ=Math.min(minZ,z);maxZ=Math.max(maxZ,z);pts.push({x,z,y,n:[norm.getX(i),norm.getY(i),norm.getZ(i)]});}
   bounds.push({minX,maxX,minZ,maxZ,visual:tile.name.startsWith('Continental aerial')});
   const parts=tile.name.match(/Continental physical tile (-?\d+),(-?\d+) L(\d+)/);
   if(parts&&g.userData.astraSkirt)map.set(parts[1]+','+parts[2],{i:+parts[1],j:+parts[2],lod:+parts[3],pts,minX,maxX,minZ,maxZ,mask:g.userData.astraSkirt.mask});
  }
  let mixed=0,pairs=0;
  for(const t of map.values())for(const [dx,dz,side]of [[1,0,1],[0,1,2]]){
   const n=map.get((t.i+dx)+','+(t.j+dz));if(!n)continue;const a=t.pts.filter(p=>dx?p.x===t.maxX:p.z===t.maxZ).sort((p,q)=>dx?p.z-q.z:p.x-q.x),b=n.pts.filter(p=>dx?p.x===n.minX:p.z===n.minZ).sort((p,q)=>dx?p.z-q.z:p.x-q.x);
   assert.deepEqual(a,b);assert(t.mask&(1<<side));pairs+=a.length;if(t.lod!==n.lod)mixed++;
  }
  assert(mixed>0&&pairs>0);
  let intersections=0;for(let i=0;i<bounds.length;i++)for(let j=i+1;j<bounds.length;j++){const a=bounds[i],b=bounds[j];if(!(a.visual||b.visual))continue;if(Math.min(a.maxX,b.maxX)-Math.max(a.minX,b.minX)>1.e-6&&Math.min(a.maxZ,b.maxZ)-Math.max(a.minZ,b.minZ)>1.e-6)intersections++;}
  assert.equal(intersections,0);assert(bounds.some(a=>a.visual));
  console.log('alpine exact mixed LOD edges & horizon disjoint',JSON.stringify({mixed,pairs,intersections,tiles:terrain.stats.loaded,horizon:terrain.stats.horizon.loaded,triangles:terrain.stats.triangles}));
 }finally{terrain.dispose();}
});

test('non-alpine streamed near and distant terrain index/vertex/normal/color geometry remains exact',()=>{
 const at={x:20000,z:20000,y:base.heightAt(20000,20000)+340};
 function snapshot(profile){const scene=new T.Scene(),terrain=createContinentalTerrain(scene,{profile,tier:'low',photoFoliage:false});try{
  for(let i=0;i<10;i++){terrain.prepare(at,{frameToken:i});terrain.update(at,{frameToken:i});}
  return terrain.root.children.map(tile=>{const mesh=tile.children.find(o=>o.isMesh&&o.geometry.userData.surfaceIndexCount);if(!mesh)return null;const g=mesh.geometry;return {name:tile.name,position:[...tile.position],attrs:Object.fromEntries(['position','normal','color','uv','airCoastStyle'].map(k=>[k,Array.from(g.attributes[k].array)])),index:Array.from(g.index.array),surface:g.userData.surfaceIndexCount};}).filter(Boolean).sort((a,b)=>a.name.localeCompare(b.name));
 }finally{terrain.dispose();}}
 const before=snapshot(base),after=snapshot(p);assert(before.length>5);assert.deepEqual(after,before);
 console.log('exact non-alpine geometry meshes/indices',JSON.stringify({meshes:before.length,indices:before.reduce((s,o)=>s+o.index.length,0)}));
});
