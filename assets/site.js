(() => {
  const one = (sel,scope=document) => scope.querySelector(sel);
  const list = (sel,scope=document) => Array.from(scope.querySelectorAll(sel));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  // Cursor click signature: pointer feedback, independent of clicks or navigation.
  function burst(x,y) {
    if(reduced.matches) return;
    const el=document.createElement('span');
    el.className='gs-click-burst';el.setAttribute('aria-hidden','true');
    el.style.setProperty('--click-x',x+'px');el.style.setProperty('--click-y',y+'px');
    document.body.append(el);setTimeout(()=>el.remove(),490);
  }
  document.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||!e.target.closest('a,button,summary,[role="button"]'))return;
    if(e.target.closest('[data-air-drone],.drone-interface'))return;
    burst(e.clientX,e.clientY);
  },{passive:true,capture:true});
  document.addEventListener('click',e=>{
    if(e.detail!==0||!e.target.closest('a,button,summary,[role="button"]'))return;
    const r=e.target.closest('a,button,summary,[role="button"]').getBoundingClientRect();burst(r.left+r.width/2,r.top+r.height/2);
  },{passive:true,capture:true});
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
      deck.classList.add("touched");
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

  // The subject of the layout stays fixed when a visitor changes finishes.
  const range = one('.model-browser');
  if (range) {
    const finishes = list('[data-finish]',range);
    const views = list('[data-view]',range);
    const stage = one('.layout-stage',range);
    const frames = list('figure',stage);
    const compare = one('.compare',range);
    const controls = one('.model-controls',range);
    const status = one('.layout-status',range);
    const num = n => String(n).padStart(2,'0');
    let finish=finishes[0], view=views[0], multiple=false;

    const copyBtn=one('.copy-layout',range);
    const field=one('.share-field',range);
    const copyText=one('span',copyBtn);
    let copiedTimer;

    function viewURL() {
      const url=new URL(location.href);
      url.searchParams.set('finish',finish.dataset.finish);
      url.searchParams.set('view',view.dataset.view);
      if (multiple) url.searchParams.set('compare','all');
      else url.searchParams.delete('compare');
      return url;
    }
    copyBtn.addEventListener('click',async()=>{
      const link=viewURL();
      link.search=new URLSearchParams(['finish','view','compare']
        .filter(k=>link.searchParams.has(k)).map(k=>[k,link.searchParams.get(k)]));
      link.hash='viewer';
      clearTimeout(copiedTimer);
      try {
        await navigator.clipboard.writeText(link.href);
        copyText.textContent='Copied';
        status.textContent='View link copied';
        copiedTimer=setTimeout(()=>{copyText.textContent='Copy link';},2000);
      } catch {
        field.hidden=false;
        field.value=link.href;
        field.select();
        status.textContent='Select and copy the view link';
      }
    });

    // Use the small matching product shot while a full layout is in flight.
    for (const frame of frames) {
      const art=one('img',frame);
      const thumb=one('img',finishes.find(f=>f.dataset.finish===frame.dataset.model));
      frame.style.setProperty('--finish-preview','url("'+thumb.src+'")');
      art.addEventListener('load',()=>frame.classList.remove('pending','unavailable'));
      art.addEventListener('error',()=>{
        frame.classList.remove('pending');
        frame.classList.add('unavailable');
      });
      if (!art.complete) frame.classList.add('pending');
    }

    function render(updateURL=true) {
      clearTimeout(copiedTimer);
      copyText.textContent='Copy link';
      field.hidden=true;
      const key=finish.dataset.finish, layout=view.dataset.view;
      for (const option of finishes)
        option.setAttribute('aria-pressed',String(!multiple && option===finish));
      for (const option of views)
        option.setAttribute('aria-pressed',String(option===view));
      compare.setAttribute('aria-pressed',String(multiple));
      one('span',compare).textContent=multiple?'Single view':'Compare all';
      one('.model-id',range).textContent=multiple?'All four finishes':finish.dataset.code;
      one('.view-step span',range).textContent=num(views.indexOf(view)+1)+' / '+num(views.length);
      range.classList.toggle('is-comparing',multiple);
      for (const frame of frames) {
        frame.hidden=frame.dataset.layout!==layout || (!multiple && frame.dataset.model!==key);
        if (!frame.hidden) one('img',frame).loading='eager';
      }
      const subject = multiple?'All four finishes':finish.textContent.trim()+' '+finish.dataset.code;
      status.textContent=subject+' · '+view.textContent;
      if (updateURL) history.replaceState(history.state,'',viewURL());
    }
    function restore() {
      const q=new URLSearchParams(location.search);
      finish=finishes.find(btn=>btn.dataset.finish===q.get('finish')) || finishes[0];
      view=views.find(btn=>btn.dataset.view===q.get('view')) || views[0];
      multiple=q.get('compare')==='all';
      render(false);
    }
    function selectWithKeys(options,choose) {
      options.forEach((btn,i)=>{
        btn.addEventListener('click',()=>choose(btn));
        btn.addEventListener('keydown',event=>{
          const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-1,ArrowDown:1}[event.key];
          if (!delta) return;
          event.preventDefault();
          const to=options[(i+delta+options.length)%options.length];
          to.focus({preventScroll:true});
          choose(to);
        });
      });
    }
    function step(delta) {
      view=views[(views.indexOf(view)+delta+views.length)%views.length];
      render();
    }
    selectWithKeys(finishes,btn=>{finish=btn; multiple=false; render();});
    selectWithKeys(views,btn=>{view=btn;render();});
    compare.addEventListener('click',()=>{multiple=!multiple;render();});
    list('[data-delta]',range).forEach(btn=>btn.addEventListener('click',()=>step(Number(btn.dataset.delta))));
    swipe(stage,step);
    stage.addEventListener('keydown',event=>{
      if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      const key=event.target.closest('figure')?.dataset.model;
      step(event.key==='ArrowLeft'?-1:1);
      const active=frames.find(f=>!f.hidden && f.dataset.model===key);
      if (active) one('img',active).focus({preventScroll:true});
    });
    restore();
    controls.hidden=false;
    range.classList.add('interactive');
    window.addEventListener('pageshow',restore);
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
      const current=image.closest('.layout-stage figure');
      if (current) {
        // In compare mode browse across models. In single view browse the five layouts.
        const compare=current.closest('.is-comparing');
        images=list('figure',current.parentElement)
          .filter(frame=>compare ? frame.dataset.layout===current.dataset.layout : frame.dataset.model===current.dataset.model)
          .map(frame=>one('.gallery-click',frame));
      } else {
        images=list('.gallery-click',image.closest('.track-grid, .case') || document)
          .filter(art=>!art.closest('.layout-stage'));
      }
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

