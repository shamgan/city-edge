// Mission 4, "המרדף": poison in a stream. Find where it came in, where it goes, follow the lorry to the factory that sent it,
// see who is hurt; choose two actions that stop it. Words: content-chase.js. Places: chase-world.js. Loaded by main.js on demand.
import { CHASE as R, CHASE_MAX as X } from './content-chase.js?v=3a89209';
import { $, show, wait, el, call, press, tip, drawPlace, usePlace } from './ui.js?v=3a89209';
import { tall } from './camera.js?v=3a89209';
import { KS, fly, tools } from './mission-kit.js?v=3a89209';
import { buildChase } from './chase-world.js?v=3a89209';
import { VX } from './chase-valley.js?v=3a89209';
import { roadCars } from './chase-road.js?v=3a89209';
import { sx, rx } from './chase-valley.js?v=3a89209';
import { SKY } from './content-extra.js?v=3a89209';
import * as T3 from '../vendor/three.module.min.js?v=3a89209';

const YELLOW = [.86, .55, .03], EAST = 0, SOUTH = 1, NORTH = 3; // directions of the streets, as in traffic.js
// the way of the lorry through the city: straight unless a junction is listed here; it stops beside the factory
const WAY = { '3,4': NORTH, '3,1': EAST, '5,1': SOUTH, '5,2': EAST, '7,2': SOUTH }, FROM = [1, 4, EAST, 44], END = [7, 3, SOUTH, 33], LINE = [[-310, 180], [-70, 180], [-70, -180], [170, -180], [170, -60], [410, -60], [410, 112]]; // the same way along the middle of the streets
// the place on a line that is nearest to a point: s = metres from its start
const on = (l, x, z) => { let b = null, s = 0; for (let i = 1; i < l.length; i++) { const [ax, az] = l[i - 1], dx = l[i][0] - ax, dz = l[i][1] - az, q = Math.hypot(dx, dz) || 1, u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / q / q)), X = ax + dx * u, Z = az + dz * u, d = Math.hypot(x - X, z - Z); if (!b || d < b.d - .3) b = { d, i, x: X, z: Z, s: s + q * u }; s += q; } return b; };

// rain on the way back: thin streams run from the fields and from the road down to the stream
function runoff() {
  const p = [], u = [], ix = [], rib = (x0, x1, z) => { const n = 14, b = p.length / 3; for (let i = 0; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, q = z + t * 6 + Math.sin(t * 7 + z) * 1.5 + Math.sin(t * 17 + z * 3) * .5, w = .35 + t * .8 + .22 * Math.sin(t * 11 + z); p.push(VX + x, .1, q - w, VX + x, .1, q + w); u.push(0, t * 4, 1, t * 4); if (i < n) { const k = b + i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } };
  for (let z = -560; z < 236; z += 8 + 5 * Math.abs(Math.sin(z))) { const s = sx(z); rib(rx(z) - 4.4, s + 4.4, z); rib(s - 24 - 5 * Math.sin(z), s - 4.6, z + 4); }
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(u, 2)); g.setIndex(ix); const c = document.createElement('canvas'); c.width = 32; c.height = 64; const x = c.getContext('2d'); for (let i = 0; i < 70; i++) { const a = Math.random() * 32, e = 1 - Math.abs(a - 16) / 17; x.fillStyle = `rgba(${i % 4 ? '122,106,80' : '206,216,220'},${.5 * e * Math.random() + .24 * e})`; x.fillRect(a, Math.random() * 64, 1 + Math.random() * 3, 8 + Math.random() * 30); } const t = new T3.CanvasTexture(c); t.wrapT = T3.RepeatWrapping;
  const m = new T3.Mesh(g, new T3.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: T3.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 })); m.frustumCulled = false; m.renderOrder = 2; m.visible = false; return { m, t };
}

