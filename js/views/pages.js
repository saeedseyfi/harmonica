import { $, $$, esc, icon, stars, chips, harp, sheet, toast } from '../ui.js';
import { UNITS, LESSONS, nextLesson } from '../lessons.js';
import { SONGS, LEVELS, getSong } from '../songs.js';
import { store, today, dayBefore } from '../store.js';
import { input } from '../input.js';
import { session } from '../session.js';
import { audio } from '../audio.js';
import { readPastedTab, NATURAL_TABS, ALL_TABS } from '../theory.js';
import { setup } from './setup.js';

const mins = s => Math.floor((s || 0) / 60);

function suggestion() {
  const done = store.s.songs, n = Object.keys(store.s.lessons).length;
  const cap = n < 6 ? 1 : n < 10 ? 2 : n < 17 ? 3 : 5;
  return SONGS.find(s => s.level <= cap && !(done[s.id]?.stars >= 2)) || SONGS[SONGS.length - 1];
}

export function todayView(el) {
  const next = nextLesson(store.s.lessons), song = suggestion(), plan = store.s.plan[today()] || {}, secs = store.s.days[today()] || 0, goal = store.s.settings.goal * 60;
  const rows = [
    ['warm', 'long', 'Warm up', 'Three long tones and a slow scale', 4, 'warmup'],
    ['lesson', 'learn', next ? next.title : 'Revisit a lesson', next ? next.unitTitle : 'You have finished them all', next?.mins || 5, next ? 'lesson-' + next.id : 'learn'],
    ['song', 'songs', song.title, song.blurb, 5, 'song-' + song.id],
    ['jam', 'jam', 'Play with the band', 'Three notes are plenty', 3, 'jam'],
  ];
  const first = rows.find(r => !plan[r[0]]) || rows[3], C = 2 * Math.PI * 52, k = Math.min(1, secs / goal), streak = store.streak();
  const week = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return { l: 'SMTWTFS'[d.getDay()], s: store.s.days[dayBefore(6 - i)] || 0, name: d.toLocaleDateString(undefined, { weekday: 'long' }) }; });
  const top = Math.max(goal, ...week.map(w => w.s));
  el.innerHTML = `<section class="stage"><div class="drape l"></div><div class="drape r"></div><div class="spot"></div>
      <div class="act"><h1>${secs < 20 && !Object.keys(store.s.lessons).length ? 'Go on, play something' : plan[first[0]] ? 'Done for today. Encore?' : 'Up next: ' + first[2]}</h1>
      <p class="live" aria-live="off">Yellow notes blow, blue notes draw. Touch it, slide along it, or use your own.</p>
      <div class="deck"></div>
      <div class="row"><a class="btn big" href="#${first[5]}">${icon('play')}${plan[first[0]] ? 'Jam' : 'Start, ' + first[4] + ' min'}</a>${input.mic === 'on' ? '' : `<button class="btn ghost big" id="hero-mic">${icon('mic')}Use my harmonica</button>`}</div></div><div class="boards"></div></section>
    <section class="wrap two"><div><h2>Today’s set</h2><ol class="plan">${rows.map(r => `<li class="${plan[r[0]] ? 'done' : ''}"><a href="#${r[5]}"><span class="disc">${icon(plan[r[0]] ? 'check' : r[1])}</span><span><b>${r[2]}</b><small>${r[3]}</small></span><em>${plan[r[0]] ? 'Done' : r[4] + ' min'}</em></a></li>`).join('')}</ol></div>
    <div><h2>This week</h2><div class="week"><div class="goal"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52"/><circle class="fill" cx="60" cy="60" r="52" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - k)}"/></svg><p><b>${mins(secs)}</b><small>of ${store.s.settings.goal} min</small></p></div>
      <div class="days" role="img" aria-label="${week.map(w => `${w.name} ${mins(w.s)} minutes`).join(', ')}">${week.map((w, i) => `<span class="${i === 6 ? 'now' : ''}"><i style="height:${Math.max(4, 100 * w.s / top)}%"></i>${w.l}</span>`).join('')}</div></div>
      <p class="streak">${icon('flame')}${streak ? `<b>${streak} day${streak > 1 ? 's' : ''}</b> in a row` : 'One minute of playing starts a streak'}</p><a class="link" href="#me">All your progress</a></div></section>`;
  const H = harp($('.deck', el));
  $('#hero-mic', el)?.addEventListener('click', () => setup());
  return () => H.destroy();
}

