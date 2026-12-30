// Mission 3, "הגל": from a village to the big city. See why people leave, where they live, what they live on and what gives way; choose two investments.
// Words: content-wave.js. Places: wave-world.js, built only when this mission is chosen. Loaded by main.js on demand.
import { WAVE as R, WAVE_MAX as X } from './content-wave.js?v=6410fc2';
import { wait, el, call, press, drawPlace, usePlace } from './ui.js?v=6410fc2';
import { ease, tall } from './camera.js?v=6410fc2';
import { KS, fly, tools } from './mission-kit.js?v=6410fc2';
import { buildWave } from './wave-world.js?v=6410fc2';

const EX = 410, LANE = 406.8, HOME = () => new Date().getFullYear();

export function wave(K) {
  const { W, P, cam, G, sound } = K, { extra, cut, fade, note, chips, arrive, board, look, reveal, slid, shown, risk, result, ending } = tools(K, R, X);
  let V = null, at = null, out = false; // out = on the way from the field to the main road // the places, and the one that is shown: 'village' | 'city'

  // ---- where things are ----
  const stop = k => (k === 'A' ? (V ? V.village.stop : [0, 0]) : k === 'B' ? (out ? V.village.exit.stop : V.hood.stop) : k === 'C' ? V.market.stop : V.power.stop);
  const here = k => { const s = stop(k); return Math.hypot(P.x - s[0], P.z - s[1]) < 8.5; };
  const path = k => { const s = stop(k); return k === 'A' ? cut([...V.village.path.slice(0, -1), [s[0], V.village.path[V.village.path.length - 1][1]]]) : k === 'B' && out ? cut(V.village.exit.path) : k === 'D' && P.x < EX - 9 ? cut([[P.x < 60 ? P.x : 60, -60], [EX, -60], [EX, s[1]]]) : [[EX, P.z], [EX, s[1]]]; };
  const V2 = v => (tall() && v.viewTall ? v.viewTall : v.view), shot = v => { const q = V2(v); return [q.from, q.to, q.fov]; }, over = () => (tall() ? [[668, 90, 128], [476, -34, 110], 60] : [[626, 52, 120], [474, -18, 110], 55]); // the neighbourhood in front, the centre behind it
  const wide = () => { const q = tall() ? V.overTall : V.over; return [q.from, q.to, q.fov]; }; // the whole city
  const view = { A: () => (tall() ? [[2703, 38, -118], [2645, -7, -46], 60] : [[2698, 27, -103], [2632, -1, -32], 54]), /* close enough to see the people work */ B: () => shot(V.hood), C: () => shot(V.market), D: () => shot(V.power) };
  const spots = k => { const s = [V.village, V.hood, V.market, V.power]['ABCD'.indexOf(k)].spots; return { A: () => [s.field, s.houses, s.road], B: () => [s.fields, s.plants, s.towers], C: () => [s.plant, s.fruit, s.phones], D: () => [s.station, s.hood, s.centre] }[k](); };
  const dark = () => [V.hood.rect, V.market.rect];
  // lights of the neighbourhood: a lamp at every few doors, and the street lamps that come with the services
  const porch = () => { const o = [], [x0, z0, x1, z1] = V.hood.rect; let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let x = x0 + 7; x < x1 - 4; x += 17) for (let z = z0 + 6; z < z1 - 4; z += 14) o.push([x + r() * 9 - 4.5, 2.9, z + r() * 8 - 4, 'lantern']); return o; };
  let doors = null, off = null; const services = async v => { V.hood.services(v); if (v && !off) off = await W.addLamps(V.lamps); if (!v && off) { off(); off = null; } };

  // ---- the two places ----
  async function load() { if (V) return; V = await buildWave(W); for (const z of V.zones || []) K.zone(z); drawPlace(V.village); }
  async function village() { at = 'village'; V.show('village'); await W.setSun('am'); usePlace(1); P.town = { ...V.village, far: 1 }; P.limits = V.village.limits; }
  const south = z => { W.traffic.rush.clear(LANE, z - 40, 46); P.place(LANE, z, 0); };
  const FAR = -430, centre = () => { W.traffic.rush.clear(66, -56.8, 40); P.place(66, -56.8, Math.PI / 2); }; // the long way into the city; the street in the lit centre
  async function city(evening) { at = 'city'; V.show('city'); usePlace(0); P.town = W.city.suburb; P.limits = W.city.limits; await W.setSun(evening ? 'pm' : 'am'); W.cut([]); await W.evening(evening ? 1 : 0); if (evening && !doors) doors = await W.addLamps(porch()); }

  // ---- what the student does before each question ----
  const act = {
    async field(t) { // one tractor does the work of thirty people
      K.ask(t.act); const [n] = chips([[t.count[0], t.from]]); await press(K.askBtn(t.actBtn[0])); K.noBtn(); sound.rumble(5); const t0 = performance.now(), ms = 6000;
      await new Promise(r => { const go = () => { const k = Math.min(1, (performance.now() - t0) / ms), v = Math.round(t.from + (t.to - t.from) * Math.min(1, k * 1.15)); V.village.tractor(k); if (+n.textContent !== v) { n.textContent = v; V.village.workers(v); } k < 1 ? requestAnimationFrame(go) : r(); }; go(); });
      chips([[`${t.count[0]}: ${t.from}, ${t.now}`, t.to]]); await K.next();
    },
    async years(t) { // twenty years at the edge of the city
      const Y = HOME(), c = el('b', { className: 'time', textContent: Y - 20 }), r = el('input', { type: 'range', min: 0, max: 100, step: 1, value: 0 }), p = el('span', { className: 'chip' }, t.people + ' ', el('b')); r.setAttribute('aria-label', t.act); extra.replaceChildren(c, el('div', { className: 'clock' }, el('span', { textContent: t.then }), r, el('span', { textContent: t.today })), p); K.ask(t.act);
      let since = 0; const [a, b] = t.range, set = () => { const v = +r.value / 100; c.textContent = Math.round(Y - 20 + v * 20); r.setAttribute('aria-valuetext', c.textContent); p.lastElementChild.textContent = t.mil.replace('{n}', (a * Math.pow(b / a, v)).toFixed(1)); V.hood.grow(v); since = v > .93 ? since || performance.now() : 0; }; r.oninput = set; set(); r.focus({ preventScroll: true });
      await slid(() => since); r.disabled = true; r.value = 100; set();
    },
    async jobs(t) { // three offers
      K.ask(t.act); const s = V.market.spots, q = [s.fruit, s.phones, s.plant]; await reveal(t.tags.map(([n, v], i) => ({ at: q[i], b: el('button', { className: 'hid', textContent: `${n}: ?` }), open: `${n}: ${v}` }))); await K.next(); chips(t.tags.map(([n, v]) => [n + ':', v, 'txt']));
    },
    async grid(t) { // the same station, more and more families
      K.ask(t.act); let fam = t.first; const show = i => chips([[t.fam, fam.toLocaleString('he')], [t.load, t.loads[i] + '%', t.loads[i] > 95 ? 'bad' : '']]); show(0); const b = K.askBtn(t.actBtn[0]);
      for (let i = 1; i < t.loads.length; i++) { await press(b); fam += 1000; sound.tap(); show(i); }
      K.noBtn(); sound.rumble(1.2); W.cut(dark()); await wait(900); await K.next();
    },
  };

  // ---- the S-shaped graph with three places on it ----
  async function graph() {
    const { p, f, ft, end } = board(R.curveTitle, R.curveSub), c = el('div', { className: 'curve' }), Y = t => 90 / (1 + Math.exp((50 - t) / 11)), px = t => 34 + t * 2.6, py = v => 168 - v * 1.5, good = R.curve.findIndex(q => q[1]); let tries = G.miss.follow === undefined ? 0 : 1;
    c.innerHTML = `<svg viewBox="0 0 306 196" aria-hidden="true"><path d="M34 18V168H298" class="ax"/>${[25, 50, 75].map(v => `<path d="M34 ${py(v)}H298" class="gr"/>`).join('')}${[0, 25, 50, 75, 100].map(v => `<text x="30" y="${py(v) + 4}" class="n">${v}</text>`).join('')}<path class="ln" d="M${Array.from({ length: 51 }, (_, i) => `${px(i * 2).toFixed(1)} ${py(Y(i * 2)).toFixed(1)}`).join('L')}"/><text x="36" y="11" class="t">${R.curveAxes[0]}</text><text x="296" y="186" class="t e">${R.curveAxes[1]}</text></svg>`; p.append(c, f, ft);
    const pts = await new Promise(r => { const bs = R.curve.map(([v, ok, why], i) => { const t = 50 - 11 * Math.log(90 / v - 1), b = el('button', { textContent: 'אבג'[i] }); b.style.left = px(t) / 3.06 + '%'; b.style.top = py(v) / 1.96 + '%'; b.setAttribute('aria-label', `נקודה ${'אבג'[i]}, ${v} אחוזים`); if (G.miss.follow === i) { b.className = 'no'; b.disabled = true; f.textContent = why; } b.onclick = () => { tries++; K.sfx(ok); b.className = ok ? 'ok' : 'no'; b.disabled = true; if (ok || tries > 1) { bs.forEach((q, j) => { q.disabled = true; if (j === good) q.className = 'ok'; }); f.textContent = R.curveWhy; r(ok ? X.graph[tries - 1] : X.graph[2]); } else { f.textContent = why; G.miss.follow = i; K.save(); f.scrollIntoView({ block: 'nearest' }); } }; c.append(b); return b; }); }); await end(); return pts;
  }

  // ---- the chosen investments rise; five years later the lights in the evening show what they did ----
  const has = (pair, k) => pair.split('+').includes(k), clean = () => { services(false); V.village.after(false); V.remedy.towers(false); V.remedy.roads(false); V.hood.grow(1); };
  const later = pair => { V.hood.grow(R.results[pair][1]); W.cut(has(pair, 'infra') ? [] : dark()); };
  async function build(pair, quick) {
    clean(); if (quick) { for (const k of pair.split('+')) put(k); later(pair); await cam.flyTo(...fly(over(), 10)); return; }
    K.hud(false); await city(false); await cam.flyTo(...fly(wide(), 10));
    for (const k of pair.split('+')) { if (k === 'village') { await fade('', null, R.villages, async () => { await village(); await cam.flyTo(...fly(view.A(), 10)); }); await wait(500); put(k); sound.rumble(1.6); await wait(900); await shown(k); await fade('', null, R.cityAgain, async () => { await city(false); await cam.flyTo(...fly(wide(), 10)); }); } else { const v = k === 'infra' ? view.B() : k === 'towers' ? wide() : shot(V.remedy); await cam.flyTo(...fly(v, 2000)); put(k); sound.rumble(2); await wait(900); await shown(k); } }
    await fade('19:10', null, R.later, async () => { await city(true); W.relight(); later(pair); await cam.flyTo(...fly(over(), 10)); await wait(400); }); await result(pair, () => { const [a, b, f] = over(); cam.flyTo([a[0] - 10, a[1] - 6, a[2] + 8], b, 9000, f); });
  }
  const put = k => (k === 'infra' ? services(true) : k === 'village' ? V.village.after(true) : V.remedy[k](true));

  // ---- the whole mission ----
  async function run() {
    K.stop(); K.hud(false); const n = K.done(), first = !n;
    if (G.stage === 'survey') {
      await fade(n > 2 ? '18:40' : n ? '09:50' : '06:10', null, first ? R.place : R.stops[KS[n]].name, async () => { await load(); V.hood.grow(1); if (first) { await village(); V.village.workers(30); V.village.tractor(0); P.place(...V.village.start); const s = Math.sin(P.h), c = Math.cos(P.h), x = P.x + s * 1.9 - c * 1.75, z = P.z + c * 1.9 + s * 1.75; V.village.nila([x, z, Math.atan2(P.x + s * 6.6 - c * 4 - x, P.z + c * 6.6 + s * 4 - z)]); await cam.flyTo([P.x + s * 6.6 - c * 4, 1.9, P.z + c * 6.6 + s * 4], [P.x - s * 2, tall() ? 1.5 : innerHeight < 480 ? -.4 : .9, P.z - c * 2], 10, tall() ? 66 : 48); } else { await city(n > 2); n > 2 ? centre() : south(n === 1 ? FAR : V.hood.stop[1]); await cam.behind(10); } });
      if (first) { await call('nila', R.passenger, R.intro.map(K.fill)); V.village.nila(null); W.car.passenger.visible = true; await cam.behind(1300); } else W.car.passenger.visible = true;
      for (const [i, k] of KS.entries()) { if (G.pts[k] !== null) continue;
        if (k === 'B' && n < 1) { await cam.behind(1500); out = true; K.setTarget(k); await K.leg(); K.stop(); K.setTarget(null); K.hud(false); out = false; await fade('06:40', '09:50', R.trip, async () => { await city(false); south(FAR); await cam.behind(10); }); } else if (k === 'C' && n < 2) await cam.behind(1500); else if (k === 'D' && n < 3) await fade('10:20', '18:40', R.jump, async () => { await city(true); centre(); await cam.behind(10); });
        K.setTarget(k); await K.leg(!i); await arrive(k); await look(k, { view, act, spots, open: q => { if (q === 'B') V.hood.grow(0); } }); }
      G.stage = 'follow'; K.save();
    } else await fade('19:10', null, R.stops.D.name, async () => { await load(); V.hood.grow(1); await city(true); W.cut(dark()); if (/end|open/.test(G.stage)) await build(R.best, true); else await cam.flyTo(...fly(view.D(), 10)); });
    await ending('chief', { graph, build, built: () => {}, last: () => { cam.flyTo(...fly(view.B(), 4200)); }, leave: () => { south(-60); } });
  }
  return { place: () => (at === 'village' ? 'village' : W.eve > 0 ? 'evening' : 'city'), visit: k => (k === 'village' ? village() : city(k === 'evening')), stages: ['follow', 'why', 'site'], risk, keys: KS, order: true, unseen: k => (at === 'village') !== (k === 'A' || out), noMap: () => at === 'village', step: (dt, t) => V && V.step(dt, t), stop, here, path, run, notes: () => note(null), name: k => (out && k === 'B' ? R.exit[0] : R.stops[k].at || R.stops[k].name), short: k => R.stops[k].name, goal: k => (out && k === 'B' ? R.exit[1] : R.stops[k].goal), quiet: k => out && k === 'B', photo: () => V.photo };
}
