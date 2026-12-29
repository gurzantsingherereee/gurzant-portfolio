// User-visible device quality governor. Samples only active flight/walk frames, never loading/hidden frames.
export const TIERS=['low','medium','high'];
export const QUALITY_SETTINGS={
 low:{pixelRatio:1,shadowSize:1024,post:false,ao:false},
 medium:{pixelRatio:1.1,shadowSize:1024,post:false,ao:false},
 high:{pixelRatio:1.55,shadowSize:2048,post:true,ao:true}
};
// A 30 Hz ceiling cannot prove spare GPU time. Only try the next tier after
// a long stable run; an unsuccessful trial retreats and waits before trying
// again. Never choose High automatically on a phone.
export const MOBILE_AUTO_POLICY=Object.freeze({stableWindows:6,trialGoodWindows:3,trialMaxWindows:4,retrySeconds:60,minScale:.98});
export class QualityGovernor{
 constructor({mobile=false,weak=false,preferSmoothMobile=false}={}){
  this.preferSmoothMobile=mobile&&preferSmoothMobile;this.mode='auto';this.mobile=mobile;this.preferred=mobile||weak?'low':'high';this.tier=this.preferred;this.target=mobile?30:60;this.fps=null;
  this.cooldown=0;this.trial=false;this.trialWindows=0;this.trialGoodWindows=0;this.longFrames=0;this.resetWindow();this.readyDelay=2.6;
 }
 choose(mode){
  if(mode!=='auto'&&!TIERS.includes(mode))return this.tier;
  this.mode=mode;this.cooldown=0;this.trial=false;this.trialWindows=0;this.trialGoodWindows=0;this.resetWindow();this.tier=mode==='auto'?this.preferred:mode;return this.tier;
 }
 resetWindow(){
  this.samples=[];this.secs=0;this.readyDelay=1.8;this.weakWindows=0;
  this.goodWindows=0;this.trialGoodWindows=0;this.eligibleWindow=true;this.longFrames=0;
 }
 changeTier(tier,trial=false,failed=false){
  this.tier=tier;this.trial=trial;this.trialWindows=0;this.resetWindow();
  if(failed)this.cooldown=MOBILE_AUTO_POLICY.retrySeconds;
  return{fps:this.fps,changed:true,tier:this.tier};
 }
 sample(delta,active=true,{scale=NaN}={}){
  if(!active||!Number.isFinite(delta)||delta<=0){this.resetWindow();return null}
  const mobileAuto=this.mobile&&this.mode==='auto';
  if(mobileAuto){
   // Only active time consumes retry cooldown. Hidden tabs and long blocked
   // callbacks cannot manufacture enough elapsed play to re-try a failed tier.
   this.cooldown=Math.max(0,this.cooldown-Math.min(delta,.13));
   if(delta>.16&&this.tier==='medium'){
    if(++this.longFrames>=3){this.fps=Math.max(1,Math.round(1/delta));return this.changeTier('low',false,true)}
   }else this.longFrames=0;
  }
  // Three consecutive visible desktop stalls at <8fps are enough evidence to
  // retreat immediately. The ordinary 2s windows intentionally ignore long
  // callbacks, so an overloaded desktop could otherwise remain High forever.
  // Single stalls, transitions, manual quality and healthy cadence are unchanged.
  if(!this.mobile&&this.mode==='auto'&&this.tier!=='low'){
   if(delta>.125){
    if(++this.longFrames>=3){this.fps=Math.max(1,Math.round(1/delta));return this.changeTier(TIERS[TIERS.indexOf(this.tier)-1]);}
   }else this.longFrames=0;
  }
  if(delta>.75){
   const longFrames=this.longFrames;this.resetWindow();this.longFrames=longFrames;return null;
  }
  if(this.readyDelay>0){this.readyDelay-=delta;return null}
  this.samples.push(delta);this.secs+=delta;
  this.eligibleWindow=this.eligibleWindow&&Number.isFinite(scale)&&scale>=MOBILE_AUTO_POLICY.minScale&&this.cooldown===0;
  if(this.secs<2.0||this.samples.length<9)return null;
  const count=this.samples.length,avg=this.secs/count,ordered=this.samples.slice().sort((a,b)=>a-b),p90=ordered[Math.min(count-1,Math.floor(count*.90))],max=ordered.at(-1),eligible=this.eligibleWindow;
  this.fps=Math.round(1/avg);this.secs=0;this.samples=[];this.eligibleWindow=true;
  if(this.mode!=='auto')return{fps:this.fps,changed:false,tier:this.tier};
  if(mobileAuto){
   // 90th percentile tolerates the ideal 144/165 Hz display's non-integer
   // 30 Hz slots (27.8/34.7 ms or 30.3/36.4 ms) but not repeated lost frames.
   const stable=avg<=1/(this.target*.98)&&p90<=1.18/this.target&&max<=1.55/this.target,good=eligible&&stable;
   const weak=avg>1/(this.target*.86)||p90>1.42/this.target;
   if(this.tier==='low'){
    if(!this.preferSmoothMobile&&good&&++this.goodWindows>=MOBILE_AUTO_POLICY.stableWindows)return this.changeTier('medium',true);
    if(!good)this.goodWindows=0;
   }else if(this.tier==='medium'){
    if(this.trial){
     this.trialWindows++;
     this.trialGoodWindows=good?this.trialGoodWindows+1:0;
     if(weak||Number.isFinite(scale)&&scale<.90)return this.changeTier('low',false,true);
     if(this.trialGoodWindows>=MOBILE_AUTO_POLICY.trialGoodWindows){this.trial=false;this.trialWindows=0;}
     else if(this.trialWindows>=MOBILE_AUTO_POLICY.trialMaxWindows)return this.changeTier('low',false,true);
    }else{
     this.weakWindows=weak?this.weakWindows+1:0;
     if(this.weakWindows>=2)return this.changeTier('low',false,true);
    }
   }
  }else{
   // Existing desktop policy: lower only after two sustained weak windows.
   const weak=avg>1/(this.target*.76)||p90>1/(this.target*.59);
   this.weakWindows=weak?this.weakWindows+1:0;
   if(this.weakWindows>=2&&this.tier!=='low')return this.changeTier(TIERS[TIERS.indexOf(this.tier)-1]);
  }
  return{fps:this.fps,changed:false,tier:this.tier};
 }
}


