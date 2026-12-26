import { parseTab, makeTab, tabMidi, tabsFor, pcName, sayTab, DRAW_BENDS, BLOW_BENDS } from './theory.js';
import { input } from './input.js';

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const I = {
  today: '<path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
  learn: '<path d="M4 5.5C7 4.5 9.500 5 12 6.500c2.500-1.500 5-2 8-1V18c-3-1-5.500-.5-8 1-2.500-1.500-5-2-8-1zM12 6.500V19"/>',
  songs: '<path d="M9 18V6l10-2v11"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="16.500" cy="15" r="2.500"/>',
  jam: '<circle cx="12" cy="13" r="7"/><circle cx="12" cy="13" r="2"/><path d="m3 4 5 4M21 4l-5 4"/>',
  tools: '<path d="M5 20V10M5 6V4M12 20v-6M12 10V4M19 20v-9M19 7V4"/><circle cx="5" cy="8" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="9" r="2"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/>',
  play: '<path d="M7 4.500v15l12-7.500z" fill="currentColor"/>',
  pause: '<path d="M8 5v14M16 5v14" stroke-width="4"/>',
  back: '<path d="m14 5-7 7 7 7"/>', next: '<path d="m10 5 7 7-7 7"/>',
  check: '<path d="m5 12.500 4.500 4.500L19 7.500" stroke-width="2.600"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  loop: '<path d="M17 3l3 3-3 3M20 6H8a4 4 0 0 0-4 4v1M7 21l-3-3 3-3M4 18h12a4 4 0 0 0 4-4v-1"/>',
  ear: '<path d="M7 10a5 5 0 1 1 10 0c0 4-4 4.500-4 8a2.500 2.500 0 0 1-4.500 1.500M10 10.500a2 2 0 1 1 3.500 1.300"/>',
  bend: '<path d="M4 6c7 0 6 12 16 12M16 14l4 4-4 4"/>',
  tape: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="8.500" cy="12" r="2"/><circle cx="15.500" cy="12" r="2"/>',
  map: '<rect x="3" y="7" width="18" height="10" rx="2"/><path d="M7.500 7v10M12 7v10M16.500 7v10M3 12h18"/>',
  tempo: '<path d="M9 4h6l3 16H6zM12 15l5-9"/>',
  long: '<path d="M3 12c2-5 4-5 6 0s4 5 6 0 4-5 6 0"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.100 2.100M16.300 16.300l2.100 2.100M5.600 18.400l2.100-2.100M16.300 7.700l2.100-2.100"/>',
  flame: '<path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-2 1-3.500 2-4.500 0 2 1 3 2 3 1.500 0 1-5 2-9.500z"/>',
  star: '<path d="m12 3.500 2.600 5.500 6 .8-4.400 4.100 1.100 6-5.300-2.900-5.300 2.900 1.100-6L3.400 9.800l6-.8z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', trash: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
  sound: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>',
};
export const icon = (n, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
const arrow = draw => `<svg class="ar" viewBox="0 0 10 12" aria-hidden="true"><path d="${draw ? 'M5 1v9M1.500 6.500 5 10.500l3.500-4' : 'M5 11V2M1.500 5.500 5 1.500l3.500 4'}"/></svg>`;
export const stars = n => `<span class="stars" role="img" aria-label="${n} of 3 stars">${[1, 2, 3].map(i => icon('star', i <= n ? 'on' : '')).join('')}</span>`;

export function chip(tab, { word, cls = '' } = {}) {
  const p = parseTab(tab);
  return `<span class="chip ${p.draw ? 'draw' : 'blow'} ${cls}" role="img" aria-label="${sayTab(tab)}"><b>${p.hole}${'<i>′</i>'.repeat(p.bend)}</b>${arrow(p.draw)}${word != null ? `<small>${esc(word) || '&nbsp;'}</small>` : ''}</span>`;
}
export const chips = (tabs, o) => (Array.isArray(tabs) ? tabs : tabs.split(' ')).map(t => t === '|' ? '<span class="gap"></span>' : chip(t, o)).join('');

const SCROLL = '<svg class="scroll-art" viewBox="0 0 90 34"><path d="M4 26c10 6 22 0 20-9-1-7-11-7-11-1 0 5 7 5 8 1M24 20c10-12 26-14 38-6 8 5 16 3 20-4 3-6-4-9-7-5-2 4 3 6 5 3M40 13c4 8 14 10 20 4"/></svg>';

// The instrument: ten holes, seen from the player's side. Blow notes sit on the top cover, draw notes on the lower one.
// Touching a hole above its middle blows, below draws. Slide a finger along it.
export function harp(host, { bends = false, span = 1, small = false } = {}) {
  const col = n => `style="grid-column:${n}"`;
  const pill = (h, draw, b) => { const t = makeTab(h, draw, b); return `<button class="cell pill ${draw ? 'draw' : 'blow'}" data-tab="${t}" aria-label="${sayTab(t)}, ${pcName(tabMidi(t))}" ${col(h)}>${pcName(tabMidi(t))}</button>`; };
  const bendRows = draw => { const m = draw ? DRAW_BENDS : BLOW_BENDS, max = draw ? 3 : 2; let o = ''; for (let r = 1; r <= max; r++) { const b = draw ? r : max + 1 - r; o += `<div class="bends">${Object.keys(m).filter(h => m[h] >= b).map(h => pill(+h, draw, b)).join('')}</div>`; } return o; };
  const holes = Array.from({ length: 10 }, (_, i) => i + 1);
  host.innerHTML = `<div class="harp ${small ? 'small' : ''}">${bends ? bendRows(false) : ''}
    <div class="body"><div class="cover top" aria-hidden="true">${SCROLL}<span class="etch">Ten Holes</span>${SCROLL}</div><div class="wood" aria-hidden="true"><b>C</b></div><div class="cover low" aria-hidden="true"></div>
    <div class="comb">${holes.map(h => `<div class="hole">${[false, true].map(d => { const t = makeTab(h, d); return `<button class="cell ${d ? 'draw' : 'blow'}" data-tab="${t}" aria-label="${sayTab(t)}, ${pcName(tabMidi(t))}"><span>${arrow(d)}${pcName(tabMidi(t))}</span></button>`; }).join('')}<i class="num" aria-hidden="true">${h}</i><i class="mouth" aria-hidden="true">${arrow(false)}${arrow(true)}</i></div>`).join('')}</div></div>${bends ? bendRows(true) : ''}</div>`;
  const root = host.firstElementChild, cells = {};
  $$('.cell', root).forEach(c => cells[c.dataset.tab] = c);
  const ptr = new Map();
  const group = tab => {
    const p = parseTab(tab);
    if (span < 2 || p.bend) return [tab];
    const from = Math.max(1, Math.min(10 - span + 1, p.hole - 1));
    return Array.from({ length: span }, (_, i) => makeTab(from + i, p.draw));
  };
  const down = (id, tab) => { group(tab).forEach(t => input.press(id + t, tabMidi(t))); ptr.set(id, tab); };
  const up = id => { if (ptr.has(id)) group(ptr.get(id)).forEach(t => input.release(id + t)); ptr.delete(id); };
  root.addEventListener('pointerdown', e => { const c = e.target.closest('.cell'); if (!c) return; e.preventDefault(); try { root.setPointerCapture(e.pointerId); } catch {} down('p' + e.pointerId, c.dataset.tab); });
  root.addEventListener('pointermove', e => {
    const id = 'p' + e.pointerId; if (!ptr.has(id)) return;
    const c = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.cell');
    if (c && root.contains(c) && c.dataset.tab !== ptr.get(id)) { up(id); down(id, c.dataset.tab); }
  });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) root.addEventListener(ev, e => up('p' + e.pointerId));
  root.addEventListener('keydown', e => { const c = e.target.closest('.cell'); if (c && !e.repeat && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); down('k', c.dataset.tab); } });
  root.addEventListener('keyup', e => { if (e.key === 'Enter' || e.key === ' ') up('k'); });
  root.addEventListener('focusout', () => up('k'));

  let lit = '', hinted = [];
  const off = input.on(f => {
    const pitches = f.all || (f.midi != null ? [f.midi] : []);
    let on = [];
    for (const m of pitches) {
      const t = tabsFor(m).filter(x => cells[x]);
      if (!t.length) continue;
      on.push(t.find(x => [...ptr.values()].some(v => group(v).includes(x))) || t.find(x => hinted.includes(x)) || t.at(-1));
    }
    const key = on.join();
    if (key === lit) return;
    lit = key;
    for (const t in cells) cells[t].classList.toggle('live', on.includes(t));
  });
  return {
    root, cells, down, up,
    hint(tabs, cls = 'hint') { hinted = tabs; for (const t in cells) cells[t].classList.toggle(cls, tabs.includes(t)); },
    centers() { const r = root.getBoundingClientRect(); return $$('.hole', root).map(h => { const b = h.getBoundingClientRect(); return b.left + b.width / 2 - r.left; }); },
    holeWidth() { return $('.hole', root).getBoundingClientRect().width; },
    destroy() { [...ptr.keys()].forEach(up); off(); },
  };
}

