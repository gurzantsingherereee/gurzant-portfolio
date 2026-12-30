// Pure resolver for AIR's single contextual input. The existing nearContext
// owns surveyed distances/priorities; this module owns *mode and intent*, not
// duplicate floors, entry checks, world mutations, UI state or input devices.
import {nearContext} from './pedestrian.js';
import {roomForWalkEntrance} from './walk-entrances.js';
const DRIVE_MODES=new Set(['car','bike','cycle','jeep','dirtbike']);
const validMode=s=>s.phase==='interior'?'room':s.rideMode;
const no=(owner='none',reason='inactive')=>({owner,prompt:null,action:null,consume:false,reason});
const result=(owner,prompt=null,action=null,consume=false,reason=null)=>({owner,prompt,action,consume,reason});
const invoke=(v,...args)=>typeof v==='function'?v(...args):v;
const action=(type,value=null,extra={})=>({type,value,...extra});
const posKey=o=>[o?.x,o?.z,o?.y].filter(Number.isFinite).map(v=>v.toFixed(3)).join(',');
/** Stable prompt identity; never compare transient object references or live
 * pose coordinates for moving traffic. A tap can reject a now-stale target. */
export function contextIdentity(kind,v=null){
 if(kind==='own-ride')return 'own-ride:'+(v?.id??v?.rideMode??'')+':'+posKey(v);
 if(kind==='boat')return 'boat:'+(v?.id??v?.mode??'');
 if(kind==='exit-ride')return 'exit-ride:'+(v?.rideMode??'');
 if(kind==='room')return 'room:'+String(v?.id??v?.label??'');
 if(kind==='npc')return 'npc:'+String(v?.id??v?.obj?.userData?.residentId??v?.name??'');
 if(kind==='companion')return 'companion:goldie';
 if(kind==='metro')return 'metro:'+String(v?.zone??v?.id??v?.name??'');
 if(kind==='district')return 'district:'+String(v?.id??v?.name??'');
 if(kind==='vehicle')return 'vehicle:'+String(v?.slot?.id??v?.v?.uuid??v?.id??v?.pose?.id??(v?.name+':'+v?.type));
 if(kind==='shop')return 'shop:'+String(v?.interactionId??v?.id??[v?.zone,v?.type,v?.name,posKey(v)].join(':'));
 if(kind==='landing')return 'landing:'+(v?.kind??'free')+':'+(v?.pad?.id??posKey(v));
 return kind+':'+String(v?.id??v?.name??'');
}
function makePrompt(kind,label,value=null,{key=contextIdentity(kind,value),ready=true,distance=null}={}){return{kind,label,value,key,ready,distance:Number.isFinite(distance)?distance:null};}
/** Native input ownership stays outside the city; world adapter calls this for
 * key events. Buttons stay usable by Space/Enter without also activating a
 * nearby scene action. A video, link, form control or editable text wins. */
export function nativeInputOwns(event,{space=false,landButton=null}={}){
 const target=event?.target;if(!target)return false;
 if(target.isContentEditable||target.closest?.('input,textarea,select,video,a,[contenteditable]:not([contenteditable="false"])'))return true;
 if(space){const button=target.closest?.('button');if(button&&button!==landButton)return true;}
 return false;
}
/** Lazily evaluated adapters: no heavy scene queries in modal, loading,
 * driving, indoors or flight. Input snapshot flags come from the existing
 * controlsActive/roomControlsActive and actual collision/visibility checks. */
function outdoor(s,{select=nearContext}={}){
 if(s.phase!=='flying'||!s.worldActive)return null;const mode=s.rideMode,st=s.state;
 if(mode==='boat'){
  const dock=invoke(s.boatDocked,st);return dock?makePrompt('boat','Dock / disembark',{mode:'exit'}):null;
 }
 if(DRIVE_MODES.has(mode))return s.mobile?makePrompt('exit-ride','Exit vehicle',{rideMode:mode}):null;
 if(mode!=='walk')return null;
 const parked=invoke(s.ownRide,st);if(parked)return makePrompt('own-ride','Enter my '+parked.rideMode,parked);
 if(invoke(s.boatBoardable,st))return makePrompt('boat','Board motor launch',{mode:'board'});
 const c=select(st,{
  npc:invoke(s.npc,st)??null,vehicles:invoke(s.vehicles,st)??[],shops:invoke(s.shops,st)??[],stations:invoke(s.stations,st)??[],pads:invoke(s.pads,st)??[],
  // This must already be vetted by existing companionInView + actual LOS;
  // merely being in reach is deliberately not enough for the exterior prompt.
  companion:invoke(s.companion,st)??null
 });
 if(!c)return null;const room=c.kind==='shop'&&roomForWalkEntrance(c.value);
 return makePrompt(c.kind,room?'Enter '+c.value.name:c.label,c.value,{distance:c.distance});
}
function indoor(s){if(s.phase!=='interior'||!s.roomActive)return null;const q=invoke(s.roomVenue,s.state);return q?makePrompt('room',q.label,q):null;}
function landPrompt(s){
 if(s.phase==='landed'&&s.freeLanding&&!s.modalOpen&&!s.menuOpen&&!s.hidden)return makePrompt('landing','Take off',s.freeLanding,{key:'takeoff',ready:true});
 if(s.phase!=='flying'||s.rideMode!=='drone'||!s.worldActive)return null;
 // Only a cheap preview may control the visual button. Space requests exact
 // landing revalidation independently, including stale preview failures.
 const target=invoke(s.landingPreview,s.state);return makePrompt('landing','Land',target,{key:'land',ready:!!target});
}
function fromPrompt(p){
 if(!p)return action('walk.no-context');
 switch(p.kind){
 case 'own-ride':return action('ride.enter-owned',p.value,{mode:p.value.rideMode});
 case 'boat':return action(p.value.mode==='exit'?'boat.exit':'boat.board');
 case 'exit-ride':return action('ride.exit',p.value,{mode:'walk'});
 case 'npc':return action('npc.talk',p.value);
 case 'companion':return action('pet.meet',p.value);
 case 'metro':return action('metro.open',p.value);
 case 'district':return action('district.open',p.value,{walkingReturn:true});
 case 'room':return action('room.venue',p.value);
 case 'shop':{const room=roomForWalkEntrance(p.value);return room?action('room.enter',p.value,{room,fromWalk:true}):action('scenery.inspect',p.value);}
 case 'vehicle':return action('vehicle.inspect',p.value);
 default:return null;
 }
}
/** One decision per request. `display`/land-display produce no action.
 * Input sources are key-e, context-tap, key-space, land-tap and key-f.
 * key-e on the drone stays height-up input; no action tries an alternative
 * if the chosen handler reports a physically blocked entry. */
