import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createContinentalProfile} from '../assets/drone/planning/continental-terrain.js';
import {southeastGeographyCandidate} from '../assets/drone/southeast-geography-candidate.js';
import {SUNSET_PORT,sunsetPortCoord as c,sculptSunsetPort} from '../assets/drone/sunset-port-geography.js';
import {planSunsetCargoHarbour,createSunsetCargoHarbour,sunsetCargoPose} from '../assets/drone/sunset-cargo-harbour.js';
import {pedestrianClear} from '../assets/drone/pedestrian.js';
const profile=createContinentalProfile({heightAt:()=>1,waterAt:()=>null},{geography:southeastGeographyCandidate,sunsetPortDetail:true});
const oldProfile=createContinentalProfile({heightAt:()=>1,waterAt:()=>null},{geography:southeastGeographyCandidate});
const plan=planSunsetCargoHarbour(profile);
test('bounded harbour earthworks preserve outside object identity and existing shoreline kind',()=>{
 const land={height:10,level:-.35,distance:12,kind:null},sea={height:-2,level:-.35,distance:-4,kind:'ocean'};
 for(const p of [{x:0,z:0},{x:70432,z:-18099},c(0,900),c(0,-4700),c(800,0)])assert.equal(sculptSunsetPort(land,p.x,p.z),land);
 for(const [u,v] of [[0,180],[0,500],[-420,530]]){const p=c(u,v),q=profile.continentSample(p.x,p.z);assert.equal(q.kind,null);assert.ok(q.height>0);}
 for(let v=-4400;v<=-120;v+=18){const p=c(0,v),w=profile.waterAt(p.x,p.z);assert.ok(w);assert.ok(w.level-profile.heightAt(p.x,p.z)>11.98);}
 const p=c(0,-100);assert.equal(sculptSunsetPort(sea,p.x,p.z).kind,'ocean');
 for(let i=0;i<1000;i++){const a=i*2.39996323,d=5000+i*1730,x=SUNSET_PORT.shoreX+Math.cos(a)*d,z=SUNSET_PORT.shoreZ+Math.sin(a)*d;assert.equal(profile.heightAt(x,z),oldProfile.heightAt(x,z));assert.deepEqual(profile.waterAt(x,z),oldProfile.waterAt(x,z));}

});
test('physical dry interconnected road network and surveyed quay entrance',()=>{
 assert.ok(plan);assert.equal(plan.stats.roadLength,2730);assert.ok(plan.stats.maxGrade<.052);assert.ok(plan.stats.minRoadClearance>.015);
 const [a,b,d,e,f]=plan.mapPaths;for(const [q,r] of [[a[0],d[0]],[a.at(-1),f[0]],[b[0],d.at(-1)],[b.at(-1),f.at(-1)]])assert.deepEqual(q,r);
 for(const path of plan.mapPaths)for(const p of path){const road=plan.roadAt(p.x,p.z);assert.ok(road);assert.ok(Math.abs(road.y-p.y)<.001);assert.equal(profile.waterAt(p.x,p.z,.34),null);}
 // From centre road, step onto dry land then onto actual supported quay.
 for(let v=180;v>=146;v--){const p=c(0,v),r=plan.roadAt(p.x,p.z)||plan.floorAt(p.x,p.z),h=r?.y??profile.heightAt(p.x,p.z);assert.ok(h>=3.4&&h<=3.65);}
});
test('actual two berths share continuous supported pedestrian floor, vessel draft clear',()=>{
 for(const u of [-210,210])for(let v=130;v>=-103;v--){const p=c(u,v),floor=plan.floorAt(p.x,p.z);assert.equal(floor.y,3.56);assert.ok(pedestrianClear({...p,y:floor.y+.025},plan.nearObstacles(p.x,p.z,3)));}
 for(const s of plan.ships)for(const du of [-s.len*.4,0,s.len*.4]){const p=c(s.u+du,s.v);assert.ok(profile.heightAt(p.x,p.z)<s.keel-1);assert.ok(profile.waterAt(p.x,p.z));}
});
test('real mesh road ray hits match physical sample; distant mount unloads',()=>{
 const scene=new T.Scene(),p=c(0,180),port=createSunsetCargoHarbour(scene,{profile,plan,physicalTileAt:()=>true});
 port.update({x:0,z:0});assert.equal(port.stats.loaded,false);port.update(p);assert.ok(port.stats.loaded);scene.updateMatrixWorld(true);
 const mesh=scene.getObjectByName('Sunset exact service roads');assert.ok(mesh);
 for(const path of plan.mapPaths)for(let i=1;i<path.length;i+=20){const a=path[i],q=port.sample(a.x,a.z),ray=new T.Raycaster(new T.Vector3(a.x,q.y+10,a.z),new T.Vector3(0,-1,0));const hit=ray.intersectObject(mesh)[0];assert.ok(hit);assert.ok(Math.abs(hit.point.y-q.y)<.002);}
 assert.ok(port.stats.draws<25);assert.ok(port.stats.triangles<80000);port.update({x:0,z:0});assert.equal(port.stats.loaded,false);assert.equal(port.sample(p.x,p.z),null);port.dispose();
});
import {advanceGroundRide,safeGroundSpawn} from '../assets/drone/manual-traffic.js';
import {advanceWalk,safeWalkSpawn} from '../assets/drone/pedestrian.js';
import {chooseRegionalTravelSurface} from '../assets/drone/regional-travel-surface.js';
test('native local vehicle and pedestrian controllers traverse real port approaches',()=>{
 const road=(x,z,expectedY)=>{const w=profile.waterAt(x,z),y=w?null:profile.heightAt(x,z),ground=Number.isFinite(y)?{y,kind:'ground',material:'grass'}:null;return chooseRegionalTravelSurface(plan.roadAt(x,z)||plan.floorAt(x,z),ground,expectedY,{water:w});};
 const points=[c(-390,180),c(-100,180),c(-7,180),c(0,190),c(0,330),c(0,520)];
 const a=points[0],b=points[1],r=safeGroundSpawn({...a,y:plan.roadAt(a.x,a.z).y,yaw:Math.atan2(-(b.x-a.x),-(b.z-a.z)),exact:true},'car',{surfaceAt:road});assert.ok(r);
 let t=0,i=1,collisions=0;
 while(i<points.length&&t<260){const p=points[i],d=Math.hypot(p.x-r.x,p.z-r.z);if(d<2){i++;continue;}const yaw=Math.atan2(-(p.x-r.x),-(p.z-r.z)),angle=Math.atan2(Math.sin(yaw-r.yaw),Math.cos(yaw-r.yaw));const throttle=r.groundSpeed>(d<12?2.5:6)?-.23:Math.abs(angle)>.35?.25:.7;advanceGroundRide(r,{forward:throttle,turn:Math.max(-1,Math.min(1,angle*2.8))},1/30,{mode:'car',surfaceAt:road,nearestRoad:plan.nearestRoad,staticBoxes:plan.nearObstacles(r.x,r.z,10),now:t});t+=1/30;if(r.rideCollision)collisions++;}
 assert.equal(i,points.length,JSON.stringify({i,r,t,collisions}));assert.equal(collisions,0);
 const foot=(x,z,o={})=>plan.floorAt(x,z,o)||road(x,z,Number.isFinite(o.priorY)?o.priorY-.025:null);
 const w0=c(-210,180),w1=c(-210,-100),w=safeWalkSpawn({...w0,y:3.65,rideMode:'walk',yaw:Math.atan2(-(w1.x-w0.x),-(w1.z-w0.z))},plan.nearObstacles(w0.x,w0.z,5),foot);
 assert.ok(w);let frames=0;while(Math.hypot(w.x-w1.x,w.z-w1.z)>.7&&frames++<4300){w.yaw=Math.atan2(-(w1.x-w.x),-(w1.z-w.z));advanceWalk(w,{forward:1},.1,plan.nearObstacles(w.x,w.z,8),foot);}
 assert.ok(Math.hypot(w.x-w1.x,w.z-w1.z)<.9,JSON.stringify({w,w1,frames}));assert.ok(pedestrianClear(w,plan.nearObstacles(w.x,w.z,3)));
});

