// audio.js — tiny WebAudio synth: no audio files, every sound is synthesized.
// Impact thuds scale with collision force, explosions boom, wins arpeggiate.

let ctx = null;
let muted = false;

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function noiseBuffer(a) {
  const len = a.sampleRate * 0.5;
  const buf = a.createBuffer(1, len, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

export function thud(strength) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const s = Math.min(1, Math.max(0, Number.isFinite(strength) ? strength : 0));
  if (s < 0.08) return;
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(90 + s * 60, a.currentTime);
  osc.frequency.exponentialRampToValueAtTime(38, a.currentTime + 0.12);
  gain.gain.setValueAtTime(0.25 * s, a.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, a.currentTime + 0.14);
  osc.connect(gain).connect(a.destination);
  osc.start(); osc.stop(a.currentTime + 0.15);
}

export function click() {
  if (muted) return;
  const a = ac(); if (!a) return;
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = 'triangle'; osc.frequency.value = 660;
  gain.gain.setValueAtTime(0.08, a.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, a.currentTime + 0.06);
  osc.connect(gain).connect(a.destination);
  osc.start(); osc.stop(a.currentTime + 0.07);
}

export function boom() {
  if (muted) return;
  const a = ac(); if (!a) return;
  const src = a.createBufferSource();
  src.buffer = noiseBuffer(a);
  const filter = a.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(900, a.currentTime);
  filter.frequency.exponentialRampToValueAtTime(60, a.currentTime + 0.5);
  const gain = a.createGain();
  gain.gain.setValueAtTime(0.5, a.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, a.currentTime + 0.55);
  src.connect(filter).connect(gain).connect(a.destination);
  src.start(); src.stop(a.currentTime + 0.6);
}

export function win() {
  if (muted) return;
  const a = ac(); if (!a) return;
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((f, i) => {
    const osc = a.createOscillator();
    const gain = a.createGain();
    osc.type = 'triangle'; osc.frequency.value = f;
    const t = a.currentTime + i * 0.11;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.16, t + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    osc.connect(gain).connect(a.destination);
    osc.start(t); osc.stop(t + 0.32);
  });
}
