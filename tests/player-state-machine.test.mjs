import test from 'node:test';import assert from 'node:assert/strict';
import {createPlayerStateMachine,PLAYER_ACTION as A,PLAYER_MODES} from '../assets/drone/player-state-machine.js';
import {createAirEventBus,AIR_EVENT} from '../assets/drone/air-event-bus.js';
const verified={verified:true};
function step(m,a,p={},phase,mode){const before=m.snapshot(),r=m.dispatch(a,p);assert(r.ok,a+': '+r.message);assert.equal(r.current.phase,phase);if(mode)assert.equal(r.current.rideMode,mode);assert.equal(m.snapshot(),r.current);assert(m.snapshot().revision>=before.revision);return r;}
function no(m,a,p={},code=null){const prior=m.snapshot(),r=m.dispatch(a,p);assert.equal(r.ok,false,a);if(code)assert.equal(r.code,code);assert.equal(m.snapshot(),prior,'rejection mutated lifecycle');return r;}
function flying(bus=null){const m=createPlayerStateMachine({bus});step(m,A.START_TAKEOFF,verified,'takingoff','drone');step(m,A.FINISH_TAKEOFF,{...verified,intro:true},'sweeping','drone');step(m,A.FINISH_SWEEP,{},'flying','drone');return m;}
test('startup: validated initialization, optional intro, active phase pair and immutable preflight',()=>{
 const bus=createAirEventBus(),events=[],m=createPlayerStateMachine({bus});bus.on(AIR_EVENT.PLAYER_TRANSITION,p=>events.push(p));
 assert.equal(m.mode,'drone');assert.equal(m.phase,'loading');assert.equal(m.snapshot().canMove,false);assert(Object.isFrozen(m.snapshot()));
 no(m,A.START_TAKEOFF,{},'physical-validation-required');no(m,A.SWITCH_RIDE,{...verified,rideMode:'car'},'invalid-transition');
 const old=m.snapshot(),pending=m.can(A.START_TAKEOFF,verified);assert(pending.ok);assert.equal(m.snapshot(),old);assert.equal(events.length,0);
 step(m,A.START_TAKEOFF,verified,'takingoff','drone');no(m,A.FINISH_TAKEOFF,verified,'invalid-payload');step(m,A.FINISH_TAKEOFF,{...verified,intro:false},'flying','drone');assert(m.snapshot().canMove);assert.equal(events.length,2);assert.equal(events[1].current.revision,2);
 no(m,A.FINISH_SWEEP,{},'invalid-transition');
});
test('ground vehicle modes, walking-return portfolio panel, real interior return',()=>{
 const m=flying();for(const rideMode of ['car','bike','cycle','walk']){no(m,A.SWITCH_RIDE,{rideMode},'physical-validation-required');step(m,A.SWITCH_RIDE,{...verified,rideMode},'flying',rideMode);}
 step(m,A.WALK_PANEL,verified,'landed','walk');assert.equal(m.snapshot().canMove,false);step(m,A.TAKEOFF,{},'flying','walk');
 no(m,A.ENTER_INTERIOR,{...verified,fromWalk:false},'invalid-interior-return');step(m,A.ENTER_INTERIOR,{...verified,fromWalk:true},'interior','walk');assert.equal(m.mode,'interior');assert(Object.isFrozen(m.snapshot().returnState));assert(m.snapshot().canMove);
 no(m,A.SWITCH_RIDE,{...verified,rideMode:'drone'},'invalid-transition');no(m,A.EXIT_INTERIOR,{},'physical-validation-required');step(m,A.EXIT_INTERIOR,verified,'flying','walk');
 step(m,A.WALK_PANEL,verified,'landed','walk');step(m,A.ENTER_INTERIOR,{...verified,fromWalk:false},'interior','walk');step(m,A.EXIT_INTERIOR,verified,'landed','walk');step(m,A.DISMISS_PANEL,{},'flying','walk');
});
test('drone physical landing success, abort, takeoff and district interior',()=>{
 const m=flying();no(m,A.START_LANDING,{},'physical-validation-required');step(m,A.START_LANDING,verified,'landing','drone');no(m,A.FINISH_TRAVEL,verified,'invalid-transition');
 step(m,A.ABORT_LANDING,{},'takingoff','drone');step(m,A.FINISH_TAKEOFF,{...verified,intro:false},'flying','drone');step(m,A.START_LANDING,verified,'landing','drone');step(m,A.FINISH_LANDING,verified,'landed','drone');
 step(m,A.ENTER_INTERIOR,{...verified,fromWalk:false},'interior','drone');step(m,A.EXIT_INTERIOR,verified,'landed','drone');step(m,A.TAKEOFF,{},'takingoff','drone');step(m,A.FINISH_TAKEOFF,{...verified,intro:false},'flying','drone');
});
test('boat entry/exit guarded; no air race/metro/ride-switch on water',()=>{
 const m=flying();no(m,A.BOARD_BOAT,verified,'invalid-transition');no(m,A.SWITCH_RIDE,{...verified,rideMode:'boat'},'invalid-ride');step(m,A.SWITCH_RIDE,{...verified,rideMode:'walk'},'flying','walk');
 no(m,A.BOARD_BOAT,{},'physical-validation-required');step(m,A.BOARD_BOAT,verified,'flying','boat');
 for(const a of [A.START_TRAVEL,A.BOARD_METRO,A.START_RACE,A.START_LANDING,A.SWITCH_RIDE])no(m,a,{...verified,rideMode:'car'},'invalid-transition');
 no(m,A.LEAVE_BOAT,{},'physical-validation-required');step(m,A.LEAVE_BOAT,verified,'flying','walk');
});
test('exclusive travel/metro/race: old route cannot skip a newly launched race',()=>{
 const bus=createAirEventBus(),m=flying(bus),events=[];bus.on(AIR_EVENT.PLAYER_TRANSITION,p=>events.push(p.action));
 step(m,A.START_TRAVEL,verified,'autofly','drone');const before=m.snapshot().revision;step(m,A.START_TRAVEL,verified,'autofly','drone');assert.equal(m.snapshot().revision,before+1,'retarget is semantic event');
 no(m,A.START_RACE,verified,'invalid-transition');no(m,A.BOARD_METRO,verified,'invalid-transition');step(m,A.CANCEL_TRAVEL,{},'flying','drone');step(m,A.START_RACE,verified,'flying','drone');
 no(m,A.FINISH_TRAVEL,verified,'invalid-transition');no(m,A.BOARD_METRO,verified,'invalid-transition');step(m,A.SWITCH_RIDE,{...verified,rideMode:'walk'},'flying','walk');step(m,A.BOARD_METRO,verified,'metro','walk');assert.equal(m.mode,'metro');no(m,A.START_TRAVEL,verified,'invalid-transition');step(m,A.FINISH_METRO,verified,'flying','walk');
 step(m,A.START_TRAVEL,verified,'autofly','drone');step(m,A.FINISH_TRAVEL,verified,'flying','drone');assert(events.includes(A.START_RACE));assert(events.includes(A.BOARD_METRO));
});
test('arrested is reserved-and-disabled; reset, failure, exit and fresh session are explicit',()=>{
 const m=flying();assert(PLAYER_MODES.includes('arrested'));no(m,A.ARREST,verified,'feature-disabled');no(m,A.RESPAWN,verified,'feature-disabled');
 step(m,A.SWITCH_RIDE,{...verified,rideMode:'car'},'flying','car');no(m,A.RESET,{},'physical-validation-required');step(m,A.RESET,verified,'flying','drone');step(m,A.ERROR,{},'error','drone');no(m,A.RESET,verified,'terminal-state');step(m,A.EXIT,{},'exited','drone');no(m,A.START_TAKEOFF,verified,'terminal-state');assert.equal(createPlayerStateMachine().phase,'loading');
});
test('all accepted transitions have monotonic immutable snapshots; sync listener cannot re-enter commit',()=>{
 const bus=createAirEventBus(),m=createPlayerStateMachine({bus}),events=[],rejected=[];bus.on(AIR_EVENT.PLAYER_TRANSITION,p=>{events.push(p);assert.equal(p.current,m.snapshot());const n=m.dispatch(A.RESET,verified);assert.equal(n.ok,false);assert.equal(n.code,'transition-in-progress')});bus.on(AIR_EVENT.PLAYER_REJECTED,p=>rejected.push(p));
 step(m,A.START_TAKEOFF,verified,'takingoff','drone');step(m,A.FINISH_TAKEOFF,{...verified,intro:false},'flying','drone');no(m,'invented',{},'unknown-action');
 assert.deepEqual(events.map(e=>[e.previous.revision,e.current.revision]),[[0,1],[1,2]]);assert.equal(rejected.length,1);assert.equal(rejected[0].current,m.snapshot());
});

test('stale asynchronous phase completion cannot finish a replacement route',()=>{
 const m=flying();const start=step(m,A.START_TRAVEL,verified,'autofly','drone').current.revision;const replacement=step(m,A.START_TRAVEL,verified,'autofly','drone').current.revision;
 no(m,A.FINISH_TRAVEL,{...verified,expectedRevision:start},'stale-transition');
 step(m,A.FINISH_TRAVEL,{...verified,expectedRevision:replacement},'flying','drone');
});
test('queued player event still blocks transition-handler reentry',()=>{
 const bus=createAirEventBus(),m=flying(bus);let checked=false;
 bus.on(AIR_EVENT.INTERACTION_REQUEST,()=>m.dispatch(A.START_TRAVEL,verified));
 bus.on(AIR_EVENT.PLAYER_TRANSITION,()=>{checked=true;no(m,A.FINISH_TRAVEL,verified,'transition-in-progress')});
 bus.emit(AIR_EVENT.INTERACTION_REQUEST,{id:'route',kind:'travel',source:'keyboard'});assert(checked);assert.equal(m.phase,'autofly');
});
