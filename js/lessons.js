// Step kinds: read, hold, seq, chord, bend, song, quiz, go. See views/lesson.js for how each one runs.
const read = (title, body, art) => ({ t: 'read', title, body, art });
const hold = (tab, secs, title, tip) => ({ t: 'hold', tab, secs, title, tip });
const seq = (tabs, title, tip) => ({ t: 'seq', tabs, title, tip });
const chord = (moves, title, tip) => ({ t: 'chord', moves, title, tip });
const bend = (tab, title, tip) => ({ t: 'bend', tab, title, tip });
const quiz = (q, options, answer, why) => ({ t: 'quiz', q, options, answer, why });
const song = (id, tip) => ({ t: 'song', id, tip });
const go = (to, title, body, label) => ({ t: 'go', to, title, body, label });

export const UNITS = [
  { title: 'First breath', lessons: [
    { id: 'meet', title: 'Meet your harmonica', mins: 4, steps: [
      read('Ten holes, twenty notes', '<p>Hold the harp with the numbers on top. Low notes are on the left, high notes on the right.</p><p>Every hole gives you two notes. Breathe out and you get one. Breathe in and you get the other. Players call these <b class="blow">blow</b> and <b class="draw">draw</b>.</p>', 'air'),
      chord(['+2'], 'Blow into holes 1, 2 and 3', 'Put your lips over the first three holes and breathe out gently, like fogging a window. That is a C chord.'),
      chord(['-2'], 'Now breathe in through the same holes', 'Same place, same lips. Breathe in slowly. You should hear a G chord.'),
      read('How tab works', '<p>Harmonica tab is just hole numbers. In this app an up arrow in <b class="blow">yellow</b> means blow. A down arrow in <b class="draw">blue</b> means draw.</p><p>Elsewhere you will see draw notes written with a minus sign, so -4 means draw hole 4.</p>', 'tab'),
      quiz('A tab says -4. What do you do?', ['Blow hole 4', 'Draw hole 4', 'Skip hole 4'], 1, 'The minus sign means draw: breathe in through hole 4.'),
    ] },
    { id: 'grip', title: 'Hold it and breathe', mins: 4, steps: [
      read('The sandwich grip', '<p>Pinch the left end between your left thumb and first finger, with the fingers flat along the top. Let the harp go deep into your hand.</p><p>Bring your right hand in behind it so the two palms make a cup. That cup is your tone control later on.</p>', 'grip'),
      read('Breathe through it, don’t blow at it', '<p>Relax your shoulders and drop your jaw. The air comes from your belly, slow and warm.</p><p>If you run out of breath or feel dizzy, you are pushing too hard. Stop, breathe normally, then use half the air.</p>'),
      chord(['+2', '-2', '+2', '-2'], 'Four slow breaths', 'Out, in, out, in. Aim for the same volume both ways and keep the harp still.'),
      quiz('Your low notes sound choked. What do you try first?', ['Blow harder', 'Relax and use less air', 'Press the harp tighter'], 1, 'A tight mouth and too much air stop the reed from swinging. Less air nearly always fixes it.'),
    ] },
    { id: 'train', title: 'Your first train', mins: 5, steps: [
      read('Chugging', '<p>Harmonica players have been imitating steam trains for over a century. It is two draws and two blows, over and over.</p><p>Say “hucka” on the way in and “hucka” on the way out, then do it through the harp.</p>'),
      chord(['-2', '-2', '+2', '+2'], 'In, in, out, out', 'Holes 1, 2, 3. Take it slowly and leave a tiny gap between chords.'),
      chord(['-2', '-2', '+2', '+2', '-2', '-2', '+2', '+2', '-2', '-2', '+2', '+2'], 'Leave the station', 'Three times around. Start slow, then let it speed up.'),
      chord(['-4', '+4'], 'Blow the whistle', 'Draw holes 3, 4 and 5 for the whistle, then blow the same three holes.'),
    ] },
  ] },
  { title: 'One clean note', lessons: [
    { id: 'pucker', title: 'Find a single note', mins: 6, steps: [
      read('Pucker', '<p>Shape your lips as if you were drinking through a straw, then relax them. Let the harp sit on the wet inside of your lips, not on the dry edge.</p><p>Tilt the back of the harp up a little. That opens the hole to your mouth.</p>', 'lips'),
      hold('4', 2, 'Blow hole 4 for two seconds', 'If two notes ring together, make the opening smaller by bringing the corners of your mouth in.'),
      hold('-4', 2, 'Draw hole 4 for two seconds', 'Keep your lips exactly where they were. Only the breath changes.'),
      hold('5', 2, 'Blow hole 5', 'Slide the harp one hole to the left. Move the harp, not your head.'),
      hold('-2', 2, 'Draw hole 2', 'This one is stubborn for everybody. Drop your jaw, think “aww” and use very little air.'),
    ] },
    { id: 'slide', title: 'Slide between holes', mins: 5, steps: [
      seq('4 5 6 5 4', 'Up three holes and back', 'Stay in contact with the harp while it slides. Moist lips help.'),
      seq('3 4 5 6 6 5 4 3', 'Four holes', 'These four notes make up every bugle call.'),
      song('taps', 'All blow. Let every note ring.'),
    ] },
    { id: 'in-out', title: 'Blow, draw, blow', mins: 6, steps: [
      seq('4 -4 4 -4', 'Hole 4, out and in', 'The change happens in your belly. Your lips do nothing.'),
      seq('5 -5 5 -5', 'Hole 5', 'Same thing, one hole up.'),
      seq('4 -4 5 -4 4', 'Walk between them', 'Move the harp during the breath change, so the two happen together.'),
      song('hot-cross-buns', 'Three notes and you have a tune.'),
    ] },
  ] },
  { title: 'The C major scale', lessons: [
    { id: 'scale-up', title: 'Do re mi, going up', mins: 6, steps: [
      read('Eight notes, holes 4 to 7', '<p>Blow then draw on 4, 5 and 6. That gives you six notes in order.</p><p>Hole 7 flips. The next note up is <b class="draw">draw 7</b>, and then <b class="blow">blow 7</b>. From here to the top of the harp, draw notes come first.</p>', 'scale'),
      seq('4 -4 5 -5 6', 'The first five', 'Blow, draw, blow, draw, blow.'),
      seq('6 -6 -7 7', 'The corner', 'Two draws in a row: slide from draw 6 to draw 7 on one breath.'),
      seq('4 -4 5 -5 6 -6 -7 7', 'The whole scale', 'Say do re mi fa so la ti do in your head as you go.'),
      quiz('Going up the scale, what comes after draw 6?', ['Blow 7', 'Draw 7', 'Blow 6'], 1, 'Draw 6 is A, draw 7 is B, blow 7 is C.'),
    ] },
    { id: 'scale-down', title: 'And back down', mins: 6, steps: [
      seq('7 -7 -6 6', 'Around the corner', 'Blow 7, draw 7, draw 6, blow 6.'),
      seq('6 -5 5 -4 4', 'Home again', 'Finish on blow 4 and let it ring.'),
      seq('4 -4 5 -5 6 -6 -7 7 7 -7 -6 6 -5 5 -4 4', 'Up and down', 'Slow and even is the goal here.'),
      song('frere-jacques', 'Listen for the quick four notes in the middle.'),
    ] },
    { id: 'tunes', title: 'Your first real tunes', mins: 8, steps: [
      read('Three ways to play a song', '<p><b>Listen</b> plays it for you. <b>Step</b> waits for each note, so there is no hurry. <b>Perform</b> runs in time and gives you a score.</p><p>Work one phrase at a time. Loop the part that trips you up.</p>'),
      song('mary', 'Start in Step. Move to Perform when it feels easy.'),
      song('ode', 'The middle section reaches down to blow 3.'),
    ] },
  ] },
  { title: 'Make it sing', lessons: [
    { id: 'tone', title: 'Long tones', mins: 6, steps: [
      read('The best five minutes in practice', '<p>Hold one note and make it beautiful. Drop your jaw, lower your tongue, and imagine a plum in your mouth. The note gets rounder and fuller.</p>', 'mouth'),
      hold('4', 4, 'Blow 4 for four seconds', 'Keep the volume level from start to end.'),
      hold('-4', 4, 'Draw 4 for four seconds', 'Fill up slowly. Leave room before you start.'),
      hold('-3', 4, 'Draw 3 for four seconds', 'Low reeds are big. Give them time and little air.'),
      hold('6', 4, 'Blow 6 for four seconds', 'Small opening, soft air.'),
    ] },
    { id: 'tongue', title: 'Say “ta”', mins: 5, steps: [
      read('Starting notes with your tongue', '<p>To repeat a note cleanly, touch the tip of your tongue to the roof of your mouth, as if saying “ta” or “da”. The air never stops, the tongue just taps it.</p>'),
      seq('4 4 4 4', 'Four on blow 4', 'Ta ta ta ta.'),
      seq('-4 -4 -4 -4', 'Four on draw 4', 'It works breathing in too.'),
      seq('5 5 5 5 5 5 5 6 4 -4 5', 'You know this one', 'It is winter somewhere.'),
      song('jingle-bells', 'Every repeated note gets a “ta”.'),
    ] },
    { id: 'wah', title: 'The hand wah', mins: 5, steps: [
      read('Open and close the cup', '<p>Seal your hands around the back of the harp, then swing the right hand open from the wrist. Closed sounds dark, open sounds bright. Do it while a note rings and it says “wah”.</p>', 'grip'),
      hold('5', 4, 'Blow 5, opening your hand slowly', 'One slow open and close per second.'),
      hold('-4', 4, 'Draw 4, a little faster', 'Quick, loose flaps from the wrist make a tremolo.'),
      song('brahms', 'Use the wah on every long note.'),
    ] },
    { id: 'vibrato', title: 'Vibrato from the throat', mins: 5, steps: [
      read('A silent laugh', '<p>Laugh silently: ha, ha, ha. Feel the little pulses in your throat. Now play a note and let those pulses ride on top of it.</p><p>Start with four slow pulses per breath. Speed comes with the weeks.</p>', 'mouth'),
      hold('-4', 5, 'Draw 4 with slow pulses', 'The pulse is gentle. The note never fully stops.'),
      hold('6', 5, 'Blow 6 with slow pulses', 'Same idea, breathing out.'),
    ] },
  ] },
  { title: 'The whole harp', lessons: [
    { id: 'low', title: 'The low end', mins: 6, steps: [
      read('Holes 1 to 3', '<p>The low reeds are long and slow. They like a relaxed throat and patience.</p><p>Draw 2 and blow 3 are the same note, G. Both are useful, depending on which way you are already breathing.</p>'),
      seq('1 -1 2 -2', 'Climb from the bottom', 'C, D, E, G. There is no F or A down here without bending.'),
      seq('-2 -3 4 -4', 'Up into the middle', 'Aim to make draw 2 as strong as draw 4.'),
      seq('4 -3 -2 2 -1 1', 'Down to the floor', 'Open your mouth more as you go lower.'),
    ] },
    { id: 'high', title: 'The high end', mins: 7, steps: [
      read('Holes 7 to 10', '<p>High reeds are tiny. They answer to a small, focused stream of air, not to force. Keep the tip of your tongue low and the air fast and thin.</p>'),
      hold('7', 2, 'Blow 7', 'Whistle-sized opening, light air.'),
      hold('8', 2, 'Blow 8', 'If nothing comes, back off until it speaks.'),
      seq('7 -8 8 -9 9', 'Up to hole 9', 'Up here draw is the lower hole neighbour: blow 7, draw 8, blow 8.'),
      seq('9 -9 8 -8 7', 'And back', 'Slide smoothly. The distances feel small.'),
      song('silent-night', 'Soft all the way through, even on hole 9.'),
    ] },
    { id: 'grace', title: 'A song that moves people', mins: 8, steps: [
      seq('6 7 8 7 8 -8 7 -6 6', 'The opening line', 'One slow breath per word.'),
      seq('8 9 8 7 8 -8', 'The top', 'Blow 9 is the peak. Stay relaxed.'),
      song('amazing-grace', 'Add hand wah on the long notes.'),
    ] },
  ] },
  { title: 'Bending', lessons: [
    { id: 'first-bend', title: 'Your first bend', mins: 8, steps: [
      read('What a bend is', '<p>Pull the back of your tongue down and back while you draw, and the note drops. You are changing the size of your mouth until the reed follows.</p><p>Whistle a high note, then slide it low. Feel your tongue move? That is the movement. Lips stay still, and pulling harder does not help.</p>', 'bend'),
      hold('-4', 2, 'Start with a clean draw 4', 'You need a solid single note first.'),
      bend("-4'", 'Pull draw 4 down a half step', 'Go from “eee” to “ooo” inside your mouth while you keep drawing. It takes most people days, not minutes.'),
      seq("-4 -4' 4", 'Down and out', 'Draw 4, bent draw 4, blow 4.'),
    ] },
    { id: 'bend-1-6', title: 'Bends on 1 and 6', mins: 8, steps: [
      read('High bends sit forward, low bends sit back', '<p>On hole 6 the tongue moves just a little, near the front. On hole 1 it moves a lot, far down in the throat with the jaw dropped.</p>', 'bend'),
      bend("-6'", 'Draw 6, half step', 'Small and quick, close to the teeth. Think “kee-yoo”.'),
      bend("-1'", 'Draw 1, half step', 'Drop your jaw and think “aww”.'),
      seq("-6 -6' 6", 'Slide home', 'Draw 6, bent, then blow 6.'),
    ] },
    { id: 'bend-3', title: 'The three bends of hole 3', mins: 10, steps: [
      read('One hole, four notes', '<p>Draw 3 bends a half step, a whole step, and a step and a half. The half step is the hardest to hit exactly, and it is the sweetest blues note on the harp.</p>'),
      bend("-3'", 'Draw 3, half step', 'Barely move. It is easy to fall straight through it.'),
      bend("-3''", 'Draw 3, whole step', 'This is the A that is missing from the low end.'),
      bend("-3'''", 'Draw 3, step and a half', 'All the way to the bottom.'),
    ] },
    { id: 'bend-2', title: 'Draw 2, the deep one', mins: 10, steps: [
      hold('-2', 3, 'A strong draw 2', 'Open throat, low tongue.'),
      bend("-2'", 'Half step', 'Halfway down.'),
      bend("-2''", 'Whole step', 'The missing low F. With it you can play a full low scale.'),
      seq("1 -1 2 -2'' -2 -3'' -3 4", 'The low major scale', 'Two of these eight notes are bends. Take your time.'),
      song('auld-lang-syne', 'The whole step bend on draw 3 shows up twice.'),
    ] },
    { id: 'blow-bends', title: 'Blow bends up high', mins: 8, steps: [
      read('Same trick, breathing out', '<p>On holes 8, 9 and 10 the blow notes bend. The movement is tiny and right at the front of your mouth, behind the teeth. Play them short and loud at first.</p>'),
      bend("8'", 'Blow 8, half step', 'Think “kee” to “koo” with the tongue tip.'),
      bend("9'", 'Blow 9, half step', 'Smaller again.'),
      bend("10''", 'Blow 10, whole step', 'The top of the harp. Loud neighbours optional.'),
    ] },
  ] },
  { title: 'Blues', lessons: [
    { id: 'cross-harp', title: 'Cross harp', mins: 7, steps: [
      read('A C harp that plays in G', '<p>Blues players treat <b class="draw">draw 2</b> as home. That puts your C harp in the key of G and moves the bendable draw notes to the centre of the action. It is called second position, or cross harp.</p><p>If a guitarist says “blues in G”, this is your harp.</p>', 'cross'),
      seq('-2 -3 -4 -5', 'The G7 chord, note by note', 'All draw. These four notes work over most of a blues.'),
      seq('-2 -3 -4 5 -4 -3 -2', 'A walking line', 'Lean on draw 2 at both ends.'),
      quiz('A friend wants to jam in G. Where is home on your C harp?', ['Blow 4', 'Draw 2', 'Draw 4'], 1, 'Draw 2 is G. Blow 3 is the same note.'),
    ] },
    { id: 'twelve-bar', title: 'Twelve bars', mins: 8, steps: [
      read('The form', '<p>Four bars of G. Two of C, two of G. One of D, one of C, one of G, and one of D to turn it around.</p><p>Say it as you listen: home, home, home, home, away, away, home, home, tension, release, home, turnaround.</p>', 'twelve'),
      song('back-porch', 'No bends in this one. Leave the rests empty: silence is part of the phrase.'),
      go('jam', 'Play with the band', '<p>Stay on draw 2, 3 and 4 for a whole chorus. Three notes are plenty.</p>', 'Open the jam room'),
    ] },
    { id: 'blues-scale', title: 'The blues scale', mins: 10, steps: [
      read('Six notes with attitude', '<p>Draw 2, draw 3 bent a half step, blow 4, draw 4 bent, draw 4, draw 5, blow 6. Two of them are bends, and those two are where the crying comes from.</p>'),
      seq("-2 -3' 4 -4", 'Without the passing note', 'Get this one solid first.'),
      seq("-2 -3' 4 -4' -4 -5 6", 'The full scale up', 'Touch the bent draw 4 lightly on the way.'),
      seq("6 -5 -4 -4' 4 -3' -2", 'And down', 'Fall onto draw 2 and stay there.'),
      song('midnight-bend', 'Everything from this unit in one chorus.'),
    ] },
    { id: 'licks', title: 'Licks and answers', mins: 8, steps: [
      read('Call and response', '<p>Play something short. Leave a gap. Answer it. That is most of blues phrasing, and it gives you time to breathe.</p>'),
      seq('-4 5 -4 -3 -2', 'A line that falls', 'Finish strong on draw 2.'),
      seq('-2 -2 -3 -4 -4', 'A line that asks', 'Ends in the air, waiting for an answer.'),
      seq("-3' -2 -1 -2", 'A line that growls', 'Low and lazy.'),
      go('jam', 'Trade phrases', '<p>Two bars of playing, two bars of listening. Use the lick cards when you run out of ideas.</p>', 'Open the jam room'),
    ] },
  ] },
  { title: 'Further out', lessons: [
    { id: 'tongue-block', title: 'Tongue blocking', mins: 8, steps: [
      read('The other way to get a note', '<p>Cover four holes with your lips and block the left three with your tongue. Air passes through the right corner. It sounds fat, and lifting the tongue slaps a chord in behind the melody.</p>', 'block'),
      hold('4', 3, 'Blow 4 with your tongue on 1, 2, 3', 'Tip of the tongue between the holes, relaxed and wide.'),
      hold('-4', 3, 'Draw 4 the same way', 'Leave the tongue where it is.'),
      seq('4 -4 5 -5 6', 'Walk up, still blocking', 'Expect this to feel odd for a week.'),
    ] },
    { id: 'third-position', title: 'Third position', mins: 8, steps: [
      read('Minor moods in D', '<p>Make <b class="draw">draw 4</b> your home and the C harp plays in D minor. The scale runs straight through holes 4 to 8 with no bends, and draw 4, 5 and 6 together are a D minor chord.</p>'),
      seq('-4 5 -5 6 -6 -7 7 -8', 'D dorian, going up', 'Home on draw 4, home again on draw 8.'),
      seq('-8 7 -7 -6 6 -5 5 -4', 'And down', 'Dark and smooth.'),
      go('jam', 'Try the Dorian groove', '<p>Pick “Dorian groove” in the jam room. Start and end your lines on draw 4 or draw 8.</p>', 'Open the jam room'),
    ] },
    { id: 'care', title: 'Look after your harp', mins: 3, steps: [
      read('After you play', '<p>Tap the holes against your palm to knock the moisture out, wipe the covers, and let it dry before you close the case. Brass reeds last longest when they dry out between sessions.</p>'),
      read('Before you play', '<p>Rinse your mouth. Warm the harp in your hands for a minute, especially in winter. Play gently for the first few hours of a new harp’s life.</p><p>Bend with your mouth, never with force. Hard drawing is what cracks reeds and sends them flat.</p>'),
      quiz('A reed is stuck. What is the most likely cause?', ['It is broken', 'Moisture or a bit of lint', 'It needs tuning'], 1, 'Tap it out, let it dry, then try again. Lint can be lifted out carefully with a toothpick after removing the cover.'),
    ] },
  ] },
];

export const LESSONS = UNITS.flatMap((u, ui) => u.lessons.map(l => ({ ...l, unit: ui, unitTitle: u.title })));
export const getLesson = id => LESSONS.find(l => l.id === id);
export const nextLesson = done => LESSONS.find(l => !done[l.id]);
