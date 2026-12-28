// Original, already checked-in portfolio exports; no fetched media or generated substitutes.
import * as T from 'three';
export const CAMPAIGN_PIXELS=Object.freeze({
 'haldirams':[1200,1200],'act-ii':[1200,1200],zydus:[1360,800],khoob:[1122,1402],
 'nat-habit':[1080,1080],everyuth:[1350,760],lloyd:[880,880],havells:[1200,742],
 bestor:[800,800],mutantishere:[1700,956],'28-black':[970,600],newatoms:[1536,1024],
 'haldirams-motion':[640,640],'gan-charger':[1200,1200],studies:[1600,656]
});
export const MOTION_PIXELS=Object.freeze({'haldirams':[640,640],'haldirams-motion':[640,640],bestor:[800,800]});
export function fitMedia(width,height,aspect){
 const a=Number.isFinite(aspect)&&aspect>0?aspect:1,w=Math.min(width,height*a);return {w,h:w/a};
}
export function mediaAspect(id,video=false){const p=(video?MOTION_PIXELS:CAMPAIGN_PIXELS)[id];return p?p[0]/p[1]:1}
export function releaseVideo(video){if(!video)return;try{video.pause();video.removeAttribute('src');video.load()}catch{/* no active decoder */}}
function movieElement(item,makeVideo){
 const video=makeVideo();video.muted=true;video.defaultMuted=true;video.playsInline=true;video.setAttribute('playsinline','');video.setAttribute('muted','');video.preload='none';video.loop=true;video.poster=item.poster||item.image||'';return video;
}
// One explicitly requested, locally decoded motion surface. The real still/poster remains
// visible until a playable frame is decoded; no blank/black replacement on blocked playback.
export function createVideoSurface({item,face,width,height,makeVideo=()=>document.createElement('video'),status=()=>{},present=()=>{}}){
 let active=true,shown=false,failed=false;const video=movieElement(item,makeVideo);const parent=face.parent;let timeout=0,unmount=()=>{};
 const tex=new T.VideoTexture(video);tex.colorSpace=T.SRGBColorSpace;
 const ratio=mediaAspect(item.id,true),box=fitMedia(width,height,ratio);
 const overlay=new T.Group();overlay.name='Original motion '+item.id;overlay.position.copy(face.position);overlay.rotation.copy(face.rotation);
 // Offset along the screen normal: a rotated display must not put the video behind the art.
 overlay.translateZ(.013);overlay.visible=false;
 const backing=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({color:'#15191d',toneMapped:false,fog:false}));
 const screen=new T.Mesh(new T.PlaneGeometry(box.w,box.h),new T.MeshBasicMaterial({map:tex,toneMapped:false,fog:false}));screen.position.z=.006;overlay.add(backing,screen);parent?.add(overlay);
 function timerOff(){clearTimeout(timeout);timeout=0}
 function arm(){if(!timeout){timeout=setTimeout(blocked,15000);timeout.unref?.()}}
 function ready(){if(!active||failed||shown||!video.videoWidth||!video.videoHeight)return;const size=fitMedia(width,height,video.videoWidth/video.videoHeight);screen.scale.set(size.w/box.w,size.h/box.h,1);overlay.visible=true;shown=true;status('First frame ready · '+item.name)}
 function playing(){if(!active||failed)return;ready();timerOff();status('Playing '+item.name)}
 function buffering(){if(!active||failed)return;status('Buffering '+item.name+'…');arm()}
 function paused(){if(!active||failed||!shown)return;timerOff();status('Paused · use video controls to resume')}
 function blocked(){if(!active||failed)return;failed=true;timerOff();overlay.visible=false;shown=false;releaseVideo(video);status(item.name+' · motion unavailable. Retry or view the case study. Original still retained.')}
 // On data-saving browsers loadeddata can be skipped; only a playing event
 // confirms that playback started. Keep the native status honest if it stalls.
 const events={loadeddata:ready,playing,waiting:buffering,stalled:buffering,pause:paused,error:blocked};
 for(const [name,handler] of Object.entries(events))video.addEventListener(name,handler);
 // The native inline video MUST be mounted visibly before src/play in the click handler.
 // A detached/offscreen video texture can remain frozen on mobile Safari.
 unmount=present(video,item)||(()=>{});status('Loading '+item.name+' motion…');
 arm();video.src=item.video;try{Promise.resolve(video.play()).catch(blocked)}catch{blocked()}
 return {video,overlay,get shown(){return shown},dispose(){if(!active)return;active=false;timerOff();for(const [name,handler] of Object.entries(events))video.removeEventListener(name,handler);releaseVideo(video);unmount();tex.dispose();overlay.removeFromParent();backing.geometry.dispose();backing.material.dispose();screen.geometry.dispose();screen.material.dispose()}};
}
// Approaching a campaign only exposes a contextual button. It never starts decoding.
// play() must be called directly from the visitor's trusted click/tap, not RAF.
export function createBillboardMotion({getMounts=()=>[],makeVideo,status=()=>{},present=()=>{},onCandidate=()=>{},radius=48}={}){
 let active=null,candidate=null,last=-Infinity;
 function stop(){active?.dispose();active=null}
 function clear(){stop();if(candidate){candidate=null;onCandidate(null)}last=-Infinity}
 function update(view,allow=true,now=Date.now()){
  if(!allow){clear();return}if(!view||now-last<200)return;last=now;
  const mounted=face=>{for(let o=face;o;o=o.parent)if(o.visible===false)return false;return !!face?.parent};
  const candidates=getMounts().filter(r=>r.item?.video&&mounted(r.face)&&Math.hypot(view.x-r.x,view.z-r.z)<=radius&&(view.x-r.x)*(r.nx||0)+(view.z-r.z)*(r.nz||0)>=-1);
  candidates.sort((a,b)=>Math.hypot(view.x-a.x,view.z-a.z)-Math.hypot(view.x-b.x,view.z-b.z));const next=candidates[0]||null;
  if(next===candidate)return;stop();candidate=next;onCandidate(next?.item||null);
 }
 function play(){if(!candidate)return false;stop();const r=candidate;
   active=createVideoSurface({item:r.item,face:r.face,width:r.w,height:r.h,makeVideo,status,present});return true
 }
 return {play,update,clear,stop,dispose:clear,get candidate(){return candidate?.item||null}};
}
// Landing card playback only after a dedicated click. Stopping or leaving the card
// unloads the source; the poster remains. Native controls are retained for pause/seek.
export function createInlineMotion(item,{on,volume=.3,doc=document,beforePlay=()=>{}}={}){
 const details=doc.createElement('div');details.className='flight-motion';
 const button=doc.createElement('button');button.type='button';button.textContent='Play motion';button.className='flight-motion-play';
 const video=movieElement(item,()=>doc.createElement('video'));video.loop=false;video.controls=false;video.volume=volume;video.setAttribute('aria-label',item.name+' motion work');
 const fallback=doc.createElement('p');fallback.className='flight-motion-fallback';fallback.setAttribute('role','status');fallback.textContent='Original still shown. Play to load the motion clip.';
 details.append(button,video,fallback);
 let active=false,generation=0,timeout=0;
 function stop(){clearTimeout(timeout);generation++;active=false;video.controls=false;if(video.hasAttribute('src'))releaseVideo(video);button.textContent='Play motion';fallback.textContent='Original still shown. Play to load the motion clip.'}
 const listen=on||((target,event,fn)=>target.addEventListener(event,fn));
 function start(){
  if(active)return;beforePlay();const attempt=++generation;active=true;video.controls=true;video.muted=true;button.textContent='Stop motion';fallback.textContent='Loading original motion…';video.src=item.video;
  // iOS can reject an earlier play() after a stop or a second tap. Never let that old
  // promise unload the new clip, switch controls back, or overwrite the current status.
  function unavailable(){if(!active||attempt!==generation)return;stop();fallback.textContent='Motion unavailable; original artwork remains. Retry Play or open the case study.'}
  timeout=setTimeout(unavailable,15000);timeout.unref?.();try{Promise.resolve(video.play()).catch(unavailable)}catch{unavailable()}
 }
 listen(button,'click',()=>active?stop():start());
 // The still itself is a valid tap target; keyboard users have the named Play button.
 listen(video,'click',()=>{if(!active)start()});
 listen(video,'playing',()=>{if(active){clearTimeout(timeout);fallback.textContent='Original portfolio motion; use player controls to pause or seek.'}});
 listen(video,'ended',()=>{if(active){stop();fallback.textContent='Motion finished. Select Play motion to watch again.'}});
 listen(video,'error',()=>{if(active){stop();fallback.textContent='Motion unavailable; original artwork remains. Retry Play or open the case study.'}});
 return {details,video,stop};
}