// Motion is a progressive enhancement. Visible stills, native playback and
// the project links remain usable when animation or autoplay is disabled.
(() => {
  const all = (query, root = document) => Array.from(root.querySelectorAll(query));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const limited = () => reduced.matches || !!navigator.connection?.saveData;
  const observerOK = typeof IntersectionObserver === 'function';
  const symbol = playing => '<svg viewBox="0 0 24 24" aria-hidden="true" width="21" height="21"><path fill="currentColor" d="' +
    (playing ? 'M6 4h4v16H6zm8 0h4v16h-4z' : 'M6 3 L21 12 6 21 Z') + '"/></svg>';

  const track = document.querySelector('.type-track');
  if (track) {
    const toggle = document.createElement('button');
    toggle.type = 'button';
    const update = () => {
      const moving = !track.classList.contains('still');
      toggle.innerHTML = symbol(moving);
      toggle.setAttribute('aria-label', moving ? 'Pause scrolling titles' : 'Resume scrolling titles');
    };
    toggle.addEventListener('click', () => {
      track.classList.toggle('still');
      update();
    });
    update();
    track.append(toggle);
  }

  const films = all('.motion-film');
  const onScreen = new Set(), idle = new WeakSet(), pausedByViewer = new WeakSet();
  const play = film => {
    film.muted = true;
    pausedByViewer.delete(film);
    // The browser can block inline autoplay. Keep controls and poster available.
    try { film.play()?.catch(() => {}); } catch {}
  };
  function stop(film) {
    if (film.paused) return;
    idle.add(film);
    film.pause();
  }
  function sync(film) {
    const visible = !document.hidden && onScreen.has(film) && !film.closest('[hidden]');
    if (!visible) stop(film);
    else if (!limited() && !pausedByViewer.has(film) && film.paused) play(film);
  }
  for (const film of films) {
    film.muted = true;
    film.addEventListener('pause', () => {
      if (!idle.delete(film)) pausedByViewer.add(film);
    });
    film.addEventListener('play', () => pausedByViewer.delete(film));
  }
  if (observerOK && films.length) {
    const visibility = new IntersectionObserver(entries => {
      for (const {target,isIntersecting,intersectionRatio} of entries) {
        if (isIntersecting && intersectionRatio >= .19) onScreen.add(target);
        else onScreen.delete(target);
        sync(target);
      }
    }, {threshold:[0,.19]});
    films.forEach(film => visibility.observe(film));
    document.addEventListener('visibilitychange',() => films.forEach(sync));
    reduced.addEventListener?.('change',() => films.forEach(limited() ? stop : sync));
  }
  const choices = all('.take-choice');
  const takes = all('.take');
  function choose(index) {
    takes.forEach((take,i) => {
      const film = take.querySelector('video');
      choices[i].setAttribute('aria-pressed',String(i===index));
      if (index !== i) {
        stop(film);
        take.hidden = true;
      } else {
        take.hidden = false;
        play(film);
      }
    });
  }
  choices.forEach((choice,index) => {
    choice.addEventListener('click',() => choose(index));
    choice.addEventListener('keydown',event=>{
      const step = {ArrowLeft:-1,ArrowUp:-1,ArrowDown:1,ArrowRight:1}[event.key];
      if (!step) return;
      event.preventDefault();
      const next = (index + step + choices.length) % choices.length;
      choices[next].focus({preventScroll:true});
      choose(next);
    });
  });

  for (const view of all('.turn-view')) {
    const film = view.querySelector('video');
    const panel = view.querySelector('.turn-controls');
    const range = panel.querySelector('input');
    const out = panel.querySelector('output');
    const toggle = panel.querySelector('button');
    const title = film.getAttribute('aria-label');
    const updateToggle = () => {
      toggle.innerHTML = symbol(!film.paused);
      toggle.setAttribute('aria-label',(film.paused ? 'Play ' : 'Pause ')+title+' rotation');
    };
    const paint = degree => {
      out.textContent = degree + '°';
      range.value = String(degree);
      range.setAttribute('aria-valuetext',degree+' degrees');
    };
    let pending = null, dragging = null;
    function seek(value) {
      const degrees = Math.round((value%360+360)%360)%360;
      pausedByViewer.add(film);
      film.pause();
      paint(degrees);
      if (!Number.isFinite(film.duration) || film.duration <= 0) {
        if (pending===null) {
          film.preload = 'auto';
          film.load();
        }
        pending = degrees;
        return;
      }
      pending = null;
      film.currentTime = degrees/360 * film.duration;
    }
    film.addEventListener('loadedmetadata', () => {
      if (pending!==null) seek(pending);
    });
    film.addEventListener('timeupdate', () => {
      if (dragging || pending!==null || !film.duration || film.paused) return;
      paint(Math.min(359,Math.floor(film.currentTime / film.duration * 360)));
    });
    film.addEventListener('play',updateToggle);
    film.addEventListener('pause',updateToggle);
    film.addEventListener('error',() => {
      view.classList.remove('enhanced');
      film.controls = true;
      panel.hidden = true;
    });
    toggle.addEventListener('click',()=>{
      if (!film.paused) film.pause();
      else { pending=null; play(film); }
    });
    range.addEventListener('input',() => seek(range.valueAsNumber));
    film.addEventListener('pointerdown',event=>{
      if (event.button !== 0 || !event.isPrimary) return;
      dragging={x:event.clientX,degree:range.valueAsNumber,id:event.pointerId};
      film.setPointerCapture?.(event.pointerId);
    });
    film.addEventListener('pointermove',event=>{
      if (dragging?.id!==event.pointerId) return;
      const dx=event.clientX-dragging.x;
      if (Math.abs(dx)<3) return;
      seek(dragging.degree+dx/Math.max(1,film.clientWidth)*360);
    });
    for(const type of ['pointercancel','pointerup','lostpointercapture']){
      film.addEventListener(type,()=>{dragging=null;});
    }
    updateToggle();
    view.classList.add('enhanced');
    film.controls=false;
    panel.hidden=false;
  }

  if (observerOK && typeof Element.prototype.animate==='function' && !limited()) {
    const appear = new IntersectionObserver(entries=>{
      for (const item of entries) {
        if(!item.isIntersecting) continue;
        const el=item.target;
        appear.unobserve(el);
        if (limited()) continue;
        const offset = el.matches('.project-tile:nth-child(even),.gallery figure:nth-child(even)') ? 70 : 0;
        el.animate([{opacity:.45,transform:'translateY(28px)'},{opacity:1,transform:'translateY(0)'}],
          {duration:740,delay:offset,easing:'cubic-bezier(.15,.8,.25,1)',fill:'backwards'});
      }
    },{threshold:0,rootMargin:'0px 0px -4% 0px'});
    all('.project-tile,.section-title,.gallery figure,.recognition,.note-link,.service,.case-note,.jobs li,.take-choice').forEach(el=>appear.observe(el));
    if(matchMedia('(hover:hover) and (pointer:fine)').matches) {
      for(const tile of all('.project-tile')) {
        const stage=tile.querySelector('.project-stage');
        tile.addEventListener('pointermove',event=>{
          if(reduced.matches||event.pointerType!=='mouse')return;
          const box=tile.getBoundingClientRect();
          const x=(event.clientX-box.left)/box.width-.5;
          const y=(event.clientY-box.top)/box.height-.5;
          stage.style.transform='perspective(1150px) rotateX('+(-y*4)+'deg) rotateY('+(x*5)+'deg) translateY(-3px)';
        });
        tile.addEventListener('pointerleave',()=>stage.style.removeProperty('transform'));
      }
    }
  }
})();
