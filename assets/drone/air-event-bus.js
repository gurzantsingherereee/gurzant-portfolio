// Small synchronous event bus for one AIR session. All event names have an
// explicit validator. Scopes own subscriptions and can be disposed on room,
// ride, mission or full game exit. The queue prevents re-entrant delivery
// from reversing event order. No global browser listeners or persistence.
const isRecord=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const nonempty=x=>typeof x==='string'&&x.length>0;
const finite=x=>Number.isFinite(x);
const snapshot=x=>isRecord(x)&&nonempty(x.phase)&&nonempty(x.rideMode)&&nonempty(x.mode)&&Number.isSafeInteger(x.revision);
export const AIR_EVENT=Object.freeze({
 PLAYER_TRANSITION:'player.transition',PLAYER_REJECTED:'player.rejected',
 INTERACTION_REQUEST:'interaction.request',INTERACTION_RESULT:'interaction.result',
 MISSION_CHANGED:'mission.changed',ECONOMY_CHANGED:'economy.changed',
 WANTED_CHANGED:'wanted.changed'
});
export const AIR_EVENT_TYPES=Object.freeze({
 [AIR_EVENT.PLAYER_TRANSITION]:p=>isRecord(p)&&nonempty(p.action)&&snapshot(p.previous)&&snapshot(p.current)&&p.current.revision===p.previous.revision+1,
 [AIR_EVENT.PLAYER_REJECTED]:p=>isRecord(p)&&nonempty(p.action)&&nonempty(p.code)&&snapshot(p.current),
 [AIR_EVENT.INTERACTION_REQUEST]:p=>isRecord(p)&&nonempty(p.id)&&nonempty(p.kind)&&nonempty(p.source),
 [AIR_EVENT.INTERACTION_RESULT]:p=>isRecord(p)&&nonempty(p.id)&&typeof p.ok==='boolean',
 [AIR_EVENT.MISSION_CHANGED]:p=>isRecord(p)&&nonempty(p.id)&&nonempty(p.status),
 [AIR_EVENT.ECONOMY_CHANGED]:p=>isRecord(p)&&finite(p.balance)&&finite(p.delta)&&p.balance>=0&&nonempty(p.reason),
 [AIR_EVENT.WANTED_CHANGED]:p=>isRecord(p)&&Number.isInteger(p.level)&&p.level>=0&&p.level<=3
});
export function createAirEventBus({types={},onError=(error,event)=>console.error('AIR event listener failed:',event.type,error)}={}){
 const validators=new Map(Object.entries(AIR_EVENT_TYPES)),listeners=new Map(),scopes=new Set(),queue=[];
 let closed=false,draining=false,sequence=0,deliveringType=null;
 function requireOpen(){if(closed)throw Error('AIR event bus is disposed')}
 function define(type,validate){
  requireOpen();if(!nonempty(type)||typeof validate!=='function')throw TypeError('AIR event type and validator required');
  if(validators.has(type))throw Error('AIR event type already defined: '+type);
  validators.set(type,validate);return type;
 }
 for(const [type,validate] of Object.entries(types))define(type,validate);
 function known(type){if(!validators.has(type))throw TypeError('Unknown AIR event type: '+type)}
 function on(type,handler,{once=false}={}){
  requireOpen();known(type);if(typeof handler!=='function')throw TypeError('AIR event handler must be a function');
  const record={handler,once:!!once,active:true};if(!listeners.has(type))listeners.set(type,new Set());listeners.get(type).add(record);
  const off=()=>{if(!record.active)return false;record.active=false;listeners.get(type)?.delete(record);if(!listeners.get(type)?.size)listeners.delete(type);return true;};record.off=off;return off;
 }
 function report(error,event){try{onError(error,event)}catch{/* listener errors cannot corrupt committed state or abort subsequent handlers */}}
 function emit(type,payload){
  requireOpen();known(type);const validate=validators.get(type);let valid=false;
  try{valid=isRecord(payload)&&validate(payload)===true}catch{/* reject before queuing */}
  if(!valid)throw TypeError('Invalid AIR event payload: '+type);
  // Shallow frozen envelope and record prevent accidental mutation of the
  // event itself; producers own immutable nested domain snapshots.
  const event=Object.freeze({type,sequence:++sequence,payload:Object.freeze({...payload})});queue.push(event);
  if(draining)return event;
  draining=true;try{
   // Bounded synchronous queue: recursive badly-behaved listeners do not
   // hang the frame. The owner receives an explicit diagnostic.
   let delivered=0;while(queue.length&&!closed){
    if(++delivered>1000){queue.length=0;report(Error('AIR event cascade exceeded 1000 events'),event);break}
    const next=queue.shift(),set=[...(listeners.get(next.type)||[])];deliveringType=next.type;
    for(const record of set){if(closed)break;if(!record.active)continue;if(record.once)record.off();
      try{record.handler(next.payload,next)}catch(e){report(e,next)}
    }
   }
  }finally{draining=false;deliveringType=null;}
  return event;
 }
 function scope(name){
  requireOpen();if(!nonempty(name))throw TypeError('AIR event scope name required');const owned=new Set();let disposed=false;
  const api={name,get disposed(){return disposed},on(type,handler,options){if(disposed)throw Error('AIR event scope is disposed: '+name);if(typeof handler!=='function')throw TypeError('AIR event handler must be a function');let release;const wrapped=options?.once?(...args)=>{owned.delete(release);handler(...args)}:handler;const off=on(type,wrapped,options);release=()=>{owned.delete(release);return off()};owned.add(release);return release;},
   emit(type,payload){if(disposed)throw Error('AIR event scope is disposed: '+name);return emit(type,payload)},
   dispose(){if(disposed)return false;disposed=true;for(const off of [...owned])off();owned.clear();scopes.delete(api);return true}};
  scopes.add(api);return api;
 }
 function dispose(){if(closed)return false;closed=true;queue.length=0;for(const s of [...scopes])s.dispose();for(const set of [...listeners.values()])for(const record of [...set])record.off();listeners.clear();return true;}
 return{define,on,emit,scope,dispose,get disposed(){return closed},get deliveringType(){return deliveringType},hasType:type=>validators.has(type),listenerCount(type){return type===undefined?[...listeners.values()].reduce((n,s)=>n+s.size,0):listeners.get(type)?.size||0;}};
}
