// Artwork slots are immediately available. Network, decoding and failed images never block launch.
// The same CanvasTexture object is retained as an actual image arrives so existing billboards update in place.
import * as T from 'three';
import {districtProjects,projects} from './projects.js';
import {DISTRICTS,distanceToPad} from './flight.js';
import {CAMPAIGN_PIXELS} from './campaign-media.js';
const SIZE=512;
function canvas(w=SIZE,h=SIZE){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function placeholder(c,name,status='Artwork loading'){const x=c.getContext('2d');x.fillStyle='#24333c';x.fillRect(0,0,c.width,c.height);x.fillStyle='#ff915e';x.font='bold 16px sans-serif';x.textAlign='center';x.fillText('GURZANT / AIR',c.width/2,55);x.fillStyle='#f0e4cc';x.font='bold 28px sans-serif';x.fillText(name,c.width/2,c.height/2,c.width-40);x.font='16px sans-serif';x.fillText(status,c.width/2,c.height/2+41,c.width-40)}
export function proceduralLogo(){
 const c=canvas(193,184),x=c.getContext('2d');
 const draw=(points,fill)=>{x.beginPath();points.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.closePath();x.fillStyle=fill;x.fill()};
 draw([[59,12],[132,12],[170,50],[133,50],[121,38],[70,38],[38,70],[38,113],[70,145],[116,145],[90,172],[59,172],[12,125],[12,58]],'#F4F1EA');
 draw([[102,73],[181,73],[181,130],[139,172],[102,172],[154,120],[154,100],[102,100]],'#FF5B26');
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}
export function createArtworkStream({limit=2,onStatus=()=>{},radius=300,size=SIZE}={}){
 size=Math.max(256,Math.min(SIZE,Math.round(size)||SIZE));radius=Math.max(70,Math.min(300,+radius||300));
 const textures=new Map(),slots=new Map(),queue=[],active=new Map();let disposed=false,started=false,ready=0,lastReady=-1,lastPending=-1;
 for(const project of projects.filter(p=>p.image)){const pix=CAMPAIGN_PIXELS[project.id]||[size,size],scale=Math.min(size/pix[0],size/pix[1]);const c=canvas(Math.round(pix[0]*scale),Math.round(pix[1]*scale));placeholder(c,project.name);const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;texture.userData.campaignReady=false;textures.set(project.id,texture);slots.set(project.id,{project,c,texture,state:'idle',attempts:0})}
 function publish(){const pending=active.size+queue.length;if(ready===lastReady&&pending===lastPending)return;lastReady=ready;lastPending=pending;onStatus({ready,total:slots.size,pending})}
 function finish(id,ok,image){const s=slots.get(id),a=active.get(id);if(!a)return;clearTimeout(a.timer);a.img.onload=a.img.onerror=null;active.delete(id);
  if(disposed)return;
  if(ok&&image.naturalWidth>0&&image.naturalHeight>0){const ctx=s.c.getContext('2d'),ratio=Math.min(s.c.width/image.naturalWidth,s.c.height/image.naturalHeight),w=image.naturalWidth*ratio,h=image.naturalHeight*ratio;ctx.fillStyle='#26313a';ctx.fillRect(0,0,s.c.width,s.c.height);ctx.drawImage(image,(s.c.width-w)/2,(s.c.height-h)/2,w,h);s.state='ready';ready++}else{placeholder(s.c,s.project.name,'Artwork unavailable · visit case study');s.state='failed'}
  s.texture.userData.campaignReady=s.state==='ready';s.texture.needsUpdate=true;publish();pump();
 }
 function pump(){if(disposed||!started)return;while(active.size<limit&&queue.length){const id=queue.shift(),s=slots.get(id);if(!s||s.state!=='queued')continue;s.state='loading';s.attempts++;const img=new Image();img.decoding='async';const timer=setTimeout(()=>{finish(id,false,img);img.src=''},9000);active.set(id,{img,timer});img.onload=()=>finish(id,true,img);img.onerror=()=>finish(id,false,img);img.src=s.project.image}publish()}
 function prioritize(ids,{front=false}={}){
  if(disposed)return;const urgent=[];
  for(const id of new Set(ids)){const s=slots.get(id);if(!s||s.state==='ready'||s.state==='loading'||s.attempts>1)continue;
   if(s.state!=='queued'){s.state='queued';queue.push(id)}
   if(front)urgent.push(id);
  }
  // Bring actually nearby mounted work ahead of distant pending requests, but
  // never interrupt a decode or exceed the existing 1/2 decoder budget.
  if(urgent.length){const chosen=new Set(urgent),tail=queue.filter(id=>!chosen.has(id));queue.splice(0,queue.length,...urgent,...tail)}
  pump()
 }
 function near(position,target){const ids=DISTRICTS.filter(d=>distanceToPad(position,d)<radius||d.id===target?.id).sort((a,b)=>distanceToPad(position,a)-distanceToPad(position,b)).flatMap(d=>(districtProjects[d.id]||[]).map(p=>p.id));prioritize(ids)}
 return{textures,logo:proceduralLogo(),start(){started=true;pump()},near,prioritize,status(){return [...slots.values()].map(s=>({id:s.project.id,state:s.state}))},dispose(){disposed=true;for(const a of active.values()){clearTimeout(a.timer);a.img.onload=a.img.onerror=null;a.img.src=''}active.clear();queue.length=0;slots.forEach(s=>s.texture.dispose());}}
}


// Optional next-phase site only. Use its actual surveyed location and artwork
// definitions; no requests are added to the portable normal city at launch.
export function prioritizeCampusArt(stream,position,campus,campusSite){
 const site=campusSite?.site;if(!stream||!campus?.entrances?.length||!site||!Number.isFinite(site.x)||!Number.isFinite(site.z)||distanceToPad(position,site)>85)return false;
 stream.prioritize([...new Set(campus.entrances.map(e=>e.art).filter(id=>stream.textures.has(id)))],{front:true});
 return true;
}
