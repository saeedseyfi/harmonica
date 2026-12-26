// McLeod pitch method, tuned for the range of a C harp (about 230 Hz to 2200 Hz).
const MIN_F = 225, MAX_F = 2300;

// Quietest sound worth listening to. A phone without automatic gain can deliver a harmonica at an RMS of 0.004.
export const micGate = sensitivity => 0.0006 + (1 - sensitivity) ** 2 * 0.008;

const hann = {};
function amplitude(x, f, sr) {
  const w = 2 * Math.PI * f / sr, c = 2 * Math.cos(w);
  let a = 0, b = 0;
  for (let i = 0; i < x.length; i++) { const s = x[i] + c * a - b; b = a; a = s; }
  return Math.sqrt(Math.max(0, a * a + b * b - c * a * b)) * 4 / x.length;
}

function windowed(buf) {
  const n = buf.length, win = hann[n] ||= Float32Array.from({ length: n }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / n));
  return buf.map((v, i) => v * win[i]);
}

// Beginners often sound two holes at once. This finds the louder reed by its harmonics, or null if nothing stands out.
export function strongestNote(buf, sr) {
  const n = buf.length, x = windowed(buf);
  let power = 0;
  for (const v of buf) power += v * v;
  power /= n;
  const grid = {}, amp = m => grid[m] ??= Math.max(...[-0.25, 0, 0.25].map(d => amplitude(x, 440 * 2 ** ((m + d - 69) / 12), sr)));
  let best = null;
  for (let m = 59; m <= 97; m++) {
    const a = [0, 12, 19, 24].map(h => amp(m + h)), top = Math.max(...a);
    if (a[0] < top * 0.12) continue;
    const score = a[0] + a[1] / 1.41 + a[2] / 1.73 + a[3] / 2;
    if (!best || score > best.score) best = { m, a, score };
  }
  if (!best || best.a.reduce((s, v) => s + v * v / 2, 0) < power * 0.42) return null;
  let top = 0, at = 0;
  const mag = [];
  for (let k = -7; k <= 7; k++) { const v = amplitude(x, 440 * 2 ** ((best.m + k / 10 - 69) / 12), sr); mag.push(v); if (v > top) { top = v; at = k; } }
  const l = mag[at + 6] ?? top, r = mag[at + 8] ?? top, d = l - 2 * top + r;
  return 440 * 2 ** ((best.m + (at + (d ? 0.5 * (l - r) / d : 0)) / 10 - 69) / 12);
}

export function detectPitch(buf, sampleRate) {
  const n = buf.length;
  let sum = 0;
  for (let i = 0; i < n; i++) sum += buf[i] * buf[i];
  const rms = Math.sqrt(sum / n);
  if (rms < 1e-4) return { freq: 0, clarity: 0, rms };

  const maxLag = Math.min(Math.ceil(sampleRate / MIN_F) + 2, n >> 1);
  const minLag = Math.floor(sampleRate / MAX_F);
  const nsdf = new Float32Array(maxLag + 1);
  for (let lag = 0; lag <= maxLag; lag++) {
    let ac = 0, m = 0;
    for (let i = 0; i < n - lag; i++) {
      const a = buf[i], b = buf[i + lag];
      ac += a * b;
      m += a * a + b * b;
    }
    nsdf[lag] = m ? 2 * ac / m : 0;
  }

  // One maximum per positive hump, after the first zero crossing.
  const peaks = [];
  let lag = 1;
  while (lag < maxLag && nsdf[lag] > 0) lag++;
  while (lag < maxLag) {
    while (lag < maxLag && nsdf[lag] <= 0) lag++;
    let best = 0;
    while (lag < maxLag && nsdf[lag] > 0) {
      if (nsdf[lag] >= nsdf[lag - 1] && nsdf[lag] >= nsdf[lag + 1] && (!best || nsdf[lag] > nsdf[best])) best = lag;
      lag++;
    }
    if (best >= minLag) peaks.push(best);
  }
  if (!peaks.length) return { freq: 0, clarity: 0, rms };

  const refined = peaks.map(p => {
    const a = nsdf[p - 1], b = nsdf[p], c = nsdf[p + 1], d = a - 2 * b + c;
    const s = d ? 0.5 * (a - c) / d : 0;
    return { lag: p + s, v: b - 0.25 * (a - c) * s };
  });
  const top = Math.max(...refined.map(p => p.v));
  const pick = refined.find(p => p.v >= top * 0.92);
  const freq = sampleRate / pick.lag, clarity = Math.min(1, pick.v);
  if (clarity < 0.3) return { freq, clarity, rms };
  // Two reeds together can repeat at a pitch nobody is playing, below the harp or with gaps in its harmonics.
  // A real reed shows its first harmonic, or its second and third when the first is weak, and nothing halfway between.
  const x = windowed(buf), at = k => amplitude(x, freq * k, sampleRate), h = [1, 2, 3, 4, 6, 8].map(at), peak = Math.max(...h);
  const real = freq > 235 && (h[0] > 0.07 * peak || (h[1] > 0.07 * peak && h[2] > 0.07 * peak)) && Math.max(at(1.5), at(2.5)) < 0.1 * peak;
  if (real && clarity > 0.93) return { freq, clarity, rms };
  const strong = strongestNote(buf, sampleRate);
  if (!strong) return { freq, clarity: real ? clarity : 0.5, rms };
  const up = 12 * Math.log2(strong / freq), octave = Math.abs(up - 12) < 0.6 || Math.abs(up - 24) < 0.6;
  const keep = Math.abs(up) < 0.6 || (real && octave);
  return { freq: keep ? freq : strong, clarity: Math.max(clarity, 0.85), rms, mixed: !keep || clarity < 0.88 };
}

