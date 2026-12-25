import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL_TABS, tabMidi, tabsFor, midiToFreq, freqToMidi, parseTab, readPastedTab, noteName, chordPcs } from '../js/theory.js';
import { detectPitch, NoteTracker, Follower, Scorer } from '../js/pitch.js';
import { SONGS, prepare } from '../js/songs.js';
import { LESSONS } from '../js/lessons.js';
import { STYLES, LICKS } from '../js/jamdata.js';
import { merge } from '../js/store.js';

const reed = (f, sr, n = 2048, noise = 0.02) => {
  const amps = [0.5, 1, 0.7, 0.4, 0.3, 0.2, 0.1];
  return Float32Array.from({ length: n }, (_, i) => 0.08 * amps.reduce((s, a, h) => s + a * Math.sin(2 * Math.PI * f * (h + 1) * i / sr + h), 0) + noise * (Math.random() - 0.5));
};

test('richter layout', () => {
  assert.equal(noteName(tabMidi('4')), 'C5');
  assert.equal(noteName(tabMidi('-10')), 'A6');
  assert.equal(noteName(tabMidi("-3''")), 'A4');
  assert.deepEqual(tabsFor(67), ['-2', '3']);
  assert.equal(parseTab("-5'"), null);
  assert.deepEqual(chordPcs('Dm7'), [2, 5, 9, 0]);
});

for (const sr of [44100, 48000]) test(`pitch detector hears every note at ${sr}`, () => {
  for (const tab of ALL_TABS) {
    const { freq, clarity } = detectPitch(reed(midiToFreq(tabMidi(tab)), sr), sr);
    assert.ok(Math.abs(freqToMidi(freq) - tabMidi(tab)) < 0.1, `${tab}: got ${freq}`);
    assert.ok(clarity > 0.85, tab);
  }
});

test('noise is not a note', () => {
  const t = new NoteTracker();
  for (let i = 0; i < 20; i++) assert.equal(t.push(detectPitch(Float32Array.from({ length: 2048 }, () => (Math.random() - 0.5) * 0.1), 48000), 0.01), null);
});

test('tracker counts a new attack after a dip', () => {
  const t = new NoteTracker(), hear = (rms, n) => { let r; for (let i = 0; i < n; i++) r = t.push({ freq: 523, clarity: 0.98, rms }, 0.01); return r.attack; };
  const a = hear(0.1, 20);
  assert.equal(hear(0.1, 20), a);
  hear(0.03, 3);
  assert.equal(hear(0.1, 5), a + 1);
});

test('follower waits, and repeated notes need a new attack', () => {
  const hits = [], f = new Follower([72, 72, 74], { onHit: i => hits.push(i) });
  const play = (midi, attack, s) => { for (let t = 0; t < s; t += 0.016) f.update({ midi, attack }, 0.016); };
  play(76, 1, 0.3); assert.deepEqual(hits, []);
  play(72, 2, 0.5); assert.deepEqual(hits, [0]);
  play(72, 3, 0.3); assert.deepEqual(hits, [0, 1]);
  play(74, 3, 0.3); assert.deepEqual(hits, [0, 1, 2]);
});

test('scorer rewards right notes on time', () => {
  const s = new Scorer([{ midi: 72, start: 0, end: 0.5 }, { midi: 74, start: 0.5, end: 1 }]);
  for (let t = 0; t < 1.3; t += 0.016) s.update(t, t < 0.5 ? 72 : 76, 0.016);
  assert.deepEqual([s.result().hits, s.result().pct], [1, 50]);
});

test('songs are well formed', () => {
  for (const raw of SONGS) {
    const s = prepare(raw);
    const bars = (s.beats - (s.pickup || 0)) / s.sig;
    if (raw.words) assert.equal(s.wordCount, s.notes.length, `${raw.id} words`);
    assert.ok(bars > s.chordList.length - 1 && bars <= s.chordList.length, `${raw.id}: ${bars} bars, ${s.chordList.length} chords`);
    s.chordList.forEach(chordPcs);
  }
});

test('lessons and licks use real notes and real songs', () => {
  const ids = new Set(LESSONS.map(l => l.id));
  assert.equal(ids.size, LESSONS.length);
  for (const l of LESSONS) for (const s of l.steps) {
    if (s.tab) assert.ok(parseTab(s.tab), `${l.id} ${s.tab}`);
    if (s.t === 'seq') s.tabs.split(' ').forEach(t => assert.ok(parseTab(t), `${l.id} ${t}`));
    if (s.t === 'song') assert.ok(SONGS.find(x => x.id === s.id), s.id);
    if (s.t === 'quiz') assert.ok(s.options[s.answer]);
  }
  for (const set of Object.values(LICKS)) for (const l of set) assert.ok(prepare({ src: l.src }).beats <= 8, l.name);
  assert.equal(STYLES.length, 4);
});

test('pasted tab', () => {
  assert.equal(readPastedTab('4 -4 5\n−5 (6)').src, "4 -4 5 | -5 6");
  assert.equal(readPastedTab("-3'' 4D 4B -4b +6").src, "-3'' -4 4 -4' 6");
  const r = readPastedTab('Hello 4 -5b');
  assert.deepEqual([r.src, r.skipped], ['4', ['Hello', '-5b']]);
});

test('merging two devices keeps the best of both, and a reset wins', () => {
  const a = { epoch: 0, days: { d: 5 }, lessons: { x: 1 }, songs: { s: { best: 50 } }, notes: {}, bends: {}, scores: {}, custom: {}, plan: {}, settings: {} };
  const b = { ...a, days: { d: 9 }, songs: { s: { best: 40, stars: 2 } } };
  assert.equal(merge(a, b).days.d, 9);
  assert.deepEqual(merge(a, b).songs.s, { best: 50, stars: 2 });
  assert.deepEqual(merge({ ...a, epoch: 1, days: {} }, b).days, {});
});
