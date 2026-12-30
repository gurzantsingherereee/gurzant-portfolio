import test from 'node:test';import assert from 'node:assert/strict';import {createFlightAudio} from '../assets/drone/audio.js';
class Param{constructor(value=0){this.value=value;this.events=[]}cancelScheduledValues(t){this.events.push(['cancel',t])}setValueAtTime(v,t){this.value=v;this.events.push(['set',v,t])}setTargetAtTime(v,t,c){this.value=v;this.events.push(['target',v,t,c])}exponentialRampToValueAtTime(v,t){this.value=v;this.events.push(['ramp',v,t])}}
class Node{constructor(ctx){this.ctx=ctx;this.frequency=new Param();this.gain=new Param();this.Q=new Param();this.disconnects=0;this.starts=0;this.stops=0;this.onended=null}connect(n){this.next=n;return n}disconnect(){this.disconnects++}start(at=0){this.starts++;this.startedAt=at}stop(at=0){this.stops++;this.stopAt=at}}
class Context{
 static instances=[];constructor(){Context.instances.push(this);this.state='suspended';this.currentTime=0;this.sampleRate=1000;this.destination={};this.nodes=[];this.resumes=[];this.resumeCount=0;this.closeCount=0;this.listeners=new Map();this.allow=false}
 node(){const n=new Node(this);this.nodes.push(n);return n}createGain(){return this.node()}createOscillator(){return this.node()}createBufferSource(){return this.node()}createBiquadFilter(){return this.node()}createBuffer(c,n){const data=new Float32Array(n);return{getChannelData(){return data}}}
 addEventListener(k,f){this.listeners.set(k,f)}removeEventListener(k,f){if(this.listeners.get(k)===f)this.listeners.delete(k)}
 resume(){this.resumeCount++;if(!this.allow)return new Promise(resolve=>this.resumes.push(resolve));this.state='running';this.resumes.splice(0).forEach(f=>f());this.listeners.get('statechange')?.();return Promise.resolve()}
 suspend(){this.state='suspended';this.listeners.get('statechange')?.();return Promise.resolve()}close(){this.closeCount++;this.state='closed';return Promise.resolve()}
 tick(t){this.currentTime=t;for(const n of this.nodes)if(n.stopAt!==undefined&&n.stopAt<=t&&n.onended)n.onended()}
}
const settle=async()=>{await Promise.resolve();await Promise.resolve();await Promise.resolve();};
function world({hidden=false}={}){const listeners=new Map(),timers=new Map();let nextTimer=0;Context.instances.length=0;globalThis.window={AudioContext:Context,document:{hidden},addEventListener(k,f){listeners.set(k,f)},removeEventListener(k,f){if(listeners.get(k)===f)listeners.delete(k)},setInterval(f,ms){const id=++nextTimer;timers.set(id,{f,ms});return id},clearInterval(id){timers.delete(id)}};return{listeners,timers,fire(k){listeners.get(k)?.()},pulse(){for(const {f} of [...timers.values()])f()}}}
test('import creates no audio; blocked resume remains quiet, trusted later gesture invokes a fresh resume and unlocks',async()=>{
 const w=world();assert.equal(Context.instances.length,0);const audio=createFlightAudio(),c=Context.instances[0];assert.equal(c.resumeCount,1);assert.equal(audio.metrics().state,'suspended');assert.equal(audio.metrics().master,0);
 audio.radio('pulse');audio.ambient({dogs:1,club:1});audio.effect('takeoff');assert.equal(audio.metrics().activeVoices,0);
 c.allow=true;w.fire('pointerdown');await settle();assert.equal(c.resumeCount,2);assert.equal(audio.metrics().state,'running');assert(audio.metrics().master>0);
 audio.ambient({dogs:1,club:1});assert(audio.metrics().activeVoices>0);await audio.close();assert.equal(w.listeners.size,0);assert.equal(c.listeners.size,0);assert.equal(c.closeCount,1);
});
test('distance ambience, separate rain and speed-driven drone/car/bike/boat pitch; walk and cycle have no engine',async()=>{
 const w=world(),audio=createFlightAudio(),c=Context.instances[0];c.allow=true;w.fire('keydown');await settle();
 const before=audio.metrics().persistentSources;audio.motor(0,true,'drone');const drone=audio.metrics().motorHz;audio.motor(12,true,'drone');assert(audio.metrics().motorHz>drone);
 audio.motor(12,true,'car');const car=audio.metrics().motorHz;assert.equal(audio.metrics().motorMode,'car');audio.motor(0,true,'car');assert(audio.metrics().motorHz<car);
 audio.motor(7,true,'bike');assert(audio.metrics().motorHz>70);audio.motor(7,true,'boat');assert(audio.metrics().motorHz<70);
 audio.motor(0,true,'walk');assert.equal(audio.metrics().motorLevel,0);audio.motor(3,true,'cycle');assert.equal(audio.metrics().motorLevel,0);assert.equal(audio.metrics().persistentSources,before);
 audio.ambient({water:1,traffic:.5,train:.6,rain:1});const amounts=c.nodes.filter(n=>n.gain.events.some(e=>e[0]==='target')).map(n=>n.gain.value);for(const v of [.22,.16,.228,.13])assert(amounts.some(a=>Math.abs(a-v)<1e-6),JSON.stringify(amounts));
 audio.ambient({});assert(c.nodes.filter(n=>n.gain.events.some(e=>e[0]==='target'&&e[1]===0)).length>=4);await audio.close();
});
test('mute, zero volume, hidden tab and radio switch cancel queued tones; resumed audio no catch-up voices',async()=>{
 const w=world(),audio=createFlightAudio(),c=Context.instances[0];c.allow=true;w.fire('touchend');await settle();audio.radio('pulse');audio.ambient({club:1,dogs:1});assert(audio.metrics().activeVoices>0);
 audio.mute(true);assert.equal(audio.metrics().master,0);assert.equal(audio.metrics().activeVoices,0);audio.effect('impact',{speed:10});assert.equal(audio.metrics().activeVoices,0);
 audio.mute(false);audio.ambient({club:1});assert(audio.metrics().activeVoices>0);audio.radio('coast');const remaining=audio.metrics().activeVoices;assert(remaining>0);audio.radio('off');audio.ambient({});assert.equal(audio.metrics().activeVoices,0);
 audio.radio('pulse');audio.ambient({club:1});audio.visible(false);assert.equal(audio.metrics().activeVoices,0);assert.equal(audio.metrics().master,0);assert.equal(audio.metrics().state,'suspended');c.tick(100);audio.ambient({club:1,dogs:1});assert.equal(audio.metrics().activeVoices,0);
 audio.visible(true);await settle();audio.ambient({club:1,dogs:1});assert(audio.metrics().activeVoices<=8);
 audio.volume(0);assert.equal(audio.metrics().master,0);assert.equal(audio.metrics().activeVoices,0);audio.volume(.8);assert.equal(audio.metrics().master,.8*.18);
 await audio.close();assert.equal(audio.metrics().persistentSources,0);assert.equal(audio.metrics().activeVoices,0);assert.equal(audio.metrics().state,'closed');await audio.close();assert.equal(c.closeCount,1);
});
test('bounded procedural one-shots and footstep/impact cooldown, all nodes disconnect on Exit',async()=>{
 const w=world(),audio=createFlightAudio(),c=Context.instances[0];c.allow=true;w.fire('pointerdown');await settle();
 audio.effect('impact',{speed:8,surface:'vehicle'});assert.equal(audio.metrics().activeVoices,2);audio.effect('impact',{speed:10});assert.equal(audio.metrics().activeVoices,2);
 audio.step(2,'sidewalk');assert.equal(audio.metrics().activeVoices,3);audio.step(2,'sidewalk');assert.equal(audio.metrics().activeVoices,3);
 for(let i=0;i<200;i++)audio.effect('arrival');assert(audio.metrics().activeVoices<=20);assert.equal(audio.metrics().peak,20);c.tick(2);assert.equal(audio.metrics().activeVoices,0);
 await audio.close();assert(c.nodes.every(n=>n.disconnects>0));const scheduled=audio.metrics().scheduled;audio.effect('arrival');audio.motor(10,true,'car');audio.ambient({club:1});assert.equal(audio.metrics().scheduled,scheduled);
});
test('hidden initial mount and unsupported environments stay silent and recover only after explicit visibility/gesture',async()=>{
 globalThis.window={};assert.equal(createFlightAudio(),null);const w=world({hidden:true}),audio=createFlightAudio(),c=Context.instances[0];assert.equal(c.resumeCount,0);w.fire('pointerdown');assert.equal(c.resumeCount,0);audio.visible(true);assert.equal(c.resumeCount,1);c.allow=true;w.fire('keydown');await settle();assert.equal(audio.metrics().state,'running');await audio.close();
});

