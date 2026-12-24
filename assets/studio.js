const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

function formatTime(seconds) {
  return Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
}

function setupPlayer(card, audio, players, section) {
  const title = card.querySelector('h3').textContent;
  const elapsed = card.querySelector('.track-elapsed');
  const art = card.querySelector('img');
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'track-toggle';
  button.setAttribute('aria-label', 'Play ' + title);
  card.querySelector('.track-meta').append(button);

  const seek = document.createElement('input');
  seek.className = 'track-seek';
  seek.type = 'range';
  seek.min = '0';
  seek.step = '0.1';
  seek.value = '0';
  seek.disabled = true;
  seek.setAttribute('aria-label', 'Seek in ' + title);
  card.querySelector('.track-footer').before(seek);

  // Keep media attached to a stable parent while the cards move between slots.
  audio.controls = false;
  section.append(audio);

  const useFallback = () => { art.hidden = true; };
  art.addEventListener('error', useFallback);
  if (art.complete && !art.naturalWidth) useFallback();

  function updateProgress() {
    if (!Number.isFinite(audio.duration) || audio.duration <= 0) return;
    const position = audio.ended ? 0 : audio.currentTime;
    seek.disabled = false;
    seek.max = audio.duration;
    seek.value = position;
    seek.style.setProperty('--played', (100 * position / audio.duration) + '%');
    seek.setAttribute('aria-valuetext', formatTime(position) + ' of ' + formatTime(audio.duration));
    elapsed.textContent = formatTime(position) + ' / ';
  }

  function reflectPlayback() {
    const playing = !audio.paused && !audio.ended && !audio.error;
    card.classList.toggle('is-playing', playing);
    button.setAttribute('aria-label', (playing ? 'Pause ' : 'Play ') + title);
  }

  function showError() {
    reflectPlayback();
    if (card.querySelector('.track-error')) return;
    const message = document.createElement('p');
    message.className = 'track-error';
    message.setAttribute('role', 'alert');
    message.textContent = 'Audio unavailable. Retry or open this track on Spotify.';
    card.append(message);
  }

  button.addEventListener('click', async () => {
    if (!audio.paused && !audio.error) {
      audio.pause();
      return;
    }
    for (const other of players) {
      if (other !== audio && !other.paused) other.pause();
    }
    card.querySelector('.track-error')?.remove();
    if (audio.error || audio.networkState === HTMLMediaElement.NETWORK_NO_SOURCE) audio.load();
    try {
      await audio.play();
    } catch (error) {
      if (error.name !== 'AbortError') showError();
    }
  });

  seek.addEventListener('input', () => {
    audio.currentTime = Number(seek.value);
    updateProgress();
  });
  audio.addEventListener('loadedmetadata', updateProgress);
  audio.addEventListener('timeupdate', updateProgress);
  audio.addEventListener('play', reflectPlayback);
  audio.addEventListener('pause', reflectPlayback);
  audio.addEventListener('ended', () => {
    reflectPlayback();
    updateProgress();
  });
  audio.addEventListener('error', showError);
  audio.querySelector('source').addEventListener('error', showError);
}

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
  const players = [...grid.querySelectorAll('audio')];
  for (const audio of players) {
    setupPlayer(audio.closest('.track-card'), audio, players, section);
  }
  shuffle.hidden = false;
  shuffle.addEventListener('click', () => {
    shuffleCards(grid);
    const titles = [...grid.querySelectorAll('h3')].map(heading => heading.textContent);
    status.textContent = 'Card order: ' + titles.join(', ');
  });
}
