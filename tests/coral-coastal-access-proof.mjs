// Actual original hotel, canonical regional terrain, supported boardwalk and
// real pedestrian/swim controllers at both visual tiers; no fake water/floor.
import assert from 'node:assert/strict';import * as T from 'three';
import {createContinentalProfile,createContinentalTerrain} from '../assets/drone/planning/continental-terrain.js';
import {createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {capitalBayGeography} from '../assets/drone/capital-bay-geography.js';
import {CORAL_COVE} from '../assets/drone/coral-coast-geography.js';
import {CORAL_HOTEL,createRegionalHotel,coralHotelDestination} from '../assets/drone/regional-hotel.js';
import {safeWalkSpawn,advanceWalk,pedestrianClear} from '../assets/drone/pedestrian.js';
import {createSwimNavigation} from '../assets/drone/swim-navigation.js';
import {createBoatWaterQuery} from '../assets/drone/boat-navigation.js';
const grad=()=>({addColorStop(){}}),ctx=new Proxy({createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},createRadialGradient:grad,createLinearGradient:grad,measureText:t=>({width:String(t).length*12})},{get:(o,k)=>k in o?o[k]:()=>{}});
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>ctx})};
const p=createContinentalProfile(createOrganicTerrainProfile(ORGANIC_CITY),{geography:capitalBayGeography}),scene=new T.Scene(),dest=coralHotelDestination(p);
const original=[];for(let x=CORAL_HOTEL.x-28;x<=CORAL_HOTEL.x+35;x+=1)for(let z=CORAL_HOTEL.z-18;z<=CORAL_COVE.z+15;z+=1)original.push({x,z,y:p.heightAt(x,z),w:p.waterAt(x,z)});
const terrain=createContinentalTerrain(scene,{profile:p,tier:'low'}),hotel=createRegionalHotel(scene,{profile:p,tier:'low',physicalTileAt:terrain.physicalTileAt,nearObstacles:terrain.nearPlannedObstacles,enableGLB:false});assert(hotel.access?.plan);
const oldReserve=p.capitalDevelopmentNear;p.capitalDevelopmentNear=(x,z,r=0)=>!!oldReserve?.(x,z,r)||hotel.access.reserve(x,z,r);
hotel.update(dest);assert(!hotel.stats.loaded&&!hotel.access.stats.loaded);
const plan=hotel.access.plan,coord=(u,v)=>({x:CORAL_COVE.x+u*.432-v*.901,z:CORAL_COVE.z-u*.901-v*.432}),foot=(x,z,o={})=>hotel.floorAt(x,z,o)||p.surfaceAt(x,z,o),boxes=(x,z,r)=>[...hotel.nearObstacles(x,z,r),...terrain.nearPlannedObstacles(x,z,r)];
let token=0;function mount(tier){terrain.setTier(tier);hotel.setTier(tier);for(let i=0;i<65;i++){terrain.prepare(dest,{frameToken:++token});terrain.update(dest,{frameToken:token});}hotel.update(dest);assert(hotel.stats.loaded&&hotel.access.stats.loaded);scene.updateMatrixWorld(true);}
const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0);
function verify(tier){mount(tier);const floor=[],water=[],deck=[];terrain.root.traverse(o=>{if(o.name==='Continental terrain (sampled physical floor)')floor.push(o);if(o.name==='Continental water surface')water.push(o)});hotel.access.root.traverse(o=>{if(o.name==='Coral coastal timber physical surface'||o.name==='Coral coastal paver physical surface')deck.push(o)});
 let probes=0,wet=0,piles=0,maxError=0,minClear=Infinity,maxBedError=0,minWetDeck=Infinity;
 for(const q of plan.paths){for(let i=1;i<q.length;i++){const a=q[i-1],b=q[i],dx=b.x-a.x,dz=b.z-a.z,L=Math.hypot(dx,dz);for(const side of [-.85,0,.85]){const x=(a.x+b.x)/2+dz/L*side,z=(a.z+b.z)/2-dx/L*side,f=hotel.access.floorAt(x,z);assert(f,JSON.stringify({x,z,q,i,side}));ray.set(new T.Vector3(x,100,z),down);const body=ray.intersectObjects(floor,false)[0],surface=ray.intersectObjects(deck,false)[0];assert(body&&surface);maxError=Math.max(maxError,Math.abs(f.y-surface.point.y));maxBedError=Math.max(maxBedError,Math.abs(body.point.y-p.heightAt(x,z)));minClear=Math.min(minClear,surface.point.y-body.point.y);const w=p.waterAt(x,z);if(w){const actualWater=ray.intersectObjects(water,false)[0];assert(actualWater);wet++;minWetDeck=Math.min(minWetDeck,surface.point.y-actualWater.point.y);}probes++;}}}
 for(const prop of plan.props.filter(q=>q.id.startsWith('coral-overlook-pile-'))){const b=hotel.nearObstacles(prop.x,prop.z,.2).find(q=>q.id===prop.id);assert(b&&b.minY<=p.heightAt(prop.x,prop.z)+.001);assert(b.maxY<hotel.floorAt(prop.x,prop.z).y);piles++;}
 assert(maxError<.00001&&maxBedError<.00001&&minClear>.008&&minWetDeck>.25&&wet>40&&piles===8,JSON.stringify({probes,wet,piles,maxError,minClear,maxBedError,minWetDeck}));assert(hotel.access.stats.draws<=6&&hotel.access.stats.triangles<4000);
 // Every actual old hotel surface and every original shoreline/bed sample
 // still matches the source; the new boardwalk is not a terrain mutation.
 for(const q of original){assert.equal(p.heightAt(q.x,q.z),q.y);assert.deepEqual(p.waterAt(q.x,q.z),q.w);}
 console.log(tier,JSON.stringify({probes,wet,piles,maxError,minClear,maxBedError,minWetDeck,draws:hotel.access.stats.draws,triangles:hotel.access.stats.triangles}));
}
verify('low');verify('high');
const walk=safeWalkSpawn({x:dest.x,z:dest.z,y:dest.arrivalY,yaw:Math.PI},boxes(dest.x,dest.z,90),foot);assert(walk);let metres=0;
function go(goal,limit=1000){let i=0;while(Math.hypot(goal.x-walk.x,goal.z-walk.z)>.45&&i++<limit){walk.yaw=Math.atan2(-(goal.x-walk.x),-(goal.z-walk.z));const old={x:walk.x,z:walk.z};advanceWalk(walk,{forward:.7},.1,boxes(walk.x,walk.z,8),foot);metres+=Math.hypot(walk.x-old.x,walk.z-old.z);assert(pedestrianClear(walk,boxes(walk.x,walk.z,8)));}assert(Math.hypot(goal.x-walk.x,goal.z-walk.z)<.6,JSON.stringify({goal,walk,i}));}
const target=coord(30,-17.3);for(const goal of [plan.exit,plan.ramp,plan.bank,plan.ramp,plan.deck,target])go(goal);
assert(p.waterAt(walk.x,walk.z)?.kind==='sea'&&Math.abs(walk.y-.005)<.01);
const before={x:walk.x,z:walk.z};walk.yaw=Math.atan2(-.901,-.432);for(let i=0;i<42;i++)advanceWalk(walk,{forward:1},.1,boxes(walk.x,walk.z,8),foot);assert(Math.hypot(walk.x-before.x,walk.z-before.z)<.65,'real end rail prevents walker falling through sea');assert(pedestrianClear(walk,boxes(walk.x,walk.z,8)));
for(const goal of [plan.deck,plan.ramp,plan.bank])go(goal);
const dry=coord(0,0),g=foot(dry.x,dry.z);assert(g);go(dry);
const waterTerrain={...p,heightAt:(x,z)=>terrain.renderedHeightAt(x,z),waterAt:(x,z)=>terrain.physicalTileAt(x,z)?.hasWater?p.waterAt(x,z):null},bounds={minX:-2200000,maxX:520000,minZ:-2240000,maxZ:560000};
const swim=createSwimNavigation({terrain:waterTerrain,bounds,walkFloor:foot,boxes:(q,r)=>boxes(q.x,q.z,r)});
let entry=null;for(let u=-4;u<=4&&!entry;u+=.5)for(let v=-.5;v<=2&&!entry;v+=.25){const q=coord(u,v),f=foot(q.x,q.z);if(!p.waterAt(q.x,q.z)&&f)entry=swim.entry({...q,y:f.y+.025,yaw:Math.atan2(-.901,-.432)});}
assert(entry,'original swim bank remains available');const oldEntry={...entry};for(let i=0;i<90;i++)swim.step(entry,{forward:1,boost:true},.1);assert(Math.hypot(entry.x-oldEntry.x,entry.z-oldEntry.z)>10);for(let i=0;i<18;i++)swim.step(entry,{vertical:-1},.1);assert(entry.y<entry.waterline-.55);const dive=entry.y;for(let i=0;i<40;i++)swim.step(entry,{vertical:1},.1);for(let i=0;i<180&&!swim.exit(entry);i++)swim.step(entry,{forward:-1,boost:true},.1);const back=swim.exit(entry);assert(back&&!p.waterAt(back.x,back.z),'original bank dry exit remains');
 // No new drivable surface, berth or ferry. Existing water around the
 // lookout stays navigable while its submerged piles are actual obstacles.
 const launch=createBoatWaterQuery({terrain:waterTerrain,bounds,queryBoxes:b=>boxes((b.minX+b.maxX)/2,(b.minZ+b.maxZ)/2,Math.max(b.maxX-b.minX,b.maxZ-b.minZ)/2+1)});
 const open=launch.inspect({...coord(30,-25),yaw:Math.atan2(.432,-.901)});assert(open.ok&&open.minDepth>1.5);
 const under=launch.inspect({...coord(30,-16),yaw:Math.atan2(.432,-.901)});console.log('actual pier hull collision',JSON.stringify(under));assert(!under.ok&&['solid','overhead'].includes(under.why)&&under.obstacle?.startsWith('coral-overlook-'));
 console.log(JSON.stringify({status:'actual hotel promenade, supported deck, end rail, old coast and swim PASS',plan:plan.stats,oldSamples:original.length,walkMetres:metres,entry:oldEntry,dive,exit:back,openDepth:open.minDepth,pierCollision:under.why}));
 hotel.update({x:dest.x+500,z:dest.z});assert(!hotel.stats.loaded&&!hotel.access.stats.loaded);assert(!hotel.floorAt(plan.end.x,plan.end.z));assert.equal(hotel.access.nearObstacles(plan.end.x,plan.end.z,20).length,0);hotel.dispose();terrain.dispose();
