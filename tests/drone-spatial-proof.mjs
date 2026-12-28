// Executed by drone-landing-city-proof.mjs against the actually assembled
// Three.js scene. Differential budgets count candidate boxes, not frames/sec.
import assert from 'node:assert/strict';
import {createColliderQuery} from '../assets/drone/spatial-colliders.js';
import {resolveMovement} from '../assets/drone/collision.js';
import {protectFlightCamera,protectCinematicEye} from '../assets/drone/camera-safety.js';
import {resolveLandingTarget,clearLandingColumn,landingApproachClear,LANDING_RADIUS} from '../assets/drone/free-landing.js';

export async function verifySpatialWork(m,server){
  const {LAUNCH,DISTRICTS,CONTACT,nearestPad}=await server.ssrLoadModule('/assets/drone/flight.js');
  const {prepareWalkObstacles,bazaarPropBounds,advanceWalk,resolvePedestrianFloor,walkSurface}=await server.ssrLoadModule('/assets/drone/pedestrian.js');
  const pads=[LAUNCH,...DISTRICTS,CONTACT],terrain=m.terrainProfile;
  const query=createColliderQuery(),walk=createColliderQuery({projectBatch:prepareWalkObstacles}),prop=createColliderQuery();prop.sync(bazaarPropBounds);
  const floorAt=(x,z)=>Math.max(terrain.heightAt(x,z),terrain.waterAt(x,z)?.level??-Infinity);
  const walkFloor=(x,z,opts)=>resolvePedestrianFloor(x,z,opts,{terrain,roadSurface:m.cityLife.roadSurface,authoredSurface:m.walkSurface,fallback:walkSurface});
  const totals={camera:[],movement:[],landing:[],walk:[]};let hit=0,open=0,roofs=0,growth=0,minCount=Infinity,maxCount=0,comparisons=0;
  let seed=27613;const random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const pr=(list)=>{const a=list.slice().sort((x,y)=>x-y);return{median:a[Math.floor(a.length*.5)],p95:a[Math.floor(a.length*.95)],maximum:a.at(-1)}};
  for(const [zoneIndex,zone] of pads.entries()){
    // District streaming may grow collision lists after startup. Use the
    // same index across all districts rather than rebuilding a fixture per pad.
    const initial=m.colliders.length;
    const streamState={x:zone.x,z:zone.z,y:4.4,yaw:0,walking:false,rideMode:'drone'};m.camera.position.set(zone.x,8,zone.z+5);
    m.update(streamState,100+zoneIndex*3,m.camera);
    growth+=m.colliders.length-initial;
    const boxes=m.colliders,walkBoxes=prepareWalkObstacles(boxes),allWalk=[...walkBoxes,...bazaarPropBounds];query.sync(boxes);walk.sync(boxes);
    minCount=Math.min(minCount,boxes.length);maxCount=Math.max(maxCount,boxes.length);
    const around=boxes.filter(b=>b.minX<zone.x+28&&b.maxX>zone.x-28&&b.minZ<zone.z+28&&b.maxZ>zone.z-28&&b.maxY>1);
    for(let i=0;i<40;i++){
      let x=zone.x+(random()-.5)*50,z=zone.z+(random()-.5)*50,y=.65+random()*12;
      // Include deliberate solid collisions, near-boundary approaches, roofs,
      // near-pad landings and empty streets, not just uniform random air.
      if((i%4===0||i%4===1)&&around.length){
        const b=around[Math.floor(random()*around.length)];
        x=(b.minX+b.maxX)/2;z=(b.minZ+b.maxZ)/2;
        y=i%4===0?Math.max(.62,(b.minY+b.maxY)/2):b.maxY+3.2;
      }else if(i%4===2){x=zone.x+(random()-.5)*5;z=zone.z+(random()-.5)*5}
      const state={x,y,z,yaw:(random()-.5)*Math.PI*2,vx:1,vz:0,height:y},old={x:x+(random()-.5)*8,y:y+.13,z:z+(random()-.5)*8};
      let local=query.movement(old,state,.49),a={...state},b={...state};
      assert.equal(resolveMovement(a,old,boxes,.49),resolveMovement(b,old,local,.49),'movement contact');assert.deepEqual(a,b);comparisons++;totals.movement.push(local.length);if(a.x!==state.x||a.z!==state.z||a.y!==state.y)hit++;else open++;
      const wanted=[x+7*Math.sin(state.yaw),y+3,z+7*Math.cos(state.yaw)],target=[x-5*Math.sin(state.yaw),y+1,z-5*Math.cos(state.yaw)];
      const previous=i%10===0?[x+28,y+13,z-33]:[wanted[0]-.3,y+3,wanted[2]+.8];
      const mode=['walk','drone','bike','car','cycle'][i%5],moving=m.cityLife.movingObstacles?.(state)||[];
      const args={state,wanted,target,mode,firstPerson:i%7===1,previous,smooth:.23,floorAt};
      local=query.camera(state,wanted,previous,4.6);totals.camera.push(local.length);
      assert.deepEqual(protectFlightCamera({...args,boxes:[...boxes,...moving]}),protectFlightCamera({...args,boxes:[...local,...moving]}),'follow camera');comparisons++;
      assert.deepEqual(protectCinematicEye(wanted,boxes,floorAt),protectCinematicEye(wanted,query.near(wanted[0],wanted[2],.40),floorAt));comparisons++;
      const l={terrain,movingBoxes:moving,pad:nearestPad(state,pads),preview:true,sampleRoadLayers:m.cityLife?.roadSurface?.sampleLayers};
      local=query.near(x,z,5+LANDING_RADIUS);totals.landing.push(local.length);
      const full=resolveLandingTarget(state,{...l,staticBoxes:boxes}),fast=resolveLandingTarget(state,{...l,staticBoxes:local});
      assert.deepEqual(fast,full,'landing preview');comparisons++;if(fast?.kind==='roof')roofs++;
      if(full){
        // Advance toward a pad or a roof shaft; live objects can enter between
        // the input and touchdown. Both descent and lateral shaft are checked.
        const next={...state,x:state.x+.32,z:state.z+.23,y:Math.max(full.y,state.y-.1)},span=query.movement(next,full,LANDING_RADIUS);
        const live=i%3===0?[...moving,{minX:full.x-.25,maxX:full.x+.25,minZ:full.z-.25,maxZ:full.z+.25,minY:full.y,maxY:next.y+.21}]:moving;
        assert.equal(clearLandingColumn(next,full,boxes,live),clearLandingColumn(next,full,span,live));
        assert.equal(landingApproachClear(next,full,[...boxes,...live]),landingApproachClear(next,full,[...span,...live]));comparisons+=2;
      }
      if(i%4===0){
        const y0=terrain.heightAt(x,z)+.025,walkState={...state,y:y0,height:4.4,walking:true,vx:2,vz:1},dt=.13,r=.5+dt*Math.max(4.5,Math.hypot(walkState.vx,walkState.vz));
        const live=m.cityLife.pedestrianObstacles?.(walkState)||m.cityLife.movingObstacles?.(walkState)||[];local=[...walk.near(x,z,r),...prop.near(x,z,r)];
        totals.walk.push(local.length);
        const input={forward:1,strafe:0,turn:.5,sprint:true};
        a=advanceWalk({...walkState},input,dt,[...allWalk,...live],walkFloor);b=advanceWalk({...walkState},input,dt,[...local,...live],walkFloor);assert.deepEqual(a,b,'oriented walking footprint');comparisons++;
      }
    }
  }
  assert(hit>20&&open>20&&roofs>0,'proof must include collision, open space and roof candidates');
  const summary=Object.fromEntries(Object.entries(totals).map(([k,v])=>[k,pr(v)]));
  assert(summary.camera.p95<minCount*.2&&summary.walk.p95<minCount*.1&&summary.landing.p95<minCount*.1&&summary.movement.p95<minCount*.1,'local queries must remove most static candidates');
  console.log('Actual city exhaustive vs indexed collision checks:',JSON.stringify({comparisons,zones:pads.length,samples:totals.camera.length,staticBoxes:[minCount,maxCount],appendedDuringDistrictUpdates:growth,collisionCases:hit,openCases:open,roofPreviews:roofs,candidateCounts:summary,renderedFpsMeasured:false}));
}
