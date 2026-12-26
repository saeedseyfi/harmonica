# Ten Holes

Learn harmonica on a 10-hole diatonic harp in C, with an app that listens. Plain HTML, CSS and JavaScript modules, no build step.

## Run it

```
npm start
```

Open http://localhost:8080. Browsers allow the microphone on `localhost` and on HTTPS. Any static host works, and on HTTPS the app installs to a home screen and runs offline.

## Put it online

GitHub Pages serves the repository as it is: Settings, Pages, Deploy from a branch, pick the branch and `/ (root)`. Every push updates the site.

## What is in it

- **Today**: a daily set, a practice goal and a streak
- **Lessons**: 28 lessons in 8 units, from the first breath to bends, blues and third position
- **Songs**: 17 songs with Listen, Step (waits for each note) and Perform (scored), plus your own pasted tab
- **Jam**: four backing bands with chord tones lit on the harp, and licks to copy
- **Tools**: bend trainer, free play with automatic tab, Echo ear game, long tones, note map, metronome

Without a microphone, play the on-screen harp by touch, or with the keyboard: `1` to `0` blow, `Q` to `P` draw.

## Where things live

| File | Job |
| --- | --- |
| `js/theory.js` | Harp layout, bends, tab parsing |
| `js/pitch.js` | Pitch detection, note tracking, scoring |
| `js/input.js` | Microphone, taps and keys as one stream of notes |
| `js/audio.js` | Reed synth, band and timing |
| `js/songs.js`, `js/lessons.js`, `js/jamdata.js` | Content |
| `js/store.js` | Progress, saved in the browser |
| `js/views/` | Screens |

Songs are written as `hole:beats`. `-` means draw, `'` means a half step bend, `r` is a rest and `|` ends a phrase:

```
5 -4 4:2 | 5 -4 4:2
```

Add new files to the list in `sw.js` so they work offline.

## Tests

```
npm test
```

Checks pitch detection on every note, scoring, song timing and lyrics, and lesson content.

Fonts: Caprasimo and Figtree, SIL Open Font License (`fonts/`).
