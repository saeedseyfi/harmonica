import { midiToFreq, chordPcs, swingBeat } from './theory.js';
import { store } from './store.js';

let ctx, master, room, wave, noiseBuf;

export const audio = {
  get ctx() { return ctx; },
  get now() { return ctx ? ctx.currentTime : 0; },
  ready() {
    if (!ctx) build();
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    return ctx;
  },
  volume(v) { if (master) master.gain.setTargetAtTime(v, ctx.currentTime, 0.02); },
};

function build() {
  ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14; comp.ratio.value = 4;
  master = ctx.createGain();
  master.gain.value = store.s.settings.volume;
  master.connect(comp).connect(ctx.destination);

  // A small wooden room, made from decaying noise.
  const len = ctx.sampleRate * 1.3 | 0, ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    let lp = 0;
    for (let i = 0; i < len; i++) { lp += ((Math.random() * 2 - 1) - lp) * 0.35; d[i] = lp * (1 - i / len) ** 3.2; }
  }
  const conv = ctx.createConvolver(); conv.buffer = ir;
  room = ctx.createGain(); room.gain.value = 0.28;
  room.connect(conv).connect(master);

  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const nd = noiseBuf.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;

  const amps = [0, 1, .62, .52, .4, .3, .24, .17, .13, .1, .07, .05, .04, .03];
  wave = ctx.createPeriodicWave(new Float32Array(amps.length), new Float32Array(amps));
}

const noise = () => { const n = ctx.createBufferSource(); n.buffer = noiseBuf; n.loop = true; return n; };

// One reed. Returns a stop function when no duration is given.
export function reed(midi, { at = 0, dur, vel = 1, out, from } = {}) {
  audio.ready();
  const t = Math.max(at, ctx.currentTime), f = midiToFreq(midi);
  const amp = ctx.createGain(), lp = ctx.createBiquadFilter(), dry = out || master;
  lp.type = 'lowpass'; lp.frequency.value = Math.min(7000, f * 5 + 900); lp.Q.value = 0.4;
  const peak = 0.17 * vel * (midi > 84 ? 0.7 : 1);
  amp.gain.setValueAtTime(0, t);
  amp.gain.linearRampToValueAtTime(peak, t + 0.035);
  amp.gain.linearRampToValueAtTime(peak * 0.86, t + 0.16);
  const oscs = [-2.5, 2.5].map(det => {
    const o = ctx.createOscillator();
    o.setPeriodicWave(wave);
    o.detune.value = det;
    if (from) { const f0 = midiToFreq(from); o.frequency.setValueAtTime(f0, t); o.frequency.setValueAtTime(f0, t + 0.35); o.frequency.exponentialRampToValueAtTime(f, t + 0.75); }
    else { o.frequency.setValueAtTime(f * 0.988, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.05); }
    o.connect(lp); o.start(t);
    return o;
  });
  const lfo = ctx.createOscillator(), depth = ctx.createGain();
  lfo.frequency.value = 5.1; depth.gain.setValueAtTime(0, t); depth.gain.linearRampToValueAtTime(peak * 0.12, t + 0.7);
  lfo.connect(depth).connect(amp.gain); lfo.start(t);
  const air = noise(), bp = ctx.createBiquadFilter(), ag = ctx.createGain();
  bp.type = 'bandpass'; bp.frequency.value = f * 2.5; bp.Q.value = 0.7; ag.gain.value = 0.045;
  air.connect(bp).connect(ag).connect(lp); air.start(t);
  lp.connect(amp); amp.connect(dry);
  const send = ctx.createGain(); send.gain.value = 0.7; amp.connect(send);
  // Room send follows the bus, so stopping a song also silences its tail input.
  send.connect(room);
  const end = when => {
    amp.gain.cancelScheduledValues(when);
    amp.gain.setTargetAtTime(0, when, 0.028);
    depth.gain.setTargetAtTime(0, when, 0.02);
    [...oscs, lfo, air].forEach(n => n.stop(when + 0.25));
    oscs[0].onended = () => { amp.disconnect(); send.disconnect(); };
  };
  if (dur != null) { end(t + Math.max(0.05, dur)); return () => { try { end(ctx.currentTime); } catch {} }; }
  return () => end(ctx.currentTime);
}

