// Synthesized mechanical sound effects only; no recorded music is loaded.
export function createFlightAudio() {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return null;
  let ctx, output, hum, humGain, muted = false, volume = .3, audible = true;
  try {
    ctx = new AudioContext();
    output = ctx.createGain(); output.gain.value = volume * .16; output.connect(ctx.destination);
    hum = ctx.createOscillator(); hum.type = 'triangle'; hum.frequency.value = 46;
    humGain = ctx.createGain(); humGain.gain.value = 0;
    hum.connect(humGain); humGain.connect(output); hum.start();
    ctx.resume().catch(() => {});
  } catch { ctx?.close().catch(() => {}); return null; }
  function apply() { output.gain.setTargetAtTime(muted || !audible ? 0 : volume * .16, ctx.currentTime, .05); }
  return {
    mute(v) { muted = v; apply(); },
    volume(v) { volume = v; apply(); },
    visible(v) { audible = v; apply(); if (!v) ctx.suspend().catch(() => {}); else ctx.resume().catch(() => {}); },
    motor(speed, running) {
      hum.frequency.setTargetAtTime(45 + 4.5 * speed, ctx.currentTime, .08);
      humGain.gain.setTargetAtTime(running ? .7 : 0, ctx.currentTime, .1);
    },
    effect(type) {
      if (muted || !audible) return;
      const osc = ctx.createOscillator(), gain = ctx.createGain(), now = ctx.currentTime;
      osc.type = 'sine';
      const start = type === 'takeoff' ? 75 : type === 'land' ? 180 : 370;
      const end = type === 'takeoff' ? 180 : type === 'land' ? 50 : 630;
      osc.frequency.setValueAtTime(start, now); osc.frequency.exponentialRampToValueAtTime(end, now + .24);
      gain.gain.setValueAtTime(.001, now); gain.gain.exponentialRampToValueAtTime(.7, now + .035);
      gain.gain.exponentialRampToValueAtTime(.001, now + .34);
      osc.connect(gain); gain.connect(output); osc.start(now); osc.stop(now + .35);
      osc.onended = () => {osc.disconnect(); gain.disconnect();};
    },
    close() { if (ctx.state !== 'closed') { output.gain.value = 0; hum.stop(); ctx.close().catch(() => {}); } }
  };
}
