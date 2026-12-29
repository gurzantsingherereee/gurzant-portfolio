/* Actual city geometry: neutral camera direction through 10,000 yaw poses.
   Ground vehicle stress poses are pedestrian-clear candidates, not a proof
   that every posed vehicle fits. Real controller mode switches reset smoothing. */
import assert from 'node:assert/strict';import {segmentHit} from '../assets/drone/collision.js';import fs from 'node:fs';import {gunzipSync} from 'node:zlib';import * as T from 'three';import {createServer} from 'vite';import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';installGLTFTestTransport();
const cv=()=>{const ctx={createRadialGradient:()=>({addColorStop(){}}),createLinearGradient:()=>({addColorStop(){}}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),measureText:s=>({width:s.length*8})};return{width:512,height:512,getContext:()=>new Proxy(ctx,{get:(o,k)=>k in o?o[k]:()=>{}})}};
globalThis.document={createElement(tag){return tag==='canvas'?cv():{play:async()=>{},pause(){},removeAttribute(){},load(){},addEventListener(){},removeEventListener(){}}},createElementNS(){return{addEventListener(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}};
const cache=JSON.parse(gunzipSync(fs.readFileSync('assets/drone/planning/organic-lane-cache-data.json.gz')));
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,hmr:false,watch:null},appType:'custom'});let m;
try{
 const load=n=>server.ssrLoadModule('/assets/drone/'+n+'.js'),[{buildScene},{projects},ped,cam,{createColliderQuery}]=await Promise.all(['scene','projects','pedestrian','camera-safety','spatial-colliders'].map(load)),t0=performance.now();
 const textures=new Map(projects.filter(p=>p.image).map(p=>[p.id,new T.Texture({width:512,height:512})])),logo=new T.Texture();m=buildScene(null,textures,logo,true,{deferHDR:true,laneCache:cache});const v=m.villa,site=v.site,t=m.terrainProfile,sampler=m.cityLife.roadSurface,sp=createColliderQuery({projectBatch:ped.prepareWalkObstacles});sp.sync(m.colliders);const rendered=createColliderQuery();rendered.sync([...(m.cameraSolids||[]),...(m.cityDetails?.cameraSolids||[])]);
 const actualFloor=(s,x,z)=>{let y=cam.cameraRoadFloor(Math.max(t.heightAt(x,z),t.waterAt(x,z)?.level??-Infinity),sampler.sampleLayers(x,z,true),s.y);const q=v.walkSurface(x,z,{priorY:s.y});if(q&&q.y<=s.y+.43)y=Math.max(y,q.y);return y};
 const solid=(p,b,r=.39)=>p[0]>b.minX-r&&p[0]<b.maxX+r&&p[1]>b.minY-r&&p[1]<b.maxY+r&&p[2]>b.minZ-r&&p[2]<b.maxZ+r;
 let poses=0,sky=0,overhead=0,inside=0,nearPlaneHits=0,examples=[],invalid=0,perMode={};
 const {cameraPose,sweepPose,LAUNCH,DISTRICTS,CONTACT}=await load('flight'),{groundRideCameraPose}=await load('physics-gameplay'),live=process.argv.includes('--live-profiles');
 const sites=[LAUNCH,...DISTRICTS,CONTACT],stats={};
 for(const place of sites){
 for(const i of [0,1,2,3,4,5,6,7,8,9,10,11]){
  const theta=i*2.399963,rad=i===0?0:4+i*2.1,wx=place.x+Math.sin(theta)*rad,wz=place.z+Math.cos(theta)*rad;
  const terrain=t.heightAt(wx,wz),water=t.waterAt(wx,wz),ground=Math.max(terrain,water?.level??-Infinity),layers=sampler.sampleLayers(wx,wz,true),road=layers.filter(q=>q.y<ground+8).sort((a,b)=>b.y-a.y)[0]?.y??ground;
  for(const ride of ['drone','walk','car','bike','cycle']){
   for(const h of (ride==='drone'?[.65,2.2,12,22]:[.025])){
    const st={x:wx,z:wz,y:Math.max(ground,road)+h,rideMode:ride,walking:ride==='walk'};
    if(ride!=='drone'&&(water||!ped.pedestrianClear(st,sp.near(wx,wz,1))))continue;
    if(ride==='drone'&&sp.near(wx,wz,1).some(q=>solid([wx,st.y,wz],q,.5)))continue;
    let previous=null,previousTarget=null;
    for(const mode of [0,1,2,0]){
      if(!live){previous=null;previousTarget=null;}
      for(const yaw of [0,1.570796,3.141592,4.712389]){
       st.yaw=yaw;
       const want=ride==='walk'?ped.walkCameraPose(st,mode):ride==='drone'?cameraPose(st,mode):live?groundRideCameraPose(st,ride,mode):{position:[st.x+Math.sin(yaw)*6.8,st.y+2.75,st.z+Math.cos(yaw)*6.8],target:[st.x-Math.sin(yaw)*7,st.y+1,st.z-Math.cos(yaw)*7]};
       const b=[...sp.camera(st,want.position,previous,4.6),...rendered.camera(st,want.position,previous,4.6)],floor=(x,z)=>ride==='walk'?actualFloor(st,x,z):cam.cameraRoadFloor(Math.max(t.heightAt(x,z),t.waterAt(x,z)?.level??-Infinity),sampler.sampleLayers(x,z,true),st.y,ride==='drone'?-.12:.45);
       const p=cam.protectFlightCamera({state:st,wanted:want.position,target:want.target,boxes:b,floorAt:floor,mode:ride,firstPerson:mode===2,previous,previousTarget,smooth:previous?.length ? .12 : 1,manualLook:false,transitioning:live&&!!previous});
       const [dx,dy,dz]=p.target.map((v,j)=>v-p.position[j]),length=Math.hypot(dx,dy,dz),rise=dy/length;
       const hits=b.some(q=>solid(p.position,q)),rayEnd=p.position.map((v,j)=>v+(p.target[j]-v)*.18/length),near=b.some(q=>segmentHit(p.position,rayEnd,q,.01)!==null);
       poses++;const label=ride+'_'+mode,stat=stats[label]??={count:0,inside:0,near:0,sky:0,overhead:0};stat.count++;
       if(!p.position.every(Number.isFinite)||!p.target.every(Number.isFinite)||length<.7)invalid++;
       if(rise>.85){sky++;stat.sky++;}if(rise<-.85){overhead++;stat.overhead++}
       if(hits){inside++;stat.inside++} if(near){nearPlaneHits++;stat.near++}
       if((hits||near||rise>.85||rise<-.85)&&examples.length<15)examples.push({ride,mode,st:{...st},want,previous,previousTarget,p,rise,hits,near});
       previous=p.position;previousTarget=p.target;
      }
    }
   }
  }
 }
 }
 perMode=stats;
 assert(poses>=9500);assert.equal(inside,0);assert.equal(nearPlaneHits,0);assert.equal(sky,0);assert.equal(overhead,0);assert.equal(invalid,0);
 // Deliberate pitch remains authoritative in open space.
 for(const ride of ['drone','walk'])for(const mode of [0,1,2])for(const pitch of [-.75,.75]){
  const state={x:20,y:20,z:20,yaw:.7},p=(ride==='drone'?cameraPose:ped.walkCameraPose)(state,mode,.2,pitch),q=cam.protectFlightCamera({state,wanted:p.position,target:p.target,mode:ride,firstPerson:mode===2,floorAt:()=>0,manualLook:true});
  assert.deepEqual(q.target,p.target,'manual pitch must remain exact');
 }
 console.log(JSON.stringify({site:[site.x,site.y,site.z],poses,cameraVisualSolids:(m.cameraSolids?.length||0)+(m.cityDetails?.cameraSolids?.length||0),skyOnly:sky,overhead,inside,nearPlaneHits,invalid,examples,perMode,cpuMs:performance.now()-t0},null,2));
}finally{m?.dispose();await server.close()}
