import { $, sheet, icon, chip } from '../ui.js';
import { input } from '../input.js';
import { store } from '../store.js';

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
    let got = [];
    box.innerHTML = `<h2>Blow hole 4 and hold it</h2><p>This checks the level and matches the app to the tuning of your harp.</p><div class="tuner">${chip('4')}<div class="meter"><i></i></div></div><p class="tip" aria-live="polite">Listening</p><div class="row"><button class="btn ghost" data-close>Skip</button></div>`;
    const bar = $('.meter i', box), tip = $('.tip', box);
    un = input.on(f => {
      if (f.midi == null) return;
      const raw = f.midi + store.s.settings.tune / 100;
      if (Math.abs(raw - 72) < 0.9) got.push(raw); else { got = got.slice(5); tip.textContent = raw > 72 ? 'That is higher. Count four holes from the left.' : 'That is lower. Count four holes from the left, one hole only.'; }
      bar.style.width = Math.min(100, got.length / 0.7) + '%';
      if (got.length < 70) return;
      un(); const m = got.sort((a, b) => a - b)[35], cents = Math.round((m - 72) * 100); store.set('tune', Math.max(-45, Math.min(45, cents)));
      box.innerHTML = `<h2>I can hear you</h2><p>Your C is ${Math.abs(cents) < 4 ? 'spot on' : `${Math.abs(cents)} cents ${cents > 0 ? 'sharp' : 'flat'}, which is normal for a harmonica. The app has adjusted to it`}.</p><p class="dim">Tip: wear headphones when you play along with the band, so the mic only hears you.</p><div class="row"><button class="btn" data-close>Let’s play</button></div>`;
    });
  }
  input.mic === 'on' ? tune() : (box.innerHTML = `<h2>Play your real harmonica</h2><p>The app listens through your microphone and shows which hole you are playing. Nothing is recorded or sent anywhere.</p><div class="row"><button class="btn" id="go">${icon('mic')}Turn on the mic</button><button class="btn ghost" data-close>Not now</button></div>`, $('#go', box).onclick = ask);
}
