// Real geometry and physical masks for the expanded natural Lakefront basin.
import assert from 'node:assert/strict';
import * as T from 'three';
import {LAKE_SHORE,lakeSigned,WATER_LEVELS,createOrganicTerrainProfile,createOrganicTerrain} from '../assets/drone/planning/organic-terrain.js';
import {grassMeshHeight} from '../assets/drone/grass-detail.js';
import {createBoatWaterQuery} from '../assets/drone/boat-navigation.js';
import {organicMinimap} from '../assets/drone/planning/organic-plan.js';
import graph from '../assets/drone/planning/organic-city-graph.json' with{type:'json'};
import arch from '../assets/drone/planning/organic-architecture-data.json' with{type:'json'};
const area=LAKE_SHORE.reduce((a,p,i)=>{const q=LAKE_SHORE[(i+1)%LAKE_SHORE.length];return a+p[0]*q[1]-p[1]*q[0]},0)/2;
assert(area>Math.PI*20*14*1.60,'new basin is <60% larger');
const removed=arch.clearanceRemoved.filter(l=>l.phase==='lake-expansion-v496'),ids=new Set(removed.map(l=>l.id));
assert.equal(removed.length,5); assert(arch.lots.every(l=>!ids.has(l.id))&&arch.colliders.every(l=>!ids.has(l.id)));
const grade=arch.lots.map(l=>({...l.bounds,y:l.building.y}));for(const l of arch.clearanceRemoved)grade.splice(l.gradeOrder,0,{...l.bounds,y:l.y});
const profile=createOrganicTerrainProfile(graph,{plots:grade,protectedBounds:arch.fixed});
let closest=Infinity,checks=0;
for(const l of [...arch.lots,...arch.fixed]){
 const b=l.bounds||l;if(b.minX>-100||b.maxX<-180||b.minZ>-20||b.maxZ<-115)continue;
 for(let i=0;i<=Math.ceil((b.maxX-b.minX)/.2);i++)for(let j=0;j<=Math.ceil((b.maxZ-b.minZ)/.2);j++){
  const x=Math.min(b.maxX,b.minX+i*.2),z=Math.min(b.maxZ,b.minZ+j*.2);closest=Math.min(closest,lakeSigned(x,z));checks++;assert(lakeSigned(x,z)>.7,'wet/overhanging retained plot: '+l.id);
 }
}
for(const a of graph.anchors)assert(!profile.waterAt(a.x,a.z,.45),'wet landing '+a.id);
const boats=createBoatWaterQuery({terrain:profile,queryBoxes:()=>[]});
for(const yaw of [0,Math.PI/2,Math.PI,3*Math.PI/2])assert(boats.inspect({x:-140,z:-69,yaw}).ok,'deeper central lake hull navigation');
assert(!profile.surfaceAt(-140,-69),'walk floor erroneously exists in lake');
const fakeDoc={createElementNS(_,name){return{name,attrs:{},children:[],setAttribute(k,v){this.attrs[k]=v},append(...v){this.children.push(...v)}}}};
const map=organicMinimap(fakeDoc).svg;
assert(map.children.some(n=>n.name==='polygon'&&n.attrs.points===LAKE_SHORE.map(p=>p.join(',')).join(' ')),'minimap not actual water footprint');
for(const lite of [true,false]){
 const scene=new T.Scene(),terrain=createOrganicTerrain(scene,graph,{profile,lite});
 const w=terrain.root.getObjectByName('Expanded Lakefront natural basin');assert(w?.isMesh);
 const pos=w.geometry.attributes.position;assert(pos.array.every(Number.isFinite));assert(w.geometry.attributes.normal.array.every(Number.isFinite));
 let submerged=0,visible=0,actual=0,rootMismatch=0,wetInner=0;
 for(let x=-170;x<=-110;x+=.35)for(let z=-96;z<=-42;z+=.35){
  const d=lakeSigned(x,z),h=grassMeshHeight(terrain.ground,terrain.stats.grid,x,z);
  if(d<-.6){submerged++;if(h<WATER_LEVELS.lake)visible++;}
  if(d<-1.35){wetInner++;assert(h<WATER_LEVELS.lake,'terrain protrudes into navigable inner lake');}
  if(Math.abs(d)<1.6&&++actual%17===0){
   const ray=new T.Raycaster(new T.Vector3(x,8,z),new T.Vector3(0,-1,0));const hit=ray.intersectObject(terrain.ground,false)[0];if(!hit||Math.abs(hit.point.y-h)>.002)rootMismatch++;
  }
 }
 assert.equal(rootMismatch,0,'grass grounding disagrees with rendered adaptive terrain');assert(visible/submerged>.97,'large ground triangles occlude too much shoreline');
 // V499 enlarged the playable terrain northward; retain the old lake's
 // actual geometry test and measure the new whole-world budget separately.
 assert(terrain.stats.triangles< (lite?167000:326000),'expanded whole terrain overhead exceeds bounded budget');
 assert(terrain.stats.lakeShoreReeds>5,'missing cheap natural bank detail');
 console.log(JSON.stringify({quality:lite?'Low':'High',area:+area.toFixed(2),increasePercent:+((area/(Math.PI*20*14)-1)*100).toFixed(2),closestRetainedParcel:+closest.toFixed(3),parcelChecks:checks,visibleWaterPercent:+(visible/submerged*100).toFixed(3),innerWaterSamples:wetInner,adaptiveGroundRayProbes:Math.floor(actual/17),terrain:terrain.stats}));
 terrain.dispose();assert.equal(scene.children.length,0);
}
