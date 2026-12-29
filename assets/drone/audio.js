// Original synthetic sound design, created locally for AIR. No external recordings.
export function createFlightAudio(){
 const AudioContext=window.AudioContext||window.webkitAudioContext;if(!AudioContext)return null;
 let ctx,output,hum,humGain,muted=false,volume=.3,audible=true,waterGain,trafficGain,trainGain,clubGain,buffers=[],ambientSources=[],beat=0,lastBeat=0,lastBark=0,radioGain,radioStation="off",radioBeat=0,lastRadio=0;
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 try{
  ctx=new AudioContext();output=ctx.createGain();output.gain.value=volume*.18;output.connect(ctx.destination);hum=ctx.createOscillator();hum.type='triangle';hum.frequency.value=46;humGain=ctx.createGain();humGain.gain.value=0;hum.connect(humGain);humGain.connect(output);hum.start();
  const noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),data=noise.getChannelData(0);let seed=24;for(let i=0;i<data.length;i++){seed=(seed*1664525+1013904223)>>>0;data[i]=(seed/4294967295)*2-1}buffers.push(noise);
  function layer(freq,type){const s=ctx.createBufferSource();s.buffer=noise;s.loop=true;const f=ctx.createBiquadFilter();f.type=type;f.frequency.value=freq;f.Q.value=.55;const g=ctx.createGain();g.gain.value=0;s.connect(f);f.connect(g);g.connect(output);s.start();ambientSources.push(s);return g}
  waterGain=layer(340,'lowpass');trafficGain=layer(140,'bandpass');trainGain=layer(78,'lowpass');clubGain=ctx.createGain();clubGain.gain.value=0;clubGain.connect(output);radioGain=ctx.createGain();radioGain.gain.value=0;radioGain.connect(output);ctx.resume().catch(()=>{});
 }catch{ctx?.close().catch(()=>{});return null}
 function apply(){output.gain.setTargetAtTime(muted||!audible?0:volume*.18,ctx.currentTime,.05)}
 function tone(start,end,dur,level,type='sine',dest=output,at=ctx.currentTime){if(ctx.state==='closed')return;const osc=ctx.createOscillator(),g=ctx.createGain();osc.type=type;osc.frequency.setValueAtTime(start,at);osc.frequency.exponentialRampToValueAtTime(Math.max(1,end),at+dur*.85);g.gain.setValueAtTime(.001,at);g.gain.exponentialRampToValueAtTime(Math.max(.002,level),at+.018);g.gain.exponentialRampToValueAtTime(.001,at+dur);osc.connect(g);g.connect(dest);osc.start(at);osc.stop(at+dur+.02);osc.onended=()=>{osc.disconnect();g.disconnect()}}
 return {
  radio(station){radioStation=station;radioBeat=0;radioGain.gain.setTargetAtTime(station==="off"?0:.32,ctx.currentTime,.2)},mute(v){muted=v;apply()},volume(v){volume=v;apply()},visible(v){audible=v;apply();if(!v)ctx.suspend().catch(()=>{});else ctx.resume().catch(()=>{})},
  motor(speed,running){if(ctx.state==='closed')return;hum.frequency.setTargetAtTime(45+4.5*speed,ctx.currentTime,.08);humGain.gain.setTargetAtTime(running?.7:0,ctx.currentTime,.1)},
  ambient({water=0,traffic=0,train=0,dogs=0,club=0,rain=0}={}){
   if(ctx.state==='closed'||!audible)return;const now=ctx.currentTime;
   waterGain.gain.setTargetAtTime(.22*clamp(water+rain*.5,0,1),now,.2);trafficGain.gain.setTargetAtTime(.32*traffic,now,.18);trainGain.gain.setTargetAtTime(.38*train,now,.25);clubGain.gain.setTargetAtTime(.6*club,now,.35);
   if(!muted&&dogs>.45&&now-lastBark>5.2){lastBark=now;tone(140,61,.18,.3*dogs,'sawtooth');tone(180,70,.13,.13*dogs,'triangle',output,now+.23)}
   // Three original procedural radio arrangements: each uses a different tempo and original note-cell.
   if(radioStation!=='off'&&!muted){const config={pulse:{beat:.43,notes:[110,130.81,146.83,98,110,123.47,147,98],wave:'triangle'},coast:{beat:.68,notes:[82.41,110,123.47,164.81,98,123.47,146.83,110],wave:'sine'},desi:{beat:.39,notes:[98,110,130.81,98,146.83,123.47,110,82.41],wave:'triangle'}}[radioStation]||null;if(config&&now-lastRadio>=config.beat){lastRadio=now;const i=radioBeat++%8;tone(85,36,.11,i%4===0?.55:.24,'sine',radioGain);if(i%2)tone(440,160,.065,.14,'triangle',radioGain);tone(config.notes[i],config.notes[i]*.995,config.beat*.76,.17,config.wave,radioGain,now+.06)}}
   // Original sparse four-beat loop, no copied melody. The rhythm runs only near nightlife.
   if(club>.06&&!muted&&now-lastBeat>=.48){lastBeat=now;const bar=beat++%8;tone(88,36,.14,.75,'sine',clubGain);if(bar%2===1)tone(260,100,.06,.15,'triangle',clubGain);const pitches=[55,55,65.41,49,55,73.42,65.41,49];tone(pitches[bar],pitches[bar]*.99,.29,.22,'triangle',clubGain,now+.18)}
  },
  effect(type){if(muted||!audible)return;if(type==='dog-bark'){const now=ctx.currentTime;tone(145,62,.16,.35,'sawtooth');tone(180,69,.12,.15,'triangle',output,now+.23);return}const start=type==='takeoff'?75:type==='land'?180:370,end=type==='takeoff'?180:type==='land'?50:630;tone(start,end,.34,.56,'sine')},
  close(){if(ctx.state!=='closed'){output.gain.value=0;hum.stop();ambientSources.forEach(o=>o.stop());ctx.close().catch(()=>{})}}
 };
}
