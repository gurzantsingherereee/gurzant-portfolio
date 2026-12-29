// Optional 20-minute scene time cycle. The explicit Sunset/Day/Night presets
// remain the default controls and the clock pauses when the scene is hidden.
export const DAY_CYCLE_SECONDS=1200;
const STAGES=['sunset','night','day'];
const STAGE_SECONDS=DAY_CYCLE_SECONDS/STAGES.length;
const TRANSITION_SECONDS=100;
const smooth=t=>t*t*(3-2*t);
export function cycleSample(seconds=0){
 const x=((Number.isFinite(seconds)?seconds:0)%DAY_CYCLE_SECONDS+DAY_CYCLE_SECONDS)%DAY_CYCLE_SECONDS;
 const i=Math.floor(x/STAGE_SECONDS), local=x-i*STAGE_SECONDS;
 const mix=smooth(Math.max(0,(local-STAGE_SECONDS+TRANSITION_SECONDS)/TRANSITION_SECONDS));
 return {from:STAGES[i],to:STAGES[(i+1)%STAGES.length],mix,preset:mix>=.5?STAGES[(i+1)%STAGES.length]:STAGES[i]};
}
export function createDayCycle(){
 let seconds=0,mode='sunset',last=-Infinity;
 return{
  set(next){if(!['cycle',...STAGES].includes(next))next='sunset';if(mode!==next){mode=next;if(next==='cycle')seconds=0;}last=-Infinity;},
  tick(dt,active=true){if(mode!=='cycle'||!active)return null;
   // Use the visible active wall clock, not a simulation timestep; bound gaps
   // so suspension or a slow compile cannot fast-forward the whole day.
   seconds=(seconds+Math.min(1,Math.max(0,Number.isFinite(dt)?dt:0)))%DAY_CYCLE_SECONDS;
   if(seconds>=last&&seconds-last<.2)return null;last=seconds;return cycleSample(seconds);
  },
  sample(){return mode==='cycle'?cycleSample(seconds):{from:mode,to:mode,mix:0,preset:mode}},
  get mode(){return mode;},get seconds(){return seconds;}
 };
}
