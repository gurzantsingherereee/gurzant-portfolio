import * as T from 'three';
import { foodProjects } from './projects.js';
import { PAD, LIMITS, freshFlight, canLand, advance, clamp, distanceToPad } from './flight.js';
import { createFlightAudio } from './audio.js';
import './world.css';

const HTML = `
<canvas class="flight-canvas" tabindex="0" aria-label="Drone flight area"></canvas>
<div class="flight-hud" hidden>
 <div class="flight-top"><div class="flight-brand"><strong>Gurzant / Air</strong><small>Food district · Test flight</small></div>
 <div class="flight-tools"><button data-mute aria-pressed="false">Mute</button><input data-volume aria-label="Drone sound volume" type="range" min="0" max="1" step=".05" value=".3"><button data-reset>Reset</button><button data-exit>Exit ✕</button></div></div>
 <div class="flight-readout"><div><span>Height</span><b data-alt>5.0</b></div><div><span>Distance to food</span><b data-dist>31</b></div></div>
 <button class="flight-land" data-land hidden>Press Space or tap to land<small>Food · Haldiram’s, ACT II, Complan</small></button>
 <div class="flight-bottom">
  <div class="flight-map" aria-label="Mini map"><div class="flight-map-head"><span>Food</span><b data-visited>0/1</b></div><div class="flight-map-plot"><span class="flight-map-pad">F</span><span class="flight-marker"></span></div></div>
  <div class="flight-joystick" role="group" aria-label="Touch joystick"><div class="flight-stick"></div><span class="flight-joystick-label">Hold to fly</span></div><div class="flight-height"><button data-up aria-label="Increase height">Rise</button><button data-down aria-label="Decrease height">Lower</button></div>
  <div class="flight-controls"><b>Fly toward the glowing pad</b><div><kbd>W A S D</kbd> or arrows · steer</div><div><kbd>Q / E</kbd> or wheel · height</div><div>Move mouse over the world · steer</div><div><kbd>Space</kbd> · land / take off · <kbd>Esc</kbd> · exit</div></div>
 </div>
</div>
<div class="flight-loading" role="status" aria-live="polite"><div class="loader-drone"><i class="loader-rotor"></i><i class="loader-rotor"></i></div><h2>Preparing for takeoff.</h2><p data-loading>Loading pilot and world artwork</p><progress max="4" value="1" aria-label="Flight loading progress"></progress><button class="flight-cancel" data-exit>Return to portfolio</button></div>
<section class="flight-panel" aria-labelledby="flight-panel-title" hidden><div class="flight-panel-head"><div><h2 id="flight-panel-title">Food district.</h2><p>Campaigns, product pages and retail design.</p></div><button data-takeoff>Take off ↗</button></div><div class="flight-projects"></div></section>
<div class="flight-error" role="alert" hidden><h2>Flight unavailable.</h2><p data-error></p><button data-exit>Return to portfolio</button></div>`;

