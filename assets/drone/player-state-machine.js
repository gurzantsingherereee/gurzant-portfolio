// Authoritative AIR player lifecycle, separate from mutable physical pose.
// Existing world render phases and ride names stay intact. A transition is
// only committed after the caller's already-surveyed physical/scene checks;
// this controller does not teleport, spawn, board, parse assets or move cars.
import {AIR_EVENT} from './air-event-bus.js';
export const PLAYER_PHASES=Object.freeze(['loading','takingoff','sweeping','flying','landing','landed','autofly','metro','air-charter','interior','arrested','error','exited']);
export const PLAYER_RIDE_MODES=Object.freeze(['drone','walk','car','bike','cycle','jeep','dirtbike','boat','swim']);
export const PLAYER_MODES=Object.freeze([...PLAYER_RIDE_MODES,'interior','metro','air-charter','arrested']);
export const PLAYER_ACTION=Object.freeze({
 START_TAKEOFF:'start-takeoff',FINISH_TAKEOFF:'finish-takeoff',FINISH_SWEEP:'finish-sweep',
 SWITCH_RIDE:'switch-ride',START_LANDING:'start-landing',FINISH_LANDING:'finish-landing',ABORT_LANDING:'abort-landing',
 TAKEOFF:'takeoff',WALK_PANEL:'walk-panel',DISMISS_PANEL:'dismiss-panel',
 START_TRAVEL:'start-travel',FINISH_TRAVEL:'finish-travel',CANCEL_TRAVEL:'cancel-travel',
 BOARD_METRO:'board-metro',FINISH_METRO:'finish-metro',BOARD_CHARTER:'board-charter',FINISH_CHARTER:'finish-charter',ENTER_INTERIOR:'enter-interior',EXIT_INTERIOR:'exit-interior',
 BOARD_BOAT:'board-boat',LEAVE_BOAT:'leave-boat',ENTER_SWIM:'enter-swim',LEAVE_SWIM:'leave-swim',START_RACE:'start-race',
 RESET:'reset',ERROR:'error',EXIT:'exit',ARREST:'arrest',RESPAWN:'respawn'
});
const A=PLAYER_ACTION,includes=(p,list)=>list.includes(p),active=['flying','landed','takingoff'];
const record=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const modeFor=(phase,rideMode)=>['interior','metro','air-charter','arrested'].includes(phase)?phase:rideMode;
const make=(phase,rideMode,revision,returnState=null)=>Object.freeze({phase,rideMode,mode:modeFor(phase,rideMode),revision,returnState:returnState?Object.freeze({...returnState}):null,
 activeOutdoor:phase==='flying',canMove:phase==='flying'||phase==='interior'});