// Cap actual framebuffer pixels (DPR is not CSS width), then adapt within the selected
// tier. Mobile starts low, and poor auto-mode frames can still reduce fill cost below
// Low without changing the viewpoint, collision, projects or the CSS HUD.
export class RenderBudget{
 constructor({mobile=false,weak=false,preferSmoothMobile=false}={}){this.preferSmoothMobile=mobile&&preferSmoothMobile;this.mobile=mobile;this.weak=weak;this.scale=1;this.slow=0;this.fast=0;this.longFrames=0;this.target=mobile?30:60;this.lastTier=null}
 reset(tier,force=false){if(force||tier!==this.lastTier){this.scale=1;this.slow=0;this.fast=0;this.longFrames=0;this.lastTier=tier;}}
 pixelRatio(w,h,dpr,tier='low'){
  const max=QUALITY_SETTINGS[tier].pixelRatio,cssPixels=Math.max(1,w*h);
  // Budget ~250k/400k/620k pixels on touch devices even if hardware advertises DPR 3.
  const cap=this.mobile?({low:this.preferSmoothMobile?185000:250000,medium:400000,high:620000}[tier]):this.weak?750000:({low:1200000,medium:2100000,high:3100000}[tier]);
  const base=Math.min(dpr||1,max,Math.sqrt(cap/cssPixels),this.mobile&&tier==='low'?(this.preferSmoothMobile?.75:.86):Infinity);
  return Math.max(this.preferSmoothMobile?.38:.50,Math.min(max,base*this.scale));
 }
 observe(fps,mode='auto'){
  if(mode!=='auto'||!Number.isFinite(fps)||fps<=0)return false;
  const old=this.scale;if(fps<this.target*.83){this.slow++;this.fast=0;if(this.slow>=2){this.scale=Math.max(this.preferSmoothMobile?.50:.60,this.scale*.86);this.slow=0}}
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
  const old=this.scale;this.scale=Math.max(this.preferSmoothMobile?.50:.60,this.scale*.80);return this.scale<old-.001;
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
