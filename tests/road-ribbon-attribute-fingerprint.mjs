// Real road, metro and graded/profiled geometry plus index boundary witnesses.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {METRO_LOOP,METRO_TRACKS} from '../assets/drone/metro-network.js';
import {organicRoads} from '../assets/drone/planning/organic-plan.js';
import {path} from '../assets/drone/traffic-paths.js';
const filename=process.argv.find(a=>a.startsWith('--module='))?.slice(9)||'road-ribbon.js';
const {roadRibbon,gradedRoadRibbon,profiledRoadRibbon}=await import(new URL('../assets/drone/'+filename,import.meta.url));
const h=createHash('sha256'),times=[];let count=0,vertices=0,indices=0,wide=0;
const append=v=>h.update(Buffer.from(v.buffer,v.byteOffset,v.byteLength));
function proof(g){
 assert(g);for(const k of Object.keys(g.attributes).sort()){h.update(k);append(g.attributes[k].array);}h.update(g.index.array.constructor.name);append(g.index.array);
 h.update(JSON.stringify([g.boundingSphere.center.toArray(),g.boundingSphere.radius,g.boundingBox.min.toArray(),g.boundingBox.max.toArray()]));vertices+=g.attributes.position.count;indices+=g.index.count;wide+=g.index.array instanceof Uint32Array?1:0;count++;g.dispose();
}
const start=performance.now();
for(const route of [METRO_LOOP,...METRO_TRACKS.map(t=>t.path)]){
 for(const [width,offset,y,depth] of [[7.4,0,5.59,.62],[.17,-.72,5.655,.035],[.065,.72,5.715,.08],[1.2,-3,2,0]])proof(roadRibbon(route,width,offset,y,depth))
}
for(const r of organicRoads){
 proof(gradedRoadRibbon(r.path,r.width||8,.3,.04,.21));
 proof(profiledRoadRibbon(r.path,r.width||8,d=>(r.width||8)*(1+.1*Math.sin(d/8)),.2,.08,.1));
}
// Three uses Uint32 at index 65535 (fixed primitive-restart sentinel).
for(const n of [10922,10923,10924,32767,32768]){
 const route=path(Array.from({length:n},(_,i)=>({x:i*.15,y:.1,z:Math.sin(i*.002)})));
 proof(roadRibbon(route,2,.2,.058,n>30000?0:.09));
}
const digest=h.digest('hex'),expected=process.argv.find(a=>a.startsWith('--expect='))?.slice(9);
if(expected)assert.equal(digest,expected);console.log(JSON.stringify({digest,count,vertices,indices,wide,elapsedMs:performance.now()-start}));
