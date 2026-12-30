import assert from 'node:assert/strict';import test from 'node:test';import * as T from 'three';
import {createContinentalTerrain,createContinentalProfile} from '../assets/drone/planning/continental-terrain.js';
import {createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {CORAL_COVE} from '../assets/drone/coral-coast-geography.js';
const grad=()=>({addColorStop(){}}),ctx=new Proxy({createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},createRadialGradient:grad,createLinearGradient:grad},{get:(o,k)=>k in o?o[k]:()=>{}});
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>ctx})};
test('skirt side normals never contaminate top or shared LOD rim normals',()=>{
 const scene=new T.Scene(),profile=createContinentalProfile(createOrganicTerrainProfile(ORGANIC_CITY)),terrain=createContinentalTerrain(scene,{profile,tier:'low'}),p={...CORAL_COVE,y:150};
 for(let i=0;i<60;i++)terrain.update(p,{frameToken:i});scene.updateMatrixWorld(true);
 const shared=new Map();let pairs=0,maxDifference=0,skirts=0;
 terrain.root.traverse(o=>{
  if(!o.name.startsWith('Continental terrain ('))return;
  const g=o.geometry,n=g.attributes.normal,a=g.attributes.position,{surfaceVertexCount:count,surfaceIndexCount:ic}=g.userData;
  assert(count>0&&ic>0&&g.index.count>ic);
  for(let i=ic;i<g.index.count;i++){assert(g.index.array[i]>=count);skirts++}
  for(let i=0;i<ic;i++)assert(g.index.array[i]<count);
  const b=g.boundingBox||(()=>{g.computeBoundingBox();return g.boundingBox})();const ox=o.parent.position.x,oz=o.parent.position.z;
  for(let i=0;i<count;i++){const x=a.getX(i),z=a.getZ(i);if(x!==b.min.x&&x!==b.max.x&&z!==b.min.z&&z!==b.max.z)continue;const key=(ox+x)+':'+(oz+z),v=[n.getX(i),n.getY(i),n.getZ(i)],prev=shared.get(key);
   if(prev){pairs++;maxDifference=Math.max(maxDifference,Math.hypot(v[0]-prev[0],v[1]-prev[1],v[2]-prev[2]));}else shared.set(key,v);}
 });
 assert(pairs>100&&skirts>100);assert(maxDifference<1e-5);console.log({pairs,maxDifference,skirtIndexCount:skirts});terrain.dispose();
});
