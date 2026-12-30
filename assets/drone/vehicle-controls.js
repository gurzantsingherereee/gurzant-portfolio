// AIR active-ride-only auxiliary controls. No DOM, LEDs, steering or traffic
// simulation here: the same intent resolver serves keyboard and touch.
export const HORN_COOLDOWN_MS=650;
export const INDICATOR_PERIOD_MS=800;
export const VEHICLE_ACTIONS=Object.freeze(['horn','left','right','hazard']);
export const VEHICLE_KEYS=Object.freeze({horn:'B',left:'[',right:']',hazard:'V'});
const NONE=Object.freeze({horn:false,signals:false,hornLabel:''});
const MOTOR=Object.freeze({horn:true,signals:true,hornLabel:'Horn'});
const CYCLE=Object.freeze({horn:true,signals:false,hornLabel:'Bell'});
const BOAT=Object.freeze({horn:true,signals:false,hornLabel:'Horn'});
export function vehicleCapabilities(mode){
 if(['car','bike','jeep','dirtbike'].includes(mode))return MOTOR;
 if(mode==='cycle')return CYCLE;
 if(mode==='boat')return BOAT;
 return NONE;
}
const physical=Object.freeze({KeyB:'horn',BracketLeft:'left',BracketRight:'right',KeyV:'hazard'});
const logical=Object.freeze({b:'horn','[':'left',']':'right',v:'hazard'});
const capabilitiesAllow=(mode,action)=>action==='horn'?vehicleCapabilities(mode).horn:VEHICLE_ACTIONS.includes(action)&&vehicleCapabilities(mode).signals;
const ignored=()=>({consume:false,action:null});
export function resolveVehicleIntent({mode,active=false,key='',code='',repeat=false,ctrlKey=false,metaKey=false,altKey=false,nativeBlocked=false,touchAction=null}={}){
 if(!active||nativeBlocked||ctrlKey||metaKey||altKey)return ignored();
 const action=touchAction!==null?touchAction:Object.hasOwn(physical,code)?physical[code]:Object.hasOwn(logical,String(key).toLowerCase())?logical[String(key).toLowerCase()]:null;
 if(!capabilitiesAllow(mode,action))return ignored();
 // Consume a held repeat, but never dispatch another button press from it.
 return {consume:true,action:repeat?null:action};
}
export function createVehicleControls(){
 let currentMode=null,signal='off',signalSince=0,lastHorn=-Infinity;
 function syncMode(mode,now=0){
  if(mode!==currentMode){currentMode=mode;signal='off';signalSince=Number.isFinite(now)?now:0;}
  return signal;
 }
 function lamps(now=0){
  const t=Number.isFinite(now)?Math.max(0,now-signalSince):0,lit=t%INDICATOR_PERIOD_MS<INDICATOR_PERIOD_MS/2;
  const valid=vehicleCapabilities(currentMode).signals&&signal!=='off';
  return {signal:valid?signal:'off',left:valid&&lit&&(signal==='left'||signal==='hazard'),right:valid&&lit&&(signal==='right'||signal==='hazard'),hazard:valid&&signal==='hazard'};
 }
 function dispatch(action,{mode,active=false,now=0}={}){
  // Caller supplies monotonic wall-clock milliseconds (performance.now()).
  // No state change or cooldown consumption from a hidden/disallowed input.
  if(!active||!Number.isFinite(now)||!capabilitiesAllow(mode,action))return {ok:false,action:null,signal,reason:'inactive-or-unsupported'};
  syncMode(mode,now);
  if(action==='horn'){
   if(now-lastHorn<HORN_COOLDOWN_MS)return {ok:false,action:null,signal,reason:'horn-cooldown'};
   lastHorn=now;return {ok:true,action,signal};
  }
  // Hazard and directional signals represent one mutually exclusive state.
  // Pressing the currently active signal cancels it; a new one replaces it.
  signal=signal===action?'off':action;signalSince=now;
  return {ok:true,action,signal};
 }
 function reset(now=0){currentMode=null;signal='off';signalSince=Number.isFinite(now)?now:0;/* keep shared cooldown across mode switches/reset */}
 return {syncMode,dispatch,lamps,reset,get signal(){return signal},get mode(){return currentMode}};
}
