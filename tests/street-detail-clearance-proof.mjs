/* Full city crossing proof: actual loaded geometry, walk collision and furniture. */
import assert from 'node:assert/strict';import fs from 'node:fs/promises';import * as T from 'three';import {createServer} from 'vite';import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
installGLTFTestTransport();function canvas(){const gradient=()=>({addColorStop(){}}),ctx={createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},createRadialGradient:gradient,createLinearGradient:gradient,measureText(s){return{width:String(s).length*12}}};return{width:512,height:512,getContext:()=>new Proxy(ctx,{get:(o,k)=>k in o?o[k]:()=>{}})}}globalThis.document={createElement(tag){if(tag==='canvas')return canvas();if(tag==='video')return{play:async()=>{},pause(){},removeAttribute(){},load(){},addEventListener(){},removeEventListener(){}};return{}},createElementNS(){return{addEventListener(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}};
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,hmr:false,watch:null},appType:'custom'});const load=n=>server.ssrLoadModule('/assets/drone/'+n+'.js');
const [{buildScene},{projects},{LAUNCH,DISTRICTS,CONTACT},{resolvePedestrianFloor,prepareWalkObstacles,safeWalkSpawn,advanceWalk,pedestrianClear,bazaarPropBounds},{ORGANIC_CITY},{METRO_STATIONS,METRO_SURFACE},{organicSample}]=await Promise.all(['scene','projects','flight','pedestrian','planning/organic-plan','metro-network','planning/organic-roads'].map(load));
const textures=new Map(projects.filter(p=>p.image).map(p=>[p.id,new T.Texture({width:600,height:480})])),logo=new T.Texture({width:193,height:184});
const tier=process.argv.includes('--high')?false:true;
try{
 const m=buildScene(null,textures,logo,tier,{deferHDR:true});
 try{
  let clock=0;for(const zone of [LAUNCH,...DISTRICTS,CONTACT]){m.camera.position.set(zone.x,11,zone.z+5);for(let i=0;i<3;i++)m.update({x:zone.x,y:10,z:zone.z},clock+=.15,m.camera);}
  await Promise.all([m.infill.ready,m.avenue.ready,m.streetDetails.ready]);for(const zone of [DISTRICTS[0],DISTRICTS.find(d=>d.id==='tech')]){for(let i=0;i<3;i++)m.update({x:zone.x,y:10,z:zone.z},clock+=.15,m.camera);}

  await Promise.all([m.surveyedLamps.ready,m.greenery.city.ready]); 

  const samp=m.cityLife.roadSurface, {streetAssetBox,STREET_ASSET_EXTENTS}=await load('organic-street-details-layout');
  const {OLD_BAZAAR_LAYOUT,bazaarPropEnvelope,BAZAAR_WALK_BAND,BAZAAR_PARK_BAND}=await load('bazaar/layout');
  const {LAMP_PLACEMENTS,toWorld}=await load('avenue/layout');
  const points=p=>{const [lo,hi]=p.kind==='lamp'?[[-.149,0,-.149],[.149,3.87,.149]]:STREET_ASSET_EXTENTS[p.name];const c=Math.cos(p.yaw),s=Math.sin(p.yaw);return [.02,.25,.5,.75,.98].flatMap(u=>[.02,.25,.5,.75,.98].map(v=>{const x=lo[0]+(hi[0]-lo[0])*u,z=lo[2]+(hi[2]-lo[2])*v;return [p.x+c*x+s*z,p.z-s*x+c*z]}))};
  const all=[...m.surveyedLamps.placements.map(p=>({...p,bounds:p.poleBounds,kind:'lamp'})),...m.streetDetails.placements.map(p=>({...p,bounds:p.bounds||streetAssetBox(p)})),...LAMP_PLACEMENTS.map((p,i)=>({...p,...toWorld(p.x,p.z,p.y),kind:'lamp',id:'Palm Avenue '+i}))];
  let probes=0,solidFixtures=0;
  for(const p of all){
    for(const [x,z] of points(p)){
      const layers=samp.sampleLayers(x,z),road=layers.find(h=>h.kind==='road'&&Math.abs(h.y-p.y)<.25);
      assert.equal(!!road,p.kind==='surface',p.id+' actual carriageway mismatch');probes++;
    }
    if(p.kind==='surface')continue;
    solidFixtures++;
    const layers=samp.sampleLayers(p.x,p.z),walk=layers.find(h=>h.kind==='sidewalk'&&Math.abs(h.y-p.y)<.13);
    assert(walk?Math.abs(walk.y-p.y)<=.05:Math.abs(m.terrainProfile.heightAt(p.x,p.z)-p.y)<=.06,p.id+' actual support mismatch');
  }
  // True full local GLB geometry, not assumed primitive dimensions.
  const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js'),raw=await fs.readFile('assets/drone/bazaar/street-props.glb'),asset=await new GLTFLoader().parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),'');
  const ext=new Map(asset.scene.children.map(o=>[o.name,new T.Box3().setFromObject(o)]));
  const zone=DISTRICTS.find(d=>d.id==='food'),parked=OLD_BAZAAR_LAYOUT.props.filter(p=>p.parking),extent=p=>ext.get(p.model).clone().applyMatrix4(new T.Matrix4().compose(new T.Vector3(p.x,p.y,p.z),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),p.yaw),new T.Vector3().setScalar(p.scale)));
  let bazaar=0,zebraClear=0;
  for(const p of OLD_BAZAAR_LAYOUT.props){
    const box=extent(p),b=bazaarPropEnvelope(p,true);
    assert(box.min.x>=6.225-.001||box.max.x<=-6.225+.001||p.parking,p.model+' actual GLB overlaps travel carriageway');
    if(p.parking){const near=Math.min(Math.abs(box.min.x),Math.abs(box.max.x)),far=Math.max(Math.abs(box.min.x),Math.abs(box.max.x));assert(near>=BAZAAR_PARK_BAND.inner&&far<=BAZAAR_PARK_BAND.outer);}
    if(Math.abs(p.x)<10){
     assert([-42,42].every(z=>b.minZ>=z+2||b.maxZ<=z-2),p.model+' obstructs zebra approach');zebraClear++;
     if(!p.parking)assert(Math.min(Math.abs(b.minX),Math.abs(b.maxX))>=BAZAAR_WALK_BAND.outer-.005,p.model+' obstructs walkway');
    }
    bazaar++;
  }
  // Actual directed moving-lane and turn curves are outside the marked parking strip.
  const {sampleLane,vehicleSpec}=await load('planning/organic-lane-network');
  const lanes=[...m.organicLaneNetwork.lanes,...m.organicLaneNetwork.turns],laneHits=[];let sweptVehicleSamples=0;
  const parkBoxes=parked.map(p=>({p,b:extent(p)}));
  for(const l of lanes){
   if(!l.path.points.some(pt=>Math.abs(pt.x-zone.x)<14&&Math.abs(pt.z-zone.z)<64))continue;
   for(let d=0;d<=l.path.length+.001;d+=.35){const v=sampleLane(l.path,Math.min(d,l.path.length)),x=v.x-zone.x,z=v.z-zone.z;if(Math.abs(v.y-.004)>.4||Math.abs(x)>12||Math.abs(z)>60)continue;
    for(const type of l.types){const spec=vehicleSpec(type),w=spec.w/2+.12,h=spec.l/2+.20;
     // Exact separating axes of directed vehicle rectangle and parked GLB world
     // AABB at the sampled arc tangent, with safety margins for steering.
     for(const {p,b} of parkBoxes){const cx=(b.min.x+b.max.x)/2,cz=(b.min.z+b.max.z)/2,bw=(b.max.x-b.min.x)/2,bl=(b.max.z-b.min.z)/2,ux=v.dz,uz=-v.dx,fx=v.dx,fz=v.dz,dx=x-cx,dz=z-cz;
      if(Math.abs(dx)>bw+Math.abs(ux)*w+Math.abs(fx)*h||Math.abs(dz)>bl+Math.abs(uz)*w+Math.abs(fz)*h)continue;
      if(Math.abs(dx*ux+dz*uz)>w+Math.abs(ux)*bw+Math.abs(uz)*bl||Math.abs(dx*fx+dz*fz)>h+Math.abs(fx)*bw+Math.abs(fz)*bl)continue;
      laneHits.push([p.model,l.id,type,x,z]);
     }sweptVehicleSamples++;
    }
   }
  }
  assert.deepEqual(laneHits,[],'parking intersects full swept traffic vehicle footprint');
  const floor=(x,z,opts)=>resolvePedestrianFloor(x,z,opts,{terrain:m.terrainProfile,roadSurface:samp,authoredSurface:m.walkSurface}),obs=[...prepareWalkObstacles(m.colliders),...bazaarPropBounds];
  const walk=(a,b,expectedY,maxSteps=900)=>{
    const f=floor(a.x,a.z,{priorY:expectedY});assert(f,'missing start floor');
    const state={...a,y:f.y+.025,vx:0,vz:0,yaw:Math.atan2(-(b.x-a.x),-(b.z-a.z)),walking:true,rideMode:'walk'};
    for(let i=0;i<maxSteps&&Math.hypot(state.x-b.x,state.z-b.z)>.18;i++){const d=Math.hypot(state.x-b.x,state.z-b.z);advanceWalk(state,{forward:Math.min(1,d/.20)},.045,obs,floor)}
    assert(Math.hypot(state.x-b.x,state.z-b.z)<.24,JSON.stringify({a,b,state,blockers:obs.filter(v=>state.x>v.minX-.5&&state.x<v.maxX+.5&&state.z>v.minZ-.5&&state.z<v.maxZ+.5&&state.y+1.72>v.minY&&state.y<v.maxY).slice(0,6)}));
  };
  let bazaarWalks=0,padWalks=0,padProbes=0,bazaarRampProbes=0;
  for(const center of [-42,42])for(const side of [-1,1])for(const dz of [-.95,0,.95]){
   let prev=.004;
   for(let x=6.235;x<7.26;x+=.08){const y=samp.sampleLayers(zone.x+side*x,zone.z+center+dz).find(v=>v.kind==='sidewalk')?.y;
    assert(Number.isFinite(y),'missing authored crossing ramp');assert(y>=prev-.004&&y-prev<.025,'authored ramp discontinuity');prev=y;bazaarRampProbes++;
   }
   assert(Math.abs(prev-.129)<.01,'ramp not joined to adjacent pavement');
  }
  for(const side of [-1,1])for(const dir of [-1,1]){
    const x=zone.x+side*BAZAAR_WALK_BAND.center;
    // 90m uninterrupted actual sidewalk; both directions and both sides.
    walk({x,z:zone.z-dir*45},{x,z:zone.z+dir*45},.154,1150);bazaarWalks++;
  }
  for(const z of [-42,42])for(const side of [-1,1]){
    walk({x:zone.x-side*BAZAAR_WALK_BAND.center,z:zone.z+z},{x:zone.x+side*BAZAAR_WALK_BAND.center,z:zone.z+z},.154);bazaarWalks++;
  }
  for(const link of ORGANIC_CITY.pedestrianLinks){
    const pad=ORGANIC_CITY.anchors.find(p=>p.id===link.zone);assert(pad);
    for(let r=0;r<=4.35;r+=.25)for(let a=0;a<Math.PI*2;a+=Math.PI/12){
     const layers=samp.sampleLayers(pad.x+r*Math.cos(a),pad.z+r*Math.sin(a));
     assert(!layers.some(h=>h.kind==='sidewalk'&&Math.abs(h.y-.173)<.04),link.id+' actual raised slab still crosses landing disk');padProbes++;
    }
    const p=organicSample(link,Math.max(0,link.path.length-6.5)),a={x:p.x,z:p.z},b={x:pad.x,z:pad.z};
    walk(a,b,.154);walk(b,a,.17);padWalks+=2;
  }
  console.log(JSON.stringify({tier:tier?'Low':'High',fixtures:all.length,solidFixtures,orientedProbes:probes,bazaar,parked:parked.length,sweptVehicleSamples,zebraClear,bazaarWalks,bazaarRampProbes,padProbes,padWalks,trees:m.greenery.sites.length},null,2));
 }finally{m.dispose()}
}finally{await server.close();textures.forEach(t=>t.dispose());logo.dispose()}
