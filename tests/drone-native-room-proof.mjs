// Optional native room render: exact authored Three meshes/materials, actual
// campaign bytes and the same Three shader generator. No browser/FPS claim.
// node tests/drone-native-room-proof.mjs /tmp/room-proof
import {mkdtempSync,mkdirSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createServer} from 'vite';
import * as T from 'three';
import {WebGLProgram} from 'three/src/renderers/webgl/WebGLProgram.js';
const out=process.argv[2]?resolve(process.argv[2]):mkdtempSync(join(tmpdir(),'air-room-'));mkdirSync(out,{recursive:true});
globalThis.document={createElement(tag){
 if(tag!=='canvas')throw Error('No video requested: '+tag);const commands=[];
 const ctx={fillRect(...a){commands.push(['rect',this.fillStyle,...a])},fillText(...a){commands.push(['text',this.fillStyle,this.font,this.textAlign,this.textBaseline,...a])}};
 return{width:640,height:200,commands,getContext:()=>ctx}
}};
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
const allShaders=new Set(),textures={},rooms=[];
function makeProgram(m,geo){
 const basic=m.isMeshBasicMaterial,key=[basic?'basic':'standard',m.map?'map':'solid',geo.attributes.color?'color':'none'].join('-');
 if(allShaders.has(key))return key;allShaders.add(key);const lib=basic?T.ShaderLib.basic:T.ShaderLib.standard;
 const params={precision:'highp',shaderType:m.type,shaderName:key.replaceAll('-','_'),defines:basic?{}:{STANDARD:''},vertexShader:lib.vertexShader,fragmentShader:lib.fragmentShader,
 map:!!m.map,mapUv:m.map?'uv':false,vertexColors:!!geo.attributes.color,opaque:!m.transparent,
 numPointLights:0,numDirLights:0,numSpotLights:2,numSpotLightMaps:0,numRectAreaLights:0,numHemiLights:1,
 numDirLightShadows:0,numPointLightShadows:0,numSpotLightShadows:0,numSpotLightShadowsWithMaps:0,numClippingPlanes:0,numClipIntersection:0,
 outputColorSpace:T.SRGBColorSpace,toneMapping:m.toneMapped===false?T.NoToneMapping:T.ACESFilmicToneMapping};
 const gl={VERTEX_SHADER:'vert',FRAGMENT_SHADER:'frag',createProgram:()=>({}),createShader:t=>t,shaderSource:(tag,src)=>writeFileSync(join(out,key+'.'+tag),src),compileShader(){},attachShader(){},linkProgram(){}};
 new WebGLProgram({getContext:()=>gl},key,params,{});return key;
}
function encode(array){return Buffer.from(array.buffer,array.byteOffset,array.byteLength).toString('base64')}
function encodeTexture(t){
 if(!t)return null;if(textures[t.uuid])return t.uuid;
 const image=t.image,row={width:image.width,height:image.height,srgb:t.colorSpace===T.SRGBColorSpace};
 if(image.path)row.path=image.path;
 else if(image.commands)row.commands=image.commands;
 else if(image.data)row.pixels=encode(image.data);
 else throw Error('Unmapped native proof texture');
 textures[t.uuid]=row;return t.uuid;
}
try{
 const {projects}=await server.ssrLoadModule('/assets/drone/projects.js'),{CAMPAIGN_PIXELS}=await server.ssrLoadModule('/assets/drone/campaign-media.js');
 const {buildInterior}=await server.ssrLoadModule('/assets/drone/interiors.js');
 const originals=new Map(projects.filter(p=>p.image).map(p=>[p.id,new T.Texture({width:CAMPAIGN_PIXELS[p.id][0],height:CAMPAIGN_PIXELS[p.id][1],path:resolve('.'+new URL(p.image,'https://air.test').pathname)})]));
 for(const tex of originals.values())tex.colorSpace=T.SRGBColorSpace;
 const logo=new T.Texture({width:193,height:184});
 for(const [name,eye,look] of [
 ['gallery',[0,1.65,5.25],[-2.6,1.65,-5.25]],
 ['cafe',[0,1.65,5.15],[1.35,1.65,-5.7]],
 ['studio',[0,1.65,5.1],[1.1,1.65,-6.25]],
 ['office-bestor',[0,1.65,5.1],[2.1,1.65,-6.2]]
 ]){
  const m=buildInterior(name,originals,logo);m.update(4.0);m.camera.aspect=960/600;m.camera.fov=62;m.camera.position.fromArray(eye);m.camera.lookAt(...look);m.camera.updateProjectionMatrix();m.camera.updateMatrixWorld(true);m.scene.updateMatrixWorld(true);
  const room={name,camera:m.camera.position.toArray(),view:m.camera.matrixWorldInverse.toArray(),projection:m.camera.projectionMatrix.toArray(),background:m.scene.background.toArray(),spot:[],hemi:null,items:[]};
  m.scene.traverse(o=>{
   if(!o.visible)return;
   if(o.isSpotLight)room.spot.push({color:o.color.clone().multiplyScalar(o.intensity).toArray(),position:o.position.clone().applyMatrix4(m.camera.matrixWorldInverse).toArray(),direction:o.position.clone().sub(o.target.position).normalize().transformDirection(m.camera.matrixWorldInverse).toArray(),distance:o.distance,decay:o.decay,coneCos:Math.cos(o.angle),penumbraCos:Math.cos(o.angle*(1-o.penumbra))});
   if(o.isHemisphereLight)room.hemi={sky:o.color.clone().multiplyScalar(o.intensity).toArray(),ground:o.groundColor.clone().multiplyScalar(o.intensity).toArray(),direction:o.position.clone().normalize().transformDirection(m.camera.matrixWorldInverse).toArray()};
   if(!o.isMesh)return;
   const material=o.material,g=o.geometry.clone();g.applyMatrix4(o.matrixWorld);g.computeBoundingSphere();const a=g.attributes;
   const row={shader:makeProgram(material,g),position:encode(a.position.array),normal:a.normal?encode(a.normal.array):null,uv:a.uv?encode(a.uv.array):null,colorArray:a.color?encode(a.color.array):null,index:g.index?encode(new Uint32Array(g.index.array)):null,count:g.index?.count||a.position.count,
    color:material.color.toArray(),emissive:material.emissive?material.emissive.clone().multiplyScalar(material.emissiveIntensity).toArray():[0,0,0],roughness:material.roughness??1,metalness:material.metalness??0,
    transparent:material.transparent,opacity:material.opacity,side:material.side,texture:encodeTexture(material.map),distance:g.boundingSphere.center.distanceToSquared(m.camera.position)};
   if(material.map){material.map.updateMatrix();row.transform=material.map.matrix.toArray();}room.items.push(row);g.dispose();
  });
  m.dispose();rooms.push(room);
 }
 writeFileSync(join(out,'rooms.json'),JSON.stringify({shaders:[...allShaders],textures,rooms}));originals.forEach(t=>t.dispose());logo.dispose();
}finally{await server.close()}
const r=spawnSync('python3',[fileURLToPath(new URL('./drone-native-room-proof.py',import.meta.url)),out],{stdio:'inherit'});if(r.error)throw r.error;process.exitCode=r.status??1;
