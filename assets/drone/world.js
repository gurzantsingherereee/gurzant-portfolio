import * as T from 'three';
import { districtProjects, projects } from './projects.js';
import { buildScene } from './scene.js';
import logoUrl from '../identity/category-all-dark.svg';
import wordmark from '../identity/wordmark-reverse.svg';
import launchDrone from './entry-drone.webp';
import { DISTRICTS, CONTACT, LAUNCH, PAD, LIMITS, freshFlight, canLand, advance, clamp, distanceToPad, nearestPad, routeInput, CAMERA_MODES, nextCamera, cameraPose, sweepPose } from './flight.js';
import { createFlightAudio } from './audio.js';
import {ridePose,characters} from './city-life.js';
import {buildInterior,INTERIORS} from './interiors.js';
import './world.css';

const HTML = `
<canvas class="flight-canvas" tabindex="0" aria-label="Drone flight area"></canvas>
<div class="flight-hud" hidden>
 <div class="flight-top"><div class="flight-brand"><img src="${wordmark}" alt="Gurzant Singh"><small>AIR / Coastal city</small></div>
 <div class="flight-tools"><label class="flight-select">Time <select data-time aria-label="Time of day"><option value="sunset">Sunset</option><option value="day">Day</option><option value="night">Night</option></select></label><label class="flight-select">Weather <select data-weather aria-label="Weather"><option value="clear">Clear</option><option value="rain">Rain</option><option value="fog">Fog</option></select></label><button data-mute aria-pressed="false">Mute</button><input data-volume aria-label="Drone sound volume" type="range" min="0" max="1" step=".05" value=".3"><button data-camera title="Press C">Follow</button><label class="flight-select">Graphics <select data-quality><option value="low">Low</option><option value="high">High</option></select></label><button data-map aria-pressed="true">Map</button><button data-photo>Photo</button><button data-talk>Talk</button><button data-metro>Metro</button><button data-reset>Reset</button><button data-exit>Exit</button></div></div>
 <div class="flight-readout"><div><span>Zone</span><b data-zone>Launch pad</b></div><div><span>Height</span><b data-alt>5.0</b></div><div><span data-dest>Distance to Food</span><b data-dist>31</b></div></div>
 <button class="flight-land" data-land hidden>Press Space or tap to land<small data-landing-name></small></button>
 <div class="flight-bottom">
  <div class="flight-map" aria-label="Mini map"><div class="flight-map-head"><span>Districts</span><b data-visited>0/5</b></div><div class="flight-map-plot"><span class="flight-marker"></span></div><select data-district aria-label="Select district"></select><button data-route>Fly to district</button></div>
  <div class="flight-joystick" role="group" aria-label="Touch joystick"><div class="flight-stick"></div><span class="flight-joystick-label">Hold to fly</span></div><div class="flight-height"><button data-up aria-label="Increase height">Rise</button><button data-down aria-label="Decrease height">Lower</button></div>
  <div class="flight-controls"><b>Explore the creative city</b><div>Choose a district on the map to set a route.</div><div><kbd>W A S D</kbd> or arrows · steer</div><div><kbd>Q / E</kbd> or wheel · height</div><div><kbd>Shift</kbd> · boost · <kbd>C</kbd> · camera</div><div>Move mouse over the world · steer</div><div><kbd>Space</kbd> · land / take off · <kbd>Esc</kbd> · exit</div></div>
 </div>
</div>
<div class="flight-loading" role="status" aria-live="polite"><div class="loader-pad"><span class="launch-pad-ring"></span><img src="${launchDrone}" alt=""><i class="loader-rotor"></i><i class="loader-rotor"></i><i class="loader-rotor"></i><i class="loader-rotor"></i><span class="launch-led"></span></div><h2>Preparing for takeoff.</h2><p data-loading>Initializing launch pad and city artwork</p><progress max="18" value="1" aria-label="Flight loading progress"></progress><button class="flight-cancel" data-exit>Return to portfolio</button></div><div class="sweep-label" hidden><span>GURZANT / AIR · CITY SWEEP</span><button data-skip-sweep>Skip intro</button></div><div class="photo-notice" role="status"></div>
<div class="robot-guide" role="status" hidden><b>AIR / Guide</b><p>Welcome to the city! Pick a district on your map and fly there, or visit the Metro for a quicker ride.</p><button data-guide-close>Dismiss</button></div>
<div class="flight-dialog" data-dialog hidden role="dialog" aria-label="City interaction"><h2 data-dialog-title></h2><div data-dialog-content></div><button data-dialog-close>Close</button></div>
<div class="interior-hud" hidden><b data-interior-title></b><button data-room-left>Look left</button><button data-room-right>Look right</button><button data-room-exit>Back to district</button></div>
<div class="metro-window" hidden><div class="metro-frame"><span data-train-status>Metro ride</span><button data-train-arrive>Arrive now</button></div></div>
<section class="flight-panel" aria-labelledby="flight-panel-title" hidden><div class="flight-panel-head"><div><h2 id="flight-panel-title">Food district.</h2><p data-panel-description></p></div><button data-takeoff>Take off <svg class="flight-link-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M6 18 18 6M7 6h11v11"/></svg></button></div><div class="flight-projects"></div></section>
<div class="flight-error" role="alert" hidden><h2>Flight unavailable.</h2><p data-error></p><button data-exit>Return to portfolio</button></div>`;

