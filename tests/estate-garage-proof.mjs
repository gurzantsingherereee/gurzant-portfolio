import assert from 'node:assert/strict';import fs from 'node:fs';import {gunzipSync} from 'node:zlib';import * as T from 'three';import {createServer} from 'vite';import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';installGLTFTestTransport();
const cv=()=>{const ctx={createRadialGradient:()=>({addColorStop(){}}),createLinearGradient:()=>({addColorStop(){}}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),measureText:s=>({width:s.length*8})};return{width:512,height:512,getContext:()=>new Proxy(ctx,{get:(o,k)=>k in o?o[k]:()=>{}})}};
globalThis.document={createElement(tag){return tag==='canvas'?cv():{play:async()=>{},pause(){},removeAttribute(){},load(){},addEventListener(){},removeEventListener(){}}},createElementNS(){return{addEventListener(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}};
const cache=JSON.parse(gunzipSync(fs.readFileSync('assets/drone/planning/organic-lane-cache-data.json.gz')));
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,hmr:false,watch:null},appType:'custom'});let m;
try{
 const load=n=>server.ssrLoadModule('/assets/drone/'+n+'.js'),[{buildScene},{projects},ped,ride,cam,{createColliderQuery},garage,{createRapierCollisionAdapter}]=await Promise.all(['scene','projects','pedestrian','manual-traffic','camera-safety','spatial-colliders','estate-garage','rapier-collision'].map(load));
 const textures=new Map(projects.filter(p=>p.image).map(p=>[p.id,new T.Texture({width:512,height:512})])),logo=new T.Texture();m=buildScene(null,textures,logo,true,{deferHDR:true,laneCache:cache});
 const v=m.villa,s=v.site,g=v.garage,C=garage.GARAGE,sp=createColliderQuery({projectBatch:ped.prepareWalkObstacles});sp.sync(m.colliders);
 console.log('garage',s.x,s.y,s.z,v.solids.length,g.stats(),g.terrainCut,'entry',s.garageEntry);assert(s.garageEntry,'surveyed separate B1 driveway must mount');
 assert.equal(g.bays.length,10);assert(g.stats().headroom>3.2);assert(g.stats().draws<16&&g.stats().triangles<18000);
 const local=(x,z,y)=>({x:x+s.x,z:z+s.z,y:y+s.y});
 const surfaceAt=(x,z,y)=>ride.resolveGroundRideSurface(x,z,y,{surface:m.cityLife.roadSurface,terrain:m.terrainProfile,authored:v.vehicleSurface});
 const floor=(x,z,o)=>v.walkSurface(x,z,o)??ped.resolvePedestrianFloor(x,z,o,{terrain:m.terrainProfile,roadSurface:m.cityLife.roadSurface});
 // Actual raycast verifies a genuine aperture in terrain and sea plane.
 m.scene.updateMatrixWorld(true);const ray=new T.Raycaster(),terrain=m.organicTerrain.ground,sea=m.organicTerrain.root.getObjectByName('Western sea');let cutSamples=0;
 for(let x=C.opening.minX+.15;x<C.opening.maxX-.10;x+=1.7)for(let z=C.opening.minZ+.12;z<C.opening.maxZ-.10;z+=.9){ray.set(new T.Vector3(s.x+x,20,s.z+z),new T.Vector3(0,-1,0));assert(!ray.intersectObject(terrain).length,'terrain intersects ramp');assert(!ray.intersectObject(sea).length,'sea remains in basement');cutSamples++}
 // Probe ramp geometry against actual physics height; no hidden terrain.
 const ramp=g.group.getObjectByName('B1 continuous vehicle ramp');let maxGap=0;
 for(let x=C.opening.minX+.15;x<C.opening.maxX-.1;x+=.19){const z=C.rampZ,y=garage.rampHeight(x);ray.set(new T.Vector3(s.x+x,20,s.z+z),new T.Vector3(0,-1,0));const hit=ray.intersectObject(ramp)[0];assert(hit,'missing ramp');maxGap=Math.max(maxGap,Math.abs(hit.point.y-s.y-y));assert(surfaceAt(s.x+x,s.z+z,s.y+y)?.garage)}
 assert(maxGap<.003);
 // Real controller, including Rapier on these grade-aware wall contacts.
 const physics=await createRapierCollisionAdapter(),reports=[];
 for(const mode of ['car','jeep','bike','dirtbike','cycle']){
  let p=ride.safeGroundSpawn({...local(19.1,C.rampZ,C.top),yaw:Math.PI/2,exact:true},mode,{surfaceAt,staticBoxes:sp.near(s.x+19.1,s.z+C.rampZ,8)});assert(p,'actual ramp approach spawn '+mode);
  let impacts=0,steps=0;
  function line(goal,sign=1){let stalled=0;while(Math.hypot(p.x-goal.x,p.z-goal.z)>.17&&steps<2600){
    const old={...p};ride.advanceGroundRide(p,{forward:.20*sign},.075,{mode,physics,surfaceAt,staticBoxes:sp.near(p.x,p.z,9),onImpact:e=>{impacts++;console.log('impact',mode,e.wall?.bounds?.id,e.wall?.bounds, p)}});steps++;
    if(Math.hypot(p.x-old.x,p.z-old.z)<.001)stalled++;else stalled=0;
    if(stalled>30)throw Error('stalled '+mode+' '+JSON.stringify({p,goal}));
   }assert(Math.hypot(p.x-goal.x,p.z-goal.z)<.3,'failed ramp controller '+mode)};
  line(local(-15.5,C.rampZ,C.floor));assert(Math.abs(p.y-s.y-C.floor-.1)<.08);
  line(local(19.05,C.rampZ,C.top),-1);assert(p.y>s.y);assert.equal(impacts,0);reports.push({mode,steps,descentAndReverse:true});
 }
 // Closed-loop controller drives through the turning pocket into the inner aisle.
 let driveIntoHall=[];
 for(const mode of ['car','jeep']){
  const lead=s.garageEntry.spur[0];let p=ride.safeGroundSpawn({...lead,yaw:0,exact:true},mode,{surfaceAt,staticBoxes:sp.near(lead.x,lead.z,8)});assert(p,'external B1 spur spawn');
  const route=[];for(let i=1;i<s.garageEntry.spur.length;i++){const a=s.garageEntry.spur[i-1],b=s.garageEntry.spur[i],n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.30);for(let k=0;k<n;k++)route.push([a.x-s.x+(b.x-a.x)*k/n,a.z-s.z+(b.z-a.z)*k/n]);}for(let x=s.garageEntry.x1-s.x;x>=-13.5;x-=.3)route.push([x,C.rampZ]);route.push([-13.5,C.rampZ]);
  for(let a=0;a<=Math.PI/2+.01;a+=Math.PI/48)route.push([-13.5-4*Math.sin(a),C.rampZ+4*(1-Math.cos(a))]);
  for(let z=C.rampZ+4;z<=-2;z+=.3)route.push([-17.5,z]);
  for(let a=0;a<=Math.PI/2+.01;a+=Math.PI/48)route.push([-17.5+4*(1-Math.cos(a)),-2+4*Math.sin(a)]);
  for(let x=-13.5;x<=-6.3;x+=.3)route.push([x,2]);
  let progress=0,impacts=0,stalled=0;
  for(let i=0;i<4000&&progress<route.length-3;i++){
   let best=Infinity,j=progress;for(let k=Math.max(0,progress-4);k<=Math.min(route.length-1,progress+12);k++){const q=local(...route[k],0),d=Math.hypot(p.x-q.x,p.z-q.z);if(d<best){best=d;j=k}}progress=Math.max(progress,j);
   const aim=local(...route[Math.min(progress+5,route.length-1)],0),yaw=Math.atan2(p.x-aim.x,p.z-aim.z),err=Math.atan2(Math.sin(yaw-p.yaw),Math.cos(yaw-p.yaw)),old={...p};
   ride.advanceGroundRide(p,{forward:.17,turn:Math.max(-1,Math.min(1,err*2.8))},.075,{mode,physics,surfaceAt,staticBoxes:sp.near(p.x,p.z,9),onImpact:e=>{impacts++;console.log('hall impact',e.wall?.bounds?.id)}});
   if(Math.hypot(p.x-old.x,p.z-old.z)<.001)stalled++;else stalled=0;assert(stalled<40,'hall route stalled '+mode+' '+JSON.stringify({p,progress}));
  }assert(progress>=route.length-3&&impacts===0,'inner hall route failed: '+mode);driveIntoHall.push({mode,waypoints:progress+1,routeLength:route.length});
 }
 // Traverse actual on-foot access down to the basement and up again.
 let walker={...local(19.2,C.rampZ,C.top+.025),yaw:Math.PI/2,vx:0,vz:0,walking:true,rideMode:'walk'},walkSteps=0;
 for(const [x,z] of [[-17.0,C.rampZ],[-17,0],[-6,0],[-17,0],[-17,C.rampZ],[19.2,C.rampZ]]){
  const goal=local(x,z,0);for(let i=0;i<600&&Math.hypot(walker.x-goal.x,walker.z-goal.z)>.07;i++){
   walker.yaw=Math.atan2(walker.x-goal.x,walker.z-goal.z);walker.vx=walker.vz=0;
   ped.advanceWalk(walker,{forward:Math.min(.75,Math.max(.12,Math.hypot(walker.x-goal.x,walker.z-goal.z)*3))},.075,sp.near(walker.x,walker.z,2),floor);walkSteps++;
  }assert(Math.hypot(walker.x-goal.x,walker.z-goal.z)<.12,'walker route failed '+JSON.stringify({walker,goal}));
 }
 assert(walker.y>s.y);
 // Each marked bay accepts a genuine ride spawn, and each has clearance
 // to enter/exit via a straight backing line from the centre.
 let parked=0;
 for(const b of g.bays){
  const pose={...local(b.x,b.z,C.floor),yaw:b.yaw,exact:true};assert(ride.safeGroundSpawn(pose,'car',{surfaceAt,staticBoxes:sp.near(pose.x,pose.z,8)}),'unclear marked bay '+b.id);
  const a=local(b.x,.8,C.floor),p=ride.safeGroundSpawn({...a,yaw:b.yaw,exact:true},'car',{surfaceAt,staticBoxes:sp.near(a.x,a.z,8)});assert(p);
  for(const [goal,sign] of [[pose,1],[a,-1]]){let i=0;while(Math.hypot(p.x-goal.x,p.z-goal.z)>.15&&i++<400){ride.advanceGroundRide(p,{forward:.15*sign},.075,{mode:'car',physics,surfaceAt,staticBoxes:sp.near(p.x,p.z,9)});assert(!p.rideCollision,'bay collision '+b.id)}assert(Math.hypot(p.x-goal.x,p.z-goal.z)<.3,'bay traversal failed '+b.id)}parked++;
 }
 // Camera must remain below the actual ceiling at every heading.
 let cameraSamples=0;
 for(const x of [-17,-8,0,8])for(const z of [-1.2,1.0,2.6])for(let a=0;a<Math.PI*2-.01;a+=Math.PI/4){
  const p={...local(x,z,C.floor+.025),yaw:a},want=ped.walkCameraPose(p,0),q=cam.protectFlightCamera({state:p,wanted:want.position,target:want.target,boxes:sp.camera(p,want.position,null,4.6),floorAt:(x,z)=>g.cameraFloor(x,z)??m.terrainProfile.heightAt(x,z),mode:'walk',allowBelowGround:true});
  assert(q.position[1]<s.y+g.ceil,'camera jumped through basement ceiling '+JSON.stringify(q));assert(q.position[1]>=s.y+C.floor+.39);cameraSamples++
 }
 physics.dispose();console.log(JSON.stringify({cutSamples,maxGap,rideReports:reports,driveIntoHall,walkSteps,parked,cameraSamples,stats:g.stats(),terrainCut:g.terrainCut},null,2));m.dispose();m=null;
}finally{m?.dispose();await server.close()}
