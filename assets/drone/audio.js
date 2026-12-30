// Original synthetic sound design, created locally for AIR. No external recordings.
// Context and node allocation occur only when the game calls createFlightAudio.
// The existing original procedural radio/club patterns are retained verbatim.
const clamp=(n,a,b)=>Math.max(a,Math.min(b,Number.isFinite(n)?n:a));
const RADIO=Object.freeze({
 pulse:{beat:.43,notes:[110,130.81,146.83,98,110,123.47,147,98],wave:'triangle'},
 coast:{beat:.68,notes:[82.41,110,123.47,164.81,98,123.47,146.83,110],wave:'sine'},
 desi:{beat:.39,notes:[98,110,130.81,98,146.83,123.47,110,82.41],wave:'triangle'}
});
const CLUB=[55,55,65.41,49,55,73.42,65.41,49];
const MOTORS=Object.freeze({
 drone:{base:45,slope:4.5,level:.7,wave:'triangle',harmonic:2.04,detail:.11,filter:1100},
 car:{base:28,slope:7.6,level:.45,wave:'triangle',harmonic:2.01,detail:.27,filter:650},
 bike:{base:44,slope:10,level:.51,wave:'sawtooth',harmonic:2.01,detail:.16,filter:520},
 jeep:{base:24,slope:6.2,level:.46,wave:'triangle',harmonic:2.01,detail:.30,filter:570},
 dirtbike:{base:55,slope:10.4,level:.48,wave:'sawtooth',harmonic:2.04,detail:.12,filter:570},
 boat:{base:32,slope:5.2,level:.42,wave:'triangle',harmonic:2.02,detail:.19,filter:420}
});
const MAX_VOICES=20,LOOKAHEAD=.15,MUSIC_TICK_MS=80;
export const HORN_COOLDOWN_SECONDS=.65;
// Concurrent, stable oscillator partials are original vehicle signal timbres,
// not a melody, recording, sample or copied manufacturer sound.
const HORNS=Object.freeze({
 car:{duration:.24,partials:[[392,.245,'triangle'],[466,.17,'sawtooth']]},
 bike:{duration:.17,partials:[[510,.25,'sawtooth'],[765,.075,'triangle']]},
 cycle:{duration:.18,partials:[[1180,.19,'sine'],[1690,.10,'sine']]},
 jeep:{duration:.26,partials:[[329,.24,'triangle'],[415,.15,'sawtooth']]},
 dirtbike:{duration:.18,partials:[[540,.23,'sawtooth'],[810,.07,'triangle']]},
 boat:{duration:.32,partials:[[144,.23,'sawtooth'],[288,.105,'triangle']]}
});
export const AUDIO_CHANNELS=Object.freeze(['music','effects','ambience']);
const busFor=group=>group==='radio'||group==='club'?'music':group==='ambient-bark'?'ambience':'effects';
export function createFlightAudio(){
 const win=globalThis.window,AudioContext=win?.AudioContext||win?.webkitAudioContext;if(!AudioContext)return null;
 let ctx,output,hum,humGain,engine,engineGain,motorFilter,noise,waterGain,trafficGain,trainGain,rainGain,clubGain,radioGain;
 const buses={},channelLevels={music:1,effects:1,ambience:1};
 const nodes=new Set(),sources=new Set(),voices=new Set(),counts={scheduled:0,peak:0,dropped:0,resumeAttempts:0};
 let closed=false,muted=false,volume=.3,audible=!win.document?.hidden,pendingResume=null,pendingResumes=0,radioStation='off',radioBeat=0,clubBeat=0,nextRadio=null,nextClub=null,lastBark=-Infinity,lastImpact=-Infinity,lastStep=-Infinity,lastHorn=-Infinity;
 let motorMode='drone',motorHz=45,motorLevel=0,clubLevel=0,musicTimer=null,danceOnly=false;
 const keep=n=>(nodes.add(n),n),permanent=s=>(sources.add(s),keep(s)),now=()=>ctx.currentTime;
 const playable=()=>!closed&&audible&&!muted&&volume>0&&ctx?.state==='running';
 const playableBus=channel=>playable()&&channelLevels[channel]>0;
 const safe=(fn)=>{try{return fn()}catch{return undefined}};
 function target(param,value,time=.10){
  if(closed||!param)return;
  // Replace old automation on rapid control changes; don't accumulate a
  // growing queue of setTarget events on long drives.
  const at=now();param.cancelScheduledValues(at);param.setTargetAtTime(value,at,time);
 }
 function silence(param){if(!param||closed)return;const at=now();param.cancelScheduledValues(at);param.setValueAtTime(0,at);}
 function apply(){if(closed||!output)return;if(playable())target(output.gain,volume*.18,.05);else silence(output.gain);}
 function disposeVoice(v,stop=false){
  if(!voices.delete(v))return;
  v.source.onended=null;if(stop)safe(()=>v.source.stop(now()));safe(()=>v.source.disconnect());for(const n of v.parts)safe(()=>n.disconnect());
 }
 function cancelVoices(group=null){for(const v of [...voices])if(!group||v.group===group)disposeVoice(v,true);}
 function cancelChannel(channel){for(const v of [...voices])if(busFor(v.group)===channel)disposeVoice(v,true);}
 function resetRhythm(group=null){
  if(!group||group==='radio'){nextRadio=null;radioBeat=0;}if(!group||group==='club'){nextClub=null;clubBeat=0;}
  cancelVoices(group);
 }
 function stopMusicTimer(){if(musicTimer!==null){win.clearInterval?.(musicTimer);musicTimer=null;}}
 function musicTick(){if(playableBus('music'))rhythm(now(),clubLevel);else stopMusicTimer();}
 function refreshMusicTimer(immediate=false){
  if(danceOnly||!playableBus('music')||(!RADIO[radioStation]&&clubLevel<=.06)){stopMusicTimer();return;}
  if(immediate)musicTick();
  // Audio clock scheduling is independent of a slow render/dialog frame;
  // one bounded timer is active only while a selected source can be heard.
  if(musicTimer===null&&typeof win.setInterval==='function')musicTimer=win.setInterval(musicTick,MUSIC_TICK_MS);
 }
 function channelVolume(channel,value){
  if(closed||!Object.hasOwn(channelLevels,channel)||!Number.isFinite(value))return;
  const level=clamp(value,0,1);if(level===channelLevels[channel])return;
  channelLevels[channel]=level;if(level===0){
   silence(buses[channel].gain);cancelChannel(channel);
   if(channel==='music'){resetRhythm('radio');resetRhythm('club');}
  }else target(buses[channel].gain,level,.05);
  if(channel==='music')refreshMusicTimer(level>0);
 }
 function mix(values={}){for(const channel of AUDIO_CHANNELS)if(Number.isFinite(values?.[channel]))channelVolume(channel,values[channel]);}
 function onStateChange(){if(closed)return;apply();if(ctx.state!=='running')resetRhythm();refreshMusicTimer(ctx.state==='running');}
 async function resume(force=false){
  if(closed||!audible||muted||volume<=0)return false;if(ctx.state==='running'){apply();refreshMusicTimer();return true;}
  if(pendingResume&&(!force||pendingResumes>=2))return pendingResume;
  counts.resumeAttempts++;
  // Invoke resume synchronously in the trusted event callback before any
  // await. Rejected autoplay remains a silent, fully usable game.
  try{
   const request=ctx.resume();pendingResumes++;
   const task=Promise.resolve(request).then(()=>{if(!closed){apply();refreshMusicTimer();if(!audible)safe(()=>ctx.suspend().catch(()=>{}));}return playable();},()=>false).finally(()=>{pendingResumes=Math.max(0,pendingResumes-1);if(pendingResume===task)pendingResume=null;});
   pendingResume=task;return task;
  }catch{return false}
 }
 const resumeGesture=()=>{if(!closed&&audible&&!muted&&ctx.state!=='running')resume(true)};
 const gestureEvents=['pointerdown','touchend','keydown'];
 try{
  ctx=new AudioContext();output=keep(ctx.createGain());output.gain.value=0;output.connect(ctx.destination);
  for(const channel of AUDIO_CHANNELS){const g=keep(ctx.createGain());g.gain.value=channelLevels[channel];g.connect(output);buses[channel]=g;}
  hum=permanent(ctx.createOscillator());hum.type='triangle';hum.frequency.value=45;humGain=keep(ctx.createGain());humGain.gain.value=0;
  engine=permanent(ctx.createOscillator());engine.type='sine';engine.frequency.value=90;engineGain=keep(ctx.createGain());engineGain.gain.value=0;
  motorFilter=keep(ctx.createBiquadFilter());motorFilter.type='lowpass';motorFilter.frequency.value=1100;motorFilter.Q.value=.55;
  hum.connect(humGain);humGain.connect(motorFilter);engine.connect(engineGain);engineGain.connect(motorFilter);motorFilter.connect(buses.effects);hum.start();engine.start();
  noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);const data=noise.getChannelData(0);let seed=24;for(let i=0;i<data.length;i++){seed=(seed*1664525+1013904223)>>>0;data[i]=(seed/4294967295)*2-1}
  function layer(freq,type){const s=permanent(ctx.createBufferSource());s.buffer=noise;s.loop=true;const f=keep(ctx.createBiquadFilter());f.type=type;f.frequency.value=freq;f.Q.value=.55;const g=keep(ctx.createGain());g.gain.value=0;s.connect(f);f.connect(g);g.connect(buses.ambience);s.start();return g}
  waterGain=layer(340,'lowpass');trafficGain=layer(140,'bandpass');trainGain=layer(78,'lowpass');rainGain=layer(2200,'highpass');
  clubGain=keep(ctx.createGain());clubGain.gain.value=0;clubGain.connect(buses.music);radioGain=keep(ctx.createGain());radioGain.gain.value=0;radioGain.connect(buses.music);
  ctx.addEventListener?.('statechange',onStateChange);for(const event of gestureEvents)win.addEventListener?.(event,resumeGesture,{passive:true,capture:true});
  resume();
 }catch{
  closed=true;for(const s of sources)safe(()=>s.stop());for(const n of nodes)safe(()=>n.disconnect());safe(()=>ctx?.close().catch(()=>{}));return null;
 }
 function voice(source,parts,group,at,stop){
  if(!playableBus(busFor(group))||voices.size>=MAX_VOICES){counts.dropped++;safe(()=>source.disconnect());parts.forEach(n=>safe(()=>n.disconnect()));return false;}
  const v={source,parts,group};voices.add(v);source.onended=()=>disposeVoice(v);
  try{source.start(at);source.stop(stop);counts.scheduled++;counts.peak=Math.max(counts.peak,voices.size);return true;}catch{disposeVoice(v,true);return false;}
 }
 function tone(start,end,dur,level,type='sine',dest=null,at=now(),group='effect'){
  if(!playableBus(busFor(group)))return false;if(voices.size>=MAX_VOICES){counts.dropped++;return false;}
  at=clamp(at,now(),now()+.36);dur=clamp(dur,.045,.9);const osc=ctx.createOscillator(),g=ctx.createGain();osc.type=type;
  osc.frequency.setValueAtTime(Math.max(1,start),at);osc.frequency.exponentialRampToValueAtTime(Math.max(1,end),at+dur*.85);
  g.gain.setValueAtTime(.001,at);g.gain.exponentialRampToValueAtTime(Math.max(.002,level),at+Math.min(.018,dur*.3));g.gain.exponentialRampToValueAtTime(.001,at+dur);
  osc.connect(g);g.connect(dest??buses[busFor(group)]);return voice(osc,[g],group,at,at+dur+.025);
 }
 function burst(freq,dur,level,type='lowpass',group='effect'){
  if(!playableBus(busFor(group)))return false;if(voices.size>=MAX_VOICES){counts.dropped++;return false;}
  const at=now(),s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=noise;f.type=type;f.frequency.value=freq;f.Q.value=.7;
  g.gain.setValueAtTime(.001,at);g.gain.exponentialRampToValueAtTime(Math.max(.002,level),at+.012);g.gain.exponentialRampToValueAtTime(.001,at+dur);
  s.connect(f);f.connect(g);g.connect(buses[busFor(group)]);return voice(s,[f,g],group,at,at+dur+.025);
 }
 function bark(level=1,ambient=false){const group=ambient?'ambient-bark':'bark';if(!playableBus(busFor(group)))return;const t=now();tone(145,62,.16,.35*level,'sawtooth',null,t,group);tone(180,69,.12,.15*level,'triangle',null,t+.23,group);lastBark=t;}
 function rhythm(t,club){
  if(!playableBus('music'))return;const r=RADIO[radioStation];
  // Schedule only one next beat ahead. A stalled frame or hidden tab skips
  // missed beats rather than firing a burst of accumulated old notes.
  if(r){
   if(nextRadio===null||nextRadio<t-.05)nextRadio=t+.012;
   if(nextRadio<=t+LOOKAHEAD){const at=nextRadio,i=radioBeat++%8;nextRadio+=r.beat;tone(85,36,.11,i%4===0?.55:.24,'sine',radioGain,at,'radio');if(i%2)tone(440,160,.065,.14,'triangle',radioGain,at,'radio');tone(r.notes[i],r.notes[i]*.995,r.beat*.76,.17,r.wave,radioGain,at+.06,'radio');}
  }
  if(club>.06){
   if(nextClub===null||nextClub<t-.05)nextClub=t+.012;
   if(nextClub<=t+LOOKAHEAD){const at=nextClub,bar=clubBeat++%8;nextClub+=.48;tone(88,36,.14,.75,'sine',clubGain,at,'club');if(bar%2===1)tone(260,100,.06,.15,'triangle',clubGain,at,'club');tone(CLUB[bar],CLUB[bar]*.99,.29,.22,'triangle',clubGain,at+.18,'club');}
  }else if(nextClub!==null)resetRhythm('club');
 }
 function horn(mode){
  if(!Object.hasOwn(HORNS,mode)||!playableBus('effects'))return false;
  const t=now();if(t-lastHorn<HORN_COOLDOWN_SECONDS)return false;
  const h=HORNS[mode];let played=false;
  // Fixed, simultaneous partials rather than a pitched sequence. At most
  // two bounded one-shot voices, using the existing independent effects bus.
  for(const [freq,level,wave] of h.partials)if(tone(freq,freq,h.duration,level,wave,null,t,'horn'))played=true;
  if(played)lastHorn=t;return played;
 }
 function step(speed=0,surface='ground'){
   if(!playableBus('effects'))return;const v=clamp(Math.abs(speed),0,7),t=now();if(v<.24)return;
   const every=clamp(.66-v*.085,.25,.60);if(t-lastStep<every)return;lastStep=t;
   const hard=/road|sidewalk|plaza|interior|stone/i.test(surface);burst(hard?1500:670,hard?.075:.105,clamp(.06+v*.022,.07,.19),'lowpass','footstep');
 }
 return {
  resume,channelVolume,mix,
  radio(station){
   if(closed)return;const next=Object.hasOwn(RADIO,station)?station:'off';if(next===radioStation)return;radioStation=next;resetRhythm('radio');if(next==='off')silence(radioGain.gain);else target(radioGain.gain,.32,.2);refreshMusicTimer(true);
  },
  mute(v){
   if(closed)return;muted=!!v;if(muted)resetRhythm();apply();refreshMusicTimer(!muted);if(!muted)resume(true);
  },
  volume(v){
   if(closed)return;volume=clamp(v,0,1);if(!volume)resetRhythm();apply();refreshMusicTimer(volume>0);if(volume>0)resume(true);
  },
  visible(v){
   if(closed)return;audible=!!v;if(!audible){resetRhythm();apply();refreshMusicTimer();safe(()=>ctx.suspend().catch(()=>{}));}else resume();
  },
  motor(speed=0,running=false,mode='drone'){
   if(closed)return;const m=MOTORS[mode],velocity=clamp(Math.abs(speed),0,45);
   motorLevel=m&&running?m.level:0;const nextHz=m?m.base+m.slope*velocity:45;
   if(motorMode!==mode){motorMode=mode;if(m){hum.type=m.wave;target(motorFilter.frequency,m.filter,.16);}}
   // A stable pair of oscillators follows actual game speed; neither
   // camera switching nor frame-rate changes allocate new motor sources.
   motorHz=nextHz;target(hum.frequency,nextHz,.08);target(engine.frequency,nextHz*(m?.harmonic??2),.08);target(humGain.gain,motorLevel,.10);target(engineGain.gain,motorLevel*(m?.detail??0),.10);
  },
  ambient({water=0,traffic=0,train=0,dogs=0,club=0,rain=0}={}){
   if(closed||!audible)return;const t=now(),level=x=>clamp(x,0,1);
   target(waterGain.gain,.22*level(water),.20);target(trafficGain.gain,.32*level(traffic),.18);target(trainGain.gain,.38*level(train),.25);target(rainGain.gain,.13*level(rain),.25);clubLevel=level(club);target(clubGain.gain,.6*clubLevel,.35);
   if(clubLevel<=.06&&nextClub!==null)resetRhythm('club');
   if(!playable())return;if(level(dogs)>.45&&t-lastBark>5.2)bark(level(dogs),true);refreshMusicTimer(true);
  },
  step,horn,
  danceMode(enabled){if(closed)return;danceOnly=!!enabled;resetRhythm('radio');resetRhythm('club');refreshMusicTimer(!danceOnly);},
  effect(type,{speed=0,surface='building',mode=motorMode}={}){
   if(type==='horn')return horn(mode);
   if(!playableBus('effects'))return;
   if(type==='dance-beat'){burst(1800,.045,.17,'highpass','dance-cue');return;}
   if(type==='dog-bark'){if(now()-lastBark>.28)bark();return;}
   if(type==='impact'){
    const t=now();if(t-lastImpact<.14)return;lastImpact=t;
    const strength=clamp(Math.abs(speed)/12,.12,1),hard=/vehicle|metal|guardrail/.test(surface);
    burst(hard?1700:540,.10+strength*.14,.16+strength*.36,'lowpass','impact');tone(75+strength*35,24,.10+strength*.10,.16+strength*.30,'sine',null,t,'impact');return;
   }
   if(type==='footstep'){step(speed,surface);return;}
   const start=type==='takeoff'?75:type==='land'?180:370,end=type==='takeoff'?180:type==='land'?50:630;tone(start,end,.34,.56,'sine');
  },
  metrics(){return{state:closed?'closed':ctx.state,muted,visible:audible,volume,radioStation,motorMode,motorHz,motorLevel,master:output.gain.value,activeVoices:voices.size,persistentSources:sources.size,pendingResumes,channels:{...channelLevels},voicesByChannel:Object.fromEntries(AUDIO_CHANNELS.map(c=>[c,[...voices].filter(v=>busFor(v.group)===c).length])),musicTimerActive:musicTimer!==null,...counts};},
  close(){
   if(closed)return;stopMusicTimer();resetRhythm();silence(output.gain);closed=true;for(const event of gestureEvents)win.removeEventListener?.(event,resumeGesture,true);ctx.removeEventListener?.('statechange',onStateChange);
   for(const s of sources)safe(()=>s.stop());for(const n of nodes)safe(()=>n.disconnect());sources.clear();nodes.clear();noise=null;return safe(()=>ctx.close().catch(()=>{}));
  }
 };
}
