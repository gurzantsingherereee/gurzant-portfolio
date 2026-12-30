// Scenic AIR train views follow the real scheduled vehicle. The modelled metro
// car body is deliberately opaque, so an eye inside it would render black.
// Use a cab-mounted camera just beyond the original windshield, not an
// invented second train, an independent route, or a hidden teleport.
import {metroSample} from './metro-network.js';
const PAN=Math.PI*22/180;
export const SCENIC_VIEWS=Object.freeze(['left','forward','right']);
const panFor=view=>view==='left'?-PAN:view==='right'?PAN:0;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function poseAtFront({head,forward,look,bodyLength,eyeHeight,view,lookAngle,station}){
 const [dx,dz]=forward,angle=Number.isFinite(lookAngle)?clamp(lookAngle,-PAN,PAN):panFor(view);
 // Actual front-facing cab coordinate is negative local Z. Keep the eye
 // .22m beyond the nose, safely outside the full carriage/door envelope.
 const front=bodyLength*.5+.22,position=[head.x+dx*front,head.y+eyeHeight,head.z+dz*front];
 const m=Math.hypot(look[0],look[1])||1,fx=look[0]/m,fz=look[1]/m,k=Math.cos(angle),j=Math.sin(angle);
 const ax=fx*k-fz*j,az=fz*k+fx*j;
 // A slight natural downward angle exposes street-level views, without
 // horizon jumps or roll. Y is relative to physical track, not absolute sky.
 return {position,target:[position[0]+ax*18,position[1]-.70,position[2]+az*18],fov:60,underground:false,station:!!station};
}
export function scenicMetroPose({track,train,view='forward',lookAngle}={}){
 if(!track?.path||!Number.isFinite(train?.along))return null;
 const direction=track.direction<0?-1:1;
 // city-life.js builds three carriages, spaced precisely 4.05m apart, each
 // aligned to the sampled track tangent. Match the actual leading cab.
 const d=train.along+4.05*direction,head=metroSample(track.path,d),
   before=metroSample(track.path,d-1.5*direction),after=metroSample(track.path,d+1.5*direction);
 return poseAtFront({head,forward:[head.dx*direction,head.dz*direction],
   look:[after.x-before.x,after.z-before.z],bodyLength:4.03,eyeHeight:1.77,view,lookAngle,station:train.open});
}
export function scenicRailPose({train,bodyLength=15,eyeHeight=1.77,view='forward',lookAngle}={}){
 if(!train||![train.x,train.y,train.z,bodyLength,eyeHeight].every(Number.isFinite)||bodyLength<=0||eyeHeight<=0)return null;
 const tangent=train.tangent,dx=Array.isArray(tangent)?tangent[0]:-Math.sin(train.yaw),dz=Array.isArray(tangent)?tangent[2]:-Math.cos(train.yaw),l=Math.hypot(dx,dz);
 if(!Number.isFinite(l)||l<1e-6)return null;
 const f=[dx/l,dz/l];
 return poseAtFront({head:train,forward:f,look:f,bodyLength,eyeHeight,view,lookAngle,station:train.open||train.stationary});
}
// Optional cab-pan control, one DOM overlay and no additional 3D geometry,
// textures, draw calls or framebuffers. The view control stays inside the
// existing metro overlay's lifecycle, so reset/exit removes it with the HUD.
export function createScenicTransitView(container){
 if(!container?.ownerDocument)return null;
 const doc=container.ownerDocument,group=doc.createElement('div');
 container.dataset.scenicTransit='';
 group.className='air-transit-view-controls';
 group.setAttribute('role','group');group.setAttribute('aria-label','Scenic train view');
 const options=[['left','Left'],['forward','Front'],['right','Right']];
 const buttons=[];let view='forward',angle=0,disposed=false;
 function setView(next){if(disposed||!SCENIC_VIEWS.includes(next))return false;view=next;for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.trainView===view));return true}
 for(const [id,label] of options){
  const b=doc.createElement('button');b.type='button';b.dataset.trainView=id;b.textContent=label;b.setAttribute('aria-label',label+' scenic view');b.setAttribute('aria-pressed',String(id===view));b.addEventListener('click',()=>setView(id));group.append(b);buttons.push(b);
 }
 container.append(group);
 return {group,setView,get view(){return view;},step(dt=0){const t=Number.isFinite(dt)?clamp(dt,0,.13):0;angle+=(panFor(view)-angle)*(1-Math.exp(-4.5*t));return angle;},
  reset(){angle=0;setView('forward');},dispose(){if(disposed)return;disposed=true;group.remove();delete container.dataset.scenicTransit;}};
}
