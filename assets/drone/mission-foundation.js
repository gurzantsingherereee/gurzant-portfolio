// AIR Phase 2 core foundation. Pure, local game state only. Existing games.js,
// gameScore(), portfolio records and rendering remain authoritative and unchanged.
// No police/race gameplay, real currency, purchases, or external communications.
import {RINGS} from './games.js';
import {DISTRICTS} from './flight.js';
import {CAREER_CHAPTERS,careerState} from './career-story.js';
import {gameScore} from './game-objective.js';

export const MISSION_FOUNDATION_VERSION=1;
const MAX_RUN=1_000_000_000,MAX_HISTORY=40,MAX_LEDGER=128,MAX_TIME=8_640_000_000_000_000;
const MISSION_TYPES=Object.freeze(['race','delivery','poster','career','case-review']);
const DISTRICT_IDS=new Set(DISTRICTS.map(d=>d.id));
const FAIL_REASONS=new Set(['cancelled','reset','interrupted','failed','restarted','exit']);
export const MISSION_WALLET_REWARDS=Object.freeze({race:10,delivery:5,poster:15,career:20,'case-review':2});
export const FOUNDATION_RESET_PHRASE='RESET AIR PROGRESS';
const int=(v,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&(Object.getPrototypeOf(v)===Object.prototype||Object.getPrototypeOf(v)===null);
const exact=(v,keys)=>plain(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const id=v=>typeof v==='string'&&/^[a-z0-9][a-z0-9-]{0,63}$/.test(v);
const type=v=>MISSION_TYPES.includes(v);
const copy=v=>JSON.parse(JSON.stringify(v));
const timestamp=t=>int(t,0,MAX_TIME);
const uniqIds=a=>Array.isArray(a)&&a.every(id)&&new Set(a).size===a.length;
const count=v=>int(v)?v:0;
const known=(v,ids)=>id(v)&&(!ids||ids.has(v));
const setOf=v=>v instanceof Set?v:Array.isArray(v)?new Set(v):null;
const targetEqual=(a,b)=>a===b||Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>v===b[i])||plain(a)&&plain(b)&&a.district===b.district&&a.project===b.project;
const sameResult=(a,b)=>!!a&&!!b&&['runId','missionId','status','startedAt','finishedAt','reason'].every(k=>a[k]===b[k])&&targetEqual(a.target,b.target);
const targetValid=(kind,target,projects,posters)=>{
 if(kind==='race'||kind==='career')return target===null;
 if(kind==='delivery')return exact(target,['district','project'])&&DISTRICT_IDS.has(target.district)&&known(target.project,projects);
 if(kind==='case-review')return known(target,projects);
 if(kind==='poster')return uniqIds(target)&&target.length>0&&target.length<=10&&target.every(p=>known(p,posters));
 return false;
};
export function defaultMissionFoundation(){
 return{version:MISSION_FOUNDATION_VERSION,nextRun:1,active:null,lastResult:null,completed:[],ledger:[],wallet:{enabled:false},wanted:{enabled:false,level:0}};
}
function validResult(v,projects,posters){
 if(!exact(v,['runId','missionId','target','status','startedAt','finishedAt','reason'])||!int(v.runId,1,MAX_RUN)||!type(v.missionId)||!targetValid(v.missionId,v.target,projects,posters)||!timestamp(v.startedAt)||!timestamp(v.finishedAt)||v.finishedAt<v.startedAt)return false;
 return v.status==='completed'?v.reason===null:v.status==='failed'&&FAIL_REASONS.has(v.reason);
}
function validActive(v,projects,posters){
 if(!exact(v,['runId','missionId','target','status','startedAt','baseline'])||!int(v.runId,1,MAX_RUN)||!type(v.missionId)||!targetValid(v.missionId,v.target,projects,posters)||!timestamp(v.startedAt)||!['running','paused'].includes(v.status))return false;
 const b=v.baseline;
 if(v.missionId==='race')return b===null;
 if(v.missionId==='delivery')return int(b);
 if(v.missionId==='poster')return int(b,0,v.target.length-1);
 if(v.missionId==='career')return int(b,0,CAREER_CHAPTERS.length-1);
 return b===false;
}
// Strict validation; no migration/overwrite on malformed or future schema.
// Optional host catalogs reject unknown project/poster IDs as well as malformed
// IDs. The save manager supplies the real catalogs already used by the game.
export function validateMissionFoundation(v,{projectIds=null,posterIds=null}={}){
 try{
  const projects=setOf(projectIds),posters=setOf(posterIds);
  if(!exact(v,['version','nextRun','active','lastResult','completed','ledger','wallet','wanted'])||v.version!==MISSION_FOUNDATION_VERSION||!int(v.nextRun,1,MAX_RUN)||!exact(v.wallet,['enabled'])||typeof v.wallet.enabled!=='boolean'||!exact(v.wanted,['enabled','level'])||typeof v.wanted.enabled!=='boolean'||!int(v.wanted.level,0,3)||(!v.wanted.enabled&&v.wanted.level!==0))return null;
  if(v.active!==null&&(!validActive(v.active,projects,posters)||v.active.runId!==v.nextRun-1))return null;
  if(v.lastResult!==null&&(!validResult(v.lastResult,projects,posters)||v.lastResult.runId>=v.nextRun))return null;
  if(v.active&&v.lastResult&&v.lastResult.runId>=v.active.runId)return null;
  if(!Array.isArray(v.completed)||v.completed.length>MAX_HISTORY||!Array.isArray(v.ledger)||v.ledger.length>MAX_LEDGER)return null;
  const history=new Map();let previous=0;
  for(const r of v.completed){if(!validResult(r,projects,posters)||r.status!=='completed'||r.runId<=previous||r.runId>=v.nextRun||r.runId===v.active?.runId)return null;history.set(r.runId,r);previous=r.runId;}
  if(previous&&(!v.lastResult||v.lastResult.runId<previous))return null;
  if(v.lastResult?.status==='completed'&&!sameResult(history.get(v.lastResult.runId),v.lastResult)||v.lastResult?.status==='failed'&&history.has(v.lastResult.runId))return null;
  previous=0;let amount=0;
  for(const row of v.ledger){
   if(!exact(row,['id','runId','missionId','amount','reason','at'])||!int(row.runId,1,MAX_RUN)||row.runId<=previous||row.runId>=v.nextRun||row.id!=='reward:'+row.runId||!type(row.missionId)||row.amount!==MISSION_WALLET_REWARDS[row.missionId]||row.reason!=='mission-complete'||!timestamp(row.at)||row.runId===v.active?.runId)return null;
   const h=history.get(row.runId);if(h&&(h.missionId!==row.missionId||h.finishedAt!==row.at))return null;
   // Older history may be pruned, but never fabricate ledger entries within
   // the retained completion window or for a recorded failed attempt.
   if((!h&&(v.completed.length<MAX_HISTORY||row.runId>=(v.completed[0]?.runId??Infinity)))||(v.lastResult?.runId===row.runId&&v.lastResult.status==='failed'))return null;
   previous=row.runId;amount+=row.amount;
  }
  if(!int(amount,0,MAX_LEDGER*Math.max(...Object.values(MISSION_WALLET_REWARDS))))return null;
  const encoded=JSON.stringify(v);return encoded.length<=60_000?JSON.parse(encoded):null;
 }catch{return null}
}
const time=(clock)=>{const t=clock();if(!timestamp(t))throw Error('Invalid mission clock');return t;};
function portfolioSet(projectIds){return setOf(projectIds)||new Set();}
function posterSet(posterIds){return setOf(posterIds)||new Set();}

export function createMissionFoundation({state=defaultMissionFoundation(),projectIds=[],posterIds=[],clock=Date.now,allowWallet=false,allowWanted=false}={}){
 const projects=portfolioSet(projectIds),posters=posterSet(posterIds),opts={projectIds:projects,posterIds:posters};
 let data=validateMissionFoundation(state,opts);
 if(!data)throw Error('Invalid mission foundation; preserve the existing save');
 let bound=null;
 function snap(){return copy(data)}
 function outcome(code,extra={}){return{ok:false,reason:code,...extra,state:snap()}}
 function result(status,reason=null){
  const a=data.active,r={runId:a.runId,missionId:a.missionId,target:copy(a.target),status,startedAt:a.startedAt,finishedAt:Math.max(a.startedAt,time(clock)),reason};
  data.active=null;bound=null;data.lastResult=r;if(status==='completed'){data.completed.push(copy(r));if(data.completed.length>MAX_HISTORY)data.completed.shift()}return r;
 }
 // On load, transient runtime objects are gone. Never resume an incomplete
 // attempt silently, grant offline income, or activate fictional wanted mode.
 if(data.active)result('failed','interrupted');
 data.wallet.enabled=false;data.wanted={enabled:false,level:0};
 function prepare(kind,{progress={},race,delivery,target}={}){
  if(!type(kind)||!plain(progress))return null;
  if(kind==='race'){
   if(!plain(race)||race.done!==false||race.index!==0||!Number.isFinite(race.start)||race.start<0||race.seconds!==null)return null;
   return{target:null,baseline:null,evidence:race};
  }
  if(kind==='delivery'){
   const destination=delivery?.target?.id,project=delivery?.item?.id,descriptor={district:destination,project};
   if(!plain(delivery)||delivery.done!==false||!targetValid(kind,descriptor,projects,posters))return null;
   return{target:descriptor,baseline:count(progress.deliveries),evidence:delivery};
  }
  if(kind==='poster'){
   // Only the actual makePosters() catalog is eligible; no arbitrary set of
   // fictitious poster targets. The host supplies that catalog on creation.
   if(!posters.size||posters.size>10)return null;
   const ids=[...posters],seen=new Set(Array.isArray(progress.posters)?progress.posters:[]),baseline=ids.filter(x=>seen.has(x)).length;
   return baseline<ids.length?{target:ids,baseline,evidence:null}:null;
  }
  if(kind==='career'){
   const current=careerState(progress);if(!current.active||current.completed.length>=CAREER_CHAPTERS.length)return null;
   return{target:null,baseline:current.completed.length,evidence:null};
  }
  if(!known(target,projects)||Array.isArray(progress.reviewed)&&progress.reviewed.includes(target))return null;
  return{target,baseline:false,evidence:null};
 }
 function begin(kind,prepared){
  if(data.nextRun>=MAX_RUN)return outcome('run-id-limit');
  const startedAt=time(clock),runId=data.nextRun++;
  data.active={runId,missionId:kind,target:copy(prepared.target),status:'running',startedAt,baseline:prepared.baseline};bound=prepared.evidence;
  return{ok:true,runId,state:snap()};
 }
 function start(kind,args={}){
  if(data.active)return outcome('mission-active');
  const p=prepare(kind,args);return p?begin(kind,p):outcome('invalid-or-already-complete');
 }
 function matches(runId){return int(runId,1,MAX_RUN)&&data.active?.runId===runId}
 function proof(a,{progress={},race,delivery}={}){
  if(!plain(progress))return false;
  if(a.missionId==='race')return race===bound&&race?.done===true&&race.index===RINGS.length&&Number.isFinite(race.seconds)&&race.seconds>0&&Number.isFinite(progress.bestRace)&&progress.bestRace>0&&progress.bestRace<=race.seconds;
  if(a.missionId==='delivery')return delivery===bound&&delivery?.done===true&&delivery.target?.id===a.target.district&&delivery.item?.id===a.target.project&&int(progress.deliveries)&&progress.deliveries===a.baseline+1;
  if(a.missionId==='poster'){const seen=new Set(Array.isArray(progress.posters)?progress.posters:[]);return a.target.every(id=>seen.has(id));}
  if(a.missionId==='career'){const c=careerState(progress);return !c.active&&c.completed.length===CAREER_CHAPTERS.length;}
  return Array.isArray(progress.reviewed)&&progress.reviewed.includes(a.target);
 }
 function complete(runId,args={}){
  if(!matches(runId)){
   if(data.completed.some(x=>x.runId===runId))return{ok:true,duplicate:true,walletAward:0,state:snap()};
   return outcome('stale-mission');
  }
  if(data.active.status!=='running')return outcome('mission-paused');
  if(!proof(data.active,args))return outcome('objective-not-proven');
  const r=result('completed');let walletAward=0,walletStatus='off';
  if(data.wallet.enabled&&allowWallet){
   if(data.ledger.length>=MAX_LEDGER)walletStatus='ledger-full';
   else{walletAward=MISSION_WALLET_REWARDS[r.missionId];data.ledger.push({id:'reward:'+r.runId,runId:r.runId,missionId:r.missionId,amount:walletAward,reason:'mission-complete',at:r.finishedAt});walletStatus='credited'}
  }
  return{ok:true,duplicate:false,walletAward,walletStatus,state:snap()};
 }
 function fail(runId,reason='failed'){
  if(!matches(runId))return outcome('stale-mission');
  if(!FAIL_REASONS.has(reason))return outcome('invalid-failure-reason');
  result('failed',reason);return{ok:true,state:snap()};
 }
 function restart(runId,args={}){
  if(!matches(runId))return outcome('stale-mission');
  const kind=data.active.missionId,p=prepare(kind,args);
  if(!p||!targetEqual(p.target,data.active.target)||p.evidence&&p.evidence===bound||data.nextRun>=MAX_RUN)return outcome('fresh-mission-required');
  result('failed','restarted');return begin(kind,p);
 }
 function pause(runId){if(!matches(runId))return outcome('stale-mission');data.active.status='paused';return{ok:true,state:snap()}}
 function resume(runId){if(!matches(runId))return outcome('stale-mission');data.active.status='running';return{ok:true,state:snap()}}
 // Future optional fictional modes must be both phase-authorized by the
 // host AND explicitly selected by the player. There is no gameplay here.
 function enableWallet(enabled,{fictionalConsent=false}={}){
  if(typeof enabled!=='boolean'||enabled&&(!allowWallet||fictionalConsent!==true))return outcome('fictional-wallet-disabled');
  data.wallet.enabled=enabled;return{ok:true,state:snap()};
 }
 function enableWanted(enabled,{fictionalConsent=false}={}){
  if(typeof enabled!=='boolean'||enabled&&(!allowWanted||fictionalConsent!==true))return outcome('fictional-wanted-disabled');
  data.wanted={enabled,level:0};return{ok:true,state:snap()};
 }
 function setWantedLevel(level,{source}={}){
  if(!allowWanted||!data.wanted.enabled||source!=='fictional-arcade'||!int(level,0,3))return outcome('fictional-wanted-disabled');
  data.wanted.level=level;return{ok:true,state:snap()};
 }
 function resetSession(reason='reset'){
  if(data.active)result('failed',FAIL_REASONS.has(reason)?reason:'reset');data.wallet.enabled=false;data.wanted={enabled:false,level:0};return snap();
 }
 function resetProgress(phrase){
  if(phrase!==FOUNDATION_RESET_PHRASE)return outcome('confirmation-required');
  // Retain the monotonic attempt serial so stale callbacks from a previous
  // game cannot match a new run after an in-session confirmed reset.
  const nextRun=data.nextRun;data={...defaultMissionFoundation(),nextRun};bound=null;return{ok:true,state:snap()};
 }
 function economy(progress={}){
  const legacy=gameScore(progress);return{legacyAIRPoints:legacy.points,legacyBreakdown:legacy.breakdown,fictionalWallet:{unit:'play tokens',enabled:data.wallet.enabled,balance:data.ledger.reduce((sum,r)=>sum+r.amount,0),entries:data.ledger.length,realMoney:false}};
 }
 return{snapshot:snap,start,complete,fail,restart,pause,resume,enableWallet,enableWanted,setWantedLevel,resetSession,resetProgress,economy};
}
