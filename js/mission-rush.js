// Mission 2, "שעת שיא": drive Maya from the suburb to work, see how the morning jam is made, choose two remedies.
// All words are in content-rush.js. main.js hands over what it owns as K (see `kit` there).
import { RUSH as R, RUSH_MAX as X } from './content-rush.js?v=c5e1228';
import { wait, el, call, press, tip, route } from './ui.js?v=c5e1228';
import { KS, hm, fly, V, tools } from './mission-kit.js?v=c5e1228';
import { ease, tall } from './camera.js?v=c5e1228';

const EX = 410, CITY = [-73.2, -110, 0], HUB = [-70, 0];

export function rush(K) {
  const { W, P, cam, laws, G, sound } = K, S = W.city.suburb, C = W.city.changes, Q = W.traffic.rush, MESH = { bus: C.busLane, office: C.office, lane: C.lane, garage: C.garage };

  const { extra, cut, fade, note, chips, arrive, board, look, reveal, risk, result, ending } = tools(K, R, X);

  // ---- where things are ----
  let tl = null, tt = -1e9; const tail = () => { const n = performance.now(); if (n - tt > 200) { tt = n; tl = Q.tail(); } return tl; };
  const stop = k => (k === 'A' ? S.stop : k === 'D' ? HUB : [EX - 3.2, tail().z - 11]);
  const near = (k, r = 8.5) => { const s = stop(k); return Math.hypot(P.x - s[0], P.z - s[1]) < r; };
  // the jam is reached when the car stands behind it (or has slipped past its end)
  const here = k => (k === 'B' ? P.x > 398 && P.z > tail().z - 15.5 && (Math.abs(P.speed) < 4 || P.z > tail().z + 3) : near(k));
  const path = k => { if (k === 'A') return cut([...S.path.slice(0, -1), [S.stop[0], S.path[S.path.length - 1][1]]]); if (k === 'D') return route(P.x, P.z, ...HUB); const s = stop(k); return P.x > 401 ? [[EX, P.z], [EX, s[1]]] : cut([...S.path, [EX, S.path[S.path.length - 1][1]], [EX, s[1]]]); };
  let warned = 0; function tick() { if (G.target !== 'B') return; const z = stop('B')[1]; if (Math.abs(z - at) > 1.5) { at = z; K.setTarget('B'); } if (!warned && P.x > 398 && z - P.z < 130 && P.speed > 7) { warned = 1; tip(R.slow, 4200, 'warn'); } } let at = 0;

  // drone views: from, to, field of view. On a tall screen the camera goes further away
  const view = {
    A: () => (tall() ? [S.viewTall.from, S.viewTall.to, S.viewTall.fov] : [S.view.from, S.view.to, 52]),
    B: () => V([448, 58, -40], [398, 0, -190], 54),
    C: () => V([434, 30, -308], [402, 0, -234], 54, 1.12),
    D: () => V([150, 46, -60], [0, 10, -62], 54, 1.1),
  };
  const spots = { // where the three answers of each question stand
    A: [S.garden, S.jobs, S.fun], B: [[330, 10, -500], [-70, 50, -60], [-430, 30, -190]],
    get C() { const b = W.traffic.cars.find(c => c.bus && c.rush && c.z < -150) || { x: 405, z: -240 }; return [[406, 2, b.z + 34], [b.x, 5, b.z], [413, 1, b.z - 22]]; }, // around the bus
    D: [[-8, 26, -84], [330, 10, -500], [72, 3, -61]],
  };

  const go = (mode, load, bus) => { Q.load = load; Q.buses = bus; Q.start(mode); }; // set first: start() fills the road at once
  const morning = async () => { await W.setSun('am'); go('am', 1, false); tt = -1e9; };
  const behind = () => { const t = tail(); Q.clear(EX - 3, t.z - 48, 38); P.place(EX - 1.65, t.z - 10.5, 0); };
  const downtown = () => { for (let z = -122; z < 14; z += 8) Q.clear(CITY[0], z, 5); P.place(...CITY); };

  // ---- what the student does before each question ----
  const act = {
    async tags(t) { // two hidden prices
      K.ask(t.act); const at = [S.garden, [-70, 60, -60]]; await reveal(t.tags.map(([n, v], i) => ({ at: at[i], b: el('button', { className: 'hid', textContent: `${n}: ?` }), open: `${n} ${v}` }))); await wait(1500); chips(t.tags);
    },
    async clock(t) { // the sun and the full side of the road follow the finger
      K.ask(t.act); const c = el('b', { className: 'time', textContent: '07:30' }), r = el('input', { type: 'range', min: 0, max: 100, step: 1, value: 0 }); r.setAttribute('aria-label', t.act); extra.replaceChildren(c, el('div', { className: 'clock' }, el('span', { textContent: t.am }), r, el('span', { textContent: t.pm })));
      let mode = 'am', since = 0; const set = () => { const v = +r.value; c.textContent = hm(Math.round((450 + v * 5.7) / 10) * 10); r.setAttribute('aria-valuetext', c.textContent); W.setDay(v / 100); const m = v < 30 ? 'am' : v < 70 ? 'off' : 'pm'; if (m !== mode) { mode = m; go(m, 1, false); sound.tap(); } since = v > 93 ? since || performance.now() : 0; }; r.oninput = set; r.focus({ preventScroll: true });
      await new Promise(done => { const i = setInterval(() => { if (since && performance.now() - since > 1300) { clearInterval(i); done(); } }, 100); }); r.disabled = true; r.value = 100; set();
    },
    async bus(t) { // forty cars become one bus, the number of travellers stays
      K.ask(t.act); const [cars] = chips([[t.count[0], 40], [t.count[1], 40]]); await press(K.askBtn(t.actBtn[0])); K.noBtn(); const ms = 5200, t0 = performance.now(); let over = false; const go = () => { if (over) return; const n = Math.max(1, 40 - Math.floor((performance.now() - t0) / ms * 41)); if (+cars.textContent !== n) { cars.textContent = n; if (n % 5 === 0) sound.tap(); } requestAnimationFrame(go); }; go();
      await Q.swap(EX - 3.2, tail().z + 60, 40, ms); over = true; chips(t.count.map((n, i) => [`${n}: 40, ${t.now}`, i ? 40 : 0])); await wait(1200);
    },
    async air(t) { // three readings
      await K.holdBtn(t); const at = [[72, 4, -61], [-8, 26, -84], [330, 10, -500]], items = t.air.map(([n, v], i) => ({ at: at[i], b: el('button', { className: 'tag' + (i < 2 ? ' dn' : ''), textContent: `${n}: ${v}`, tabIndex: -1 }) })); const re = K.labels(items); for (const q of items) q.b.style.opacity = 0; for (const q of items) { q.b.style.opacity = 1; sound.tap(); await wait(850); } await wait(1100); removeEventListener('resize', re); chips(t.air.map((a, i) => [...a, i < 2 ? 'bad' : 'good']));
    },
  };

  // ---- one stop: arrive, drone, question, notebook ----
  const above = k => k === 'B' && cam.flyTo([P.x + 3, 10, P.z - 12], [EX - 5, tall() ? -9 : -3, P.z + 34], 1500, tall() ? 62 : 54); // the queue ahead, seen from above the car
  function smog(v, ms = 1500) { const a = W.smog, t0 = performance.now(), go = () => { const k = Math.min(1, (performance.now() - t0) / ms); W.smog = a + (v - a) * k; if (k < 1) requestAnimationFrame(go); }; go(); }

  const bars = v => { const w = 164, h = 78, b = w / v.length; return `<svg viewBox="-14 -20 ${w + 38} ${h + 41}" aria-hidden="true"><path d="M0 0V${h}H${w}" fill="none" stroke="currentColor" stroke-width="1.6"/>${v.map((n, i) => `<rect x="${(i * b + 1.4).toFixed(1)}" y="${(h - n * .72).toFixed(1)}" width="${(b - 2.4).toFixed(1)}" height="${(n * .72).toFixed(1)}" rx="1"/>`).join('')}${R.graphX.map((t, i) => (i % 2 ? '' : `<text x="${((i * 2 + .5) * b).toFixed(1)}" y="${h + 16}">${t}</text>`)).join('')}<text x="12" y="-7">${R.graphAxes[0]}</text><text x="${w + 6}" y="${h + 16}">${R.graphAxes[1]}</text></svg>`; };
  async function graph() {
    const { p, f, ft, end } = board(R.graphTitle, R.graphSub, 'wide'), o = el('div', { className: 'graphs' }); p.append(o, f, ft); let tries = G.miss.follow === undefined ? 0 : 1; if (!tries) f.textContent = ''; const good = R.graphs.findIndex(g => g[1]);
    const pts = await new Promise(r => { const bs = R.graphs.map(([v, ok, why], i) => { const b = el('button'); b.innerHTML = bars(v); b.setAttribute('aria-label', `גרף ${i + 1}. הרבה מכוניות בשעות: ${v.map((n, j) => (n >= 90 ? j + 6 : 0)).filter(Boolean).join(', ')}`); if (G.miss.follow === i) { b.className = 'no'; b.disabled = true; f.textContent = why; } b.onclick = () => { tries++; K.sfx(ok); b.className = ok ? 'ok' : 'no'; b.disabled = true; if (ok || tries > 1) { bs.forEach((q, j) => { q.disabled = true; if (j === good) q.className = 'ok'; }); f.textContent = R.graphWhy; r(ok ? X.graph[tries - 1] : X.graph[2]); } else { f.textContent = why; G.miss.follow = i; K.save(); f.scrollIntoView({ block: 'nearest' }); } }; o.append(b); return b; }); }); await end(); return pts;
  }
  // ---- the chosen actions rise in the city; five years later the road shows what they did ----
  const SITE = { office: () => V([474, 74, -300], [368, 10, -392], 50), bus: () => V([446, 30, -470], [402, 0, -392], 54), lane: () => V([446, 30, -470], [402, 0, -392], 54), garage: () => V([-96, 46, 62], [-34, 6, -2], 54, 1.15) }, OVER = load => (load < .4 ? V([442, 44, -506], [394, -12, -392], 54, 1) : V([436, 40, -330], [398, -14, -240], 54, 1)); // a road that is open again, or the jam that is still there
  async function build(pair, quick) {
    const on = pair.split('+'), load = R.results[pair][1]; for (const k in MESH) { MESH[k].visible = !!quick && on.includes(k); MESH[k].position.y = 0; } W.city.plotMesh.B.visible = true; const after = () => { go('am', load, on.includes('bus')); W.smog = .85 * (.35 + .65 * load); };
    if (quick) { after(); await cam.flyTo(...fly(OVER(load), 10)); return; } K.hud(false); go('am', 1, false);
    for (const k of on) { const m = MESH[k], h = W.city.changes.at[k === 'bus' ? 'busLane' : k][2]; await cam.flyTo(...fly(SITE[k](), 2000)); m.visible = true; if (k === 'garage') W.city.plotMesh.B.visible = false; const ms = h ? 2600 : 700, t0 = performance.now(), [x, , ] = W.city.changes.at[k === 'bus' ? 'busLane' : k], z = W.city.changes.at[k === 'bus' ? 'busLane' : k][1]; h ? sound.rumble(ms / 1000) : sound.tap(); for (;;) { const e = Math.min(1, (performance.now() - t0) / ms); m.position.y = -(h || .12) * (1 - ease(e)); if (h && Math.random() < .7) W.dust.emit(x + (Math.random() - .5) * 60, 1, z + (Math.random() - .5) * 80, 0, 2.5, 0, 5, 18, 3, .45); if (e >= 1) break; await wait(33); } m.position.y = 0; await wait(900); }
    await fade('07:38', null, R.later, async () => { after(); await cam.flyTo(...fly(OVER(load), 10)); await wait(500); });
    const o = OVER(load); await result(pair, () => { cam.flyTo([o[0][0] - 6, o[0][1] - 10, o[0][2] + 22], [o[1][0], o[1][1], o[1][2] + 22], 9000, o[2]); });
  }

  // ---- the whole mission ----
  async function run() {
    K.stop(); K.hud(false); const n = K.done(), first = !n;
    if (G.stage === 'survey') {
      await fade('07:38', null, R.place, async () => { await morning(); if (first) P.place(...S.start); else if (n === 1) P.place(S.stop[0], S.stop[1], Math.PI / 2); else if (n === 2) behind(); else downtown(); if (first) await cam.flyTo([P.x + 7, 1.8, P.z + 3.6], [P.x - 2, tall() ? 1.5 : innerHeight < 480 ? -.4 : .9, P.z - 1.4], 10, tall() ? 66 : 48); else await cam.behind(10); });
      if (first) { await call('maya', R.passenger, R.intro.map(K.fill)); await cam.behind(1300); }
      for (const [i, k] of KS.entries()) { if (G.pts[k] !== null) continue;
        if (k === 'C') { if (n < 2) await fade('17:00', null, R.toAm, async () => { await morning(); behind(); await cam.flyTo(...fly(view.B(), 10)); }); }
        else { if (k === 'D' && n < 3) await fade('07:52', '08:41', R.jump, async () => { go('am', 1, false); W.smog = .5; downtown(); await cam.behind(10); }); else if (k === 'B' && n < 1) await cam.behind(1500); K.setTarget(k); await K.leg(!i); await arrive(k, above); }
        await look(k, { view, act, spots: q => spots[q], open: q => q === 'D' && smog(.85, 2200) }); }
      G.stage = 'follow'; K.save();
    } else await fade('08:41', null, R.stops.D.name, async () => { await morning(); W.smog = .85; downtown(); if (/end|open/.test(G.stage)) await build(R.best, true); else await cam.flyTo(...fly(view.D(), 10)); });
    await ending('mayor', { graph, build, built: () => K.zone({ x0: 331, z0: -441, x1: 398, z1: -344, use: 'cbd' }), /* the second business district is on the map from now on */ last: () => { cam.flyTo(...fly(view.D(), 4200)); }, leave: downtown });
  }
  return { stages: ['follow', 'why', 'site'], risk,
    keys: KS, order: true, unseen: k => k === 'C' && G.pts.B === null, /* same place as B */ stop, here, path, tick, run, notes: () => note(null), name: k => R.stops[k].at || R.stops[k].name, short: k => R.stops[k].name, goal: k => R.stops[k].goal, photo: () => [[442, 46, -506], [388, 0, -384], 50, [384, -400, 230]] };
}
