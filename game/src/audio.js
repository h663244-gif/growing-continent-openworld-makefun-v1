// Synthesised sound: no audio files, just WebAudio oscillators shaped
// into chimes, splashes, bells and a gentle rising-continent swell.
// Audio starts lazily on the first user gesture, as browsers require.

let context = null;
let master = null;
let muted = false;

export function ensureAudio() {
  if (context) {
    if (context.state === "suspended") context.resume();
    return context;
  }
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return null;
  context = new AudioCtor();
  master = context.createGain();
  master.gain.value = 0.5;
  master.connect(context.destination);
  return context;
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, startOffset, duration, type = "sine", volume = 0.16, slideTo = null) {
  if (!context || muted) return;
  const start = context.currentTime + startOffset;
  const osc = context.createOscillator();
  const gain = context.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain);
  gain.connect(master);
  osc.start(start);
  osc.stop(start + duration + 0.05);
}

function noiseBurst(startOffset, duration, volume = 0.1, filterFreq = 900) {
  if (!context || muted) return;
  const start = context.currentTime + startOffset;
  const length = Math.max(1, Math.floor(context.sampleRate * duration));
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = context.createBufferSource();
  source.buffer = buffer;
  const filter = context.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = filterFreq;
  const gain = context.createGain();
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  source.start(start);
}

export const sounds = {
  accept() {
    tone(523.25, 0, 0.18, "triangle", 0.14);
    tone(783.99, 0.09, 0.24, "triangle", 0.14);
  },
  complete() {
    tone(523.25, 0, 0.22, "triangle", 0.16);
    tone(659.25, 0.11, 0.22, "triangle", 0.16);
    tone(783.99, 0.22, 0.3, "triangle", 0.16);
    tone(1046.5, 0.33, 0.45, "sine", 0.18);
  },
  rise() {
    noiseBurst(0, 2.6, 0.16, 650);
    tone(196, 0, 2.8, "sine", 0.14, 392);
    tone(261.63, 0.35, 2.4, "triangle", 0.1, 523.25);
    tone(783.99, 1.5, 1.2, "sine", 0.12);
    tone(1046.5, 1.9, 1.3, "sine", 0.12);
    noiseBurst(2.2, 1.1, 0.08, 1400);
  },
  pickup() {
    tone(987.77, 0, 0.14, "sine", 0.13, 1318.5);
  },
  talk() {
    tone(440, 0, 0.1, "triangle", 0.08);
    tone(554.37, 0.08, 0.12, "triangle", 0.08);
  },
  vehicle() {
    tone(329.63, 0, 0.16, "square", 0.05, 493.88);
    noiseBurst(0, 0.25, 0.05, 1800);
  },
  splash() {
    noiseBurst(0, 0.5, 0.1, 1100);
  },
  plant() {
    tone(392, 0, 0.16, "triangle", 0.12, 587.33);
    noiseBurst(0, 0.2, 0.05, 700);
  },
  mend() {
    tone(220, 0, 0.09, "square", 0.07);
    tone(880, 0.05, 0.14, "triangle", 0.1);
  },
  photo() {
    noiseBurst(0, 0.07, 0.14, 3200);
    tone(1567.98, 0.06, 0.2, "sine", 0.1);
  },
  bell() {
    tone(1046.5, 0, 0.7, "sine", 0.13);
    tone(1567.98, 0, 0.5, "sine", 0.06);
  },
  denied() {
    tone(233.08, 0, 0.18, "triangle", 0.1, 196);
  },
};
