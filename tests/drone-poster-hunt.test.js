import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {framedPoster} from '../assets/drone/poster-hunt.js';
import {makePosters,photograph} from '../assets/drone/games.js';
const candidates=[{id:'one',name:'One'},{id:'two',name:'Two'}];
function setup(){
 const scene=new T.Scene(), camera=new T.PerspectiveCamera(52,1,.075,120);
 camera.position.set(0,1.6,0);camera.lookAt(0,1.6,-5);camera.updateMatrixWorld();
 const add=(id,x,z)=>{const mesh=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({map:new T.Texture({width:32,height:32})}));mesh.position.set(x,1.6,z);mesh.userData.campaignPoster=id;scene.add(mesh);return mesh};
 const progress={posters:[],photos:0},shot=()=>{scene.updateMatrixWorld(true);return framedPoster(scene,camera,candidates,progress)};
 return{scene,camera,progress,add,shot};
}
test('credits only actual loaded, visible original artwork in the shutter view',()=>{
 const {scene,add,shot}=setup(),a=add('one',0,-8);
 assert.equal(shot(),'one');a.material.map.userData.campaignReady=false;assert.equal(shot(),null);
 a.material.map.userData.campaignReady=true;a.rotation.y=Math.PI;assert.equal(shot(),null);
 a.rotation.y=0;a.position.z=-23;assert.equal(shot(),null);
 a.position.z=8;assert.equal(shot(),null);a.position.set(9,1.6,-8);assert.equal(shot(),null);
 a.position.x=0;const group=new T.Group();scene.add(group);group.add(a);group.visible=false;assert.equal(shot(),null);
 group.visible=true;assert.equal(shot(),'one');
});
test('opaque mesh between lens and artwork blocks a photo; wall behind it does not',()=>{
 const {scene,add,shot}=setup();add('one',0,-9);
 const wall=new T.Mesh(new T.BoxGeometry(5,4,1),new T.MeshBasicMaterial({color:0x888888}));scene.add(wall);
 wall.position.set(0,1.6,-4);assert.equal(shot(),null);
 wall.position.z=-12;assert.equal(shot(),'one');
});
test('centred unsaved target wins; entering a coordinate or saving twice cannot earn extra posters',()=>{
 const {add,shot,progress,camera}=setup();add('one',1.4,-5);add('two',0,-12);
 assert.equal(shot(),'two');const frozen=shot();camera.lookAt(0,1.6,10);assert.equal(shot(),null);
 assert.equal(photograph(progress,candidates,frozen)?.id,'two');assert.equal(photograph(progress,candidates,frozen),null);
 camera.lookAt(0,1.6,-12);assert.equal(shot(),'one');assert.equal(photograph(progress,candidates,{x:0,z:0}),null);
 assert.deepEqual(progress.posters,['two']);assert.equal(progress.photos,3);
});
test('target list is unique, capped at ten real images and has no fictional hit-box coordinates',()=>{
 const input=Array.from({length:14},(_,i)=>({id:'p'+i,name:'Work '+i,image:'original.webp'}));
 const targets=makePosters({food:[{id:'none',image:null},input[0],...input]});assert.equal(targets.length,10);
 assert.equal(new Set(targets.map(x=>x.id)).size,10);assert(targets.every(p=>p.zone==='food'&&p.x===undefined));
});

test('large city batches use the registered local walls and terrain, without treating a rotated lot AABB as solid',()=>{
 const {scene,add,progress,camera}=setup();const poster=add('one',0,-12);scene.updateMatrixWorld(true);camera.updateMatrixWorld();
 const close={minX:-2,maxX:2,minY:0,maxY:5,minZ:-6,maxZ:-4};
 const shot=city=>framedPoster(scene,camera,candidates,progress,{city});
 assert.equal(shot({boxes:[close]}),null);assert.equal(shot({boxes:[],ground:()=>3}),null);
 assert.equal(shot({boxes:[{...close,id:'host',corners:[{x:1,z:-6},{x:2,z:-5},{x:1,z:-4}]}]}),'one');
 poster.userData.campaignHost='own-host';assert.equal(shot({boxes:[{...close,id:'own-host'}]}),'one');
});
