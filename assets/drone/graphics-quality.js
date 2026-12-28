// User-visible device quality governor. Samples only active flight/walk frames, never loading/hidden frames.
export const TIERS=['low','medium','high'];
export const QUALITY_SETTINGS={
 low:{pixelRatio:1,shadowSize:1024,post:false,ao:false},
 medium:{pixelRatio:1.2,shadowSize:1024,post:true,ao:false},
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
