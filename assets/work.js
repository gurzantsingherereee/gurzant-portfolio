const search = document.getElementById('work-search');
const results = document.getElementById('work-count');
const empty = document.getElementById('work-empty');
const reset = document.querySelector('.clear-query');
const buttons = [...document.querySelectorAll('[data-filter]')];
const labels = new Map(buttons.map(btn=>[btn.dataset.filter,btn.textContent.trim()]));
const normalise = s => s.normalize('NFKD').toLowerCase().replace(/[’'\u0300-\u036f]/g,'');
const projects = [...document.querySelectorAll('.project-tile')].map(card=>{
  const tags = card.dataset.cats.split(' ');
  const text = normalise([card.innerText || card.textContent,card.dataset.keywords,...tags.map(k=>labels.get(k))].join(' '));
  return {card,tags,text};
});
let category='all';
function render(persist=true) {
  const terms=normalise(search.value.trim()).split(/\s+/);
  let count=0;
  for (const {card,tags,text} of projects) {
    card.hidden = (category !== 'all' && !tags.includes(category)) || !terms.every(term=>text.includes(term));
    if (!card.hidden) count++;
  }
  results.textContent = count + (count===1?' project':' projects');
  empty.hidden = count !== 0;
  reset.hidden = category==='all' && !search.value;
  for (const btn of buttons) btn.setAttribute('aria-pressed',String(btn.dataset.filter===category));
  if (persist) {
    const link=new URL(location.href);
    if (category==='all') link.searchParams.delete('category');
    else link.searchParams.set('category',category);
    if (search.value.trim()) link.searchParams.set('q',search.value.trim());
    else link.searchParams.delete('q');
    history.replaceState(null,'',link);
  }
}
function restore() {
  const args=new URLSearchParams(location.search);
  category=labels.has(args.get('category'))?args.get('category'):'all';
  search.value=args.get('q') || '';
  render(false);
}
for (const btn of buttons) btn.addEventListener('click',()=>{category=btn.dataset.filter;render();});
search.addEventListener('input',()=>render());
reset.addEventListener('click',()=>{category='all';search.value='';render();buttons[0].focus({preventScroll:true});});
window.addEventListener('pageshow',restore);
restore();