export function learnView(el) {
  const done = store.s.lessons, next = nextLesson(done);
  el.innerHTML = `<div class="wrap"><div class="pagehead"><h1>Lessons</h1><p>${Object.keys(done).length} of ${LESSONS.length} finished. Everything is open, so jump around if you like.</p></div>
    <div class="units">${UNITS.map((u, i) => { const n = u.lessons.filter(l => done[l.id]).length; return `<section class="unit"><header><span class="hole">${i + 1}</span><h2>${u.title}</h2><p>${n} of ${u.lessons.length}</p></header><ul>${u.lessons.map(l => `<li class="${done[l.id] ? 'done' : ''} ${next?.id === l.id ? 'next' : ''}"><a href="#lesson-${l.id}"><span class="disc">${done[l.id] ? icon('check') : icon('play')}</span><span><b>${l.title}</b><small>${l.mins} min</small></span>${next?.id === l.id ? '<em>Next</em>' : done[l.id] ? stars(done[l.id]) : ''}</a></li>`).join('')}</ul></section>`; }).join('')}</div></div>`;
  if (next && Object.keys(done).length) requestAnimationFrame(() => $('.next', el)?.scrollIntoView({ block: 'center' }));
}

const songRow = s => { const r = store.s.songs[s.id]; const first = s.src.replace(/:[\d.]+/g, '').split(/\s+/).filter(t => t !== 'r' && t !== '|').slice(0, 6); return `<li data-title="${esc((s.title + ' ' + s.by).toLowerCase())}"><a href="#song-${s.id}"><span class="t"><b>${esc(s.title)}</b><small>${esc(s.by)}${s.blurb ? '. ' + s.blurb : ''}</small></span><span class="peek" aria-hidden="true">${chips(first)}</span><span class="score">${r?.best ? stars(r.stars || 0) + `<small>${r.best}%</small>` : r?.step ? '<small>Stepped through</small>' : ''}</span></a>${s.mine ? `<button class="iconbtn" data-del="${s.id}" aria-label="Delete ${esc(s.title)}">${icon('trash')}</button>` : ''}</li>`; };

export function songsView(el) {
  session.returnTo = null;
  const mine = store.customSongs().map(c => getSong(c.id));
  el.innerHTML = `<div class="wrap"><div class="pagehead"><h1>Songs</h1><div class="row"><input id="song-q" type="search" placeholder="Find a song" aria-label="Find a song"><button class="btn" id="add">${icon('plus')}Add your own tab</button></div></div>
    ${mine.length ? `<section class="group"><h2>Your tabs</h2><ul class="songs">${mine.map(songRow).join('')}</ul></section>` : ''}
    ${[1, 2, 3, 4, 5].map(l => `<section class="group"><h2>${LEVELS[l]}</h2><ul class="songs">${SONGS.filter(s => s.level === l).map(songRow).join('')}</ul></section>`).join('')}<p class="none" hidden>No song by that name. You can paste its tab with “Add your own tab”.</p></div>`;
  $('#song-q', el).oninput = e => { const q = e.target.value.trim().toLowerCase(); let any = false; $$('.group', el).forEach(g => { let n = 0; $$('li', g).forEach(li => { li.hidden = !li.dataset.title.includes(q); if (!li.hidden) n++; }); g.hidden = !n; any ||= n > 0; }); $('.none', el).hidden = any; };
  $('#add', el).onclick = () => tabSheet();
  $$('[data-del]', el).forEach(b => b.onclick = () => { const id = b.dataset.del, keep = store.s.custom[id]; const d = sheet(`<h2>Delete “${esc(keep.title)}”?</h2><div class="row"><button class="btn" id="del-yes">Delete</button><button class="btn ghost" data-close>Keep it</button></div>`); $('#del-yes', d).onclick = () => { store.removeCustom(id); d.close(); songsView(el); }; });
}

