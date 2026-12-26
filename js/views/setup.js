import { $, sheet, icon, chip } from '../ui.js';
import { input } from '../input.js';
import { store } from '../store.js';
import { tabsFor, sayTab } from '../theory.js';

// Mic button for full-screen views, where the top bar is hidden.
export function micButton(slot) {
  slot.innerHTML = `<button class="iconbtn micbtn">${icon('mic')}</button>`;
  const b = slot.firstElementChild, show = () => { b.dataset.s = input.mic; b.setAttribute('aria-label', input.mic === 'on' ? 'Microphone is on. Open mic setup' : 'Turn on the microphone'); };
  b.onclick = () => setup(); show(); input.listeners.add(show);
  return () => input.listeners.delete(show);
}

// Turns the mic on, then uses one note to learn how this harp is tuned.
export function setup(onDone) {
  let un = () => {};
  const d = sheet('<div class="set"></div>', { cls: 'center', onClose: () => { un(); store.s.welcomed = true; store.save(); onDone?.(); } }), box = $('.set', d);
  const trouble = () => {
    box.innerHTML = `<h2>${input.mic === 'missing' ? 'No microphone found' : 'The mic is not available'}</h2><p>${input.mic === 'missing' ? 'Plug one in or pick another device in your system settings, then try again.' : 'Allow the microphone for this page in your browser, then try again. Inside the Claude phone app it stays off, so open this page in a browser there.'}</p><p class="dim">Meanwhile every exercise also works by tapping the harp on screen.</p><div class="row"><button class="btn" id="retry">Try again</button><button class="btn ghost" data-close>Use taps for now</button></div>`;
    $('#retry', box).onclick = ask;
  };
  async function ask() { box.innerHTML = '<h2>Say yes to the mic</h2><p>Your browser is asking right now. Sound is analysed on this device and never recorded.</p>'; (await input.start()) ? tune() : trouble(); }
  function tune() {
    let got = [], t = 0, hit = 0, dead = 0, seen = 0;
    box.innerHTML = `<h2>Blow hole 4 and hold it</h2><p>Count four holes from the left, breathe out gently and keep going for a second or two.</p><div class="tuner">${chip('4')}<div class="meters"><small>Loudness</small><div class="meter lv"><i></i></div><small>Hole 4</small><div class="meter"><i></i></div></div></div><p class="tip" aria-live="polite">Listening</p><p class="diag dim" hidden></p><div class="row"><button class="btn ghost" id="rec" hidden>Record a test clip</button><button class="btn ghost" data-close>Skip</button></div>`;
    const lv = $('.lv i', box), bar = $('.meter:not(.lv) i', box), tip = $('.tip', box), diag = $('.diag', box), rec = $('#rec', box);
    let said = 0;
    const say = m => { if (t - said > 0.7 && tip.textContent !== m) { tip.textContent = m; said = t; } };
    un(); un = input.on((f, dt) => {
      t += dt; lv.style.width = Math.max(0, Math.min(100, (20 * Math.log10((f.level || 1e-6)) + 66) * 1.8)) + '%';
      dead = f.level < 1e-5 ? dead + dt : 0;
      if (t > 6 && rec.hidden) { rec.hidden = diag.hidden = false; }
      if (!diag.hidden && f.raw && t - seen > 0.4) { seen = t; diag.textContent = `Level ${f.level.toFixed(4)}, pitch ${f.raw.freq ? Math.round(f.raw.freq) + ' Hz' : 'none'}, clarity ${f.raw.clarity.toFixed(2)}`; }
      if (dead > 2) return say('No sound is reaching the app. Tap the screen once, and check that nothing else is using the mic.');
      if (f.midi == null) { if (t - hit > 2.5) say(f.level > 0.004 ? 'I hear sound, but no clear note. Try to cover just one hole.' : 'Too quiet for me. Play a little closer to the mic.'); return; }
      hit = t;
      const raw = f.midi + (f.src === 'mic' ? store.s.settings.tune / 100 : 0), m = Math.round(raw);
      if (Math.abs(raw - 72) < 0.9) { got.push(raw); say(f.mixed ? 'That is hole 4, with a neighbour leaking in. Good enough, keep going.' : 'That is it. Keep holding.'); }
      else { got = got.slice(3); const at = tabsFor(m); say(at.includes('-4') ? 'Right hole, but that is draw 4. Breathe out instead.' : at.length ? `I hear ${sayTab(at[0]).toLowerCase()}${at[1] ? ' or ' + sayTab(at[1]).toLowerCase() : ''}. Hole 4 is ${m > 72 ? 'further left' : 'further right'}.` : 'Almost. Blow gently, straight into hole 4.'); }
      bar.style.width = Math.min(100, got.length / 0.45) + '%';
      if (got.length < 45) return;
      un(); const cents = Math.round((got.sort((a, b) => a - b)[22] - 72) * 100); store.set('tune', Math.max(-45, Math.min(45, cents)));
      box.innerHTML = `<h2>I can hear you</h2><p>Your C is ${Math.abs(cents) < 4 ? 'spot on' : `${Math.abs(cents)} cents ${cents > 0 ? 'sharp' : 'flat'}, which is normal for a harmonica. The app has adjusted to it`}.</p><p class="dim">Tip: wear headphones when you play along with the band, so the mic only hears you.</p><div class="row"><button class="btn" data-close>Let’s play</button></div>`;
    });
    rec.onclick = async () => {
      rec.disabled = true; rec.textContent = 'Recording, play hole 4';
      try {
        const file = await input.record(5), url = URL.createObjectURL(file);
        rec.outerHTML = `<a class="btn" id="save" href="${url}" download="${file.name}">Save the clip</a>`;
        $('#save', box).onclick = e => { if (navigator.canShare?.({ files: [file] })) { e.preventDefault(); navigator.share({ files: [file] }).catch(() => {}); } };
      } catch { rec.textContent = 'Recording is not available here'; }
    };
  }
  input.mic === 'on' ? tune() : (box.innerHTML = `<h2>Play your real harmonica</h2><p>The app listens through your microphone and shows which hole you are playing. Nothing is recorded or sent anywhere.</p><div class="row"><button class="btn" id="go">${icon('mic')}Turn on the mic</button><button class="btn ghost" data-close>Not now</button></div>`, $('#go', box).onclick = ask);
}