test('one bounded nearby crane visibly transfers a container from ship to fenced quay and back',()=>{
 const scene=new T.Scene(),port=createSunsetCargoHarbour(scene,{profile,plan,physicalTileAt:()=>true}),spawn=c(0,180),s0=sunsetCargoPose(0),s1=sunsetCargoPose(5),s2=sunsetCargoPose(15);
 assert.equal(s0.v,-112);assert.ok(s1.y>s0.y+10);assert.equal(s2.v,-19);assert.ok(Math.abs(s2.y-4.93)<.001);assert.deepEqual(sunsetCargoPose(32),s0);
 port.update(spawn,0);const moving=scene.getObjectByName('Sunset moving cargo container');assert.ok(moving);const instance=moving;port.update(spawn,5);assert.equal(moving.position.y,s1.y);port.update(spawn,15);assert.equal(moving.position.z,s2.v);assert.equal(moving.position.y,s2.y);assert.equal(scene.getObjectByName('Sunset moving cargo container'),instance);
 const barrier=c(-157,-19),boxes=plan.nearObstacles(barrier.x,barrier.z,2);assert.ok(boxes.some(b=>b.id.startsWith('hoist-safety')));assert.equal(plan.mapDecks.length,5);assert.equal(plan.mapWalks.length,2);
 const frozen=moving.position.clone();port.update(c(0,1100),20);assert.equal(moving.position.y,frozen.y);assert.equal(moving.position.z,frozen.z);port.update({x:0,z:0},25);assert.equal(port.stats.loaded,false);assert.equal(scene.getObjectByName('Sunset moving cargo container'),undefined);port.dispose();
});
