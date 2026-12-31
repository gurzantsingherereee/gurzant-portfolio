// Independent exact comparison. BASELINE points to the unmodified source checkout.
import * as T from 'three';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {gunzipSync} from 'node:zlib';import fs from 'node:fs';import {ORGANIC_CITY as plan} from '../assets/drone/planning/organic-plan.js';import {createOrganicTerrainProfile,createOrganicTerrain} from '../assets/drone/planning/organic-terrain.js';import {damScope} from '../assets/drone/planning/mountain-dam-geography.js';import {planMountainForest} from '../assets/drone/planning/mountain-geography.js';
const oldPath=process.env.DAM_BASELINE||'../../air-dam-baseline';const base=new URL(oldPath+'/',import.meta.url);const old=await import(new URL('assets/drone/planning/organic-terrain.js',base)),oldPlan=(await import(new URL('assets/drone/planning/organic-plan.js',base))).ORGANIC_CITY,oldForest=(await import(new URL('assets/drone/planning/mountain-geography.js',base))).planMountainForest;
const digest=a=>createHash('sha256').update(Buffer.from(a.buffer,a.byteOffset,a.byteLength)).digest('hex');
for(const lite of [true,false]){
 const sceneA=new T.Scene(),sceneB=new T.Scene(),aP=old.createOrganicTerrainProfile(oldPlan),bP=createOrganicTerrainProfile(plan),a=old.createOrganicTerrain(sceneA,oldPlan,{profile:aP,lite,reservoirVisuals:false}),b=createOrganicTerrain(sceneB,plan,{profile:bP,lite,reservoirVisuals:false});
 const attrsA=a.ground.geometry.attributes,attrsB=b.ground.geometry.attributes;
 const coords=new Map();for(let i=0;i<attrsB.position.count;i++)coords.set(attrsB.position.getX(i)+':'+attrsB.position.getZ(i),i);
 let comp=0,missing=0,changed=0;
 for(let i=0;i<attrsA.position.count;i++){const x=attrsA.position.getX(i),z=attrsA.position.getZ(i);if(damScope(x,z,30))continue;const j=coords.get(x+':'+z);if(j===undefined){missing++;continue}comp++;for(const k of Object.keys(attrsA)){const a=attrsA[k],b=attrsB[k];for(let n=0;n<a.itemSize;n++)if(!Object.is(a.array[i*a.itemSize+n],b.array[j*b.itemSize+n]))changed++}}
 let sampleCount=0;for(let x=-800;x<=800;x+=13.23)for(let z=-780;z<=800;z+=11.71){if(damScope(x,z,30))continue;sampleCount++;assert.deepEqual(aP.waterAt(x,z),bP.waterAt(x,z));assert.equal(aP.heightAt(x,z),bP.heightAt(x,z))}
 const names=['Northern mountain reservoir','Western sea','Upper Capital river continuous terrain-clipped reach','Capital mountain cascade physical water','Capital upper mountain pool physical water','Capital tributary mountain spring','Capital tributary descending cascade'];
 for(const n of names){const g=a.root.getObjectByName(n).geometry.attributes.position.array,h=b.root.getObjectByName(n).geometry.attributes.position.array;assert.equal(digest(g),digest(h),n)}
 const original=oldForest(aP),fresh=planMountainForest(bP);const wanted=original.filter(p=>!damScope(p.x,p.z,p.radius+1));assert.deepEqual(fresh,wanted);
 console.log({lite,priorVerticesCompared:comp,missing,changed,sampleCount,oldWaterMeshes:names.length,originalForest:original.length,retainedForest:fresh.length,removed:original.filter(p=>damScope(p.x,p.z,p.radius+1)).map(p=>p.id)});assert.equal(missing,0);assert.equal(changed,0);a.dispose();b.dispose();
}
const name='assets/drone/planning/organic-lane-cache-data.json.gz';
const a=JSON.parse(gunzipSync(fs.readFileSync(new URL(name,base)))),b=JSON.parse(gunzipSync(fs.readFileSync(new URL('../'+name,import.meta.url))));console.log('Cache fields',Object.keys(a));for(const k of Object.keys(a))if(!['fingerprint','checksum'].includes(k))assert.deepEqual(a[k],b[k],k);
