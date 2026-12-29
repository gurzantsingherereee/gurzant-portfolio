// Optional Linux graphics proof, independent of browser/GPU availability.
// node tests/drone-native-surface-proof.mjs [out-dir]
// Three r180 itself expands all includes, UV, fog, light and shadow macros;
// Python sends those exact sources to a real surfaceless OpenGL ES driver.
import {mkdtempSync,writeFileSync,mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {createServer} from 'vite';
import * as T from 'three';
import {WebGLProgram} from 'three/src/renderers/webgl/WebGLProgram.js';
import {citySurface} from '../assets/drone/surface-shaders.js';
import {createRainField} from '../assets/drone/rain-field.js';
import graph from '../assets/drone/planning/organic-city-graph.json' with {type:'json'};
const out=process.argv[2]?resolve(process.argv[2]):mkdtempSync(join(tmpdir(),'air-material-proof-'));
mkdirSync(out,{recursive:true});
const programs=[],rain=createRainField(new T.Scene());rain.set('rain','high');
for(const [name,kind,mapped,packed,high,instance] of [
 ['unmapped-road','road',false,false,false,false],['road-pbr','road',true,true,false,false],
 ['road-independent-ao','road',true,false,false,false],['road-hdr-shadow','road',true,true,true,false],
 ['concrete-instanced','concrete',true,false,true,true],['terrain-pbr-high','terrain',true,true,true,false],['terrain-surface-low','terrain',false,false,false,false],['paver-packed-high','concrete',true,true,true,false],['paver-lod','concrete',true,false,false,false],['window-instanced','glass',false,false,true,true],['rain-lines','rain',false,false,false,false],
]){
 const isRain=kind==='rain',m=isRain?rain.mesh.material:new T.MeshStandardMaterial();if(mapped){m.map=new T.Texture();m.normalMap=new T.Texture();m.roughnessMap=new T.Texture();m.aoMap=packed?m.roughnessMap:new T.Texture()}
 if(name==='paver-lod'||name==='terrain-pbr-high'||name==='paver-packed-high')m.userData.cityNearNormal=true;if(!isRain)citySurface(m,kind,{value:1,detail:{value:2}});
 const lib=isRain?T.ShaderLib.basic:T.ShaderLib.standard;
 const params={precision:'highp',shaderType:m.type,shaderName:name.replaceAll('-','_'),defines:isRain?{}:{STANDARD:''},
  vertexShader:lib.vertexShader,fragmentShader:lib.fragmentShader,uniforms:{},
  map:mapped,mapUv:mapped?'uv':false,aoMap:mapped,aoMapUv:mapped?(packed?'uv':'uv1'):false,vertexUv1s:mapped&&!packed,
  normalMap:mapped,normalMapTangentSpace:mapped,normalMapUv:mapped?'uv':false,roughnessMap:mapped,roughnessMapUv:mapped?'uv':false,
  numPointLights:high?5:2,numDirLights:1,numSpotLights:0,numSpotLightMaps:0,numRectAreaLights:0,numHemiLights:1,
  numDirLightShadows:high?1:0,numPointLightShadows:0,numSpotLightShadows:0,numSpotLightShadowsWithMaps:0,
  envMap:high,envMapMode:T.CubeUVReflectionMapping,envMapCubeUVHeight:high?256:null,shadowMapEnabled:high,shadowMapType:T.PCFSoftShadowMap,
  numClippingPlanes:0,numClipIntersection:0,instancing:instance,useFog:true,fog:true,fogExp2:true,
  outputColorSpace:T.SRGBColorSpace,toneMapping:T.ACESFilmicToneMapping};
 m.onBeforeCompile(params);
 const gl={VERTEX_SHADER:'vert',FRAGMENT_SHADER:'frag',createProgram:()=>({}),createShader:t=>t,shaderSource:(t,src)=>writeFileSync(join(out,name+'.'+t),src),compileShader(){},attachShader(){},linkProgram(){}};
 // Buffer only the exact final sources; the native driver below performs the
 // actual compile, link and draw. Do not claim that this is a browser launch.
 new WebGLProgram({getContext:()=>gl},name,params,{});
 programs.push(name);m.dispose();
}
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
try{
 const {organicRoadRibbon,organicSample}=await server.ssrLoadModule('/assets/drone/planning/organic-roads.js');
 const road=graph.roads.find(r=>r.id==='civic-south-boulevard'),g=organicRoadRibbon(road),sample=organicSample(road,road.path.length*.40);
 const focus=new T.Vector3(sample.x,sample.y,sample.z),eye=focus.clone().add(new T.Vector3(-sample.dx*7.8,3.2,-sample.dz*7.8));
 const cam=new T.PerspectiveCamera(35,640/320,.1,200);cam.position.copy(eye);cam.lookAt(focus);cam.updateMatrixWorld();
 const normal=new T.Matrix3().getNormalMatrix(cam.matrixWorldInverse),direction=new T.Vector3();
 const points=[[-3.1,4,4.6],[3.45,4,8.1]].map(([l,y,f])=>new T.Vector3(sample.x+sample.dz*l+sample.dx*f,sample.y+y,sample.z-sample.dx*l+sample.dz*f).applyMatrix4(cam.matrixWorldInverse).toArray());
 const rainModel=new T.Matrix4().makeTranslation(eye.x,eye.y,eye.z),rainView=cam.matrixWorldInverse.clone().multiply(rainModel);
 const model=new T.Matrix4(),sun=direction.set(-.82,.34,-.55).normalize().transformDirection(cam.matrixWorldInverse).toArray(),up=direction.set(0,1,0).transformDirection(cam.matrixWorldInverse).toArray();
 writeFileSync(join(out,'fixture.json'),JSON.stringify({programs,road:road.id,model:model.toArray(),view:cam.matrixWorldInverse.toArray(),projection:cam.projectionMatrix.toArray(),normal:normal.toArray(),eye:eye.toArray(),sun,up,points,
  rainSeeds:[...rain.mesh.geometry.attributes.position.array],rainView:rainView.toArray(),position:[...g.attributes.position.array],normals:[...g.attributes.normal.array],uv:[...g.attributes.uv.array],index:[...g.index.array]}));g.dispose();
}finally{rain.dispose();await server.close()}
const runner=fileURLToPath(new URL('./drone-native-surface-proof.py',import.meta.url)),r=spawnSync('python3',[runner,out],{stdio:'inherit'});
if(r.error)throw r.error;process.exitCode=r.status??1;