const failure=(code,message)=>({ok:false,code,message});
const success=(phase,rideMode,returnState=null)=>({ok:true,phase,rideMode,returnState});
const verified=(payload)=>payload.verified===true;
const needVerified=(payload)=>verified(payload)?null:failure('physical-validation-required','Complete the existing surface, collision, entrance or scene readiness check first.');
function resolve(s,action,payload){
 if(!record(payload))return failure('invalid-payload','Transition payload must be an object.');
 if(payload.expectedRevision!==undefined&&(!Number.isSafeInteger(payload.expectedRevision)||payload.expectedRevision!==s.revision))return failure('stale-transition','The initiating player transition has already been replaced.');
 if(!Object.values(A).includes(action))return failure('unknown-action','Unknown AIR player transition.');
 if(action===A.ARREST||action===A.RESPAWN)return failure('feature-disabled','Arrest and respawn are reserved for approved optional cartoon gameplay; disabled in Phase 2.');
 if(s.phase==='exited')return failure('terminal-state','This AIR session has ended.');
 if(action===A.EXIT)return success('exited',s.rideMode);
 if(action===A.ERROR){if(s.phase==='error')return success('error',s.rideMode);return success('error',s.rideMode)}
 if(s.phase==='error')return failure('terminal-state','Exit and create a new AIR session after an error.');
 const p=s.phase,m=s.rideMode,boat=m==='boat',water=boat||m==='swim',invalid=()=>failure('invalid-transition','Cannot '+action+' from '+p+' / '+m+'.');
 switch(action){
  case A.START_TAKEOFF: return p==='loading'?needVerified(payload)||success('takingoff','drone'):invalid();
  case A.FINISH_TAKEOFF:
   if(p!=='takingoff')return invalid();
   if(typeof payload.intro!=='boolean')return failure('invalid-payload','Specify intro: true or false.');
   return needVerified(payload)||success(payload.intro?'sweeping':'flying','drone');
  case A.FINISH_SWEEP:return p==='sweeping'?success('flying','drone'):invalid();
  case A.SWITCH_RIDE:
   if(!includes(p,active)||water)return invalid();
   if(!PLAYER_RIDE_MODES.includes(payload.rideMode)||['boat','swim'].includes(payload.rideMode))return failure('invalid-ride','Use the verified boat boarding action for water travel.');
   return needVerified(payload)||success('flying',payload.rideMode);
  case A.START_LANDING:return p==='flying'&&m==='drone'?needVerified(payload)||success('landing','drone'):invalid();
  case A.FINISH_LANDING:return p==='landing'?needVerified(payload)||success('landed','drone'):invalid();
  case A.ABORT_LANDING:return p==='landing'?success('takingoff','drone'):invalid();
  case A.TAKEOFF:
   if(p!=='landed')return invalid();
   // Old panel opened while walking returns the visitor to the street;
   // no drone teleport or extra takeoff animation is introduced.
   return m==='walk'?success('flying','walk'):m==='drone'?success('takingoff','drone'):invalid();
  case A.WALK_PANEL:return p==='flying'&&m==='walk'?needVerified(payload)||success('landed','walk'):invalid();
  case A.DISMISS_PANEL:return p==='landed'&&!water?success('flying',m):invalid();
  case A.START_TRAVEL:
   // A map destination can replace an active route, but boat users must dock.
   return includes(p,[...active,'autofly'])&&!water?needVerified(payload)||success('autofly','drone'):invalid();
  case A.FINISH_TRAVEL:return p==='autofly'?needVerified(payload)||success('flying','drone'):invalid();
  case A.CANCEL_TRAVEL:return p==='autofly'?success('flying','drone'):invalid();
  case A.BOARD_METRO:
   // A second cinematic cannot start atop an active fly-to route. Caller
   // must cancel/finish travel explicitly and clear its pending callbacks.
   return p==='flying'&&m==='walk'?needVerified(payload)||success('metro','walk'):invalid();
  case A.FINISH_METRO:return p==='metro'?needVerified(payload)||success('flying','walk'):invalid();
  case A.BOARD_CHARTER:return p==='flying'&&m==='walk'?needVerified(payload)||success('air-charter','walk'):invalid();
  case A.FINISH_CHARTER:return p==='air-charter'?needVerified(payload)||success('flying','walk'):invalid();
  case A.ENTER_INTERIOR:{
   if(!(p==='landed'&&['drone','walk'].includes(m)||p==='flying'&&m==='walk'))return invalid();
   if(typeof payload.fromWalk!=='boolean'||p==='flying'&&!payload.fromWalk||payload.fromWalk&&m!=='walk')return failure('invalid-interior-return','A street doorway requires a walking visitor; a panel interior returns to its panel.');
   return needVerified(payload)||success('interior',m,{phase:payload.fromWalk?'flying':'landed',rideMode:payload.fromWalk?'walk':m});
  }
  case A.EXIT_INTERIOR:return p==='interior'&&s.returnState?needVerified(payload)||success(s.returnState.phase,s.returnState.rideMode):invalid();
  case A.BOARD_BOAT:return includes(p,['flying','landed'])&&m==='walk'?needVerified(payload)||success('flying','boat'):invalid();
  case A.LEAVE_BOAT:return p==='flying'&&boat?needVerified(payload)||success('flying','walk'):invalid();
  case A.ENTER_SWIM:return p==='flying'&&m==='walk'?needVerified(payload)||success('flying','swim'):invalid();
  case A.LEAVE_SWIM:return p==='flying'&&m==='swim'?needVerified(payload)||success('flying','walk'):invalid();
  case A.START_RACE:return includes(p,active)&&!water?needVerified(payload)||success('flying','drone'):invalid();
  case A.RESET:
   // Reset preserves saved work/progress; caller disposes interior/metro/route
   // and physically prepares central launch state before committing.
   return p!=='loading'&&p!=='arrested'?needVerified(payload)||success('flying','drone'):invalid();
  default:return invalid();
 }
}
export function createPlayerStateMachine({bus=null}={}){
 let current=make('loading','drone',0),committing=false;
 function can(action,payload={}){
  if(committing||[AIR_EVENT.PLAYER_TRANSITION,AIR_EVENT.PLAYER_REJECTED].includes(bus?.deliveringType))return failure('transition-in-progress','A transition listener must schedule follow-up work after the current commit.');
  const next=resolve(current,action,payload);if(!next.ok)return next;
  const changed=current.phase!==next.phase||current.rideMode!==next.rideMode||JSON.stringify(current.returnState)!==JSON.stringify(next.returnState??null);
  // Retarget and explicit reset/race/switch actions may keep the same pair
  // while materially changing physical/session state. Publish their events.
  const semantic=[A.START_TRAVEL,A.RESET,A.START_RACE,A.SWITCH_RIDE].includes(action);
  return{ok:true,changed:changed||semantic,current:make(next.phase,next.rideMode,current.revision+(changed||semantic?1:0),next.returnState)};
 }
 function dispatch(action,payload={}){
  const result=can(action,payload);
  if(!result.ok){
   // A rejected action never mutates state. Avoid recursive rejected events
   // while subscribers are handling the previous successful transition.
   if(!committing&&![AIR_EVENT.PLAYER_TRANSITION,AIR_EVENT.PLAYER_REJECTED].includes(bus?.deliveringType)&&!bus?.disposed){committing=true;try{bus?.emit(AIR_EVENT.PLAYER_REJECTED,{action:typeof action==='string'&&action?action:'unknown',code:result.code,message:result.message,current});}finally{committing=false;}}
   return{...result,current};
  }
  if(!result.changed)return{...result,previous:current};
  const previous=current;current=result.current;committing=true;
  try{if(!bus?.disposed)bus?.emit(AIR_EVENT.PLAYER_TRANSITION,{action,previous,current});}
  finally{committing=false;}
  return{...result,previous};
 }
 return{can,dispatch,snapshot:()=>current,get phase(){return current.phase},get rideMode(){return current.rideMode},get mode(){return current.mode}};
}
