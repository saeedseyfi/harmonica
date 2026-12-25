import { fit, FONT } from './ui.js';
import { parseTab, makeTab, tabMidi, noteName } from './theory.js';

// Live pitch trace against the notes available in one hole. onHold fires after `secs` inside the target band.
export function gauge(canvas, { secs = 0.8, onHold } = {}) {
  let target, lo, hi, steps, trace = [], held = 0, done = false;
  return {
    set(tab) {
      const p = parseTab(tab); target = tabMidi(tab); steps = [];
      for (let b = 0; ; b++) { const t = makeTab(p.hole, p.draw, b); if (!parseTab(t)) break; steps.push({ t, m: tabMidi(t) }); }
      hi = steps[0].m + 0.7; lo = steps.at(-1).m - 0.7; trace = []; held = 0; done = false; this.draw = p.draw;
    },
    get held() { return Math.min(1, held / secs); },
    update(f, dt) {
      const m = f.midi != null && f.midi > lo - 0.3 && f.midi < hi + 0.3 ? f.midi : null;
      trace.push(m); if (trace.length > 220) trace.shift();
      const inBand = m != null && Math.abs(m - target) < 0.3;
      held = inBand ? held + dt : Math.max(0, held - dt * 0.7);
      if (held >= secs && !done) { done = true; onHold?.(); }
      const { g, w, h } = fit(canvas), y = v => h - (v - lo) / (hi - lo) * h, right = w - 92;
      const col = this.draw ? '#86d3ff' : '#ffd166';
      g.fillStyle = 'rgba(255,255,255,.07)'; g.beginPath(); g.roundRect(0, y(target + 0.3), w, y(target - 0.3) - y(target + 0.3), 10); g.fill();
      g.fillStyle = col; g.globalAlpha = 0.3; g.beginPath(); g.roundRect(0, y(target + 0.3), w * this.held, y(target - 0.3) - y(target + 0.3), 10); g.fill(); g.globalAlpha = 1;
      g.textBaseline = 'middle';
      for (const s of steps) {
        const on = s.m === target;
        g.strokeStyle = on ? col : 'rgba(255,241,226,.28)'; g.lineWidth = on ? 3 : 1.5; g.setLineDash(on ? [] : [3, 7]);
        g.beginPath(); g.moveTo(0, y(s.m)); g.lineTo(right, y(s.m)); g.stroke(); g.setLineDash([]);
        g.fillStyle = on ? '#fff1e2' : '#e2b3b0'; g.font = `${on ? 800 : 600} ${on ? 21 : 16}px ${FONT}`; g.fillText(`${noteName(s.m).slice(0, -1)}  ${s.t.replace(/'/g, '′')}`, right + 14, y(s.m));
      }
      g.strokeStyle = '#fff1e2'; g.lineWidth = 4; g.lineCap = g.lineJoin = 'round'; g.beginPath();
      let pen = false;
      trace.forEach((v, i) => { if (v == null) { pen = false; return; } const x = right - (trace.length - 1 - i) * right / 220; pen ? g.lineTo(x, y(v)) : g.moveTo(x, y(v)); pen = true; });
      g.stroke();
      if (m != null) { g.fillStyle = inBand ? col : '#fff1e2'; g.beginPath(); g.arc(right, y(m), 9, 0, 7); g.fill(); }
      return m == null ? 0 : m - target;
    },
  };
}
