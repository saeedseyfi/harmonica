// One place that answers "what is the player playing right now", from the mic or from taps and keys.
import { audio, reed } from './audio.js';
import { detectPitch, NoteTracker } from './pitch.js';
import { freqToMidi, midiToFreq } from './theory.js';
import { store } from './store.js';

const SIZE = 2048;
let stream, source, analyser, wide, buf, bins, lastT = 0;
const tracker = new NoteTracker(), subs = new Set(), held = new Map();
let tapAttack = 1e6;

export const input = {
  mic: 'off', // off, asking, on, blocked, missing
  frame: { midi: null, attack: 0, level: 0, src: null },
  lastSound: -1e9, deafUntil: 0,
  listeners: new Set(),

  on(fn) { subs.add(fn); return () => subs.delete(fn); },
  changed() { this.listeners.forEach(f => f(this.mic)); },

  async start() {
    if (this.mic === 'on' || this.mic === 'asking') return this.mic === 'on';
    audio.ready();
    this.mic = 'asking'; this.changed();
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error(), { name: 'NotAllowedError' });
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      const ctx = audio.ready(), hp = ctx.createBiquadFilter();
      hp.type = 'highpass'; hp.frequency.value = 190;
      source = ctx.createMediaStreamSource(stream);
      analyser = ctx.createAnalyser(); analyser.fftSize = SIZE;
      wide = ctx.createAnalyser(); wide.fftSize = 4096; wide.smoothingTimeConstant = 0.35;
      source.connect(hp); hp.connect(analyser); hp.connect(wide);
      buf = new Float32Array(SIZE); bins = new Float32Array(wide.frequencyBinCount);
      stream.getAudioTracks()[0].onended = () => this.stop();
      tracker.reset();
      this.mic = 'on'; store.set('mic', true);
    } catch (e) {
      this.mic = e.name === 'NotFoundError' ? 'missing' : 'blocked';
    }
    this.changed();
    return this.mic === 'on';
  },
  stop() {
    stream?.getTracks().forEach(t => t.stop()); source?.disconnect();
    stream = source = analyser = null; this.mic = 'off'; store.set('mic', false); this.changed();
  },

  // The app's own playback would be heard as playing, so ignore the mic while it sounds.
  deafen(seconds) { if (!store.s.settings.headphones) this.deafUntil = Math.max(this.deafUntil, performance.now() + seconds * 1000 + 180); },
  get deaf() { return performance.now() < this.deafUntil; },

  press(id, midi) {
    if (held.has(id)) this.release(id);
    held.set(id, { midi, stop: reed(midi) }); tapAttack++;
  },
  release(id) { held.get(id)?.stop(); held.delete(id); },
  releaseAll() { [...held.keys()].forEach(k => this.release(k)); },

  // Compares one breath direction with the other across the same holes.
  chord(want, other) {
    if (held.size) { const ms = [...held.values()].map(h => h.midi); return want.filter(m => ms.includes(m)).length >= Math.min(2, want.length); }
    if (this.mic !== 'on' || this.deaf || this.frame.level < gate()) return false;
    wide.getFloatFrequencyData(bins);
    const hz = audio.ctx.sampleRate / wide.fftSize;
    const db = m => { const k = Math.round(midiToFreq(m + store.s.settings.tune / 100) / hz); return Math.max(bins[k - 1], bins[k], bins[k + 1]); };
    const a = want.filter(m => !other.includes(m)).map(db), b = other.filter(m => !want.includes(m)).map(db);
    const mean = x => x.reduce((s, v) => s + v, 0) / x.length;
    return mean(a) - mean(b) > 7 && Math.min(...a) > Math.max(...a) - 26;
  },
};

const gate = () => 0.0025 + (1 - store.s.settings.gate) * 0.028;

function loop(t) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.1, (t - lastT) / 1000 || 0); lastT = t;
  let f;
  if (held.size) {
    const h = [...held.values()].at(-1);
    f = { midi: h.midi, attack: tapAttack, level: 0.2, src: 'tap', all: [...held.values()].map(x => x.midi) };
  } else if (input.mic === 'on') {
    analyser.getFloatTimeDomainData(buf);
    const raw = detectPitch(buf, audio.ctx.sampleRate), n = tracker.push(raw, gate());
    const midi = n && !input.deaf ? freqToMidi(n.freq) - store.s.settings.tune / 100 : null;
    f = { midi: midi != null && midi > 57 && midi < 98 ? midi : null, attack: tracker.attack, level: raw.rms, src: 'mic' };
  } else f = { midi: null, attack: tapAttack, level: 0, src: null };
  if (f.midi != null) input.lastSound = t;
  input.frame = f;
  subs.forEach(fn => fn(f, dt, t));
}
if (typeof requestAnimationFrame !== 'undefined') requestAnimationFrame(loop);
