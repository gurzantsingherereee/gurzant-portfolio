import assert from 'node:assert/strict';import fs from 'node:fs';import {gunzipSync} from 'node:zlib';import * as T from 'three';import {createServer} from 'vite';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';installGLTFTestTransport();
const gradient=()=>({addColorStop(){}});globalThis.document={createElement(tag){if(tag==='canvas')return{width:512,height:512,getContext(){return new Proxy({createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},createRadialGradient:gradient,createLinearGradient:gradient,measureText(){return{width:140}}},{get:(o,k)=>k in o?o[k]:()=>{}})}};if(tag==='video')return{play:async()=>{},pause(){},removeAttribute(){},load(){},addEventListener(){},removeEventListener(){}};return {}},createElementNS(){return{addEventListener(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}};
const laneCache=JSON.parse(gunzipSync(fs.readFileSync('assets/drone/planning/organic-lane-cache-data.json.gz'))),server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]},appType:'custom'}),load=n=>server.ssrLoadModule('/assets/drone/'+n+'.js');
let m;
try{
 const [{buildScene},{projects},{CONTACT,LIMITS},{resolvePedestrianFloor,pedestrianClear,prepareWalkObstacles,walkCameraPose},{resolveGroundRideSurface},{groundRideCameraPose},{protectFlightCamera,cameraRoadFloor},{grassMeshHeight}]=await Promise.all(['scene','projects','flight','pedestrian','manual-traffic','physics-gameplay','camera-safety','grass-detail'].map(load));
 const tex=new Map(projects.filter(p=>p.image).map(p=>[p.id,new T.Texture({width:600,height:480})])),logo=new T.Texture({width:193,height:184});m=buildScene(null,tex,logo,true,{deferHDR:true,laneCache});let time=0;
 const visit=(x,y,z)=>{m.camera.position.set(x,y+6,z+7);m.camera.lookAt(x,y,z);for(let i=0;i<5;i++)m.update({x,y,z,yaw:0},time+=.12,m.camera);m.scene.updateMatrixWorld(true)};
 visit(CONTACT.x,10,CONTACT.z);const hill=m.cityDetails.chunks.get('contact');assert(hill?.visible,'contact detail streamed');const camera=m.camera;
 const visible=o=>{for(let p=o;p;p=p.parent)if(p.visible===false)return false;return true;};
 const ground=m.organicTerrain.ground,grid=m.organicTerrain.stats.grid,terrain=m.terrainProfile,roadSurface=m.cityLife.roadSurface;
 const color=o=>o.material?.color?.getHexString?.()??'none';

 const [{cameraPose},{HILL_WALKABLE_SURFACES},{cameraSmoothing},{FOREST_CABIN_SITE},{createColliderQuery}]=await Promise.all(['flight','city-details','camera-profiles','planning/mountain-geography','spatial-colliders'].map(load));
 const stateCases=[];
 for(const p of HILL_WALKABLE_SURFACES)stateCases.push({label:p.id,root:hill,state:{x:p.x,z:p.z,y:p.top+.025},modes:['walk','drone']});
 for(const [x,z] of [[75,110],[63,116]])stateCases.push({label:'hill-ground-'+x,root:hill,state:{x,z,y:terrain.heightAt(x,z)+.025},modes:['walk','car','bike','cycle','drone']});
 const cabin=m.forestCabin,site=FOREST_CABIN_SITE;
 for(const [x,z] of [[0,0],[0,4.5],[0,5.8],[0,8.5]]){const wx=site.x+x,wz=site.z+z,q=cabin.walkSurface(wx,wz);stateCases.push({label:'cabin-'+z,root:cabin.root,state:{x:wx,z:wz,y:(q?.y??terrain.heightAt(wx,wz))+.025},modes:['walk','drone']})}
 function selectedMaterial(o){return o.material?.isMaterial?o.material:null}
 let count=0,clearRays=0,blocked=[],maxNear=0;
 for(const c of stateCases){
  visit(c.state.x,c.state.y+2,c.state.z);const sp=createColliderQuery(),vp=createColliderQuery();sp.sync(m.colliders);vp.sync([...(m.cameraSolids||[]),...(m.cityDetails?.cameraSolids||[])]);
  // Double-sided triangle tests also detect an eye approaching the inside
  // of an otherwise front-sided opaque wall. Restore materials immediately.
  const changed=new Map();c.root.traverse(o=>{const mat=selectedMaterial(o);if(mat&&!mat.transparent&&!changed.has(mat)){changed.set(mat,mat.side);mat.side=T.DoubleSide}});
  try{
   for(const mode of c.modes)for(const index of [0,1,2]){
    let old=null,oldTarget=null;const state={...c.state,y:c.state.y+(mode==='drone'?1.6:0)};
    for(let j=0;j<=24;j++){
     state.yaw=j*Math.PI/12;const wanted=mode==='walk'?walkCameraPose(state,index):mode==='drone'?cameraPose(state,index):groundRideCameraPose(state,mode,index);
     const g=(x,z)=>{let y=cameraRoadFloor(Math.max(terrain.heightAt(x,z),terrain.waterAt(x,z)?.level??-Infinity),roadSurface.sampleLayers(x,z,true),state.y,mode==='drone'?-.12:.45);
      if(mode==='walk'){const q=cabin.walkSurface(x,z,{priorY:state.y})??m.cityDetails.walkSurface(x,z,{priorY:state.y});if(q&&q.y<=state.y+.43)y=Math.max(q.y,y)}return y;};
     const b=[...sp.camera(state,wanted.position,old,4.6),...vp.camera(state,wanted.position,old,4.6)],safe=protectFlightCamera({state,wanted:wanted.position,target:wanted.target,mode,firstPerson:index===2,boxes:b,floorAt:g,manualLook:false,previous:old,previousTarget:oldTarget,smooth:old?cameraSmoothing(.033):1,transitioning:!!old});
     assert(safe.position.every(Number.isFinite)&&safe.target.every(Number.isFinite),'finite camera');const eye=new T.Vector3(...safe.position),q=new T.Vector3(...safe.target).sub(eye).normalize();
     // Actual rendered triangles: near centre plus eight near-plane corner
     // directions. Specified camera near is .075m; padded query uses .4m.
     const right=new T.Vector3().crossVectors(q,new T.Vector3(0,1,0)).normalize(),up=new T.Vector3().crossVectors(right,q).normalize();
     for(const [a,d] of [[0,0],[-1,-1],[-1,1],[1,-1],[1,1],[0,-1],[0,1],[-1,0],[1,0]]){
      const direction=q.clone().addScaledVector(right,a*.75).addScaledVector(up,d*.75).normalize(),ray=new T.Raycaster(eye,direction,0,.12);
      const hit=ray.intersectObject(c.root,true).find(h=>visible(h.object)&&selectedMaterial(h.object)&&!h.object.material.transparent);
      if(hit){if(blocked.length<16)blocked.push({label:c.label,mode,index,yaw:j,eye:safe.position,aim:safe.target,dist:hit.distance,mesh:hit.object.name});maxNear=Math.max(maxNear,.12-hit.distance)}else clearRays++;
     }
     old=safe.position;oldTarget=safe.target;count++;
    }
   }
  }finally{for(const [mat,side] of changed)mat.side=side}
 }
 console.log(JSON.stringify({count,clearRays,expectedRays:count*9,blocked,maxNear}));
 assert(count>=900);assert.equal(clearRays,count*9,'actual near camera triangle hits '+JSON.stringify(blocked));
}finally{m?.dispose();await server.close();}
