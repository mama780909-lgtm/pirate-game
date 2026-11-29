// Small synthesised sounds from oscillators and noise — no audio files, so
// the game stays fully offline. Everything is best-effort: if the browser
// has no AudioContext yet (no gesture), the sea stays silent.

let context = null;

function ensureContext() {
  if (context) return context;
  try {
    context = new (window.AudioContext || window.webkitAudioContext)();
  } catch {
    context = null;
  }
  return context;
}

export function unlockAudio() {
  const ctx = ensureContext();
  if (ctx && ctx.state === 'suspended') ctx.resume();
}

function boom() {
  const ctx = ensureContext();
  if (!ctx) return;
  const dur = 0.35;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 300;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.5, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start();
}

function blip(freq, dur = 0.12, type = 'triangle', vol = 0.15) {
  const ctx = ensureContext();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(vol, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + dur);
}

export const sfx = {
  fire: boom,
  splash: () => blip(220, 0.18, 'sine', 0.1),
  hit: () => blip(90, 0.25, 'sawtooth', 0.2),
  coin: () => { blip(880, 0.09, 'square', 0.08); setTimeout(() => blip(1320, 0.12, 'square', 0.08), 70); },
  trade: () => blip(520, 0.1, 'triangle', 0.12),
};