// Paper confetti, one burst.
export function celebrate() {
  if (calm()) return;
  const c = document.createElement('canvas'); c.className = 'confetti'; document.body.append(c);
  const w = c.width = innerWidth, h = c.height = innerHeight, g = c.getContext('2d');
  const cols = ['#ffd166', '#86d3ff', '#ff6a45', '#fff1e2'];
  const bits = Array.from({ length: 110 }, (_, i) => ({ x: w / 2, y: h * 0.42, vx: (Math.random() - 0.5) * 15, vy: -Math.random() * 15 - 3, r: Math.random() * 6, s: 5 + Math.random() * 7, c: cols[i % 4] }));
  const t0 = performance.now();
  (function draw(t) {
    g.clearRect(0, 0, w, h);
    for (const b of bits) { b.vy += 0.38; b.vx *= 0.985; b.x += b.vx; b.y += b.vy; b.r += 0.12; g.save(); g.translate(b.x, b.y); g.rotate(b.r); g.fillStyle = b.c; g.fillRect(-b.s / 2, -b.s * Math.abs(Math.cos(b.r)) / 2, b.s, b.s * Math.abs(Math.cos(b.r))); g.restore(); }
    if (t - t0 < 2400) requestAnimationFrame(draw); else c.remove();
  })(t0);
}

