import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {buildPlanarMirror,createPlanarWaterReflection} from '../assets/drone/planar-water-reflection.js';
import {withFloatingOrigin} from '../assets/drone/world-origin.js';

function fixture({x=0,z=0}={}){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(52,16/9,.15,300);
 camera.position.set(x,8,z+12);camera.lookAt(x,0,z);
 const water=new T.ShaderMaterial({uniforms:{},fragmentShader:'float coastCoord(vec2 uv){return uv.x;}\nvoid main(){ vec3 environment=vec3(1.),horizon=vec3(1.); float weather=0.; environment=mix(environment,horizon*.62,weather*.33);}'});
 const mesh=new T.Mesh(new T.PlaneGeometry(20,20).rotateX(-Math.PI/2),water);mesh.position.set(x,0,z);scene.add(mesh);
 const sky=new T.Object3D();sky.position.copy(camera.position);scene.add(sky);
 const state={target:{id:'previous'},cube:2,mip:1,shadowAuto:true,shadowNeeds:true,pass:0};
 const renderer={capabilities:{isWebGL2:true,maxTextureSize:4096},extensions:{has:()=>true},autoClear:false,xr:{enabled:true},shadowMap:{autoUpdate:true,needsUpdate:true},
 getRenderTarget:()=>state.target,getActiveCubeFace:()=>state.cube,getActiveMipmapLevel:()=>state.mip,
 setRenderTarget:(target,cube=0,mip=0)=>Object.assign(state,{target,cube,mip}),
 render(s,c){state.pass++;assert.equal(mesh.visible,false);assert(c.position.y<0);assert.equal(renderer.xr.enabled,false);assert.equal(renderer.shadowMap.autoUpdate,false);assert.equal(renderer.shadowMap.needsUpdate,false);assert.equal(renderer.autoClear,true);assert(sky.getWorldPosition(new T.Vector3()).distanceTo(c.position)<1e-8);}};
 const waterAt=(a,b)=>Math.abs(a-x)<10&&Math.abs(b-z)<10?{kind:'lake',level:0}:null;
 return{scene,camera,mesh,water,sky,state,renderer,waterAt};
}

test('mirror camera reflects eye and clips geometry below horizontal surface',()=>{
 const camera=new T.PerspectiveCamera(52,1,.15,500);camera.position.set(4,10,15);camera.lookAt(0,0,0);camera.updateMatrixWorld(true);
 const p=buildPlanarMirror(camera,1);assert(p);assert.deepEqual(p.camera.position.toArray(),[4,-8,15]);
 const above=new T.Vector3(0,3,0).project(p.camera),below=new T.Vector3(0,0,0).project(p.camera);
 assert(above.z>=-1&&above.z<=1,'above-water object visible in clipped mirror');assert(below.z< -1,'below-water object clipped');
 const plane=new T.Vector4(0,1,0,1).applyMatrix4(p.textureMatrix);const uv=[plane.x/plane.w,plane.y/plane.w];assert(uv.every(v=>v>=0&&v<=1));
 camera.position.y=.9;assert.equal(buildPlanarMirror(camera,1),null);
});

test('only High renders real mirrored target, throttled and state restored; no geometry overlay',()=>{
 const f=fixture(),oldTarget=f.state.target,original=f.water.fragmentShader,sky=f.sky.position.clone();let restores=0;
 const pass=createPlanarWaterReflection(f.renderer,f.scene,f.water,{sky:f.sky,waterAt:f.waterAt,size:256,restoreRenderStreams:()=>restores++});
 assert.equal(pass.update(f.camera,{tier:'low',now:0}),false);assert.equal(pass.target,null);
 assert.equal(pass.update(f.camera,{tier:'medium',now:10}),false);assert.equal(pass.target,null);
 assert.equal(pass.update(f.camera,{tier:'high',now:20}),true);assert.equal(f.state.pass,1);assert.equal(pass.stats.width,256);assert(pass.stats.height<=256);
 assert.equal(f.water.uniforms.airPlanarReflectionEnabled.value,1);
 assert.equal(f.state.target,oldTarget);assert.equal(f.state.cube,2);assert.equal(f.state.mip,1);
 assert.equal(f.renderer.autoClear,false);assert.equal(f.renderer.xr.enabled,true);assert.equal(f.renderer.shadowMap.needsUpdate,true);
 assert.equal(f.mesh.visible,true);assert.deepEqual(f.sky.position.toArray(),sky.toArray());assert.equal(restores,1);
 assert.equal(pass.update(f.camera,{tier:'high',now:120}),false);
 assert.equal(pass.update(f.camera,{tier:'high',now:240}),true);
 assert.equal(f.state.pass,2);
 pass.setTier('low');assert.equal(pass.target,null);assert.equal(f.water.uniforms.airPlanarReflectionEnabled.value,0);
 pass.dispose();assert.equal(f.water.fragmentShader,original);assert.equal(f.water.uniforms.airPlanarReflectionMap,undefined);
 assert.equal(f.scene.children.length,2);f.mesh.geometry.dispose();f.water.dispose();
});

