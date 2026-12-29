// Original forest visual module: deterministic cuts, measured envelopes,
// exact surveyed transforms, LOD budgets and shared resource lifetime.
import assert from 'node:assert/strict';
import * as T from 'three';
import {createForestPrototypes,createForestVegetation,FOREST_BUDGETS,FOREST_PLANT_DIMENSIONS,normalizeForestPlacements,selectForest} from '../assets/drone/forest-vegetation.js';
import {generateForestAtlas,FOREST_TEXTURE_BYTES,FOREST_TEXTURE_MIP_BYTES} from '../assets/drone/forest-foliage.js';
const data=generateForestAtlas(),data2=generateForestAtlas();assert.deepEqual(data,data2);
assert.equal(data.length,FOREST_TEXTURE_BYTES);
const alphaCover=[];
for(let j=0;j<8;j++){let alpha=0,solid=0;for(let y=0;y<128;y++)for(let x=0;x<128;x++){const w=(j%4)*128+x,z=(j/4|0)*128+y,a=data[((255-z)*512+w)*4+3];if(a>85)alpha++;if(a>250)solid++;if(x<3||x>=125||y<3||y>=125)assert.equal(a,0,'tile gutters clean');}assert(alpha>1000&&alpha<128*128*.85,'cutout not rectangle');alphaCover.push(+((alpha/16384)*100).toFixed(2));}
const prototypes=createForestPrototypes(),triangles={};
for(const [kind,lods] of prototypes)for(const [level,geos] of Object.entries(lods)){
 const d=FOREST_PLANT_DIMENSIONS[kind];let tris=0;
 for(const g of Object.values(geos)){const p=g.attributes.position,n=g.attributes.normal;tris+=p.count/3;
  assert.equal(p.count%3,0);for(let i=0;i<p.count;i++){assert(Math.hypot(p.getX(i),p.getZ(i))<=d.radius+1e-5,'surveyed radius invariant');assert(p.getY(i)<=d.height+1e-5&&p.getY(i)>=-.09);assert(Math.abs(Math.hypot(n.getX(i),n.getY(i),n.getZ(i))-1)<1e-4,'valid unit surface normal');}g.dispose();
 }triangles[kind+' '+level]=tris;if(level==='near')assert(tris<1900);if(level==='mid')assert(tris<450);if(level==='far')assert(tris===2);if(level==='farAerial')assert(tris===14);if(level==='under')assert(tris<90);
}
const scene=new T.Scene(),rows=[],kinds=['pine','fir','broadleaf'];for(let z=-160;z<180;z+=5)for(let x=-160;x<180;x+=5){if(Math.abs(x)<4)continue;rows.push({id:'t'+x+':'+z,x,y:2+(x+160)*.003,z,kind:kinds[(Math.abs(x+z)/5)%3|0],scale:[.75,.94,1.04]});}
for(let i=0;i<310;i++)rows.push({id:'f'+i,x:Math.sin(i*5)*40,z:Math.cos(i*3)*40,y:2,kind:i%2?'fern':'shrub'});
const norm=normalizeForestPlacements(rows);
assert.throws(()=>normalizeForestPlacements([{x:0,y:0,z:0,id:'x'},{x:0,y:0,z:0,id:'x'}]));
assert.throws(()=>normalizeForestPlacements([{x:0,y:0,z:'x'}]));
const forest=createForestVegetation(scene,rows),camera=new T.PerspectiveCamera(64,1.75,.1,700);const outputs=[];
for(const tier of ['high','medium','low'])for(const [height,pos,target] of [[2,[0,4,0],[0,4,-60]],[77,[0,79,70],[0,2,0]]]){
 camera.position.set(...pos);camera.lookAt(...target);camera.updateMatrixWorld(true);
 const context={player:{x:pos[0],y:pos[1],z:pos[2]},height};
 const selected=selectForest(norm,camera,tier,context);forest.update(camera,tier,context);
 const b=FOREST_BUDGETS[tier],stats={...forest.stats},ids=Object.values(selected).flat();assert.equal(new Set(ids).size,ids.length);assert.equal(stats.active,ids.length);
 for(const name of ['near','mid','far','under'])assert(stats[name]<=b[name],tier+' '+name);
 if(height>55){assert.equal(stats.near,0);assert.equal(stats.under,0);}
 const exact=new Map(Object.entries(selected).map(([name,v])=>[name,new Set(v.map(i=>norm[i].id))]));
 const mat=new T.Matrix4(),v=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3(),set=new Set();let count=0,draws=0,shadows=0;
 forest.root.traverse(o=>{if(!o.isInstancedMesh)return;const lod=o.userData.forestLOD,which=o.userData.instanceIds;assert.equal(o.count,which.length);assert(o.count<=o.instanceMatrix.count);assert.equal(o.visible,o.count>0);
  for(let i=0;i<o.count;i++){const id=which[i],p=norm.find(x=>x.id===id);set.add(id);assert(exact.get(lod).has(id));o.getMatrixAt(i,mat);mat.decompose(v,q,s);
   assert(Math.abs(v.x-p.x)<1e-5&&Math.abs(v.y-p.y)<1e-5&&Math.abs(v.z-p.z)<1e-5);assert(p.scale.every((x,i)=>Math.abs(x-s.getComponent(i))<1e-5));
   if(lod==='far'&&height<27){const facing=new T.Vector3(0,0,1).applyQuaternion(q),toward=new T.Vector3(camera.position.x-p.x,0,camera.position.z-p.z).normalize();assert(facing.dot(toward)>.9999,'side-view far silhouette faces observer');}
  }const tris=o.geometry.attributes.position.count/3;count+=o.count*tris;if(o.visible)draws++;if(o.castShadow){assert.equal(lod,'near');assert.notEqual(tier,'low');shadows+=o.count*tris;}
 });
 assert.equal(stats.farMode,height>=27?'aerial canopy':'facing silhouette');
 assert.equal(set.size,ids.length);assert.equal(count,stats.triangles);assert.equal(draws,stats.draws);assert.equal(shadows,stats.shadowTriangles);assert(stats.triangles<170000);assert(stats.draws<=23);
 const n=forest.stats.updates;for(let i=0;i<40;i++)forest.update(camera,tier,context);assert.equal(forest.stats.updates,n,'stationary viewport does not reupload matrices');
 outputs.push({tier,height,...stats});
}
let mats=0,disposeTextures=0,disposeGeo=0;const materials=new Set(),geometries=new Set();forest.root.traverse(o=>{if(o.isInstancedMesh){materials.add(o.material);geometries.add(o.geometry);}});
for(const m of materials){m.addEventListener('dispose',()=>mats++);m.map?.addEventListener('dispose',()=>disposeTextures++);}for(const g of geometries)g.addEventListener('dispose',()=>disposeGeo++);
forest.dispose();forest.dispose();assert.equal(scene.children.length,0);assert.equal(mats,2);assert.equal(disposeTextures,2);assert.equal(disposeGeo,geometries.size);
console.log(JSON.stringify({atlasBytes:FOREST_TEXTURE_BYTES,atlasMipBytes:FOREST_TEXTURE_MIP_BYTES,alphaCoveragePercent:alphaCover,triangles,outputs},null,2));
