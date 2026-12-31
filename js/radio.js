// The radio of the car: music (files in the radio folder) and the news of the city, which follow the mission and the driving. Off until somebody turns it on.
import { $, el, tip } from './ui.js?v=d85abd8';
import { RADIO as T } from './content-extra.js?v=d85abd8';
import { voice } from './voice.js?v=d85abd8';
import { kept } from './keep.js?v=d85abd8';
const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h18v11H3z"/><path d="M6 9l10-5"/><circle cx="8" cy="14.5" r="2.6"/><path d="M14 13h4M14 16.5h4"/></svg>', MODES = ['off', 'music', 'news'];
export function radio(K) {
  const { G, sound, mates } = K, b = $('#radio'); let mode = 'off', a = null, gain = null, n = Math.floor(Math.random() * T.tracks.length), t = 0, told = new Set(), extra = null;
  const draw = () => { b.innerHTML = ICON; b.append(el('span', { textContent: mode === 'off' ? T.name : T[mode] })); b.classList.toggle('off', mode === 'off'); b.setAttribute('aria-label', mode === 'off' ? T.off : `${T.name}: ${T[mode]}`); };
  function play(i) { n = (i + T.tracks.length) % T.tracks.length; const c = sound.c; if (!c) return; if (!a) { a = new Audio(); a.preload = 'none'; a.onended = () => play(n + 1); a.onerror = () => { if (mode === 'music') set('off'); }; try { gain = c.createGain(); gain.gain.value = 0; c.createMediaElementSource(a).connect(gain); gain.connect(sound.g); } catch (e) { gain = null; } } a.src = T.tracks[n][1]; a.play().catch(() => {}); tip(T.now.replace('{t}', T.tracks[n][0]), 2600); }
  function set(m) { mode = m; kept.habit('radio', m === 'off' ? null : m); if (m === 'music') play(n); else if (a) a.pause(); if (m === 'news') { t = 2.5; tip(T.news, 1800); } if (m === 'off') { tip(T.offTip, 1600); voice.quiet(); } draw(); }
  b.onclick = () => { set(MODES[(MODES.indexOf(mode) + 1) % 3]); b.blur(); }; draw();
  return {
    set, get mode() { return mode; },
    start() { const m = kept.habit('radio'); if (m && mode === 'off') { mode = m; draw(); if (m === 'music') play(n); else t = 20; } },
    event(k) { if (T.jokes[k]) extra = k; }, // the next news speak about the driver
    step(dt, live) {
      if (gain) { const v = mode === 'music' ? (live ? .30 : .09) : 0; gain.gain.setTargetAtTime(v, sound.c.currentTime, .35); } if (mode !== 'news' || !live) return; t -= dt; if (t > 0 || mates.open) return;
      const l = T.items[G.mission], d = G.stage === 'done' ? 3 : Math.min(3, G.more?.steps ? Math.floor(G.more.n / 3) : K.done()); let s = extra && !told.has(extra) ? T.jokes[extra] : null; if (s) { told.add(extra); extra = null; } else { s = [l[d], ...l.slice(0, d).reverse()].find(q => !told.has(q)); if (!s) { told = new Set([l[d]]); t = 60; return; } told.add(s); }
      t = 44; sound.tone([[659, 0, .12], [784, .13, .12], [988, .26, .3]], 'triangle', .09); const p = el('span', { className: 'ri' }); p.innerHTML = ICON; mates.card(p, T.news, s, 3 + s.length * .075); voice.news(s);
    },
  };
}
