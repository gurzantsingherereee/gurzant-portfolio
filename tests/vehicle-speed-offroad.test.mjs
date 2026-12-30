import test from 'node:test';
import assert from 'node:assert/strict';
import {advanceGroundRide,groundShape,rideTraction,resolveGroundRideSurface,safeGroundSpawn} from '../assets/drone/manual-traffic.js';
const modes=['car','bike','cycle','jeep','dirtbike'];
const roads=(kind='arterial')=>()=>({distance:0,yaw:0,lane:{road:{kind}}});
const floor=(kind='road',material='asphalt')=>()=>({y:0,kind,material});
const start=(kind='road',material='asphalt')=>({x:0,z:0,y:.1,yaw:0,pitch:0,roll:0,vx:0,vz:0,groundKind:kind,groundMaterial:material,groundSpeed:0});
function run(s,mode,input,options={},seconds=10,dt=1/60){
 for(let i=0;i<Math.round(seconds/dt);i++)advanceGroundRide(s,input,dt,{mode,surfaceAt:floor(),nearestRoad:roads(),now:i*dt,...options});
 return s;
}
test('faster acceleration and explicit road-class boost for all five rides, narrow and sidewalk caps retained',()=>{
 const speed={};
 for(const mode of modes){
  const local=run(start(),mode,{forward:1},{nearestRoad:roads('local')});
  const localBoost=run(start(),mode,{forward:1,boost:true},{nearestRoad:roads('local')});
  const arterial=run(start(),mode,{forward:1},{nearestRoad:roads('arterial')});
  const highway=run(start(),mode,{forward:1},{nearestRoad:roads('expressway')});
  const boosted=run(start(),mode,{forward:1,boost:true},{nearestRoad:roads('expressway')});
  const walk=run(start('sidewalk','paving'),mode,{forward:1,boost:true},{surfaceAt:floor('sidewalk','paving')});
  const oneSecond=run(start(),mode,{forward:1},{nearestRoad:roads('expressway')},1);
  assert(Math.abs(oneSecond.groundSpeed-groundShape(mode).accel)<.001);
  assert(Math.abs(local.groundSpeed-Math.min(7.2,groundShape(mode).max))<.001);
  assert(Math.abs(localBoost.groundSpeed-Math.min(8.5,groundShape(mode).max))<.001);
  assert(arterial.groundSpeed>=localBoost.groundSpeed-.001);
  assert(Math.abs(highway.groundSpeed-Math.min(19,groundShape(mode).max))<.001);
  assert(Math.abs(boosted.groundSpeed-groundShape(mode).max)<.001);
  assert(walk.groundSpeed<=2.8&&walk.groundSpeed>2.7);
  const stopAt=boosted.z;run(boosted,mode,{forward:0},{nearestRoad:roads('expressway')},6);
  assert.equal(boosted.groundSpeed,0);assert(boosted.z<stopAt);
  speed[mode]={oneSecond:oneSecond.groundSpeed,local:local.groundSpeed,localBoost:localBoost.groundSpeed,arterial:arterial.groundSpeed,expressway:highway.groundSpeed,expresswayBoost:groundShape(mode).max,stopDistance:Math.abs(boosted.z-stopAt)};
 }
 assert(speed.car.oneSecond>4.1&&speed.bike.oneSecond>3.4&&speed.cycle.oneSecond>2.4);
 console.log(JSON.stringify({fasterRides:speed}));
});
test('actual terrain wheel contacts distinguish dirt, wet grass, snow and ice; no low-grip deadlock',()=>{
 const measured={};
 for(const mode of modes){
  for(const material of ['dirt','gravel','grass','sand','mud','snow','ice'])for(const weather of ['clear','rain','snow']){
   const s=run(start('ground',material),mode,{forward:1},{weather,surfaceAt:floor('ground',material)},5);
   assert(s.groundSpeed>.15,mode+' '+weather+' '+material+' stuck at rest');assert(s.z<-.3);
   assert(Number.isFinite(s.groundSpeed)&&Number.isFinite(s.groundHeight)&&s.y===.1);
   const stop=s.z;run(s,mode,{forward:0},{weather,surfaceAt:floor('ground',material)},8);assert.equal(s.groundSpeed,0);assert(s.z<stop);
  }
  const dry=run(start('ground','grass'),mode,{forward:1},{surfaceAt:floor('ground','grass')});
  const wet=run(start('ground','grass'),mode,{forward:1},{surfaceAt:floor('ground','grass'),weather:'rain'});
  const snow=run(start('road','asphalt'),mode,{forward:1},{surfaceAt:floor('road','asphalt'),weather:'snow'});
  const clear=run(start(),mode,{forward:1});
  assert(dry.groundSpeed>wet.groundSpeed);assert(snow.groundSpeed<clear.groundSpeed);
  assert(rideTraction('road','snow','asphalt',mode).brake<1);
  measured[mode]={grass:dry.groundSpeed,wetGrass:wet.groundSpeed,snowRoad:snow.groundSpeed,clearRoad:clear.groundSpeed};
 }
 assert(measured.jeep.grass>measured.car.grass*1.8&&measured.dirtbike.wetGrass>measured.bike.wetGrass*1.8);
 console.log(JSON.stringify({groundGrip:measured,fromRestCases:modes.length*7*3}));
});
test('jeep and dirtbike climb actual surveyed natural slope where city rides safely refuse, stop at water and sheer step',()=>{
 const terrain={heightAt:(x,z)=>-z*.3,waterAt:(x,z)=>z<-75?{level:0}:null,groundMaterialAt:()=> 'dirt'};
 for(const mode of modes){
  const surfaceAt=(x,z,y)=>resolveGroundRideSurface(x,z,y,{terrain,mode});
  const s=safeGroundSpawn({x:0,z:0,y:0,yaw:0,exact:true},mode,{surfaceAt});
  if(mode!=='jeep'&&mode!=='dirtbike'){assert.equal(s,null);continue}
  assert(s&&s.pitch>.28);
  run(s,mode,{forward:1},{surfaceAt},16);
  assert(s.z<-65&&s.z>-75+groundShape(mode).front-.05);assert.equal(s.groundSpeed,0);
  assert(Math.abs(s.y-(terrain.heightAt(s.x,s.z)+.1))<1e-6);
  const cliff={heightAt:(x,z)=>z<-9?1.25:0,waterAt:()=>null,groundMaterialAt:()=> 'dirt'};
  const barrier=(x,z,y)=>resolveGroundRideSurface(x,z,y,{terrain:cliff,mode});
  const b=run(start('ground','dirt'),mode,{forward:1},{surfaceAt:barrier});
  assert(b.z>-9+groundShape(mode).front-.05&&b.groundSpeed===0);
 }
});
test('maximum boosted speed cannot tunnel through a thin body or leap unsupported water at maximum accepted frame step',()=>{
 for(const mode of modes){
  const shape=groundShape(mode),s=start();s.groundSpeed=shape.max;
  const wall={id:'thin-rail',kind:'transport-guardrail',minX:-3,maxX:3,minY:0,maxY:2.5,minZ:-9.02,maxZ:-9};
  const events=[];run(s,mode,{forward:1,boost:true},{nearestRoad:roads('expressway'),staticBoxes:[wall],onImpact:e=>events.push(e)},2,.13);
  assert(s.z>-9+shape.l/2-.04&&s.rideCollision,mode+' crossed thin wall');
  if(mode==='car'||mode==='jeep')assert(events.length&&s.rideDamage.total>0);
  const water=start();water.groundSpeed=shape.max;
  const surfaceAt=(x,z)=>z<-9?null:{y:0,kind:'road',material:'asphalt'};
  run(water,mode,{forward:1,boost:true},{surfaceAt,nearestRoad:roads('expressway')},2,.13);
  assert(water.z>-9+shape.front-.04&&water.groundSpeed===0);
 }
});
