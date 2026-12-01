// Cinderwild — procedural sound. No audio files: every effect is a short
// WebAudio oscillator burst, so the game stays silent on disk and still thunks,
// plucks and growls. Audio starts only after the player's first gesture.
let ctx = null;

export function ensureAudio() {
  if (ctx) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
  } catch {
    ctx = null;
  }
}

function tone(freq, dur, type, vol, slideTo) {
  if (!ctx) return;
  try {
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch {
    // Sound is garnish: never let it break the game.
  }
}

export function playChop() {
  tone(140, 0.09, 'triangle', 0.25, 70);
}

export function playPickup() {
  tone(620, 0.08, 'sine', 0.18, 940);
}

export function playCraft() {
  tone(330, 0.12, 'square', 0.12, 520);
  setTimeout(() => tone(520, 0.14, 'square', 0.1, 780), 90);
}

export function playHurt() {
  tone(180, 0.2, 'sawtooth', 0.2, 60);
}

export function playSwing() {
  tone(500, 0.08, 'sine', 0.1, 180);
}

export function playWolf() {
  tone(90, 0.5, 'sawtooth', 0.12, 55);
}

export function playDawn() {
  tone(392, 0.25, 'sine', 0.12, 523);
  setTimeout(() => tone(523, 0.3, 'sine', 0.1, 659), 140);
}
