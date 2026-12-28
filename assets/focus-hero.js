const hero=document.querySelector('[data-focus-hero]');
if(hero){
 const slides=Array.from(hero.querySelectorAll('[data-focus-slide]'));
 const thumbs=Array.from(hero.querySelectorAll('[data-focus-index]'));
 const floats=Array.from(hero.querySelectorAll('[data-focus-float]'));
 const live=hero.querySelector('.focus-live');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let active=0;
 const select=index=>{
  const next=(index+slides.length)%slides.length;
  if(next!==active&&!reduced.matches)hero.dataset.impression=hero.dataset.impression==='b'?'a':'b';
  active=next;
  for(let i=0;i<slides.length;i++){
   const selected=i===active;
   slides[i].hidden=!selected;
   if(selected&&!reduced.matches){
    slides[i].classList.remove('is-entering');
    requestAnimationFrame(()=>slides[i].classList.add('is-entering'));
   }
   thumbs[i].setAttribute('aria-pressed',String(selected));
  }
  floats.forEach(product=>{product.hidden=Number(product.dataset.focusFloat)!==active;});
  hero.style.setProperty('--focus-color',slides[active].dataset.color);
  hero.style.setProperty('--focus-ink',slides[active].dataset.ink);
  live.textContent='Featured project: '+slides[active].dataset.project;
 };
 thumbs.forEach((button,index)=>{
  button.addEventListener('click',()=>select(index));
  button.addEventListener('keydown',event=>{
   if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
   event.preventDefault();
   const next=event.key==='Home'?0:event.key==='End'?slides.length-1:index+(event.key==='ArrowLeft'?-1:1);
   select(next);thumbs[active].focus({preventScroll:true});
  });
 });
 let scheduled=false,px=0,py=0;
 const clear=()=>{hero.style.setProperty('--focus-mx','0px');hero.style.setProperty('--focus-my','0px');};
 const update=()=>{scheduled=false;if(reduced.matches){clear();return;}const box=hero.getBoundingClientRect();hero.style.setProperty('--focus-mx',((px-box.left)/box.width-.5)*20+'px');hero.style.setProperty('--focus-my',((py-box.top)/box.height-.5)*18+'px');};
 hero.addEventListener('pointermove',event=>{if(event.pointerType!=='mouse'||reduced.matches||innerWidth<=780)return;px=event.clientX;py=event.clientY;if(!scheduled){scheduled=true;requestAnimationFrame(update);}});
 hero.addEventListener('pointerleave',clear);
 reduced.addEventListener?.('change',clear);
 // Mobile and trackpad touch: deliberate swipe changes the campaign without trapping scroll.
 let start=null;
 hero.querySelector('.focus-visual').addEventListener('touchstart',e=>{start=e.touches[0]||null;},{passive:true});
 hero.querySelector('.focus-visual').addEventListener('touchend',e=>{
  if(!start)return;const end=e.changedTouches[0];const dx=end.clientX-start.clientX,dy=end.clientY-start.clientY;start=null;
  if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.4)select(active+(dx<0?1:-1));
 },{passive:true});
}
