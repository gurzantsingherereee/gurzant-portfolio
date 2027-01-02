const hero = document.querySelector('[data-focus-hero]');
if (hero) {
  const slides = [...hero.querySelectorAll('[data-focus-slide]')];
  const thumbs = [...hero.querySelectorAll('[data-focus-index]')];
  const visual = hero.querySelector('.focus-visual');
  const story = hero.querySelector('[data-story]');
  const caption = hero.querySelector('[data-spotlight]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let active = 0;
  function select(index) {
    const next = (index + slides.length) % slides.length;
    const slide = slides[next];
    const {project, color, ink, kind, note} = slide.dataset;
    const move = next !== active && !reduced.matches;
    active = next;
    slides.forEach((item, i) => {
      item.hidden = i !== active;
      thumbs[i].setAttribute('aria-pressed', String(i === active));
    });
    hero.style.setProperty('--focus-color', color);
    hero.style.setProperty('--focus-ink', ink);
    caption.href = slide.href;
    caption.querySelector('[data-editorial-project]').textContent = project;
    caption.querySelector('[data-kind-label]').textContent = kind;
    visual.querySelector('[data-editorial-count]').textContent =
      [active + 1, slides.length].map(n => String(n).padStart(2,'0')).join(' / ');
    story.textContent = note;
    hero.querySelector('.focus-live').textContent = project + '. ' + note;
    if (move && slide.animate) {
      const timing = {duration: 450, easing: 'cubic-bezier(.2,.78,.2,1)'};
      slide.animate([{opacity: .38, transform: 'translateY(10px) scale(.98)'}, {opacity: 1, transform: 'none'}], timing);
      story.animate([{opacity: 0, transform: 'translateY(7px)'}, {opacity: 1, transform: 'none'}], timing);
    }
  }
  select(0);
  hero.querySelector('.gallery-steps').hidden = false;
  hero.querySelectorAll('[data-step]').forEach(btn => {
    btn.addEventListener('click', () => select(active + Number(btn.dataset.step)));
  });
  thumbs.forEach((button,index) => button.addEventListener('click', () => select(index)));
  hero.addEventListener('keydown', event => {
    if (event.altKey || event.metaKey || event.ctrlKey || !event.target.closest('.focus-visual,.focus-thumbs')) return;
    const index = {ArrowLeft:active-1, ArrowRight:active+1, Home:0, End:slides.length-1}[event.key];
    if (typeof index !== 'number') return;
    event.preventDefault();
    select(index);
    if (thumbs.includes(event.target)) thumbs[active].focus({preventScroll:true});
    if (slides.includes(event.target)) slides[active].focus({preventScroll:true});
  });
  // Capture on the link itself so a normal press still navigates. Vertical scroll stays native.
  let drag;
  visual.addEventListener('pointerdown', event => {
    const slide = event.target.closest('[data-focus-slide]');
    if (!slide || !event.isPrimary || event.button !== 0) return;
    drag = {x:event.clientX, y:event.clientY, id:event.pointerId};
    slide.setPointerCapture(event.pointerId);
  });
  visual.addEventListener('pointercancel', () => { drag = null; });
  visual.addEventListener('pointerup', event => {
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
    drag = null;
    if (Math.abs(dx) < 42 || Math.abs(dx) < 1.4 * Math.abs(dy)) return;
    const block = e => { if (e.detail) e.preventDefault(); };
    visual.addEventListener('click', block, {once:true, capture:true});
    setTimeout(() => visual.removeEventListener('click', block, true), 320);
    select(active + (dx < 0 ? 1 : -1));
  });
  visual.addEventListener('dragstart', event => event.preventDefault());
}
