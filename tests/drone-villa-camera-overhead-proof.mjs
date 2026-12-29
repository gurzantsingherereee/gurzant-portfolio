import assert from 'node:assert/strict';import {segmentHit} from '../assets/drone/collision.js';import fs from 'node:fs';import {gunzipSync} from 'node:zlib';import * as T from 'three';import {createServer} from 'vite';import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';installGLTFTestTransport();
const cv=()=>{const ctx={createRadialGradient:()=>({addColorStop(){}}),createLinearGradient:()=>({addColorStop(){}}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),measureText:s=>({width:s.length*8})};return{width:512,height:512,getContext:()=>new Proxy(ctx,{get:(o,k)=>k in o?o[k]:()=>{}})}};
globalThis.document={createElement(tag){return tag==='canvas'?cv():{play:async()=>{},pause(){},removeAttribute(){},load(){},addEventListener(){},removeEventListener(){}}},createElementNS(){return{addEventListener(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}};
const cache=JSON.parse(gunzipSync(fs.readFileSync('assets/drone/planning/organic-lane-cache-data.json.gz')));
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,hmr:false,watch:null},appType:'custom'});let m;
try{
 const load=n=>server.ssrLoadModule('/assets/drone/'+n+'.js'),[{buildScene},{projects},ped,cam,{createColliderQuery}]=await Promise.all(['scene','projects','pedestrian','camera-safety','spatial-colliders'].map(load)),t0=performance.now();
 const textures=new Map(projects.filter(p=>p.image).map(p=>[p.id,new T.Texture({width:512,height:512})])),logo=new T.Texture();m=buildScene(null,textures,logo,true,{deferHDR:true,laneCache:cache});const v=m.villa,site=v.site,t=m.terrainProfile,sampler=m.cityLife.roadSurface,sp=createColliderQuery({projectBatch:ped.prepareWalkObstacles});sp.sync(m.colliders);
 const actualFloor=(s,x,z)=>{let y=cam.cameraRoadFloor(Math.max(t.heightAt(x,z),t.waterAt(x,z)?.level??-Infinity),sampler.sampleLayers(x,z,true),s.y);const q=v.walkSurface(x,z,{priorY:s.y});if(q&&q.y<=s.y+.43)y=Math.max(y,q.y);return y};
 const solid=(p,b,r=.39)=>p[0]>b.minX-r&&p[0]<b.maxX+r&&p[1]>b.minY-r&&p[1]<b.maxY+r&&p[2]>b.minZ-r&&p[2]<b.maxZ+r;
 let poses=0,sky=0,overhead=0,inside=0,nearPlaneHits=0,shortAvatarShown=0,examples=[],invalid=0,exactRepro=null;
 for(const dy of [.145,3.495,6.845,10.165]){
 for(const x of [-16,-13.8,-12,-10.5,-9,-7.2,-6,-3,0,4,10,18]){
 for(const z of [-11,-8,-6.1,-3.4,0,3.4,6.1,8,11]){
  const wx=site.x+x,wz=site.z+z,f=v.walkSurface(wx,wz,{priorY:site.y+dy});if(!f)continue;
  const st={x:wx,z:wz,y:f.y+.025,walking:true,rideMode:'walk'};if(!ped.pedestrianClear(st,sp.near(wx,wz,1)))continue;
  for(const mode of [0,1]){
   const floor=(x,z)=>actualFloor(st,x,z);let previous=null,previousTarget=null;
   for(let i=0;i<8;i++){
    st.yaw=i*Math.PI/4;const want=ped.walkCameraPose(st,mode),b=sp.camera(st,want.position,previous,4.6),p=cam.protectFlightCamera({state:st,wanted:want.position,target:want.target,boxes:b,floorAt:floor,mode:'walk',previous,previousTarget,smooth:.12});
    const dx=p.target[0]-p.position[0],dy=p.target[1]-p.position[1],dz=p.target[2]-p.position[2],rise=dy/Math.hypot(dx,dy,dz);
    poses++;if(!p.position.every(Number.isFinite)||!p.target.every(Number.isFinite)||Math.hypot(dx,dy,dz)<.7)invalid++;if(rise<-.7){overhead++;if(examples.length<5)examples.push({st:{...st},mode,want,previous,previousTarget,result:p,rise})}if(dy>.45&&rise>.85){sky++;if(examples.length<5)examples.push({st:{...st},mode,want,previous,previousTarget,result:p,rise})}
    if(b.some(q=>solid(p.position,q)))inside++;
    const length=Math.hypot(dx,dy,dz),nearEnd=[p.position[0]+dx*.18/length,p.position[1]+dy*.18/length,p.position[2]+dz*.18/length];
    if(b.some(q=>segmentHit(p.position,nearEnd,q,.01)!==null))nearPlaneHits++;
    if(Math.hypot(p.position[0]-st.x,p.position[2]-st.z)<1.4&&!p.hideOwn)shortAvatarShown++;

    if(mode===0&&i===0&&x===-9&&z===6.1&&Math.abs(st.y-site.y-.145)<.02)exactRepro={st:{...st},result:p,rise};
    previous=p.position;previousTarget=p.target;
   }
  }
 }}}
 assert(poses>=2500&&exactRepro,'must traverse actual villa Follow/Close walk poses and prior reported case');
 assert.equal(overhead,0,'neutral Follow/Close may not point almost vertically down');assert.equal(nearPlaneHits,0,'actual camera near clip ray remains out of collision geometry');assert.equal(shortAvatarShown,0,'close eye must conceal the obstructing avatar');
 // Intentional manual look remains authoritative in non-obstructed space,
 // including a steeper deliberate downward or upward angle.
 const manual={x:0,y:1,z:0,yaw:.7};for(const pitch of [-.75,.75]){const pose=ped.walkCameraPose(manual,1,.2,pitch),result=cam.protectFlightCamera({state:manual,wanted:pose.position,target:pose.target,mode:'walk',floorAt:()=>0});assert.deepEqual(result.target,pose.target);}
 assert.equal(sky,0,'no almost-vertical emergency view at neutral user look');assert.equal(inside,0,'camera must remain outside actual walls/slabs');assert.equal(invalid,0,'camera vectors are finite, nondegenerate');
 assert(exactRepro.result.position[1]<site.y+3.47,'reported lower-storey visitor camera must not jump above the next floor');
 console.log(JSON.stringify({site:[site.x,site.y,site.z],poses,skyOnly:sky,overhead,inside,nearPlaneHits,shortAvatarShown,manualLook:'preserved up/down in clear space',invalid,exactRepro,examples,cpuMs:performance.now()-t0},null,2));
}finally{m?.dispose();await server.close()}
