import { $, $$, icon, chip, chips, harp, celebrate, ART, sheet } from '../ui.js';
import { getLesson, LESSONS } from '../lessons.js';
import { getSong } from '../songs.js';
import { Follower } from '../pitch.js';
import { gauge } from '../gauge.js';
import { input } from '../input.js';
import { reed, audio } from '../audio.js';
import { store } from '../store.js';
import { micButton } from './setup.js';
import { session } from '../session.js';
import { makeTab, parseTab, tabMidi, sayTab } from '../theory.js';

export function runSteps(el, { title, steps, exit, start = 0, onStep, onFinish }) {
  let i = start, clean = () => {}, skips = 0;
  el.innerHTML = `<div class="lesson"><header><a class="iconbtn" href="#${exit}" aria-label="Leave">${icon('close')}</a>
    <div class="dots" role="progressbar" aria-label="${title}" aria-valuemin="0" aria-valuemax="${steps.length}">${steps.map(() => '<i></i>').join('')}</div><span class="micslot"></span></header>
    <div class="step"></div><footer><button class="btn ghost" id="prev">Back</button><button class="link" id="skip">Skip</button><button class="btn" id="cont">Continue</button></footer></div>`;
  const stage = $('.step', el), cont = $('#cont', el), skip = $('#skip', el);
  let isDone = false;
  const unMic = micButton($('.micslot', el)), hush = () => { const t = $('.step>.tip', el); if (t && !isDone && ['hold', 'seq', 'chord'].includes(steps[i].t)) t.textContent = heard(); };
  input.listeners.add(hush);
  const done = () => { if (isDone) return; isDone = true; cont.disabled = false; skip.hidden = true; stage.classList.add('done'); cont.focus({ preventScroll: true }); };
  function open(n) {
    clean(); i = n; isDone = false; stage.className = 'step t-' + steps[i].t; stage.scrollTop = 0;
    $$('.dots i', el).forEach((d, k) => d.className = k < i ? 'on' : k === i ? 'now' : '');
    $('.dots', el).setAttribute('aria-valuenow', i);
    $('#prev', el).style.visibility = i ? 'visible' : 'hidden';
    cont.textContent = i === steps.length - 1 ? 'Finish' : 'Continue';
    cont.disabled = true; skip.hidden = false; onStep?.(i);
    clean = KINDS[steps[i].t](stage, steps[i], done) || (() => {});
    $('h1', stage)?.setAttribute('tabindex', '-1'); $('h1', stage)?.focus({ preventScroll: true });
  }
  const forward = () => { if (i < steps.length - 1) open(i + 1); else { clean(); clean = () => {}; onFinish(skips); } };
  cont.onclick = forward; skip.onclick = () => { skips++; forward(); }; $('#prev', el).onclick = () => i && open(i - 1);
  open(Math.min(i, steps.length - 1));
  return () => { clean(); unMic(); input.listeners.delete(hush); };
}

const heard = () => input.mic === 'on' ? 'Listening' : 'Tap the harp to play, or turn on the mic to use your own';
const listenBtn = '<button class="btn ghost hear">' + icon('sound') + 'Hear it</button>';
function playTabs(tabs, gap = 0.5) { audio.ready(); let t = audio.now + 0.05; tabs.forEach(x => { [].concat(x).forEach(k => reed(tabMidi(k), { at: t, dur: gap * 0.88, vel: Array.isArray(x) ? 0.6 : 1 })); t += gap; }); input.deafen(tabs.length * gap + 0.1); }

