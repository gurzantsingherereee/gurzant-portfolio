// Optional local AIR game layer. All token earnings originate in the validated
// mission foundation; this module never invents income, prices or real claims.
// Collected swatches are a game-only archive, NOT paid access to real portfolio
// content, vehicles, wardrobe or normal stamp-based appearance options.
export const LOCAL_LIFE_VERSION=1;
export const LOCAL_LIFE_SAVE_KEY='lifeeconomy';
const ITEMS=Object.freeze([
 Object.freeze({id:'car-source',name:'Sports car source finish',mode:'car',cost:12,description:'Collect the existing purple / dark source-finish card.'}),
 Object.freeze({id:'bike-source',name:'Roadster source finish',mode:'bike',cost:8,description:'Collect the existing grey / silver / red source-finish card.'}),
 Object.freeze({id:'cycle-source',name:'Bicycle source finish',mode:'cycle',cost:5,description:'Collect the existing orange-frame source-finish card.'}),
]);
const items=new Map(ITEMS.map(item=>[item.id,item]));
const MISSIONS=Object.freeze({race:'Ring race',delivery:'Delivery',poster:'Poster hunt',career:'Career route','case-review':'Project review','street-race':'AIR circuit','wildlife-photo':'Wildlife photo challenge','fictional-arcade':'Fictional token-and-tag'});
const EVENT_TEXT=Object.freeze({
 'mission-start':id=>MISSIONS[id]+' started.',
 'mission-complete':id=>MISSIONS[id]+' completed.',
 'mission-failed':id=>MISSIONS[id]+' ended without a reward.',
 'cosmetic-collected':id=>items.get(id).name+' collected.',
 'rest':()=> 'Rested at the fictional safe house.',
 'photo':()=> 'Wildlife photograph recorded in the game.',
 'arcade-tag':()=> 'Tagged in fictional arcade mode.',
 'arcade-finish':()=> 'Fictional arcade challenge completed.',
});
const integer=(n,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&(Object.getPrototypeOf(v)===Object.prototype||Object.getPrototypeOf(v)===null);
const exact=(v,keys)=>record(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const clone=v=>JSON.parse(JSON.stringify(v));
const maxAt=8_640_000_000_000_000,MAX_RECEIPTS=64,MAX_CHALLENGE=1_000_000_000;
export const CHALLENGE_REWARDS=Object.freeze({'street-race':12,'wildlife-photo':10,'fictional-arcade':5});
const racePlayer=s=>Array.isArray(s?.ranking)?s.ranking.find(r=>r.id==='street-race-player'):null;
const validDeerIds=ids=>Array.isArray(ids)&&ids.length<=3&&new Set(ids).size===ids.length&&ids.every(id=>typeof id==='string'&&/^deer-\d{1,2}-[0-3]$/.test(id));
const validEvidence=(kind,e)=>{
 if(kind==='street-race')return exact(e,['milliseconds','laps'])&&integer(e.milliseconds,1,3_600_000)&&integer(e.laps,1,4);
 if(kind==='fictional-arcade')return exact(e,['difficulty'])&&integer(e.difficulty,1,3);
 if(kind==='wildlife-photo')return exact(e,['ids'])&&validDeerIds(e.ids)&&e.ids.length===3;
 return false;
};
export function collectionCatalog(){return ITEMS.map(item=>({...item}));}
export function defaultLocalLifeEconomy(){return{version:LOCAL_LIFE_VERSION,collections:[],receipts:[],nextChallenge:1};}
export function validateLocalLifeEconomy(data){
 try{
  if(!exact(data,['version','collections','receipts','nextChallenge'])||data.version!==LOCAL_LIFE_VERSION||!Array.isArray(data.collections)||data.collections.length>ITEMS.length||!Array.isArray(data.receipts)||data.receipts.length>MAX_RECEIPTS||!integer(data.nextChallenge,1,MAX_CHALLENGE))return null;
  const seen=new Set();
  for(const row of data.collections){
   if(!exact(row,['id','amount','at'])||typeof row.id!=='string'||!items.has(row.id)||seen.has(row.id)||row.amount!==-items.get(row.id).cost||!integer(row.at,0,maxAt))return null;
   seen.add(row.id);
  }
  let last=0,wildlife=false;
  for(const row of data.receipts){
   if(!exact(row,['id','runId','kind','amount','at','evidence'])||!integer(row.runId,1,MAX_CHALLENGE)||row.runId<=last||row.runId>=data.nextChallenge||row.id!=='challenge:'+row.runId||!Object.hasOwn(CHALLENGE_REWARDS,row.kind)||row.amount!==CHALLENGE_REWARDS[row.kind]||!integer(row.at,0,maxAt)||!validEvidence(row.kind,row.evidence))return null;
   if(row.kind==='wildlife-photo'){if(wildlife)return null;wildlife=true;}last=row.runId;
  }
  return clone(data);
 }catch{return null}
}
export const localLifeExtension=v=>v===undefined?defaultLocalLifeEconomy():validateLocalLifeEconomy(v);
const spentOf=data=>data.collections.reduce((total,row)=>total-row.amount,0);
const roundStamina=n=>Math.round(n);
export function createLocalLifeEconomy({state=defaultLocalLifeEconomy(),missionManager,clock=Date.now,canRest=()=>false}={}){
 let data=validateLocalLifeEconomy(state);if(!data)throw new Error('Unsupported local game collection state');
 if(typeof missionManager?.economy!=='function'||typeof missionManager?.enableWallet!=='function'||typeof missionManager?.snapshot!=='function')throw new Error('Existing mission foundation required');
 let enabled=false,stamina=100,sprintReady=true,sequence=0,feed=[],seen=new Set(),challenge=null;
 // Session events deliberately have no arbitrary message input. All labels
 // come from our own enumerated fictional activity names, never real news.
 function recordEvent(kind,{id=null,runId=null}={}){
  if(!Object.hasOwn(EVENT_TEXT,kind))return false;
  if(kind.startsWith('mission-')&&(!Object.hasOwn(MISSIONS,id)||!integer(runId,1,1_000_000_000)))return false;
  if(kind==='cosmetic-collected'&&!items.has(id))return false;
  if(runId!==null&&!integer(runId,1,1_000_000_000))return false;
  const key=runId!==null?kind+':'+(id||'')+':'+runId:kind==='cosmetic-collected'?kind+':'+id:kind==='rest'?null:null;
  if(key&&seen.has(key))return false;
  if(key){seen.add(key);if(seen.size>64)seen.delete(seen.values().next().value)}
  feed.push({sequence:++sequence,text:EVENT_TEXT[kind](id),kind});if(feed.length>12)feed.shift();
  return true;
 }
 function wallet(){
  const result=missionManager.economy().fictionalWallet;
  const legacy=result?.balance,earned=integer(legacy)?legacy+data.receipts.reduce((n,row)=>n+row.amount,0):null;const spent=spentOf(data),valid=integer(earned)&&earned>=spent;
  return{enabled:enabled&&result?.enabled===true&&valid,available:valid,earned:integer(earned)?earned:null,spent,balance:valid?earned-spent:null};
 }
 function setEnabled(value,{fictionalConsent=false}={}){
  if(typeof value!=='boolean'||value&&(fictionalConsent!==true||!wallet().available))return{ok:false,reason:'optional-game-life-unavailable'};
  const result=missionManager.enableWallet(value,{fictionalConsent});if(!result?.ok)return{ok:false,reason:result?.reason||'fictional-wallet-disabled'};
  enabled=value;if(!enabled)challenge=null;return{ok:true,enabled};
 }
 function collect(id){
  const item=items.get(id);if(!item)return{ok:false,reason:'unknown-item'};
  const old=data.collections.find(row=>row.id===id);if(old)return{ok:true,duplicate:true,amount:0};
  const w=wallet();if(!w.enabled)return{ok:false,reason:'fictional-wallet-disabled'};
  if(w.balance<item.cost)return{ok:false,reason:'not-enough-play-tokens'};
  const at=clock();if(!integer(at,0,maxAt))return{ok:false,reason:'invalid-game-clock'};
  data.collections.push({id,amount:-item.cost,at});recordEvent('cosmetic-collected',{id});
  return{ok:true,duplicate:false,amount:-item.cost};
 }
 // A token receipt must bind to a live controller while it is genuinely active.
 // The returned ticket is an unforgeable object identity within this session.
 // Only the host provides a snapshot reader for the already-running game.
 function beginChallenge(kind,readSnapshot){
  if(!Object.hasOwn(CHALLENGE_REWARDS,kind)||typeof readSnapshot!=='function'||!wallet().enabled)return{ok:false,reason:'fictional-wallet-disabled'};
  if(challenge)return{ok:false,reason:'challenge-active'};
  if(data.receipts.length>=MAX_RECEIPTS||data.nextChallenge>=MAX_CHALLENGE)return{ok:false,reason:'receipt-limit'};
  if(kind==='wildlife-photo'&&data.receipts.some(row=>row.kind===kind))return{ok:false,reason:'journal-already-rewarded'};
  let initial=null;try{initial=readSnapshot()}catch{return{ok:false,reason:'invalid-live-challenge'}}
  const player=racePlayer(initial);let proof=null;
  if(kind==='street-race'&&initial?.phase==='countdown'&&initial.failure===null&&integer(initial.laps,1,4)&&player?.finishTime===null&&player.lap===0)proof={laps:initial.laps};
  if(kind==='fictional-arcade'&&initial?.phase==='active'&&initial.outcome===null&&integer(initial.wantedLevel,1,3)&&Number.isFinite(initial.remainingSeconds)&&initial.remainingSeconds>0)proof={difficulty:initial.wantedLevel};
  if(kind==='wildlife-photo'&&initial?.active===true&&initial.complete===false&&initial.total===3&&validDeerIds(initial.ids)&&initial.recorded===initial.ids.length&&initial.recorded<3)proof={ids:[...initial.ids]};
  if(!proof)return{ok:false,reason:'invalid-live-challenge'};
  const ticket=Object.freeze({id:data.nextChallenge++,kind});challenge={ticket,readSnapshot,proof};return{ok:true,ticket};
 }
 function cancelChallenge(ticket){
  if(!challenge||ticket!==challenge.ticket)return false;
  challenge=null;return true;
 }
 function completeChallenge(ticket,{result=null}={}){
  if(!challenge||ticket!==challenge.ticket)return{ok:false,reason:'stale-challenge'};
  if(!wallet().enabled)return{ok:false,reason:'fictional-wallet-disabled'};
  const a=challenge,kind=ticket.kind;let observed=null;try{observed=a.readSnapshot()}catch{return{ok:false,reason:'invalid-live-challenge'}}
  let evidence=null;
  if(kind==='street-race'){
   const player=racePlayer(observed),milliseconds=Math.round(player?.finishTime*1000);
   if(observed?.phase==='finished'&&observed.failure===null&&observed.laps===a.proof.laps&&player?.lap===observed.laps&&integer(milliseconds,1,3_600_000)&&Array.isArray(observed.finishOrder)&&observed.finishOrder.includes('street-race-player'))evidence={milliseconds,laps:observed.laps};
  }
  if(kind==='fictional-arcade'&&observed?.phase==='complete'&&observed.outcome==='escape'&&observed.wantedLevel===0&&observed.remainingSeconds===0)evidence={difficulty:a.proof.difficulty};
  if(kind==='wildlife-photo'&&observed?.complete===true&&observed.total===3&&observed.recorded===3&&validDeerIds(observed.ids)&&observed.ids.length===3&&a.proof.ids.every(id=>observed.ids.includes(id))&&result?.ok===true&&result.complete===true&&result.recorded===3&&result.total===3&&!data.receipts.some(row=>row.kind===kind))evidence={ids:[...observed.ids]};
  if(!evidence||!validEvidence(kind,evidence))return{ok:false,reason:'objective-not-proven'};
  const at=clock();if(!integer(at,0,maxAt))return{ok:false,reason:'invalid-game-clock'};
  if(data.receipts.length>=MAX_RECEIPTS)return{ok:false,reason:'receipt-limit'};
  const amount=CHALLENGE_REWARDS[kind];data.receipts.push({id:'challenge:'+ticket.id,runId:ticket.id,kind,amount,at,evidence});challenge=null;
  return{ok:true,amount,receiptId:'challenge:'+ticket.id};
 }
 function tick(dt,{mode,active,moving,sprinting}={}){
  if(!enabled||active!==true||mode!=='walk'||!Number.isFinite(dt)||dt<=0)return roundStamina(stamina);
  // Simulation time only (no tab-away/offline drain or reward). Ordinary walk
  // and idle always remain possible, even at 0. Sprint readiness uses hysteresis.
  const seconds=Math.min(.13,dt);
  if(sprinting===true&&moving===true&&sprintReady){stamina=Math.max(0,stamina-7.5*seconds);if(stamina<=0)sprintReady=false;}
  else{stamina=Math.min(100,stamina+(moving===true?3:7)*seconds);if(stamina>=12)sprintReady=true;}
  return roundStamina(stamina);
 }
 function canSprint(){return !enabled||sprintReady}
 function rest(){
  if(!enabled||canRest()!==true)return{ok:false,reason:'verified-safe-house-required'};
  if(stamina>=100)return{ok:true,duplicate:true};
  stamina=100;sprintReady=true;recordEvent('rest');return{ok:true,duplicate:false};
 }
 function resetSession(){
  missionManager.enableWallet(false);enabled=false;stamina=100;sprintReady=true;feed=[];seen.clear();sequence=0;challenge=null;
 }
 function snapshot(){
  const w=wallet(),rows=missionManager.snapshot().ledger;
  const earnedRows=Array.isArray(rows)?rows.map(row=>({label:(MISSIONS[row.missionId]||'Game mission')+' reward',amount:row.amount,at:row.at})):[];
  const receipts=data.receipts.map(row=>({label:MISSIONS[row.kind]+' reward',amount:row.amount,at:row.at}));
  const purchases=data.collections.map(row=>({label:items.get(row.id).name+' collection',amount:row.amount,at:row.at}));
  return{state:clone(data),enabled,wallet:w,stamina:roundStamina(stamina),canSprint:canSprint(),
   catalog:ITEMS.map(item=>({...item,owned:data.collections.some(row=>row.id===item.id)})),
   ledger:[...earnedRows,...receipts,...purchases].sort((a,b)=>b.at-a.at).slice(0,12),feed:clone(feed).reverse()};
 }
 return{saveState:()=>clone(data),snapshot,setEnabled,collect,tick,canSprint,rest,resetSession,recordEvent,beginChallenge,cancelChallenge,completeChallenge};
}
