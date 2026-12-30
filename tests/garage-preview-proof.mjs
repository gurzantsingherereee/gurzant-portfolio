// Actual existing road ride roots + original licensed sports car GLB.
// No new model/finish, no scene or shared texture mutation, no GPU claim.
import assert from 'node:assert/strict';import fs from 'node:fs/promises';import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
import {createRides} from '../assets/drone/cinematic.js';
import {prepareCarCockpit} from '../assets/drone/vehicle-assets.js';
import {garageCatalog,createGaragePreview} from '../assets/drone/garage-preview.js';
installGLTFTestTransport();
const scene=new T.Scene(),rides=createRides(scene,true,{playerOptions:{enabled:false}}),catalog=garageCatalog();
assert.deepEqual(catalog.map(v=>v.mode),['car','bike','jeep','dirtbike','cycle']);assert(catalog.every(v=>v.previewOnly&&v.finish==='original'));
assert(!createGaragePreview(scene,'truck').ok);assert(!createGaragePreview(scene,'bike',{finish:'custom-red'}).ok);assert(!createGaragePreview(new T.Scene(),'car').ok);
const summaries=[];
function check(mode,status){
 const source=scene.getObjectByName('player-'+mode),materials=new Set(),geometries=new Set(),visible=source.visible;
 source.traverse(o=>{if(o.isMesh){geometries.add(o.geometry);for(const m of [].concat(o.material))materials.add(m)}});const q=createGaragePreview(scene,mode);
 assert(q.ok,q.reason);assert.equal(q.modelStatus,status);assert.equal(q.root.parent,null);assert.equal(source.visible,visible);assert(q.meshCount>0&&q.triangles>0);
 let previews=0,disposed=0;const seen=new Set();q.root.traverse(o=>{if(!o.isMesh)return;assert(!geometries.has(o.geometry),'source geometry leaked');assert(!o.isSkinnedMesh);for(const m of [].concat(o.material)){assert(!materials.has(m));if(!seen.has(m)){previews++;seen.add(m);m.addEventListener('dispose',()=>disposed++)}}});
 q.dispose();assert.equal(disposed,previews);assert.equal(q.root.children.length,0);
 summaries.push({mode,status,triangles:q.triangles,meshes:q.meshCount,swatches:q.selection.swatches});
}
check('car','temporary-original-fallback');check('bike','existing-original');check('cycle','existing-original');assert.equal(scene.getObjectByName('player-jeep'),undefined);assert.equal(scene.getObjectByName('player-dirtbike'),undefined);rides.prepareRide('jeep','low');rides.prepareRide('dirtbike','low');check('jeep','existing-original');check('dirtbike','existing-original');
// Use the exact already licensed sports GLB and original cockpit mount. No
// network fetch during preview, original materials/texture identities retained.
const car=scene.getObjectByName('player-car'),bytes=await fs.readFile(new URL('../assets/drone/vehicles/mclaren.glb',import.meta.url)),g=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),''),wrapper=new T.Group();
wrapper.name='licensed-mclaren';g.scene.rotation.y=Math.PI;wrapper.add(g.scene);car.children.filter(o=>!o.userData.character).forEach(o=>o.visible=false);car.add(wrapper);const release=prepareCarCockpit(wrapper);
check('car','existing-original');release();wrapper.removeFromParent();rides.dispose();console.log(JSON.stringify({actualExistingRidePreviews:summaries,noSourceMutations:true,noNewAssets:true}));
