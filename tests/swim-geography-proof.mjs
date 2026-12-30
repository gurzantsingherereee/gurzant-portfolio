// Actual original-city terrain geometry (not GPU or device FPS).
import assert from 'node:assert/strict';import * as T from 'three';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createOrganicTerrain,createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {createSwimNavigation,createRenderedBedSampler} from '../assets/drone/swim-navigation.js';
import {MOUNTAIN_PLAY_BOUNDS} from '../assets/drone/planning/mountain-geography.js';
const profile=createOrganicTerrainProfile(ORGANIC_CITY),scene=new T.Scene(),ground=createOrganicTerrain(scene,ORGANIC_CITY,{profile,lite:true,includeRetainedRiverSurface:true});
const bedAt=createRenderedBedSampler(ground.ground,ground.stats.grid,profile);
const nav=createSwimNavigation({terrain:profile,bedAt,bounds:MOUNTAIN_PLAY_BOUNDS});
const report=[];
for(const [label,x,z,kind] of [['West coast',-262,77,'sea'],['Downtown river',147,-100,'river'],['Lakefront',-140,-69,'lake'],['Mountain reservoir',-118,-430,'lake']]){
 let p={x,z},q=nav.column(p.x,p.z);
 if(!q||!q.canDive||q.kind!==kind){let found=null;for(let r=1;r<28&&!found;r++)for(let i=0;i<24;i++){const a=i*Math.PI/12,xx=x+Math.sin(a)*r,zz=z+Math.cos(a)*r,c=nav.column(xx,zz);if(c?.kind===kind&&c.canDive){found={p:{x:xx,z:zz},c};break}}if(!found)continue;p=found.p;q=found.c}
 const state={...p,y:q.maxY,yaw:0};assert(nav.inspect(state));for(let i=0;i<120;i++)nav.step(state,{vertical:-1},.1);
 assert(nav.inspect(state));assert(state.y>=bedAt(state.x,state.z)+.45-1e-6);const depth=q.level-state.y;assert(depth>.25);
 for(let i=0;i<120;i++)nav.step(state,{vertical:1},.1);assert(nav.inspect(state));assert(state.y>q.level+.1);report.push({label,coordinate:p,depth:+depth.toFixed(3),surfaceY:state.y,bed:q.bed});
}
assert(report.some(p=>p.label==='West coast'));assert(report.some(p=>p.label==='Downtown river'));assert(report.some(p=>p.label==='Lakefront'));
console.log(JSON.stringify({actualTerrain:true,validated:report,notTested:'actual full scene bridge/pier geometry beyond Marina, GPU/device FPS'}));ground.dispose();