export async function startDrone({entry,onExit}) {
  const overlay=document.createElement('div');
  overlay.className='drone-interface';overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label','Drone mode · Creative coastal city');overlay.innerHTML=HTML;
  document.body.append(overlay);
  const q=s=>overlay.querySelector(s), qa=s=>Array.from(overlay.querySelectorAll(s));
  const controller=new AbortController(), signal=controller.signal;
  const on=(target,event,fn,options={})=>target.addEventListener(event,fn,{...options,signal});
  const oldOverflow=document.body.style.overflow; document.body.style.overflow='hidden';
  const priorInert=[...document.body.children].filter(n=>n!==overlay).map(n=>[n,n.inert]);priorInert.forEach(([n])=>n.inert=true);
  // Existing page videos and music stay quiet under the simulator.
  document.querySelectorAll('audio, video').forEach(m=>m.pause());
  let disposed=false,renderer,model,raf=0,loading=true, phase='loading', visited=new Set(), muted=false, state=freshFlight(), transition=null;
  let audio=createFlightAudio();
  const textures=new Map();let logo=null, selected=PAD, automatic=null, landedPad=null;
  const keys=new Set();let mouse={x:0,z:0}, touch={x:0,z:0}, heightButton=0, joystickId=null;
  let cameraMode=0,sweepElapsed=0,swept=false,photoTimer=0,interior=null,interiorId=null,ride=null,roomAngle=0;
  let last=0,lastHud=0,elapsed=0,cameraPosition=new T.Vector3(),cameraTarget=new T.Vector3(), firstFrame=true;
  const mobile=matchMedia('(pointer: coarse)').matches;
  let lite=mobile || (navigator.hardwareConcurrency || 8)<=4 || (navigator.deviceMemory || 8)<=4;
  q("[data-quality]").value=lite?"low":"high";
  function exit() {
    if(disposed)return;
    disposed=true;interior?.dispose();controller.abort();clearTimeout(photoTimer);cancelAnimationFrame(raf);audio?.close();
    qa('video').forEach(v=>{v.pause();v.removeAttribute('src');v.load();});
    if(model){const geometries=new Set(),materials=new Set();model.scene.traverse(o=>{
      if(o.geometry)geometries.add(o.geometry);if(o.material)for(const m of [].concat(o.material))materials.add(m);
    });geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());}
    model?.dispose();textures.forEach(t=>t.dispose());logo?.dispose();renderer?.dispose();renderer?.forceContextLoss();
    overlay.remove();priorInert.forEach(([n,b])=>n.inert=b);document.body.style.overflow=oldOverflow;onExit();
  }
  function error(message) {
    if(disposed)return;
    phase='error';cancelAnimationFrame(raf);audio?.close();audio=null;
    q('.flight-loading').hidden=true;q('.flight-hud').hidden=true;q('.flight-panel').hidden=true;overlay.classList.remove('is-landed');
    q('[data-error]').textContent=message;q('.flight-error').hidden=false;q('.flight-error button').focus();
  }
  for(const button of qa('[data-exit]'))on(button,'click',exit);
  on(document,'keydown',e=>{
    if(e.key==='Tab'){
      const focusables=qa('button:not([disabled]), input, a[href], canvas[tabindex]').filter(el=>!el.closest('[hidden]'));
      // Keep focus in the current overlay, and in the landing panel while it is open.
      const list=phase==='landed'?focusables.filter(el=>el.closest('.flight-panel')||el.closest('.flight-tools')):focusables;
      if(list.length && (e.shiftKey?document.activeElement===list[0]:document.activeElement===list.at(-1))){
        e.preventDefault();list[e.shiftKey?list.length-1:0].focus();
      }
      return;
    }
    if(e.key==='Escape'){e.preventDefault();if(!q('[data-dialog]').hidden)closeDialog();else if(phase==='interior')exitInterior();else if(phase==='metro')arrive();else if(phase==='landed')takeoff();else exit();return;}
    if(phase==='loading'||phase==='error'||e.target.matches('input,video,a,select'))return;
    const k=e.key.toLowerCase();
    if(k==='e'&&!e.repeat&&model?.cityLife.nearest(state)?.distance<16){e.preventDefault();talk();return;}
    if(k==='c'&&!e.repeat){e.preventDefault();switchCamera();return;}
    if(k==='shift'){keys.add(k);return;}
    if(k===' '&&!e.repeat){
      if(e.target.closest('button')&&e.target!==q('[data-land]'))return;
      e.preventDefault();if(phase==='landed')takeoff();else land();return;
    }
    if(['w','a','s','d','arrowup','arrowleft','arrowdown','arrowright','q','e'].includes(k)){
      if(phase!=='flying')return;
      e.preventDefault();automatic=null;keys.add(k);mouse={x:0,z:0};
    }
  });
  on(document,'keyup',e=>keys.delete(e.key.toLowerCase()));
  const clearInput=()=>{keys.clear();mouse={x:0,z:0};touch={x:0,z:0};heightButton=0;joystickId=null;q('.flight-stick').style.transform='translate(-50%,-50%)';};
  on(window,'blur',clearInput);
  on(window,'pagehide',exit);
  on(document,'visibilitychange',()=>{
    clearInput();last=0;audio?.visible(!document.hidden);
    if(document.hidden)qa('video').forEach(v=>v.pause());
  });
  on(q('[data-mute]'),'click',()=>{
    muted=!muted;audio?.mute(muted);q('[data-mute]').textContent=muted?'Unmute':'Mute';q('[data-mute]').setAttribute('aria-pressed',String(muted));
    qa('video').forEach(v=>v.muted=muted);
  });
  on(q('[data-volume]'),'input',e=>{audio?.volume(Number(e.target.value));qa('video').forEach(v=>v.volume=Number(e.target.value));});
  on(q('[data-reset]'),'click',()=>{
    if(phase==='loading'||phase==='error')return;
    swept=true;q('.sweep-label').hidden=true;q('.flight-hud').hidden=false;closePanel();clearInput();state=freshFlight();state.y=8;automatic=null;phase='flying';transition=null;firstFrame=true;audio?.effect('takeoff');q('.flight-canvas').focus();
  });
  const canvas=q('.flight-canvas');
  on(q('[data-guide-close]'),'click',()=>q('.robot-guide').hidden=true);
  function showDialog(title,content){q('[data-dialog-title]').textContent=title;const c=q('[data-dialog-content]');c.replaceChildren();c.append(content);q('[data-dialog]').hidden=false;clearInput();q('[data-dialog-close]').focus()}
  function closeDialog(){q('[data-dialog]').hidden=true;canvas.focus()}
  on(q('[data-dialog-close]'),'click',closeDialog);
  function talk(){const n=model?.cityLife.nearest(state);const p=document.createElement('p');p.textContent=n&&n.distance<45?n.line:'Fly near a district and its street characters, then press E or Talk.';showDialog(n&&n.distance<45?n.name:'City guide',p)}
  on(q('[data-talk]'),'click',talk);
  function metroDialog(){const wrap=document.createElement('div'),p=document.createElement('p');p.textContent='Pick a station. The ride is shortened for quick exploration. Each district has a station.';wrap.append(p);const select=document.createElement('select');select.setAttribute('aria-label','Metro destination');for(const d of available()){const o=document.createElement('option');o.textContent=d.name;o.value=d.id;select.append(o)}wrap.append(select);const b=document.createElement('button');b.textContent='Board metro';wrap.append(b);on(b,'click',()=>startRide(available().find(d=>d.id===select.value)||PAD));showDialog('AIR Metro / Fast travel',wrap)}
  on(q('[data-metro]'),'click',metroDialog);
  function startRide(dest){closeDialog();closePanel();clearInput();automatic=null;ride={from:{x:state.x,z:state.z},to:dest,elapsed:0,duration:10};phase='metro';q('.flight-hud').hidden=true;q('.metro-window').hidden=false;q('.robot-guide').hidden=true;}
  function arrive(){if(!ride)return;overlay.classList.remove('metro-tunnel');state={...freshFlight(),x:ride.to.x,z:ride.to.z,y:8};ride=null;phase='flying';firstFrame=true;q('.metro-window').hidden=true;q('.flight-hud').hidden=false;canvas.focus()}
  on(q('[data-train-arrive]'),'click',arrive);
  function enterInterior(id){const info=INTERIORS.find(i=>i.id===id);if(!info)return;q('.flight-panel').hidden=true;q('.flight-hud').hidden=true;q('.robot-guide').hidden=true;interiorId=id;interior=buildInterior(id,textures,logo);interior.resize(overlay.clientWidth,overlay.clientHeight);roomAngle=0;phase='interior';q('[data-interior-title]').textContent=info.name+' · '+info.description;q('.interior-hud').hidden=false;q('[data-room-exit]').focus()}
  function exitInterior(){interior?.dispose();interior=null;interiorId=null;phase='landed';q('.interior-hud').hidden=true;q('.flight-hud').hidden=false;q('.flight-panel').hidden=false;q('[data-takeoff]').focus()}
  on(q('[data-room-exit]'),'click',exitInterior);
  for(const [a,d] of [['[data-room-left]',-.36],['[data-room-right]',.36]])on(q(a),'click',()=>{roomAngle=clamp(roomAngle+d,-.9,.9)});

  function switchCamera(){cameraMode=nextCamera(cameraMode);q('[data-camera]').textContent=CAMERA_MODES[cameraMode];firstFrame=true;canvas.focus()}
  on(q('[data-camera]'),'click',switchCamera);
  on(q('[data-map]'),'click',()=>{const el=q('.flight-map');el.hidden=!el.hidden;q('[data-map]').setAttribute('aria-pressed',String(!el.hidden))});
  on(q('[data-quality]'),'change',e=>{lite=e.target.value==='low';if(renderer){renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,lite?1:1.65));renderer.shadowMap.enabled=!lite;resize()}});
  function endSweep(){swept=true;sweepElapsed=0;phase='flying';state.height=8;firstFrame=true;q('.sweep-label').hidden=true;q('.flight-hud').hidden=false;q('.robot-guide').hidden=false;canvas.focus()}
  on(q('[data-skip-sweep]'),'click',endSweep);
  function capturePhoto(){
    if(!renderer||!model||phase==='loading'||phase==='error')return;
    renderer.render(model.scene,model.camera);canvas.toBlob(blob=>{if(!blob||disposed)return;const link=document.createElement('a');const url=URL.createObjectURL(blob);link.href=url;link.download='Gurzant-AIR-photo.png';link.click();setTimeout(()=>URL.revokeObjectURL(url),1200);q('.photo-notice').textContent='Photo saved';clearTimeout(photoTimer);photoTimer=setTimeout(()=>q('.photo-notice').textContent='',1800)},'image/png');
  }
  on(q('[data-photo]'),'click',capturePhoto);
  on(canvas,'pointermove',e=>{
    if(e.pointerType!=='mouse'||phase!=='flying'||keys.size||automatic)return;
    const rect=canvas.getBoundingClientRect(), nx=(e.clientX-rect.left)/rect.width*2-1, nz=(e.clientY-rect.top)/rect.height*2-1;
    const dead=v=>Math.abs(v)<.12?0:Math.sign(v)*(Math.abs(v)-.12)/.88;
    mouse={x:dead(nx),z:dead(nz)};
  });
  on(canvas,'pointerleave',()=>mouse={x:0,z:0});
  on(canvas,'wheel',e=>{if(phase!=='flying')return;e.preventDefault();state.height=clamp(state.height-Math.sign(e.deltaY)*.8,LIMITS.low,LIMITS.high);},{passive:false});
  on(canvas,'webglcontextlost',e=>{e.preventDefault();error('WebGL stopped responding. Every project is still available on the normal portfolio.');});
  const joystick=q('.flight-joystick');
  function joystickMove(e){
    const r=joystick.getBoundingClientRect(), x=(e.clientX-r.left-r.width/2)/(r.width*.37),z=(e.clientY-r.top-r.height/2)/(r.height*.37);
    const n=Math.max(1,Math.hypot(x,z));touch={x:x/n,z:z/n};
    q('.flight-stick').style.transform='translate(calc(-50% + '+touch.x*r.width*.30+'px),calc(-50% + '+touch.z*r.height*.30+'px))';
  }
  on(joystick,'pointerdown',e=>{automatic=null;joystickId=e.pointerId;joystick.setPointerCapture(e.pointerId);joystickMove(e);});
  on(joystick,'pointermove',e=>{if(e.pointerId===joystickId)joystickMove(e);});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])on(joystick,event,e=>{if(e.pointerId===joystickId){joystickId=null;touch={x:0,z:0};q('.flight-stick').style.transform='translate(-50%,-50%)';}});
  for(const [selector,value] of [['[data-up]',1],['[data-down]',-1]]){
    const b=q(selector);on(b,'pointerdown',e=>{b.setPointerCapture(e.pointerId);heightButton=value;});
    for(const event of ['pointerup','pointercancel','lostpointercapture'])on(b,event,()=>heightButton=0);
  }
  const unlocked=()=>visited.size>=DISTRICTS.length;
  const available=()=>[...DISTRICTS,CONTACT];
  const map=q('.flight-map-plot');
  function point(p,el){el.style.left=((p.x+LIMITS.x)/(LIMITS.x*2)*100)+'%';el.style.top=((p.z-LIMITS.far)/(LIMITS.near-LIMITS.far)*100)+'%'}
  function renderMap(){
    const select=q('[data-district]');select.replaceChildren();
    map.querySelectorAll('.flight-map-pad').forEach(el=>el.remove());
    for(const p of [...DISTRICTS,CONTACT]){
      const locked=false;const b=document.createElement('button');b.className='flight-map-pad';b.dataset.pad=p.id;b.textContent=visited.has(p.id)?'✓':p.letter;b.title=p.name+(locked?' – visit all districts to unlock':'');b.setAttribute('aria-label',b.title);b.disabled=locked;b.style.setProperty('--pad-color',p.color);point(p,b);map.append(b);
      on(b,'click',()=>{selected=p;select.value=p.id;setRoute()});
      const opt=document.createElement('option');opt.value=p.id;opt.textContent=p.name+(visited.has(p.id)?' ✓':locked?' · locked':'');opt.disabled=locked;select.append(opt);
    }
    select.value=selected.id;
    q('[data-visited]').textContent=visited.size+'/'+(DISTRICTS.length+1);
  }
  renderMap();
  function setRoute(){if(!['flying','takingoff'].includes(phase))return;automatic=selected;clearInput();q('[data-route]').textContent='Cancel route';canvas.focus()}
  on(q('[data-district]'),'change',e=>{selected=available().find(d=>d.id===e.target.value)||PAD;automatic=null;q('[data-route]').textContent='Fly to district'});
  on(q('[data-route]'),'click',()=>{if(automatic){automatic=null;q('[data-route]').textContent='Fly to district'}else setRoute()});
  for(const el of [q('[data-time]'),q('[data-weather]')])on(el,'change',()=>model?.environment(q('[data-time]').value,q('[data-weather]').value));
  function openPanel(){
    if(disposed)return;phase='landed';automatic=null;
    visited.add(landedPad.id);
    renderMap();q('#flight-panel-title').textContent=landedPad.name+'.';q('[data-panel-description]').textContent=landedPad.description+(unlocked()?' · Explorer milestone!':'');
    const grid=q('.flight-projects');grid.replaceChildren();
    if(landedPad.id==='village'){const n=document.createElement('article');n.className='flight-contact';n.innerHTML='<h3>Punjab Village</h3><p>An original scenic district inspired by Punjab. No additional portfolio project is claimed here.</p><a href="/about/">About Gurzant</a>';grid.append(n)}
    if(landedPad===CONTACT){const article=document.createElement('article');article.className='flight-contact';article.innerHTML='<h3>Make something worth noticing.</h3><p>Gurzant Singh · Creative Lead &amp; Brand Strategist</p><a href="/contact/">Contact Gurzant <svg class="flight-link-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M6 18 18 6M7 6h11v11"/></svg></a><a href="https://www.linkedin.com/in/gurzantsinghere/">Connect on LinkedIn <svg class="flight-link-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M6 18 18 6M7 6h11v11"/></svg></a>';grid.append(article)}
    for(const item of districtProjects[landedPad.id]||[]){
      const article=document.createElement('article');article.className='flight-project';
      if(item.image){const img=document.createElement('img');img.alt=item.name+' portfolio artwork';img.src=item.image;article.append(img)}
      else {const cover=document.createElement('div');cover.className='flight-brief';cover.textContent='briefvora.';article.append(cover)}
      const desc=document.createElement('div'),name=document.createElement('h3'),role=document.createElement('p'),link=document.createElement('a');
      name.textContent=item.name;role.textContent=item.role;link.href=item.url;link.innerHTML='View case study <svg class="flight-link-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M6 18 18 6M7 6h11v11"/></svg>';desc.append(name,role,link);
      if(item.video){const v=document.createElement('video');v.controls=true;v.playsInline=true;v.preload='none';v.poster=item.poster;v.muted=muted;v.volume=Number(q('[data-volume]').value);v.setAttribute('aria-label',item.name+' motion work');
       const details=document.createElement('details');details.className='flight-motion';const summary=document.createElement('summary');summary.textContent='Watch product motion';details.append(summary,v);desc.append(details);
       on(details,'toggle',()=>{if(details.open){if(!v.getAttribute('src'))v.src=item.video}else v.pause()});
       if(item.motionUrl){const motion=document.createElement('a');motion.href=item.motionUrl;motion.innerHTML='View motion work <svg class="flight-link-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M6 18 18 6M7 6h11v11"/></svg>';desc.append(motion)}}
      article.append(desc);grid.append(article);
    }
    const facilities=document.createElement('article');facilities.className='flight-contact';const h=document.createElement('h3');h.textContent='Explore this district';facilities.append(h);const list=landedPad.id==='village'?['house']:landedPad.id==='studio'?['studio','gallery','music','cafe']:landedPad.id==='drinks'?['disco','music','cafe']:landedPad.id==='contact'?['cafe']:landedPad.id==='food'?['cafe']:[];
    if(list.includes('cafe')){const journal=document.createElement('a');journal.href='/blog/';journal.textContent='Café menu / studio journal';facilities.append(journal)}
    for(const id of list){const info=INTERIORS.find(i=>i.id===id),b=document.createElement('button');b.textContent=info.name;facilities.append(b);on(b,'click',()=>enterInterior(id))}
    const mb=document.createElement('button');mb.textContent='Ride metro';facilities.append(mb);on(mb,'click',metroDialog);grid.append(facilities);
    q('.flight-panel').hidden=false;overlay.classList.add('is-landed');q('[data-takeoff]').focus();audio?.effect('arrival');
  }
  function closePanel(){qa('.flight-panel video').forEach(v=>{v.pause();v.removeAttribute('src');v.load()});q('.flight-projects').replaceChildren();q('.flight-panel').hidden=true;q('.flight-hud').hidden=false;overlay.classList.remove('is-landed')}
  function land(){
    if(phase!=='flying')return;const p=nearestPad(state,available());if(!canLand(state,p))return;
    landedPad=p;selected=p;automatic=null;clearInput();phase='landing';q('[data-land]').hidden=true;
    transition={elapsed:0,duration:1.65,from:{...state},to:{x:p.x,z:p.z,y:.67}};audio?.effect('land');
  }
  function takeoff(){if(phase!=='landed')return;closePanel();clearInput();phase='takingoff';transition={elapsed:0,duration:1.25,from:{...state},to:{x:landedPad.x,z:landedPad.z,y:8}};audio?.effect('takeoff');canvas.focus()}
  on(q('[data-land]'),'click',land);on(q('[data-takeoff]'),'click',takeoff);
  function resize(){
    if(!renderer||!model)return;
    const w=overlay.clientWidth,h=overlay.clientHeight;
    renderer.setSize(w,h,false);interior?.resize(w,h);model.camera.aspect=w/Math.max(1,h);model.camera.fov=w<h?64:47;model.camera.updateProjectionMatrix();
  }
  on(window,'resize',resize);
  function frame(now){
    if(disposed||phase==='error')return;
    const dt=last?Math.min((now-last)/1000,.13):0;last=now;elapsed+=dt;
    if(!document.hidden){
      if(phase==='interior'&&interior){interior.update(elapsed);interior.camera.lookAt(Math.sin(roomAngle)*7,1.8,-3);renderer.render(interior.scene,interior.camera);audio?.motor(0,false);audio?.ambient({club:interiorId==='disco'?1:0});raf=requestAnimationFrame(frame);return}
      if(phase==='metro'&&ride){ride.elapsed+=dt;const p=ridePose(ride.from,ride.to,ride.elapsed/ride.duration);state.x=p.position[0]-8;state.z=p.position[2];state.y=8;model.camera.position.fromArray(p.position);model.camera.lookAt(...p.target);model.drone.visible=false;model.update(state,elapsed,model.camera);renderer.render(model.scene,model.camera);audio?.motor(0,false);audio?.ambient({train:1});q('[data-train-status]').textContent=(p.underground?'Underground':p.station?'Station':'Elevated line')+' / '+ride.to.name;overlay.classList.toggle('metro-tunnel',p.underground);if(ride.elapsed>=ride.duration){overlay.classList.remove('metro-tunnel');arrive()}raf=requestAnimationFrame(frame);return}
      if(phase==='flying'){
        const left=keys.has('a')||keys.has('arrowleft'),right=keys.has('d')||keys.has('arrowright'),up=keys.has('w')||keys.has('arrowup'),down=keys.has('s')||keys.has('arrowdown');
        const manual=left||right||up||down;
        if(automatic && distanceToPad(state,automatic)<1.1){automatic=null;mouse={x:0,z:0};state.vx=state.vz=0;}
        const route=automatic?routeInput(state,automatic):null;
        advance(state,route||{x:manual?Number(right)-Number(left):touch.x||mouse.x,z:manual?Number(down)-Number(up):touch.z||mouse.z,height:Number(keys.has('e'))-Number(keys.has('q'))+heightButton,speed:keys.has('shift')?28:14},dt);
      } else if(phase==='sweeping'){sweepElapsed+=dt;if(sweepElapsed>=5)endSweep()} else if(transition){
        transition.elapsed+=dt;let t=clamp(transition.elapsed/transition.duration,0,1);const ease=t*t*(3-2*t);
        for(const k of ['x','y','z'])state[k]=T.MathUtils.lerp(transition.from[k],transition.to[k],ease);
        state.vx=state.vz=0;state.roll*=.90;state.pitch*=.90;
        if(t===1){transition=null;if(phase==='landing')openPanel();else if(!swept){phase='sweeping';sweepElapsed=0;q('.flight-hud').hidden=true;q('.sweep-label').hidden=false;}else{phase='flying';state.height=8;}}
      }
      const speed=Math.hypot(state.vx,state.vz);
      const hovering=phase==='flying'?Math.sin(elapsed*3.4)*.075:0;
      model.drone.position.set(state.x,state.y+hovering,state.z);
      model.drone.rotation.set(state.pitch,0,state.roll);
      const spin=phase==='landed'?2:phase==='landing'?9:34+speed*2.3;
      model.rotors.forEach((r,i)=>r.rotation.y+=dt*spin*(i%2?-1:1));
      const pose=phase==='sweeping'?sweepPose(state,sweepElapsed):cameraPose(state,cameraMode);model.drone.visible=phase==='sweeping'||cameraMode!==2;const desired=new T.Vector3(...pose.position),aim=new T.Vector3(...pose.target);
      const smooth=firstFrame?1:1-Math.exp(-4*dt);
      cameraPosition.lerp(desired,smooth);cameraTarget.lerp(aim,smooth);firstFrame=false;
      model.camera.position.copy(cameraPosition);model.camera.lookAt(cameraTarget);
      model.update(state,elapsed,model.camera);
      renderer.render(model.scene,model.camera);
      audio?.motor(speed,phase!=='landed'&&phase!=='loading');const district=nearestPad(state,[...DISTRICTS,CONTACT]);const near=Math.max(0,1-distanceToPad(state,district)/80);audio?.ambient({water:district.id==='beauty'?near:.25,traffic:near*.7,train:near*.32,dogs:near*.6,club:district.id==='drinks'?near:0,rain:q('[data-weather]').value==='rain'?1:0});
      if(now-lastHud>70){
        lastHud=now;
        q('[data-alt]').textContent=state.y.toFixed(1);const zone=nearestPad(state,[LAUNCH,...DISTRICTS,CONTACT]);q('[data-zone]').textContent=distanceToPad(state,zone)<80?zone.name:'Highway';
        const near=nearestPad(state,available());const dest=automatic||selected;
        q('[data-dest]').textContent='To '+dest.name;q('[data-dist]').textContent=distanceToPad(state,dest).toFixed(0)+' m';
        q('[data-route]').textContent=automatic?'Cancel route':'Fly to district';q('[data-landing-name]').textContent=near.name;
        q('.flight-marker').style.left=((state.x+LIMITS.x)/(LIMITS.x*2)*100)+'%';
        q('.flight-marker').style.top=((state.z-LIMITS.far)/(LIMITS.near-LIMITS.far)*100)+'%';
        q('[data-land]').hidden=phase!=='flying'||!canLand(state,near);
      }
    }
    raf=requestAnimationFrame(frame);
  }
  try{
    renderer=new T.WebGLRenderer({canvas,antialias:!lite,alpha:false,powerPreference:lite?'low-power':'high-performance'});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,lite?1.25:1.7));renderer.shadowMap.enabled=!lite;renderer.shadowMap.type=T.PCFSoftShadowMap;
    renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
    let completed=1;
    const loader=new T.TextureLoader();
    const items=projects.filter(p=>p.image);q('progress').max=items.length+2;
    await Promise.all([...items.map(async item=>{
      const source=await loader.loadAsync(item.image);
      if(disposed){source.dispose();return}
      const c=document.createElement('canvas'),ratio=Math.min(1,768/Math.max(source.image.width,source.image.height));c.width=Math.max(1,Math.round(source.image.width*ratio));c.height=Math.max(1,Math.round(source.image.height*ratio));c.getContext('2d').drawImage(source.image,0,0,c.width,c.height);source.dispose();
      const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());textures.set(item.id,texture);
      completed++;q('progress').value=completed;q('[data-loading]').textContent='Loading city artwork · '+(completed-1)+'/'+items.length;overlay.style.setProperty('--rotor-speed',(1.4/Math.max(1,completed))+'s');
    }),loader.loadAsync(logoUrl).then(t=>{logo=t;t.colorSpace=T.SRGBColorSpace;q('progress').value=++completed;})]);
    if(disposed)return null;
    q('[data-loading]').textContent='Building HDR environment and coastal city';model=buildScene(renderer,textures,logo,lite);resize();q('progress').value=q('progress').max;overlay.style.setProperty('--rotor-speed','.12s');
    loading=false;q('.flight-loading').hidden=true;q('.flight-hud').hidden=false;
    state.y=.67;phase='takingoff';transition={elapsed:0,duration:1.5,from:{...state},to:{x:0,z:5,y:8}};
    audio?.effect('takeoff');
    canvas.focus();raf=requestAnimationFrame(frame);
  }catch(e){
    error('This device could not load the 3D world. The full portfolio is still available.');
    console.warn('Drone initialization:',e?.stack||e?.message);
  }
  return disposed?null:exit;
}