// Band sounds
const hit = (t, out, type, f0, f1, len, gain) => {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len * 0.6);
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0008, t + len);
  o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.02);
};
const puff = (t, out, type, freq, len, gain) => {
  const n = noise(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  f.type = type; f.frequency.value = freq;
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0008, t + len);
  n.connect(f).connect(g).connect(out); n.start(t, Math.random() * 0.8); n.stop(t + len + 0.02);
};
export const kit = {
  kick: (t, o, v = 1) => hit(t, o, 'sine', 120, 42, 0.28, 0.6 * v),
  snare: (t, o, v = 1) => { puff(t, o, 'bandpass', 2100, 0.16, 0.34 * v); hit(t, o, 'triangle', 190, 120, 0.09, 0.2 * v); },
  brush: (t, o, v = 1) => puff(t, o, 'bandpass', 3200, 0.12, 0.13 * v),
  hat: (t, o, v = 1) => puff(t, o, 'highpass', 7800, 0.055, 0.12 * v),
  click: (t, o, hi) => { puff(t, o, 'bandpass', hi ? 4200 : 2600, 0.035, hi ? 0.9 : 0.55); },
  bass(t, o, midi, len, v = 1) {
    const s = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
    s.type = 'sawtooth'; s.frequency.value = midiToFreq(midi);
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(520, t); lp.frequency.exponentialRampToValueAtTime(140, t + 0.35);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.42 * v, t + 0.012); g.gain.setTargetAtTime(0, t + len * 0.8, 0.05);
    s.connect(lp).connect(g).connect(o); s.start(t); s.stop(t + len + 0.35);
  },
  strum(t, o, midis, len, v = 1) {
    midis.forEach((m, i) => {
      const at = t + i * 0.009, s = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
      s.type = 'triangle'; s.frequency.value = midiToFreq(m);
      lp.type = 'lowpass'; lp.frequency.setValueAtTime(2600, at); lp.frequency.exponentialRampToValueAtTime(500, at + 0.3);
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(0.1 * v, at + 0.006); g.gain.exponentialRampToValueAtTime(0.0008, at + len);
      s.connect(lp).connect(g).connect(o); s.start(at); s.stop(at + len + 0.05);
    });
  },
};

// Plays timed events with a lookahead, so audio stays tight when the page is busy.
export class Transport {
  constructor({ events, bpm, length, loop = false, onEnd }) {
    Object.assign(this, { bpm, length, loop, onEnd });
    this.events = [...events].sort((a, b) => a.beat - b.beat);
    this.playing = false; this.at = 0;
  }
  start(from = 0) {
    audio.ready();
    this.bus = ctx.createGain(); this.bus.connect(master);
    this.origin = ctx.currentTime + 0.08; this.base = from;
    this.i = this.events.findIndex(e => e.beat >= from - 1e-6);
    if (this.i < 0) this.i = this.events.length;
    this.lap = 0; this.playing = true;
    this.timer = setInterval(() => this.tick(), 25);
    this.tick();
  }
  raw() { return this.base + (ctx.currentTime - this.origin) * this.bpm / 60; }
  pos() { if (!this.playing) return this.at; const p = this.raw(); return this.loop && p > 0 ? p % this.length : p; }
  timeOf(beat) { return this.origin + (beat - this.base) * 60 / this.bpm; }
  setBpm(bpm) { if (this.playing) { this.base = this.raw(); this.origin = ctx.currentTime; } this.bpm = bpm; }
  tick() {
    const horizon = this.raw() + 0.16 * this.bpm / 60;
    for (;;) {
      if (this.i >= this.events.length) {
        if (!this.loop) break;
        this.i = this.events.findIndex(e => e.beat >= 0); this.lap++;
      }
      const e = this.events[this.i], b = e.beat + this.lap * this.length;
      if (b > horizon) break;
      const t = this.timeOf(b);
      if (t > ctx.currentTime - 0.05) e.play(Math.max(t, ctx.currentTime), this.bus, 60 / this.bpm);
      this.i++;
    }
    if (!this.loop && this.raw() >= this.length) { this.stop(); this.at = this.length; this.onEnd?.(); }
  }
  stop() {
    if (!this.playing) return;
    this.at = this.pos(); this.playing = false; clearInterval(this.timer);
    const b = this.bus; b.gain.setTargetAtTime(0, ctx.currentTime, 0.02); setTimeout(() => b.disconnect(), 250);
  }
}