const KINDS = {
  read(el, s, done) { el.innerHTML = `${s.art ? `<figure>${ART[s.art]()}</figure>` : ''}<div class="copy"><h1>${s.title}</h1>${s.body}</div>`; done(); },
  go(el, s, done) { el.innerHTML = `<div class="copy"><h1>${s.title}</h1>${s.body}<p><a class="btn" href="#${s.to}">${icon('jam')}${s.label}</a></p></div>`; done(); },
  quiz(el, s, done) {
    el.innerHTML = `<div class="copy"><h1>${s.q}</h1><div class="opts">${s.options.map((o, i) => `<button data-i="${i}">${o}</button>`).join('')}</div><p class="tip" aria-live="polite"></p></div>`;
    $$('.opts button', el).forEach(b => b.onclick = () => { const ok = +b.dataset.i === s.answer; b.className = ok ? 'right' : 'wrong'; $('.tip', el).textContent = ok ? s.why : 'Not that one. Try again.'; if (ok) { $$('.opts button', el).forEach(x => x.disabled = true); done(); } });
  },
  song(el, s, done) {
    const g = getSong(s.id), r = store.s.songs[s.id];
    el.innerHTML = `<div class="copy"><h1>Play ${g.title}</h1><p>${s.tip}</p><div class="artchips row">${chips(g.src.replace(/:[\d.]+/g, '').split(/\s+/).filter(t => t !== 'r' && t !== '|').slice(0, 8))}</div>
      <p class="row"><a class="btn" href="#song-${s.id}" data-m="step">${icon('play')}${r ? 'Play it again' : 'Play it'}</a><a class="btn ghost" href="#song-${s.id}" data-m="listen">${icon('sound')}Listen first</a></p>${r?.best ? `<p class="tip">Best take so far: ${r.best}%</p>` : ''}</div>`;
    $$('a', el).forEach(a => a.onclick = () => { session.returnTo = location.hash.slice(1); session.mode = a.dataset.m; });
    if (r) done(); 
  },
  hold(el, s, done) {
    const m = tabMidi(s.tab), C = 2 * Math.PI * 92;
    el.innerHTML = `<div class="copy"><h1>${s.title}</h1><p>${s.tip}</p></div><div class="ring"><svg viewBox="0 0 220 220" aria-hidden="true"><circle cx="110" cy="110" r="92"/><circle class="fill" cx="110" cy="110" r="92" stroke-dasharray="${C}" stroke-dashoffset="${C}"/></svg><div>${chip(s.tab)}<b>0.0 s</b></div></div><p class="tip" aria-live="polite">${heard()}</p>${listenBtn}<div class="deck"></div>`;
    const H = harp($('.deck', el), { bends: s.tab.includes("'") }), fill = $('.fill', el), out = $('.ring b', el), tip = $('.tip', el); H.hint([s.tab]);
    fill.style.stroke = parseTab(s.tab).draw ? 'var(--draw)' : 'var(--blow)';
    let t = 0, best = 0, off = 0, last = 0, ok = false;
    $('.hear', el).onclick = () => playTabs([s.tab], 1.5);
    const un = input.on((f, dt, now) => {
      const near = f.midi != null && Math.abs(f.midi - m) < 0.48;
      const clean = near && !f.mixed; // A leaking neighbour hole does not fill the ring.
      if (near) off += ((f.midi - m) * 100 - off) * 0.1;
      if (clean) { t += dt; last = 0; } else if ((last += dt) > 0.15) t = Math.max(0, t - dt * 2.5);
      best = Math.max(best, t); const k = ok ? 1 : Math.min(1, t / s.secs);
      fill.style.strokeDashoffset = C * (1 - k); out.textContent = Math.max(0, ok ? best : t).toFixed(1) + ' s';
      if (!ok && f.midi != null) tip.textContent = near ? (f.mixed ? 'Right note, but a neighbour hole is leaking in. Make the opening smaller.' : off < -30 ? 'Good note. A bit flat: use less pressure.' : 'That is it. Keep it steady.') : `That is ${f.midi > m ? 'higher' : 'lower'} than ${sayTab(s.tab).toLowerCase()}.`;
      if (!ok && t >= s.secs) { ok = true; if (f.src === 'mic') store.note(s.tab, true); tip.textContent = 'Got it. Hold it longer if you like.'; done(); }
    });
    return () => { un(); H.destroy(); };
  },
  seq(el, s, done) {
    const tabs = s.tabs.split(' ');
    el.innerHTML = `<div class="copy"><h1>${s.title}</h1><p>${s.tip}</p></div><div class="run">${chips(tabs)}</div><p class="tip" aria-live="polite">${heard()}</p><div class="row">${listenBtn}<button class="btn ghost again">${icon('loop')}Again</button></div><div class="deck"></div>`;
    const H = harp($('.deck', el), { bends: s.tabs.includes("'") }), cs = $$('.run .chip', el), tip = $('.tip', el);
    const mark = () => { cs.forEach((c, i) => { c.classList.toggle('ok', i < F.i); c.classList.toggle('now', i === F.i); }); H.hint(tabs[F.i] ? [tabs[F.i]] : []); };
    const F = new Follower(tabs.map(tabMidi), { tol: 0.42, onHit: (i, f) => { if (f.src === 'mic') store.note(tabs[i], true); tip.textContent = ''; mark(); }, onWrong: (i, f) => { if (f.src === 'mic') store.note(tabs[i], false); tip.textContent = `Too ${f.midi > tabMidi(tabs[i]) ? 'high' : 'low'}. Next is ${sayTab(tabs[i]).toLowerCase()}.`; }, onDone: () => { tip.textContent = 'All of them. Run it again or move on.'; done(); } });
    $('.hear', el).onclick = () => playTabs(tabs); $('.again', el).onclick = () => { F.seek(0); mark(); tip.textContent = heard(); };
    mark(); const un = input.on((f, dt) => F.update(f, dt));
    return () => { un(); H.destroy(); };
  },
  chord(el, s, done) {
    // "+2" is a three-hole blow chord centred on hole 2, "-2" the draw chord.
    const mv = s.moves.map(x => { const draw = x[0] === '-', c = +x.slice(1), t = [c - 1, c, c + 1].map(h => makeTab(h, draw)); return { draw, c, tabs: t, want: t.map(tabMidi), other: [c - 1, c, c + 1].map(h => tabMidi(makeTab(h, !draw))) }; });
    el.innerHTML = `<div class="copy"><h1>${s.title}</h1><p>${s.tip}</p></div><div class="run chords">${mv.map(m => `<span class="chip ${m.draw ? 'draw' : 'blow'}"><b>${m.c - 1}${m.c}${m.c + 1}</b><em>${m.draw ? 'in' : 'out'}</em></span>`).join('')}</div><p class="tip" aria-live="polite">${heard()}</p><div class="row">${listenBtn}<button class="btn ghost again">${icon('loop')}Again</button></div><div class="deck"></div>`;
    const H = harp($('.deck', el), { span: 3 }), cs = $$('.run .chip', el);
    let i = 0, held = 0, gap = true, peak = 0, atk = -1;
    const mark = () => { cs.forEach((c, k) => { c.classList.toggle('ok', k < i); c.classList.toggle('now', k === i); }); H.hint(mv[i]?.tabs || []); };
    $('.hear', el).onclick = () => playTabs(mv.map(m => m.tabs), 0.45); $('.again', el).onclick = () => { i = 0; gap = true; mark(); };
    mark();
    const un = input.on((f, dt) => {
      const m = mv[i]; if (!m) return;
      peak = Math.max(f.level, peak * 0.97);
      const ok = input.chord(m.want, m.other);
      if (!ok || f.level < peak * 0.5 || (f.src === 'tap' && f.attack !== atk)) gap = true;
      held = ok && gap ? held + dt : 0;
      if (held > 0.07) { i++; held = 0; gap = false; atk = f.attack; peak = f.level; mark(); if (i === mv.length) { $('.tip', el).textContent = 'Nice. That is the sound.'; done(); } }
    });
    return () => { un(); H.destroy(); };
  },
  bend(el, s, done) {
    el.innerHTML = `<div class="copy"><h1>${s.title}</h1><p>${s.tip}</p></div><canvas class="gauge" role="img" aria-label="Live pitch against the target"></canvas><p class="tip" aria-live="polite">Hold the dot inside the band. Bends take days to find, so skip ahead whenever you like.</p><div class="row">${listenBtn}</div><div class="deck"></div>`;
    const p = parseTab(s.tab), nat = makeTab(p.hole, p.draw), H = harp($('.deck', el), { bends: true }); H.hint([s.tab]);
    const G = gauge($('.gauge', el), { onHold: () => { if (input.frame.src === 'mic') { store.s.bends[s.tab] = (store.s.bends[s.tab] || 0) + 1; store.note(s.tab, true); store.save(); } $('.tip', el).textContent = 'There it is. Remember where your tongue is right now.'; done(); } });
    G.set(s.tab); $('.hear', el).onclick = () => { reed(tabMidi(s.tab), { from: tabMidi(nat), dur: 1.8 }); input.deafen(1.9); };
    const un = input.on((f, dt) => G.update(f, dt));
    return () => { un(); H.destroy(); };
  },
};

