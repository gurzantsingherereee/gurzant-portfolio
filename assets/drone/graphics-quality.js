// User-visible device quality governor. Samples only active flight/walk frames, never loading/hidden frames.
export const TIERS=['low','medium','high'];
export const QUALITY_SETTINGS={
 low:{pixelRatio:1,shadowSize:1024,post:false,ao:false},
 medium:{pixelRatio:1.1,shadowSize:1024,post:false,ao:false},
 high:{pixelRatio:1.55,shadowSize:2048,post:true,ao:true}
};
export class QualityGovernor{
 constructor({mobile=false,weak=false}={}){
  this.mode='auto';this.preferred=mobile||weak?'low':'high';this.tier=this.preferred;this.target=mobile?30:60;this.samples=[];this.secs=0;this.weakWindows=0;this.fps=null;this.readyDelay=2.6;
 }
 choose(mode){if(mode!=='auto'&&!TIERS.includes(mode))return this.tier;this.mode=mode;this.samples=[];this.secs=0;this.weakWindows=0;this.readyDelay=1.8;this.tier=mode==='auto'?this.preferred:mode;return this.tier}
 resetWindow(){this.samples=[];this.secs=0;this.readyDelay=1.8;this.weakWindows=0}
 sample(delta,active=true){
  if(!active||!Number.isFinite(delta)||delta<=0||delta>.75){this.resetWindow();return null}
  if(this.readyDelay>0){this.readyDelay-=delta;return null}
  this.samples.push(delta);this.secs+=delta;
  if(this.secs<2.0||this.samples.length<9)return null;
  const count=this.samples.length,avg=this.secs/count,ordered=this.samples.slice().sort((a,b)=>a-b),p90=ordered[Math.min(count-1,Math.floor(count*.90))];
  this.fps=Math.round(1/avg);this.secs=0;this.samples=[];
  // Only automatically lower auto-mode, and require two sustained bad windows to avoid startup/texture spikes.
  const weak=avg>1/(this.target*.76)||p90>1/(this.target*.59);
  if(this.mode==='auto'&&weak){this.weakWindows++;if(this.weakWindows>=2&&this.tier!=='low'){this.tier=TIERS[TIERS.indexOf(this.tier)-1];this.weakWindows=0;this.readyDelay=2;return{fps:this.fps,changed:true,tier:this.tier}}}
  else this.weakWindows=0;
  return{fps:this.fps,changed:false,tier:this.tier};
 }
}


// Cap actual framebuffer pixels (DPR is not CSS width), then adapt within the selected
// tier. Mobile starts low, and poor auto-mode frames can still reduce fill cost below
// Low without changing the viewpoint, collision, projects or the CSS HUD.
export class RenderBudget{
 constructor({mobile=false,weak=false}={}){this.mobile=mobile;this.weak=weak;this.scale=1;this.slow=0;this.fast=0;this.longFrames=0;this.target=mobile?30:60;this.lastTier=null}
 reset(tier,force=false){if(force||tier!==this.lastTier){this.scale=1;this.slow=0;this.fast=0;this.longFrames=0;this.lastTier=tier;}}
 pixelRatio(w,h,dpr,tier='low'){
  const max=QUALITY_SETTINGS[tier].pixelRatio,cssPixels=Math.max(1,w*h);
  // Budget ~250k/400k/620k pixels on touch devices even if hardware advertises DPR 3.
  const cap=this.mobile?({low:250000,medium:400000,high:620000}[tier]):this.weak?750000:({low:1200000,medium:2100000,high:3100000}[tier]);
  const base=Math.min(dpr||1,max,Math.sqrt(cap/cssPixels),this.mobile&&tier==='low'?.86:Infinity);
  return Math.max(.50,Math.min(max,base*this.scale));
 }
 observe(fps,mode='auto'){
  if(mode!=='auto'||!Number.isFinite(fps)||fps<=0)return false;
  const old=this.scale;if(fps<this.target*.83){this.slow++;this.fast=0;if(this.slow>=2){this.scale=Math.max(.60,this.scale*.86);this.slow=0}}
  else if(fps>=this.target*.96){this.fast++;this.slow=0;if(this.fast>=4){this.scale=Math.min(1,this.scale+.08);this.fast=0}}
  else{this.slow=0;this.fast=0}
  return Math.abs(this.scale-old)>.001;
 }
 // A heavily overloaded visible phone may deliver <2 FPS. The ordinary FPS
 // sample rejects very long intervals as background/suspension events. Handle
 // repeated active long frames separately rather than waiting forever.
 observeFrame(delta,active,mode='auto'){
  if(!active||mode!=='auto'||!Number.isFinite(delta)||delta<=0){this.longFrames=0;return false;}
  if(delta<=.16){this.longFrames=0;return false;}
  this.longFrames++;if(this.longFrames<3)return false;this.longFrames=0;
  const old=this.scale;this.scale=Math.max(.60,this.scale*.80);return this.scale<old-.001;
 }
 frameInterval(){return 1000/this.target}
}


/**
 * RAF timestamps follow the display's cadence, not the requested frame rate.
 * Carry the ideal deadline rather than anchoring every slot to the slightly
 * late actual draw (which loses frames on 90/144/165Hz displays). The callback
 * still permits at most ONE draw. If an entire slot was missed, discard the
 * backlog and rebase instead of attempting a burst of catch-up frames.
 */
export class FramePacer {
 constructor(){this.reset()}
 reset(){this.deadline=null;this.lastDraw=null;this.interval=null}
 accept(now,interval){
  if(!Number.isFinite(now)||!Number.isFinite(interval)||interval<=0)return false;
  // RAF normally never goes backwards, but a replaced clock must rebase.
  if(this.lastDraw!==null&&now<this.lastDraw)this.reset();
  if(this.interval!==interval){
   this.interval=interval;
   this.deadline=this.lastDraw===null?now:this.lastDraw+interval;
  }
  // Sub-millisecond tolerance is for timestamp rounding, not extra FPS.
  const epsilon=Math.min(.25,interval*.015);
  if(now===this.lastDraw||now+epsilon<this.deadline)return false;
  const lateness=now-this.deadline;
  this.deadline=lateness>=interval-epsilon?now+interval:this.deadline+interval;
  this.lastDraw=now;
  return true;
 }
}
