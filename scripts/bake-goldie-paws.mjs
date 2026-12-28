// Model maintenance tool, not part of the game. Run from the repository root.
// Bake a few real skinned sole vertices that bound each paw throughout every
// authored gait (and representative crossfades). No generated/fake colliders.
import fs from 'node:fs/promises';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {installGLTFTestTransport} from '../tests/drone-gltf-fetch.mjs';
installGLTFTestTransport();
const bytes=await fs.readFile('assets/drone/character-assets/golden-retriever-grab3d-web.glb');
const {scene,animations}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
let skin;scene.traverse(o=>{if(o.isSkinnedMesh)skin=o});
const pos=skin.geometry.attributes.position,feet=[[],[],[],[]],seen=feet.map(()=>new Set());
for(let i=0;i<pos.count;i++){
 const y=pos.getY(i);if(y>.095)continue;const x=pos.getX(i),z=pos.getZ(i),q=(x>0?1:0)+(z>0?2:0),k=[x,y,z].map(v=>Math.round(v*10000)).join('/');
 if(!seen[q].has(k)){seen[q].add(k);feet[q].push(i)}
}
const m=new T.AnimationMixer(scene),actions=Object.fromEntries(animations.filter(c=>['walk','idle','sit','run'].includes(c.name)).map(c=>[c.name,m.clipAction(c.name==='sit'?T.AnimationUtils.subclip(c,'sit-hold',0,61,24):c)]));
const poses=feet.map(()=>[]),v=new T.Vector3();
function capture(){scene.updateMatrixWorld(true);for(let f=0;f<4;f++)poses[f].push(Float32Array.from(feet[f],i=>skin.getVertexPosition(i,v).applyMatrix4(skin.matrixWorld).y))}
for(const [key,a] of Object.entries(actions)){m.stopAllAction();a.reset().play();const n=Math.ceil(a.getClip().duration*42);for(let j=0;j<=n;j++){a.time=Math.min(a.getClip().duration-.0001,j/42);m.update(0);capture()}}
for(const [x,y] of [['idle','walk'],['walk','run'],['run','idle'],['sit','idle']])for(let offset=0;offset<4;offset++){m.stopAllAction();const a=actions[x],b=actions[y];a.reset().play();a.time=a.getClip().duration*offset/4;m.update(0);b.reset().play().crossFadeFrom(a,.2,false);for(let n=0;n<10;n++){m.update(.02);capture()}}
const selection=feet.map((indices,f)=>{
 const rows=poses[f],actual=rows.map(r=>Math.min(...r)),picked=[],errors=rows.map(()=>1);
 for(let iter=0;iter<18;iter++){
  let best=-1,score=Infinity;for(let j=0;j<indices.length;j++){if(picked.includes(j))continue;let mx=0,sq=0;for(let p=0;p<rows.length;p++){const d=Math.min(errors[p],Math.max(0,rows[p][j]-actual[p]));mx=Math.max(mx,d);sq+=d*d}const s=mx+sq/rows.length;if(s<score){score=s;best=j}}
  picked.push(best);for(let p=0;p<errors.length;p++)errors[p]=Math.min(errors[p],Math.max(0,rows[p][best]-actual[p]));if(Math.max(...errors)<.001)break;
 }
 return {indices:picked.map(j=>indices[j]),maxErrorMM:+(Math.max(...errors)*1000).toFixed(3)}
});console.log(JSON.stringify({vertexCount:pos.count,poses:poses[0].length,footContacts:selection},null,2));
