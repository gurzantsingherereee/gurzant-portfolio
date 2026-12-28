import {DISTRICTS,CONTACT,distanceToPad} from './flight.js';
export const SAVE_KEY='gurzant-air-v2';
const blank=()=>({stamps:[],bestRace:null,deliveries:0,posters:[],photos:0,bestDance:0,observations:{},colour:'original',trail:false,secrets:[],reviewed:[],gallery:[],mission:null,radio:'off'});
export function readProgress(storage){try{const x=JSON.parse(storage.getItem(SAVE_KEY)||'null');return {...blank(),...(x&&typeof x==='object'?x:{}),stamps:Array.isArray(x?.stamps)?x.stamps:[],posters:Array.isArray(x?.posters)?x.posters:[],secrets:Array.isArray(x?.secrets)?x.secrets:[],reviewed:Array.isArray(x?.reviewed)?x.reviewed:[],gallery:Array.isArray(x?.gallery)?x.gallery:[]}}catch{return blank()}}
export function saveProgress(storage,p){try{storage.setItem(SAVE_KEY,JSON.stringify(p));return true}catch{return false}}
export function stamp(progress,id){if(!progress.stamps.includes(id))progress.stamps.push(id);return progress.stamps.length}
export const rewards=p=>({colours:p.stamps.length>=3,trail:p.stamps.length>=5,fireworks:p.stamps.length>=7});
// Existing route, surveyed over the rebuilt central roofs. The maximum physical
// obstacle inside the flight tube is 13.225 m; even the lowest ring rim now
// clears it. Start at course altitude, not inside a neighbourhood spawn.
export const RACE_START=Object.freeze({x:0,z:-9,y:19.45});
export const RINGS=Array.from({length:8},(_,i)=>({x:Math.sin(i*.65)*3.5,z:-26-i*10,y:18.7+i%3*.75}));
export const nearRing=(s,p)=>Math.hypot(s.x-p.x,s.y-p.y,s.z-p.z)<4.1;
export function raceStep(race,s,now,progress){if(!race||race.done)return race;const target=RINGS[race.index];if(target&&nearRing(s,target)){race.index++;if(race.index===RINGS.length){race.done=true;race.seconds=Math.max(.01,(now-race.start)/1000);if(progress.bestRace===null||race.seconds<progress.bestRace)progress.bestRace=race.seconds}}return race}
export const startRace=now=>({start:now,index:0,done:false,seconds:null});
export function makePosters(groups){const out=[],seen=new Set();for(const d of DISTRICTS)for(const item of groups[d.id]||[]){if(item.image&&!seen.has(item.id)&&out.length<10){seen.add(item.id);out.push({id:item.id,name:item.name,zone:d.id})}}return out}
export function photograph(progress,posters,capturedId){progress.photos++;const target=posters.find(p=>p.id===capturedId&&!progress.posters.includes(p.id));if(target)progress.posters.push(target.id);return target||null}
export function deliveryStep(delivery,s,progress){if(delivery&&!delivery.done&&distanceToPad(s,delivery.target)<6){delivery.done=true;progress.deliveries++;return true}return false}
export function danceHit(now,start,beat=.48){const t=Math.max(0,(now-start)/1000);const offset=Math.abs(t-Math.round(t/beat)*beat);return offset<=.12?100:offset<=.22?50:0}
export function secretsNear(s,p){const points=[{id:'airport',x:DISTRICTS[4].x-43,z:DISTRICTS[4].z},{id:'mustard',x:DISTRICTS[5].x,z:DISTRICTS[5].z-29},{id:'sunset',x:CONTACT.x,z:CONTACT.z-25}];const hit=points.find(q=>!p.secrets.includes(q.id)&&distanceToPad(s,q)<12);if(hit)p.secrets.push(hit.id);return hit}
