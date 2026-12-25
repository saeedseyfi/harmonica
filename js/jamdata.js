const BLUES = 'G7 G7 G7 G7 C7 C7 G7 G7 D7 C7 G7 D7'.split(' ');
export const STYLES = [
  { id: 'shuffle', name: 'Chicago shuffle', key: 'Blues in G', pos: '2nd position, home is draw 2', band: 'shuffle', bpm: 104, chords: BLUES, home: '-2' },
  { id: 'slow', name: 'Slow blues', key: 'Blues in G', pos: '2nd position, home is draw 2', band: 'slow', bpm: 58, chords: BLUES, home: '-2' },
  { id: 'folk', name: 'Campfire', key: 'Folk in C', pos: '1st position, home is blow 4', band: 'folk', bpm: 100, chords: 'C C F C C C G G C C F C C G C C'.split(' '), home: '4' },
  { id: 'dorian', name: 'Dorian groove', key: 'D minor', pos: '3rd position, home is draw 4', band: 'vamp', bpm: 92, chords: 'Dm7 Dm7 G7 G7 Dm7 Dm7 G7 G7'.split(' '), home: '-4' },
];
// Lick lengths are in beats and always fit two bars.
export const LICKS = {
  G: [
    { name: 'The faller', src: '-4 5:.5 -4:.5 -3 -2 -2:2' },
    { name: 'The question', src: '-2:.5 -2:.5 -3 -4 -4:2' },
    { name: 'Porch swing', src: '-2 -3:.5 -4:.5 5 -4:.5 -3:.5 -2:2' },
    { name: 'High answer', src: '6 -6:.5 6:.5 -5 -4 -4:2' },
    { name: 'The growl', src: "-3':.5 -2:.5 -1 -2:2" },
    { name: 'Crying four', src: "-4 -4' 4 -3' -2:2" },
  ],
  C: [
    { name: 'Sunrise', src: '4 5 6 -6:.5 6:.5 5:2' },
    { name: 'Walk home', src: '6 -5:.5 5:.5 -4 4 4:2' },
    { name: 'Hill climb', src: '5 6 -6 7 7:2' },
    { name: 'Campfire hum', src: '6 -6 6 5 -4:2 4:2' },
  ],
  D: [
    { name: 'Night walk', src: '-4 5:.5 -5:.5 6 -6 -6:2' },
    { name: 'Smoke', src: '-8 7:.5 -7:.5 -6 6 -6:2' },
    { name: 'Back door', src: '-6 6:.5 -5:.5 5 -4 -4:2' },
    { name: 'Two moods', src: '-4 -5 -6 -5 -4:2' },
  ],
};
