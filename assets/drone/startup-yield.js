// Yield real startup stages without depending exclusively on a rendering
// callback: a throttled or temporarily stalled compositor may never deliver
// requestAnimationFrame even though JavaScript can build the next stage.
export function waitForStartupPaint(signal,{requestFrame=requestAnimationFrame,cancelFrame=cancelAnimationFrame,schedule=setTimeout,unschedule=clearTimeout,maxWaitMs=120}={}){
 return new Promise(resolve=>{
  if(signal?.aborted){resolve(false);return;}
  let frame=null,deadline=null,paintTimer=null,settled=false;
  const finish=ok=>{
   if(settled)return;settled=true;
   if(frame!==null)cancelFrame(frame);
   if(deadline!==null)unschedule(deadline);
   if(paintTimer!==null)unschedule(paintTimer);
   signal?.removeEventListener('abort',abort);
   resolve(ok);
  };
  const abort=()=>finish(false);
  signal?.addEventListener('abort',abort,{once:true});
  deadline=schedule(()=>finish(true),maxWaitMs);
  frame=requestFrame(()=>{frame=null;paintTimer=schedule(()=>finish(true),0)});
 });
}
