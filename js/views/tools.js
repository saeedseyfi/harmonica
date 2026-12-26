import { $, $$, icon, chip, chips, harp, toast, stars, esc } from '../ui.js';
import { gauge } from '../gauge.js';
import { input } from '../input.js';
import { reed, audio, Transport, kit } from '../audio.js';
import { store } from '../store.js';
import { Follower } from '../pitch.js';
import { ALL_TABS, NATURAL_TABS, tabMidi, tabsFor, parseTab, makeTab, sayTab, noteName, pcName, isDraw } from '../theory.js';
import { tabSheet } from './pages.js';

const top = (t, extra = '') => `<div class="pagehead tool"><a class="iconbtn" href="#tools" aria-label="Back to tools">${icon('back')}</a><h1>${t}</h1>${extra}</div>`;

export function bends(el) {
  const list = ["-4'", "-6'", "-1'", "-3'", "-3''", "-3'''", "-2'", "-2''", "8'", "9'", "10'", "10''"], tips = { 1: 'Jaw dropped, tongue far back. Think “aww”.', 2: 'Open throat. Slide from “ee” to “oh”.', 3: 'Stop at the line you want. It is easy to fall past it.', 4: 'Raise the back of the tongue, as in “eee-ooo”.', 6: 'A small, quick move near the front of the mouth.', 8: 'Tongue tip just behind the teeth, short and firm.', 9: 'Even smaller than hole 8.', 10: 'Tiny movement, strong thin air.' };
  let tab = list[0], n = 0;
  el.innerHTML = `<div class="wrap narrow">${top('Bend trainer')}<div class="picker" role="group" aria-label="Pick a bend">${list.map(t => `<button data-t="${t}">${chip(t)}<small>${store.s.bends[t] || 0}</small></button>`).join('')}</div>
    <canvas class="gauge tall" role="img" aria-label="Live pitch against the target"></canvas><p class="tip" aria-live="polite"></p><div class="row"><button class="btn ghost" id="bend-hear">${icon('sound')}Hear the bend</button><span class="dim" id="bend-n"></span></div><div class="deck"></div></div>`;
  const H = harp($('.deck', el), { bends: true });
  const G = gauge($('.gauge', el), { onHold() { n++; if (input.frame.src === 'mic') { store.s.bends[tab] = (store.s.bends[tab] || 0) + 1; store.save(); $(`[data-t="${tab}"] small`, el).textContent = store.s.bends[tab]; } $('#bend-n', el).textContent = `${n} held this session`; $('.tip', el).textContent = 'Held. Release it, then find it again from the clean note.'; setTimeout(() => G.set(tab), 700); } });
  const pick = t => { tab = t; G.set(t); H.hint([t]); $$('[data-t]', el).forEach(b => b.setAttribute('aria-pressed', b.dataset.t === t)); $('.tip', el).textContent = tips[parseTab(t).hole]; };
  $$('[data-t]', el).forEach(b => b.onclick = () => pick(b.dataset.t));
  $('#bend-hear', el).onclick = () => { const p = parseTab(tab); reed(tabMidi(tab), { from: tabMidi(makeTab(p.hole, p.draw)), dur: 1.8 }); input.deafen(1.9); };
  pick(tab); const un = input.on((f, dt) => G.update(f, dt));
  return () => { un(); H.destroy(); };
}

export function free(el) {
  let tape = [], cand = null, breath = -1, t = 0, atk = -1, quiet = 0, last = null;
  el.innerHTML = `<div class="wrap narrow">${top('Free play')}<div class="heard"><b>Play</b><p>any note</p><div class="cents" aria-hidden="true"><i></i></div></div><div class="deck"></div>
    <div class="tapehead"><h2>Your tab</h2><div class="row"><button class="btn ghost" id="undo">Undo</button><button class="btn ghost" id="clear">Clear</button><button class="btn ghost" id="copy">Copy</button><button class="btn" id="keep">Save as a song</button></div></div><div class="tape artchips row" aria-live="off"></div></div>`;
  const H = harp($('.deck', el), { bends: true }), big = $('.heard b', el), sub = $('.heard p', el), needle = $('.cents i', el), out = $('.tape', el);
  const text = () => tape.join(' ').replace(/ ?\| ?/g, '\n').trim();
  const show = () => { out.innerHTML = tape.length ? chips(tape) : '<p class="dim">Play a few notes and they show up here. A pause starts a new line.</p>'; const has = tape.length; $$('.tapehead button', el).forEach(b => b.disabled = !has); out.scrollTop = 1e6; };
  $('#undo', el).onclick = () => { tape.pop(); if (tape.at(-1) === '|') tape.pop(); show(); }; $('#clear', el).onclick = () => { tape = []; show(); };
  $('#copy', el).onclick = () => navigator.clipboard.writeText(text()).then(() => toast('Tab copied'), () => toast('Copying is blocked here. Use Save as a song.'));
  $('#keep', el).onclick = () => tabSheet(text());
  const un = input.on((f, dt) => {
    if (f.midi == null) { quiet += dt; cand = null; if (quiet > 1.6 && tape.length && tape.at(-1) !== '|') tape.push('|'); return; }
    quiet = 0; const m = Math.round(f.midi), c = Math.round((f.midi - m) * 100), at = tabsFor(m);
    big.textContent = pcName(m); sub.textContent = at.length ? at.map(sayTab).join(' or ') : 'between the holes'; needle.style.left = 50 + c + '%';
    needle.className = Math.abs(c) < 15 ? 'good' : '';
    if (cand !== m || breath !== f.attack) { cand = m; breath = f.attack; t = 0; } t += dt;
    if (t > 0.09 && at.length && (f.attack !== atk || last !== m)) { const prev = parseTab(tape.at(-1) || ''); tape.push(at.find(x => !prev || isDraw(x) === prev.draw) || at[0]); atk = f.attack; last = m; if (tape.length > 400) tape.shift(); show(); }
  });
  show(); return () => { un(); H.destroy(); };
}

