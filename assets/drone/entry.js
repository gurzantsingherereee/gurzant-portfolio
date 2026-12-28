// The normal portfolio does not load Three.js, textures or Web Audio.
const entry = document.querySelector('[data-drone-entry]');
if (entry) {
  let loading = false, stop = null;
  entry.addEventListener('click', async () => {
    if (loading || stop) return;
    const note = document.querySelector('#drone-entry-status');
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      note.textContent = 'Drone mode uses continuous 3D movement. Reduced motion is on. You can explore every project on the normal Work page.';
      return;
    }
    const probe = document.createElement('canvas');
    let gl;
    try { gl = probe.getContext('webgl2'); } catch {}
    if (!gl) {
      note.textContent = 'WebGL 2 is unavailable on this device. All projects remain available on the normal Work page.';
      return;
    }
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    loading = true; entry.disabled = true; note.textContent = 'Loading the flight simulator…';
    // Stop site music before the overlay appears.
    document.querySelectorAll('audio').forEach(a => a.pause());
    try {
      const { startDrone } = await import('./world.js');
      stop = await startDrone({ entry, onExit: () => {
        stop = null; loading = false; entry.disabled = false; note.textContent = '';
        entry.focus({preventScroll:true});
      } });
      loading = false; note.textContent = '';
    } catch (error) {
      loading = false; entry.disabled = false; stop = null;
      note.textContent = 'The flight simulator could not load. You can still browse every project below.';
      console.warn('Drone mode unavailable:', error?.message);
    }
  });
}
