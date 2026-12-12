// Synthesised kitchen sounds — no assets, no network. A tiny WebAudio
// pantry: sizzle for attacks, a wok clang for block, a bubble for draws.

let ctx = null;
let muted = false;

function ensure() {
  if (ctx) return ctx;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
  } catch {
    ctx = null;
  }
  return ctx;
}

function tone(freq, dur, type, gain, slideTo) {
  const ac = ensure();
  if (!ac || muted) return;
  const t = ac.currentTime;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise(dur, gain, freq) {
  const ac = ensure();
  if (!ac || muted) return;
  const t = ac.currentTime;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const g = ac.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(t);
}

export const sfx = {
  toggleMute() { muted = !muted; return muted; },
  get muted() { return muted; },
  card() { noise(0.12, 0.12, 2400); },
  hit() { noise(0.18, 0.3, 900); tone(160, 0.15, 'triangle', 0.18, 70); },
  block() { tone(620, 0.22, 'square', 0.06, 590); tone(1240, 0.3, 'sine', 0.08); },
  hurt() { tone(220, 0.25, 'sawtooth', 0.12, 110); },
  draw() { tone(520, 0.09, 'sine', 0.07, 780); },
  gold() { tone(1320, 0.12, 'sine', 0.09); setTimeout(() => tone(1760, 0.16, 'sine', 0.09), 70); },
  heal() { tone(440, 0.3, 'sine', 0.1, 880); },
  burn() { noise(0.35, 0.22, 500); },
  win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.12), i * 120)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'triangle', 0.12), i * 150)); },
  click() { tone(700, 0.06, 'sine', 0.06); },
};
