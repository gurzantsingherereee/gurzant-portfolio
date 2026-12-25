(() => {
  const one = (sel,scope=document) => scope.querySelector(sel);
  const list = (sel,scope=document) => Array.from(scope.querySelectorAll(sel));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const header = one('.site-head');
  const menu = one('.mobile-toggle');
  function setMenu(state) {
    document.body.classList.toggle('menu-open', state);
    menu?.setAttribute('aria-expanded', String(state));
  }
  menu?.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('click', event => {
    if (!event.target.closest('.mobile-toggle')) setMenu(false);
  });
  document.addEventListener('focusin', event => {
    if (!event.target.closest('.site-head')) setMenu(false);
  });
  if (header) {
    const update = () => header.classList.toggle('scrolled',scrollY > 8);
    window.addEventListener('scroll',update,{passive:true});
    update();
  }
  function swipe(el, change) {
    let start, skip = false;
    el.addEventListener('touchstart', event => {
      skip = false;
      start = event.touches.length === 1 ? event.touches[0] : null;
    }, {passive:true});
    el.addEventListener('touchcancel', () => { start = null; }, {passive:true});
    el.addEventListener('touchend', event => {
      if (!start) return;
      const dx = event.changedTouches[0].clientX - start.clientX;
      const dy = event.changedTouches[0].clientY - start.clientY;
      start = null;
      if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy)*1.4) {
        change(dx < 0 ? 1 : -1);
        skip = true;
        setTimeout(() => {skip = false;},360);
      }
    }, {passive:true});
    el.addEventListener('click', event => {
      if (!skip) return;
      event.preventDefault();
      event.stopPropagation();
    },true);
  }

  const deck = one('.showcase');
  if (deck) {
    const prints = list('.print',deck);
    const stack = one('.paper-stack',deck);
    const layer = one('.prints',deck);
    const seal = one('.seal',deck);
    const link = one('.deck-state a',deck);
    const current = one('.meter b',deck);
    let active = 0;
    const select = step => {
      active = (active + step + prints.length) % prints.length;
      const front = prints[active];
      const movedFocus = prints.includes(document.activeElement);
      prints.forEach((card,index) => {
        const distance = (index - active + prints.length) % prints.length;
        const pos = distance === 0 ? 'front' : distance === 1 ? 'right' : distance === prints.length-1 ? 'left' : 'away';
        card.dataset.pos = pos;
        card.tabIndex = distance ? -1 : 0;
        if (distance) card.setAttribute('aria-hidden','true');
        else card.removeAttribute('aria-hidden');
        if (pos !== 'away') one('img',card).loading='eager';
      });
      if (movedFocus) front.focus({preventScroll:true});
      seal.href = link.href = front.href;
      link.textContent = front.dataset.name;
      seal.setAttribute('aria-label', 'View ' + front.dataset.name + ' project');
      current.textContent = String(active + 1).padStart(2,'0');
    };
    for (const btn of list('[data-step]',deck)) btn.addEventListener('click', () => select(Number(btn.dataset.step)));
    for (const print of prints) print.addEventListener('click', event => {
      if (print.dataset.pos === 'front') return;
      event.preventDefault();
      select(print.dataset.pos==='left' ? -1 : 1);
    });
    deck.addEventListener('keydown',event => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        select(event.key === 'ArrowLeft' ? -1 : 1);
      }
    });
    swipe(stack,select);
    stack.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse' || reduced.matches) return;
      const box=stack.getBoundingClientRect();
      layer.style.setProperty('--mx', ((event.clientX-box.left)/box.width-.5)*16+'px');
      layer.style.setProperty('--my', ((event.clientY-box.top)/box.height-.5)*13+'px');
    });
    stack.addEventListener('pointerleave',()=>{
      layer.style.removeProperty('--mx');
      layer.style.removeProperty('--my');
    });
  }

  const modal = one('.lightbox');
  if (modal) {
    const big=one('img',modal), caption=one('.lightcap',modal);
    const closeButton=one('.close-preview',modal);
    const next=one('.next-preview',modal), previous=one('.prev-preview',modal);
    let images=[], at=0, trigger;
    function show(step=0) {
      at = (at+step+images.length)%images.length;
      const image = images[at];
      big.src = image.currentSrc || image.src;
      big.alt = image.alt;
      caption.textContent = image.alt;
    }
    function close() {
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden','true');
      document.body.classList.remove('lightbox-open');
      big.removeAttribute('src');
      trigger?.focus({preventScroll:true});
    }
    function open(image) {
      trigger=image;
      images=list('.gallery-click',image.closest('.track-grid, .case') || document);
      at=images.indexOf(image);
      const canBrowse = images.length > 1 && !image.closest('.track-grid');
      next.hidden = previous.hidden = !canBrowse;
      show();
      modal.classList.add('open');
      modal.setAttribute('aria-hidden','false');
      document.body.classList.add('lightbox-open');
      closeButton.focus({preventScroll:true});
    }
    list('.gallery-click').forEach(image=>{
      image.tabIndex=0;
      image.setAttribute('role','button');
      image.setAttribute('aria-label','Open artwork at full size: '+image.alt);
      image.addEventListener('click',()=>open(image));
      image.addEventListener('keydown', event => {
        if (event.key==='Enter'||event.key===' ') { event.preventDefault(); open(image); }
      });
    });
    closeButton.addEventListener('click',close);
    previous.addEventListener('click',()=>show(-1));
    next.addEventListener('click',()=>show(1));
    modal.addEventListener('click', e=>{ if (e.target===modal) close(); });
    swipe(big,step=>{if (!next.hidden) show(step);});
    document.addEventListener('keydown',e=>{
      if (!modal.classList.contains('open')) {
        if (e.key === 'Escape' && document.body.classList.contains('menu-open')) {
          setMenu(false); menu.focus();
        }
        return;
      }
      if (e.key==='Escape') close();
      if (!next.hidden && (e.key==='ArrowLeft'||e.key==='ArrowRight')) show(e.key==='ArrowLeft'?-1:1);
      if (e.key==='Tab') {
        const buttons = list('button:not([hidden])',modal);
        const i=buttons.indexOf(document.activeElement);
        e.preventDefault();
        buttons[(i+(e.shiftKey?-1:1)+buttons.length)%buttons.length].focus();
      }
    });
  }

  const readNote = () => {
    const note = document.getElementById(location.hash.slice(1));
    if (!note || !note.matches('details.journal-entry')) return;
    note.open=true;
    note.scrollIntoView({block:'start'});
  };
  if (one('.journal-entry')) {
    readNote();
    window.addEventListener('hashchange',readNote);
  }
  const copy = one('.copy');
  if (copy && navigator.clipboard?.writeText) {
    copy.hidden = false;
    copy.addEventListener('click',async()=>{
      const label=one('.copy-state');
      try {
        await navigator.clipboard.writeText(one('.email-row a').textContent.trim());
        label.textContent='Email copied';
      } catch {
        label.textContent='Select the email to copy it.';
      }
    });
  }
  const music = one('.to-music');
  for (const audio of list('.track-card audio')) {
    audio.addEventListener('play',()=>music?.classList.add('playing'));
    audio.addEventListener('pause',()=>music?.classList.remove('playing'));
  }
})();
