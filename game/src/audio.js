// audio.js — procedural WebAudio: thrust rumble, scan pings,
// discovery chime, hazard alarm, UI clicks. Starts on first input.

let context = null;
let masterGain = null;
let thrustNodes = null;
let muted = false;

export function initAudio() {
  if (context) {
    if (context.state === "suspended") context.resume();
    return;
  }
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return;
  context = new AudioCtor();
  masterGain = context.createGain();
  masterGain.gain.value = muted ? 0 : 0.5;
  masterGain.connect(context.destination);
}

export function setMuted(value) {
  muted = value;
  if (masterGain) masterGain.gain.value = muted ? 0 : 0.5;
}

function tone(frequency, duration, type, volume, slideTo) {
  if (!context || muted) return;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const now = context.currentTime;
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, now);
  if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  oscillator.connect(gain).connect(masterGain);
  oscillator.start(now);
  oscillator.stop(now + duration + 0.02);
}

export function playClick() {
  tone(880, 0.07, "triangle", 0.12);
}

export function playLock() {
  tone(660, 0.09, "triangle", 0.14);
  setTimeout(() => tone(990, 0.1, "triangle", 0.12), 70);
}

export function playScanPing(progress) {
  tone(520 + progress * 720, 0.16, "sine", 0.16);
}

export function playDiscovery() {
  [523, 659, 784, 1047].forEach((note, index) => {
    setTimeout(() => tone(note, 0.34, "triangle", 0.18), index * 95);
  });
}

export function playAlarm() {
  tone(196, 0.22, "square", 0.1, 147);
  setTimeout(() => tone(196, 0.22, "square", 0.1, 147), 260);
}

export function playThud() {
  tone(82, 0.3, "sine", 0.3, 44);
}

// Looping filtered noise while the engine burns.
export function setThrustSound(active) {
  if (!context) return;
  if (active && !thrustNodes) {
    const bufferSize = context.sampleRate;
    const buffer = context.createBuffer(1, bufferSize, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 420;
    const gain = context.createGain();
    gain.gain.value = 0.0;
    gain.gain.linearRampToValueAtTime(0.14, context.currentTime + 0.12);
    source.connect(filter).connect(gain).connect(masterGain);
    source.start();
    thrustNodes = { source, gain };
  } else if (!active && thrustNodes) {
    const nodes = thrustNodes;
    thrustNodes = null;
    nodes.gain.gain.linearRampToValueAtTime(0.0001, context.currentTime + 0.15);
    setTimeout(() => nodes.source.stop(), 200);
  }
}
