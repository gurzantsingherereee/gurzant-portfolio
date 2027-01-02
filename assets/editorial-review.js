/* Lightweight editorial layer; only on the normal homepage.
   Core links and artwork remain usable without JavaScript.
   Native scroll position drives a restrained chapter rule, not layout or scroll. */
const chapters=[...document.querySelectorAll('[data-editorial-chapter]')].map(rule=>({rule,section:rule.closest('section')}));
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
if(chapters.length){
  let frame=0;
  const draw=()=>{
    frame=0;
    if(reduced.matches||document.hidden)return;
    const viewport=innerHeight;
    for(const {rule,section} of chapters){
      if(!section)continue;
      const {top,height}=section.getBoundingClientRect();
      const progress=Math.max(0,Math.min(1,(viewport*.78-top)/(height+viewport*.28)));
      rule.style.setProperty('--chapter-progress',Math.round(progress*100)+'%');
    }
  };
  const schedule=()=>{if(!frame&&!reduced.matches&&!document.hidden)frame=requestAnimationFrame(draw)};
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',schedule,{passive:true});
  reduced.addEventListener?.('change',()=>{if(reduced.matches)chapters.forEach(({rule})=>rule.style.removeProperty('--chapter-progress'));else schedule()});
  document.addEventListener('visibilitychange',schedule);
  schedule();
}