const ROOTS = { C: 36, D: 38, E: 40, F: 41, G: 43, A: 45, B: 47 };
const voicing = chord => chordPcs(chord).map(pc => 50 + ((pc - 50) % 12 + 12) % 12).sort((a, b) => a - b);

// Builds a backing part from a list of chords, one per bar.
export function bandEvents(chords, style, { sig = 4, offset = 0 } = {}) {
  const ev = [], add = (beat, play) => ev.push({ beat: offset + beat, play });
  chords.forEach((ch, bar) => {
    const b0 = bar * sig, root = ROOTS[ch[0]], minor = /m/.test(ch), notes = voicing(ch), third = minor ? 3 : 4;
    const next = ROOTS[chords[(bar + 1) % chords.length][0]];
    if (style === 'shuffle' || style === 'slow') {
      const slow = style === 'slow';
      const line = slow ? [0, 7, 9, 10] : bar % 2 ? [12, 10, 9, 7] : [0, third, 7, 9];
      for (let q = 0; q < 4; q++) {
        const pitch = q === 3 && next !== root ? next + (next > root ? -1 : 1) : root + line[q];
        add(b0 + q, (t, o, spb) => kit.bass(t, o, pitch, spb * 0.92));
        add(b0 + q, (t, o) => kit.hat(t, o, 1));
        if (slow) add(b0 + q + 1 / 3, (t, o) => kit.hat(t, o, 0.45));
        add(b0 + q + 2 / 3, (t, o) => kit.hat(t, o, 0.7));
        if (q % 2 === 0) add(b0 + q, (t, o) => kit.kick(t, o, q ? 0.8 : 1));
        else add(b0 + q, (t, o) => kit.snare(t, o, slow ? 0.7 : 0.9));
        if (!slow) add(b0 + q + 2 / 3, (t, o, spb) => kit.strum(t, o, notes, spb * 0.3, 0.75));
      }
      if (slow) { add(b0, (t, o, spb) => kit.strum(t, o, notes, spb * 2, 0.8)); add(b0 + 2 + 2 / 3, (t, o, spb) => kit.strum(t, o, notes, spb, 0.6)); }
      if (bar === chords.length - 1) add(b0 + 3 + 2 / 3, (t, o) => kit.snare(t, o, 0.8));
    } else if (style === 'vamp') {
      [[0, 0, 1], [1.5, 7, .7], [2, 12, .9], [3.5, 10, .7]].forEach(([q, i, v]) => add(b0 + q, (t, o, spb) => kit.bass(t, o, root + i, spb * 0.6, v)));
      for (let q = 0; q < 8; q++) add(b0 + q / 2, (t, o) => kit.hat(t, o, q % 2 ? 0.8 : 0.45));
      [0, 2.5].forEach(q => add(b0 + q, (t, o) => kit.kick(t, o)));
      [1, 3].forEach(q => add(b0 + q, (t, o) => kit.snare(t, o, 0.65)));
      [0.5, 2.5, 3].forEach(q => add(b0 + q, (t, o, spb) => kit.strum(t, o, notes, spb * 0.5, 0.8)));
    } else {
      add(b0, (t, o, spb) => kit.bass(t, o, root, spb * 1.4, 0.8));
      if (sig === 4) add(b0 + 2, (t, o, spb) => kit.bass(t, o, root + 7 - (root > 42 ? 12 : 0), spb * 1.3, 0.65));
      for (let q = 1; q < sig; q++) {
        if (sig === 6 ? q === 3 : sig === 3 || q % 2) {
          add(b0 + q, (t, o, spb) => kit.strum(t, o, notes, spb * 1.1, 0.75));
          add(b0 + q, (t, o) => kit.brush(t, o, 0.9));
        }
      }
    }
  });
  return ev;
}

export const songBeat = (song, b) => song.swing ? swingBeat(b) : b;
