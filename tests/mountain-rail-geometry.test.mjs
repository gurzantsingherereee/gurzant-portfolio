// Independent original point/triangle implementation. The direct typed
// renderer must reproduce every guideway and station surface byte, including
// steep/fractional coordinates, vertical fascia and chunk boundaries.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createMountainRail} from '../assets/drone/mountain-rail.js';
const side=(p,o,h=0)=>({x:p.x+p.dz*o,y:p.y+h,z:p.z-p.dx*o});
function strip(rows,lo,hi,h=0){const out=[];for(let i=1;i<rows.length;i++){const a=rows[i-1],b=rows[i],al=side(a,lo,h),ar=side(a,hi,h),bl=side(b,lo,h),br=side(b,hi,h);out.push([al,bl,ar],[ar,bl,br])}return out}
function fascia(rows,off,top,depth){const out=[];for(let i=1;i<rows.length;i++){const a=side(rows[i-1],off,top),b=side(rows[i],off,top),c={...a,y:a.y-depth},d={...b,y:b.y-depth};out.push([a,c,b],[b,c,d])}return out}
function oldGeometry(tris){const pos=[],uv=[];for(const [a,b,c] of tris){const rows=(b.z-a.z)*(c.x-a.x)-(b.x-a.x)*(c.z-a.z)>=0?[a,b,c]:[a,c,b];for(const p of rows){pos.push(p.x,p.y,p.z);uv.push(p.x/4,p.z/4)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();g.computeBoundingSphere();return g}
const bytes=a=>Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength);
function equalGeometry(actual,tris){
 const expected=oldGeometry(tris);
 for(const name of ['position','uv','normal'])assert(bytes(actual.attributes[name]).equals(bytes(expected.attributes[name])),name+' bytes differ');
 assert.deepEqual(actual.boundingSphere.center.toArray(),expected.boundingSphere.center.toArray());assert.equal(actual.boundingSphere.radius,expected.boundingSphere.radius);
 expected.dispose();
}
function rowsOf(points){let d=0;return points.map((p,i)=>{const a=points[Math.max(i-1,0)],b=points[Math.min(i+1,points.length-1)],l=Math.hypot(a.x-b.x,a.z-b.z)||1;if(i)d+=Math.hypot(p.x-points[i-1].x,p.z-points[i-1].z);return {...p,d,dx:(b.x-a.x)/l,dz:(b.z-a.z)/l}})}
function makePlan(streamRail){
 const rows=rowsOf(Array.from({length:121},(_,i)=>({x:-30000.037+i*5.03,z:-14500.82+3*Math.sin(i*.086)+i*2.175,y:23.31+.81*Math.sin(i*.17)}))),length=rows.at(-1).d;
 const ends=[rows[0],rows.at(-1)],stations=ends.map((p,index)=>({...p,d:index?length-14:14,index,platformY:p.y+.91,y:p.y+.91,id:'test-'+index,name:'Test rail station '+index,arrival:{...p,y:p.y+.935,walking:true,rideMode:'walk'}}));
 const approaches=ends.map((p,i)=>{const points=rowsOf(Array.from({length:9},(_,k)=>({...p,x:p.x+p.dx*(i?1:-1)*(10-k),z:p.z+p.dz*(i?1:-1)*(10-k),y:p.y+.91-.06*(8-k)})));return{points,triangles:strip(points,-1.1,1.1),start:points[0],end:points.at(-1),length:points.at(-1).d,kind:'regional rail approach'}});
 return{rows,length,stations,approaches,streamRail,chunkMetres:170,pierDs:[4,25,235,400,610].filter(d=>d<length),serviceLength:length-28,travel:35,period:84};
}
function chunksOf(plan){const chunks=[];let a=[plan.rows[0]];for(let i=1;i<plan.rows.length;i++){const p=plan.rows[i];a.push(p);if(p.d-a[0].d>=plan.chunkMetres||i===plan.rows.length-1){chunks.push(a);a=[p]}}return chunks}
function guidewayReferences(chunks){
 const result=new Map(),add=(name,tris)=>{const list=result.get(name)||[];list.push(tris);result.set(name,list)};
 for(const part of chunks){add('Continuous actual mountain rail bed',strip(part,-5.45,5.45,-.07));for(const sign of [-1,1])add('Grounded stone guideway fascia',fascia(part,sign*5.45,-.07,.57))}
 for(const lane of [-3.2,3.2]){
  for(const part of chunks)add('Curved gravel ballast',strip(part,lane-1.42,lane+1.42,.015));
  for(const gauge of [-.72,.72])for(const part of chunks){const off=lane+gauge;add('Actual continuous curved running rail',strip(part,off-.055,off+.055,.232));for(const sign of [-1,1])add('Running rail web',fascia(part,off+sign*.055,.232,.115));}
 }
 return result;
}
function checkMeshes(root,refs){
 for(const [name,triLists] of refs){const meshes=[];root.traverse(o=>{if(o.name===name&&o.isMesh)meshes.push(o)});assert.equal(meshes.length,triLists.length,name);meshes.forEach((o,i)=>equalGeometry(o.geometry,triLists[i]));}
}
test('streamed and resident rail geometry keeps exact original Float32 bytes and station meshes',()=>{
 for(const streamRail of [false,true]){
  const plan=makePlan(streamRail),rail=createMountainRail(new T.Scene(),{plan,profile:{heightAt:()=>20}});
  const chunks=chunksOf(plan);try{
   if(streamRail){assert.equal(rail.stats.activeChunks,0);rail.update(0,plan.stations[0].arrival);assert.equal(rail.stats.activeChunks,chunks.length);
    for(let i=0;i<chunks.length;i++)checkMeshes(rail.root.getObjectByName('Streamed railway physical chunk '+i),guidewayReferences([chunks[i]]));
   }else checkMeshes(rail.root,guidewayReferences(chunks));
   const refs=new Map(),add=(name,tris)=>{const list=refs.get(name)||[];list.push(tris);refs.set(name,list)};
   for(const station of plan.stations){const p=station.index?plan.rows.at(-1):plan.rows[0],sub=plan.rows.filter(q=>station.index?q.d>=plan.length-28:q.d<=28),extra={...p,x:p.x+p.dx*(station.index?3.7:-3.7),z:p.z+p.dz*(station.index?3.7:-3.7)},r=station.index?[...sub,extra]:[extra,...sub];add('Mountain station physical island',strip(r,-1.75,1.75,.91));for(const sign of [-1,1]){add('Physical platform fascia',fascia(r,sign*1.75,.91,.48));add('Platform tactile warning edge',strip(r,sign*(1.75-.18)-.055,sign*(1.75-.18)+.055,.925))}}
   for(const a of plan.approaches){add('Physical mountain station approach',a.triangles);for(const sign of [-1,1])add('Ramp stone edge',fascia(a.points,sign*1.10,0,.25));}
   checkMeshes(rail.root,refs);
   if(streamRail){rail.update(3,{x:0,z:0,y:0});assert.equal(rail.stats.activeChunks,0);assert.equal(rail.stats.removedChunks,chunks.length)}
  }finally{rail.dispose()}
 }
});
test('direct scalar bounds retain every original railway bed box value',()=>{
 const plan=makePlan(true),rail=createMountainRail(new T.Scene(),{plan,profile:{heightAt:()=>20}}),expected=[];
 for(let i=1;i<plan.rows.length;i+=3){const a=plan.rows[i-1],b=plan.rows[Math.min(plan.rows.length-1,i+2)],corners=[side(a,-5.45),side(a,5.45),side(b,-5.45),side(b,5.45)];expected.push({minX:Math.min(...corners.map(p=>p.x)),maxX:Math.max(...corners.map(p=>p.x)),minZ:Math.min(...corners.map(p=>p.z)),maxZ:Math.max(...corners.map(p=>p.z)),minY:Math.min(a.y,b.y)-.64,maxY:Math.max(a.y,b.y)-.07,kind:'Mountain rail bed'})}
 try{for(const p of plan.rows)for(const o of [-8,-5.45,0,5.45,8])for(const margin of [0,.25,8]){
  const {x,z}=side(p,o),a=expected.filter(b=>x>=b.minX-margin&&x<=b.maxX+margin&&z>=b.minZ-margin&&z<=b.maxZ+margin),b=rail.nearObstacles(x,z,margin).filter(q=>q.kind==='Mountain rail bed');
  const sort=list=>list.map(q=>JSON.stringify(q)).sort();assert.deepEqual(sort(a),sort(b));
 }}finally{rail.dispose()}
});
