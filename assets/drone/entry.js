// The normal portfolio does not load the 3D engine, textures or Web Audio.
import droneArt from './entry-drone.webp';
const entry = document.querySelector('[data-drone-entry]');
const drone = document.querySelector('[data-air-drone]');
const stage = document.querySelector('[data-air-stage]');
if (entry) {
  let loading = false, stop = null, gesture = null;
  const note = document.querySelector('#drone-entry-status');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  function resetDrone() {
    drone?.classList.remove('is-grabbed','is-launching');
    drone?.style.removeProperty('--drag-x');
    drone?.style.removeProperty('--drag-y');
    drone?.style.removeProperty('--drag-tilt');
  }
  function setBusy(value) {
    entry.disabled = value;
    if (drone) drone.disabled = value;
  }
  function showPortal() {
    const rect = drone?.getBoundingClientRect() || entry.getBoundingClientRect();
    const portal = document.createElement('div');
    portal.className = 'air-portal';
    portal.setAttribute('aria-hidden','true');
    portal.style.setProperty('--source-x',rect.left+rect.width/2+'px');
    portal.style.setProperty('--source-y',rect.top+rect.height/2+'px');
    portal.style.setProperty('--source-w',rect.width+'px');
    portal.innerHTML='<div class="portal-core"></div>'+Array.from({length:8},(_,i)=>'<i class="portal-ring" style="--delay:'+(i*.095)+'s"></i>').join('')+Array.from({length:36},(_,i)=>'<i class="portal-streak" style="--angle:'+(i*10)+'deg;--delay:'+(.06+(i%5)*.045)+'s"></i>').join('')+'<img class="portal-drone" src="'+droneArt+'" alt=""><div class="portal-caption"><strong>GURZANT / AIR</strong><span>Entering the creative time portal</span><i></i></div>';
    document.body.append(portal);
    drone?.classList.add('is-launching');
    return portal;
  }
  async function dismissPortal(portal) {
    portal.classList.add('is-leaving');
    await wait(280);
    portal.remove();
  }
  async function launch() {
    if (loading || stop) return;
    if (reduced.matches) {
      note.textContent='Drone mode uses continuous 3D movement. Reduced motion is on. You can explore every project on the normal Work page.';
      resetDrone(); return;
    }
    loading=true; setBusy(true);note.textContent='Entering the creative time portal…';
    // Keep the visual launch visible even if the device lacks WebGL. The fallback remains explicit.
    const portal=showPortal();
    const probe=document.createElement('canvas');let gl;
    try {gl=probe.getContext('webgl2');} catch {}
    if(gl) gl.getExtension('WEBGL_lose_context')?.loseContext();
    document.querySelectorAll('audio').forEach(a=>a.pause());
    const module=gl ? import('./world.js').then(value=>({value}), error=>({error})) : Promise.resolve(null);
    try {
      const [result]=await Promise.all([module,wait(1550)]);
      if (!result) {
        await dismissPortal(portal);
        note.textContent='WebGL 2 is unavailable on this device. All projects remain available on the normal Work page.';
        loading=false; setBusy(false);resetDrone();entry.focus({preventScroll:true});return;
      }
      if(result.error) throw result.error;
      // The real simulator mounts underneath the portal before its final fade.
      const flight=result.value.startDrone({entry,runtime:{campusPrototype:true},onExit:()=>{
        stop=null;loading=false;setBusy(false);note.textContent='';resetDrone();entry.focus({preventScroll:true});
      }}).then(value=>({value}),error=>({error}));
      await dismissPortal(portal);
      const outcome=await flight;if(outcome.error)throw outcome.error;stop=outcome.value;
      loading=false;
      if(stop) note.textContent='';else {setBusy(false);resetDrone();}
    } catch(error) {
      if(portal.isConnected) await dismissPortal(portal);
      loading=false;setBusy(false);stop=null;resetDrone();
      note.textContent='The flight simulator could not load. You can still browse every project below.';
      console.warn('Drone mode unavailable:',error?.message);
    }
  }
  entry.addEventListener('click',launch);
  if(drone && stage) {
    drone.addEventListener('click',launch); // tap or keyboard
    drone.addEventListener('pointerdown',e=>{
      if(loading||stop||!e.isPrimary||e.button!==0||reduced.matches) return;
      const rect=drone.getBoundingClientRect();
      gesture={id:e.pointerId,x:e.clientX,y:e.clientY,rect,moved:false};
      drone.setPointerCapture(e.pointerId);
      drone.classList.add('is-grabbed');
    });
    drone.addEventListener('pointermove',e=>{
      if(!gesture||gesture.id!==e.pointerId) return;
      const x=e.clientX-gesture.x,y=e.clientY-gesture.y;
      if(Math.hypot(x,y)>18) gesture.moved=true;
      const r=gesture.rect;
      drone.style.setProperty('--drag-x',Math.max(8-r.left,Math.min(innerWidth-8-r.right,x))+'px');
      drone.style.setProperty('--drag-y',Math.max(8-r.top,Math.min(innerHeight-8-r.bottom,y))+'px');
      drone.style.setProperty('--drag-tilt',Math.max(-13,Math.min(13,x*.16))+'deg');
    });
    drone.addEventListener('pointerup',e=>{
      if(!gesture||gesture.id!==e.pointerId)return;
      const moved=gesture.moved; gesture=null;
      drone.classList.remove('is-grabbed');
      if(moved) launch(); else resetDrone();
    });
    const cancelGesture=()=>{if(gesture){gesture=null;resetDrone();}};
    drone.addEventListener('pointercancel',cancelGesture);
    drone.addEventListener('lostpointercapture',cancelGesture);
  }
}