export function resolveInteraction(snapshot,{intent='display',repeat=false,nativeBlocked=false,expectedKey=null,select=nearContext}={}){
 const s=snapshot||{},mode=validMode(s),options={select},world=s.phase==='flying'&&!!s.worldActive,room=s.phase==='interior'&&!!s.roomActive;
 const blocked=s.hidden||s.modalOpen||nativeBlocked;
 if(intent==='display')return s.hidden||s.modalOpen?no():result(mode==='room'?'room':'world',room?indoor(s):outdoor(s,options));
 if(intent==='land-display')return s.hidden||s.modalOpen?no():result('landing',landPrompt(s));
 if(blocked)return no(nativeBlocked?'native':'none',nativeBlocked?'native-input':'modal-or-hidden');
 if(intent==='key-e'){
  if(world&&mode==='drone')return result('control',null,action('input.height-up'),true);
  if(!world&&!room)return no();
  if(repeat)return result(room?'room':'world',null,null,true,'repeat');
  if(room){const p=indoor(s);return result('room',p,p?fromPrompt(p):null,true,p?null:'no-venue');}
  if(mode==='boat')return result('world',outdoor(s,options),action('boat.exit'),true);
  if(DRIVE_MODES.has(mode))return result('world',outdoor(s,options),action('ride.exit',null,{mode:'walk'}),true);
  if(mode==='walk'){const p=outdoor(s,options);return result('world',p,fromPrompt(p),true);}
  return no();
 }
 if(intent==='context-tap'){
  if(!world&&!room)return no();
  const p=room?indoor(s):outdoor(s,options);
  // A displayed touch button is the only owner of this event. Do not act on
  // a hidden or formerly visible target; refresh label then accept new tap.
  if(!p)return no(room?'room':'world','no-visible-context');
  if(expectedKey!==null&&p.key!==expectedKey)return result(room?'room':'world',p,null,false,'stale-target');
  return result(room?'room':'world',p,fromPrompt(p),true);
 }
 if(intent==='key-space'||intent==='land-tap'){
  const tap=intent==='land-tap';if(repeat)return !tap&&world&&mode==='walk'?result('control',null,null,true,'repeat'):no('landing','repeat');
  if(s.phase==='landed'){
   if(tap&&(!s.freeLanding||s.menuOpen))return no('landing','no-visible-free-landing');
   return result('landing',tap?landPrompt(s):null,action('landing.takeoff'),true);
  }
  if(world&&mode==='drone'){
   const p=tap?landPrompt(s):null;if(tap&&(!p?.ready||expectedKey!==null&&expectedKey!==p.key))return result('landing',p,null,false,'not-ready');
   return result('landing',p,action('landing.try-exact'),true);
  }
  if(!tap&&world&&mode==='walk')return result('control',null,action('body.jump'),true);
  if(!tap&&world&&mode==='boat'){const p=outdoor(s,options);return result('world',p,action('boat.exit'),true);}
  // Space does not exit a car/bike/cycle; interior movement is WASD/joystick.
  return no();
 }
 if(intent==='key-f'){
  // Keep the established phase guard. A modal/native control has already
  // won above. The actual setRide/exitBoat owner still validates the floor.
  if(s.phase!=='flying'||repeat)return no();
  return result('world',null,action('ride.switch',null,{mode:mode==='walk'?'drone':'walk'}),true);
 }
 return no('none','unknown-intent');
}
/** A narrow adapter allows scene state to be re-read at the instant of input.
 * Its dispatch never performs a fallback command or automatically retries. */
export function createInteractionResolver(readSnapshot,handlers={},options={}){
 if(typeof readSnapshot!=='function')throw new TypeError('Interaction resolver requires live state reader');
 const decide=request=>resolveInteraction(readSnapshot(),{...options,...request});
 return {
  display(){return decide({intent:'display'});},landing(){return decide({intent:'land-display'});},decide,
  activate(request,{before,after}={}){const decision=decide(request),fn=decision.action&&handlers[decision.action.type],executed=typeof fn==='function';if(executed)before?.(decision);const outcome=executed?fn(decision.action.value,decision.action,decision):undefined;if(executed)after?.(decision,outcome);return{...decision,executed,outcome};}
 };
}
