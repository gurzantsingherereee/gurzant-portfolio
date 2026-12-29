// Independent fixed-step movement clock. Rendering and the measured FPS governor
// still receive actual wall time. Drop stalled/background backlog instead of
// attempting a huge catch-up movement/collision step after switching tabs.
export const SIMULATION_STEP=1/60;
export const MAX_SIMULATION_STEPS=8;
export function createSimulationClock(){
 let remaining=0;
 return {
  consume(delta){
   if(!Number.isFinite(delta)||delta<=0)return 0;
   remaining=Math.min(MAX_SIMULATION_STEPS*SIMULATION_STEP,remaining+Math.min(.13,delta));
   const steps=Math.min(MAX_SIMULATION_STEPS,Math.floor((remaining+1e-9)/SIMULATION_STEP));
   remaining=Math.max(0,remaining-steps*SIMULATION_STEP);return steps;
  },
  reset(){remaining=0},
  get remainder(){return remaining}
 };
}
