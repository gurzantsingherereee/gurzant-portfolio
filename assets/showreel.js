// Reuse each screening's original clip, still, label and case link. Fetch on request only.
const dialog = document.querySelector('.cut-player');
const launch = document.querySelector('.reel-launch');
const takes = [...document.querySelectorAll('#motion .take')];
if (dialog?.showModal && launch && takes.length) {
  const player = dialog.querySelector('video');
  const status = dialog.querySelector('.cut-status');
  const link = dialog.querySelector('.cut-link');
  const list = dialog.querySelector('.cut-chapters');
  const chapters = takes.map((take, index) => {
    const choice = document.querySelector('.take-choice[aria-controls="' + take.id + '"]');
    const button = document.createElement('button');
    button.type = 'button';
    button.append(choice.querySelector('img').cloneNode(), choice.querySelector('span').cloneNode(true), choice.querySelector('time').cloneNode(true));
    button.addEventListener('click', () => play(index));
    list.append(button);
    return {button, clip:take.querySelector('video'), href:take.querySelector('.watch-link').href};
  });
  let active = 0, revision = 0;
  function play(index) {
    const ticket = ++revision;
    active = index;
    const {clip, href} = chapters[index];
    chapters.forEach(({button}, i) => button.setAttribute('aria-pressed', String(i === index)));
    link.href = href;
    status.textContent = '';
    player.setAttribute('aria-label', clip.getAttribute('aria-label'));
    player.poster = clip.poster;
    player.src = clip.src;
    player.play().catch(err => {
      if (ticket !== revision || err.name === 'AbortError') return;
      status.textContent = player.error ? 'Clip unavailable. Try another chapter.' : 'Press play to start this clip.';
    });
  }
  launch.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    document.querySelectorAll('video').forEach(film => film.pause());
    dialog.showModal();
    play(0);
  });
  player.addEventListener('ended', () => {
    if (dialog.open && !document.hidden && active + 1 < chapters.length) play(active + 1);
    else if (dialog.open) status.textContent = 'Select a chapter to watch again.';
  });
  player.addEventListener('error', () => {
    if (dialog.open && player.error) status.textContent = 'Clip unavailable. Try another chapter.';
  });
  dialog.addEventListener('close', () => {
    revision++;
    player.pause();
    player.removeAttribute('src');
    player.removeAttribute('poster');
    player.load();
    launch.focus({preventScroll:true});
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) player.pause(); });
  window.addEventListener('pagehide', () => { if (dialog.open) dialog.close(); });
}
