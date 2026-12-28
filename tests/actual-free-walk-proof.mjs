/* CPU integration: simulate movement through rendered scene floor layers and actual
   collider envelopes. This is not a GPU render or exhaustive every-square-metre claim. */
import assert from 'node:assert/strict';import fs from 'node:fs/promises';import * as T from 'three';import {createServer} from 'vite';import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
installGLTFTestTransport();function canvas(){const gradient=()=>({addColorStop(){}}),ctx={createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},createRadialGradient:gradient,createLinearGradient:gradient,measureText(s){return{width:String(s).length*12}}};return{width:512,height:512,getContext:()=>new Proxy(ctx,{get:(o,k)=>k in o?o[k]:()=>{}})}}globalThis.document={createElement(tag){if(tag==='canvas')return canvas();if(tag==='video')return{play:async()=>{},pause(){},removeAttribute(){},load(){},addEventListener(){},removeEventListener(){}};return{}},createElementNS(){return{addEventListener(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}};
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,hmr:false,watch:null},appType:'custom'});const load=n=>server.ssrLoadModule('/assets/drone/'+n+'.js');
const [{buildScene},{projects},{LAUNCH,DISTRICTS,CONTACT},{resolvePedestrianFloor,prepareWalkObstacles,safeWalkSpawn,advanceWalk,pedestrianClear,bazaarPropBounds},{ORGANIC_CITY},{METRO_STATIONS,METRO_SURFACE},{organicSample}]=await Promise.all(['scene','projects','flight','pedestrian','planning/organic-plan','metro-network','planning/organic-roads'].map(load));
const textures=new Map(projects.filter(p=>p.image).map(p=>[p.id,new T.Texture({width:600,height:480})])),logo=new T.Texture({width:193,height:184});
const report={districts:[],bridges:[],metro:[],dryLand:null,water:null,building:null,guardrail:null};
try{const m=buildScene(null,textures,logo,true,{deferHDR:true});try{
 let clock=0;for(const zone of [LAUNCH,...DISTRICTS,CONTACT]){m.camera.position.set(zone.x,11,zone.z+5);for(let i=0;i<3;i++)m.update({x:zone.x,y:10,z:zone.z},clock+=.15,m.camera);}
 await Promise.all([m.infill.ready,m.avenue.ready,m.streetDetails.ready]);for(const zone of [DISTRICTS[0],DISTRICTS.find(d=>d.id==='tech')]){for(let i=0;i<3;i++)m.update({x:zone.x,y:10,z:zone.z},clock+=.15,m.camera);}
 // Earlier sampler did not expose all tagged triangle layers. The final traffic
 // patch does. For isolated base testing, independently query actual existing
 // sampler at closely spaced expected elevations to obtain equivalent layers.
 const road=m.cityLife.roadSurface,sampler={...road,sampleLayers:road.sampleLayers||((x,z)=>{const seen=[];for(let y=-1;y<18;y+=.3){const q=road.sampleKind(x,z,y);if(q&&!seen.some(v=>Math.abs(v.y-q.y)<.015))seen.push(q)}return seen})};
 const floor=(x,z,opt)=>resolvePedestrianFloor(x,z,opt,{terrain:m.terrainProfile,roadSurface:sampler,authoredSurface:m.walkSurface});
 const obs=[...prepareWalkObstacles(m.colliders),...bazaarPropBounds];
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),pose=p=>({...p,y:p.y+.025,vx:0,vz:0,yaw:0,walking:true,rideMode:'walk'});
 function traceWalk(start,waypoints,label){let s={...start,vx:0,vz:0,yaw:0,walking:true,rideMode:'walk'},steps=0,travel=0;const old={...s};for(const q of waypoints){let prev=dist(s,q),stalled=0;
  for(let i=0;i<280&&dist(s,q)>.16;i++){let dx=q.x-s.x,dz=q.z-s.z;s.yaw=Math.atan2(-dx,-dz);const last={...s};advanceWalk(s,{forward:Math.min(1,dist(s,q)/.17)},.045,obs,floor);travel+=dist(last,s);steps++;if(dist(s,q)>=prev-.004)stalled++;else stalled=0;prev=dist(s,q);if(stalled>30)return{ok:false,label,steps,travel,blocked:{x:s.x,y:s.y,z:s.z},target:q};}
  if(dist(s,q)>.21)return{ok:false,label,steps,travel,blocked:s,target:q};}
 return{ok:true,label,steps,travel:+travel.toFixed(2),start:[old.x,old.y,old.z],end:[s.x,s.y,s.z]};}
 function safeLine(a,b){let y=a.y;const L=dist(a,b),n=Math.ceil(L/.22);for(let i=1;i<=n;i++){const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n,q=floor(x,z,{priorY:y});if(!q||Math.abs(y-q.y-.025)>.38||!pedestrianClear({x,z,y:q.y+.025},obs))return false;y=q.y+.025;}return true;}
 for(const zone of [LAUNCH,...DISTRICTS,CONTACT]){
  const start=safeWalkSpawn({x:zone.x,z:zone.z,y:10,rideMode:'drone'},obs,floor);assert(start,zone.id+' no dry spawn');
  let result=null;for(const length of [13,10,7]){for(let i=0;i<24;i++){const a=i*Math.PI/12,q={x:start.x+Math.cos(a)*length,z:start.z+Math.sin(a)*length};if(!safeLine(start,q))continue;const r=traceWalk(start,[q],zone.id);if(r.ok){result=r;break}}if(result)break}
  assert(result,zone.id+' could not walk 7m from an actual district spawn');report.districts.push(result);
 }
 // Walk across genuine bare terrain far enough from every road centreline, not a paved surrogate.
 outer:for(let z=-245;z<235;z+=11)for(let x=-240;x<285;x+=11){const p=floor(x,z,{priorY:null});if(!p||p.kind!=='ground')continue;const start=pose({x,z,y:p.y});if(!pedestrianClear(start,obs))continue;for(const q of [{x:x+12,z},{x,z:z+12}]){const end=floor(q.x,q.z,{priorY:start.y});if(end?.kind!=='ground'||!safeLine(start,q))continue;const r=traceWalk(start,[q],'unrestricted dry land');if(r.ok){report.dryLand=r;break outer}}}assert(report.dryLand,'cannot free roam dry land');
 // A diagonal measured GLB building must block its real volume but permit a
 // visibly empty corner of its conservative enclosing AABB.
 outer2:for(const b of obs.filter(v=>v.id?.startsWith('v3-')&&v.corners?.length>=4)){
  const cx=(b.minX+b.maxX)/2,cz=(b.minZ+b.maxZ)/2;
  if(pedestrianClear({x:cx,y:b.minY+.025,z:cz},[b]))continue;
  for(const x of [b.minX+.10,b.maxX-.10])for(const z of [b.minZ+.10,b.maxZ-.10]){
   const p=floor(x,z,{priorY:null});if(!p||!pedestrianClear({x,y:p.y+.025,z},obs))continue;
   const simple={...b};delete simple.corners;if(pedestrianClear({x,y:p.y+.025,z},[simple]))continue;
   const result=traceWalk(pose({x,z,y:p.y}),[{x:cx,z:cz}],'measured building wall');
   if(!result.ok){report.building={id:b.id,emptyAabbCornerWalkable:true,actualWallBlocked:true,blocked:result.blocked};break outer2;}
  }
 }assert(report.building,'could not prove genuine building wall and empty AABB corner');
 // Guardrail collision remains real. Start at the actual deck level a few metres
 // from a generated .7m-high bridge rail and walk towards its physical envelope.
 outer3:for(const b of m.transport.colliders.filter(q=>q.minY>2&&Math.abs(q.maxY-q.minY-.7)<.04)){
  const x=(b.minX+b.maxX)/2,z=(b.minZ+b.maxZ)/2;
  for(const a of [0,Math.PI/2,Math.PI,Math.PI*1.5]){const p={x:x+Math.cos(a)*2.5,z:z+Math.sin(a)*2.5},f=floor(p.x,p.z,{priorY:b.minY});if(!f||Math.abs(f.y-b.minY)>.25)continue;
   const start=pose({...p,y:f.y});if(!pedestrianClear(start,obs))continue;
   const result=traceWalk(start,[{x,z}],'actual bridge guardrail');if(!result.ok&&result.travel>.25){report.guardrail={blocked:true,start:[start.x,start.y,start.z],end:result.blocked};break outer3;}
  }
 }assert(report.guardrail,'could not prove physical guardrail blocks walking');

 // Two physical elevated road segments are walked along their real carriageway
 // near one safe lane; no teleport to ground or a different grade.
 for(const r of ORGANIC_CITY.roads.filter(r=>r.grade&&r.path.length>25)){
  for(let d=4;d<r.path.length-12&&report.bridges.length<2;d+=5){const p=organicSample(r,d),q=organicSample(r,d+10);if(p.y<2.4||q.y<2.4||Math.abs(p.y-q.y)>1.5)continue;
   for(const side of [-1,1]){const offset=Math.min(2.1,p.width*.26)*side,a={x:p.x+p.dz*offset,z:p.z-p.dx*offset},b={x:q.x+q.dz*offset,z:q.z-q.dx*offset};
    const f=floor(a.x,a.z,{priorY:p.y+.025});if(!f||Math.abs(f.y-p.y)>.25)continue;const start=pose({...a,y:f.y});if(!pedestrianClear(start,obs)||!safeLine(start,b))continue;
    const result=traceWalk(start,[b],r.id);if(result.ok){assert(result.end[1]>1.8);report.bridges.push(result);break;}
   }
  }if(report.bridges.length>=2)break;
 }assert.equal(report.bridges.length,2,'actual elevated deck walking not demonstrated');
 // All actual metro stairs are walked from min to max on the named station's staircase.
 for(const station of METRO_STATIONS){
  const point=t=>({x:station.x+station.dx*station.accessDirection*(19-t*13)+station.dz*station.side*5.15,z:station.z+station.dz*station.accessDirection*(19-t*13)-station.dx*station.side*5.15});
  const bottom=point(0),top=point(1),f=floor(bottom.x,bottom.z,{priorY:.1}),start=f&&pose({...bottom,y:f.y});
  if(!start||!pedestrianClear(start,obs)){report.metro.push({zone:station.zone,ok:false,reason:'no bottom surface'});continue}
  const result=traceWalk(start,[top],station.zone+' actual metro stair');if(result.ok)assert(result.end[1]>METRO_SURFACE-.4,station.zone+' walker remained under metro stairs');report.metro.push(result);
 }
 assert.equal(report.metro.filter(r=>r.ok).length,8,'not every actual metro staircase walked');
 // Walk toward actual lake water until blocked; no water/ground cross-through.
 let s=null;for(let i=0;i<24&&!s;i++){const a=i*Math.PI/12,start={x:-140+Math.cos(a)*22,z:-69+Math.sin(a)*16},f=floor(start.x,start.z,{priorY:null});if(f&&!m.terrainProfile.waterAt(start.x,start.z,.34)){const p=pose({...start,y:f.y});if(pedestrianClear(p,obs))s=p}}assert(s);
 const res=traceWalk(s,[{x:-140,z:-69}],'lake boundary');assert(!res.ok,'walker crossed physical lake');assert(!m.terrainProfile.waterAt(res.blocked.x,res.blocked.z,.34));report.water={blockedBeforeWater:true,end:res.blocked};
 console.log(JSON.stringify(report,null,2));
 }finally{m.dispose()}
}finally{await server.close();textures.forEach(t=>t.dispose());logo.dispose()}
