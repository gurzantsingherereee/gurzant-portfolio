import {initJourney} from './journey.js';
import {W,H,sites,surface} from './geography.js';
import {makeWorld} from './scene.js';
const $=s=>document.getElementById(s),clamp=(x,l,h)=>Math.max(l,Math.min(x,h)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const geo=surface(),canvas=$('world');let world=makeWorld(canvas,geo),street=false;
const keys=new Set(),seen=new Set(),p={x:sites[0].x,z:sites[0].z+58,alt:35,yaw:0,turn:0,pitch:0,speed:0};
let target,auto=false,paused=false,t=0,stickX=0,stickY=0,timer=0,last=0,hud=-1,drag=null;
const dist=s=>Math.hypot(s.x-p.x,s.z-p.z),angle=s=>Math.atan2(s.x-p.x,p.z-s.z);
function message(txt){$('msg').textContent=txt;$('msg').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('msg').hidden=true,2200)}
function pilot(v){auto=v;$('auto').textContent=auto?'Disengage':'Autopilot';$('auto').setAttribute('aria-pressed',String(auto))}
function select(i){
 target=sites[i];pilot(false);p.pitch=0;$('title').textContent=target.name;$('role').textContent=target.role;$('dest').value=i;
 $('next').textContent=seen.has(i)?'Next stop ›':'Skip ›';hud=-1
}
select(0);
function go(i){
 select(i);Object.assign(p,{x:target.x,z:target.z+23,yaw:0,pitch:.23,speed:0,turn:0,alt:20});
 $('msg').hidden=true
}
function togglePause(){paused=!paused;$('pause').textContent=paused?'Resume':'Pause';if(paused)clear()}
$('pause').onclick=togglePause;
$('auto').onclick=()=>{if(paused)togglePause();if(dist(target)<5){next()}pilot(!auto)};
function next(){let i=target.i;do{i=(i+1)%sites.length}while(i!==target.i&&seen.has(i));select(i===target.i?(i+1)%sites.length:i)}
$('next').onclick=next;
function drawMap(el,full=false){
 const c=el.getContext('2d'),w=el.width,h=el.height,X=a=>a.x*w/W,Y=a=>a.z*h/H;
 c.drawImage(geo.canvas,0,0,w,h);c.fillStyle='#05182834';c.fillRect(0,0,w,h);
 c.strokeStyle='#ffffff21';c.lineWidth=1;c.beginPath();
 for(let a=0;a<w;a+=w/16){c.moveTo(a,0);c.lineTo(a,h);c.moveTo(0,a);c.lineTo(w,a)}c.stroke();
 let s=full?sites[+$('dest').value]:target;
 c.setLineDash([9,6]);c.strokeStyle='#ffd16a';c.lineWidth=full?4:2;c.beginPath();c.moveTo(X(p),Y(p));c.lineTo(X(s),Y(s));c.stroke();c.setLineDash([]);
 for(let a of sites){
  c.beginPath();c.arc(X(a),Y(a),full?9:3,0,7);
  c.fillStyle=seen.has(a.i)?'#66edbd':'#fff';c.fill();c.strokeStyle='#132f3b';c.lineWidth=full?3:1;c.stroke();
  if(full&&innerWidth>620&&[0,1,2,4,8,10,11,12,14,16,19,20].includes(a.i)){
   c.font='bold 20px Arial';c.lineWidth=5;c.textAlign='center';c.strokeText(a.name,X(a),Y(a)+(a.i===11?34:-18));c.fillStyle='white';c.fillText(a.name,X(a),Y(a)+(a.i===11?34:-18))
  }
 }
 c.beginPath();c.arc(X(s),Y(s),full?18:8,0,7);c.strokeStyle='#ff8f37';c.lineWidth=full?6:3;c.stroke();
 c.save();c.translate(X(p),Y(p));c.rotate(p.yaw);c.scale(full?1.4:.85,full?1.4:.85);c.beginPath();c.moveTo(0,-14);c.lineTo(10,10);c.lineTo(0,6);c.lineTo(-10,10);c.closePath();c.fillStyle='#ff6129';c.fill();c.strokeStyle='white';c.lineWidth=2;c.stroke();c.restore();
}
for(let s of sites)$('dest').add(new Option(s.name,s.i));
function details(){const s=sites[+$('dest').value];$('details').textContent=s.role+' · '+Math.round(dist(s))+' km away'+(s.pop?' · Population '+s.pop.toLocaleString('en-US'):'')+(seen.has(s.i)?' · Surveyed':'');drawMap($('large'),true)}
$('dest').onchange=details;
$('large').onclick=e=>{let b=e.target.getBoundingClientRect(),x=(e.clientX-b.left)/b.width*W,z=(e.clientY-b.top)/b.height*H;
 $('dest').value=sites.slice().sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z))[0].i;details()};
