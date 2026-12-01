// Tiny WebAudio synth: no audio files, every sound is an oscillator blip.
// Created lazily on the first user gesture, so the page never autoplays.
let ctx = null;

function ac() {
  if (!ctx) {
    const AC = window.AudioContext ?? window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function blip(freq, dur, type = 'sine', gain = 0.12, slideTo = null) {
  const audio = ac();
  if (!audio) return;
  const now = audio.currentTime;
  const osc = audio.createOscillator();
  const amp = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
  amp.gain.setValueAtTime(gain, now);
  amp.gain.exponentialRampToValueAtTime(0.001, now + dur);
  osc.connect(amp).connect(audio.destination);
  osc.start(now);
  osc.stop(now + dur + 0.02);
}

export function playSound(name, muted) {
  if (muted) return;
  switch (name) {
    case 'dig': blip(140, 0.12, 'triangle', 0.14, 70); break;
    case 'plant': blip(520, 0.12, 'sine', 0.12, 780); break;
    case 'water': blip(900, 0.25, 'sine', 0.08, 300); break;
    case 'harvest': blip(660, 0.1, 'triangle', 0.12); setTimeout(() => blip(880, 0.14, 'triangle', 0.12), 90); break;
    case 'coin': blip(990, 0.09, 'square', 0.06); setTimeout(() => blip(1320, 0.16, 'square', 0.06), 80); break;
    case 'day': blip(392, 0.15, 'sine', 0.1); setTimeout(() => blip(523, 0.2, 'sine', 0.1), 120); break;
    case 'error': blip(180, 0.15, 'sawtooth', 0.07, 120); break;
    default: break;
  }
}
