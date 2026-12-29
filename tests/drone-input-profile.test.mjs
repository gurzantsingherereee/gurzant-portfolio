import test from 'node:test';import assert from 'node:assert/strict';import {useTouchControls} from '../assets/drone/input-profile.js';
test('narrow PC and touchscreen laptop still use keyboard; primary coarse phone uses touch',()=>{assert(!useTouchControls({fine:true,touchPoints:0}));assert(!useTouchControls({fine:true,touchPoints:10}));assert(useTouchControls({coarse:true,touchPoints:5}));assert(useTouchControls({touchPoints:5}));assert(!useTouchControls({}));});

import {advanceWalk} from '../assets/drone/pedestrian.js';
test('Shift or held sprint input actually increases player movement speed on a clear surface',()=>{const a={x:0,y:.025,z:0,yaw:0,vx:0,vz:0},b={...a},floor=()=>({y:0,kind:'ground'});for(let i=0;i<60;i++){advanceWalk(a,{forward:1},1/30,[],floor);advanceWalk(b,{forward:1,sprint:true},1/30,[],floor)}assert(Math.abs(b.z)>Math.abs(a.z)*1.5);assert(Math.hypot(b.vx,b.vz)>4.4);assert(Math.hypot(a.vx,a.vz)<2.81)});