export function tabSheet(preset = '') {
  let draft = preset;
  try { draft ||= localStorage.getItem('ten-holes-draft') || ''; } catch {}
  const d = sheet(`<h2>Add your own tab</h2><p>Paste harmonica tab for a C harp. A minus means draw, a ′ means bend, and each line becomes a phrase.</p>
    <label class="field">Title<input id="tab-title" maxlength="60" placeholder="My song"></label><label class="field">Tab<textarea id="tab-src" rows="6" placeholder="4 -4 5 -5 6&#10;6 -6 -7 7"></textarea></label>
    <p class="tip" aria-live="polite"></p><div class="preview artchips row"></div><div class="row"><button class="btn" id="tab-save" disabled>Save and play</button><button class="btn ghost" data-close>Cancel</button></div>`, { cls: 'wide' });
  const src = $('#tab-src', d); src.value = draft; let r;
  const upd = () => { r = readPastedTab(src.value); $('#tab-save', d).disabled = !r.count; $('.preview', d).innerHTML = r.count ? chips(r.src) : ''; $('.tip', d).textContent = !src.value.trim() ? '' : `${r.count} note${r.count === 1 ? '' : 's'}.${r.skipped.length ? ` Skipped: ${[...new Set(r.skipped)].slice(0, 6).join(', ')}` : ''}`; try { localStorage.setItem('ten-holes-draft', src.value); } catch {} };
  src.oninput = upd; upd();
  $('#tab-save', d).onclick = () => { const id = 'my' + Date.now().toString(36); store.saveCustom(id, { title: $('#tab-title', d).value.trim() || 'My song', src: r.src }); try { localStorage.removeItem('ten-holes-draft'); } catch {} d.close(); location.hash = 'song-' + id; };
}

export function toolsView(el) {
  const T = [['bends', 'bend', 'Bend trainer', 'See your pitch move and hold it on target'], ['free', 'tape', 'Free play', 'Shows every note and writes down the tab'], ['echo', 'ear', 'Echo', 'Hear a phrase, play it back, see how far you get'], ['warmup', 'long', 'Long tones', 'Four minutes on the notes you find hardest'], ['map', 'map', 'Note map', 'Every note and bend, with scales lit up'], ['tempo', 'tempo', 'Metronome', 'Tap in a tempo and lock to it']];
  el.innerHTML = `<div class="wrap"><div class="pagehead"><h1>Tools</h1></div><ul class="tools">${T.map(t => `<li><a href="#${t[0]}">${icon(t[1])}<b>${t[2]}</b><small>${t[3]}</small></a></li>`).join('')}</ul></div>`;
}

