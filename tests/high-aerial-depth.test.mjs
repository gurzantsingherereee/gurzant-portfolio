import test from 'node:test';import assert from 'node:assert/strict';import * as T from 'three';
import {aerialDepthNear,DEFAULT_NEAR,HIGH_AERIAL_NEAR} from '../assets/drone/aerial-depth.js';
import {cameraPose} from '../assets/drone/flight.js';import {protectFlightCamera} from '../assets/drone/camera-safety.js';
const player=[-2000,120,1500],state={x:player[0],y:player[1],z:player[2],yaw:Math.PI};
const wanted=cameraPose(state,0),pose=protectFlightCamera({state,wanted:wanted.position,target:wanted.target,mode:'drone',floorAt:()=>-.35});
const valid={phase:'flying',mode:'drone',cameraMode:0,player,pose,agl:120.35,cameraAGL:123.35,aspect:393/722,fov:72,boxes:[]};
const calc=patch=>aerialDepthNear({...valid,...patch});
test('stable high drone follow uses the measured 1m near depth and deterministic 90/70 hysteresis',()=>{
 assert.equal(calc({}),HIGH_AERIAL_NEAR);assert.equal(calc({agl:89.999}),DEFAULT_NEAR);
 assert.equal(calc({agl:90}),HIGH_AERIAL_NEAR);assert.equal(calc({agl:79,previous:HIGH_AERIAL_NEAR}),HIGH_AERIAL_NEAR);
 assert.equal(calc({agl:69.999,previous:HIGH_AERIAL_NEAR}),DEFAULT_NEAR);
 assert.equal(calc({pose:{...pose,shortened:true}}),DEFAULT_NEAR,'new depth waits for stable boom');
 assert.equal(calc({pose:{...pose,shortened:true},previous:HIGH_AERIAL_NEAR}),HIGH_AERIAL_NEAR,'safe moving camera may hold high quality');
});
test('all close, first-person, low, obstructed, invalid and transit cameras retain original .075',()=>{
 for(const mode of ['walk','car','bike','cycle','jeep','dirtbike','swim','boat','interior']) assert.equal(calc({mode,previous:1}),DEFAULT_NEAR,mode);
 for(const phase of ['sweeping','autofly','landing','landed','takingoff','interior','metro','air-charter'])assert.equal(calc({phase,previous:1}),DEFAULT_NEAR,phase);
 for(const cameraMode of [1,2])assert.equal(calc({cameraMode,previous:1}),DEFAULT_NEAR);
 for(const patch of [{transitioning:true},{cameraAGL:39},{agl:NaN},{pose:null},{pose:{...pose,hideOwn:true}},{pose:{...pose,position:player}},{pose:{...pose,target:pose.position}},{aspect:Infinity}])assert.equal(calc({...patch,previous:1}),DEFAULT_NEAR);
});
test('near-plane clearance guard falls back at a close tower even with nominal high AGL and protects ultrawide corner coverage',()=>{
 const [x,y,z]=pose.position,box=(offset)=>({minX:x+offset,maxX:x+offset+.3,minY:y-.3,maxY:y+.3,minZ:z-.3,maxZ:z+.3});
 assert.equal(calc({boxes:[box(1.1)],previous:1}),DEFAULT_NEAR);
 assert.equal(calc({boxes:[box(2.7)],aspect:393/722,previous:1}),1);
 assert.equal(calc({boxes:[box(2.0)],aspect:3.2,previous:1}),DEFAULT_NEAR);
});
test('projection change modifies only near-plane depth; far and field-of-view remain exact',()=>{
 const camera=new T.PerspectiveCamera(72,393/722,DEFAULT_NEAR,3800);const old=camera.projectionMatrix.clone();camera.near=calc({});camera.updateProjectionMatrix();
 assert.equal(camera.near,1);assert.equal(camera.far,3800);assert.equal(camera.fov,72);
 assert.equal(camera.projectionMatrix.elements[0],old.elements[0]);assert.equal(camera.projectionMatrix.elements[5],old.elements[5]);assert.notEqual(camera.projectionMatrix.elements[14],old.elements[14]);
 assert(Math.abs(camera.projectionMatrix.elements[14]+2*3800/(3800-1))<1e-9);
});