const modal=()=>street||$('journey').open||$('landings').open||$('help').open||$('atlas').open;
$('chart').onclick=$('radar').onclick=()=>{clear();$('dest').value=target.i;$('atlas').showModal();details()};
$('route').onclick=()=>{select(+$('dest').value);$('atlas').close()};
$('travel').onclick=()=>{go(+$('dest').value);$('atlas').close();if(paused)togglePause()};
$('close').onclick=()=>$('atlas').close();
$('info').onclick=()=>{clear();$('help').showModal()};
$('dismiss').onclick=()=>$('help').close();
$('reset').onclick=()=>{go(0);$('help').close();if(paused)togglePause()};
$('save').onclick=()=>{
 const bytes=new DataView(new ArrayBuffer(geo.h.length*2));
 for(let i=0;i<geo.h.length;i++)bytes.setUint16(i*2,Math.round(clamp(32768+geo.h[i]*2048,0,65535)),true);
 const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([bytes]));link.download='Drone-World-2017x1135.r16';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),3000)
};
const joy=$('pad');
function move(e){let r=joy.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,l=Math.max(30,Math.hypot(x,y));stickX=x/l;stickY=-y/l;$('knob').style.transform='translate('+stickX*30+'px,'+(-stickY*30)+'px)'}
function release(){stickX=stickY=0;$('knob').style.transform='none'}
function clear(){keys.clear();drag=null;release()}
joy.onpointerdown=e=>{pilot(false);joy.setPointerCapture(e.pointerId);move(e)};
joy.onpointermove=e=>{if(joy.hasPointerCapture(e.pointerId))move(e)};
joy.onlostpointercapture=release;
for(const b of document.querySelectorAll('[data-key]')){
 b.onpointerdown=e=>{keys.add(b.dataset.key);b.setPointerCapture(e.pointerId)};
 b.onlostpointercapture=()=>keys.delete(b.dataset.key)
}
canvas.onpointerdown=e=>{pilot(false);drag=[e.clientX,e.clientY,p.yaw,p.pitch,e.pointerId];canvas.setPointerCapture(e.pointerId)};
canvas.onpointermove=e=>{if(drag&&drag[4]===e.pointerId){p.yaw=drag[2]+(e.clientX-drag[0])*.005;p.pitch=clamp(drag[3]+(e.clientY-drag[1])*.003,-.32,.92)}};
canvas.onlostpointercapture=()=>drag=null;
addEventListener('keydown',e=>{if(modal())return;let k=e.key.toLowerCase();
 if(k===' '){e.preventDefault();if(!e.repeat)togglePause();return}
 if(k==='m'){if(!e.repeat)$('chart').click();return}
 if(['a','d','w','s','arrowleft','arrowright','arrowup','arrowdown'].includes(k)){pilot(false);e.preventDefault()}
 keys.add(k)});
addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
addEventListener('blur',clear);document.addEventListener('visibilitychange',()=>{clear();last=0});
const key=(a,b)=>+(keys.has(a)||keys.has(b));
function step(dt){
 let turn=clamp(stickX+key('d','arrowright')-key('a','arrowleft'),-1,1);
 let speed=clamp(stickY+key('w','arrowup')-key('s','arrowdown'),-1,1)*(p.plane?(keys.has('shift')?126:73):(keys.has('shift')?68:26));
 if(auto){let delta=wrap(angle(target)-p.yaw);turn=clamp(delta*2,-1,1);speed=clamp((dist(target)-2)*.85,0,68)*Math.max(0,Math.cos(delta));p.pitch+=(-p.pitch+clamp(Math.atan2(p.alt,Math.max(1,dist(target)))-.47,-.06,1.02))*(1-Math.exp(-dt*3))}
 p.turn+=(turn-p.turn)*(1-Math.exp(-dt*10));p.yaw+=p.turn*dt*(p.plane&&!auto?.94:1.48);
 p.speed+=(speed-p.speed)*(1-Math.exp(-dt*4));
 p.alt=clamp(p.alt+dt*(key('e')-key('q'))*19,17,95);
 p.x=clamp(p.x+Math.sin(p.yaw)*dt*p.speed,0,W);p.z=clamp(p.z-Math.cos(p.yaw)*dt*p.speed,0,H);
 if(dist(target)<5){
  if(auto){pilot(false);p.speed=0;p.turn=0;p.pitch=.89}
  if(!seen.has(target.i)){seen.add(target.i);$('next').textContent='Next stop ›';message(seen.size===sites.length?'Continental survey complete':target.name+' surveyed')}
 }
}
function hudUpdate(){
 let d=dist(target),a=wrap(angle(target)-p.yaw)*180/Math.PI;
 $('bearing').textContent=d<5?'✓ Surveyed · Choose next stop':(Math.abs(a)<6?'↑ On course':(a>0?'↱ Right ':'↰ Left ')+Math.round(Math.abs(a))+'°')+'  ·  '+Math.round(d)+' km';
 $('dist').textContent=d.toFixed(1)+' km';$('spd').textContent=Math.abs(p.speed).toFixed(1)+' km/s';$('alt').textContent=Math.max(p.alt,geo.height(p.x,p.z)+17).toFixed(1)+' km';
 $('count').textContent=seen.size+' / '+sites.length;
 drawMap($('mini'));
}
let fallback;
if(!world){
 $('mode').textContent='2D survey · WebGL 2 unavailable';fallback=canvas.getContext('2d');
 canvas.width=1600;canvas.height=900
}
function frame(now){
 requestAnimationFrame(frame);
 if(document.hidden||modal()||paused){last=0;return}
 if(last&&now-last<(innerWidth<740?31:15))return;
 const dt=last?Math.min(.12,(now-last)*.001):0;last=now;t+=dt;step(dt);
 if(world)world(p,target,t);else if(t-hud>.1||hud<0)drawMap(canvas);
 if(t-hud>.1||hud<0){hud=t;hudUpdate()}
}

