// Progress lives in this browser. When the app is opened on claude.ai it also syncs to the signed-in person's private storage.
const KEY = 'ten-holes';
const fresh = () => ({
  epoch: 0, setAt: 0, days: {}, lessons: {}, songs: {}, notes: {}, plan: {}, bends: {}, custom: {}, scores: {}, welcomed: false,
  settings: { goal: 10, volume: 0.8, gate: 0.5, tune: 0, latency: 90, headphones: false, mic: false },
});

export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const dayBefore = (n, from = new Date()) => today(new Date(from.getFullYear(), from.getMonth(), from.getDate() - n));

const maxMerge = (a, b) => { const o = { ...a }; for (const k in b) o[k] = Math.max(o[k] || 0, b[k]); return o; };
export function merge(a, b) {
  if (!b) return a;
  if ((a.epoch || 0) !== (b.epoch || 0)) return (a.epoch || 0) > (b.epoch || 0) ? a : { ...fresh(), ...b };
  const newer = (b.setAt || 0) > (a.setAt || 0) ? b : a;
  const songs = { ...a.songs };
  for (const id in b.songs) songs[id] = maxMerge(songs[id] || {}, b.songs[id]);
  const notes = { ...a.notes };
  for (const t in b.notes) if (!notes[t] || b.notes[t][1] > notes[t][1]) notes[t] = b.notes[t];
  const custom = { ...a.custom };
  for (const id in b.custom) if (!custom[id] || (b.custom[id].at || 0) > (custom[id].at || 0)) custom[id] = b.custom[id];
  const plan = { ...a.plan };
  for (const d in b.plan) plan[d] = { ...plan[d], ...b.plan[d] };
  return {
    ...a, setAt: newer.setAt || 0, settings: { ...fresh().settings, ...newer.settings }, welcomed: a.welcomed || b.welcomed,
    days: maxMerge(a.days, b.days), lessons: maxMerge(a.lessons, b.lessons), bends: maxMerge(a.bends, b.bends), scores: maxMerge(a.scores, b.scores),
    songs, notes, custom, plan,
  };
}

function load() {
  const base = fresh();
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
    if (raw) return { ...base, ...raw, settings: { ...base.settings, ...raw.settings } };
  } catch {}
  return base;
}

let doc = null, timer = 0;
const subs = new Set();

export const store = {
  s: load(),
  save() {
    try { localStorage.setItem(KEY, JSON.stringify(this.s)); } catch {}
    if (doc && !timer) timer = setTimeout(push, 4000);
  },
  on(fn) { subs.add(fn); return () => subs.delete(fn); },
  set(k, v) { this.s.settings[k] = v; this.s.setAt = Date.now(); this.save(); },
  addSecs(n) { const d = today(); this.s.days[d] = (this.s.days[d] || 0) + n; if (this.s.days[d] % 5 === 0) this.save(); },
  lesson(id, stars) { this.s.lessons[id] = Math.max(this.s.lessons[id] || 0, stars); this.save(); },
  song(id, res) { this.s.songs[id] = maxMerge(this.s.songs[id] || {}, res); this.save(); },
  note(tab, ok) { const n = this.s.notes[tab] || [0, 0]; this.s.notes[tab] = [n[0] + (ok ? 1 : 0), n[1] + 1]; },
  plan(k) { const d = today(); (this.s.plan[d] ||= {})[k] = 1; this.save(); },
  customSongs() { return Object.entries(this.s.custom).filter(([, c]) => !c.gone).map(([id, c]) => ({ id, ...c })); },
  saveCustom(id, c) { this.s.custom[id] = { ...c, at: Date.now() }; this.save(); },
  removeCustom(id) { this.s.custom[id] = { gone: 1, at: Date.now() }; this.save(); },
  reset() { const { settings, epoch } = this.s; this.s = { ...fresh(), settings, epoch: (epoch || 0) + 1, setAt: Date.now(), welcomed: true }; this.save(); },
  streak() {
    let n = 0, i = (this.s.days[today()] || 0) >= 60 ? 0 : 1;
    while ((this.s.days[dayBefore(i)] || 0) >= 60) { n++; i++; }
    return n;
  },
};

async function push() {
  timer = 0;
  try { await doc.set({ json: JSON.stringify(store.s) }); } catch {}
}

export async function connectCloud() {
  if (typeof window === 'undefined' || !window.claude?.use) return;
  try {
    const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
    if (!db || !user) return;
    const id = await user.id();
    if (!id) return;
    const d = db.doc(`data/users/${id}/progress`);
    const snap = await d.get();
    if (!snap.exists && snap.metadata?.fromCache) return;
    if (snap.exists) { store.s = merge(store.s, JSON.parse(snap.data().json)); subs.forEach(f => f()); }
    doc = d; store.save();
  } catch {}
}
