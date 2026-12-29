import fs from 'node:fs';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {createServer} from 'vite';
import * as T from 'three';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
installGLTFTestTransport();
function fakeCanvas(){const grad=()=>({addColorStop(){}}),ctx={createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},createRadialGradient:grad,createLinearGradient:grad,measureText(s){return {width:String(s).length*12}}};return{width:640,height:144,getContext:()=>new Proxy(ctx,{get:(o,k)=>k in o?o[k]:()=>{}})}}
globalThis.document={createElement(tag){if(tag==='canvas')return fakeCanvas();if(tag==='video')return{play:async()=>{},pause(){},removeAttribute(){},load(){},addEventListener(){},removeEventListener(){}};return{}},createElementNS(){return{addEventListener(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}};
const laneCache=JSON.parse(gunzipSync(fs.readFileSync(new URL('../assets/drone/planning/organic-lane-cache-data.json.gz',import.meta.url))));
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]},appType:'custom'});let m;
const mod=n=>server.ssrLoadModule('/assets/drone/'+n+'.js');
try{
 const [{buildScene},{projects}]=await Promise.all(['scene','projects'].map(mod));const lite=process.argv.includes('--low'),tier=lite?'low':'high';
 m=buildScene(null,new Map(projects.filter(p=>p.image).map(p=>[p.id,new T.Texture({width:512,height:512})])),new T.Texture(),lite,{deferHDR:true,laneCache});
 let time=0;const state={x:113,y:10,z:-68};m.camera.position.set(113,12,-68);m.camera.aspect=1200/800;m.camera.updateProjectionMatrix();m.camera.lookAt(113,10,-95);
 for(let i=0;i<4;i++)m.update(state,time+=.15,m.camera);
 await Promise.all([m.infill.ready,m.avenue.ready,m.streetDetails.ready]);
 for(let i=0;i<200&&m.scene.getObjectByName('coastal-downtown-stage1')?.userData.legacyHighwayTrianglesRemoved===undefined;i++)await new Promise(resolve=>setTimeout(resolve,50));
 for(let i=0;i<12;i++)m.update(state,time+=.15,m.camera);
 m.scene.updateMatrixWorld(true);m.camera.updateMatrixWorld(true);
 const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(m.camera.projectionMatrix,m.camera.matrixWorldInverse));const rows=[],groups=new Map();
 m.scene.traverseVisible(o=>{if(!o.isMesh||o.frustumCulled&&!frustum.intersectsObject(o))return;const geom=o.geometry,range=geom.drawRange,vertices=Math.min(geom.index?.count??geom.attributes.position.count,range.count),instances=o.isInstancedMesh?o.count:1,triangles=vertices/3*instances,draws=Array.isArray(o.material)?geom.groups.length:1;
 const parents=[];for(let p=o;p&&p!==m.scene;p=p.parent)parents.unshift(p.name||p.type);const group=parents[0];const rec={group,path:parents.join('/'),triangles,draws,instances,shadow:o.castShadow};rows.push(rec);const acc=groups.get(group)||{group,triangles:0,draws:0,shadowTriangles:0};acc.triangles+=triangles;acc.draws+=draws;if(o.castShadow)acc.shadowTriangles+=triangles;groups.set(group,acc);
 });
 const hardware=m.cityLife.metroDetail.repeatRoot.children;
 const total=hardware.reduce((n,o)=>n+o.count,0),visible=hardware.filter(o=>frustum.intersectsObject(o)),hardwareCamera={oldInstances:total,submitted:visible.reduce((n,o)=>n+o.count,0),draws:visible.length};
 const sun=m.scene.children.find(o=>o.isDirectionalLight&&o.castShadow);let hardwareShadow=null;
 if(sun){sun.shadow.updateMatrices(sun);const shadowFrustum=sun.shadow.getFrustum(),shadowVisible=hardware.filter(o=>shadowFrustum.intersectsObject(o));hardwareShadow={oldInstances:total,submitted:shadowVisible.reduce((n,o)=>n+o.count,0),draws:shadowVisible.length};}
 assert(hardwareCamera.submitted<total*.6);if(hardwareShadow)assert(hardwareShadow.submitted<total*.6);
 console.log(JSON.stringify({tier,hardwareCamera,hardwareShadow,camera:m.camera.position.toArray(),totalTriangles:rows.reduce((s,o)=>s+o.triangles,0),totalDraws:rows.reduce((s,o)=>s+o.draws,0),groups:[...groups.values()].sort((a,b)=>b.triangles-a.triangles).slice(0,25),top:rows.sort((a,b)=>b.triangles-a.triangles).slice(0,35)},null,2));
}finally{m?.dispose();await server.close();}
