import { $, $$, esc, icon, chip, harp, stars, sheet, celebrate, fit, toast, FONT } from '../ui.js';
import { getSong, prepare } from '../songs.js';
import { Transport, bandEvents, kit, reed, audio } from '../audio.js';
import { Follower, Scorer } from '../pitch.js';
import { input } from '../input.js';
import { store } from '../store.js';
import { tabMidi, isDraw } from '../theory.js';
import { session } from '../session.js';
import { micButton } from './setup.js';

const MODES = [['listen', 'Listen', 'Hear it played.'], ['step', 'Step', 'Waits for each note.'], ['perform', 'Perform', 'In time, with a score.']];
const prefs = { mode: 'step', speed: 0.8, band: true, click: false };

export default function player(el, id) {
  const raw = getSong(id);
  if (!raw) { location.hash = 'songs'; return; }
  const song = prepare(raw), N = song.notes, back = session.returnTo || 'songs';
  let mode = prefs.mode, phrase = -1, tr = null, follower = null, scorer = null, pos = 0, playing = false, marks = [], misses = 0, sparks = [], shake = 0, dead = false;
  if (session.mode) { mode = session.mode; session.mode = null; }

  el.innerHTML = `<div class="player">
    <header><a class="iconbtn" href="#${back}" aria-label="Back">${icon('back')}</a><div><h1>${esc(song.title)}</h1><p>${esc(song.by)}</p></div>
      <div class="seg" role="radiogroup" aria-label="Mode">${MODES.map(m => `<button role="radio" data-mode="${m[0]}" title="${m[2]}">${m[1]}</button>`).join('')}</div><span class="micslot"></span></header>
    <div class="strip" tabindex="0" aria-label="Tab for this song"><div>${song.phrases.map((p, k) => `<div class="phrase" data-k="${k}">${N.slice(p.from, p.to).map(n => `<button data-i="${n.i}">${chip(n.tab, { word: song.words ? n.word : null })}</button>`).join('')}</div>`).join('')}</div></div>
    <div class="lanes"><canvas aria-hidden="true"></canvas><div class="count" aria-live="assertive"></div><p class="cue" aria-live="polite"></p></div>
    <div class="deck"></div>
    <footer>
      <button class="btn play" id="play"></button>
      <button class="iconbtn" id="restart" aria-label="Back to the start">${icon('loop')}</button>
      <label class="speed"><span>Speed <b></b></span><input id="speed" type="range" min="40" max="130" step="5"></label>
      <label class="pick"><span>Part</span><select id="part"><option value="-1">Whole song</option>${song.phrases.map((_, k) => `<option value="${k}">Phrase ${k + 1}</option>`).join('')}</select></label>
      ${song.chordList ? `<button class="toggle" id="band" aria-pressed="${prefs.band}">Band</button>` : ''}
      <button class="toggle" id="click" aria-pressed="${prefs.click}">Click</button>
    </footer></div>`;

  const unMic = micButton($('.micslot', el));
  const canvas = $('canvas', el), strip = $('.strip', el), cue = $('.cue', el), count = $('.count', el), H = harp($('.deck', el));
  const btns = $$('.strip button', el), speed = $('#speed', el);
  speed.value = prefs.speed * 100;
  const span = () => phrase < 0 ? { from: 0, to: N.length, at: 0, end: Math.max(song.beats, N.at(-1).to) } : song.phrases[phrase];
  const bpm = () => song.bpm * prefs.speed;

  function current() {
    if (mode === 'step') return follower ? follower.i + span().from : span().from;
    const i = N.findIndex(n => n.to > pos + 0.02); return i < 0 ? N.length - 1 : i;
  }
  let shown = -1;
  function show(i, force) {
    if (i === shown && !force) return;
    shown = i;
    btns.forEach((b, k) => { b.className = (k === i ? 'now ' : '') + (marks[k] === 1 ? 'ok' : marks[k] === -1 ? 'miss' : ''); });
    const b = btns[i];
    if (b) { const r = b.getBoundingClientRect(), s = strip.getBoundingClientRect(); strip.scrollTo({ left: strip.scrollLeft + r.left - s.left - s.width / 2 + r.width / 2, behavior: 'smooth' }); }
    H.hint(N[i] && mode !== 'listen' ? [N[i].tab] : []);
  }

  function setPlay() {
    $('#play', el).innerHTML = playing ? icon('pause') + (mode === 'step' ? 'Stop' : 'Pause') : icon('play') + ({ listen: 'Listen', step: 'Start', perform: 'Perform' })[mode];
    $$('[data-mode]', el).forEach(b => { const on = b.dataset.mode === mode; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; });
    $('.speed b', el).textContent = Math.round(prefs.speed * 100) + '%';
    $('.player', el).dataset.mode = mode; $('.player', el).classList.toggle('playing', playing);
  }
  function stop() { tr?.stop(); tr = null; follower = scorer = null; playing = false; count.textContent = ''; setPlay(); }
  function rewind() { stop(); marks = []; misses = 0; pos = span().at; cue.textContent = ({ listen: '', step: 'Press Start. It waits for every note.', perform: 'One bar count-in, then you are on.' })[mode]; show(span().from, true); }

  function events(s) {
    const ev = [], beatIn = song.sig === 6 ? 6 : song.sig;
    const every = song.click || 1, from = s.at;
    if (mode === 'perform' || phrase < 0) for (let b = 0; b < beatIn; b += every) ev.push({ beat: from - beatIn + b, play: (t, o) => kit.click(t, o, b === 0) });
    if (mode === 'listen') for (const n of N.slice(s.from, s.to)) ev.push({ beat: n.at, play: (t, o, spb) => reed(n.midi, { at: t, dur: (n.to - n.at) * spb * 0.92, out: o }) });
    if (song.chordList && prefs.band) for (const e of bandEvents(song.chordList, song.band || 'folk', { sig: song.sig, offset: song.pickup || 0 })) if (e.beat >= from - 1e-6 && e.beat < s.end - 1e-6) ev.push(e);
    if (prefs.click || (mode === 'perform' && !(song.chordList && prefs.band))) { const p = (song.pickup || 0) % song.sig; for (let b = Math.ceil(from); b < s.end; b++) { const k = ((b - p) % song.sig + song.sig) % song.sig; if (k % every === 0) ev.push({ beat: b, play: (t, o) => kit.click(t, o, k === 0) }); } }
    return ev;
  }

  function start() {
    const s = span(); audio.ready();
    if (mode === 'step') {
      if (!follower) {
        marks = []; misses = 0;
        follower = new Follower(N.slice(s.from, s.to).map(n => n.midi), {
          tol: 0.45,
          onHit: (i, f) => { const k = s.from + i; marks[k] = marks[k] === -1 ? -1 : 1; if (f.src === 'mic') store.note(N[k].tab, marks[k] === 1); burst(k); cue.textContent = ''; },
          onWrong: (i, f) => { const k = s.from + i; if (marks[k] !== -1) misses++; marks[k] = -1; shake = 1; cue.textContent = wrongCue(N[k], f.midi); },
          onDone: () => setTimeout(() => !dead && finishStep(), 350),
        });
      }
      playing = true; cue.textContent = input.mic === 'on' ? 'Play the glowing hole.' : 'Tap the glowing hole, or turn on the mic.'; setPlay(); show(current(), true); return;
    }
    marks = []; const lead = song.sig, from = s.at;
    const counted = mode === 'perform' || phrase < 0;
    if (mode === 'perform') {
      const spb = 60 / bpm();
      scorer = new Scorer(N.slice(s.from, s.to).map(n => ({ midi: n.midi, start: n.at * spb, end: n.to * spb })));
    }
    tr = new Transport({ events: events(s), bpm: bpm(), length: s.end + (mode === 'perform' ? 0.6 : 0.2), onEnd: () => { if (dead) return; mode === 'perform' ? finish() : phrase >= 0 ? (stop(), start()) : rewind(); } });
    tr.start(from - (counted ? lead : 0.5)); playing = true; cue.textContent = ''; setPlay(); show(s.from, true);
    if (mode === 'listen') input.deafen(1);
  }
  const wrongCue = (n, m) => {
    const d = m - n.midi, draw = isDraw(n.tab), p = n.tab.replace(/[-']/g, '');
    if (n.tab.includes("'")) return d > 0 ? 'A little lower. Pull the tongue back further.' : 'Too deep. Ease the bend up.';
    return `That was ${d > 0 ? 'too high' : 'too low'}. Look for ${draw ? 'draw' : 'blow'} ${p}.`;
  };
  function burst(k) { const p = N[k], h = parseInt(p.tab.replace('-', '')) - 1; for (let i = 0; i < 14; i++) sparks.push({ h, x: 0, y: 0, vx: (Math.random() - 0.5) * 240, vy: -Math.random() * 260 - 40, life: 1, c: isDraw(p.tab) ? '#86d3ff' : '#ffd166' }); }

  function finishStep() {
    const s = span(), n = s.to - s.from, clean = n - misses; stop();
    const res = store.s.songs[id];
    if (phrase < 0) { store.song(id, { step: 1, plays: (res?.plays || 0) + 1 }); store.plan('song'); celebrate(); }
    result({ title: misses ? 'You got through it' : 'Not one wrong note', big: `${clean}/${n}`, sub: 'notes right first time', next: phrase < 0 ? 'Perform it' : phrase < song.phrases.length - 1 ? 'Next phrase' : 'Whole song', onNext: () => { if (phrase < 0) setMode('perform'); else setPart(phrase < song.phrases.length - 1 ? phrase + 1 : -1); } });
  }
  function finish() {
    const r = scorer.result(), s = span();
    N.slice(s.from, s.to).forEach((n, i) => { if (input.mic === 'on') store.note(n.tab, scorer.notes[i].state === 1); });
    stop();
    let st = r.stars, note = '';
    if (st === 3 && prefs.speed < 0.8) { st = 2; note = 'The third star opens at 80% speed or faster.'; }
    if (phrase < 0) { store.song(id, { best: r.pct, stars: st, plays: (store.s.songs[id]?.plays || 0) + 1 }); if (r.pct) store.plan('song'); } else store.save();
    if (r.pct >= 75) celebrate();
    const weak = {}; N.slice(s.from, s.to).forEach((n, i) => { if (marks[s.from + i] !== 1) weak[n.tab] = (weak[n.tab] || 0) + 1; });
    const worst = Object.entries(weak).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]);
    const slower = r.pct < 60 && prefs.speed > 0.5;
    result({ title: r.pct >= 90 ? 'That was music' : r.pct >= 75 ? 'Solid take' : r.pct >= 50 ? 'Getting there' : 'Rough take', stars: st, big: r.pct + '%', sub: `${r.hits} of ${r.total} notes, best run ${r.best}`, note, worst, next: slower ? 'Try it slower' : 'Again', onNext: () => { if (slower) { prefs.speed = Math.max(0.5, +(prefs.speed - 0.15).toFixed(2)); speed.value = prefs.speed * 100; } rewind(); start(); } });
  }
  function result(r) {
    const d = sheet(`<h2>${r.title}</h2>${r.stars != null ? stars(r.stars) : ''}<p class="huge">${r.big}</p><p>${r.sub}</p>${r.note ? `<p class="dim">${r.note}</p>` : ''}${r.worst?.length ? `<div class="worst"><span>Work on</span>${r.worst.map(t => chip(t)).join('')}</div>` : ''}
      <div class="row"><button class="btn" id="res-next">${r.next}</button><a class="btn ghost" href="#${back}" data-close>${session.returnTo ? 'Back to lesson' : 'All songs'}</a></div>`, { cls: 'center', onClose: () => !dead && !playing && rewind() });
    $('#res-next', d).onclick = () => { d.close(); setTimeout(r.onNext, 30); };
  }

  function setMode(m) { mode = prefs.mode = m; rewind(); }
  function setPart(k) { phrase = k; $('#part', el).value = k; $$('.phrase', el).forEach(p => p.classList.toggle('off', k >= 0 && +p.dataset.k !== k)); rewind(); }
  function toggle() { if (playing) { if (mode === 'step') { playing = false; follower = null; setPlay(); rewind(); } else { const p = Math.max(span().at, tr.pos()); stop(); pos = p; rewind(); } } else start(); }

  $('#play', el).onclick = toggle;
  $('#restart', el).onclick = () => { const was = playing; rewind(); if (was) start(); };
  $$('[data-mode]', el).forEach(b => b.onclick = () => setMode(b.dataset.mode));
  $('.seg', el).addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); const i = MODES.findIndex(m => m[0] === mode); setMode(MODES[(i + d + 3) % 3][0]); $(`[data-mode=${mode}]`, el).focus(); } });
  speed.oninput = () => { prefs.speed = speed.value / 100; if (mode === 'perform' && playing) rewind(); else tr?.setBpm(bpm()); setPlay(); };
  $('#part', el).onchange = e => setPart(+e.target.value);
  for (const k of ['band', 'click']) { const b = $('#' + k, el); if (b) b.onclick = () => { prefs[k] = !prefs[k]; b.setAttribute('aria-pressed', prefs[k]); if (playing && mode !== 'step') { rewind(); start(); } }; }
  btns.forEach(b => b.onclick = () => { const n = N[+b.dataset.i]; if (playing && mode !== 'step') return; input.deafen(0.6); reed(n.midi, { dur: 0.6 }); });
  const key = e => { if (e.code === 'Space' && !e.target.closest('button,select,input,dialog')) { e.preventDefault(); toggle(); } };
  addEventListener('keydown', key);

  const off = input.on((f, dt) => {
    const s = span();
    if (playing && mode === 'step') { follower?.update(f, dt); const t = N[current()]; const goal = t ? t.at : s.end; pos += (goal - pos) * Math.min(1, dt * 11); show(Math.min(current(), s.to - 1)); }
    else if (playing && tr) {
      pos = tr.pos();
      const spb = 60 / tr.bpm;
      if (mode === 'listen') input.deafen(0.4);
      const wait = s.at - pos;
      count.textContent = wait > 0.02 && mode === 'perform' ? String(Math.max(1, Math.ceil((song.click ? wait / song.click : wait) - 0.02))) : '';
      if (scorer) {
        const lag = f.src === 'mic' ? store.s.settings.latency / 1000 : 0.02;
        for (const i of scorer.update(pos * spb - lag, f.midi, dt)) { const k = s.from + i; marks[k] = scorer.notes[i].state; if (marks[k] === 1) burst(k); show(shown, true); }
      }
      show(Math.max(s.from, Math.min(s.to - 1, current())));
    }
    paint(dt, s, f);
  });

  function paint(dt, s, f) {
    const { g, w, h } = fit(canvas);
    if (!w) return;
    const deck = H.root.getBoundingClientRect(), box = canvas.getBoundingClientRect(), dx = deck.left - box.left, xs = H.centers().map(x => x + dx), lw = H.holeWidth();
    const view = song.sig === 6 ? 13 : song.sig === 3 ? 7.5 : 8, ppb = Math.max(h / view, song.sig === 6 ? 26 : 50), base = h - 8;
    const cur = N[current()];
    // Lane guides, and a beam over the hole you need.
    xs.forEach((x, i) => { g.fillStyle = i % 2 ? 'rgba(255,241,226,.035)' : 'rgba(255,241,226,.07)'; g.fillRect(x - lw / 2, 0, lw, h); });
    if (cur && mode !== 'listen') {
      const x = xs[parseInt(cur.tab.replace('-', '')) - 1], gr = g.createLinearGradient(0, 0, 0, h), c = isDraw(cur.tab) ? '134,211,255' : '255,209,102';
      gr.addColorStop(0, `rgba(${c},0)`); gr.addColorStop(1, `rgba(${c},.34)`); g.fillStyle = gr; g.fillRect(x - lw / 2, 0, lw, h);
    }
    const p0 = song.pickup || 0;
    for (let b = Math.floor(pos); b < pos + view; b++) { const bar = ((b - p0) % song.sig + song.sig) % song.sig === 0; if (!bar) continue; const y = base - (b - pos) * ppb; g.fillStyle = 'rgba(255,241,226,.2)'; g.fillRect(xs[0] - lw / 2, y, xs[9] - xs[0] + lw, 1.5); }
    const jig = shake > 0 ? Math.sin(shake * 40) * 5 * shake : 0; shake = Math.max(0, shake - dt * 3);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = s.to - 1; i >= s.from; i--) {
      const n = N[i], y1 = base - (n.at - pos) * ppb, y0 = base - (n.to - pos) * ppb + 5;
      if (y0 > h || y1 < 0) continue;
      const hit = marks[i] === 1, miss = marks[i] === -1;
      if (mode === 'step' && follower && i < s.from + follower.i) continue;
      const hole = parseInt(n.tab.replace('-', '')) - 1, x = xs[hole] + (i === current() ? jig : 0), bw = Math.min(lw * 0.82, 64), draw = isDraw(n.tab), len = Math.max(15, y1 - y0);
      g.globalAlpha = miss && mode === 'perform' ? 0.35 : 1;
      g.fillStyle = hit ? '#fff6e6' : draw ? '#86d3ff' : '#ffd166';
      g.beginPath(); g.roundRect(x - bw / 2, y1 - len, bw, len, Math.min(12, bw / 3)); g.fill();
      g.fillStyle = 'rgba(36,5,15,.16)'; g.beginPath(); g.roundRect(x + bw * 0.22, y1 - len, bw * 0.28, len, [0, Math.min(12, bw / 3), Math.min(12, bw / 3), 0]); g.fill();
      g.fillStyle = '#24050f'; g.font = `800 ${Math.min(20, len - 1, Math.max(14, bw * 0.45))}px ${FONT}`;
      const lab = n.tab.replace('-', '').replace(/'/g, '′') + (bw > 34 || !n.tab.includes("'") ? (draw ? '↓' : '↑') : '');
      g.fillText(lab, x, y1 - Math.min(15, len / 2 - 1));
      g.globalAlpha = 1;
    }
    for (const p of sparks) { p.life -= dt * 1.8; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 620 * dt; if (p.life > 0) { g.globalAlpha = p.life; g.fillStyle = p.c; g.beginPath(); g.arc(xs[p.h] + p.x, base + p.y, 3.5 * p.life + 1, 0, 7); g.fill(); } }
    g.globalAlpha = 1; sparks = sparks.filter(p => p.life > 0);
  }

  setPlay(); rewind();
  if (mode === 'perform' && input.mic === 'on' && !store.s.settings.headphones) toast('Headphones keep the band out of the mic.');
  return () => { dead = true; stop(); unMic(); off(); H.destroy(); removeEventListener('keydown', key); store.save(); };
}