export function chase(K) {
  const { W, P, cam, G, sound } = K, { extra, cut, fade, note, chips, arrive, board, look, reveal, slid, shown, risk, result, ending } = tools(K, R, X), Z = R.chase;
  const told = new Set(); let cars = null, flow = null; // what was said on the way; the other cars in the valley
  let V = null, U = null, at = null, run4 = null; // U = the valley; run4 = the chase while it goes on: { c lorry, trail, gap, ... }

  // ---- where things are ----
  const stop = k => (k === 'C' ? (run4 ? [run4.c.x, run4.c.z] : [410, 104]) : U ? U.stops[k] : [0, 0]);
  const here = k => { const s = stop(k), d = Math.hypot(P.x - s[0], P.z - s[1]); return k === 'C' ? !!run4 && run4.c.vip.done && d < 17 : d < 8; };
  const path = k => { if (k !== 'C') return U.line(P.z, stop(k)[1]); if (!run4) return null; const l = cut(LINE), e = on(l, run4.c.x, run4.c.z); return [...l.slice(0, e.i), [e.x, e.z]]; };
  const pick = (a, b) => (tall() ? b : a), at2 = (x, y, z) => [VX + x, y, z];
  const view = {
    A: () => pick([at2(44, 82, 186), at2(-24, 0, 6), 54], [at2(38, 118, 214), at2(-18, -14, 6), 58]),
    B: () => pick([at2(4, 17, -38), at2(-36, -2, -64), 52], [at2(8, 24, -34), at2(-32, -4, -64), 60]),
    C: () => pick(V.plant.view, V.plant.tall),
    D: () => pick([at2(76, 74, 78), at2(-62, 0, 172), 56], [at2(124, 112, 182), at2(-56, -10, 172), 62]),
  };
  const over = () => pick([at2(42, 76, 226), at2(-26, -4, 60), 54], [at2(46, 100, 236), at2(-20, -14, 74), 60]), up = () => pick([at2(-6, 58, -86), at2(8, 0, -206), 56], [at2(-10, 82, -66), at2(6, -8, -200), 62]);
  const spots = k => { const s = U.spots, b = U.block.spots, p = V.plant.spots; return { A: () => [s.between, s.near, s.above], B: () => [b.well, b.clay, b.trees], C: () => [p.office, p.hall, p.yard], D: () => [s.blocks, s.water, s.landfill] }[k](); };

  // ---- the two places ----
  async function load() { if (V) return; V = await buildChase(W); U = V.valley; drawPlace(U); cars = roadCars(W, { rx: U.rx0, slope: U.slope, VX }); flow = runoff(); W.scene.add(flow.m); }
  async function valley() { at = 'valley'; W.traffic.free4(); V.show('valley'); await W.setSun('am'); usePlace(1); P.town = { ...U, far: 1 }; P.limits = U.limits; }
  async function city() { at = 'city'; cars.stop(); V.show('city'); usePlace(0); P.town = W.city.suburb; P.limits = W.city.limits; await W.setSun('am'); }

  // ---- on the way: Yael says a short sentence about what is seen from the car ----
  function talk() {
    const k = G.target, d = k === 'D' ? 1 : -1; if (cam.mode !== 'chase' || !R.road[k] || (k === 'C') !== (at === 'city')) return; const w = k === 'C' ? on(LINE, P.x, P.z).s : P.z * d;
    for (const q of R.road[k]) { const e = w - q[0] * (k === 'C' ? 1 : d); if (told.has(q) || e < 0) continue; if (e > 75) { told.add(q); continue; } if ($('#tip').classList.contains('on')) return; told.add(q); tip(q[1], Math.max(5400, q[1].length * 95)); return; }
  }

  // ---- what the student does before each question ----
  const act = {
    async water(t) { K.ask(t.act); const s = U.spots, q = [s.grove, s.fields, s.homes]; await reveal(t.tags.map(([n, v], i) => ({ at: q[i], b: el('button', { className: 'hid', textContent: `${n}: ?` }), open: `${n}: ${v}` }))); await K.next(); chips(t.tags.map(([n, v]) => [n + ':', v, 'txt'])); },
    async soil(t) { // the ground opens: two years pass under the puddle
      U.block.set(0); await cam.flyTo(...fly(pick(U.block.view, U.block.tall), 2600)); const c = el('b', { className: 'time' }), r = el('input', { type: 'range', min: 0, max: 100, step: 1, value: 0 }); c.style.cssText = 'font-size:34px;direction:rtl;min-width:0;line-height:1;flex:1 0 100%'; r.setAttribute('aria-label', t.act); extra.replaceChildren(c, el('div', { className: 'clock' }, el('span', { textContent: t.then }), r, el('span', { textContent: t.today }))); K.ask(t.act);
      let since = 0; const set = () => { const v = +r.value / 100, m = Math.round(v * 24); c.textContent = m ? t.time[1].replace('{n}', m) : t.time[0]; r.setAttribute('aria-valuetext', c.textContent); U.block.set(v); since = v > .94 ? since || performance.now() : 0; }; r.oninput = set; set(); r.focus({ preventScroll: true });
      await slid(() => since); r.disabled = true; r.value = 100; set();
    },
    async papers(t) { K.ask(t.act); const p = V.plant.spots, q = [p.office, p.yard, p.hall]; await reveal(t.tags.map(([n, v], i) => ({ at: q[i], b: el('button', { className: 'hid', textContent: `${n}: ?` }), open: `${n}: ${v}` }))); await K.next(); chips(t.tags.map(([n, v]) => [n + ':', v, 'txt'])); },
    async moved(t) { K.ask(t.act); const s = U.spots, q = [s.landfill, s.sewage, s.scrap]; await reveal(t.tags.map(([n, v], i) => ({ at: q[i], b: el('button', { className: 'hid', textContent: `${n}: ?` }), open: `${n}: ${v}` }))); await K.next(); chips(t.tags.map(([n, v]) => [n + ':', v, 'txt'])); },
  };
  // after the answer: the poison reaches the well
  const after = k => { if (k !== 'B') return; const t0 = performance.now(), go = () => { if (!U.block.on) return; /* the student has already gone on */ const e = Math.min(1, (performance.now() - t0) / 2200); U.block.set(1 + e * .28); if (e < 1) requestAnimationFrame(go); }; go(); };

  // ---- the lorry leaves the place where the waste was dumped ----
  async function seen() { // back from the forecast to this morning: the lorry leaves the puddle
    const c = W.traffic.prop(YELLOW), [x, z] = U.dump, l = [[x + 4, z - 1], [x + 14, z + 6], [U.rx(z + 12) - 4, z + 11], [U.rx(z + 2) + 1, z + 3], [U.rx(z - 16) + 1.9, z - 15], [U.rx(z - 90) + 1.9, z - 90]], d = [0]; for (let i = 1; i < l.length; i++) d.push(d[i - 1] + Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]));
    const put = s => { let i = 1; while (i < l.length - 1 && d[i] < s) i++; const k = Math.min(1, (s - d[i - 1]) / (d[i] - d[i - 1])), a = l[i - 1], b = l[i], q = Math.atan2(b[0] - a[0], b[1] - a[1]); c.x = a[0] + (b[0] - a[0]) * k; c.z = a[1] + (b[1] - a[1]) * k; c.h += Math.atan2(Math.sin(q - c.h), Math.cos(q - c.h)) * .07; c.y = .06; c.spin += .2; }; c.h = 1; c.v = 6; put(0);
    await fade('', null, R.toDay, async () => { cars.stop(); put(0); P.place(...U.north(z + 34)); await cam.flyTo([U.rx(z + 24) + 7, 4.2, z + 27], [x + 10, 1, z + 2], 10, tall() ? 70 : 50); }); const t0 = performance.now(); let on = true; const go = () => { const t = (performance.now() - t0) / 1000; put(Math.min(d[d.length - 1], t * 2 + t * t * .14)); /* slowly, so that it is still in view while Yael speaks about it */ if (on) requestAnimationFrame(go); }; go(); sound.rumble(2.4); await wait(1500); await call('yael', R.passenger, Z.call.map(K.fill)); on = false;
  }

  // ---- the chase ----
  const DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  function start4(from = FROM) { // from = [i, j, direction, metres]: the lorry there, and the player 30 m behind it on the same street
    const c = W.traffic.lorry(...from, WAY, END, YELLOW), [dx, dz] = DIR[from[2]]; run4 = { c, t: {}, said: {}, bad: 0 }; const x = c.x - dx * 30, z = c.z - dz * 30; W.traffic.rush.clear(x, z, 20); c.on = true; P.place(x, z, Math.atan2(dx, dz)); const g = show($('#gauge')); document.body.classList.add('follow'); g.querySelector('span').textContent = Z.gauge;
  }
  const say = (k, gap, ms = 3600, kind = '') => { const t = run4.t; if ((t[k] || 0) > run4.now) return; t[k] = run4.now + gap; tip(Z[k], ms, kind); };
  let again = false; // the lorry was hit, or stands still for a long time: the cameras find it again
  async function lost4(why) { again = true; K.stop(); const s = run4.seg || FROM; await fade('', null, Z[why], async () => { W.crash.clear?.(); start4(s); await cam.behind(10); }); again = false; K.drive(); K.setTarget('C'); }
  function step4(dt) {
    const r = run4, c = r.c; r.now = (r.now || 0) + dt; if (c.seg && !c.wreck && !c.body) r.seg = c.seg.t ? [c.seg.i, c.seg.j, c.seg.d, 20] : [c.seg.i, c.seg.j, c.seg.d, Math.min(74, Math.max(14, c.s + 4))];
    const d = Math.hypot(c.x - P.x, c.z - P.z), me = on(LINE, P.x, P.z), l = on(LINE, c.x, c.z).s - me.s, passed = l < -5, gap = Math.max(d, l), moving = c.v > 4.5;
    c.vip.pace = passed ? 1 : gap < 20 ? 1.12 : gap < 60 ? 1 : gap < 100 ? .7 : gap < 150 ? .38 : .06; const zone = passed || (gap < 15 && moving) ? 'near' : gap > 85 ? 'far' : 'ok', g = $('#gauge'); g.className = zone; g.style.setProperty('--g', passed ? 3 : Math.min(96, gap < 15 && !moving ? 17 : gap / 1.45)); const b = g.lastElementChild; if (b.textContent !== Z.zone[zone]) b.textContent = Z.zone[zone]; if (zone === 'ok' && [Z.near, Z.passed, Z.far].includes($('#tip').textContent)) { tip.off(); $('#tip').textContent = ''; } // the message goes as soon as the gauge says that the distance is good
    if (cam.mode !== 'chase' || again) return; r.bad = zone === 'near' ? r.bad + dt : 0; if (r.bad > 1.6) say(passed ? 'passed' : 'near', 9, 3000, 'warn'); if (zone === 'far') say('far', 14); if (c.seg && !c.seg.t && c.tn && c.tn.turn && 98 - c.s < 46 && r.turn !== c.seg) { r.turn = c.seg; say('turn', 3); } if (c.idle > 1.4 && !c.vip.done && gap < 70) say('red', 25); if (c.vip.done && !r.said.end) { r.said.end = 1; tip(Z.end, 5000, 'ok'); }
    if (c.body || c.wreck) { r.hit = (r.hit || 0) + dt; if (r.hit > 6) lost4('hit'); } else { r.out = me.d > 24 || gap > 190 ? (r.out || 0) + dt : 0; if (!c.on || r.out > 7 || (c.idle > 50 && !c.vip.done)) lost4('lost'); } // a missed turn costs no points: the cameras find the lorry again
  }

  // ---- the graph of the night ----
  async function graph() {
    const { p, f, ft, end } = board(R.curveTitle, R.curveSub), c = el('div', { className: 'curve' }), Y = t => (t < 3 ? .05 : t < 5 ? .05 + .87 * (.5 - .5 * Math.cos((t - 3) / 2 * Math.PI)) : .30 + .62 * Math.exp(-(t - 5) / 1.5)), px = t => 34 + t * 32.5, py = v => 168 - v * 148, good = R.curve.findIndex(q => q[1]); let tries = G.miss.follow === undefined ? 0 : 1;
    c.innerHTML = `<svg viewBox="0 0 306 196" aria-hidden="true"><path d="M34 18V168H298" class="ax"/>${[.25, .5, .75].map(v => `<path d="M34 ${py(v)}H298" class="gr"/>`).join('')}<path class="ln" d="M${Array.from({ length: 65 }, (_, i) => `${px(i / 8).toFixed(1)} ${py(Y(i / 8)).toFixed(1)}`).join('L')}"/>${R.hours.map((h, i) => `<text x="${px(i * 2) + 9}" y="184" class="n">${h}</text>`).join('')}<text x="36" y="11" class="t">${R.curveAxes[0]}</text><text x="296" y="195" class="t e">${R.curveAxes[1]}</text></svg>`; p.append(c, f, ft);
    const pts = await new Promise(r => { const bs = R.curve.map(([t, ok, why], i) => { const b = el('button', { textContent: 'אבג'[i] }); b.style.left = px(t) / 3.06 + '%'; b.style.top = py(Y(t)) / 1.96 + '%'; b.setAttribute('aria-label', `נקודה ${'אבג'[i]}, בשעה ${String((22 + t) % 24).padStart(2, '0')}:00`); if (G.miss.follow === i) { b.className = 'no'; b.disabled = true; f.textContent = why; } b.onclick = () => { tries++; K.sfx(ok); b.className = ok ? 'ok' : 'no'; b.disabled = true; if (ok || tries > 1) { bs.forEach((q, j) => { q.disabled = true; if (j === good) q.className = 'ok'; }); f.textContent = R.curveWhy; r(ok ? X.graph[tries - 1] : X.graph[2]); } else { f.textContent = why; G.miss.follow = i; K.save(); f.scrollIntoView({ block: 'nearest' }); } }; c.append(b); return b; }); }); await end(); return pts;
  }

  // after the decision: its results are sorted by the two parts of the definition. True if there was no mistake
  async function balance() {
    const B = R.balance, { p, f, ft, end } = board(B.title, B.sub), l = el('ul', { className: 'two' }); p.append(l, f, ft); let left = B.items.length, bad = 0;
    await new Promise(r => { for (const [t, side] of B.items) { const row = el('li', {}, el('span', { textContent: t })), bs = B.sides.map((name, i) => el('button', { textContent: name })); bs.forEach((b, i) => { b.setAttribute('aria-label', `${B.sides[i]}: ${t}`); b.onclick = () => { K.sfx(i === side); if (i !== side) { bad++; b.className = 'no'; b.disabled = true; f.textContent = B.hint[side]; f.scrollIntoView({ block: 'nearest' }); return; } f.textContent = ''; b.className = 'ok'; bs.forEach(q => { q.disabled = true; }); if (!--left) r(); }; }); row.append(...bs); l.append(row); } }); f.textContent = B.done; await end(); return !bad;
  }

  // at the factory: the graph is the proof for what the driver said; G.miss.graph = it was done
  async function proof() { await call('yael', R.passenger, R.proofCall.map(K.fill)); G.pts.follow = await graph(); G.miss.graph = 1; K.save(); await call('yael', R.passenger, R.backCall.map(K.fill)); }

  // ---- the chosen actions; five years later the colour of the water shows what they did ----
  const has = (pair, k) => pair.split('+').includes(k), clean = () => { for (const k of ['watch', 'flush', 'move']) U.show(k, false); V.plant.treat(false); U.stream(1); };
  const put = k => (k === 'treat' ? V.plant.treat(true) : U.show(k, true)), later = pair => U.stream(R.results[pair][1], has(pair, 'move') ? -200 : -62);
  async function build(pair, quick) {
    if (quick) { clean(); for (const k of pair.split('+')) put(k); later(pair); await cam.flyTo(...fly(over(), 10)); return; }
    K.hud(false); const l = pair.split('+').sort((a, b) => (a === 'treat' ? -1 : b === 'treat' ? 1 : 0)); let first = true;
    for (const k of l) { if (k === 'treat') { await fade('', null, R.atPlant, async () => { await city(); clean(); await cam.flyTo(...fly(pick(V.plant.near, V.plant.tall), 10)); }); await wait(500); put(k); sound.rumble(1.8); await wait(900); await shown(k); } else { if (at !== 'valley' || first) await fade('', null, R.atRiver, async () => { await valley(); if (first) clean(); await cam.flyTo(...fly(over(), 10)); }); const v = k === 'move' ? up() : k === 'flush' ? pick([at2(-2, 26, -58), at2(-50, 0, -100), 54], [at2(2, 40, -46), at2(-46, -4, -100), 62]) : pick([at2(10, 24, 40), at2(-32, 0, -34), 54], [at2(14, 38, 52), at2(-30, -4, -30), 62]); await cam.flyTo(...fly(v, 2000)); put(k); sound.rumble(1.8); await wait(900); await shown(k); } first = false; }
    await fade('', null, R.later, async () => { await valley(); later(pair); await cam.flyTo(...fly(over(), 10)); await wait(400); }); await result(pair, () => { const [a, b, f] = over(); cam.flyTo([a[0] - 6, a[1] - 16, a[2] - 26], b, 9000, f); });
  }

  // ---- the whole mission ----
  async function run() {
    K.stop(); K.hud(false); const n = K.done(), first = !n, plant = n === 3 && !G.miss.graph; // plant: the game goes on at the factory, before the graph
    if (G.stage === 'survey') {
      await fade('', null, first ? R.place : n === 2 ? R.toCity : R.stops[KS[plant ? 2 : n]].name, async () => { await load(); if (plant) { await city(); P.place(408.2, 60, 0); await cam.flyTo(...fly(view.C(), 10)); } else if (n === 2) { await city(); start4(); await cam.behind(10); } else { await valley(); P.place(...(first ? U.start : n === 1 ? U.north(U.stops.A[1]) : U.back)); cars.start(n === 3 ? 1 : -1); if (first) { const s = Math.sin(P.h), c = Math.cos(P.h); await cam.flyTo([P.x + s * 7 + c * 3.4, 1.9, P.z + c * 7 - s * 3.4], [P.x - s, tall() ? 1.5 : innerHeight < 480 ? -.4 : .9, P.z - c], 10, tall() ? 62 : 46); } else await cam.behind(10); } });
      if (first) { await call('yael', R.passenger, R.intro.map(K.fill)); await cam.behind(1300); }
      for (const [i, k] of KS.entries()) { if (G.pts[k] !== null) continue;
        if (k === 'B' && n < 1) await cam.behind(1500); else if (k === 'C' && n < 2) { await seen(); await fade('', null, R.toCity, async () => { await city(); start4(); await cam.behind(10); }); } else if (k === 'D' && (n < 3 || plant)) { await proof(); await fade('', null, R.toValley, async () => { run4 = null; await valley(); P.place(...U.back); cars.start(1); K.sky('rain', 1); flow.m.visible = true; await cam.behind(10); }); setTimeout(() => tip(SKY.runoff, 7600), 7600); }
        K.setTarget(k); await K.leg(!i); if (k === 'C') { show($('#gauge'), false); document.body.classList.remove('follow'); } if (k === 'D') { K.sky('sun'); flow.m.visible = false; } await arrive(k); await look(k, { view, act, spots, done: after }); if (k === 'B') U.block.hide(); }
      G.stage = 'follow'; K.save();
    } else await fade('', null, R.stops.D.name, async () => { await load(); await valley(); if (/end|open/.test(G.stage)) await build(R.best, true); else await cam.flyTo(...fly(view.D(), 10)); });
    await ending('chief', { graph: () => (G.miss.graph ? G.pts.follow : graph()), build, balance, built: () => {}, last: () => { cam.flyTo(...fly(pick([at2(20, 24, 196), at2(-34, 0, 130), 54], [at2(24, 34, 206), at2(-32, -4, 130), 62]), 4200)); }, leave: () => { P.place(...U.south(60)); } });
  }
  return { place: () => at, visit: k => (k === 'valley' ? valley() : city()), stages: ['follow', 'why', 'site'], early: p => p === 'follow' && !!G.miss.graph, risk, keys: KS, order: true, unseen: k => (at === 'valley') === (k === 'C'), noMap: () => at === 'valley', quiet: k => k === 'C', stop, here, path, run, notes: () => note(null),
    step: (dt, t) => { if (!V) return; if (flow.m.visible) flow.t.offset.y -= dt * .9; V.step(dt, t); if (at === 'valley') cars.step(); talk(); V.lorry.follow(W.traffic.vip, t, run4 && !run4.c.vip.done && cam.mode === 'chase'); if (run4 && at === 'city') step4(dt); },
    name: k => (k === 'C' && run4 ? Z.name : R.stops[k].at || R.stops[k].name), short: k => (k === 'C' && run4 ? Z.name : R.stops[k].name), goal: k => (k === 'C' ? Z.goal : R.stops[k].goal),
    photo: () => [at2(30, 40, 214), at2(-28, 0, 96), 50, [VX - 10, 130, 150]],
    free: () => { run4 = null; at = 'city'; cars.stop(); V.show('city'); usePlace(0); P.town = W.city.suburb; P.limits = W.city.limits; P.place(406.8, -60, 0); cam.behind(10); } };
}
void press;