export function sheet(html, { onClose, cls = '' } = {}) {
  const d = document.createElement('dialog'); d.className = 'sheet ' + cls; d.innerHTML = html; document.body.append(d);
  d.addEventListener('close', () => { d.remove(); onClose?.(); });
  d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.close(); });
  d.showModal();
  return d;
}
export function toast(msg) {
  $('.toast')?.remove();
  const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg; document.body.append(t);
  setTimeout(() => t.remove(), 3200);
}

// Fits a canvas to its box at device resolution.
export function fit(canvas) {
  const r = canvas.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1), w = Math.round(r.width * k), h = Math.round(r.height * k);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  const g = canvas.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, r.width, r.height);
  return { g, w: r.width, h: r.height };
}
export const FONT = 'Figtree, system-ui, sans-serif';

// Lesson pictures
const skin = '#e8a07c', skinD = '#c97a5b', ink = '#24050f', steel = '#c9ced5', steelD = '#8f97a1', steelL = '#f6f8fa', comb = '#1b1b1f';
const miniHarp = (x, y, w, h, n = 10) => { const p = w * 0.02, hw = (w - p * 2) / n; return `<g transform="translate(${x} ${y})"><rect width="${w}" height="${h}" rx="${h * .16}" fill="${steel}"/><rect width="${w}" height="${h * .16}" rx="${h * .08}" fill="${steelL}"/><path d="M0 ${h * .84}h${w}v${h * .04}q0 ${h * .12} -${h * .16} ${h * .12}h-${w - h * .32}q-${h * .16} 0 -${h * .16} -${h * .12}z" fill="${steelD}"/><rect y="${h * .3}" width="${w}" height="${h * .42}" fill="${comb}"/>${Array.from({ length: n }, (_, i) => `<rect x="${p + i * hw + hw * .16}" y="${h * .36}" width="${hw * .68}" height="${h * .3}" rx="3" fill="#000" stroke="#6b6f77" stroke-width="1.500"/>`).join('')}</g>`; };
const finger = (x, y, w, h, r = 0, c = skin) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect width="${w}" height="${h}" rx="${w / 2}" fill="${c}"/><path d="M${w * .28} ${h - w * .75}h${w * .44}v${w * .2}q0 ${w * .28} -${w * .22} ${w * .28}t-${w * .22} -${w * .28}z" fill="#ffd3ba"/></g>`;
const head = mode => {
  const tongue = mode === 'bend'
    ? 'M262 246 C250 226 232 224 214 226 C186 226 176 178 146 180 C118 184 116 232 128 262 L250 262 Z'
    : 'M268 240 C246 228 214 236 190 238 C160 238 136 226 122 240 C116 250 118 258 126 264 L252 264 Z';
  return `<svg viewBox="0 0 520 330" role="img" aria-label="${mode === 'bend' ? 'Side view of the mouth. The back of the tongue is raised and pulled back.' : 'Side view of the mouth. The tongue lies low and the space above it is open.'}">
  <path d="M60 330 C66 290 40 250 40 176 C40 80 104 22 180 22 C246 22 284 58 288 108 C290 126 314 150 318 164 C320 174 304 178 300 182 C302 192 306 198 302 206 L296 214 L302 224 C304 238 298 244 296 254 C296 280 270 288 232 288 C222 300 222 316 224 330 Z" fill="${skin}"/>
  <path d="M40 176 C40 80 104 22 180 22 C246 22 284 58 288 108 C250 86 214 96 190 82 C176 128 120 130 112 176 C104 210 66 230 52 246 C44 224 40 200 40 176Z" fill="#5b2413"/>
  <circle cx="252" cy="132" r="7" fill="${ink}"/><path d="M236 112q16 -12 34 -4" stroke="#5b2413" stroke-width="6" fill="none" stroke-linecap="round"/>
  <path d="M296 212 C262 176 210 164 150 172 C112 178 98 214 108 262 L112 330 L150 330 C146 300 146 280 160 266 L252 266 C274 262 286 240 296 218 Z" fill="#7d1f2c"/>
  <path d="${tongue}" fill="#ff7d78"/>
  <path d="M282 198l12 12h-14zM280 234l14-12 -4 14z" fill="#fff6ea"/>
  ${mode === 'bend' ? `<path d="M246 206 C214 188 188 194 172 168" stroke="#86d3ff" stroke-width="5" fill="none" stroke-dasharray="2 12" stroke-linecap="round" class="flow"/><path d="M200 246q-22 -4 -36 -26m-2 16l2 -17 16 4" stroke="${ink}" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` : `<path d="M280 212 C230 192 180 192 140 206" stroke="#86d3ff" stroke-width="5" fill="none" stroke-dasharray="2 12" stroke-linecap="round" class="flow"/>`}
  <g transform="translate(298 186)"><rect width="150" height="52" rx="9" fill="${steel}"/><rect width="150" height="9" rx="4.500" fill="${steelL}"/><rect y="19" width="150" height="14" fill="${comb}"/><rect y="43" width="150" height="9" rx="4.500" fill="${steelD}"/></g>
  <g font-family="Figtree,sans-serif" font-size="19" font-weight="600" fill="#fff1e2"><text x="352" y="100">${mode === 'bend' ? 'Tongue back' : 'Open space'}</text><text x="352" y="124">${mode === 'bend' ? 'and down' : 'above the tongue'}</text><path d="M344 108 L${mode === 'bend' ? '190 196' : '222 206'}" stroke="#fff1e2" stroke-width="2.500"/></g></svg>`;
};
export const ART = {
  air: () => `<svg viewBox="0 0 520 250" role="img" aria-label="Air going out through a hole makes one note, air coming in makes another">${miniHarp(30, 74, 460, 100)}
    ${[[168, '#ffd166', 'Blow: out', 'M168 238 V122', 'M154 140l14 -18 14 18'], [352, '#86d3ff', 'Draw: in', 'M352 122 V236', 'M338 220l14 18 14 -18']].map(([x, c, l, a, b]) => `<path d="${a}" stroke="${c}" stroke-width="9" stroke-linecap="round" fill="none"/><path d="${b}" stroke="${c}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" fill="none"/><text x="${x + 24}" y="222" fill="${c}" font-family="Figtree,sans-serif" font-weight="700" font-size="21">${l}</text>`).join('')}
    <text x="34" y="54" fill="#fff1e2" font-family="Figtree,sans-serif" font-weight="600" font-size="20">Low</text><text x="488" y="54" text-anchor="end" fill="#fff1e2" font-family="Figtree,sans-serif" font-weight="600" font-size="20">High</text></svg>`,
  tab: () => `<div class="artchips">${chip('4')}<span>Blow hole 4</span>${chip('-4')}<span>Draw hole 4</span>${chip("-4'")}<span>Draw hole 4, bent. You will get there.</span></div>`,
  scale: () => `<div class="artchips row">${chips('4 -4 5 -5 6 -6 -7 7')}</div>`,
  cross: () => `<div class="artchips"><span class="chiprow">${chips('4 5 6')}</span><span>First position: C, mostly blow, folk and campfire</span><span class="chiprow">${chips('-2 -3 -4')}</span><span>Second position: G, mostly draw, blues and rock</span></div>`,
  twelve: () => `<div class="bars">${'G7 G7 G7 G7 C7 C7 G7 G7 D7 C7 G7 D7'.split(' ').map(c => `<span class="${c[0]}">${c}</span>`).join('')}</div>`,
  grip: () => `<svg viewBox="0 0 520 300" role="img" aria-label="Left hand holds the harp with fingers on top and thumb below, right hand cups behind">
    <path d="M300 60 C400 30 500 70 500 160 C500 250 430 290 330 270 C280 250 270 90 300 60Z" fill="${skinD}"/>${[0, 1, 2, 3].map(i => finger(392 + i * 6, 58 + i * 40, 42, 120 - i * 8, 74, i % 2 ? skinD : '#d68a69')).join('')}
    ${miniHarp(96, 112, 330, 92)}
    <path d="M10 120 C10 60 60 50 110 66 L130 210 C100 250 20 250 10 190Z" fill="${skin}"/>
    ${finger(84, 92, 42, 158, -90, '#f0ad8a')}${finger(84, 134, 44, 184, -90)}${finger(84, 246, 48, 216, -90)}
    <g font-family="Figtree,sans-serif" font-size="19" font-weight="600" fill="#fff1e2"><text x="96" y="34">Fingers flat on top</text><text x="96" y="282">Thumb below</text><text x="508" y="34" text-anchor="end">Right hand cups</text></g></svg>`,
  lips: () => `<svg viewBox="0 0 520 260" role="img" aria-label="Lips resting around a single hole">${miniHarp(52, 66, 460, 128)}
    <path fill-rule="evenodd" d="M130 130 C160 70 214 44 246 62 Q260 70 274 62 C306 44 360 70 390 130 C352 204 306 222 260 222 S168 204 130 130Z M236 130a24 27 0 1 0 48 0a24 27 0 1 0 -48 0z" fill="#e0525a"/>
    <path d="M152 130 C184 98 210 88 236 96 M368 130 C336 98 310 88 284 96" stroke="#a92e3e" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M196 182q64 30 128 0" stroke="#ff9a96" stroke-width="8" fill="none" stroke-linecap="round"/>
    <text x="260" y="34" text-anchor="middle" fill="#fff1e2" font-family="Figtree,sans-serif" font-size="20" font-weight="600">One hole open, corners tucked in</text></svg>`,
  block: () => `<svg viewBox="0 0 520 260" role="img" aria-label="Tongue covering three holes, air passing through the fourth">${miniHarp(20, 66, 480, 128)}
    <path d="M36 236 C26 122 44 98 98 98 S170 122 160 236Z" fill="#ff7d78"/><path d="M98 122V226" stroke="#d9525a" stroke-width="5" stroke-linecap="round"/>
    <path d="M192 236V134m-14 16l14 -18 14 18" stroke="#ffd166" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"/><g font-family="Figtree,sans-serif" font-size="20" font-weight="600" fill="#fff1e2"><text x="30" y="44">Tongue covers 1 to 3</text><text x="222" y="230">Air through hole 4</text></g></svg>`,
  mouth: () => head('low'), bend: () => head('bend'),
};
