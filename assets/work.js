const search = document.getElementById('work-search');
const results = document.getElementById('work-count');
const activeCategory = document.getElementById('work-category');
const empty = document.getElementById('work-empty');
const reset = document.querySelector('.clear-query');
const buttons = [...document.querySelectorAll('[data-filter]')];
const scopeButtons=buttons.filter(btn=>btn.hasAttribute('data-scope'));
const masterButtons=buttons.filter(btn=>!btn.hasAttribute('data-scope'));
const labels = new Map(buttons.map(btn=>[btn.dataset.filter,(btn.getAttribute('aria-label') || btn.textContent.trim())]));
// Old granular URLs still return their original deliverable, not a silently changed broad result.
const legacy={campaign:'Ads & campaigns',pdp:'PDP design',tech:'Home & tech',aplus:'A+ content',identity:'Brand identity',product:'Web & digital',social:'Social',motion:'Motion',gif:'GIFs',ai:'AI visuals & video', '3d':'3D',banner:'Retail banners',commerce:'E-commerce',packaging:'Packaging',visuals:'Product visuals',posters:'Posters',music:'Music-video references'};
const masters={
  'brand-packaging':['identity','packaging'],
  'ecommerce':['pdp','aplus','commerce','banner'],
  'campaign-social':['campaign','social','banner','posters'],
  'motion-work':['motion','gif','music'],
  'product-3d':['3d','visuals'],
  'web-digital':['product']
};
const scopeKeys=new Set(scopeButtons.map(btn=>btn.dataset.filter));
const masterKeys=new Set(masterButtons.map(btn=>btn.dataset.filter));
const normalise = s => s.normalize('NFKD').toLowerCase().replace(/[’'\u0300-\u036f]/g,'');
const projects = [...document.querySelectorAll('.project-tile')].map(card=>{
  const tags = card.dataset.cats.split(' ');
  const text = normalise([card.innerText || card.textContent,card.dataset.keywords,...tags.map(k=>labels.get(k)||legacy[k]),...Object.entries(masters).filter(([,set])=>set.some(k=>tags.includes(k))).map(([k])=>labels.get(k))].join(' '));
  return {card,tags,text};
});
const groups=[...document.querySelectorAll('.work-group')].map(section=>({section,cards:[...section.querySelectorAll('.project-tile')]}));
const brandPanel = document.getElementById('brand-panel');
const expand = document.querySelector('.brand-switch');
const formats = [...document.querySelectorAll('[data-format]')];
const views = [...document.querySelectorAll('[data-view]')];
const gallery = document.querySelector('.work-groups');
const copy = document.querySelector('.copy-view');
const announcement = document.querySelector('.work-announcement');
const manualCopy = document.querySelector('.share-fallback');
let category='all',scope='',view='grid';

function togglePanel(open) {
  expand.setAttribute('aria-expanded',String(open));
  brandPanel.hidden = !open;
}
expand.hidden = false;
document.querySelector('.work-views').hidden = false;
copy.hidden = false;
togglePanel(false);
expand.addEventListener('click', () => togglePanel(brandPanel.hidden));
brandPanel.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    togglePanel(false);
    expand.focus();
  }
});

