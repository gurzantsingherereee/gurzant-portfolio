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
export function createVideoSurface({item,face,width,height,makeVideo=()=>document.createElement('video'),status=()=>{}}){
 let active=true,shown=false,failed=false;const video=movieElement(item,makeVideo);const parent=face.parent;
 const tex=new T.VideoTexture(video);tex.colorSpace=T.SRGBColorSpace;
 const ratio=mediaAspect(item.id,true),box=fitMedia(width,height,ratio);
 const overlay=new T.Group();overlay.name='Original motion '+item.id;overlay.position.copy(face.position);overlay.rotation.copy(face.rotation);
 overlay.position.z+=.013;overlay.visible=false;
 const backing=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({color:'#15191d',toneMapped:false,fog:false}));
 const screen=new T.Mesh(new T.PlaneGeometry(box.w,box.h),new T.MeshBasicMaterial({map:tex,toneMapped:false,fog:false}));screen.position.z=.006;overlay.add(backing,screen);parent?.add(overlay);
 function ready(){if(!active||failed)return;const a=video.videoWidth&&video.videoHeight?video.videoWidth/video.videoHeight:ratio;const size=fitMedia(width,height,a);screen.scale.set(size.w/box.w,size.h/box.h,1);overlay.visible=true;shown=true;status('Playing '+item.name)}
 function blocked(){if(!active||failed)return;failed=true;overlay.visible=false;shown=false;status(item.name+' · still artwork (motion unavailable)');releaseVideo(video)}
 video.addEventListener('loadeddata',ready);video.addEventListener('error',blocked);
 status('Loading '+item.name+' motion');video.src=item.video;try{Promise.resolve(video.play()).catch(blocked)}catch{blocked()}
 return {video,overlay,get shown(){return shown},dispose(){if(!active)return;active=false;video.removeEventListener('loadeddata',ready);video.removeEventListener('error',blocked);releaseVideo(video);tex.dispose();overlay.removeFromParent();backing.geometry.dispose();backing.material.dispose();screen.geometry.dispose();screen.material.dispose()}};
}
// Only one video texture at a time, within the active nearby façade. Explicit opt-in is
// separate from HUD launch; leaving the district/inactive view immediately releases decoder.
export function createBillboardMotion({getMounts=()=>[],makeVideo,status=()=>{},radius=48}={}){
 let enabled=false,active=null,selected=null,failed=new Set(),last=0;
 function clear(){active?.dispose();active=null;selected=null}
 function setEnabled(v){enabled=!!v;if(!enabled){clear();failed.clear();status('Motion billboards: Off')}else status('Motion billboards: On · approach a motion campaign')}
 function update(view,allow=true,now=Date.now()){
  if(!enabled||!allow){clear();return}if(!view||now-last<200)return;last=now;
  let candidates=getMounts().filter(r=>r.item?.video&&r.face?.parent&&!failed.has(r.id)&&Math.hypot(view.x-r.x,view.z-r.z)<=radius&&(view.x-r.x)*(r.nx||0)+(view.z-r.z)*(r.nz||0)>=-1);
  candidates.sort((a,b)=>Math.hypot(view.x-a.x,view.z-a.z)-Math.hypot(view.x-b.x,view.z-b.z));const next=candidates[0];
  if(next===selected)return;clear();if(!next){status('Motion billboards: On · approach a motion campaign');return}
  selected=next;active=createVideoSurface({item:next.item,face:next.face,width:next.w,height:next.h,makeVideo,status:msg=>{if(msg.includes('unavailable'))failed.add(next.id);status(msg)}});
 }
 return {setEnabled,update,clear,dispose(){setEnabled(false)},get enabled(){return enabled}};
}
// Landing card playback only after a dedicated click. Closing details or leaving the card
// unloads the source; the poster remains. Native controls are retained for pause/seek.
export function createInlineMotion(item,{on,muted=true,volume=.3,doc=document,beforePlay=()=>{}}={}){
 const details=doc.createElement('details');details.className='flight-motion';
 const summary=doc.createElement('summary');summary.textContent='Watch product motion';
 const button=doc.createElement('button');button.type='button';button.textContent='Play motion';button.className='flight-motion-play';
 const video=movieElement(item,()=>doc.createElement('video'));video.loop=false;video.controls=true;video.volume=volume;video.muted=muted;video.setAttribute('aria-label',item.name+' motion work');
 const fallback=doc.createElement('p');fallback.className='flight-motion-fallback';fallback.setAttribute('role','status');fallback.textContent='Original still shown. Play to load the motion clip.';
 details.append(summary,video,button,fallback);
 let active=false;
 function stop(){active=false;releaseVideo(video);button.textContent='Play motion';fallback.textContent='Original still shown. Play to load the motion clip.'}
 const listen=on||((target,event,fn)=>target.addEventListener(event,fn));
 listen(button,'click',()=>{if(active){stop();return}beforePlay();active=true;button.textContent='Stop motion';fallback.textContent='Loading original motion…';video.src=item.video;try{Promise.resolve(video.play()).catch(()=>{if(active){stop();fallback.textContent='Motion unavailable; original artwork remains. View case study below.'}})}catch{stop();fallback.textContent='Motion unavailable; original artwork remains.'}});
 listen(video,'loadeddata',()=>{if(active)fallback.textContent='Original portfolio motion; use player controls to pause or seek.'});
 listen(video,'error',()=>{if(active){stop();fallback.textContent='Motion unavailable; original artwork remains. View case study below.'}});
 listen(details,'toggle',()=>{if(!details.open)stop()});
 return {details,video,stop};
}
