import {DISTRICTS,CONTACT,distanceToPad} from './flight.js';
export const SAVE_KEY='gurzant-air-v2';
const blank=()=>({stamps:[],bestRace:null,deliveries:0,posters:[],photos:0,bestDance:0,observations:{},colour:'original',trail:false,secrets:[],reviewed:[],gallery:[],mission:null,radio:'off'});
export function readProgress(storage){try{const x=JSON.parse(storage.getItem(SAVE_KEY)||'null');return {...blank(),...(x&&typeof x==='object'?x:{}),stamps:Array.isArray(x?.stamps)?x.stamps:[],posters:Array.isArray(x?.posters)?x.posters:[],secrets:Array.isArray(x?.secrets)?x.secrets:[],reviewed:Array.isArray(x?.reviewed)?x.reviewed:[],gallery:Array.isArray(x?.gallery)?x.gallery:[]}}catch{return blank()}}
export function saveProgress(storage,p){try{storage.setItem(SAVE_KEY,JSON.stringify(p));return true}catch{return false}}
export function stamp(progress,id){if(!progress.stamps.includes(id))progress.stamps.push(id);return progress.stamps.length}
export const rewards=p=>({colours:p.stamps.length>=3,trail:p.stamps.length>=5,fireworks:p.stamps.length>=7});
export const RINGS=Array.from({length:8},(_,i)=>({x:Math.sin(i*.65)*3.5,z:-26-i*10,y:8+i%3*1.5}));
export const nearRing=(s,p)=>Math.hypot(s.x-p.x,s.y-p.y,s.z-p.z)<4.1;
export function raceStep(race,s,now,progress){if(!race||race.done)return race;const target=RINGS[race.index];if(target&&nearRing(s,target)){race.index++;if(race.index===RINGS.length){race.done=true;race.seconds=Math.max(.01,(now-race.start)/1000);if(progress.bestRace===null||race.seconds<progress.bestRace)progress.bestRace=race.seconds}}return race}
export const startRace=now=>({start:now,index:0,done:false,seconds:null});
export function makePosters(groups){const out=[];for(const d of DISTRICTS){const items=groups[d.id]||[];for(let i=0;i<items.length&&out.length<10;i++){if(items[i].image)out.push({id:items[i].id,name:items[i].name,x:d.x+(i-(items.length-1)/2)*13,z:d.z-21,zone:d.id})}}return out}
export function photograph(progress,posters,s){progress.photos++;const target=posters.filter(p=>!progress.posters.includes(p.id)&&distanceToPad(s,p)<22).sort((a,b)=>distanceToPad(s,a)-distanceToPad(s,b))[0];if(target)progress.posters.push(target.id);return target||null}
export function deliveryStep(delivery,s,progress){if(delivery&&!delivery.done&&distanceToPad(s,delivery.target)<6){delivery.done=true;progress.deliveries++;return true}return false}
export function danceHit(now,start,beat=.48){const t=Math.max(0,(now-start)/1000);const offset=Math.abs(t-Math.round(t/beat)*beat);return offset<=.12?100:offset<=.22?50:0}
export function secretsNear(s,p){const points=[{id:'airport',x:DISTRICTS[4].x-43,z:DISTRICTS[4].z},{id:'mustard',x:DISTRICTS[5].x,z:DISTRICTS[5].z-29},{id:'sunset',x:CONTACT.x,z:CONTACT.z-25}];const hit=points.find(q=>!p.secrets.includes(q.id)&&distanceToPad(s,q)<12);if(hit)p.secrets.push(hit.id);return hit}