export default function lesson(el, id) {
  const L = getLesson(id);
  if (!L) { location.hash = 'learn'; return; }
  return runSteps(el, {
    title: L.title, steps: L.steps, exit: 'learn', start: session.lessonStep[id] || 0, onStep: i => session.lessonStep[id] = i,
    onFinish(skips) {
      const st = skips === 0 ? 3 : skips < 2 ? 2 : 1; store.lesson(id, st); store.plan('lesson'); delete session.lessonStep[id]; celebrate();
      const next = LESSONS[LESSONS.findIndex(l => l.id === id) + 1];
      let to = 'learn';
      const d = sheet(`<h2>${L.title}: done</h2>${next ? `<p>Up next: ${next.title}, about ${next.mins} minutes.</p>` : '<p>That was the last lesson. The jam room is all yours.</p>'}<div class="row"><button class="btn" id="fin-next">${next ? 'Next lesson' : 'Open the jam room'}</button><button class="btn ghost" data-close>Back to lessons</button></div>`, { cls: 'center', onClose: () => { location.hash = to; } });
      $('#fin-next', d).onclick = () => { to = next ? 'lesson-' + next.id : 'jam'; d.close(); };
    },
  });
}

// Long tones on the notes that need them most.
export function warmup(el) {
  const base = ['4', '-4', '5', '-3', '6', '-6', '-2'], score = t => { const n = store.s.notes[t]; return n && n[1] > 3 ? n[0] / n[1] : 0.7; };
  const picks = [...base].sort((a, b) => score(a) - score(b)).slice(0, 3);
  const steps = [...picks.map((t, i) => ({ t: 'hold', tab: t, secs: 4, title: `Long tone: ${sayTab(t).toLowerCase()}`, tip: ['Low jaw, soft air, steady volume.', 'Start quietly and let it grow.', 'Listen for the point where the note opens up.'][i] })), { t: 'seq', tabs: '4 -4 5 -5 6 -6 -7 7 -7 -6 6 -5 5 -4 4', title: 'One slow scale', tip: 'Every note the same length and the same volume.' }];
  return runSteps(el, { title: 'Warm-up', steps, exit: 'today', onFinish() { store.plan('warm'); celebrate(); location.hash = 'today'; } });
}
