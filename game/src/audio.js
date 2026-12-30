// Synthesised rink sounds: granite rumble, stone clacks and brush swishes,
// all from WebAudio oscillators and filtered noise. No audio files, no network.

let ctx = null;
let master = null;
let rumbleGain = null;
let sweepGain = null;
export let muted = false;

function ensureContext() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);

  // Looping noise bed for the sliding stone and the brushes.
  const len = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

  const mkLoop = (freq, q) => {
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    src.connect(filter).connect(gain).connect(master);
    src.start();
    return gain;
  };
  rumbleGain = mkLoop(180, 0.7);
  sweepGain = mkLoop(2400, 0.9);
  return ctx;
}

export function unlockAudio() {
  ensureContext();
}

export function toggleMute() {
  muted = !muted;
  if (master && ctx) master.gain.setTargetAtTime(muted ? 0 : 0.5, ctx.currentTime, 0.03);
  return muted;
}

// Called each frame with the running stone's speed (0 when nothing slides).
export function slideSound(speed, sweeping) {
  if (!ctx || !rumbleGain) return;
  const t = ctx.currentTime;
  rumbleGain.gain.setTargetAtTime(Math.min(0.22, speed / 2400), t, 0.08);
  sweepGain.gain.setTargetAtTime(sweeping && speed > 20 ? 0.1 : 0, t, 0.05);
}

export function clack(strength) {
  if (!ensureContext()) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(1900 + Math.random() * 500, t);
  osc.frequency.exponentialRampToValueAtTime(700, t + 0.07);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.12 + strength * 0.3, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
  osc.connect(gain).connect(master);
  osc.start(t);
  osc.stop(t + 0.14);
}

export function releaseWhoosh() {
  if (!ensureContext()) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(320, t);
  osc.frequency.exponentialRampToValueAtTime(90, t + 0.35);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.08, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
  osc.connect(gain).connect(master);
  osc.start(t);
  osc.stop(t + 0.42);
}

export function endChime(good) {
  if (!ensureContext()) return;
  const notes = good ? [523.25, 659.25, 783.99] : [392, 329.63, 261.63];
  notes.forEach((freq, i) => {
    const t = ctx.currentTime + i * 0.14;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.14, t + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
    osc.connect(gain).connect(master);
    osc.start(t);
    osc.stop(t + 0.6);
  });
}