// Only share gallery state. Never copy unrelated URL parameters or the referring hash.
let copyTimer;
copy.addEventListener('click', async () => {
  const url = new URL(location.pathname, location.href);
  if (category !== 'all') url.searchParams.set('category', category);
  if (scope) url.searchParams.set('scope', scope);
  if (search.value.trim()) url.searchParams.set('q', search.value.trim());
  if (view === 'list') url.searchParams.set('view', view);
  const from = location.href;
  try {
    await window.navigator.clipboard.writeText(url.href);
    if (from !== location.href) return;
    announcement.textContent = 'Link copied';
    copy.querySelector('span').textContent = 'Copied';
    window.clearTimeout(copyTimer);
    copyTimer = window.setTimeout(() => copy.querySelector('span').textContent = 'Copy link', 2000);
  } catch {
    if (from !== location.href) return;
    manualCopy.hidden = false;
    const input = manualCopy.querySelector('input');
    input.value = url.href;
    input.focus();
    input.select();
  }
});
function render(persist=true) {
  manualCopy.hidden = true;
  announcement.textContent = '';
  copy.querySelector('span').textContent = 'Copy link';
  gallery.dataset.layout = view;
  for (const btn of views) btn.setAttribute('aria-pressed', String(btn.dataset.view === view));
  for (const btn of formats) btn.setAttribute('aria-pressed', String(btn.dataset.format === category));
  const more = Number(Boolean(scope)) + Number(!masterKeys.has(category));
  expand.querySelector('span').textContent = more ? 'More filters (' + more + ')' : 'More filters';
  const terms=normalise(search.value.trim()).split(/\s+/);
  let count=0;
  for (const {card,tags,text} of projects) {
    const match=category==='all'||(masters[category]||[category]).some(key=>tags.includes(key));
    card.hidden = !match || (scope && !tags.includes(scope)) || !terms.every(term=>text.includes(term));
    if (!card.hidden) count++;
  }
  const filtered=category!=='all'||!!scope||!!search.value.trim();
  gallery.classList.toggle('is-filtered',filtered);
  for(const {section,cards} of groups)section.hidden=cards.every(card=>card.hidden);
  results.textContent = count + (count===1?' work':' works');
  if (activeCategory) activeCategory.textContent = [labels.get(category)||legacy[category]||'All work',scope&&labels.get(scope)].filter(Boolean).join(' / ');
  empty.hidden = count !== 0;
  reset.hidden = !filtered;
  // A precise format may span multiple disciplines. Never highlight a broader, misleading tab.
  const visibleMaster=category;
  for (const btn of masterButtons) btn.setAttribute('aria-pressed',String(btn.dataset.filter===visibleMaster));
  for (const btn of scopeButtons) btn.setAttribute('aria-pressed',String(btn.dataset.filter===scope));
  if (persist) {
    const link=new URL(location.href);
    link.searchParams.delete('type');link.searchParams.delete('find');
    if (category==='all') link.searchParams.delete('category');
    else link.searchParams.set('category',category);
    if (view === 'list') link.searchParams.set('view',view);
    else link.searchParams.delete('view');
    if (scope) link.searchParams.set('scope',scope);
    else link.searchParams.delete('scope');
    if (search.value.trim()) link.searchParams.set('q',search.value.trim());
    else link.searchParams.delete('q');
    history.replaceState(null,'',link);
  }
}
function restore() {
  const args=new URLSearchParams(location.search);
  const old={renders:'3d',films:'motion',web:'product',brand:'identity'};
  const requested=args.get('category') || args.get('type');
  view=args.get('view') === 'list' ? 'list' : 'grid';
  const validScope=args.get('scope');
  scope=scopeKeys.has(validScope)?validScope:scopeKeys.has(requested)?requested:'';
  category=masterKeys.has(requested)||Object.hasOwn(legacy,requested)?requested:(Object.hasOwn(old, requested) ? old[requested] : 'all');
  search.value=args.get('q') || args.get('find') || '';
  render(false);
}
for (const btn of views) btn.addEventListener('click', () => { view=btn.dataset.view; render(); });
for (const btn of formats) btn.addEventListener('click', () => {
  category = category === btn.dataset.format ? 'all' : btn.dataset.format;
  render();
});
for (const btn of masterButtons) btn.addEventListener('click',()=>{category=btn.dataset.filter;render();});
for (const btn of scopeButtons) btn.addEventListener('click',()=>{scope=scope===btn.dataset.filter?'':btn.dataset.filter;render();});
search.addEventListener('input',()=>render());
reset.addEventListener('click',()=>{category='all';scope='';search.value='';render();masterButtons.find(btn=>btn.dataset.filter==='all')?.focus({preventScroll:true});});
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
for(const btn of [...buttons,...formats,reset]) btn.addEventListener('click',remember,true);
search.addEventListener('input',remember,true);
for(const btn of [...buttons,...formats,reset]) btn.addEventListener('click',reflow);
search.addEventListener('input',reflow);

