// What every mission with stops, a notebook, a chain and a choice of two actions shares. R = its texts, X = its points.
import { $, show, wait, el, call, press, arrival, stepName, face, tip, fileBoxes, pickCare } from './ui.js?v=c75fd63';
import { tall } from './camera.js?v=c75fd63';
import { voice, speaker } from './voice.js?v=c75fd63';
import { tell } from './access.js?v=c75fd63';
export const KS = ['A', 'B', 'C', 'D'];
export const hm = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.round(m % 60)).padStart(2, '0')}`;
const mins = t => { const [h, m] = t.split(':'); return h * 60 + +m; };
export const fly = ([p, l, f], ms) => [p, l, ms, f];
// drone views: from, to, field of view. On a tall screen the camera goes further away
export const V = (from, to, fov = 50, far = 1.2) => { const f = tall() ? far : 1; return [[to[0] + (from[0] - to[0]) * f, from[1] * f, to[2] + (from[2] - to[2]) * f], to, tall() ? 64 : fov]; };

export function tools(K, R, X) {
  const { P, laws, G, sound } = K;
  const extra = el('div', { className: 'ex' }); $('#ask .say1').after(extra);
  // the rest of a line of points, from the place on it that is nearest to the car
  const cut = l => { let b = null; for (let i = 1; i < l.length; i++) { const [ax, az] = l[i - 1], dx = l[i][0] - ax, dz = l[i][1] - az, u = Math.max(0, Math.min(1, ((P.x - ax) * dx + (P.z - az) * dz) / (dx * dx + dz * dz || 1))), x = ax + dx * u, z = az + dz * u, d = Math.hypot(P.x - x, P.z - z); if (!b || d < b.d - .3) b = { d, i, x, z }; } return [[b.x, b.z], ...l.slice(b.i)].filter((p, i, a) => !i || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > .5); };
  // ---- black screen with a running clock; `mid` changes the scene behind it ----
  async function fade(a, b, text, mid) {
    const f = show($('#fade')), c = f.firstElementChild; c.textContent = a; f.lastElementChild.textContent = text; void f.offsetWidth; f.classList.add('on'); await wait(450); const t0 = performance.now(); await mid(); await wait(60);
    if (b) { const m0 = mins(a), m1 = mins(b); await new Promise(r => { const go = () => { const k = Math.min(1, (performance.now() - t1) / 2600), t1e = k * k * (3 - 2 * k); c.textContent = hm(m0 + (m1 - m0) * t1e); k < 1 ? requestAnimationFrame(go) : r(); }, t1 = performance.now(); go(); }); await wait(700); } else await wait(Math.max(200, Math.max(1300, 900 + text.length * 55) - performance.now() + t0)); // long enough to read
    f.classList.remove('on'); await wait(450); show(f, false);
  }
  // ---- the notebook: who said what, and one line from every stop ----
  async function note(k) {
    const p = show($('#note')), l = el('ul', { className: 'nl' }), kids = [el('h2', { textContent: k ? R.noteTitle : R.notes })];
    if (k) { const w = R.stops[k], q = el('div', { className: 'q' }); q.innerHTML = face(w.who[2]); q.append(el('div', {}, el('b', { textContent: `${w.who[0]}, ${w.who[1]}` }), el('p', { textContent: w.says })), speaker()); kids.push(q); voice.say(w.who[2], w.says); }
    for (const i of KS) if (G.pts[i] !== null) l.append(el('li', { className: i === k ? 'new' : '' }, el('b', { textContent: R.stops[i].name }), el('span', { textContent: R.stops[i].note })));
    const go = el('button', { className: 'go', textContent: !k || R.drives.includes(k) ? R.back : R.next }); p.replaceChildren(...kids, l, el('div', { className: 'ft' }, go, el('span', { textContent: R.noteSub.replace('{n}', K.done()) }))); p.querySelector('.new')?.scrollIntoView({ block: 'center' }); await press(go); voice.hush(); show(p, false);
  }

  const chips = l => { tell(l.map(([n, v]) => `${n} ${v}`).join(', ')); extra.replaceChildren(...l.map(([n, v, c = '']) => el('span', { className: 'chip ' + c }, n + ' ', el('b', { textContent: v })))); return [...extra.querySelectorAll('b')]; };

  async function arrive(k, before) { K.stop(); const bonus = laws.arrive(); sound.good(); if (bonus) tip(bonus, 2600, 'ok'); else tip.off(); for (let i = 0; i < 16 && Math.abs(P.speed) > .6; i++) await wait(80); await wait(bonus ? 900 : 250); K.setTarget(null); K.hud(false); if (before) await before(k); await arrival(R.stops[k], R.arrived.replace('{plot}', R.stops[k].at || R.stops[k].name), R.clueFor); }

  // ---- boards ----
  const board = (title, sub, cls = '') => { const p = show($('#board')); p.className = 'panel ' + cls; p.scrollTop = 0; const s = el('p', { textContent: sub }), f = el('p', { className: 'fb' }), ft = el('div', { className: 'ft' }); f.setAttribute('role', 'status'); p.replaceChildren(el('h2', { textContent: title }), s); return { p, s, f, ft, end: async () => { const go = el('button', { className: 'go', textContent: R.next }); ft.append(go); p.scrollTop = p.scrollHeight; await press(go); show(p, false); } }; };
  async function chain() { // the cards move into the chain one by one
    const { p, f, ft, end } = board(R.chainTitle, R.chainSub), l = el('ol', { className: 'chain' }), o = el('div', { className: 'opts' }); p.append(l, o, f, ft); let n = 0, bad = G.miss.why || 0; const tried = new Set();
    await new Promise(r => { for (const i of [3, 1, 4, 0, 2]) { const b = el('button', { textContent: R.chain[i] }); b.onclick = () => { if (i === n) { K.sfx(1); f.textContent = ''; b.remove(); l.append(el('li', { textContent: R.chain[i] })); n++; tried.clear(); for (const q of o.children) q.className = ''; if (n === R.chain.length) r(); } else { K.sfx(0); b.className = ''; void b.offsetWidth; b.className = 'no'; f.textContent = R.chainWrong[i]; f.scrollIntoView({ block: 'nearest' }); if (!tried.has(i)) { tried.add(i); G.miss.why = ++bad; K.save(); } } }; o.append(b); } }); f.textContent = R.chainDone; await end(); return X.chain[Math.min(bad, X.chain.length - 1)];
  }
  function decide(old) {
    const { p, f, ft } = board(R.decideTitle, old ? R.decideSub2 : R.decideSub, 'wide'), n = el('ul', { className: 'nl sm' }), o = el('div', { className: 'opts' }), go = el('button', { className: 'go', textContent: R.confirm, disabled: true }); for (const k of KS) n.append(el('li', {}, el('span', { textContent: R.stops[k].note })));
    let sel = []; const key = () => [...sel].sort().join('+'), bs = {}; for (const [k, [t, price]] of Object.entries(R.options)) { const b = bs[k] = el('button', {}, t, el('small', { textContent: price })); if (old && old.split('+').includes(k)) b.append(el('u', { textContent: R.tried })); b.setAttribute('aria-pressed', false); b.onclick = () => { sel = sel.includes(k) ? sel.filter(q => q !== k) : [...sel, k].slice(-2); for (const q in bs) bs[q].setAttribute('aria-pressed', sel.includes(q)); const same = old && key() === old; f.textContent = same ? R.same : ''; go.disabled = sel.length !== 2 || same; sound.tap(); }; o.append(b); }
    ft.append(go); p.append(n, o, f, ft); return new Promise(r => { go.onclick = () => { show(p, false); r(key()); }; });
  }

  // ---- one stop from the drone: something to do, a question, the notebook. m = { view, act, spots(k), open(k) } of the mission ----
  async function look(k, m) {
    const t = R.stops[k]; K.setTarget(null); K.hud(false); K.noBtn(); extra.replaceChildren(); $('#labels').replaceChildren(); stepName(t, 1); K.ask(t.goal); show($('#drone')); $('#wind').style.visibility = 'hidden'; sound.drone?.(true); K.shift(1); m.open?.(k);
    await K.cam.flyTo(...fly(m.view[k](), 2300)); await K.next(); await m.act[t.kind](t); const at = m.spots(k);
    const pts = await K.question({ ...t, labels: t.labels.map(([n, ok], i) => [n, ...at[i], ok]) }, null, k); G.pts[k] = pts; if (pts === X.survey[0]) K.concept(t.concept); K.save(); m.done?.(k); if (t.kind === 'jobs') extra.replaceChildren(); stepName(t, 3); K.ask(t.why); const w = K.askBtn(R.write); K.relabel(); await press(w); K.noBtn(); sound.tap(); show($('#drone'), false); extra.replaceChildren(); $('#labels').replaceChildren(); fileBoxes(K.done(), true); await note(k); sound.drone?.(false); K.shift(0);
  }
  // a line with a handle: when it was drawn to its end, a button leads on
  const slid = since => new Promise(done => { const i = setInterval(() => { if (since() && performance.now() - since() > 350) { clearInterval(i); K.next().then(done); } }, 100); });
  // one of the chosen actions stands in the scene: its name stays until the student presses
  async function shown(k) { $('#ask b').textContent = R.chosen; $('#labels').replaceChildren(); extra.replaceChildren(); K.noBtn(); $('#wind').style.visibility = 'hidden'; K.ask(R.options[k][0]); show($('#drone')); await K.next(); show($('#drone'), false); }
  // hidden signs that open one after another; resolves when all of them are open
  async function reveal(items) { $('#ask').focus({ preventScroll: true }); let left = items.length; const re = K.labels(items); addEventListener('resize', re); await new Promise(r => { for (const q of items) q.b.onclick = () => { q.b.onclick = null; q.b.className = q.open.length > 24 ? 'tag long' : 'tag'; q.b.textContent = q.open; tell(q.open); sound.tap(); re(); if (!--left) r(); }; }); removeEventListener('resize', re); }

  // ---- the end that both missions share: graph, chain, choice of two actions, a second try, the promise ----
  const half = p => R.best.split('+').some(q => p.split('+').includes(q)); // one of the two is right
  const risk = p => (p === 'follow' ? (G.miss.follow === undefined ? 0 : X.graph[0] - X.graph[1]) : p === 'why' ? X.chain[0] - X.chain[Math.min(G.miss.why || 0, X.chain.length - 1)] : X.site.first - (G.second ? (G.second === R.best ? X.site.second : half(G.second) ? X.site.part : 0) : G.first && G.first !== R.best ? X.site.second : X.site.first));
  async function result(pair, after) { // the paper of five years later, with two bars
    const [v, , head, line] = R.results[pair], top = R.scale || Math.max(R.before, v), n = $('#res'); n.replaceChildren(el('small', { textContent: R.later }), el('strong', { textContent: head }), el('span', { textContent: line })); for (const [t, q, c] of [[R.was.replace('{a}', R.before), R.before, ''], [R.minutes.replace('{b}', v), v, 'now']]) { const b = el('i', { className: c }); b.style.setProperty('--w', q / top); n.append(el('div', {}, el('b', { textContent: t }), b)); } n.append(el('u', { className: 'nx', textContent: R.next })); show(n); K.shift(1); K.sfx(pair === R.best); after?.(); await wait(700); await press(n); show(n, false); K.shift(0);
  }
  // m = { graph(), build(pair), built(), last() }: what differs between the missions
  async function ending(who, m) {
    const say = (t, ring = 1) => { if (ring) sound.ring(); return call(who, R.planner, t.map(K.fill)); }; K.stop(); K.hud(false); K.setTarget(null); laws.on = false;
    if (G.stage === 'follow') { G.pts.follow = await m.graph(); G.stage = 'why'; K.save(); }
    if (G.stage === 'why') { G.pts.why = await chain(); G.stage = 'site'; K.save(); }
    if (G.stage === 'site') { // every choice is kept at once: after a reload the game goes on from it
      if (!G.first) { await say(R.decideCall); G.first = await decide(null); K.save(); if (G.first !== R.best) await m.build(G.first); }
      if (G.first === R.best) { if (!m.balance) K.concept(R.extra); } else {
        if (!G.second) { await say(R.wrongCall[half(G.first) ? 'one' : 'none']); G.second = await decide(G.first); G.outcome = G.second === R.best ? 'second' : 'moved'; K.save(); if (G.outcome === 'moved') await m.build(G.second); }
        if (G.outcome === 'moved') await say(R.fixCall); }
      await m.build(R.best); G.pts.site = X.site[G.outcome === 'moved' && half(G.second) ? 'part' : G.outcome]; G.stage = 'end'; K.save(); }
    m.built(); if (G.stage !== 'open') { await say([R.outro[0]]); if (m.balance && await m.balance()) { K.concept(R.extra); K.save(); } m.last(); await say([R.outro[1]], 0); G.care = await pickCare(() => sound.tap(), R.care); G.stage = 'open'; K.save(); } else m.last(); await K.open(); await say(R.bye, 0); G.stage = 'done'; K.save(); await m.leave(); await K.finish();
  }

  return { extra, cut, fade, note, chips, arrive, board, look, reveal, slid, shown, risk, result, ending };
}
