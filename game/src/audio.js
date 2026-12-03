// Word Garden — sound only. Tiny WebAudio bleeps, made in code: no audio files,
// no network. The context is created on the first user gesture, so browsers
// never block it, and the mute choice is remembered between visits.
import { MUTED_KEY } from './config.js';

export function createAudio() {
  let context = null;
  let muted = false;
  try {
    muted = window.localStorage.getItem(MUTED_KEY) === '1';
  } catch { /* storage off: sound just plays unmuted */ }

  function ensure() {
    if (muted) return null;
    try {
      if (!context) context = new (window.AudioContext || window.webkitAudioContext)();
      if (context.state === 'suspended') void context.resume();
      return context;
    } catch {
      return null;
    }
  }

  function tone(freq, when, dur, type = 'sine', gain = 0.06) {
    const ctx = ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain, ctx.currentTime + when);
    amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + when + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(ctx.currentTime + when);
    osc.stop(ctx.currentTime + when + dur + 0.02);
  }

  return {
    get muted() { return muted; },
    toggleMute() {
      muted = !muted;
      try { window.localStorage.setItem(MUTED_KEY, muted ? '1' : '0'); } catch { /* ignore */ }
      return muted;
    },
    click() { tone(520, 0, 0.07, 'triangle', 0.04); },
    valid() { tone(523, 0, 0.12); tone(659, 0.09, 0.12); tone(784, 0.18, 0.2); },
    invalid() { tone(160, 0, 0.18, 'sawtooth', 0.04); },
    weed() { tone(220, 0, 0.15, 'square', 0.03); tone(180, 0.12, 0.2, 'square', 0.03); },
    bloom() { tone(784, 0, 0.12); tone(988, 0.09, 0.12); tone(1175, 0.18, 0.25); },
    win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.22)); },
    lose() { [392, 330, 262].forEach((f, i) => tone(f, i * 0.15, 0.22, 'triangle', 0.05)); },
  };
}
