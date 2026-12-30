import assert from 'node:assert/strict';import fs from 'node:fs';import {gunzipSync} from 'node:zlib';import * as T from 'three';import {createServer} from 'vite';import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';installGLTFTestTransport();
const cv=()=>{const ctx={createRadialGradient:()=>({addColorStop(){}}),createLinearGradient:()=>({addColorStop(){}}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),measureText:s=>({width:s.length*8})};return{width:512,height:512,getContext:()=>new Proxy(ctx,{get:(o,k)=>k in o?o[k]:()=>{}})}};
globalThis.document={createElement(tag){return tag==='canvas'?cv():{play:async()=>{},pause(){},removeAttribute(){},load(){},addEventListener(){},removeEventListener(){}}},createElementNS(){return{addEventListener(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}};
const cache=JSON.parse(gunzipSync(fs.readFileSync('assets/drone/planning/organic-lane-cache-data.json.gz')));
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,hmr:false,watch:null},appType:'custom'});let m;
try{
 const load=n=>server.ssrLoadModule('/assets/drone/'+n+'.js'),[{buildScene},{projects},ped,cam,{createColliderQuery},{mediaAspect}]=await Promise.all(['scene','projects','pedestrian','camera-safety','spatial-colliders','campaign-media'].map(load));
 const textures=new Map(projects.filter(p=>p.image).map(p=>[p.id,new T.Texture({width:512,height:512})])),logo=new T.Texture();m=buildScene(null,textures,logo,true,{deferHDR:true,laneCache:cache});const v=m.villa,s=v.site,interior=v.interior,group=interior.group,sp=createColliderQuery({projectBatch:ped.prepareWalkObstacles});sp.sync(m.colliders);
 assert.equal(v.solids.length,543,'approved basement and original villa collision assembly');assert.equal(v.garage.bays.length,10);
 const originalIds=['ground-lounge','ground-lounge-back','living-table','lounge-display','dining-table','kitchen-counter','studio-desk','middle-sofa','middle-table','middle-front-bedroom--1','middle-front-bedroom-1','middle-rear-bedroom--1','middle-rear-bedroom-1','penthouse-bedroom--1','penthouse-bedroom-1','penthouse-sofa','penthouse-table'];
 for(const id of originalIds)assert(v.solids.some(b=>b.id==='villa-'+id),id+' original collider retained');
 const stats=interior.stats();assert(stats.draws<=35&&stats.triangles<55000,'Low interior bounded batch budget '+JSON.stringify(stats));assert(stats.originalTextureBytes===262144);
 assert(interior.artMounts.length>=6);for(const art of interior.artMounts){assert.equal(art.material.map,textures.get(art.userData.campaignId));const {width,height}=art.geometry.parameters;assert(Math.abs(width/height-mediaAspect(art.userData.campaignId))<1e-6&&art.material.toneMapped===false,'art ratio and source color retained');}
 assert(!group.visible,'interior hidden until nearby');v.update({x:s.x-7,y:s.y+2,z:s.z},1,'sunset');assert(group.visible);v.update({x:s.x+100,y:s.y+20,z:s.z},2,'day');assert(!group.visible);v.update({x:s.x-7,y:s.y+2,z:s.z},3,'night');assert(group.visible);
 assert.equal(interior.setAccentLighting(false),false);assert.equal(interior.accentLighting,false);assert.equal(interior.setAccentLighting(true),true);
 const floor=(x,z,o)=>v.walkSurface(x,z,o),obstacles=(a,b)=>sp.movement(a,b,1);
 function at(x,z,y,r=.35){const f=floor(s.x+x,s.z+z,{priorY:s.y+y+.025});if(!f||Math.abs(f.y-s.y-y)>.03)return null;const p={x:s.x+x,y:f.y+.025,z:s.z+z};return ped.pedestrianClear(p,sp.near(p.x,p.z,.8),r)?p:null}
 for(const p of v.interiorInteractionPoints){assert(at(p.x-s.x,p.z-s.z,p.y-s.y-.025,.40),p.id+' exact standing point');assert(Math.hypot(p.standing.x-p.target.x,p.standing.z-p.target.z)<2.6,p.id+' reach distance');}
 // Four-neighbor actual floor and collision grid. Pick reachable local room
 // targets geometrically instead of teleporting to predetermined furniture.
 // Then drive each segment through the same walk integrator.
 const stride=.20,gridX=-15.60,gridZ=-8.2,cols=73,rows=83,levelProof=[];
 for(const y of [.12,3.47,6.82]){
  const pts=[],links=new Map();for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const p=at(gridX+i*stride,gridZ+j*stride,y);pts.push(p);}
  const start=pts.map((p,i)=>p?{p,i,d:Math.hypot(p.x-s.x+7,p.z-s.z)}:null).filter(Boolean).sort((a,b)=>a.d-b.d)[0];assert(start);const q=[start.i],prev=new Map([[start.i,-1]]);
  for(let n=0;n<q.length;n++){const id=q[n],p=pts[id],i=id%cols,j=Math.floor(id/cols);for(const [ii,jj] of [[i+1,j],[i-1,j],[i,j+1],[i,j-1]]){if(ii<0||ii>=cols||jj<0||jj>=rows)continue;const to=jj*cols+ii,r=pts[to];if(!r||prev.has(to))continue;const mid={x:(p.x+r.x)/2,y:p.y,z:(p.z+r.z)/2};if(!ped.pedestrianClear(mid,obstacles(p,r),.35))continue;prev.set(to,id);q.push(to);}}
  const targets=[];
  for(const side of [-1,1])for(const rear of [true,false]){
   const tx=rear?-12.4:(y===6.82?-5.4:-4.3),tz=side*4.5;
   const hit=q.map(id=>({id,p:pts[id]})).filter(({p})=>side*(p.z-s.z)>3.35&&(rear?p.x-s.x<-9.35:p.x-s.x>-8.65)&&p.x-s.x<(y===6.82?-3.7:-1.15)).sort((a,b)=>Math.hypot(a.p.x-s.x-tx,a.p.z-s.z-tz)-Math.hypot(b.p.x-s.x-tx,b.p.z-s.z-tz))[0];assert(hit,'connected room on '+y+' '+side+' '+rear);
   const path=[];for(let k=hit.id;k!==-1;k=prev.get(k))path.unshift(pts[k]);const way=[];for(let i=0;i<path.length;i++){if(i===0||i===path.length-1){way.push(path[i]);continue;}const a=path[i-1],b=path[i],c=path[i+1];if(Math.abs((b.x-a.x)-(c.x-b.x))>.001||Math.abs((b.z-a.z)-(c.z-b.z))>.001)way.push(b);}
   let walker={...way[0],yaw:0,vx:0,vz:0,walking:true,rideMode:'walk'};let steps=0;
   // Follow path and return through the same real connection; no teleport between room/door segments.
   const visits=[...way.slice(1),...way.slice(0,-1).reverse()];
   for(const goal of visits){for(let n=0;n<150&&Math.hypot(walker.x-goal.x,walker.z-goal.z)>.065;n++){
     const distance=Math.hypot(walker.x-goal.x,walker.z-goal.z);walker.yaw=Math.atan2(walker.x-goal.x,walker.z-goal.z);walker.vx=walker.vz=0;ped.advanceWalk(walker,{forward:Math.min(.75,Math.max(.12,distance*3))},.075,obstacles(walker,goal),floor);steps++;
    }
    assert(Math.hypot(walker.x-goal.x,walker.z-goal.z)<.11,'real walk room route/return '+JSON.stringify({y,side,rear,goal,walker}));
   }
   targets.push({side,rear,x:hit.p.x-s.x,z:hit.p.z-s.z,walkSteps:steps});
  }
  levelProof.push({y,reachable:prev.size,rooms:targets});
 }
 // Real new visual-only finish/decoration rays in matching standing views;
 // geometry must never intersect the near camera plane.
 const camera=new T.PerspectiveCamera(67,1.25,.1,80),ray=new T.Raycaster(),pos=new T.Vector3(),world=new T.Vector3(),dir=new T.Vector3();m.scene.updateMatrixWorld(true);let rays=0,blocked=[];
 const floorAt=(st,x,z)=>{const q=v.walkSurface(x,z,{priorY:st.y});return q?.y??m.terrainProfile.heightAt(x,z)};
 for(const st0 of [...v.interiorInteractionPoints.map(p=>p.standing),...levelProof.flatMap(l=>l.rooms.map(r=>({x:s.x+r.x,y:s.y+l.y+.025,z:s.z+r.z})))]){
  for(let yaw=0;yaw<Math.PI*2-.001;yaw+=Math.PI/4){
   const st={...st0,yaw,walking:true,rideMode:'walk'};
   for(const mode of [0,1]){
    const want=ped.walkCameraPose(st,mode),boxes=sp.camera(st,want.position,null,4.6),p=cam.protectFlightCamera({state:st,wanted:want.position,target:want.target,boxes,floorAt:(x,z)=>floorAt(st,x,z),mode:'walk',smooth:1});
    camera.position.fromArray(p.position);camera.lookAt(...p.target);camera.updateMatrixWorld(true);
    for(const xx of [-.6,0,.6])for(const yy of [-.6,0,.6]){world.set(xx,yy,-1).unproject(camera);pos.copy(camera.position);dir.copy(world).sub(pos).normalize();ray.set(pos,dir);ray.near=0;ray.far=.16;const hit=ray.intersectObject(group,true)[0];rays++;if(hit)blocked.push({at:st0,yaw,mode,d:hit.distance,mesh:hit.object.name});}
   }
  }
 }
 assert(!blocked.length,'new visible interior clipping '+JSON.stringify(blocked.slice(0,4)));
 console.log(JSON.stringify({site:[s.x,s.y,s.z],stats,artIds:interior.artIds,solids:v.solids.length,interactionPoints:v.interiorInteractionPoints,levels:levelProof,nearRays:rays,blocked},null,2));
 m.dispose();assert(!group.parent,'interior removed on Exit/dispose');m=null;
}finally{m?.dispose();await server.close()}
