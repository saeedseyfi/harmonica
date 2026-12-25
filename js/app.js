import { $, $$, icon } from './ui.js';
import { input } from './input.js';
import { audio } from './audio.js';
import { store, connectCloud } from './store.js';
import { session } from './session.js';
import { makeTab, tabMidi } from './theory.js';
import { todayView, learnView, songsView, toolsView, meView } from './views/pages.js';
import lesson, { warmup } from './views/lesson.js';
import player from './views/player.js';
import jam from './views/jam.js';
import { bends, free, echo, map, tempo } from './views/tools.js';
import { setup } from './views/setup.js';

const VIEWS = { today: todayView, learn: learnView, songs: songsView, jam, tools: toolsView, me: meView, warmup, bends, free, echo, map, tempo };
const FOCUS = new Set(['lesson', 'song', 'warmup']);
const TAB = { lesson: 'learn', song: 'songs', warmup: 'today', bends: 'tools', free: 'tools', echo: 'tools', map: 'tools', tempo: 'tools' };
const view = $('#view');
let cleanup = null;

function route() {
  const hash = location.hash.slice(1) || 'today', m = /^(lesson|song)-(.+)$/.exec(hash), name = m ? m[1] : VIEWS[hash] ? hash : 'today';
  cleanup?.(); cleanup = null; input.releaseAll();
  $$('dialog[open]').forEach(d => d.close());
  if (name !== 'song') session.returnTo = null;
  view.className = 'v-' + name; view.innerHTML = '';
  document.body.classList.toggle('focus', FOCUS.has(name));
  $$('nav a').forEach(a => a.dataset.v === (TAB[name] || name) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  scrollTo(0, 0);
  cleanup = (name === 'song' ? player : name === 'lesson' ? lesson : VIEWS[name])(view, m?.[2]) || null;
}

// Mic button, always in reach.
const pill = $('#mic');
function micState() {
  const s = input.mic; pill.dataset.s = s;
  $('span', pill).textContent = { on: 'Listening', asking: 'Waiting', blocked: 'Mic blocked', missing: 'No mic', off: 'Mic off' }[s];
  pill.setAttribute('aria-label', s === 'on' ? 'Microphone is on. Open mic setup' : 'Turn on the microphone');
}
input.listeners.add(micState); micState();
pill.onclick = () => setup();
let bar = 0; input.on(f => { bar += (Math.min(1, f.level * 9) - bar) * 0.3; pill.style.setProperty('--lv', input.mic === 'on' ? bar.toFixed(2) : 0); });

// Someone who turned the mic on before gets it back with their first tap.
if (store.s.settings.mic) addEventListener('click', e => { if (!e.target.closest('#mic,dialog') && input.mic === 'off') input.start(); }, { once: true });
addEventListener('pointerdown', () => audio.ready(), { once: true });

// Number row blows, QWERTY row draws.
const KEYS = {}; '1234567890'.split('').forEach((k, i) => KEYS['Digit' + k] = makeTab(i + 1, false)); 'QWERTYUIOP'.split('').forEach((k, i) => KEYS['Key' + k] = makeTab(i + 1, true));
addEventListener('keydown', e => { const t = KEYS[e.code]; if (!t || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input:not([type=range]):not([type=checkbox]),textarea,select')) return; input.press('key' + t, tabMidi(t)); });
addEventListener('keyup', e => { const t = KEYS[e.code]; if (t) input.release('key' + t); });
addEventListener('blur', () => input.releaseAll());

setInterval(() => { if (performance.now() - input.lastSound < 6000 && !document.hidden) store.addSecs(1); }, 1000);
addEventListener('pagehide', () => store.save());
store.on(() => { if (!document.body.classList.contains('focus') && ['', '#today', '#learn', '#songs', '#me'].includes(location.hash)) route(); });
addEventListener('hashchange', route);
route(); connectCloud();
if ('serviceWorker' in navigator && !window.claude && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
