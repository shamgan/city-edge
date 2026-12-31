// Reads the people's words aloud with the Hebrew voice of the device. Every person has a pitch and a pace of their own.
// Without a Hebrew voice on the device the buttons stay hidden, and the game is the same without them.
import { kept } from './keep.js?v=d85abd8';
import { ACC } from './content-access.js?v=d85abd8';
const S = typeof speechSynthesis === 'undefined' ? null : speechSynthesis;
const MAN = /asaf|avri|\bmale|גבר/i, WOMAN = /carmit|hila|female|אישה/i;
const WHO = { // woman, pitch, pace
  radio: [1, .9, 1.1],
  mayor: [1, .92, .98], ruti: [1, 1.12, 1.04], noa: [1, 1.22, 1.02], maya: [1, 1.04, 1.0], suha: [1, .98, 1.05], tamar: [1, .84, .92], yael: [1, 1.1, 1.05], orit: [1, .94, .95], nila: [1, 1.28, 1.0], rosa: [1, .9, .94], amara: [1, .98, .97], dana: [1, 1.08, 1.06],
  avi: [0, .82, 1.03], sami: [0, .66, .96], ibrahim: [0, .88, 1.0], victor: [0, .6, .9], noam: [0, .98, 1.04], amit: [0, .7, .94], rami: [0, .78, .98], kaio: [0, .92, 1.07], chief: [0, .64, .93],
};
let voices = [], on = kept.habit('voice') === 1, last = null, now = null;
// what the eye reads and the ear should not
const clean = t => t.replace(/מע["״]רי/g, 'מרכזי העסקים').replace(/מע["״]ר/g, 'מער').replace(/קמ["״]ש/g, 'קילומטר לשעה').replace(/NIMBY/g, 'נימבי').replace(/([\d,.]+)\s*₪/g, '$1 שקלים').replace(/₪+/g, '').replace(/([\d.]+)%/g, '$1 אחוזים').replace(/\((\d)\)/g, '$1.').replace(/[()]/g, ',').replace(/["״]/g, '').replace(/[־\u00a0]/g, ' ').replace(/\s+/g, ' ').trim();
// Some browsers list a Hebrew voice that makes no sound: the reading "ends" at once and never starts. Then the next Hebrew voice is tried, and if none works the page says so.
let mute = false, tried = new Set(), n = 0;
function talk() {
  if (!S || !voices.length || !last) return; const id = ++n, busy = S.speaking || S.pending; try { S.cancel(); } catch (e) { /* nothing to stop */ }
  setTimeout(() => { if (id !== n || !last) return; try {
    const [who, text] = last, [woman, pitch, rate] = WHO[who] || [1, 1, 1], left = voices.filter(v => !tried.has(v.name)), v = [left].map(l => l.find(q => (woman ? WOMAN : MAN).test(q.name)) || l.find(q => q.localService) || l[0])[0]; if (!v) { fail(); return; }
    const u = now = new SpeechSynthesisUtterance(clean(text)), t0 = performance.now(); let began = false; const dud = () => { if (id !== n || began) return; tried.add(v.name); voices.some(q => !tried.has(q.name)) ? talk() : fail(); }; // `now` keeps it alive until it ends
    u.onstart = u.onboundary = () => { began = true; if (mute) { mute = false; draw(); } }; u.onend = () => { if (performance.now() - t0 < 500 + u.text.length * 25) dud(); else began = true; }; u.onerror = e => { if (!/cancel|interrupt/.test(e.error)) dud(); }; setTimeout(() => { if (!S.speaking) dud(); }, 3500);
    u.voice = v; u.lang = v.lang; u.rate = rate; u.pitch = !woman && !MAN.test(v.name) ? pitch * .8 : pitch; S.speak(u); } catch (e) { /* the game goes on without a voice */ } }, busy ? 90 : 0);
}
function fail() { mute = true; on = false; tried.clear(); draw(); }
export const voice = {
  say(who, text) { last = [who, text]; if (on) talk(); },
  hush() { last = null; n++; if (S) S.cancel(); },
  news(text) { if (!S || !voices.length || on) return void (on && this.say('radio', text)); on = true; last = ['radio', text]; talk(); on = false; }, // the radio speaks by itself: whoever turned the news on wants to hear them
  quiet() { if (last && last[0] === 'radio') this.hush(); },
  wake() { if (!S || !on) return; try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; S.speak(u); } catch (e) { /* no voice */ } }, // phones allow speech only after a touch: this uses the touch that starts the game
};
const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5h14v10h-8l-4 4v-4H5z"/><path class="w" d="M9 10h.01M12 10h.01M15 10h.01"/></svg>';
function draw() { document.body.classList.toggle('speaks', voices.length > 0); for (const b of document.querySelectorAll('.say')) { b.setAttribute('aria-pressed', on); b.lastElementChild.textContent = on ? 'עצירה' : 'הקראה'; b.setAttribute('aria-label', on ? 'עצירת ההקראה בקול' : 'הקראה בקול'); const w = b.nextElementSibling?.classList.contains('nov') ? b.nextElementSibling : null; if (mute && !w) { const e = document.createElement('small'); e.className = 'nov'; e.setAttribute('role', 'status'); e.textContent = ACC.noVoice; b.after(e); } else if (!mute && w) w.remove(); } }
export function speaker() { const b = document.createElement('button'); b.type = 'button'; b.className = 'say'; b.innerHTML = ICON; b.append(document.createElement('span')); b.onclick = e => { e.stopPropagation(); on = !on; mute = false; kept.habit('voice', on ? 1 : null); draw(); if (on) talk(); else { n++; S.cancel(); } }; queueMicrotask(draw); return b; }
if (S) { const load = () => { voices = S.getVoices().filter(v => /^(he|iw)\b/i.test(v.lang.replace('_', '-'))); draw(); }; load(); S.addEventListener?.('voiceschanged', load); addEventListener('pagehide', () => S.cancel()); document.addEventListener('visibilitychange', () => { if (document.hidden) S.cancel(); }); }