// Turns raw frames into a steady note plus an attack counter, so two of the same note in a row can be told apart.
export class NoteTracker {
  constructor() { this.reset(); }
  reset() { this.hist = []; this.attack = 0; this.env = 0; this.low = 0; this.floor = 0.0005; this.sounding = false; this.miss = 0; }
  push({ freq, clarity, rms }, gate) {
    // Only unpitched sound counts as room noise. A quiet note must not raise the bar for itself.
    if (clarity < 0.6) this.floor += (Math.min(rms, 0.02) - this.floor) * 0.03;
    const open = Math.max(gate, this.floor * 1.6);
    const ok = freq > 0 && clarity > 0.8 && rms > (this.sounding ? open * 0.6 : open);
    if (!ok) {
      if (++this.miss >= 2) { this.sounding = false; this.hist.length = 0; }
      return this.sounding ? this.last : null;
    }
    this.miss = 0;
    if (!this.sounding) { this.sounding = true; this.attack++; this.age = 0; this.env = this.low = rms; }
    else {
      this.env = Math.max(rms, this.env * 0.985);
      // A note swelling up is still the same note.
      this.low = ++this.age < 7 ? rms : Math.min(this.low * 1.01, rms);
      if (this.low < this.env * 0.5 && rms > this.low * 1.7) { this.attack++; this.age = 0; this.env = this.low = rms; }
    }
    this.hist.push(12 * Math.log2(freq));
    if (this.hist.length > 3) this.hist.shift();
    const s = [...this.hist].sort((a, b) => a - b);
    return this.last = { freq: 2 ** (s[s.length >> 1] / 12), attack: this.attack };
  }
}

// Walks a player through a list of notes, waiting for each one.
export class Follower {
  constructor(targets, { tol = 0.48, need = 0.07, onHit, onWrong, onDone } = {}) {
    Object.assign(this, { targets, tol, need, onHit, onWrong, onDone });
    this.seek(0);
  }
  seek(i) { this.i = i; this.held = 0; this.lastAttack = -1; this.left = true; this.awayT = 0; this.wrongAttack = -1; }
  update(f, dt) {
    const target = this.targets[this.i];
    if (target === undefined) return;
    const prev = this.targets[this.i - 1];
    if (f.midi == null) { this.held = 0; this.awayT = 0; this.left = this.left || f.midi === null; return; }
    const off = Math.abs(f.midi - target);
    if (off < this.tol) {
      this.awayT = 0;
      if (prev === target && !this.left && f.attack === this.lastAttack) return;
      this.held += dt;
      if (this.held >= this.need) {
        this.lastAttack = f.attack; this.left = false; this.held = 0;
        const i = this.i++;
        this.onHit?.(i, f);
        if (this.i >= this.targets.length) this.onDone?.();
      }
      return;
    }
    this.held = 0;
    const stillPrev = prev !== undefined && Math.abs(f.midi - prev) < 0.6 && f.attack === this.lastAttack;
    if (stillPrev) return;
    this.awayT += dt;
    if (this.awayT > 0.06) this.left = true;
    if (this.awayT > 0.22 && this.wrongAttack !== f.attack) { this.wrongAttack = f.attack; this.onWrong?.(this.i, f); }
  }
}

// Scores a performance in time. Feed it song seconds and what was heard.
export class Scorer {
  constructor(notes) { this.notes = notes.map(n => ({ ...n, heard: 0, state: 0 })); }
  update(t, midi, dt) {
    const changed = [];
    this.notes.forEach((n, i) => {
      if (n.state || t < n.start - 0.12) return;
      const len = n.end - n.start;
      if (t <= n.end + 0.1) {
        if (midi != null && Math.abs(midi - n.midi) < 0.48) n.heard += dt;
        if (n.heard >= Math.min(0.35, Math.max(0.06, len * 0.35))) { n.state = 1; changed.push(i); }
      } else { n.state = -1; changed.push(i); }
    });
    return changed;
  }
  result() {
    const hits = this.notes.filter(n => n.state === 1).length, pct = Math.round(100 * hits / this.notes.length);
    let run = 0, best = 0;
    for (const n of this.notes) { run = n.state === 1 ? run + 1 : 0; best = Math.max(best, run); }
    return { hits, total: this.notes.length, pct, best, stars: pct >= 90 ? 3 : pct >= 75 ? 2 : pct >= 50 ? 1 : 0 };
  }
}