test('permanently pending browser resume cannot accumulate unbounded requests on game input',async()=>{
 const w=world(),audio=createFlightAudio(),c=Context.instances[0];for(let i=0;i<100;i++)w.fire('pointerdown');assert.equal(c.resumeCount,2);assert.equal(audio.metrics().pendingResumes,2);assert.equal(audio.metrics().master,0);await audio.close();
});

test('three separate signal paths, category zero cancels only its own voices and global mute preserves the mix',async()=>{
 const w=world(),audio=createFlightAudio(),c=Context.instances[0];c.allow=true;w.fire('pointerdown');await settle();
 const [master,music,effects,ambience]=c.nodes;
 assert.equal(music.next,master);assert.equal(effects.next,master);assert.equal(ambience.next,master);assert.equal(master.next,c.destination);
 audio.radio('pulse');audio.ambient({water:1,traffic:.7,train:.45,rain:1,dogs:1,club:1});audio.motor(9,true,'car');audio.effect('impact',{speed:9});audio.step(2,'sidewalk');
 let m=audio.metrics();assert(m.voicesByChannel.music>0&&m.voicesByChannel.ambience>0&&m.voicesByChannel.effects>0);
 assert(c.nodes.some(n=>n.next===effects&&n.frequency.events.some(e=>e[0]==='target')),'motor filter reaches effects bus');
 const old=m.voicesByChannel;audio.channelVolume('music',0);
 assert.equal(music.gain.value,0);assert.equal(audio.metrics().voicesByChannel.music,0);assert.equal(audio.metrics().voicesByChannel.effects,old.effects);assert.equal(audio.metrics().voicesByChannel.ambience,old.ambience);
 audio.channelVolume('ambience',0);assert.equal(ambience.gain.value,0);assert.equal(audio.metrics().voicesByChannel.ambience,0);assert.equal(audio.metrics().voicesByChannel.effects,old.effects);
 audio.channelVolume('effects',0);assert.equal(effects.gain.value,0);assert.equal(audio.metrics().activeVoices,0);
 c.tick(8);audio.ambient({dogs:1,club:1,rain:1});audio.effect('impact',{speed:8});audio.step(3,'road');assert.equal(audio.metrics().activeVoices,0);
 audio.mix({music:.4,effects:.65,ambience:.2});assert.deepEqual(audio.metrics().channels,{music:.4,effects:.65,ambience:.2});assert.equal(music.gain.value,.4);assert.equal(effects.gain.value,.65);assert.equal(ambience.gain.value,.2);
 audio.channelVolume('bad',0);audio.channelVolume('effects',NaN);assert.equal(effects.gain.value,.65);
 audio.mute(true);assert.equal(master.gain.value,0);assert.deepEqual(audio.metrics().channels,{music:.4,effects:.65,ambience:.2});assert.equal(w.timers.size,0);
 audio.mute(false);assert.equal(master.gain.value,.054);assert.equal(w.timers.size,1);assert.deepEqual(audio.metrics().channels,{music:.4,effects:.65,ambience:.2});await audio.close();assert.equal(w.timers.size,0);
});
test('one music timer schedules original patterns without frame updates, skips stalled beats and stops on channel zero, hidden or Exit',async()=>{
 const w=world(),audio=createFlightAudio(),c=Context.instances[0];c.allow=true;w.fire('pointerdown');await settle();assert.equal(w.timers.size,0);
 audio.radio('pulse');assert.equal(w.timers.size,1);assert([...w.timers.values()].every(t=>t.ms===80));
 const first=audio.metrics().scheduled;c.tick(.45);w.pulse();assert(audio.metrics().scheduled>first,'radio progressed without any ambient render calls');
 audio.ambient({club:1});assert.equal(w.timers.size,1);const before=audio.metrics().scheduled;c.tick(200);w.pulse();assert(audio.metrics().scheduled-before<=6,'no catch-up burst after stalled frame');
 audio.channelVolume('music',0);assert.equal(w.timers.size,0);assert.equal(audio.metrics().voicesByChannel.music,0);
 audio.channelVolume('music',1);assert.equal(w.timers.size,1);audio.visible(false);assert.equal(w.timers.size,0);audio.visible(true);await settle();assert.equal(w.timers.size,1);
 audio.radio('off');audio.ambient({});assert.equal(w.timers.size,0);audio.radio('desi');assert.equal(w.timers.size,1);await audio.close();assert.equal(w.timers.size,0);
});
test('original horn uses effects only, mode-specific stable concurrent tones, cooldown and complete cleanup',async()=>{
 const w=world(),audio=createFlightAudio(),c=Context.instances[0];c.allow=true;w.fire('keydown');await settle();
 assert.equal(audio.horn('walk'),false);assert.equal(audio.horn('drone'),false);assert.equal(audio.horn('__proto__'),false);
 const before=audio.metrics().scheduled;assert.equal(audio.horn('car'),true);assert.equal(audio.metrics().scheduled-before,2);
 assert.equal(audio.metrics().voicesByChannel.effects,2);assert.equal(audio.metrics().voicesByChannel.music,0);assert.equal(audio.metrics().voicesByChannel.ambience,0);
 const stable=c.nodes.filter(n=>n.frequency.events.some(e=>e[0]==='set'&&e[1]>=300));assert.equal(stable.length,2);
 const carFreq=stable.map(n=>n.frequency.events.find(e=>e[0]==='set')[1]);assert.deepEqual(carFreq,[392,466]);assert(stable.every(n=>n.frequency.events.find(e=>e[0]==='ramp')[1]===n.frequency.events.find(e=>e[0]==='set')[1]));
 for(let i=1;i<650;i++){c.tick(i/1000);assert.equal(audio.horn('bike'),false)}assert.equal(audio.metrics().scheduled,before+2);
 c.tick(.65);assert.equal(audio.effect('horn',{mode:'bike'}),true);assert.equal(audio.metrics().scheduled,before+4);
 audio.channelVolume('effects',0);assert.equal(audio.metrics().activeVoices,0);c.tick(1.4);assert.equal(audio.horn('boat'),false);
 audio.channelVolume('effects',1);assert.equal(audio.horn('boat'),true);audio.mute(true);assert.equal(audio.metrics().activeVoices,0);c.tick(2.2);assert.equal(audio.horn('cycle'),false);
 audio.mute(false);assert.equal(audio.horn('cycle'),true);audio.visible(false);assert.equal(audio.metrics().activeVoices,0);c.tick(3.5);assert.equal(audio.horn('car'),false);
 audio.visible(true);await settle();assert.equal(audio.horn('car'),true);await audio.close();assert.equal(audio.metrics().activeVoices,0);assert.equal(audio.horn('boat'),false);assert(c.nodes.every(n=>n.disconnects>0));assert.equal(w.timers.size,0);
});
test('optional dance clock pauses existing music without changing selection, uses original effect click, mute respected, no timer leak',async()=>{
 const w=world(),audio=createFlightAudio(),c=Context.instances[0];c.allow=true;w.fire('keydown');await settle();audio.radio('pulse');audio.ambient({club:1});assert.equal(w.timers.size,1);assert(audio.metrics().voicesByChannel.music>0);
 audio.danceMode(true);assert.equal(audio.metrics().radioStation,'pulse');assert.equal(audio.metrics().voicesByChannel.music,0);assert.equal(w.timers.size,0);audio.ambient({club:0});audio.effect('dance-beat');assert.equal(audio.metrics().voicesByChannel.effects,1);assert.equal(audio.metrics().voicesByChannel.music,0);audio.mute(true);audio.effect('dance-beat');assert.equal(audio.metrics().activeVoices,0);audio.mute(false);assert.equal(w.timers.size,0);audio.danceMode(false);audio.ambient({club:1});assert.equal(w.timers.size,1);assert.equal(audio.metrics().radioStation,'pulse');await audio.close();assert.equal(w.timers.size,0);
});
