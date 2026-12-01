// Synthesised sound effects (WebAudio, no audio files, no network).
// Silent until the player first interacts — browsers require a gesture.
let sharedCtx = null;

function audioCtx() {
  if (sharedCtx) return sharedCtx;
  try {
    const AC = window.AudioContext ?? window.webkitAudioContext;
    if (!AC) return null;
    sharedCtx = new AC();
    return sharedCtx;
  } catch {
    return null;
  }
}

function enableAudio() {
  const c = audioCtx();
  if (c && c.state === 'suspended') c.resume().catch(() => {});
}

function tone(freq, dur, type, vol, slideTo) {
  const c = audioCtx();
  if (!c) return;
  try {
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
    gain.gain.setValueAtTime(vol, c.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    osc.connect(gain).connect(c.destination);
    osc.start();
    osc.stop(c.currentTime + dur);
  } catch {
    // Audio is decoration; never break the game.
  }
}

function noise(dur, vol) {
  const c = audioCtx();
  if (!c) return;
  try {
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const gain = c.createGain();
    gain.gain.value = vol;
    src.connect(gain).connect(c.destination);
    src.start();
  } catch {
    // Audio is decoration; never break the game.
  }
}

const sounds = {
  pickup() { tone(660, 0.09, 'sine', 0.12, 990); },
  chop() { noise(0.06, 0.1); tone(180, 0.07, 'triangle', 0.1, 120); },
  craft() { tone(392, 0.12, 'triangle', 0.14, 523); setTimeout(() => tone(523, 0.14, 'triangle', 0.12, 659), 90); },
  hit() { noise(0.09, 0.16); tone(220, 0.1, 'square', 0.08, 110); },
  bite() { tone(140, 0.18, 'sawtooth', 0.14, 70); },
  chew() { noise(0.12, 0.12); },
  eat() { tone(520, 0.08, 'sine', 0.12, 780); },
  howl() { tone(320, 0.7, 'sine', 0.07, 640); },
  win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.14), i * 130)); },
};

export { sounds, enableAudio };
