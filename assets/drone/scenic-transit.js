// Scenic AIR train views follow the real scheduled vehicle. The modelled metro
// car body is deliberately opaque, so an eye inside it would render black.
// Use a cab-mounted camera just beyond the original windshield, not an
// invented second train, an independent route, or a hidden teleport.
import {metroSample} from './metro-network.js';
import {protectCinematicEye} from './camera-safety.js';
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
 // The panoramic camera belongs on the genuine leading cab of this
 // coupled train. The cabin camera separately remains in the middle coach.
 const head=train.coaches?.[train.direction<0?0:2]||train,tangent=head.tangent,dx=Array.isArray(tangent)?tangent[0]:-Math.sin(head.yaw),dz=Array.isArray(tangent)?tangent[2]:-Math.cos(head.yaw),l=Math.hypot(dx,dz);
 if(!Number.isFinite(l)||l<1e-6)return null;
 const f=[dx/l,dz/l];
 return poseAtFront({head,forward:f,look:f,bodyLength,eyeHeight,view,lookAngle,station:train.open||train.stationary});
}
// The actual symmetric mountain carriage basis is track-tangent based, not
// reversed by travel direction. Position the seated camera in an unoccupied
// rear window seat; it sees the aisle, people, glass and terrain itself.
export function scenicRailCabinPose({train}={}){
 if(train?.bodyLength!==10||![train.x,train.y,train.z,train.dx,train.dz,train.grade].every(Number.isFinite))return null;
 const m=Math.hypot(train.dx,train.grade,train.dz),h=Math.hypot(train.dx,train.dz);if(h<1e-6)return null;
 const f=[train.dx/m,train.grade/m,train.dz/m],r=[-train.dz/h,0,train.dx/h],u=[-f[1]*r[2],f[0]*r[2]-f[2]*r[0],f[1]*r[0]];
 const local=(x,y,z)=>[train.x+f[0]*x+u[0]*y+r[0]*z,train.y+f[1]*x+u[1]*y+r[1]*z,train.z+f[2]*x+u[2]*y+r[2]*z];
 return {position:local(-3.55,2.14,-.30),target:local(2.15,1.94,.35),fov:68,underground:false,station:!!train.dwell};
}
// Open exterior panorama follows the real vehicle's physical centre and
// forward tangent. A conservative padded eye is lifted out of terrain and
// authored solids; no additional camera, render pass or animated model.
export function scenicExteriorPose({train,front,floorAt=null,boxesNear=()=>[]}={}){
 if(!train||!front||![train.x,train.y,train.z,...front.position,...front.target].every(Number.isFinite))return null;
 const dx=front.target[0]-front.position[0],dz=front.target[2]-front.position[2],length=Math.hypot(dx,dz);
 if(length<1e-6)return null;
 const fx=dx/length,fz=dz/length;
 // Oblique rear-quarter shot: clear of the real train's roof/side and
 // close enough to reveal carriage, bridges, landmarks and surrounding city.
 const position=[train.x-fx*9-fz*11,train.y+6.8,train.z-fz*9+fx*11];
 const solid=boxesNear(position)||[],safe=protectCinematicEye(position,solid,floorAt);
 return {position:safe,target:[train.x+fx*13,train.y+1.8,train.z+fz*13],
  fov:72,underground:false,station:!!front.station};
}
// Optional cab-pan control, one DOM overlay and no additional 3D geometry,
// textures, draw calls or framebuffers. The view control stays inside the
// existing metro overlay's lifecycle, so reset/exit removes it with the HUD.
export function createScenicTransitView(container,{cabin=false,outside=false}={}){
 if(!container?.ownerDocument)return null;
 const doc=container.ownerDocument,group=doc.createElement('div');
 container.dataset.scenicTransit='';
 group.className='air-transit-view-controls';
 group.setAttribute('role','group');group.setAttribute('aria-label','Scenic train view');
 const options=[['left','Left'],['forward','Front'],['right','Right']];
 if(cabin)options.push(['cabin','Cabin']);
 if(outside)options.push(['outside','Outside']);
 const buttons=[];let view='forward',angle=0,disposed=false;
 function setView(next){if(disposed||!options.some(([id])=>id===next))return false;view=next;if(view==='cabin')container.dataset.cabinView='';else delete container.dataset.cabinView;if(view==='outside')container.dataset.outsideView='';else delete container.dataset.outsideView;for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.trainView===view));return true}
 for(const [id,label] of options){
  const b=doc.createElement('button');b.type='button';b.dataset.trainView=id;b.textContent=label;b.setAttribute('aria-label',label+' scenic view');b.setAttribute('aria-pressed',String(id===view));b.addEventListener('click',()=>setView(id));group.append(b);buttons.push(b);
 }
 (container.querySelector('.metro-frame')||container).append(group);
 return {group,setView,get view(){return view;},step(dt=0){const t=Number.isFinite(dt)?clamp(dt,0,.13):0;angle+=(panFor(view)-angle)*(1-Math.exp(-4.5*t));return angle;},
  reset(){angle=0;setView('forward');},dispose(){if(disposed)return;disposed=true;group.remove();delete container.dataset.scenicTransit;delete container.dataset.cabinView;delete container.dataset.outsideView;}};
}
