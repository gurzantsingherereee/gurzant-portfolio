import test from 'node:test';import assert from 'node:assert/strict';
import {createSwimNavigation} from '../assets/drone/swim-navigation.js';
import {createPlayerStateMachine,PLAYER_ACTION as PA} from '../assets/drone/player-state-machine.js';
const terrain={waterAt:(x,z)=>x<0?{kind:'lake',level:0}:null,heightAt:(x,z)=>x<0?Math.max(-4,x*.7):.05};
const nav=createSwimNavigation({terrain,bounds:{minX:-15,maxX:15,minZ:-15,maxZ:15},walkFloor:(x,z)=>x>=.35?{y:.05,kind:'ground'}:null});
test('shore entry, full dive, blocked underwater exit, surface, actual shore exit',()=>{
 const s=nav.entry({x:.65,y:.075,z:0,yaw:Math.PI/2});assert(s);assert(nav.inspect(s));for(let i=0;i<60;i++)nav.step(s,{forward:1},.1);assert(s.x<-5);for(let i=0;i<80;i++)nav.step(s,{vertical:-1},.1);assert(s.y<-2);assert(!nav.exit(s));assert(s.y>=nav.column(s.x,s.z).bed+.45-1e-6);
 for(let i=0;i<80;i++)nav.step(s,{vertical:1},.1);assert(s.y>.1);for(let i=0;i<80;i++)nav.step(s,{forward:-1},.1);assert(s.x<0);const exit=nav.exit(s);assert(exit&&exit.x>=.35);assert.equal(exit.y,.07500000000000001);
});
test('swept motion cannot tunnel through submerged support or bound',()=>{
 const n=createSwimNavigation({terrain,bounds:{minX:-15,maxX:15,minZ:-15,maxZ:15},boxes:()=>[{minX:-11,maxX:-10,minY:-5,maxY:1,minZ:-3,maxZ:3}]});
 const s={x:-8,z:0,y:-1,yaw:Math.PI/2};for(let i=0;i<100;i++)n.step(s,{forward:1,boost:true},.1);assert(s.x>-10+.33&&s.swimBlocked);assert(n.inspect(s));
 s.yaw=Math.PI;for(let i=0;i<150;i++)n.step(s,{forward:1,boost:true},.1);assert(s.z<=14.66&&s.swimBlocked);assert(n.inspect(s));
});
test('bridge slab and shallow bed refuse impossible positions',()=>{
 const n=createSwimNavigation({terrain,bounds:{minX:-15,maxX:15,minZ:-15,maxZ:15},ceilingAt:()=>-.45});
 assert(!n.inspect({x:-5,z:0,y:0}));assert(n.inspect({x:-5,z:0,y:-1.25}));assert(!n.column(-.1,0));assert(!n.entry({x:.65,z:0,y:8,yaw:1}));
});
test('swim lifecycle must enter/exit from validated local on-foot positions and reset safely',()=>{
 const m=createPlayerStateMachine(),v={verified:true};
 assert(m.dispatch(PA.START_TAKEOFF,v).ok);assert(m.dispatch(PA.FINISH_TAKEOFF,{...v,intro:false}).ok);
 assert(!m.dispatch(PA.ENTER_SWIM,v).ok);assert(!m.dispatch(PA.SWITCH_RIDE,{...v,rideMode:'swim'}).ok);
 assert(m.dispatch(PA.SWITCH_RIDE,{...v,rideMode:'walk'}).ok);assert(!m.dispatch(PA.ENTER_SWIM).ok);
 assert(m.dispatch(PA.ENTER_SWIM,v).ok);assert.equal(m.rideMode,'swim');
 for(const a of [PA.START_TRAVEL,PA.BOARD_METRO,PA.START_RACE,PA.BOARD_BOAT])assert(!m.dispatch(a,v).ok);
 assert(!m.dispatch(PA.SWITCH_RIDE,{...v,rideMode:'drone'}).ok);assert(!m.dispatch(PA.LEAVE_SWIM).ok);
 assert(m.dispatch(PA.LEAVE_SWIM,v).ok);assert(m.dispatch(PA.ENTER_SWIM,v).ok);assert(m.dispatch(PA.RESET,v).ok);assert.equal(m.rideMode,'drone');
});