export function echo(el) {
  const SETS = [['4 5 6', 'Blow 4 to 6'], ['4 -4 5 -5 6', 'Middle of the harp'], ['4 -4 5 -5 6 -6 -7 7', 'Full scale'], ['-2 -3 4 -4 5 -5 6', 'Blues side']];
  let set = 1, seq = [], F = null, lives = 3, timers = [], over = true;
  el.innerHTML = `<div class="wrap narrow">${top('Echo')}<div class="echo"><p class="round"></p><p class="huge">Listen, then play it back</p><p class="lives" aria-label="Lives"></p><div class="run"></div><div class="row"><button class="btn big" id="echo-go">${icon('play')}Start</button><button class="btn ghost" id="echo-again" hidden>${icon('sound')}Hear it again</button></div></div><div class="deck"></div>
    <label class="pick"><span>Notes</span><select id="echo-set">${SETS.map((s, i) => `<option value="${i}" ${i === set ? 'selected' : ''}>${s[1]}</option>`).join('')}</select></label></div>`;
  const H = harp($('.deck', el)), msg = $('.huge', el), run = $('.run', el), go = $('#echo-go', el), again = $('#echo-again', el);
  const later = (fn, s) => timers.push(setTimeout(fn, s * 1000)), wipe = () => { timers.forEach(clearTimeout); timers = []; };
  const head = () => { $('.round', el).textContent = seq.length ? `Round ${seq.length}` : store.s.scores.echo ? `Your best: round ${store.s.scores.echo}` : ''; $('.lives', el).innerHTML = [0, 1, 2].map(i => `<i class="${i < lives ? 'on' : ''}"></i>`).join(''); };
  const dots = n => run.innerHTML = seq.map((t, i) => i < n ? chip(t, { cls: 'ok' }) : '<span class="chip blank">?</span>').join('');
  function demo() {
    F = null; wipe(); msg.textContent = 'Listen'; dots(0); again.hidden = true; const gap = 0.55, t0 = audio.ready().currentTime + 0.25;
    seq.forEach((t, i) => { reed(tabMidi(t), { at: t0 + i * gap, dur: gap * 0.85 }); if (seq.length === 1) later(() => H.hint([t]), 0.25); });
    input.deafen(0.25 + seq.length * gap);
    later(() => { msg.textContent = 'Your turn'; again.hidden = false; if (seq.length > 1) H.hint([]); F = new Follower(seq.map(tabMidi), { onHit: i => { dots(i + 1); H.hint([]); }, onWrong: miss, onDone: () => { F = null; msg.textContent = 'Yes'; later(next, 0.8); } }); }, 0.45 + seq.length * gap);
  }
  function next() { const pool = SETS[set][0].split(' '); let t; do t = pool[Math.random() * pool.length | 0]; while (t === seq.at(-1) && seq.at(-2) === t); seq.push(t); store.s.scores.echo = Math.max(store.s.scores.echo || 0, seq.length - 1); head(); demo(); }
  function miss() { F = null; lives--; head(); if (lives) { msg.textContent = 'Close. Once more'; later(demo, 0.9); } else { over = true; msg.textContent = `You made it to round ${seq.length}`; run.innerHTML = chips(seq); again.hidden = true; go.hidden = false; go.innerHTML = icon('loop') + 'Play again'; H.hint([]); store.save(); } }
  go.onclick = () => { seq = []; lives = 3; over = false; go.hidden = true; next(); };
  again.onclick = demo; $('#echo-set', el).onchange = e => { set = +e.target.value; if (!over) go.onclick(); };
  head(); const un = input.on((f, dt) => F?.update(f, dt));
  return () => { wipe(); un(); H.destroy(); store.save(); };
}

