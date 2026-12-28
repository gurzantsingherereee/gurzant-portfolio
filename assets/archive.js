// One viewer across Work, the Bestor case study and the home screening room.
const modal=document.querySelector('dialog.proof');
if (modal?.showModal) {
  const get=selector=>modal.querySelector(selector);
  const frame=get('.proof-frame'), img=get('img'), player=get('.proof-player');
  const prev=get('[data-prev]'), next=get('[data-next]'), zoomer=get('[data-zoom]');
  const original=get('.proof-bar a'), count=get('.proof-bar span');
  const triggers=[...document.querySelectorAll('[data-preview]')];
  let items=[], index=0, page=1, pages=1, trigger;
  function zoom(value) {
    frame.classList.toggle('is-large',value);
    zoomer.setAttribute('aria-pressed',String(value));
    zoomer.textContent=value?'Fit':'Zoom in';
    frame.scrollTop=frame.scrollLeft=0;
  }
  function unload(){
    player.replaceChildren();
    player.hidden=true;
    img.removeAttribute('src');
    img.hidden=true;
    zoom(false);
  }
  function show(){
    unload();
    const item=items[index];
    const {preview:id,player:provider}=item.dataset;
    pages=Number(item.dataset.pages);
    const title=item.querySelector('h3').textContent;
    get('#proof-name').textContent=title;
    get('[data-credit]').textContent=item.querySelector('p').textContent;
    modal.dataset.format=provider||'image';
    original.href=item.href;
    original.textContent=(item.href.endsWith('.pdf')?'Open PDF':item.hostname.includes('youtube.com')?'YouTube':item.hostname.includes('instagram.com')?'Instagram':'Open Figma')+' ↗';
    zoomer.hidden=Boolean(provider);
    prev.disabled=next.disabled=pages===1&&items.length===1;
    count.textContent=pages>1?'Sheet '+page+' / '+pages:(index+1)+' / '+items.length;
    for(const button of [prev,next])button.setAttribute('aria-label',(button===prev?'Previous ':'Next ')+(pages>1?'sheet':provider?'video':'artwork'));
    if(!provider){
      img.alt=item.querySelector('img').alt+(pages>1?', sheet '+page:'');
      img.src='/folio/'+id+(pages>1?'-'+page:'')+'.webp';
      img.hidden=false;
      return;
    }
    const source=new URL(item.href);
    const embed=document.createElement('iframe');
    embed.title=title+' · '+get('[data-credit]').textContent;
    embed.allow='autoplay; encrypted-media; fullscreen; picture-in-picture; web-share';
    embed.allowFullscreen=true;
    embed.referrerPolicy='strict-origin-when-cross-origin';
    if(provider==='youtube'){
      const url=new URL('https://www.youtube-nocookie.com/embed/'+source.searchParams.get('v'));
      url.search=new URLSearchParams({autoplay:'1',playsinline:'1',rel:'0',origin:location.origin});
      embed.src=url;
    }else{
      embed.src='https://www.instagram.com'+source.pathname.replace(/\/$/,'')+'/embed/';
    }
    player.hidden=false;
    player.append(embed);
  }
  function move(step){
    if(pages>1)page=(page-1+step+pages)%pages+1;
    else {index=(index+step+items.length)%items.length;page=1}
    show();
  }
  for(const link of triggers){
    link.addEventListener('click',event=>{
      if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
      event.preventDefault();
      trigger=link;
      const group=link.closest('.film-strip,.project-grid');
      items=triggers.filter(el=>!el.hidden && group.contains(el) &&
        Boolean(el.dataset.player)===Boolean(link.dataset.player) &&
        (el.dataset.pages==='1'||el===link));
      index=items.indexOf(link);
      page=1;
      document.querySelectorAll('video,audio').forEach(v=>{if(!v.paused)v.pause()});
      modal.showModal();
      document.documentElement.classList.add('proof-open');
      show();
    });
  }
  prev.onclick=()=>move(-1);
  next.onclick=()=>move(1);
  get('[data-dismiss]').onclick=()=>modal.close();
  img.onclick=zoomer.onclick=()=>zoom(!frame.classList.contains('is-large'));
  modal.addEventListener('keydown',e=>{
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault();move(e.key==='ArrowRight'?1:-1);
    }
  });
  let swipe;
  frame.addEventListener('touchstart',e=>{swipe=e.touches.length===1?e.touches[0]:null},{passive:true});
  frame.addEventListener('touchend',e=>{
    if(!swipe||frame.classList.contains('is-large'))return;
    const dx=e.changedTouches[0].clientX-swipe.clientX,dy=e.changedTouches[0].clientY-swipe.clientY;
    if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.5)move(dx<0?1:-1);
    swipe=null;
  },{passive:true});
  modal.addEventListener('click',e=>{if(e.target===modal)modal.close()});
  modal.addEventListener('close',()=>{
    unload();
    document.documentElement.classList.remove('proof-open');
    trigger?.focus({preventScroll:true});
  });
  window.addEventListener('pagehide',()=>{if(modal.open){unload();modal.close()}});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&modal.open&&player.childElementCount&&!document.fullscreenElement)modal.close()});
}
const rail=document.querySelector('.film-strip');
if(rail){
  const [back,forward]=document.querySelectorAll('[data-slide]');
  const refresh=()=>{
    back.disabled=rail.scrollLeft<2;
    forward.disabled=rail.scrollLeft+rail.clientWidth>=rail.scrollWidth-2;
  };
  for(const b of [back,forward])b.addEventListener('click',()=>{
    const step=rail.children[1].offsetLeft-rail.children[0].offsetLeft;
    rail.scrollBy({left:step*Number(b.dataset.slide),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
  });
  rail.addEventListener('scroll',refresh,{passive:true});
  window.addEventListener('resize',refresh);
  refresh();
}