const visitMap={0:'central',1:'villa',2:'forest',3:'tech',4:'airport',5:'beach',6:'studio',7:'village',8:'food',9:'beauty',10:'beach',11:'beach',12:'forest',13:'food',14:'forest',15:'lake-house',16:'food',17:'village',18:'village',19:'forest',20:'forest',21:'beach',22:'beach',23:'beach'};
const ports=[
 ['central','Central Square','Drone · free flight'],['walk','Walk','Meet the city on foot'],['car','Drive','Take the wheel'],['story','Career story','Five chapters from Punjab'],['airport','Ridge Airport','Terminal & runway'],['wheel','Sky Park','Observation wheel'],['water','Splash Park','Pool & slides'],['beach','West beach','People & pets'],['lake-house','Lake house','South shore'],['forest','Forest cabin','Reservoir & wildlife'],['villa','Coastal mansion','House & garden'],['village','Punjab Village','Farm & home'],['food','Old Bazaar','Food campaigns'],['tech','Downtown','Tech & appliances'],['beauty','Lakefront','Beauty campaigns'],['drinks','Night District','Drinks & identity'],['studio','Creative Quarter','Film & studio']
];
function open(d){clear();d.showModal()}
function closeAll(){for(const d of document.querySelectorAll('#survey dialog[open]'))d.close()}
function resume(){
 if(!street)return;
 street=false;$('survey').hidden=false;
 if(!world)world=makeWorld(canvas,geo);
 last=0;hud=-1;clear();$('msg').hidden=true;$('enter').focus({preventScroll:true})
}
async function launch(destination){
 if(street||!world)return;
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){closeAll();message('Reduced motion is on. Use My work to explore the campaigns.');return}
 street=true;clear();pilot(false);p.speed=0;paused=false;$('pause').textContent='Pause';
 closeAll();clearTimeout(timer);$('msg').hidden=false;$('msg').textContent='Descending into the Capital…';
 try{
  const {startDrone}=await import('../../assets/drone/world.js');
  world.dispose();world=null;$('survey').hidden=true;
  const stop=await startDrone({entry:$('enter'),runtime:{campusPrototype:true,atlas:true,skipStartHub:true,destination},onExit:resume});
  if(!stop&&street&&!document.querySelector('.drone-interface'))resume()
 }catch(e){console.warn('City load failed',e);resume();message('City load failed. Please retry or open My work.')}
}
initJourney({launch,open,gl:!!world});
$('aircraft').onclick=()=>{p.plane=!p.plane;$('aircraft').textContent=p.plane?'Drone':'Plane';message(p.plane?'Plane · faster cruise':'Drone · precision flight')};
$('enter').onclick=()=>{
 const list=$('ports');list.replaceChildren();
 const preferred=visitMap[target.i];
 for(const [id,title,sub] of ports.slice().sort((a,b)=>Number(b[0]===preferred)-Number(a[0]===preferred))){
  const b=document.createElement('button');b.textContent=title;
  if(id===preferred)b.className='cta';
  const hint=document.createElement('small');hint.textContent=sub;b.append(hint);
  b.onclick=()=>launch(id);list.append(b)
 }
 open($('landings'))
};
$('groundClose').onclick=()=>$('landings').close();
if(!world){
 $('mode').textContent='2D atlas';$('aircraft').hidden=true;$('enter').textContent='City guide';
 $('enter').onclick=()=>{$('entryNote').textContent='Street-level flight needs WebGL 2. The campaign trail and atlas are still available.';const b=document.createElement('button');b.textContent='Open campaign trail';b.onclick=()=>{$('landings').close();$('story').click()};$('ports').replaceChildren(b);open($('landings'))}
}
$('msg').hidden=true;requestAnimationFrame(frame);
