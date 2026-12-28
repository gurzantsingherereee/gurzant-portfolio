// Recalibrate closed-loop shoe contact after replacing a Rocketbox model/clip.
// Run from the project root. Source geometry and motion are licensed MIT.
import fs from 'node:fs/promises';import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';import {fitHumanGait} from '../assets/drone/human-gait.js';import {installGLTFTestTransport} from '../tests/drone-gltf-fetch.mjs';import manifest from '../assets/drone/humans/manifest.json' with {type:'json'};
installGLTFTestTransport();const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),clips={},out={};async function load(f){const b=await fs.readFile('assets/drone/humans/'+f+'.glb');return loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')}
for(const {id,gender} of manifest.files.filter(x=>x.gender)){
 const {scene}=await load(id);if(!clips[gender])clips[gender]=(await load('rocketbox-anims-'+gender)).animations;const mixer=new T.AnimationMixer(scene),row={};out[id]=row;
 for(const clip of clips[gender].filter(c=>['idle','walk','talk'].includes(c.name)).map(c=>fitHumanGait(c,scene))){
  const n=clip.name==='walk'?48:clip.name==='idle'?16:32;const a=mixer.clipAction(clip);mixer.stopAllAction();a.reset().play();row[clip.name]=[];
  for(let i=0;i<=n;i++){a.time=Math.min(clip.duration-.0001,clip.duration*i/n);mixer.update(0);scene.updateMatrixWorld(true);row[clip.name].push(Math.round((.002-new T.Box3().setFromObject(scene,true).min.y)*1000))}
 }
}
const json=JSON.stringify(out)+'\n';if(process.argv.includes('--write'))await fs.writeFile('assets/drone/humans/sole-contacts.json',json);else console.log(json)