const BADGES = [
  ['First sound', 'Finish a lesson', s => Object.keys(s.lessons).length >= 1], ['On the rails', 'Ride the train', s => s.lessons.train], ['Do re mi', 'Play the C scale', s => s.lessons['scale-up']],
  ['Three stars', 'Perform a song at 90%', s => Object.values(s.songs).some(x => x.stars === 3)], ['Ten songs', 'Play ten songs', s => Object.keys(s.songs).length >= 10], ['Bent it', 'Hold any bend on the mic', s => Object.keys(s.bends).length >= 1],
  ['Seven days', 'A week without a gap', () => store.streak() >= 7], ['Good ears', 'Reach round 6 in Echo', s => s.scores.echo >= 6], ['Five hours', 'Play for five hours', s => Object.values(s.days).reduce((a, b) => a + b, 0) >= 18000],
];
export function meView(el) {
  const s = store.s, total = Object.values(s.days).reduce((a, b) => a + b, 0), S = s.settings;
  const days = Array.from({ length: 28 }, (_, i) => { const k = dayBefore(27 - i), [y, m, d] = k.split('-').map(Number); return { v: s.days[k] || 0, label: new Date(y, m - 1, d).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) }; });
  const known = ALL_TABS.filter(t => s.notes[t]);
  el.innerHTML = `<div class="wrap"><div class="pagehead"><h1>Your progress</h1></div>
    <dl class="figs"><div><dt>Played</dt><dd>${total >= 3600 ? (total / 3600).toFixed(1) + ' h' : mins(total) + ' min'}</dd></div><div><dt>Streak</dt><dd>${store.streak()} d</dd></div><div><dt>Lessons</dt><dd>${Object.keys(s.lessons).length}/${LESSONS.length}</dd></div><div><dt>Songs</dt><dd>${Object.keys(s.songs).length}</dd></div></dl>
    <section><h2>Last four weeks</h2><div class="cal">${days.map(d => `<span style="--k:${Math.min(1, d.v / (S.goal * 60))}" title="${d.label}: ${mins(d.v)} min" class="${d.v ? 'has' : ''}"><small>${d.label}</small><b>${d.v ? Math.max(1, mins(d.v)) : ''}</b></span>`).join('')}</div></section>
    <section><h2>Your notes</h2><p class="dim">${known.length ? 'How often you hit each note cleanly when the mic is on. Taps do not count.' : 'Play with the mic on and each hole fills in here.'}</p><div class="deck mastery"></div></section>
    <section><h2>Badges</h2><ul class="badges">${BADGES.map(b => `<li class="${b[2](s) ? 'on' : ''}">${icon('star')}<b>${b[0]}</b><small>${b[1]}</small></li>`).join('')}</ul></section>
    <section class="settings"><h2>Settings</h2>
      <label>Daily goal<select id="set-goal">${[5, 10, 15, 20, 30].map(n => `<option ${n === S.goal ? 'selected' : ''} value="${n}">${n} minutes</option>`).join('')}</select></label>
      <label>App volume<input id="set-volume" type="range" min="0" max="1" step=".05" value="${S.volume}"></label>
      <label>Mic sensitivity<input id="set-gate" type="range" min="0" max="1" step=".05" value="${S.gate}"></label>
      <label><span>Mic delay, <span id="lat">${S.latency}</span> ms</span><input id="set-latency" type="range" min="0" max="300" step="10" value="${S.latency}"></label>
      <label class="sw">I play with headphones, so keep the mic open while the app plays<input id="set-headphones" type="checkbox" ${S.headphones ? 'checked' : ''}></label>
      <div class="row"><button class="btn ghost" id="set-mic">${icon('mic')}Mic and tuning setup</button>${input.mic === 'on' ? '<button class="btn ghost" id="mic-off">Turn mic off</button>' : ''}<button class="btn ghost" id="set-reset">Erase progress</button></div></section></div>`;
  const H = harp($('.mastery', el), { bends: true });
  for (const t of ALL_TABS) { const n = s.notes[t], c = H.cells[t]; if (n) { c.classList.add('known'); c.style.setProperty('--k', Math.round(100 * n[0] / n[1]) + '%'); c.title = `${n[0]} of ${n[1]}`; } }
  $('#set-goal', el).onchange = e => store.set('goal', +e.target.value);
  for (const k of ['volume', 'gate', 'latency']) $('#set-' + k, el).oninput = e => { store.set(k, +e.target.value); if (k === 'volume') audio.volume(+e.target.value); if (k === 'latency') $('#lat', el).textContent = e.target.value; };
  $('#set-headphones', el).onchange = e => store.set('headphones', e.target.checked);
  $('#set-mic', el).onclick = () => setup(); $('#mic-off', el)?.addEventListener('click', () => { input.stop(); toast('Mic is off'); });
  $('#set-reset', el).onclick = () => { const d = sheet('<h2>Erase all progress?</h2><p>Lessons, scores, saved tabs and practice time go. This cannot be undone.</p><div class="row"><button class="btn" id="rs">Erase</button><button class="btn ghost" data-close>Keep everything</button></div>'); $('#rs', d).onclick = () => { store.reset(); d.close(); location.hash = 'today'; }; };
  return () => H.destroy();
}
