const shelf=document.querySelector('.print-archive');
if (shelf) {
  const get=selector=>shelf.querySelector(selector);
  const all=selector=>[...shelf.querySelectorAll(selector)];
  const filterButtons=all('[data-shelf]');
  const groups=all('[data-chapter]');
  const pieces=all('[data-piece]');
  const search=get('input[type="search"]');
  const reset=get('.print-reset');
  const intro=document.querySelector('.folio-intro');
  const clean=value=>value.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g,'');
  const metadata=pieces.map(piece=> {
    const group=piece.closest('[data-chapter]');
    const tags=group.querySelector('h2').textContent+' '+piece.textContent+' '+piece.dataset.piece;
    return clean(tags+(groups.indexOf(group)<4?' Bestor India':'')+(piece.dataset.piece==='february'?' February':'')+(piece.dataset.piece==='chehre'?' Cherhe':''));
  });
  let active='all';
  function filter(save=true){
    const terms=search.value.trim().split(/\s+/).map(clean);
    let count=0;
    pieces.forEach((el,i)=>{
      el.hidden=(active!=='all' && el.dataset.category!==active)||!terms.every(term=>metadata[i].includes(term));
      if(!el.hidden)count++;
    });
    groups.forEach(group=>{group.hidden=!group.querySelector('[data-piece]:not([hidden])')});
    filterButtons.forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.shelf===active)));
    get('.print-status').textContent=count?count+(count===1?' piece':' pieces'):'No matches. Try a title, artist or product.';
    reset.hidden=count!==0;
    if(save) {
      const url=new URL(location.href);
      for(const [key,value] of [['type',active==='all'?'':active],['find',search.value.trim()]]) {
        if(value) url.searchParams.set(key,value); else url.searchParams.delete(key);
      }
      if(url.hash==='#archive')url.hash='';
      history.replaceState(null,'',url);
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
        for(const item of pieces.filter(el=>!el.hidden).slice(0,6)){
          item.animate?.([{opacity:.5,transform:'translateY(9px)'},{opacity:1,transform:'none'}],{duration:275,easing:'ease-out'});
        }
      }
    }
  }
  function restore(){
    const params=new URLSearchParams(location.search);
    active=filterButtons.find(b=>b.dataset.shelf===params.get('type'))?.dataset.shelf||'all';
    search.value=params.get('find')||'';
    filter(false);
  }
  get('.print-controls').hidden=false;
  filterButtons.forEach(button=>button.addEventListener('click',()=>{active=button.dataset.shelf;filter()}));
  search.addEventListener('input',()=>filter());
  reset.addEventListener('click',()=>{active='all';search.value='';filter();filterButtons[0].focus({preventScroll:true})});
  window.addEventListener('pageshow',restore);restore();
  const modal=get('dialog'), frame=get('.proof-frame'), img=get('.proof-frame img');
  let visible=[], focus, index, page, sheetCount;
  const zoom=value=>{
    frame.classList.toggle('is-large',value);
    get('[data-zoom]').setAttribute('aria-pressed',String(value));
    get('[data-zoom]').textContent=value?'Fit':'Zoom in';
    frame.scrollTop=frame.scrollLeft=0;
  };
  function show(){
    const a=visible[index], id=a.dataset.proof, item=a.closest('article');
    sheetCount=Number(a.dataset.pages);
    zoom(false);
    img.src='/folio/'+id+(sheetCount>1?'-'+page:'')+'.webp';
    img.alt=a.querySelector('img').alt+(sheetCount>1?', sheet '+page:'');
    get('#proof-name').textContent=item.querySelector('h3').textContent;
    get('.proof-bar a').href=item.querySelector('.print-source').href;
    get('.proof-bar span').textContent=sheetCount>1?'Sheet '+page+' / '+sheetCount:(index+1)+' / '+visible.length;
    for (const btn of all('[data-prev],[data-next]')) {
      btn.disabled=sheetCount===1&&visible.length===1;
      btn.setAttribute('aria-label',(btn.hasAttribute('data-next')?'Next':'Previous')+(sheetCount>1?' sheet':' artwork'));
    }
  }
  function move(step){
    if(sheetCount>1) page=(page-1+step+sheetCount)%sheetCount+1;
    else {index=(index+step+visible.length)%visible.length;page=1}
    show();
  }
  if(modal.showModal){
    for(const link of all('[data-proof]')) link.addEventListener('click',e=>{
      if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
      e.preventDefault();
      focus=link;
      visible=all('[data-piece]:not([hidden]) [data-proof]');
      index=visible.indexOf(link);page=1;
      show();modal.showModal();document.documentElement.classList.add('proof-open');
    });
    get('[data-prev]').addEventListener('click',()=>move(-1));
    get('[data-next]').addEventListener('click',()=>move(1));
    get('[data-dismiss]').addEventListener('click',()=>modal.close());
    const toggle=()=>zoom(!frame.classList.contains('is-large'));
    get('[data-zoom]').addEventListener('click',toggle);
    img.addEventListener('click',toggle);
    modal.addEventListener('keydown',e=>{
      if(!['ArrowRight','ArrowLeft'].includes(e.key))return;
      e.preventDefault();move(e.key==='ArrowRight'?1:-1);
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
    modal.addEventListener('close',()=>{document.documentElement.classList.remove('proof-open');img.removeAttribute('src');focus?.focus({preventScroll:true})});
  }
  const deck=intro?.querySelector('.folio-stack');
  if(deck){
    deck.disabled=false;
    let turn=0;
    deck.addEventListener('click',()=>{
      turn=(turn+1)%3;
      [...deck.querySelectorAll('img')].forEach((image,i)=>image.dataset.slot=String((i+turn)%3));
    });
  }
}
