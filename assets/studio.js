const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

// Link-only recommendations: the site never loads, embeds or proxies a recording.
function shuffleCards(grid) {
  const cards = Array.from(grid.children);
  const positions = new Map(cards.map(card => [card, card.getBoundingClientRect()]));

  // Sattolo's algorithm moves every card, even when the deck is small.
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * i);
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  grid.append(...cards);
  if (!reducedMotion.matches && grid.animate) {
    for (const card of cards) {
      card.getAnimations().forEach(animation => animation.finish());
      const before = positions.get(card);
      const after = card.getBoundingClientRect();
      const x = before.left - after.left;
      const y = before.top - after.top;
      card.animate([
        { transform: 'translate(' + x + 'px, ' + y + 'px) scale(.96)' },
        { transform: 'translate(0, 0)' }
      ], { duration: 420, easing: 'cubic-bezier(.2,.75,.25,1)' });
    }
  }
}

for (const section of document.querySelectorAll('[data-track-shuffle]')) {
  const grid = section.querySelector('.track-grid');
  const shuffle = section.querySelector('.track-shuffle');
  const status = section.querySelector('.track-status');
  shuffle.hidden = false;
  shuffle.addEventListener('click', () => {
    shuffleCards(grid);
    const titles = [...grid.querySelectorAll('h3')].map(heading => heading.textContent);
    status.textContent = 'Card order: ' + titles.join(', ');
  });
}