function world(renderer, textures, lite) {
  const scene = new T.Scene();
  scene.background = new T.Color('#d7b18d'); scene.fog = new T.FogExp2('#d7b18d', .014);
  const camera = new T.PerspectiveCamera(47, 1, .1, 160);
  const sky = new T.Mesh(new T.SphereGeometry(115,32,16), new T.ShaderMaterial({
    side:T.BackSide, depthWrite:false,
    uniforms:{zenith:{value:new T.Color('#668a94')},horizon:{value:new T.Color('#f8cf91')},sun:{value:new T.Color('#fff2b8')}},
    vertexShader:'varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:`varying vec3 v; uniform vec3 zenith; uniform vec3 horizon; uniform vec3 sun;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
      void main(){
        vec3 n=normalize(v);
        float h=smoothstep(-.10,.72,n.y);
        vec3 c=mix(horizon,zenith,h);
        vec2 uv=n.xz/(.35+abs(n.y))*4.0;
        float clouds=noise(uv)*.57+noise(uv*2.1)*.28+noise(uv*4.3)*.15;
        float below=smoothstep(.05,.65,-n.y);
        vec3 haze=mix(vec3(.83,.57,.36),vec3(.95,.81,.65),smoothstep(.29,.72,clouds));
        c=mix(c,haze,below*.78);
        float s=max(0.0,dot(n,normalize(vec3(-.5,.22,-.88))));
        c=mix(c,sun,pow(s,12.0)*.65); c=mix(c,sun,smoothstep(.996,.998,s));
        gl_FragColor=vec4(c,1.0);
        #include <colorspace_fragment>
      }`
  })); scene.add(sky);
  scene.add(new T.HemisphereLight('#ffeed8','#657e87',2.5));
  const key = new T.DirectionalLight('#ffe1ab',3); key.position.set(-22,30,10); scene.add(key);
  const rim = new T.DirectionalLight('#89bed4',1.4);rim.position.set(20,10,-30);scene.add(rim);
  key.castShadow=!lite; key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-25;key.shadow.camera.right=25;key.shadow.camera.top=25;key.shadow.camera.bottom=-25;key.shadow.camera.far=85; key.shadow.bias=-.0005;
  key.target.position.set(0,0,-16);scene.add(key.target);
  const mat = (color,roughness=.65,metalness=.1) => new T.MeshStandardMaterial({color,roughness,metalness});
  const ivory=mat('#dad2bd'), dark=mat('#343f3c'), slate=mat('#536c6d'), trim=mat('#caa57a',.4,.6), glass=mat('#739793',.23,.25), green=mat('#708e65'), stone=mat('#ad9072');
  const glow = new T.MeshStandardMaterial({color:'#f5cf84',emissive:'#ffaf31',emissiveIntensity:2,roughness:.35});
  function mesh(g,m,parent,x=0,y=0,z=0,shadow=true){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=shadow&&!lite;o.receiveShadow=shadow&&!lite;parent.add(o);return o;}
  function box(w,h,d,m,p,x,y,z){return mesh(new T.BoxGeometry(w,h,d),m,p,x,y,z);}
  function cylinder(r1,r2,h,n,m,p,x,y,z){return mesh(new T.CylinderGeometry(r1,r2,h,n),m,p,x,y,z);}
  function ring(r,w,m,p,x,y,z){let o=mesh(new T.TorusGeometry(r,w,8,64),m,p,x,y,z,false);o.rotation.x=-Math.PI/2;return o;}
  // Floating architectural deck with tapered strata and a warm metallic rim.
  function island(x,z,r,food=false) {
    const p=new T.Group(); p.position.set(x,0,z);scene.add(p);
    cylinder(r,r*.96,.55,12,ivory,p,0,-.28,0);
    cylinder(r*.97,r*.97,.095,12,trim,p,0,-.58,0);
    cylinder(r*.96,r*.58,1.9,12,stone,p,0,-1.56,0);
    cylinder(r*.58,r*.12,2.8,8,slate,p,0,-3.9,0);
    const edge = ring(r*.88,.026,trim,p,0,.025,0);
    // Inset circular flight pad and a broken lane around it.
    const pad=food?4.8:3.1;
    cylinder(pad,pad,.07,64,dark,p,0,.045,0);
    ring(pad*.92,.045,glow,p,0,.13,0);
    ring(pad*.74,.018,trim,p,0,.125,0);
    const h=food?1.5:1;
    for(const sign of [-1,1])box(.12,.026,h,ivory,p,sign*h*.38,.09,0);
    box(h*.76,.026,.12,ivory,p,0,.09,0);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      const light=cylinder(.10,.13,.12,8,glow,p,Math.cos(a)*pad*1.02,.1,Math.sin(a)*pad*1.02);
      light.castShadow=false;
    }
    return p;
  }
  const launch=island(0,5,6);
  const food=island(PAD.x,PAD.z,12,true);
  // Architectural pavilion with three existing design pieces as the feature walls.
  for(let i=0;i<3;i++){
    let x=(i-1)*5.3, z=-6.8-(i===1?1.4:0);
    box(4.75,.16,2.2,trim,food,x,.1,z);
    box(4.65,4.3,.72,ivory,food,x,2.25,z);
    box(4.9,.14,1.0,dark,food,x,4.45,z);
    box(4.9,.18,.94,trim,food,x,.2,z);
    const texture=textures[i];
    const aspect=texture.image.width/texture.image.height;
    const w=Math.min(4.35,3.85*aspect), h=w/aspect;
    box(4.4,3.98,.04,dark,food,x,2.3,z+.39);
    const art=mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture}),food,x,2.3,z+.43,false);
    for(const offset of [-2.25,2.25])box(.09,4.15,.1,trim,food,x+offset,2.3,z+.45);
  }
  // A raised observatory and smaller structures make the food deck feel like a real district.
  for(const sign of [-1,1]){
    box(2.25,.25,3.5,ivory,food,sign*8,.15,-1);
    box(1.7,2.2,2.9,glass,food,sign*8,1.35,-1);
    for(let level=1;level<=3;level++)box(1.82,.045,3.02,trim,food,sign*8,.5+level*.5,-1);
    box(2,.15,3.2,dark,food,sign*8,2.55,-1);
    const c=sign*8.1;
    for(let j=0;j<3;j++){
      cylinder(.10,.15,1.25,6,stone,food,c,.72,2.5+j*1.8);
      mesh(new T.IcosahedronGeometry(.66,1),green,food,c,1.58,2.5+j*1.8);
    }
  }
  // Peripheral islands are scenery only, with no implied projects or landing areas.
  const background=new T.Group();scene.add(background);
  for(let i=0;i<(lite?5:12);i++){
    const side=i%2?1:-1, x=side*(18+(i%3)*7), z=-10-i*5.1, r=3.2+(i%4)*.9;
    const p=new T.Group();p.position.set(x,-3-(i%3)*1.1,z);background.add(p);
    cylinder(r,r*.42,1.8,8,stone,p,0,-1,0);
    cylinder(r*.99,r,.15,8,ivory,p,0,.02,0);
    for(let j=0;j<3;j++){
      const h=1.2+((i*7+j*3)%6)*.65;
      box(1.2,h,1.4,j===1?glass:ivory,p,(j-1)*1.65,h/2+.15,0);
      box(1.32,.08,1.52,dark,p,(j-1)*1.65,h+.2,0);
      if(!lite)for(let k=.8;k<h;k+=.7)box(1.24,.045,1.44,trim,p,(j-1)*1.65,k,0);
    }
  }
  const beacon=ring(4.55,.045,glow,food,0,.22,0);
  const drone=new T.Group();scene.add(drone);
  const droneBody=mat('#d6dfd8',.32,.48), black=mat('#212b29',.45,.25), rotorMat=mat('#26372e',.4,.25);
  const main=mesh(new T.SphereGeometry(.63,20,12),droneBody,drone,0,0,0);main.scale.set(.9,.39,1.23);
  box(.72,.17,.90,black,drone,0,.16,0);
  const lens=mesh(new T.SphereGeometry(.20,16,12),black,drone,0,-.10,-.52);lens.scale.set(.95,.86,.6);
  const lensGlass=mesh(new T.SphereGeometry(.112,12,8),glass,drone,0,-.10,-.63);lensGlass.scale.z=.45;
  const rotors=[];
  for(const x of [-1,1]) for(const z of [-1,1]){
    const arm=box(.17,.105,1.38,black,drone,x*.53,.035,z*.45);arm.rotation.y=x*z*.86;
    cylinder(.22,.18,.22,14,black,drone,x*1.04,.12,z*.88);
    cylinder(.12,.12,.14,14,trim,drone,x*1.04,.26,z*.88);
    const rotor=new T.Group();rotor.position.set(x*1.04,.36,z*.88);drone.add(rotor);rotors.push(rotor);
    box(1.25,.026,.105,rotorMat,rotor,0,0,0);
    box(.105,.026,1.25,rotorMat,rotor,0,0,0);
    ring(.64,.012,mat('#8c9e8d',.4,.2),rotor,0,0,0);
    const lamp=mesh(new T.SphereGeometry(.065,8,6),new T.MeshBasicMaterial({color:z<0?'#85ecbc':'#ff9364'}),drone,x*1.05,.20,z*.9);
  }
  const shadow=mesh(new T.CircleGeometry(1.32,32),new T.MeshBasicMaterial({color:'#362b1d',transparent:true,opacity:.2,depthWrite:false}),scene,0,.15,5,false);shadow.rotation.x=-Math.PI/2;
  return {scene,camera,drone,rotors,shadow,beacon,sky};
}

export async function startDrone({entry,onExit}) {
  const overlay=document.createElement('div');
  overlay.className='drone-interface';overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label','Drone mode · Food district prototype');overlay.innerHTML=HTML;
  document.body.append(overlay);
  const q=s=>overlay.querySelector(s), qa=s=>Array.from(overlay.querySelectorAll(s));
  const controller=new AbortController(), signal=controller.signal;
  const on=(target,event,fn,options={})=>target.addEventListener(event,fn,{...options,signal});
  const oldOverflow=document.body.style.overflow; document.body.style.overflow='hidden';
  const priorInert=[...document.body.children].filter(n=>n!==overlay).map(n=>[n,n.inert]);priorInert.forEach(([n])=>n.inert=true);
  // Existing page videos and music stay quiet under the simulator.
  document.querySelectorAll('audio, video').forEach(m=>m.pause());
  let disposed=false,renderer,model,raf=0,loading=true, phase='loading', visited=false, muted=false, state=freshFlight(), transition=null;
  let audio=createFlightAudio();
  const textures=[];
  const keys=new Set();let mouse={x:0,z:0}, touch={x:0,z:0}, heightButton=0, joystickId=null;
  let last=0,lastHud=0,elapsed=0,cameraPosition=new T.Vector3(),cameraTarget=new T.Vector3(), firstFrame=true;
  const mobile=matchMedia('(pointer: coarse)').matches;
  const lite=mobile || (navigator.hardwareConcurrency || 8)<=4 || (navigator.deviceMemory || 8)<=4;
  function exit() {
    if(disposed)return;
    disposed=true;controller.abort();cancelAnimationFrame(raf);audio?.close();
    qa('video').forEach(v=>{v.pause();v.removeAttribute('src');v.load();});
    if(model){const geometries=new Set(),materials=new Set();model.scene.traverse(o=>{
      if(o.geometry)geometries.add(o.geometry);if(o.material)for(const m of [].concat(o.material))materials.add(m);
    });geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());}
    textures.forEach(t=>t.dispose());renderer?.dispose();renderer?.forceContextLoss();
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
    if(e.key==='Escape'){e.preventDefault();if(phase==='landed')takeoff();else exit();return;}
    if(phase==='loading'||phase==='error'||e.target.matches('input,video,a'))return;
    const k=e.key.toLowerCase();
    if(k===' '&&!e.repeat){
      if(e.target.closest('button')&&e.target!==q('[data-land]'))return;
      e.preventDefault();if(phase==='landed')takeoff();else land();return;
    }
    if(['w','a','s','d','arrowup','arrowleft','arrowdown','arrowright','q','e'].includes(k)){
      if(phase==='landed')return;
      e.preventDefault();keys.add(k);mouse={x:0,z:0};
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
    closePanel();clearInput();state=freshFlight();phase='flying';transition=null;firstFrame=true;audio?.effect('takeoff');q('.flight-canvas').focus();
  });
  const canvas=q('.flight-canvas');
  on(canvas,'pointermove',e=>{
    if(e.pointerType!=='mouse'||phase!=='flying'||keys.size)return;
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
  on(joystick,'pointerdown',e=>{joystickId=e.pointerId;joystick.setPointerCapture(e.pointerId);joystickMove(e);});
  on(joystick,'pointermove',e=>{if(e.pointerId===joystickId)joystickMove(e);});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])on(joystick,event,e=>{if(e.pointerId===joystickId){joystickId=null;touch={x:0,z:0};q('.flight-stick').style.transform='translate(-50%,-50%)';}});
  for(const [selector,value] of [['[data-up]',1],['[data-down]',-1]]){
    const b=q(selector);on(b,'pointerdown',e=>{b.setPointerCapture(e.pointerId);heightButton=value;});
    for(const event of ['pointerup','pointercancel','lostpointercapture'])on(b,event,()=>heightButton=0);
  }
  const activeVideo=()=>q('.flight-panel video');
  function openPanel(){
    if(disposed)return;
    phase='landed';visited=true;q('[data-visited]').textContent='✓ 1/1';q('.flight-map-pad').textContent='✓';
    q('.flight-panel').hidden=false;
    overlay.classList.add('is-landed');
    // Load video only when landed; playback is a separate visitor action.
    const video=activeVideo();if(video?.closest('details')?.open&&!video.getAttribute('src'))video.src=foodProjects[0].video;
    if(video){video.muted=muted;video.volume=Number(q('[data-volume]').value);}
    q('[data-takeoff]').focus();audio?.effect('arrival');
  }
  function closePanel(){
    activeVideo()?.pause();q('.flight-panel').hidden=true;q('.flight-hud').hidden=false;overlay.classList.remove('is-landed');
  }
  function land(){
    if(phase!=='flying'||!canLand(state))return;
    clearInput();phase='landing';q('[data-land]').hidden=true;
    transition={elapsed:0,duration:1.5,from:{...state},to:{x:PAD.x,z:PAD.z,y:.67}};
    audio?.effect('land');
  }
  function takeoff(){
    if(phase!=='landed')return;
    closePanel();clearInput();phase='takingoff';transition={elapsed:0,duration:1.15,from:{...state},to:{x:PAD.x,z:PAD.z,y:5}};
    audio?.effect('takeoff');canvas.focus();
  }
  on(q('[data-land]'),'click',land);on(q('[data-takeoff]'),'click',takeoff);
  // Build the panel from the exact case-study content; no invented results or client claims.
  for(const item of foodProjects){
    const article=document.createElement('article');article.className='flight-project';
    const img=document.createElement('img');img.alt=item.name+' portfolio artwork';img.src=item.image;article.append(img);
    const desc=document.createElement('div'), name=document.createElement('h3'), role=document.createElement('p'), link=document.createElement('a');
    name.textContent=item.name;role.textContent=item.role;link.href=item.url;link.textContent='View case study ↗';
    desc.append(name,role,link);
    if(item.video){const v=document.createElement('video');v.controls=true;v.playsInline=true;v.preload='none';v.poster=item.poster;v.muted=true;v.setAttribute('aria-label','Haldiram’s Bhujia motion work');
      const details=document.createElement('details');details.className='flight-motion';
      const summary=document.createElement('summary');summary.textContent='Watch product motion';details.append(summary,v);desc.append(details);
      on(details,'toggle',()=>{if(details.open){if(!v.getAttribute('src'))v.src=item.video;}else v.pause();});
      const motion=document.createElement('a');motion.href=item.motionUrl;motion.textContent='View motion work ↗';desc.append(motion);}
    article.append(desc);q('.flight-projects').append(article);
    for(const a of desc.querySelectorAll('a'))on(a,'click',()=>{audio?.close();audio=null;});
  }
  function resize(){
    if(!renderer||!model)return;
    const w=overlay.clientWidth,h=overlay.clientHeight;
    renderer.setSize(w,h,false);model.camera.aspect=w/Math.max(1,h);model.camera.fov=w<h?64:47;model.camera.updateProjectionMatrix();
  }
  on(window,'resize',resize);
  function frame(now){
    if(disposed||phase==='error')return;
    const dt=last?Math.min((now-last)/1000,.05):0;last=now;elapsed+=dt;
    if(!document.hidden){
      if(phase==='flying'){
        const left=keys.has('a')||keys.has('arrowleft'),right=keys.has('d')||keys.has('arrowright'),up=keys.has('w')||keys.has('arrowup'),down=keys.has('s')||keys.has('arrowdown');
        const manual=left||right||up||down;
        advance(state,{x:manual?Number(right)-Number(left):touch.x||mouse.x,z:manual?Number(down)-Number(up):touch.z||mouse.z,height:Number(keys.has('e'))-Number(keys.has('q'))+heightButton},dt);
      } else if(transition){
        transition.elapsed+=dt;let t=clamp(transition.elapsed/transition.duration,0,1);const ease=t*t*(3-2*t);
        for(const k of ['x','y','z'])state[k]=T.MathUtils.lerp(transition.from[k],transition.to[k],ease);
        state.vx=state.vz=0;state.roll*=.90;state.pitch*=.90;
        if(t===1){transition=null;if(phase==='landing')openPanel();else{phase='flying';state.height=5;}}
      }
      const speed=Math.hypot(state.vx,state.vz);
      const hovering=phase==='flying'?Math.sin(elapsed*3.4)*.075:0;
      model.drone.position.set(state.x,state.y+hovering,state.z);
      model.drone.rotation.set(state.pitch,0,state.roll);
      const spin=phase==='landed'?2:phase==='landing'?9:34+speed*2.3;
      model.rotors.forEach((r,i)=>r.rotation.y+=dt*spin*(i%2?-1:1));
      const overPad=distanceToPad(state)<11.7 || Math.hypot(state.x,state.z-5)<5.7;
      model.shadow.visible=overPad && state.y<12;
      model.shadow.position.set(state.x,.15,state.z);
      model.shadow.scale.setScalar(1+state.y*.06);model.shadow.material.opacity=clamp(.28-state.y*.015,.06,.27);
      model.beacon.scale.setScalar(1+Math.sin(elapsed*2)*.012);
      const desired=new T.Vector3(state.x*.8,state.y+7.4,state.z+12.3),aim=new T.Vector3(state.x*.90, state.y*.42, state.z-9);
      const smooth=firstFrame?1:1-Math.exp(-4*dt);
      cameraPosition.lerp(desired,smooth);cameraTarget.lerp(aim,smooth);firstFrame=false;
      model.camera.position.copy(cameraPosition);model.camera.lookAt(cameraTarget);
      model.sky.position.copy(model.camera.position);
      renderer.render(model.scene,model.camera);
      audio?.motor(speed,phase!=='landed'&&phase!=='loading');
      if(now-lastHud>70){
        lastHud=now;
        q('[data-alt]').textContent=state.y.toFixed(1);
        q('[data-dist]').textContent=distanceToPad(state).toFixed(0);
        q('.flight-marker').style.left=((state.x+LIMITS.x)/(LIMITS.x*2)*100)+'%';
        q('.flight-marker').style.top=((state.z-LIMITS.far)/(LIMITS.near-LIMITS.far)*100)+'%';
        q('[data-land]').hidden=phase!=='flying'||!canLand(state);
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
    await Promise.all(foodProjects.map(async(item,i)=>{
      const texture=await loader.loadAsync(item.image);
      if(disposed){texture.dispose();return;}
      texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());textures[i]=texture;
      completed++;q('progress').value=completed;q('[data-loading]').textContent='Loaded '+(completed-1)+' of 3 artwork textures';
      overlay.style.setProperty('--rotor-speed',(1.4/(completed*completed))+'s');
    }));
    if(disposed)return null;
    model=world(renderer,textures,lite);resize();
    loading=false;q('.flight-loading').hidden=true;q('.flight-hud').hidden=false;
    state.y=.67;phase='takingoff';transition={elapsed:0,duration:1.5,from:{...state},to:{x:0,z:5,y:5}};
    audio?.effect('takeoff');
    canvas.focus();raf=requestAnimationFrame(frame);
  }catch(e){
    error('This device could not load the 3D world. The full portfolio is still available.');
    console.warn('Drone initialization:',e?.message);
  }
  return disposed?null:exit;
}