test('failed mirror restores visibility, XR, shadow flags, previous target and render stream; fallback stays active',()=>{
 const f=fixture();const old=f.state.target,sky=f.sky.position.clone();let restores=0;
 f.renderer.render=()=>{throw Error('synthetic draw failure')};
 const pass=createPlanarWaterReflection(f.renderer,f.scene,f.water,{sky:f.sky,waterAt:f.waterAt,restoreRenderStreams:()=>restores++});
 assert.equal(pass.update(f.camera,{tier:'high',now:100}),false);
 assert.equal(pass.stats.failed,1);assert.equal(pass.target,null);
 assert.equal(f.state.target,old);assert.equal(f.mesh.visible,true);assert.equal(f.renderer.xr.enabled,true);assert.equal(f.renderer.shadowMap.autoUpdate,true);assert.deepEqual(f.sky.position.toArray(),sky.toArray());assert.equal(restores,1);
 assert.equal(pass.update(f.camera,{tier:'high',now:500}),false);assert.equal(f.water.uniforms.airPlanarReflectionEnabled.value,0);
 pass.dispose();f.mesh.geometry.dispose();f.water.dispose();
});

test('dry land and graded water do not allocate rectangular reflections; absolute water queries remain correct with floating origin',()=>{
 const f=fixture({x:998913,z:-560122});let minX=Infinity;const query=(x,z)=>{minX=Math.min(minX,x);return f.waterAt(x,z);};
 const pass=createPlanarWaterReflection(f.renderer,f.scene,f.water,{sky:f.sky,waterAt:query});
 assert.equal(withFloatingOrigin(f.scene,f.camera,()=>pass.update(f.camera,{tier:'high',now:100})),true);
 assert(minX>998700,'query was absolute, not rebased');
 assert.deepEqual(f.camera.position.toArray(),[998913,8,-560110]);assert.equal(f.scene.position.x,0);
 pass.setTier('medium');
 // Sloped water is a valid existing surface, but not an eligible planar one.
 const p=f.mesh.geometry.attributes.position;p.setY(0,.3);p.needsUpdate=true;f.mesh.geometry.computeBoundingBox();
 assert.equal(withFloatingOrigin(f.scene,f.camera,()=>pass.update(f.camera,{tier:'high',now:400})),false);assert.equal(pass.target,null);
 pass.dispose();f.mesh.geometry.dispose();f.water.dispose();
});

test('swimming suspends the old High mirror and immediate dry-camera return recaptures',()=>{
 const f=fixture(),pass=createPlanarWaterReflection(f.renderer,f.scene,f.water,{sky:f.sky,waterAt:f.waterAt,size:256});
 assert(pass.update(f.camera,{tier:'high',now:100}));
 const target=pass.target;let disposed=0;target.addEventListener('dispose',()=>disposed++);
 assert.equal(f.water.uniforms.airPlanarReflectionEnabled.value,1);
 // Swim draws deliberately do not recapture a mirror, but cannot retain the
 // above-water camera transform and texture. Repeating suspend is harmless.
 pass.suspend('Swim presentation uses local water');pass.suspend('Swim presentation uses local water');
 assert.equal(disposed,1);assert.equal(pass.target,null);assert.equal(f.water.uniforms.airPlanarReflectionEnabled.value,0);assert.equal(f.water.uniforms.airPlanarReflectionMap.value,null);
 // Less than the normal throttle interval after old capture: resume must
 // capture real new view now, not reuse the old camera.
 assert(pass.update(f.camera,{tier:'high',now:110}));assert.notEqual(pass.target,target);assert.equal(f.state.pass,2);
 pass.dispose();f.mesh.geometry.dispose();f.water.dispose();
});
