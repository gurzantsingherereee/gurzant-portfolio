// Builds an original procedural garment atlas from only the licensed bundled
// mesh and UVs. No user photo is downloaded or used as a texture.
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {readFile} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';import {spawnSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';import {installGLTFTestTransport} from '../tests/drone-gltf-fetch.mjs';installGLTFTestTransport();
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),b=await readFile(new URL('../assets/drone/humans/Delivery_Male_01.glb',import.meta.url)),g=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
g.scene.updateMatrixWorld(true);let body;g.scene.traverse(o=>{if(o.isSkinnedMesh&&/body/.test(o.material.name))body=o});if(!body)throw Error('Licensed body not found');
const geo=body.geometry,positions=[],uv=[],p=new T.Vector3();for(let i=0;i<geo.attributes.position.count;i++){body.getVertexPosition(i,p).applyMatrix4(body.matrixWorld);positions.push(...p.toArray());uv.push(geo.attributes.uv.getX(i),geo.attributes.uv.getY(i))}
const dir=mkdtempSync(join(tmpdir(),'air-leather-'));try{const file=join(dir,'mesh.json');writeFileSync(file,JSON.stringify({positions,uv,index:Array.from(geo.index.array)}));const r=spawnSync('python3',[fileURLToPath(new URL('./bake-explorer-wardrobe.py',import.meta.url)),file],{stdio:'inherit'});if(r.error)throw r.error;if(r.status)throw Error('Atlas generator failed '+r.status)}finally{rmSync(dir,{force:true,recursive:true})}
