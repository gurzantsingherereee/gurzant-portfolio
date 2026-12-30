import test from 'node:test';import assert from 'node:assert/strict';
import {HORN_COOLDOWN_MS,INDICATOR_PERIOD_MS,VEHICLE_KEYS,vehicleCapabilities,resolveVehicleIntent,createVehicleControls} from '../assets/drone/vehicle-controls.js';
import {HORN_COOLDOWN_SECONDS} from '../assets/drone/audio.js';
const intent=(mode,key,extras={})=>resolveVehicleIntent({mode,active:true,key,...extras});
test('non-conflicting key edges and touch use identical active ride actions',()=>{
 assert.deepEqual(VEHICLE_KEYS,{horn:'B',left:'[',right:']',hazard:'V'});
 for(const mode of ['car','bike','jeep','dirtbike']){
  for(const [a,k] of Object.entries(VEHICLE_KEYS)){assert.deepEqual(intent(mode,k),{consume:true,action:a});assert.deepEqual(resolveVehicleIntent({mode,active:true,touchAction:a}),{consume:true,action:a});}
  assert.deepEqual(intent(mode,'b',{repeat:true}),{consume:true,action:null});
 }
 assert.deepEqual(intent('car','Unidentified',{code:'KeyB'}),{consume:true,action:'horn'});
 for(const k of ['h','e','f','q','r','c','p','m',' ','w','a','s','d','j','x','z'])assert.deepEqual(intent('car',k),{consume:false,action:null});
});
test('inactive/modal/native input and unsupported modes are not intercepted',()=>{
 for(const mode of ['walk','drone','room','interior','metro',null])for(const key of Object.values(VEHICLE_KEYS))assert.deepEqual(intent(mode,key),{consume:false,action:null});
 for(const mode of ['cycle','boat']){assert.equal(vehicleCapabilities(mode).horn,true);assert.equal(vehicleCapabilities(mode).signals,false);assert.equal(intent(mode,'B').action,'horn');for(const key of ['[',']','V'])assert.equal(intent(mode,key).consume,false);}
 for(const extras of [{active:false},{nativeBlocked:true},{ctrlKey:true},{metaKey:true},{altKey:true}])assert.deepEqual(intent('car','B',extras),{consume:false,action:null});
 assert.equal(resolveVehicleIntent({mode:'car',active:false,touchAction:'horn'}).consume,false);
 assert.equal(resolveVehicleIntent({mode:'car',active:true,touchAction:'__proto__'}).consume,false);
});
test('turn signals and hazards blink at one bounded shared phase, cancel/change and clear on exit',()=>{
 const c=createVehicleControls(),press=(action,now,mode='car',active=true)=>c.dispatch(action,{mode,active,now});
 assert.deepEqual(c.lamps(0),{signal:'off',left:false,right:false,hazard:false});
 assert(press('left',100).ok);assert.deepEqual(c.lamps(100),{signal:'left',left:true,right:false,hazard:false});
 assert.equal(c.lamps(100+INDICATOR_PERIOD_MS/2).left,false);assert.equal(c.lamps(100+INDICATOR_PERIOD_MS).left,true);
 assert(press('right',300).ok);assert.deepEqual(c.lamps(300),{signal:'right',left:false,right:true,hazard:false});
 assert(press('hazard',400).ok);assert.deepEqual(c.lamps(400),{signal:'hazard',left:true,right:true,hazard:true});
 assert.deepEqual(c.lamps(800),{signal:'hazard',left:false,right:false,hazard:true});assert(press('hazard',850).ok);assert.equal(c.signal,'off');
 press('left',900);assert(!press('right',901,'car',false).ok);assert.equal(c.signal,'left');
 c.syncMode('walk',1000);assert.equal(c.signal,'off');assert.deepEqual(c.lamps(1000),{signal:'off',left:false,right:false,hazard:false});
 c.syncMode('bike',1100);press('right',1100,'bike');c.reset(1200);assert.equal(c.signal,'off');
});
test('global horn spam lock independent of mode, reset or inactive UI; matches audio safety',()=>{
 const c=createVehicleControls(),press=(mode,now,active=true)=>c.dispatch('horn',{mode,active,now});
 assert.equal(HORN_COOLDOWN_MS,HORN_COOLDOWN_SECONDS*1000);
 assert(!press('walk',0).ok);assert(!press('car',0,false).ok);assert(press('car',0).ok);
 for(let i=1;i<HORN_COOLDOWN_MS;i++)assert.equal(press('bike',i).reason,'horn-cooldown');
 c.reset(620);assert(!press('boat',649).ok);assert(press('cycle',650).ok);assert(!press('car',651).ok);assert(press('boat',1300).ok);assert(!press('car',NaN).ok);
});
