// audio.js — every sound is a synthesized oscillator: no audio files, no
// network, nothing to load. The context unlocks on the first user gesture;
// headless runs simply never unlock it, and the game stays silent.
let ctx = null;
let master = null;
let hum = null;
let humGain = null;

export function initAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.16;
    master.connect(ctx.destination);
    hum = ctx.createOscillator();
    hum.type = 'sawtooth';
    hum.frequency.value = 58;
    const sub = ctx.createOscillator();
    sub.type = 'triangle';
    sub.frequency.value = 29;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 180;
    humGain = ctx.createGain();
    humGain.gain.value = 0;
    hum.connect(filter);
    sub.connect(filter);
    filter.connect(humGain);
    humGain.connect(master);
    hum.start();
    sub.start();
  } catch {
    ctx = null;
  }
}

export function setThrust(on) {
  if (!ctx || !humGain) return;
  const target = on ? 0.5 : 0;
  humGain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
}

export function playPing(progress) {
  if (!ctx || !master) return;
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.value = 440 + 440 * progress;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.5, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
  osc.connect(g);
  g.connect(master);
  osc.start();
  osc.stop(ctx.currentTime + 0.14);
}

export function playChime() {
  if (!ctx || !master) return;
  // A rising major-ninth triad: C5, G5, D6, staggered by 80 ms.
  [523.25, 783.99, 1174.66].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    const g = ctx.createGain();
    const t0 = ctx.currentTime + i * 0.08;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.4, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.9);
    osc.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + 1);
  });
}

export function playDock() {
  if (!ctx || !master) return;
  [392, 523.25, 659.25, 783.99].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const g = ctx.createGain();
    const t0 = ctx.currentTime + i * 0.11;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.35, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.7);
    osc.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + 0.8);
  });
}
