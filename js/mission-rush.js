// Mission 2, "שעת שיא": drive Maya from the suburb to work, see how the morning jam is made, choose two remedies.
// All words are in content-rush.js. main.js hands over what it owns as K (see `kit` there).
import { RUSH as R, RUSH_MAX as X } from './content-rush.js?v=1b164cb';
import { $, show, wait, el, call, press, arrival, face, fileBoxes, pickCare, tip, route } from './ui.js?v=1b164cb';
import { ease, tall } from './camera.js?v=1b164cb';

const KS = ['A', 'B', 'C', 'D'], BEST = 'bus+office', EX = 410, CITY = [-73.2, -110, 0], HUB = [-70, 0];
const hm = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.round(m % 60)).padStart(2, '0')}`, mins = t => { const [h, m] = t.split(':'); return h * 60 + +m; };

export function rush(K) {
  const { W, P, cam, laws, G, sound } = K, S = W.city.suburb, C = W.city.changes, Q = W.traffic.rush, MESH = { bus: C.busLane, office: C.office, lane: C.lane, garage: C.garage };
  const extra = el('div', { className: 'ex' }); $('#ask p').after(extra);

  // ---- where things are ----
  let tl = null, tt = -1e9; const tail = () => { const n = performance.now(); if (n - tt > 200) { tt = n; tl = Q.tail(); } return tl; };
  const stop = k => (k === 'A' ? S.stop : k === 'D' ? HUB : [EX - 3.2, tail().z - 11]);
  const near = (k, r = 8.5) => { const s = stop(k); return Math.hypot(P.x - s[0], P.z - s[1]) < r; };
  // the jam is reached when the car stands behind it (or has slipped past its end)
  const here = k => (k === 'B' ? P.x > 398 && P.z > tail().z - 15.5 && (Math.abs(P.speed) < 4 || P.z > tail().z + 3) : near(k));
  const cut = l => { let b = null; for (let i = 1; i < l.length; i++) { const [ax, az] = l[i - 1], dx = l[i][0] - ax, dz = l[i][1] - az, u = Math.max(0, Math.min(1, ((P.x - ax) * dx + (P.z - az) * dz) / (dx * dx + dz * dz || 1))), x = ax + dx * u, z = az + dz * u, d = Math.hypot(P.x - x, P.z - z); if (!b || d < b.d - .3) b = { d, i, x, z }; } return [[b.x, b.z], ...l.slice(b.i)].filter((p, i, a) => !i || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > .5); };
  const path = k => { if (k === 'A') return cut([...S.path.slice(0, -1), [S.stop[0], S.path[S.path.length - 1][1]]]); if (k === 'D') return route(P.x, P.z, ...HUB); const s = stop(k); return P.x > 401 ? [[EX, P.z], [EX, s[1]]] : cut([...S.path, [EX, S.path[S.path.length - 1][1]], [EX, s[1]]]); };
  let warned = 0; function tick() { if (G.target !== 'B') return; const z = stop('B')[1]; if (Math.abs(z - at) > 1.5) { at = z; K.setTarget('B'); } if (!warned && P.x > 398 && z - P.z < 130 && P.speed > 7) { warned = 1; tip(R.slow, 4200, 'warn'); } } let at = 0;

  // drone views: from, to, field of view. On a tall screen the camera goes further away
  const V = (from, to, fov = 50, far = 1.2) => { const f = tall() ? far : 1; return [[to[0] + (from[0] - to[0]) * f, from[1] * f, to[2] + (from[2] - to[2]) * f], to, tall() ? 64 : fov]; };
  const view = {
    A: () => (tall() ? [S.viewTall.from, S.viewTall.to, S.viewTall.fov] : [S.view.from, S.view.to, 52]),
    B: () => V([448, 58, -40], [398, 0, -190], 54),
    C: () => V([434, 30, -308], [402, 0, -234], 54, 1.12),
    D: () => V([150, 46, -60], [0, 10, -62], 54, 1.1),
  };
  const spots = { // where the three answers of each question stand
    A: [S.garden, S.jobs, S.fun], B: [[330, 10, -500], [-70, 50, -60], [-430, 30, -190]],
    C: null, // around the bus
    D: [[-8, 26, -84], [330, 10, -500], [72, 3, -61]],
  };

  // ---- black screen with a running clock; `mid` changes the scene behind it ----
  async function fade(a, b, text, mid) {
    const f = show($('#fade')), c = f.firstElementChild; c.textContent = a; f.lastElementChild.textContent = text; void f.offsetWidth; f.classList.add('on'); await wait(450); const t0 = performance.now(); await mid(); await wait(60);
    if (b) { const m0 = mins(a), m1 = mins(b); await new Promise(r => { const go = () => { const k = Math.min(1, (performance.now() - t1) / 2600), t1e = k * k * (3 - 2 * k); c.textContent = hm(m0 + (m1 - m0) * t1e); k < 1 ? requestAnimationFrame(go) : r(); }, t1 = performance.now(); go(); }); await wait(700); } else await wait(Math.max(200, 1300 - performance.now() + t0));
    f.classList.remove('on'); await wait(450); show(f, false);
  }
  const go = (mode, load, bus) => { Q.load = load; Q.buses = bus; Q.start(mode); }; // set first: start() fills the road at once
  const morning = async () => { await W.setSun('am'); go('am', 1, false); tt = -1e9; };
  const behind = () => { const t = tail(); Q.clear(EX - 3, t.z - 48, 38); P.place(EX - 1.65, t.z - 10.5, 0); };
  const downtown = () => { for (let z = -122; z < 14; z += 8) Q.clear(CITY[0], z, 5); P.place(...CITY); };

  // ---- the notebook: who said what, and one line from every stop ----
  async function note(k) {
    const p = show($('#note')), l = el('ul', { className: 'nl' }), kids = [el('h2', { textContent: k ? R.noteTitle : R.notes })];
    if (k) { const w = R.stops[k], q = el('div', { className: 'q' }); q.innerHTML = face(w.who[2]); q.append(el('div', {}, el('b', { textContent: `${w.who[0]}, ${w.who[1]}` }), el('p', { textContent: w.says }))); kids.push(q); }
    for (const i of KS) if (G.pts[i] !== null) l.append(el('li', { className: i === k ? 'new' : '' }, el('b', { textContent: R.stops[i].name }), el('span', { textContent: R.stops[i].note })));
    const go = el('button', { className: 'go', textContent: k === 'A' || !k ? R.back : R.next }); p.replaceChildren(...kids, l, el('div', { className: 'ft' }, go, el('span', { textContent: R.noteSub.replace('{n}', K.done()) }))); p.querySelector('.new')?.scrollIntoView({ block: 'center' }); await press(go); show(p, false);
  }

  // ---- what the student does before each question ----
  const chips = l => { extra.replaceChildren(...l.map(([n, v, c = '']) => el('span', { className: 'chip ' + c }, n + ' ', el('b', { textContent: v })))); return [...extra.querySelectorAll('b')]; };
  const act = {
    async tags(t) { // two hidden prices
      K.ask(t.act); let left = 2; const at = [S.garden, [-70, 60, -60]], items = t.tags.map(([n, v], i) => ({ at: at[i], b: el('button', { className: 'hid', textContent: `${n}: ?` }), v, n })); let re = K.labels(items); addEventListener('resize', re);
      await new Promise(r => { for (const q of items) q.b.onclick = () => { q.b.onclick = null; q.b.className = 'tag'; q.b.textContent = `${q.n} ${q.v}`; sound.tap(); re(); if (!--left) r(); }; }); removeEventListener('resize', re); await wait(1500); chips(t.tags);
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
  async function arrive(k) { K.stop(); const bonus = laws.arrive(); sound.good(); if (bonus) tip(bonus, 2600, 'ok'); else tip.off(); for (let i = 0; i < 16 && Math.abs(P.speed) > .6; i++) await wait(80); await wait(bonus ? 900 : 250); K.setTarget(null); K.hud(false); if (k === 'B') await cam.flyTo([P.x + 3, 10, P.z - 12], [EX - 5, tall() ? -9 : -3, P.z + 34], 1500, tall() ? 62 : 54); /* the queue ahead, seen from above the car */ await arrival(R.stops[k], R.arrived.replace('{plot}', R.stops[k].at || R.stops[k].name)); }
  async function look(k) {
    const t = R.stops[k], b = $('#ask b'); K.setTarget(null); K.hud(false); K.noBtn(); extra.replaceChildren(); $('#labels').replaceChildren(); b.textContent = t.name; K.ask(t.goal); show($('#drone')); $('#wind').style.visibility = 'hidden'; sound.drone?.(true); K.shift(1); if (k === 'D') smog(.85, 2200);
    await cam.flyTo(...(() => { const [p, l, f] = view[k](); return [p, l, 2300, f]; })()); await act[t.kind](t);
    if (k === 'C') { const b = W.traffic.cars.find(c => c.bus && c.rush && c.z < -150) || { x: 405, z: -240 }; spots.C = [[406, 2, b.z + 34], [b.x, 5, b.z], [413, 1, b.z - 22]]; }
    const pts = await K.question({ ...t, labels: t.labels.map(([n, ok], i) => [n, ...spots[k][i], ok]) }, null, k); G.pts[k] = pts; if (pts === X.survey[0]) K.concept(t.concept); K.save(); K.ask(t.why); const w = K.askBtn(R.write); K.relabel(); await press(w); K.noBtn(); sound.tap(); show($('#drone'), false); extra.replaceChildren(); $('#labels').replaceChildren(); fileBoxes(K.done(), true); await note(k); sound.drone?.(false); K.shift(0);
  }
  function smog(v, ms = 1500) { const a = W.smog, t0 = performance.now(), go = () => { const k = Math.min(1, (performance.now() - t0) / ms); W.smog = a + (v - a) * k; if (k < 1) requestAnimationFrame(go); }; go(); }

  // ---- boards ----
  const board = (title, sub, cls = '') => { const p = show($('#board')); p.className = 'panel ' + cls; p.scrollTop = 0; const s = el('p', { textContent: sub }), f = el('p', { className: 'fb' }), ft = el('div', { className: 'ft' }); f.setAttribute('role', 'status'); p.replaceChildren(el('h2', { textContent: title }), s); return { p, s, f, ft, end: async () => { const go = el('button', { className: 'go', textContent: R.next }); ft.append(go); p.scrollTop = p.scrollHeight; await press(go); show(p, false); } }; };
  const bars = v => { const w = 164, h = 78, b = w / v.length; return `<svg viewBox="-14 -20 ${w + 38} ${h + 41}" aria-hidden="true"><path d="M0 0V${h}H${w}" fill="none" stroke="currentColor" stroke-width="1.6"/>${v.map((n, i) => `<rect x="${(i * b + 1.4).toFixed(1)}" y="${(h - n * .72).toFixed(1)}" width="${(b - 2.4).toFixed(1)}" height="${(n * .72).toFixed(1)}" rx="1"/>`).join('')}${R.graphX.map((t, i) => (i % 2 ? '' : `<text x="${((i * 2 + .5) * b).toFixed(1)}" y="${h + 16}">${t}</text>`)).join('')}<text x="12" y="-7">${R.graphAxes[0]}</text><text x="${w + 6}" y="${h + 16}">${R.graphAxes[1]}</text></svg>`; };
  async function graph() {
    const { p, f, ft, end } = board(R.graphTitle, R.graphSub, 'wide'), o = el('div', { className: 'graphs' }); p.append(o, f, ft); let tries = G.miss.follow === undefined ? 0 : 1; if (!tries) f.textContent = ''; const good = R.graphs.findIndex(g => g[1]);
    const pts = await new Promise(r => { const bs = R.graphs.map(([v, ok, why], i) => { const b = el('button'); b.innerHTML = bars(v); b.setAttribute('aria-label', `גרף ${i + 1}. הרבה מכוניות בשעות: ${v.map((n, j) => (n >= 90 ? j + 6 : 0)).filter(Boolean).join(', ')}`); if (G.miss.follow === i) { b.className = 'no'; b.disabled = true; f.textContent = why; } b.onclick = () => { tries++; K.sfx(ok); b.className = ok ? 'ok' : 'no'; b.disabled = true; if (ok || tries > 1) { bs.forEach((q, j) => { q.disabled = true; if (j === good) q.className = 'ok'; }); f.textContent = R.graphWhy; r(ok ? X.graph[tries - 1] : X.graph[2]); } else { f.textContent = why; G.miss.follow = i; K.save(); f.scrollIntoView({ block: 'nearest' }); } }; o.append(b); return b; }); }); await end(); return pts;
  }
  async function chain() { // the cards move into the chain one by one
    const { p, f, ft, end } = board(R.chainTitle, R.chainSub), l = el('ol', { className: 'chain' }), o = el('div', { className: 'opts' }); p.append(l, o, f, ft); let n = 0, bad = G.miss.why || 0; const tried = new Set();
    await new Promise(r => { for (const i of [3, 1, 4, 0, 2]) { const b = el('button', { textContent: R.chain[i] }); b.onclick = () => { if (i === n) { K.sfx(1); f.textContent = ''; b.remove(); l.append(el('li', { textContent: R.chain[i] })); n++; tried.clear(); for (const q of o.children) q.className = ''; if (n === R.chain.length) r(); } else { K.sfx(0); b.className = ''; void b.offsetWidth; b.className = 'no'; f.textContent = R.chainWrong[i]; f.scrollIntoView({ block: 'nearest' }); if (!tried.has(i)) { tried.add(i); G.miss.why = ++bad; K.save(); } } }; o.append(b); } }); f.textContent = R.chainDone; await end(); return X.chain[Math.min(bad, X.chain.length - 1)];
  }
  function decide(old) {
    const { p, f, ft } = board(R.decideTitle, old ? R.decideSub2 : R.decideSub, 'wide'), n = el('ul', { className: 'nl sm' }), o = el('div', { className: 'opts' }), go = el('button', { className: 'go', textContent: R.confirm, disabled: true }); for (const k of KS) n.append(el('li', {}, el('span', { textContent: R.stops[k].note })));
    let sel = []; const key = () => [...sel].sort().join('+'), bs = {}; for (const [k, [t, price]] of Object.entries(R.options)) { const b = bs[k] = el('button', {}, t, el('small', { textContent: price })); if (old && old.split('+').includes(k)) b.append(el('u', { textContent: R.tried })); b.setAttribute('aria-pressed', false); b.onclick = () => { sel = sel.includes(k) ? sel.filter(q => q !== k) : [...sel, k].slice(-2); for (const q in bs) bs[q].setAttribute('aria-pressed', sel.includes(q)); const same = old && key() === old; f.textContent = same ? R.same : ''; go.disabled = sel.length !== 2 || same; sound.tap(); }; o.append(b); }
    ft.append(go); p.append(n, o, f, ft); return new Promise(r => { go.onclick = () => { show(p, false); r(key()); }; });
  }

  // ---- the chosen actions rise in the city; five years later the road shows what they did ----
  const SITE = { office: () => V([474, 74, -300], [368, 10, -392], 50), bus: () => V([446, 30, -470], [402, 0, -392], 54), lane: () => V([446, 30, -470], [402, 0, -392], 54), garage: () => V([-96, 46, 62], [-34, 6, -2], 54, 1.15) }, OVER = load => (load < .4 ? V([442, 44, -506], [394, -12, -392], 54, 1) : V([436, 40, -330], [398, -14, -240], 54, 1)); // a road that is open again, or the jam that is still there
  async function build(pair, quick) {
    const on = pair.split('+'), [min, load, head, line] = R.results[pair]; for (const k in MESH) { MESH[k].visible = !!quick && on.includes(k); MESH[k].position.y = 0; } W.city.plotMesh.B.visible = true; const after = () => { go('am', load, on.includes('bus')); W.smog = .85 * (.35 + .65 * load); };
    if (quick) { after(); await cam.flyTo(...fly(OVER(load), 10)); return; } K.hud(false); go('am', 1, false);
    for (const k of on) { const m = MESH[k], h = W.city.changes.at[k === 'bus' ? 'busLane' : k][2]; await cam.flyTo(...fly(SITE[k](), 2000)); m.visible = true; if (k === 'garage') W.city.plotMesh.B.visible = false; const ms = h ? 2600 : 700, t0 = performance.now(), [x, , ] = W.city.changes.at[k === 'bus' ? 'busLane' : k], z = W.city.changes.at[k === 'bus' ? 'busLane' : k][1]; h ? sound.rumble(ms / 1000) : sound.tap(); for (;;) { const e = Math.min(1, (performance.now() - t0) / ms); m.position.y = -(h || .12) * (1 - ease(e)); if (h && Math.random() < .7) W.dust.emit(x + (Math.random() - .5) * 60, 1, z + (Math.random() - .5) * 80, 0, 2.5, 0, 5, 18, 3, .45); if (e >= 1) break; await wait(33); } m.position.y = 0; await wait(900); }
    await fade('07:38', null, R.later, async () => { after(); await cam.flyTo(...fly(OVER(load), 10)); await wait(500); });
    const n = $('#res'); n.replaceChildren(el('small', { textContent: R.later }), el('strong', { textContent: head }), el('span', { textContent: line })); for (const [t, v, c] of [[R.was.replace('{a}', R.before), R.before, ''], [R.minutes.replace('{b}', min), min, 'now']]) { const b = el('i', { className: c }); b.style.setProperty('--w', v / R.before); n.append(el('div', {}, el('b', { textContent: t }), b)); } show(n); K.shift(1); K.sfx(pair === BEST); const o = OVER(load); cam.flyTo([o[0][0] - 6, o[0][1] - 10, o[0][2] + 22], [o[1][0], o[1][1], o[1][2] + 22], 9000, o[2]); await wait(700); await press(n); show(n, false); K.shift(0);
  }
  const fly = ([p, l, f], ms) => [p, l, ms, f];

  // ---- the whole mission ----
  async function run() {
    const mayor = (t, ring = 1) => { if (ring) sound.ring(); return call('mayor', R.planner, t.map(K.fill)); };
    K.stop(); K.hud(false); const n = K.done(), first = !n;
    if (G.stage === 'survey') {
      await fade('07:38', null, R.place, async () => { await morning(); if (first) P.place(...S.start); else if (n === 1) P.place(S.stop[0], S.stop[1], Math.PI / 2); else if (n === 2) behind(); else downtown(); if (first) await cam.flyTo([P.x + 7, 1.8, P.z + 3.6], [P.x - 2, tall() ? 1.5 : innerHeight < 480 ? -.4 : .9, P.z - 1.4], 10, tall() ? 66 : 48); else await cam.behind(10); });
      if (first) { await call('maya', R.passenger, R.intro.map(K.fill)); await cam.behind(1300); }
      for (const [i, k] of KS.entries()) { if (G.pts[k] !== null) continue;
        if (k === 'C') { if (n < 2) await fade('17:00', null, R.toAm, async () => { await morning(); behind(); await cam.flyTo(...fly(view.B(), 10)); }); }
        else { if (k === 'D' && n < 3) await fade('07:52', '08:41', R.jump, async () => { go('am', 1, false); W.smog = .5; downtown(); await cam.behind(10); }); else if (k === 'B' && n < 1) await cam.behind(1500); K.setTarget(k); await K.leg(!i); await arrive(k); }
        await look(k); }
      G.stage = 'follow'; K.save();
    } else await fade('08:41', null, R.stops.D.name, async () => { await morning(); W.smog = .85; downtown(); if (G.stage === 'end') await build(BEST, true); else await cam.flyTo(...fly(view.D(), 10)); });
    K.stop(); K.hud(false); K.setTarget(null); laws.on = false;
    if (G.stage === 'follow') { G.pts.follow = await graph(); G.stage = 'why'; K.save(); }
    if (G.stage === 'why') { G.pts.why = await chain(); G.stage = 'site'; K.save(); }
    if (G.stage === 'site') { // every choice is kept at once: after a reload the game goes on from it
      if (!G.first) { await mayor(R.decideCall); G.first = await decide(null); K.save(); if (G.first !== BEST) await build(G.first); }
      if (G.first === BEST) K.concept('מע"ר משנה'); else {
        if (!G.second) { await mayor(R.wrongCall[/bus|office/.test(G.first) ? 'one' : 'none']); G.second = await decide(G.first); G.outcome = G.second === BEST ? 'second' : 'moved'; K.save(); if (G.outcome === 'moved') await build(G.second); }
        if (G.outcome === 'moved') await mayor(R.fixCall); }
      await build(BEST); G.pts.site = X.site[G.outcome === 'moved' && /bus|office/.test(G.second) ? 'part' : G.outcome]; G.stage = 'end'; K.save(); }
    K.zone({ x0: 331, z0: -441, x1: 398, z1: -344, use: 'cbd' }); // the second business district is on the map from now on
    await mayor([R.outro[0]]); cam.flyTo(...fly(view.D(), 4200)); await mayor([R.outro[1]], 0); G.care = await pickCare(() => sound.tap(), R.care); await mayor(R.bye, 0); G.stage = 'done'; K.save(); downtown(); await K.finish();
  }
  return { stages: ['follow', 'why', 'site'], risk: p => (p === 'follow' ? (G.miss.follow === undefined ? 0 : X.graph[0] - X.graph[1]) : p === 'why' ? X.chain[0] - X.chain[Math.min(G.miss.why || 0, X.chain.length - 1)] : X.site.first - (G.second ? (G.second === BEST ? X.site.second : /bus|office/.test(G.second) ? X.site.part : 0) : G.first && G.first !== BEST ? X.site.second : X.site.first)),
    keys: KS, order: true, unseen: k => k === 'C' && G.pts.B === null, /* same place as B */ stop, here, path, tick, run, notes: () => note(null), name: k => R.stops[k].at || R.stops[k].name, short: k => R.stops[k].name, goal: k => R.stops[k].goal, photo: () => [[442, 46, -506], [388, 0, -384], 50, [384, -400, 230]] };
}
