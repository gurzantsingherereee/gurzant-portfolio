import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createAuthoredCityLookup} from '../assets/drone/authored-city-lookup.js';
const names={bazaar:'old-bazaar-original-art',downtown:'coastal-downtown-stage1',downtownHost:'original-downtown-glb-host'};
function group(name){const g=new T.Group();g.name=name;return g;}
function fixture(){
 const scene=new T.Scene(),districts={};
 for(let i=0;i<12;i++){
  const g=group('streamed-other-district-'+i);scene.add(g);
  for(let k=0;k<14;k++){const b=group('other-building');g.add(b);for(let j=0;j<4;j++)b.add(group('other-window'));}
 }
 let globalQueries=0;const before=scene.getObjectByName;
 scene.getObjectByName=function(...args){globalQueries++;return before.apply(this,args)};
 const fast=createAuthoredCityLookup(scene,{bazaar:()=>districts.bazaar,downtown:()=>districts.downtown}),legacy=createAuthoredCityLookup(scene);
 const assertState=()=>{for(const key of Object.keys(names)){const old=legacy[key](),count=globalQueries;assert(fast[key]()===old,key);assert.equal(globalQueries,count,'owned lookup must not traverse whole city');}};
 return{scene,districts,fast,legacy,assertState,get globalQueries(){return globalQueries}};
}
test('owned district lookups match legacy through actual owner mount, decode, nested host, detach, remount and replacement',()=>{
 const f=fixture(),{scene,districts,assertState}=f;
 // Lazy creative districts are not mounted. No negative cache.
 for(let i=0;i<20;i++)assertState();
 districts.bazaar=group(names.bazaar);scene.add(districts.bazaar);assertState();
 districts.downtown=group(names.downtown);scene.add(districts.downtown);assertState();
 const host=group(names.downtownHost);districts.downtown.add(host);assertState();
 host.removeFromParent();assertState();
 const inner=group('new authored container');districts.downtown.add(inner);inner.add(host);assertState();
 inner.removeFromParent();assertState();
 districts.downtown.removeFromParent();assertState();
 scene.add(districts.downtown);districts.downtown.add(inner);assertState();
 districts.downtown.name='renamed test object';assertState();districts.downtown.name=names.downtown;assertState();
 districts.downtown.removeFromParent();districts.downtown=group(names.downtown);scene.add(districts.downtown);assertState();
 districts.bazaar.removeFromParent();districts.bazaar=null;assertState();
 // A legacy fixture/external test without owner options still uses its
 // original name-resolution behavior, including nested host roots.
 assert.equal(f.legacy.downtown(),districts.downtown);assert.equal(f.legacy.bazaar(),undefined);
});
test('320 view updates pending stream and host decode preserve actual root identities with no global recursive owner lookup',()=>{
 const f=fixture(),{scene,districts,fast,legacy}=f;
 const baseline=[],candidate=[];let refs=0;
 for(let i=0;i<320;i++){
  if(i===30){districts.bazaar=group(names.bazaar);scene.add(districts.bazaar);}
  if(i===80){districts.downtown=group(names.downtown);scene.add(districts.downtown);}
  if(i===200){districts.downtown.userData.legacyHighwayTrianglesRemoved=0;districts.downtown.add(group(names.downtownHost));}
  if(i===260)districts.downtown.removeFromParent();
  if(i===270)scene.add(districts.downtown);
  let t=performance.now(),a=Object.keys(names).map(k=>legacy[k]());baseline.push(performance.now()-t);
  const count=f.globalQueries;t=performance.now();let b=Object.keys(names).map(k=>fast[k]());candidate.push(performance.now()-t);
  assert(b.every((v,j)=>v===a[j]),'live owner reference parity');assert.equal(f.globalQueries,count);refs+=b.filter(Boolean).length;
 }
 assert(refs>400);
 console.log(JSON.stringify({updates:320,refs,legacyGlobalQueries:f.globalQueries,ownedGlobalQueries:0,legacyMs:baseline.reduce((a,b)=>a+b,0),ownedMs:candidate.reduce((a,b)=>a+b,0),fixture:'synthetic scene lifecycle only'}));
});