export function map(el) {
  const S = [['Natural notes', NATURAL_TABS], ['C major', "4 -4 5 -5 6 -6 -7 7 1 -1 2 -2'' -2 3 -3'' -3 -8 8 -9 9 -10 10' 10".split(' ')], ['G blues', "-2 3 -3' 4 -4' -4 -5 6 -1 -1' 1 -2'' 10'' 9 -9 -8 8' 7 9'".split(' ').filter(t => [7, 10, 0, 1, 2, 5].includes(tabMidi(t) % 12))], ['G major pentatonic', ALL_TABS.filter(t => [7, 9, 11, 2, 4].includes(tabMidi(t) % 12))], ['D dorian', "-4 5 -5 6 -6 -7 7 -8 8 -9 9 -10 -1 2 -2'' -2 3 -3'' -3 4 1".split(' ')], ['Blow chord, C', '1 2 3 4 5 6 7 8 9 10'.split(' ')], ['Draw chord, G', '-1 -2 -3 -4'.split(' ')]];
  el.innerHTML = `<div class="wrap">${top('Note map')}<div class="picker words" role="group" aria-label="Highlight">${S.map((s, i) => `<button data-i="${i}">${s[0]}</button>`).join('')}</div><div class="deck chart"></div>
    <p class="dim">Pills above the harp are blow bends, pills below are draw bends. Tap anything to hear it. On a keyboard, 1 to 0 blow and Q to P draw.</p>
    <h2>One harp, three keys</h2><ul class="keys"><li>${chip('4')}<b>C major, first position</b><small>Folk songs, hymns, campfire tunes. Home is blow 4.</small></li><li>${chip('-2')}<b>G blues, second position</b><small>Blues, rock, country. Home is draw 2, and the bends sit where you need them.</small></li><li>${chip('-4')}<b>D minor, third position</b><small>Moody and modal. Home is draw 4.</small></li></ul></div>`;
  const H = harp($('.deck', el), { bends: true });
  const pick = i => { $$('[data-i]', el).forEach((b, k) => b.setAttribute('aria-pressed', k === i)); H.hint(S[i][1], 'tone'); H.root.classList.add('mapped'); };
  $$('[data-i]', el).forEach(b => b.onclick = () => pick(+b.dataset.i)); pick(0);
  return () => H.destroy();
}

let tempoState = { bpm: 80, sig: 4 };
export function tempo(el) {
  let tr = null, beat = -1, taps = [];
  el.innerHTML = `<div class="wrap narrow">${top('Metronome')}<div class="metro"><p class="huge"><b></b> <small>bpm</small></p><div class="beats" aria-hidden="true"></div><input id="metro-bpm" type="range" min="40" max="200" aria-label="Tempo"><div class="row"><button class="btn big" id="metro-go"></button><button class="btn ghost big" id="metro-tap">Tap tempo</button><label class="pick"><span>Beats</span><select id="metro-sig">${[2, 3, 4, 6].map(n => `<option ${n === tempoState.sig ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div></div></div>`;
  const r = $('#metro-bpm', el), show = () => { $('.huge b', el).textContent = tempoState.bpm; r.value = tempoState.bpm; $('#metro-go', el).innerHTML = tr ? icon('pause') + 'Stop' : icon('play') + 'Start'; };
  const dots = () => $('.beats', el).innerHTML = '<i></i>'.repeat(tempoState.sig);
  const play = () => { tr = new Transport({ events: Array.from({ length: tempoState.sig }, (_, i) => ({ beat: i, play: (t, o) => kit.click(t, o, !i) })), bpm: tempoState.bpm, length: tempoState.sig, loop: true }); tr.start(0); show(); }, stop = () => { tr?.stop(); tr = null; $$('.beats i', el).forEach(i => i.className = ''); show(); };
  const set = b => { tempoState.bpm = Math.max(40, Math.min(200, Math.round(b))); tr?.setBpm(tempoState.bpm); show(); };
  r.oninput = () => set(+r.value); $('#metro-go', el).onclick = () => tr ? stop() : play();
  $('#metro-tap', el).onclick = () => { const n = performance.now(); if (n - taps.at(-1) > 2000) taps = []; taps.push(n); taps = taps.slice(-6); if (taps.length > 1) set(60000 / ((n - taps[0]) / (taps.length - 1))); };
  $('#metro-sig', el).onchange = e => { const was = tr; stop(); tempoState.sig = +e.target.value; dots(); if (was) play(); };
  const un = input.on(() => { if (!tr) return; const b = Math.floor(Math.max(0, tr.pos())); if (b !== beat) { beat = b; $$('.beats i', el).forEach((d, i) => d.className = i === b ? 'on' : ''); } });
  dots(); show(); return () => { stop(); un(); };
}
