// AIR device-local save: keep the original key and flat progress shape so
// already deployed readers can still see their original fields. No networking.
import {DISTRICTS,CONTACT,LAUNCH} from './flight.js';
import {CAREER_CHAPTERS,careerState} from './career-story.js';
import {venueState} from './venue-events.js';
export const SAVE_KEY='gurzant-air-v2';
export const SAVE_SCHEMA_VERSION=1;
export const SAVE_LEGACY_KEY=SAVE_KEY+'.legacy';
export const SAVE_BACKUP_KEY=SAVE_KEY+'.last-good';
export const SAVE_REPAIR_KEY=SAVE_KEY+'.repair';
export const SAVE_RESET_KEY=SAVE_KEY+'.reset-backup';
export const SAVE_PRE_RESET_KEY=SAVE_KEY+'.pre-reset';
export const SAVE_LIMITS=Object.freeze({rawChars:2_000_000,galleryItems:10,galleryImageChars:300_000,galleryTotalChars:1_500_000,ids:256,idChars:80,observationChars:180,counter:1_000_000,bestRace:31_536_000,bestDance:3100,visits:999,extensionChars:65_536});
const PROTECTED=new Set(['__proto__','prototype','constructor']);
const ID=/^[a-z0-9][a-z0-9._-]{0,79}$/;
const isRecord=x=>!!x&&typeof x==='object'&&!Array.isArray(x)&&(Object.getPrototypeOf(x)===Object.prototype||Object.getPrototypeOf(x)===null);
const safeID=x=>typeof x==='string'&&ID.test(x)&&!PROTECTED.has(x);
const prop=(x,k)=>isRecord(x)&&Object.hasOwn(x,k)?x[k]:undefined;
const allowed=raw=>Array.isArray(raw)||raw instanceof Set?new Set([...raw].filter(safeID)):null;
const defaultStamps=[...DISTRICTS,CONTACT,LAUNCH].map(x=>x.id);
const defaultNPCs=['chai','shop','photo','post','performer','officer','studio-guide'];
const knownSecrets=new Set(['airport','mustard','sunset']);
const colours=new Set(['original','orange','mint','black']),radios=new Set(['off','pulse','coast','desi']);
const outfits=new Set(['explorer','olive','red','black']),paggs=new Set(['cream','black']);
const image=/^data:image\/(?:jpeg|jpg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/i;
const baseFields=new Set(['schemaVersion','stamps','bestRace','deliveries','posters','photos','bestDance','bestFolkDance','bestHarvestDance','observations','colour','trail','secrets','reviewed','gallery','mission','radio','career','venues','wardrobe','npcVisits','goldieVisits','audioMix']);
const idOK=(v,known)=>safeID(v)&&(!known||known.has(v));
function ids(v,known,max=SAVE_LIMITS.ids){
 const out=[],seen=new Set();if(!Array.isArray(v))return out;
 for(const x of v){if(!idOK(x,known)||seen.has(x))continue;out.push(x);seen.add(x);if(out.length>=max)break}return out;
}
function number(v,{max=SAVE_LIMITS.counter,positive=false,decimal=false,missing=0}={}){
 // Older visit fields sometimes used decimal strings. Never coerce booleans,
 // objects, exponential forms, Infinity, or malformed text into achievements.
 if(typeof v==='string'&&v.length<=24&&(decimal?/^\d+(?:\.\d+)?$/:/^\d+$/).test(v))v=Number(v);
 if(!Number.isFinite(v)||v<0||(positive&&v===0)||(!decimal&&!Number.isSafeInteger(v)))return missing;
 return Math.min(v,max);
}
function mapValues(raw,known,convert){
 const out={};if(!isRecord(raw))return out;let n=0;
 for(const k of Object.keys(raw)){if(!idOK(k,known))continue;const value=convert(raw[k]);if(value===undefined)continue;out[k]=value;if(++n>=SAVE_LIMITS.ids)break}return out;
}
function cleanGallery(raw){const out=[];let chars=0;if(!Array.isArray(raw))return out;
 for(const v of raw){if(typeof v!=='string'||v.length>SAVE_LIMITS.galleryImageChars||!image.test(v))continue;if(chars+v.length>SAVE_LIMITS.galleryTotalChars)continue;out.push(v);chars+=v.length;if(out.length>=SAVE_LIMITS.galleryItems)break}return out;
}
function enumValue(value,choices,fallback){return choices.has(value)?value:fallback}
function extensionEntries(extensions){return isRecord(extensions)?Object.entries(extensions).filter(([k,fn])=>safeID(k)&&!baseFields.has(k)&&typeof fn==='function').slice(0,16):[]}
function boundedJSON(value){
 // Trusted extension validators own semantic rules; enforce JSON-only, small
 // and bounded output so a malformed session cannot serialize a circular graph.
 let size=0;const seen=new Set();
 function walk(v,depth){
  if(depth>6)throw Error('depth');
  if(v===null||typeof v==='boolean')return v;
  if(typeof v==='number'){if(!Number.isFinite(v))throw Error('number');return v}
  if(typeof v==='string'){size+=v.length;if(v.length>2048||size>SAVE_LIMITS.extensionChars)throw Error('string');return v}
  if(seen.has(v))throw Error('cycle');seen.add(v);
  let result;if(Array.isArray(v)){if(v.length>256)throw Error('array');result=v.map(x=>walk(x,depth+1))}
  else if(isRecord(v)){const keys=Object.keys(v);if(keys.length>96)throw Error('keys');result={};for(const k of keys){if(k.length>80||PROTECTED.has(k))throw Error('key');size+=k.length;result[k]=walk(v[k],depth+1)}}
  else throw Error('type');
  seen.delete(v);return result;
 }
 const result=walk(value,0);if(JSON.stringify(result).length>SAVE_LIMITS.extensionChars)throw Error('bytes');return result;
}
export function normalizeProgress(raw={},options={}){
 const catalog=options.catalog||{},projects=allowed(catalog.projects),posters=allowed(catalog.posters),stamps=allowed(catalog.stamps)||new Set(defaultStamps),npcs=allowed(catalog.npcs)||new Set(defaultNPCs),missionIDs=allowed(catalog.missions)||projects;
 const x=isRecord(raw)?raw:{},mix=prop(x,'audioMix'),level=(k,d)=>{const v=prop(mix,k);return Number.isFinite(v)?Math.max(0,Math.min(1,v)):d},career=careerState({career:prop(x,'career')}),venues=venueState({venues:prop(x,'venues')}),w=prop(x,'wardrobe');
 const p={schemaVersion:SAVE_SCHEMA_VERSION,
  stamps:ids(prop(x,'stamps'),stamps),bestRace:number(prop(x,'bestRace'),{positive:true,decimal:true,max:SAVE_LIMITS.bestRace,missing:null}),deliveries:number(prop(x,'deliveries')),
  posters:ids(prop(x,'posters'),posters),photos:number(prop(x,'photos')),bestDance:number(prop(x,'bestDance'),{max:SAVE_LIMITS.bestDance}),bestFolkDance:number(prop(x,'bestFolkDance'),{max:SAVE_LIMITS.bestDance}),bestHarvestDance:number(prop(x,'bestHarvestDance'),{max:SAVE_LIMITS.bestDance}),
  observations:mapValues(prop(x,'observations'),projects,v=>typeof v==='string'?v.slice(0,SAVE_LIMITS.observationChars):undefined),
  colour:enumValue(prop(x,'colour'),colours,'original'),trail:prop(x,'trail')===true,secrets:ids(prop(x,'secrets'),knownSecrets,knownSecrets.size),
  reviewed:ids(prop(x,'reviewed'),projects),gallery:cleanGallery(prop(x,'gallery')),mission:idOK(prop(x,'mission'),missionIDs)?prop(x,'mission'):null,
  radio:enumValue(prop(x,'radio'),radios,'off'),career:{active:prop(prop(x,'career'),'active')===true&&career.completed.length<CAREER_CHAPTERS.length,completed:career.completed},venues,
  wardrobe:{outfit:enumValue(prop(w,'outfit'),outfits,'explorer'),paggColor:enumValue(prop(w,'paggColor'),paggs,'black')},
  npcVisits:mapValues(prop(x,'npcVisits'),npcs,v=>number(v,{max:SAVE_LIMITS.visits})),goldieVisits:number(prop(x,'goldieVisits'),{max:SAVE_LIMITS.visits}),audioMix:{master:level('master',.3),music:level('music',1),effects:level('effects',1),ambience:level('ambience',1)}
 };
 for(const [key,validate] of extensionEntries(options.extensions)){
  try{const value=validate(prop(x,key));if(value!==undefined&&value!==null)p[key]=boundedJSON(value)}catch{ // Fall back to trusted defaults, never serialize invalid extension payload.
   try{const value=validate(undefined);if(value!==undefined&&value!==null)p[key]=boundedJSON(value)}catch{}
  }
 }
 return p;
}
function extensionValid(raw,options){
 for(const [key,validate] of extensionEntries(options.extensions)){
  if(!isRecord(raw)||!Object.hasOwn(raw,key))continue;
  try{const v=validate(raw[key]);if(v===null||v===undefined)return false;boundedJSON(v)}catch{return false}
 }return true;
}
function sameJSON(a,b){
 if(a===b)return true;if(typeof a!==typeof b||a===null||b===null||typeof a!=='object')return false;
 if(Array.isArray(a)||Array.isArray(b)){if(!Array.isArray(a)||!Array.isArray(b)||a.length!==b.length)return false;return a.every((v,i)=>sameJSON(v,b[i]))}
 const keys=Object.keys(a);return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&sameJSON(a[k],b[k]));
}
function inspect(raw,options){
 if(raw===null||raw===undefined||raw==='')return {kind:'empty',progress:normalizeProgress({},options)};
 if(typeof raw!=='string'||raw.length>SAVE_LIMITS.rawChars)return{kind:'invalid',reason:'Save exceeds safe read limit'};
 let parsed;try{parsed=JSON.parse(raw)}catch{return{kind:'invalid',reason:'Save JSON is corrupt'}}
 if(!isRecord(parsed))return{kind:'invalid',reason:'Save record is not an object'};
 // Explicit schema 0 is treated like the previous unversioned record.
 const version=prop(parsed,'schemaVersion');
 if(version!==undefined&&version!==0&&version!==SAVE_SCHEMA_VERSION)return{kind:'unsupported',reason:'Save version is not supported'};
 const known=new Set([...baseFields,...extensionEntries(options.extensions).map(([k])=>k)]);
 // A newer module's fields at our version must not be discarded by an older
 // deployment after rollback. Keep such a record intact and play session-only.
 if(version===SAVE_SCHEMA_VERSION&&Object.keys(parsed).some(k=>!known.has(k)))return{kind:'unsupported',reason:'Save contains unrecognized versioned fields'};
 if(!extensionValid(parsed,options))return{kind:'unsupported',reason:'Save extension is invalid or unsupported'};
 const progress=normalizeProgress(parsed,options);
 // Supplying new optional defaults is an additive migration, not loss of
 // an existing field. Only changed/removed supplied data needs repair archival.
 const lossless=Object.keys(parsed).every(k=>Object.hasOwn(progress,k)&&sameJSON(parsed[k],progress[k]));
 return{kind:version===SAVE_SCHEMA_VERSION?(lossless?'current':'repair'):'legacy',progress};
}
const state=(kind,writable,persisted,reason=null)=>({kind,writable,persisted,reason});
export function createSaveManager(storage,options={}){
 let raw=null,kind='empty',status=state('empty',true,false),progress=normalizeProgress({},options);
 const get=k=>storage.getItem(k);
 function verifiedWrite(key,value){
  storage.setItem(key,value);
  if(get(key)!==value)throw Error('Storage did not retain the save');
 }
 try{
  if(typeof storage?.getItem!=='function')throw Error('Storage unavailable');
  raw=get(SAVE_KEY);const info=inspect(raw,options);kind=info.kind;
  if(info.progress){progress=info.progress;status=typeof storage?.setItem==='function'?state(kind,true,kind==='current'):state('unavailable',false,false,'Device storage is read-only')}
  else{
   // A valid prior snapshot remains readable, but never overwrite an unknown
   // or corrupted primary automatically. Explicit recovery can be added as
   // a separate user-approved action; current session stays playable.
   let backup;for(const key of [SAVE_BACKUP_KEY,SAVE_REPAIR_KEY,SAVE_LEGACY_KEY]){
    try{const q=inspect(get(key),options);if(q.progress&&['legacy','current','repair'].includes(q.kind)){backup=q;break}}catch{}
   }
   if(backup)progress=backup.progress;
   status=state(backup?'recovered':'blocked',false,false,info.reason+'; original retained');
  }
 }catch{status=state('unavailable',false,false,'Device storage unavailable')}
 function fail(reason,writable=true){status=state('failed',writable,false,reason);return false}
 function save(p=progress){
  if(!status.writable)return false;
  if(!isRecord(p)||!extensionValid(p,options))return fail('Progress contains invalid or unsupported data');
  const known=new Set([...baseFields,...extensionEntries(options.extensions).map(([k])=>k)]);
  if(prop(p,'schemaVersion')!==undefined&&prop(p,'schemaVersion')!==SAVE_SCHEMA_VERSION&&prop(p,'schemaVersion')!==0)return fail('Progress version is not supported');
  if(prop(p,'schemaVersion')===SAVE_SCHEMA_VERSION&&Object.keys(p).some(k=>!known.has(k)))return fail('Progress contains unrecognized fields');
  let next;try{next=JSON.stringify(normalizeProgress(p,options))}catch{return fail('Progress could not be serialized')}
  if(next.length>SAVE_LIMITS.rawChars)return fail('Progress exceeds safe save limit');
  try{
   // Another tab or a newer build may have written since our mount. Do not
   // overwrite external progress; reload/re-enter to inspect it first.
   if(get(SAVE_KEY)!==raw)return fail('Progress changed in another session; original retained',false);
   if(raw===next){status=state('saved',true,true);return true}
   if(kind==='legacy'){
    // Keep the exact unversioned source permanently, including old removed
    // IDs or unknown legacy fields. Do not replace an unrelated archive.
    const archive=get(SAVE_LEGACY_KEY);
    if(archive===null||archive===undefined||archive==='')verifiedWrite(SAVE_LEGACY_KEY,raw);
    else if(archive!==raw)return fail('A different legacy archive exists; original retained',false);
   }else if(kind==='repair'){
    // Keep exact original values (including IDs and fields not usable by this
    // catalog) before normalizing an already versioned record.
    const archive=get(SAVE_REPAIR_KEY);
    if(archive===null||archive===undefined||archive==='')verifiedWrite(SAVE_REPAIR_KEY,raw);
    else if(archive!==raw)return fail('A different repair archive exists; original retained',false);
   }else if(kind==='current'&&raw!==null&&raw!==undefined&&raw!==''){
    // Preserve the previous complete primary before any destructive replace.
    if(get(SAVE_BACKUP_KEY)!==raw)verifiedWrite(SAVE_BACKUP_KEY,raw);
   }
   // Recheck after archive writes: another tab could have committed while
   // we were preserving the previous snapshot. localStorage has no atomic
   // cross-process CAS, so this remains best-effort conflict detection.
   if(get(SAVE_KEY)!==raw)return fail('Progress changed in another session; original retained',false);
   verifiedWrite(SAVE_KEY,next);raw=next;kind='current';status=state('saved',true,true);return true;
  }catch{return fail('Device storage write failed; progress is session only')}
 }
 const canReset=()=>status.writable||kind==='invalid'&&typeof storage?.setItem==='function'&&typeof raw==='string'&&raw.length<=SAVE_LIMITS.rawChars;
 function reset({confirmed=false,extensions:override={}}={}){
  if(confirmed!==true||!canReset())return false;
  const extensionKeys=new Set(extensionEntries(options.extensions).map(([k])=>k));
  if(!isRecord(override)||Object.keys(override).some(k=>!extensionKeys.has(k))||!extensionValid(override,options))return fail('Reset extension override is invalid',status.writable);
  // Trusted caller may preserve a monotonic attempt serial in its validated
  // foundation default. Do not allow overrides of ordinary cleared progress.
  const next=normalizeProgress(override,options),encoded=JSON.stringify(next);
  if(encoded.length>SAVE_LIMITS.rawChars)return fail('Reset exceeds safe save limit',status.writable);
  try{
   if(get(SAVE_KEY)!==raw)return fail('Progress changed in another session; original retained',false);
   if(typeof raw==='string'&&raw!==''){
    if(kind==='invalid'){
     // Keep corrupted primary bytes separate from valid reset snapshots.
     // Never overwrite an older corruption archive or prior recoverable save.
     const prior=get(SAVE_RESET_KEY);
     if(prior===null||prior===undefined||prior==='')verifiedWrite(SAVE_RESET_KEY,raw);
     else if(prior!==raw)return fail('A different reset archive exists; original retained',false);
    }else{
     // Dedicated latest *confirmed* reset archive: later ordinary saves can
     // roll last-good without ever replacing the user's pre-reset progress.
     // Subsequent explicit resets update only this dedicated snapshot.
     if(get(SAVE_PRE_RESET_KEY)!==raw)verifiedWrite(SAVE_PRE_RESET_KEY,raw);
    }
   }
   if(get(SAVE_KEY)!==raw)return fail('Progress changed in another session; original retained',false);
   verifiedWrite(SAVE_KEY,encoded);raw=encoded;kind='current';status=state('saved',true,true);
  }catch{return fail('Device storage reset failed; original retained',kind!=='invalid')}
 // Keep the same mutable object identity used by world/controller closures.
  for(const k of Object.keys(progress))delete progress[k];Object.assign(progress,next);return true;
 }
 return {progress,get status(){return {...status,canReset:canReset()}},save,reset};
}
// Compatibility API used by existing games and regression fixtures. Production
// mounts should keep one manager instance to track save failure and tab races.
export function readProgress(storage,options){return createSaveManager(storage,options).progress}
export function saveProgress(storage,p,options){return createSaveManager(storage,options).save(p)}
