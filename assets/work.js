const search = document.getElementById('work-search');
const results = document.getElementById('work-count');
const activeCategory = document.getElementById('work-category');
const empty = document.getElementById('work-empty');
const reset = document.querySelector('.clear-query');
const buttons = [...document.querySelectorAll('[data-filter]')];
const labels = new Map(buttons.map(btn=>[btn.dataset.filter,(btn.getAttribute('aria-label') || btn.textContent.trim())]));
const normalise = s => s.normalize('NFKD').toLowerCase().replace(/[’'\u0300-\u036f]/g,'');
const projects = [...document.querySelectorAll('.project-tile')].map(card=>{
  const tags = card.dataset.cats.split(' ');
  const text = normalise([card.innerText || card.textContent,card.dataset.keywords,...tags.map(k=>labels.get(k))].join(' '));
  return {card,tags,text};
});
const groups=[...document.querySelectorAll('.work-group')].map(section=>({section,cards:[...section.querySelectorAll('.project-tile')]}));
let category='all';
function render(persist=true) {
  const terms=normalise(search.value.trim()).split(/\s+/);
  let count=0;
  for (const {card,tags,text} of projects) {
    card.hidden = (category !== 'all' && !tags.includes(category)) || !terms.every(term=>text.includes(term));
    if (!card.hidden) count++;
  }
  for(const {section,cards} of groups)section.hidden=cards.every(card=>card.hidden);
  results.textContent = count + (count===1?' work':' works');
  if (activeCategory) activeCategory.textContent = labels.get(category) || 'All work';
  empty.hidden = count !== 0;
  reset.hidden = category==='all' && !search.value;
  for (const btn of buttons) btn.setAttribute('aria-pressed',String(btn.dataset.filter===category));
  if (persist) {
    const link=new URL(location.href);
    // Convert legacy shares to the canonical filter state. Otherwise clearing a
    // /?type=films&find=... link silently re-applies those filters on reload.
    link.searchParams.delete('type');link.searchParams.delete('find');
    if (category==='all') link.searchParams.delete('category');
    else link.searchParams.set('category',category);
    if (search.value.trim()) link.searchParams.set('q',search.value.trim());
    else link.searchParams.delete('q');
    history.replaceState(null,'',link);
  }
}
function restore() {
  const args=new URLSearchParams(location.search);
  const old={renders:'3d',films:'motion',web:'product',brand:'identity'};
  const requested=args.get('category') || args.get('type');
  category=labels.has(requested)?requested:(old[requested]||'all');
  search.value=args.get('q') || args.get('find') || '';
  render(false);
}
for (const btn of buttons) btn.addEventListener('click',()=>{category=btn.dataset.filter;render();});
search.addEventListener('input',()=>render());
reset.addEventListener('click',()=>{category='all';search.value='';render();buttons.find(btn=>btn.dataset.filter==='all')?.focus({preventScroll:true});});
window.addEventListener('pageshow',restore);
restore();

// Reflow the filtered gallery from the previous card positions.
let previous = new Map();
const remember = () => {
  previous = new Map(projects.filter(({card})=>!card.hidden).map(({card})=>[card,card.getBoundingClientRect()]));
};
function reflow(){
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    for (const {card} of projects) {
      if (card.hidden || !card.animate) continue;
      const old = previous.get(card);
      const to = card.getBoundingClientRect();
      const from = old ? 'translate('+(old.x-to.x)+'px,'+(old.y-to.y)+'px)' : 'translateY(15px)';
      if (to.top>innerHeight || to.bottom<0) continue;
      card.animate([{transform:from,opacity:old?.width ? .83 : .36},{transform:'none',opacity:1}],
        {duration:390,easing:'cubic-bezier(.2,.8,.24,1)'});
    }
  }
}
for(const btn of [...buttons,reset]) btn.addEventListener('click',remember,true);
search.addEventListener('input',remember,true);
for(const btn of [...buttons,reset]) btn.addEventListener('click',reflow);
search.addEventListener('input',reflow);

