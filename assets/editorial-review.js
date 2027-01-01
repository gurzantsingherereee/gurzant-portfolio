/* Lightweight editorial layer; only on the normal homepage.
   Core links and artwork remain usable without JavaScript.
   Native scroll position drives a restrained chapter rule, not layout or scroll. */
const hero=document.querySelector('[data-focus-hero]');
const label=hero?.querySelector('[data-editorial-project]');
const count=hero?.querySelector('[data-editorial-count]');
if(hero&&label&&count){
  const slides=[...hero.querySelectorAll('[data-focus-slide]')];
  const update=()=>{
    const active=slides.findIndex(slide=>!slide.hidden);
    if(active<0)return;
    label.textContent=slides[active].dataset.project;
    count.textContent=String(active+1).padStart(2,'0')+' / '+String(slides.length).padStart(2,'0');
  };
  update();
  // Reflect the original gallery controller, including keyboard and touch.
  const observer=new MutationObserver(update);
  slides.forEach(slide=>observer.observe(slide,{attributes:true,attributeFilter:['hidden']}));
}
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
