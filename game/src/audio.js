// A tiny WebAudio synth: oscillator blips with pitch sweeps and filtered noise bursts. No audio
// file ships with the game — every sound is built here, and nothing starts until the player's
// first key or click, as browsers require.

/** A silent synth until `unlockAudio` is called from a real gesture. */
export function createAudio() {
  return { ctx: null, master: null, muted: false };
}

/** Opens the audio device on a user gesture. Safe to call again. */
export function unlockAudio(audio) {
  if (audio.ctx) {
    if (audio.ctx.state === 'suspended') audio.ctx.resume();
    return audio;
  }
  const Ctor = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  if (!Ctor) return audio;
  audio.ctx = new Ctor();
  audio.master = audio.ctx.createGain();
  audio.master.gain.value = 0.34;
  audio.master.connect(audio.ctx.destination);
  return audio;
}

/** Flips the mute, and reports what it is now. */
export function toggleMute(audio) {
  audio.muted = !audio.muted;
  if (audio.master) audio.master.gain.value = audio.muted ? 0 : 0.34;
  return audio.muted;
}

const ready = (audio) => audio.ctx !== null && !audio.muted;

/**
 * One swept oscillator note.
 * from/to: hertz; dur: seconds; type: oscillator shape; gain: peak; curve: 'exp' or 'lin'.
 */
export function blip(audio, { from, to = from, dur = 0.12, type = 'square', gain = 0.3, delay = 0, detune = 0 }) {
  if (!ready(audio)) return;
  const ctx = audio.ctx;
  const at = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.detune.value = detune;
  osc.frequency.setValueAtTime(Math.max(20, from), at);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), at + dur);
  amp.gain.setValueAtTime(0.0001, at);
  amp.gain.exponentialRampToValueAtTime(gain, at + Math.min(0.02, dur * 0.3));
  amp.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(amp).connect(audio.master);
  osc.start(at);
  osc.stop(at + dur + 0.02);
}

/** A filtered noise burst: impacts, shatters, thruster hiss. */
export function noise(audio, { dur = 0.2, gain = 0.3, from = 1800, to = 220, q = 1.2, delay = 0 }) {
  if (!ready(audio)) return;
  const ctx = audio.ctx;
  const at = ctx.currentTime + delay;
  const frames = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let seed = 22222;
  for (let i = 0; i < frames; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    data[i] = (seed / 2147483648 - 1) * (1 - i / frames);
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = q;
  filter.frequency.setValueAtTime(from, at);
  filter.frequency.exponentialRampToValueAtTime(Math.max(40, to), at + dur);
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(gain, at);
  amp.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  src.connect(filter).connect(amp).connect(audio.master);
  src.start(at);
}

/** A low sine thump with a touch of body: the bass under a heavy hit. */
export function thump(audio, { freq = 90, dur = 0.3, gain = 0.5, delay = 0 }) {
  if (!ready(audio)) return;
  blip(audio, { from: freq * 2.2, to: freq * 0.6, dur, type: 'sine', gain, delay });
}
