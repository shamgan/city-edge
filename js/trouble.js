// What wild driving leads to: the police, a car that is beyond repair, and a score that has reached zero. main.js lends what it owns as K.
import { $, el, show, wait, tip, goal, press } from './ui.js?v=6410fc2';
import { TEXT, LAWS as R } from './content.js?v=6410fc2';
import { Police } from './police.js?v=6410fc2';
import { faults } from './cert.js?v=6410fc2';
import { tell } from './access.js?v=6410fc2';
import { voice, speaker } from './voice.js?v=6410fc2';
import { tall } from './camera.js?v=6410fc2';
import { XS, ZS } from './city.js?v=6410fc2';

export function trouble(K) {
  const { W, P, cam, laws, G, input, sound } = K, T = TEXT.over, police = Object.assign(new Police(W), { way: K.way }), hyp = Math.hypot, crash = W.crash; let good = [], goodT = 0, busy = false, dead = 0, was = 100, last = [P.x, P.z];
  const loss = n => (n === 1 ? TEXT.laws.loss[0] : TEXT.laws.loss[1].replace('{n}', n));

  // the last places where the car drove as it should: after an arrest it goes on from one of them
  function remember(dt) { if (hyp(P.x - last[0], P.z - last[1]) > 14) good = []; last = [P.x, P.z]; goodT -= dt; if (goodT > 0) return; goodT = .5; if (P.onRoad() && P.speed > 3 && P.calm > 1.5 && Math.abs(P.w) < .15 && !laws.t.side && !laws.t.walk && !police.wall(P.x, P.z, 1.5)) { good.push([P.x, P.z, P.h]); if (good.length > 24) good.shift(); } }
  function back() { for (let i = good.length - 1; i >= 0; i--) { const [x, z] = good[i]; if (!W.traffic.cars.some(c => c.on && !c.ghost && hyp(c.x - x, c.z - z) < 8)) { P.place(...good[i]); return; } } const q = good[good.length - 1]; if (q) { W.traffic.rush.clear(q[0], q[1], 9); P.place(...q); return; }
    if ((P.town && P.town.far) || Math.abs(P.z) > 335) return; const near = (l, v) => l.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a)), x = near(XS, P.x), z = near(ZS, P.z), in_ = (v, a, b) => Math.max(a, Math.min(b, v)); /* never drove well: the nearest street */ if (Math.abs(P.x - x) < Math.abs(P.z - z)) P.place(x - 3.2, in_(P.z, -285, 285), 0); else P.place(in_(P.x, -415, 395), z + 3.2, Math.PI / 2); }

  // the camera looks at the car from a side where nothing stands in the way; with the police in the picture, if they are here
  function view() { const r = tall() ? 11 : 9, y = tall() ? 4.6 : 3.2, k = police.c, q = k && k.on && hyp(k.x - P.x, k.z - P.z) < 26 ? k : null, h = q ? Math.atan2(P.x - q.x, P.z - q.z) : P.h, m = q ? (tall() ? .2 : .42) : 0, X = P.x + ((q || P).x - P.x) * m, Z = P.z + ((q || P).z - P.z) * m; for (const a of q ? [.5, -.5, .85, -.85, 1.3, -1.3, 0, 1.9, -1.9] : [.75, -.75, 2.3, -2.3, 1.5, -1.5, 3.1, 0]) { const s = Math.sin(h + a), c = Math.cos(h + a); if ([.35, .6, .85, 1.05].some(f => cam.wall(P.x + s * r * f, P.z + c * r * f) || police.wall(P.x + s * r * f, P.z + c * r * f, f > .5 ? 3.6 : .5))) continue; /* neither in a wall nor in the crown of a tree */ return cam.flyTo([P.x + s * r, P.y + y, P.z + c * r], [X, P.y + (tall() ? -2.4 : -1.1), Z], 1100, q ? (tall() ? 66 : 54) : tall() ? 60 : 46); } return wait(300); }
  async function halt() { K.stop(); for (let i = 0; i < 24 && Math.abs(P.speed) > .5; i++) await wait(80); K.hud(false); tip.off(); await view(); }
  // the message itself. list = lines under the text, bs = [[text, class], ...]; resolves with the number of the button
  async function page(kind, title, lines, bs) { const p = show($('#over')), l = bs.map(([t, c]) => el('button', { type: 'button', className: c, textContent: t })), say = [title, ...lines].join('. '); p.className = 'sheet plain ' + kind; p.replaceChildren(el('h2', { textContent: title }), ...lines.filter(Boolean).map(t => el('p', { textContent: t })), speaker(), el('div', { className: 'bt' }, ...l)); voice.say('', say); const n = await Promise.race(l.map((b, i) => press(b).then(() => i))); l[0].focus({ preventScroll: true }); voice.hush(); show(p, false); return n; }
  // the mission is over: it can only be played again from its start
  async function end(kind, title, lines) { G.over = true; police.off(); K.sound.siren(null); K.forget(); sound.bad(); l0(); const n = await page(kind, title, lines, [[T.again, 'go'], [T.home, 'alt']]); n ? K.home() : K.restart(); } const l0 = () => { document.body.classList.remove('cop'); };

  const gone = () => 100 - Math.min(100, K.lost().reduce((a, r) => a + r[1], 0)) <= 0, log = () => { const f = faults({ log: laws.log }); return f ? TEXT.laws.list + f + '.' : ''; };
  async function zero() { if (busy) return; busy = true; police.off(); sound.siren(null); l0(); await halt(); const a = Math.min(100, Math.max(0, R.max - laws.pts)), b = a > 99 ? 0 : Math.min(100, K.lost().reduce((n, r) => n + r[1], 0)) - a; await end('zero', T.zero, [T.zeroText, T.zeroDrive.replace('{n}', a) + (b > 0 ? T.zeroRest.replace('{n}', b) : '.'), log()]); }
  async function total() { // the engine is dead: the car rolls out first
    busy = true; police.off(); sound.siren(null); l0(); sound.rumble(1.6); tip(T.dead, 4000, 'bad'); for (let i = 0; i < 40 && Math.abs(P.speed) > .8; i++) await wait(100); await wait(500); await halt(); const n = P.crashes, t = T.totalText.replace('{n}', Math.max(2, n));
    if (laws.on) { await end('total', T.total, [t, T.totalReal, log()]); return; } await page('total', T.total, [t, T.totalFree], [[T.fresh, 'go']]); crash.clear(); crash.renew(); was = 100; back(); resume();
  }
  async function held() { // caught by the police
    busy = true; const soft = police.ran < 4, free = !laws.on; await halt(); sound.siren(null); l0(); let n = 0; if (!free) { n = soft ? R.held[0] : R.held[1]; laws.charge(n); if (!soft) laws.log.flee = (laws.log.flee || 0) + 1; G.held = (G.held || 0) + 1; }
    if (!free && gone()) { busy = false; await zero(); return; } if (!free && G.held > 1) { await end('held', T.heldTwice, [T.heldTwiceText, log()]); return; } K.save();
    const go = await page('held', T.held, free ? [T.heldFree] : [(soft ? T.heldSoft : T.heldHard).replace('{loss}', loss(n)), log(), T.heldNext], free ? [[T.go, 'go']] : [[T.go, 'go'], [T.again, 'alt']]); if (go) { K.restart(); return; } police.off(); back(); resume();
  }
  function resume() { const r = W.traffic.rush; for (const b of [...crash.bodies]) if (hyp(b.x - P.x, b.z - P.z) < 45) crash.drop(b, crash.bodies.indexOf(b)); r.clear(P.x, P.z, 9); for (const c of W.traffic.cars) if (c.on && c.wreck && !c.vip && hyp(c.x - P.x, c.z - P.z) < 45) { c.on = false; c.wreck = 0; c.x = 0; c.z = -9999; } laws.heat = 0; laws.hold = 4; police.trail = []; busy = false; K.drive(); }

  return {
    police, zero, get on() { return police.on || busy; }, get busy() { return busy; },
    load: () => police.load(G.mission === 'wave' ? T.foreign : null),
    step(dt) {
      const driving = cam.mode === 'chase' && !input.freeze && !busy; police.hold = !driving && police.state !== 'halt'; if (driving) remember(dt); const r = police.step(dt);
      if (driving) {
        if (laws.heat > 0 || crash.health < 90) this.load(); if (crash.health <= 0) { total(); return; } if (laws.on && laws.pts < R.max && gone()) { zero(); return; }
        for (const [m, t] of T.worn) if (was > m && crash.health <= m) { tip(t, 4200, 'bad'); K.onWreck?.(); } was = crash.health;
        if (!police.on && laws.live && laws.heat >= R.cops) { police.call(); tip(T.wait, 3600, 'bad'); tell(T.wait); K.onPolice?.(); }
        if (r === 'held') { K.onMoment?.(20); held(); } else if (r === 'lost') { police.off(); laws.heat = 0; l0(); if (laws.on) { laws.charge(R.held[1]); laws.log.flee = (laws.log.flee || 0) + 1; tip(`${T.lost} ${loss(R.held[1])}`, 5200, 'bad'); K.save(); } }
        else if (police.on && police.ran > (this.next || 6)) { this.next = police.ran + 6; laws.fault('flee'); } if (!police.on) this.next = 6;
      }
      const live = police.on && police.state !== 'wait' && !busy; document.body.classList.toggle('cop', live && driving); sound.siren(police.c && (driving || police.state === 'halt') ? police.far : null);
    },
    draw: dt => police.draw(dt),
    // the line at the top of the screen, and the small bar with the state of the car
    hud() { if (police.state === 'chase') goal(T.chase, police.far < 11 ? T.stopNow : T.stop.replace('{m}', Math.max(10, Math.round(police.far / 10) * 10))); const f = $('#fit'), h = crash.health; show(f, h < 90); if (h < 90) { f.style.setProperty('--f', h / 100); f.className = h < 30 ? 'low' : h < 60 ? 'mid' : ''; f.setAttribute('aria-label', `${T.fit}: ${Math.round(h)}%`); } },
    mark: () => (police.c && police.c.on ? [police.c.x, police.c.z] : null),
  };
}
