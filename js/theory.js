// Everything the app knows about a 10-hole Richter harmonica in C.
// A "tab" is a string: "4" blow, "-4" draw, "-3''" draw 3 bent two semitones, "8'" blow bend.

export const BLOW = [60, 64, 67, 72, 76, 79, 84, 88, 91, 96];
export const DRAW = [62, 67, 71, 74, 77, 81, 83, 86, 89, 93];
export const DRAW_BENDS = { 1: 1, 2: 2, 3: 3, 4: 1, 6: 1 };
export const BLOW_BENDS = { 8: 1, 9: 1, 10: 2 };

const NAMES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const PCS = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };

export const pcName = m => NAMES[((m % 12) + 12) % 12];
export const noteName = m => pcName(m) + (Math.floor(m / 12) - 1);
export const midiToFreq = (m, a4 = 440) => a4 * 2 ** ((m - 69) / 12);
export const freqToMidi = (f, a4 = 440) => 69 + 12 * Math.log2(f / a4);

export function parseTab(tab) {
  const m = /^([+-]?)(10|[1-9])('{0,3})$/.exec(tab);
  if (!m) return null;
  const hole = +m[2], draw = m[1] === '-', bend = m[3].length;
  const max = (draw ? DRAW_BENDS : BLOW_BENDS)[hole] || 0;
  if (bend > max) return null;
  return { hole, draw, bend, midi: (draw ? DRAW : BLOW)[hole - 1] - bend };
}

export const makeTab = (hole, draw, bend = 0) => (draw ? '-' : '') + hole + "'".repeat(bend);
export const tabMidi = tab => parseTab(tab).midi;
export const isDraw = tab => tab[0] === '-';

export const NATURAL_TABS = [];
export const ALL_TABS = [];
for (let h = 1; h <= 10; h++) {
  for (const draw of [false, true]) {
    NATURAL_TABS.push(makeTab(h, draw));
    const max = (draw ? DRAW_BENDS : BLOW_BENDS)[h] || 0;
    for (let b = 0; b <= max; b++) ALL_TABS.push(makeTab(h, draw, b));
  }
}

// Every place on the harp that sounds this pitch. G4 lives on both blow 3 and draw 2.
export const tabsFor = midi => ALL_TABS.filter(t => tabMidi(t) === Math.round(midi));

export function sayTab(tab) {
  const p = parseTab(tab);
  const bend = ['', ', half step bend', ', whole step bend', ', step and a half bend'][p.bend];
  return `${p.draw ? 'Draw' : 'Blow'} ${p.hole}${bend}`;
}

export function chordPcs(name) {
  const m = /^([A-G][#b]?)(m7|m|7)?$/.exec(name);
  const root = PCS[m[1]];
  const shape = { m7: [0, 3, 7, 10], m: [0, 3, 7], 7: [0, 4, 7, 10] }[m[2]] || [0, 4, 7];
  return shape.map(i => (root + i) % 12);
}

// "4:1.5" is blow 4 for 1.5 beats, "r:1" a rest, "|" starts a new phrase. Lyrics: one word per note, "_" for none.
export function parseSong(src, lyrics = '') {
  const words = lyrics.split(/\s+/).filter(Boolean);
  const notes = [], phrases = [0];
  let beat = 0;
  for (const tok of src.trim().split(/\s+/)) {
    if (tok === '|') { phrases.push(notes.length); continue; }
    const [tab, len] = tok.split(':');
    const beats = len ? +len : 1;
    if (tab !== 'r') {
      const p = parseTab(tab);
      if (!p) throw new Error('Bad tab: ' + tok);
      const w = words[notes.length];
      notes.push({ tab, midi: p.midi, beat, beats, word: !w || w === '_' ? '' : w });
    }
    beat += beats;
  }
  return { notes, phrases, beats: beat, wordCount: words.length };
}

export const swingBeat = b => {
  const i = Math.floor(b), f = b - i;
  return i + (f < 0.5 ? f * 4 / 3 : 2 / 3 + (f - 0.5) * 2 / 3);
};

// Reads tab pasted from elsewhere: 4 +4 -4 -4' -4b 4D 4B (4) ~ and arrows. Unknown words are reported, not guessed.
export function readPastedTab(text) {
  const out = [], skipped = [];
  let anyNote = false;
  for (const line of text.split('\n')) {
    const toks = line.replace(/[−–—]/g, '-').replace(/[’`´′]/g, "'").replace(/["”″]/g, "''")
      .replace(/([+-])\s+(?=\d)/g, '$1').trim().split(/[\s,|]+/).filter(Boolean);
    let lineHas = false;
    for (let raw of toks) {
      let t = raw.replace(/[()~_*.]/g, '');
      const m = /^([+-]?)(10|[1-9])(?:([↑↓])|(?:([DB])(?![a-z])))?('{0,3}|b{0,3})$/.exec(t);
      if (!m) { skipped.push(raw); continue; }
      const draw = m[1] === '-' || m[3] === '↓' || m[4] === 'D';
      const tab = makeTab(+m[2], draw, m[5].length);
      if (!parseTab(tab)) { skipped.push(raw); continue; }
      if (!lineHas && anyNote) out.push('|');
      lineHas = anyNote = true;
      out.push(tab);
    }
  }
  return { src: out.join(' '), count: out.filter(t => t !== '|').length, skipped };
}
