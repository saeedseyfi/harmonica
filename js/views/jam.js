import { $, $$, icon, chip, harp } from '../ui.js';
import { STYLES, LICKS } from '../jamdata.js';
import { Transport, bandEvents, reed, kit, audio } from '../audio.js';
import { chordPcs, tabMidi, NATURAL_TABS } from '../theory.js';
import { prepare } from '../songs.js';
import { Follower } from '../pitch.js';
import { input } from '../input.js';
import { store } from '../store.js';
import { session } from '../session.js';

export default function jam(el) {
  let st = STYLES[session.jamStyle], tr = null, bar = -1, lick = null, F = null, played = 0, tempo = st.bpm;
  el.innerHTML = `<div class="wrap jam"><div class="pagehead"><h1>Jam room</h1><div class="seg" role="group" aria-label="Style">${STYLES.map((s, i) => `<button data-s="${i}">${s.name}</button>`).join('')}</div></div>
    <div class="band"><div class="chordnow"><b></b><p></p></div><div class="bars" aria-label="Chord chart"></div></div>
    <div class="deck"></div>
    <div class="controls"><button class="btn big" id="jam-play"></button><label class="speed"><span>Tempo <b></b></span><input id="jam-tempo" type="range" min="40" max="160" step="2"></label><p class="dim where"></p></div>
    <h2>Steal a lick</h2><ul class="licks"></ul></div>`;
  const H = harp($('.deck', el)), tip = $('.where', el);
  const cur = () => st.chords[Math.max(0, bar)];
  function paint() {
    const pcs = chordPcs(cur());
    H.hint(NATURAL_TABS.filter(t => pcs.includes(tabMidi(t) % 12)), 'tone');
    $('.chordnow b', el).textContent = cur();
    const nxt = st.chords[(Math.max(0, bar) + 1) % st.chords.length];
    $('.chordnow p', el).textContent = nxt === cur() ? 'Glowing holes fit this chord' : `Next bar: ${nxt}`;
    $$('.bars span', el).forEach((b, i) => b.classList.toggle('now', i === bar));
  }
  function choose(i) {
    const was = !!tr; stop(); session.jamStyle = i; st = STYLES[i]; tempo = st.bpm; bar = -1; lick = F = null;
    $$('[data-s]', el).forEach((b, k) => b.setAttribute('aria-pressed', k === i));
    $('#jam-tempo', el).value = tempo; $('.speed b', el).textContent = tempo; tip.textContent = `${st.key}. ${st.pos[0].toUpperCase() + st.pos.slice(1)}.`;
    $('.bars', el).innerHTML = st.chords.map(c => `<span class="${c[0]}">${c}</span>`).join('');
    const key = { shuffle: 'G', slow: 'G', folk: 'C', dorian: 'D' }[st.id];
    $('.licks', el).innerHTML = LICKS[key].map((l, k) => `<li data-k="${k}"><header><b>${l.name}</b><button class="iconbtn" aria-label="Hear ${l.name}">${icon('sound')}</button></header><div class="run">${prepare({ src: l.src }).notes.map(n => chip(n.tab)).join('')}</div><button class="link">Try it</button></li>`).join('');
    $$('.licks li', el).forEach(li => {
      const L = prepare({ src: LICKS[key][li.dataset.k].src, swing: st.id === 'shuffle' || st.id === 'slow' });
      $('.iconbtn', li).onclick = () => { const spb = 60 / Math.max(80, tempo), t = audio.ready().currentTime + 0.05; L.notes.forEach(n => reed(n.midi, { at: t + n.at * spb, dur: (n.to - n.at) * spb * 0.9 })); input.deafen(L.notes.at(-1).to * spb + 0.1); };
      $('.link', li).onclick = () => {
        $$('.licks li', el).forEach(x => x.classList.toggle('on', x === li)); $$('.licks .chip', el).forEach(c => c.classList.remove('ok', 'now')); const cs = $$('.chip', li), go = $('.link', li); go.textContent = 'Play the marked note'; lick = li;
        const mark = () => cs.forEach((c, i) => { c.classList.toggle('ok', i < F.i); c.classList.toggle('now', i === F.i); });
        F = new Follower(L.notes.map(n => n.midi), { tol: 0.42, onHit: mark, onDone: () => { go.textContent = 'Got it. Again?'; F = null; } }); mark();
      };
    });
    label(); paint(); if (was) play();
  }
  const label = () => $('#jam-play', el).innerHTML = tr ? icon('pause') + 'Stop the band' : icon('play') + 'Start the band';
  function play() {
    const ev = bandEvents(st.chords, st.band); for (let i = 0; i < 4; i++) ev.push({ beat: i - 4, play: (t, o) => kit.click(t, o, !i) });
    tr = new Transport({ events: ev, bpm: tempo, length: st.chords.length * 4, loop: true }); tr.start(-4); label();
  }
  function stop() { tr?.stop(); tr = null; label(); }
  $$('[data-s]', el).forEach(b => b.onclick = () => choose(+b.dataset.s));
  $('#jam-play', el).onclick = () => { tr ? stop() : play(); if (!tr) { bar = -1; paint(); } };
  $('#jam-tempo', el).oninput = e => { tempo = +e.target.value; $('.speed b', el).textContent = tempo; tr?.setBpm(tempo); };
  const un = input.on((f, dt) => {
    F?.update(f, dt);
    if (tr) { const p = tr.pos(), b = p < 0 ? -1 : Math.floor(p / 4); if (b !== bar) { bar = b; paint(); } if (p < 0) $('.chordnow p', el).textContent = `Starting in ${Math.ceil(-p)}`; }
    if (tr && f.midi != null && (played += dt) > 20) { store.plan('jam'); played = -1e9; }
  });
  choose(session.jamStyle);
  return () => { stop(); un(); H.destroy(); };
}
