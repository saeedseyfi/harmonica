import { parseSong, swingBeat } from './theory.js';
import { store } from './store.js';

// Traditional and public domain melodies, plus two blues studies written for this app.
// chords: one per bar. pickup: beats before bar one.
export const SONGS = [
  { id: 'taps', title: 'Taps', by: 'Bugle call, 1862', level: 1, bpm: 66, sig: 4, blurb: 'Blow only. Four holes, no breath changes.',
    chords: 'C C C C C C C C', src: "3:1.5 3:.5 4:2 | 3:1.5 4:.5 5:2 | 3 4 5 3 4 5 3 4 5:2 | 4:1.5 5:.5 6:2 5 4 3:2 | 3:1.5 3:.5 4:3",
    words: 'Day is done gone the sun from the lakes from the hills from the sky all is well safe- ly rest God is nigh' },
  { id: 'hot-cross-buns', title: 'Hot Cross Buns', by: 'Traditional', level: 1, bpm: 84, sig: 4, blurb: 'Three notes in a row, one breath change.',
    chords: 'C C C C', src: "5 -4 4:2 | 5 -4 4:2 | 4:.5 4:.5 4:.5 4:.5 -4:.5 -4:.5 -4:.5 -4:.5 | 5 -4 4:2",
    words: 'Hot cross buns hot cross buns one a pen- ny two a pen- ny hot cross buns' },
  { id: 'mary', title: 'Mary Had a Little Lamb', by: 'Traditional, 1830', level: 1, bpm: 96, sig: 4, blurb: 'Holes 4, 5 and one jump to 6.',
    chords: 'C C G C C C G C', src: "5 -4 4 -4 5 5 5:2 | -4 -4 -4:2 5 6 6:2 | 5 -4 4 -4 5 5 5 5 | -4 -4 5 -4 4:4",
    words: 'Ma- ry had a lit- tle lamb lit- tle lamb lit- tle lamb Ma- ry had a lit- tle lamb its fleece was white as snow' },
  { id: 'ode', title: 'Ode to Joy', by: 'Beethoven, 1824', level: 1, bpm: 96, sig: 4, blurb: 'Smooth steps up and down. Reach for 3 blow once.',
    chords: 'C G C G C G C C G G G G C G C C',
    src: "5 5 -5 6 6 -5 5 -4 | 4 4 -4 5 5:1.5 -4:.5 -4:2 | 5 5 -5 6 6 -5 5 -4 | 4 4 -4 5 -4:1.5 4:.5 4:2 | -4 -4 5 4 -4 5:.5 -5:.5 5 4 | -4 5:.5 -5:.5 5 -4 4 -4 3:2 | 5 5 -5 6 6 -5 5 -4 | 4 4 -4 5 -4:1.5 4:.5 4:2" },
  { id: 'frere-jacques', title: 'Frère Jacques', by: 'Traditional', level: 2, bpm: 100, sig: 4, blurb: 'Every phrase comes twice, so you get a second try.',
    chords: 'C C C C C C C C', src: "4 -4 5 4 4 -4 5 4 | 5 -5 6:2 5 -5 6:2 | 6:.5 -6:.5 6:.5 -5:.5 5 4 6:.5 -6:.5 6:.5 -5:.5 5 4 | 4 3 4:2 4 3 4:2",
    words: 'Frè- re Jac- ques Frè- re Jac- ques dor- mez vous dor- mez vous son- nez les ma- ti- nes son- nez les ma- ti- nes ding dang dong ding dang dong' },
  { id: 'twinkle', title: 'Twinkle, Twinkle', by: 'Traditional, 1761', level: 2, bpm: 92, sig: 4, blurb: 'Starts with a clean jump from 4 to 6.',
    chords: 'C F G C C G C G C F G C', src: "4 4 6 6 -6 -6 6:2 | -5 -5 5 5 -4 -4 4:2 | 6 6 -5 -5 5 5 -4:2 | 6 6 -5 -5 5 5 -4:2 | 4 4 6 6 -6 -6 6:2 | -5 -5 5 5 -4 -4 4:2",
    words: 'Twin- kle twin- kle lit- tle star how I won- der what you are up a- bove the world so high like a dia- mond in the sky twin- kle twin- kle lit- tle star how I won- der what you are' },
  { id: 'row', title: 'Row Your Boat', by: 'Traditional, 1852', level: 2, bpm: 168, sig: 6, click: 3, blurb: 'Rolling three-beat feel with a run down the chord.',
    chords: 'C C C C C C G C', src: "4:3 4:3 4:2 -4 5:3 | 5:2 -4 5:2 -5 6:6 | 7 7 7 6 6 6 5 5 5 4 4 4 | 6:2 -5 5:2 -4 4:6",
    words: 'Row row row your boat gent- ly down the stream mer- ri- ly mer- ri- ly mer- ri- ly mer- ri- ly life is but a dream' },
  { id: 'jingle-bells', title: 'Jingle Bells', by: 'J. Pierpont, 1857', level: 2, bpm: 132, sig: 4, blurb: 'Repeated notes. Say "ta" to separate them.',
    chords: 'C C C C F C G G C C C C F C G C',
    src: "5 5 5:2 5 5 5:2 | 5 6 4:1.5 -4:.5 5:4 | -5 -5 -5:1.5 -5:.5 -5 5 5 5:.5 5:.5 | 5 -4 -4 5 -4:2 6:2 | 5 5 5:2 5 5 5:2 | 5 6 4:1.5 -4:.5 5:4 | -5 -5 -5:1.5 -5:.5 -5 5 5 5:.5 5:.5 | 6 6 -5 -4 4:4",
    words: 'Jin- gle bells jin- gle bells jin- gle all the way oh what fun it is to ride in a one horse o- pen sleigh hey jin- gle bells jin- gle bells jin- gle all the way oh what fun it is to ride in a one horse o- pen sleigh' },
  { id: 'saints', title: 'When the Saints', by: 'Traditional', level: 2, bpm: 132, sig: 4, pickup: 3, blurb: 'The harmonica standard everybody knows.',
    chords: 'C C C C C C G G C C F F C G C C',
    src: "4 5 -5 6:4 | r 4 5 -5 6:4 | r 4 5 -5 6:2 5:2 4:2 5:2 -4:4 | r 5 5 -4 4:3 4 5:2 6 6 -5:3 | r:2 r 5 -5 6:2 5:2 4:2 -4:2 4:4 r",
    words: 'Oh when the saints go march- ing in oh when the saints go march- ing in Lord I want to be in that num- ber when the saints go march- ing in' },
  { id: 'brahms', title: 'Brahms’ Lullaby', by: 'J. Brahms, 1868', level: 3, bpm: 84, sig: 3, pickup: 1, blurb: 'Quiet breath, wide leaps, holes 4 to 7.',
    chords: 'C C C G G G G C F C G C F C G C',
    src: "5:.5 5:.5 6:2 5:.5 5:.5 6:2 | 5:.5 6:.5 7 -7:1.5 -6:.5 -6 6 | -4:.5 5:.5 -5 -4 -4:.5 5:.5 -5:2 | -4:.5 -5:.5 -7:.5 -6:.5 6 -7 7:2 | 4:.5 4:.5 7:2 -6:.5 -5:.5 6:2 | 5:.5 4:.5 -5 6 -6 6:2 | 4:.5 4:.5 7:2 -6:.5 -5:.5 6:2 5:.5 4:.5 -5 5 -4 4:2" },
  { id: 'silent-night', title: 'Silent Night', by: 'F. X. Gruber, 1818', level: 3, bpm: 84, sig: 3, blurb: 'Long phrases that climb to hole 9.',
    chords: 'C C C C G G C C F F C C F F C C G G C C C G C C',
    src: "6:1.5 -6:.5 6 5:3 6:1.5 -6:.5 6 5:3 | -8:2 -8 -7:3 7:2 7 6:3 | -6:2 -6 7:1.5 -7:.5 -6 6:1.5 -6:.5 6 5:3 | -6:2 -6 7:1.5 -7:.5 -6 6:1.5 -6:.5 6 5:3 | -8:2 -8 -9:1.5 -8:.5 -7 7:3 8:3 | 7 6 5 6:1.5 -5:.5 -4 4:6",
    words: 'Si- _ lent night ho- _ ly night all is calm all is bright round yon vir- _ gin mo- ther and child ho- ly in- fant so ten- der and mild sleep in hea- ven- ly peace _ sleep _ in hea- ven- ly peace' },
  { id: 'merry-christmas', title: 'We Wish You a Merry Christmas', by: 'Traditional', level: 3, bpm: 144, sig: 3, pickup: 1, blurb: 'Quick breath changes around holes 6 to 8.',
    chords: 'C F D7 G E7 Am G C C G Am G C C G C',
    src: "6 7 7:.5 -8:.5 7:.5 -7:.5 -6 -6 -6 | -8 -8:.5 8:.5 -8:.5 7:.5 -7 6 6 | 8 8:.5 -9:.5 8:.5 -8:.5 7 -6 6:.5 6:.5 | -6 -8 -7 7:2 | 6 7 7 7 -7:2 -7 7 -7 -6 6:2 | -8 8 -8 7 9 6 6:.5 6:.5 -6 -8 -7 7:2",
    words: 'We wish you a mer- ry Christ- mas we wish you a mer- ry Christ- mas we wish you a mer- ry Christ- mas and a hap- py New Year good ti- dings we bring to you and your kin good ti- dings for Christ- mas and a hap- py New Year' },
  { id: 'susanna', title: 'Oh! Susanna', by: 'S. Foster, 1848', level: 3, bpm: 126, sig: 4, pickup: 1, blurb: 'Fast, bouncy, and full of draw 4 and draw 6.',
    chords: 'C C C G C C G C F F C G C C G C',
    src: "4:.5 -4:.5 5 6 6:1.5 -6:.5 6 5 4:1.5 -4:.5 5 5 -4 4 -4:3 | 4:.5 -4:.5 5 6 6:1.5 -6:.5 6 5 4:1.5 -4:.5 5 5 -4 -4 4:4 | -5:2 -5:2 -6 -6:2 -6 6 6 5 4 -4:3 | 4:.5 -4:.5 5 6 6:1.5 -6:.5 6 5 4:1.5 -4:.5 5 5 -4 -4 4:3",
    words: "Oh I come from Al- a- bam- a with a ban- jo on my knee I'm go- ing to Lou- 'si- an- a my true love _ for to see Oh Su- san- na oh don't you cry for me for I come from Al- a- bam- a with my ban- jo on my knee" },
  { id: 'amazing-grace', title: 'Amazing Grace', by: 'Traditional, 1835', level: 3, bpm: 76, sig: 3, pickup: 1, blurb: 'High and singing. Hold the long notes to the end.',
    chords: 'C C F C C C G G C C F C C G C C',
    src: "6 7:2 8:.5 7:.5 8:2 -8 7:2 -6 6:2 | 6 7:2 8:.5 7:.5 8:2 -8 9:5 | 8 9:2 8:.5 7:.5 8:2 -8 7:2 -6 6:2 | 6 7:2 8:.5 7:.5 8:2 -8 7:5",
    words: 'A- ma- zing _ grace how sweet the sound that saved a _ wretch like me I once was _ lost but now am found was blind but _ now I see' },
  { id: 'back-porch', title: 'Back Porch Shuffle', by: 'Ten Holes study', level: 4, bpm: 96, sig: 4, swing: true, band: 'shuffle', blurb: 'A 12-bar blues in G with no bends. Home is draw 2.',
    chords: 'G7 G7 G7 G7 C7 C7 G7 G7 D7 C7 G7 D7',
    src: "-4 5:.5 -4:.5 -3 -2 -2:2 r:2 | -4 5:.5 -4:.5 -3 -2 -2:2 r:2 | 6 -6:.5 6:.5 5 4 4:2 r:2 | -4 5:.5 -4:.5 -3 -2 -2:2 r:2 | -4 -5:.5 -4:.5 -4:2 4 5:.5 4:.5 3 2 | -2:.5 -3:.5 -4:.5 -3:.5 -2:2 -1:2 -2:2" },
  { id: 'midnight-bend', title: 'Midnight Bend', by: 'Ten Holes study', level: 5, bpm: 72, sig: 4, swing: true, band: 'shuffle', blurb: 'Blues scale phrases with bends on draw 3 and 4.',
    chords: 'G7 G7 G7 G7 C7 C7 G7 G7 D7 C7 G7 D7',
    src: "-2 -3':.5 4:.5 -4':.5 4:.5 -3' -2:2 r:2 | -2 -3':.5 4:.5 -4:2 -4':.5 4:.5 -3' -2:2 | 4 -3':.5 4:.5 -4' 4 4:2 r:2 | -5 -4:.5 -4':.5 4 -3' -2:2 r:2 | -4:2 -4':.5 4:.5 -3' 4 -3':.5 4:.5 -3' -2 | -3':.5 -2:.5 -3':.5 4:.5 -2:2 -1:2 -2:2" },
  { id: 'auld-lang-syne', title: 'Auld Lang Syne', by: 'Traditional, 1799', level: 5, bpm: 88, sig: 4, pickup: 1, blurb: 'Needs the whole step bend on draw 3.',
    chords: 'C G C F C G F C C G C F C G F C',
    src: "3 4:1.5 4:.5 4 5 -4:1.5 4:.5 -4 5 | 4:1.5 4:.5 5 6 -6:3 -6 | 6:1.5 5:.5 5 4 -4:1.5 4:.5 -4 5 | 4:1.5 -3'':.5 -3'' 3 4:3 | -6 6:1.5 5:.5 5 4 -4:1.5 4:.5 -4 -6 | 6:1.5 5:.5 5 6 -6:3 | 7 6:1.5 5:.5 5 4 -4:1.5 4:.5 -4 5 | 4:1.5 -3'':.5 -3'' 3 4:3",
    words: "Should auld ac- quain- tance be for- got and ne- ver brought to mind should auld ac- quain- tance be for- got and days of auld lang syne for auld _ lang _ syne my dear for auld _ lang _ syne we'll take a cup of kind- ness yet for auld _ lang _ syne" },
];

export const LEVELS = ['', 'First songs', 'Getting around', 'Whole harp', 'Blues', 'With bends'];

export function getSong(id) {
  const raw = SONGS.find(s => s.id === id);
  if (raw) return raw;
  const c = store.s.custom[id];
  return c && !c.gone ? { id, title: c.title, by: 'Your tab', level: 0, bpm: c.bpm || 90, sig: 4, src: c.src, mine: true, blurb: '' } : null;
}

// Adds phrase ends and swung beats for playback.
export function prepare(song) {
  const p = parseSong(song.src, song.words), warp = song.swing ? swingBeat : b => b;
  const notes = p.notes.map((n, i) => ({ ...n, i, at: warp(n.beat), to: warp(n.beat + n.beats) }));
  const phrases = p.phrases.map((from, k) => {
    const end = p.phrases[k + 1] ?? notes.length;
    return { from, to: end, at: notes[from].at, end: notes[end - 1].to };
  }).filter(x => x.to > x.from);
  return { ...song, notes, phrases, beats: p.beats, wordCount: p.wordCount, chordList: song.chords ? song.chords.split(' ') : null };
}
