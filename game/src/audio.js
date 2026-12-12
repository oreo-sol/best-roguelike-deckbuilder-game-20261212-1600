// Ember Lantern — sound, synthesized live with WebAudio: no audio files, no network.
// A tiny bell for a card, a thud for a hit, a chime for gold, a low drone for the boss.
let context = null;

function audioContext() {
  if (context) return context;
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    context = new Ctor();
  } catch {
    return null;
  }
  return context;
}

/** A short tone: frequency, seconds, shape, and how loud. */
export function playTone(freq, seconds, type, volume) {
  const ctx = audioContext();
  if (!ctx || ctx.state === 'suspended') return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume || 0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + seconds);
  } catch {
    // Sound is garnish: a failure here never stops the game.
  }
}

/** Unlock audio on the first gesture, so the first card already rings. */
export function unlockAudio() {
  const ctx = audioContext();
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
}

export const SOUNDS = {
  playCard() { playTone(660, 0.12, 'triangle', 0.09); playTone(990, 0.1, 'sine', 0.05); },
  hit() { playTone(160, 0.15, 'sawtooth', 0.08); },
  hurt() { playTone(110, 0.25, 'sawtooth', 0.1); },
  gold() { playTone(880, 0.1, 'sine', 0.07); playTone(1320, 0.14, 'sine', 0.06); },
  victory() { playTone(523, 0.15, 'triangle', 0.09); playTone(659, 0.15, 'triangle', 0.09); playTone(784, 0.3, 'triangle', 0.09); },
  defeat() { playTone(220, 0.4, 'sawtooth', 0.08); playTone(165, 0.5, 'sawtooth', 0.08); },
  boss() { playTone(98, 0.6, 'sawtooth', 0.1); playTone(147, 0.6, 'sawtooth', 0.07); },
  click() { playTone(440, 0.06, 'sine', 0.05); },
};
