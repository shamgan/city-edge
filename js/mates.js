// Whoever sits beside the driver (or talks on the phone) says something about the driving. Never while something more important is on the screen.
import { $, el, show, face } from './ui.js?v=3a89209';
import { MATES as T } from './content-extra.js?v=3a89209';
import { voice } from './voice.js?v=3a89209';
const MAP = { hit: 'crash', prop: 'crash', people: 'people', speed: 'speed', over: 'speed', side: 'side', walk: 'walk', close: 'close', brake: 'brake', turn: 'turn', red: 'red' };
export function mates(K) {
  const { G, P, cam, input, laws } = K, last = {}; let now = 0, next = 14, hide = 0, wait = null, good = 0, horns = [], paid = 0;
  const pick = k => { const l = (G.mission === 'factory' || G.mission === 'final' ? T.far : T.say)[k]; let i = Math.floor(Math.random() * l.length); if (i === last[k] && l.length > 1) i = (i + 1) % l.length; last[k] = i; return l[i]; };
  // the same small card is used by the news of the radio: pic = a picture, name = who speaks
  function card(pic, name, text, ms) { const e = show($('#mate')); e.replaceChildren(pic, el('p', {}, el('b', { textContent: name }), text)); e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); hide = now + (ms || 1.6 + text.length * .062); }
  const off = () => { hide = 0; $('#mate').classList.remove('on'); };
  return {
    card, off, get open() { return hide > now; },
    // something happened: it is said a moment later, after the message of the game itself
    event(k, soon) { k = MAP[k] || k; if (!T.say[k]) return; const first = k === 'police' || k === 'smash'; if (now < next && !first) return; wait = { k, at: now + (soon ? .3 : 1.5) }; next = now + (first ? 9 : 17); good = 0; },
    horn() { horns = horns.filter(t => now - t < 9); horns.push(now); if (horns.length > 3) { horns = []; this.event('horn', 1); } },
    step(dt) {
      now += dt; const live = cam.mode === 'chase' && !input.freeze; if (hide && (now > hide || !live)) off(); if (!live) { wait = null; return; }
      if (wait && now > wait.at) { const w = T.who[G.mission], t = pick(wait.k), f = el('span', { className: 'fc' }); wait = null; f.innerHTML = face(w[0]); card(f.firstElementChild, w[1], t); voice.say(w[0], t); }
      if (laws.paid !== paid) { paid = laws.paid; good = 0; } if (laws.on && P.speed > 5) good += dt; if (good > 48) { good = -70; this.event('calm', 1); } // a long quiet drive is noticed too
    },
  };
}
