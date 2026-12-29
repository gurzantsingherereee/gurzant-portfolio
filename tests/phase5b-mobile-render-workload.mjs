// Camera-frustum submission count using actual Three city and licensed GLBs.
// Run with --high for desktop framing, otherwise Low portrait phone emulation.
// This measures geometry, not hardware FPS, GPU time or pixel quality.
import * as T from 'three';import {createServer} from 'vite';import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';installGLTFTestTransport();
const gradient=()=>({addColorStop(){}}),ctx={createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},createRadialGradient:gradient,createLinearGradient:gradient,measureText:t=>({width:String(t).length*12})};
globalThis.document={createElement(tag){if(tag==='video')return{play:async()=>{},pause(){},removeAttribute(){},load(){},addEventListener(){},removeEventListener(){}};return{width:512,height:512,getContext:()=>new Proxy(ctx,{get:(o,k)=>k in o?o[k]:()=>{}})}},createElementNS(){return{addEventListener(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}};
const s=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,hmr:false,watch:null},appType:'custom'}),load=n=>s.ssrLoadModule('/assets/drone/'+n+'.js');let m;
try{
 const [{buildScene},{projects},{LAUNCH,DISTRICTS,CONTACT}]=await Promise.all([load('scene'),load('projects'),load('flight')]);
 const textures=new Map(projects.filter(p=>p.image).map(p=>[p.id,new T.Texture({width:1200,height:800})])),logo=new T.Texture({width:193,height:184});
 const tier=process.argv.includes('--high')?'high':'low',lite=tier==='low';m=buildScene(null,textures,logo,lite,{deferHDR:true});let t=0;
 const set=(state,look=[state.x,state.y,state.z-30])=>{m.camera.position.set(state.x,state.y+2,state.z+5);m.camera.lookAt(...look);m.camera.updateMatrixWorld(true)};
 const update=(st)=>m.update(st,t+=lite?1/30:1/60,m.camera);
 for(const d of [LAUNCH,...DISTRICTS,CONTACT]){const st={x:d.x,y:4.4,z:d.z};set(st);for(let i=0;i<5;i++)update(st)}
 await Promise.all([m.infill.ready,m.streetDetails.ready,m.avenue.ready,m.surveyedLamps.ready]);const frustum=new T.Frustum(),mat=new T.Matrix4();
 function counts(){m.scene.updateMatrixWorld(true);frustum.setFromProjectionMatrix(mat.multiplyMatrices(m.camera.projectionMatrix,m.camera.matrixWorldInverse));let total=0,calls=0,shadow=0,sourceTotal=0,streamed=0,streamMs=0;const groups={};
 m.scene.traverseVisible(o=>{if(!o.isMesh&&!o.isPoints&&!o.isLine)return;if(o.frustumCulled&&!frustum.intersectsObject(o))return;let count=(o.geometry.index?.count||o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);sourceTotal+=count;if(o.userData.staticTriangleStream){const before=performance.now(),n=o.userData.staticTriangleStream.select(m.camera);streamMs+=performance.now()-before;if(n!==null){streamed+=count-n/3;count=n/3}}let root=o;while(root.parent&&root.parent!==m.scene)root=root.parent;const name=root.name||o.name||'unnamed';groups[name]??={tri:0,calls:0};groups[name].tri+=count;groups[name].calls++;total+=count;calls++;if(o.castShadow)shadow+=count});return{total:Math.round(total),sourceTotal:Math.round(sourceTotal),streamed:Math.round(streamed),streamMs:Math.round(streamMs*100)/100,heapMiB:Math.round(process.memoryUsage().heapUsed/1048576),calls,shadow:Math.round(shadow),groups:Object.entries(groups).sort((a,b)=>b[1].tri-a[1].tri).slice(0,14)}}
 m.camera.aspect=lite?390/844:1280/720;m.camera.updateProjectionMatrix();
 for(const [id,st,look] of [['Launch',{...LAUNCH,y:4.4},[0,4,-70]],['Bazaar',{x:0,y:4,z:-145},[0,4,-170]],['Downtown',{x:109,y:4,z:-90},[130,4,-90]],['Night District',{...DISTRICTS.find(d=>d.id==='drinks'),y:4.4},undefined],['Aerial',{x:0,y:112,z:186},[0,0,0]]]){
 set(st,look);for(let i=0;i<20;i++)update(st);await new Promise(r=>setTimeout(r,400));for(let i=0;i<10;i++)update(st);for(let i=0;i<60;i++)update(st);console.log(JSON.stringify({tier,id,...counts(),lampLOD:m.surveyedLamps.stats||null,gpuOrFPS:'not measured'}))
 }
}finally{m?.dispose();await s.close()}
