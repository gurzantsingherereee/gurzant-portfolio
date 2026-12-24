const cards = [...document.querySelectorAll('.project-tile[data-cats]')];
const buttons = [...document.querySelectorAll('button[data-filter]')];
const search = document.querySelector('#work-search');
const resultCount = document.querySelector('#work-count');
const empty = document.querySelector('#work-empty');
const labels = new Map(buttons.map(button => [button.dataset.filter, button.textContent.trim()]));
const projects = cards.map(card => {
  const tags = card.dataset.cats.split(/\s+/);
  const categories = document.createElement('p');
  categories.className = 'project-categories';
  categories.textContent = tags.map(tag => labels.get(tag)).join(' · ');
  card.querySelector('.project-info > div').append(categories);
  return { card, tags, text: [card.textContent, card.dataset.keywords || ''].join(' ').toLowerCase() };
});

let category = 'all';

function render() {
  const query = search.value.toLowerCase().trim();
  let visible = 0;
  for (const { card, tags, text } of projects) {
    card.hidden = (category !== 'all' && !tags.includes(category)) || !text.includes(query);
    visible += Number(!card.hidden);
  }
  resultCount.textContent = visible + ' of ' + projects.length + ' projects';
  empty.hidden = visible !== 0;
  for (const button of buttons) {
    const active = button.dataset.filter === category;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  }
}

for (const button of buttons) {
  const tag = button.dataset.filter;
  if (tag !== 'all') {
    const count = projects.filter(project => project.tags.includes(tag)).length;
    button.textContent = labels.get(tag) + ' (' + count + ')';
  }
  button.addEventListener('click', () => {
    category = tag;
    render();
  });
}
search.addEventListener('input', render);
render();
