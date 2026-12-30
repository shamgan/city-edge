// The fifth game: a shift at the city's hotline. Short calls about concepts of all four missions, and three drives without a route:
// the student reads the land-use map, finds a fitting area and stops there. (K = what main.js lends to missions)
import { $, show, wait, el, call, press, tip, goal, face } from './ui.js?v=6410fc2';
import { voice, speaker } from './voice.js?v=6410fc2';
import { TEXT, MAX } from './content.js?v=6410fc2';
import { ACC } from './content-access.js?v=6410fc2';
import { SKY, NAV } from './content-extra.js?v=6410fc2';
import { FINAL as R, FINAL_MAX as X } from './content-final.js?v=6410fc2';
const mix = l => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [l[i], l[k]] = [l[k], l[i]]; } return l; };

export function final(K) {
  const { G, sound, laws, P, cam } = K;
  if (!G.more?.steps) { // two calls from every mission and three drives, in a new order every time: c c d c c d c c d c c
    const by = [1, 2, 3, 4].map(m => mix(Object.keys(R.calls).filter(k => R.calls[k].m === m)).slice(0, 2)), c = [...mix(by.map(l => l[0])), ...mix(by.map(l => l[1]))], d = mix(Object.keys(R.rides)).slice(0, 3);
    G.more = { steps: [c[0], c[1], d[0], c[2], c[3], d[1], c[4], c[5], d[2], c[6], c[7]], n: 0, got: {}, bad: {} };
  }
  const S = G.more, isRide = k => k in R.rides, worth = k => (isRide(k) ? X.ride : X.call), sum = f => S.steps.filter(k => k in S.got && f(k)).reduce((a, k) => a + S.got[k], 0);
  const gone = f => S.steps.filter(f).reduce((a, k) => { const w = worth(k), b = S.bad[k] || 0; return a + (k in S.got ? w[0] - S.got[k] : w[0] - w[Math.min(b, 2)]); }, 0);

  // one page: who calls, what they say, and below it whatever this step needs
  function page(q, title, sub) {
    const p = show($('#board')); p.className = 'panel'; p.scrollTop = 0; const who = el('div', { className: 'q' }), f = el('p', { className: 'fb' }), ft = el('div', { className: 'ft' }); who.innerHTML = face(q.who[2]); who.append(el('div', {}, el('b', { textContent: `${q.who[0]}, ${q.who[1]}` }), el('p', { textContent: q.says })), speaker()); f.setAttribute('role', 'status');
    p.replaceChildren(el('h2', { textContent: title }), el('p', { textContent: sub }), who, f, ft); voice.say(q.who[2], q.says); return { p, who, f, ft, end: async t => { const go = el('button', { className: 'go', textContent: t }); ft.replaceChildren(go); p.scrollTop = p.scrollHeight; await press(go); voice.hush(); show(p, false); } };
  }
  const count = () => R.count.replace('{n}', S.n + 1);

  async function concept(k) {
    const q = R.calls[k], w = page(q, count(), R.what), o = el('div', { className: 'opts' }); w.f.before(o); let bad = S.bad[k] || 0; if (bad) w.f.textContent = q.hint;
    await new Promise(r => { for (const c of mix([q.right, ...q.not])) { const b = el('button', { textContent: c }); b.onclick = () => { const ok = c === q.right; K.sfx(ok); b.className = ok ? 'ok' : 'no'; b.disabled = true; if (!ok) S.bad[k] = ++bad; if (ok || bad > 1) { for (const e of o.children) { e.disabled = true; if (e.textContent === q.right) e.className = 'ok'; } S.got[k] = X.call[ok ? bad : 2]; if (ok && !bad) K.concept(c); r(); } else { w.f.textContent = q.hint; w.f.scrollIntoView({ block: 'nearest' }); } K.save(); }; o.append(b); } });
    w.f.textContent = q.why; await w.end(S.n < S.steps.length - 1 ? R.next : R.end);
  }

  const here = $('#here'); let looking = false;
  async function ride(k, first) {
    const q = R.rides[k], n = S.steps.slice(0, S.n).filter(isRide).length, air = ['sun', 'rain', 'eve'][n]; K.sky(air); let told = air === 'sun'; /* the shift goes on into the rain and then into the evening */ { const w = page(q, count(), R.rideTitle); w.f.textContent = K.duo() ? NAV.ride : R.rideSub; await w.end(R.ride); }
    for (;;) {
      K.leg(first); first = false; looking = true; if (!told) { told = true; setTimeout(() => { if (looking) tip(SKY[air], 5200); }, 900); } show(here).textContent = R.here;
      const use = await new Promise(r => { here.onclick = () => { if (K.trouble()) { tip(TEXT.over.first, 2600, 'warn'); return; } if (Math.abs(P.speed) > 1.6) { tip(R.stop, 2600, 'warn'); return; } const u = K.use(); if (!u) { tip(R.none, 2600, 'warn'); return; } r(u); }; K.hop(async () => { if (K.input.freeze) return; K.stop(); r(await pickUse()); }, ACC.pick); });
      K.hop(null); looking = false; show(here, false); K.stop(); const ok = use === q.use, bonus = ok && laws.arrive(); K.sfx(ok); if (bonus) tip(bonus, 2600, 'ok'); await wait(bonus ? 900 : 250); K.hud(false); const bad = S.bad[k] || 0;
      const w = page({ who: q.who, says: ok ? q.thanks : `${R.isHere.replace('{use}', TEXT.uses[use][0])} ${bad ? q.last : q.hint}` }, ok ? R.right : R.wrong, count()); if (ok) { S.got[k] = X.ride[Math.min(bad, 2)]; w.f.textContent = q.why; } else S.bad[k] = bad + 1; K.save();
      await w.end(ok ? R.next : R.back); if (ok) return;
    }
  }

  // without driving: the land use is chosen from a list, with the same question and the same points
  async function pickUse() { const p = show($('#board')), o = el('div', { className: 'opts' }); p.className = 'panel'; p.scrollTop = 0; p.replaceChildren(el('h2', { textContent: ACC.pickTitle }), el('p', { textContent: ACC.pickSub }), o); const u = await new Promise(r => { for (const [k, [n]] of Object.entries(TEXT.uses)) { const b = el('button', { textContent: n }); b.onclick = () => r(k); o.append(b); } o.firstChild.focus({ preventScroll: true }); }); show(p, false); return u; }

  async function review() {
    const miss = S.steps.filter(k => !isRide(k) && S.got[k] < X.call[0]), p = show($('#board')); p.className = 'panel'; p.scrollTop = 0; const go = el('button', { className: 'go', textContent: R.end });
    p.replaceChildren(el('h2', { textContent: miss.length ? R.reviewTitle : R.cleanTitle }), el('p', { textContent: miss.length ? R.reviewSub : R.cleanSub }), el('ul', { className: 'nl' }, ...miss.map(k => el('li', {}, el('b', { textContent: R.calls[k].right }), el('span', { textContent: R.calls[k].why })))), el('div', { className: 'ft' }, go)); await press(go); show(p, false);
  }

  async function run() {
    show($('#file'), false); K.stop(); K.hud(false); await cam.behind(10); { const f = $('#fade'); f.classList.remove('on'); await wait(450); show(f, false); } const say = (t, ring = 1) => { if (ring) sound.ring(); return call('dana', R.planner, t.map(K.fill)); };
    if (G.stage === 'survey') {
      if (!S.n && !Object.keys(S.bad).length) { await cam.flyTo([P.x + 7, 2, P.z - 5.5], [P.x - 1, 1, P.z], 2600, innerHeight > innerWidth ? 66 : 46); sound.ring(); await wait(600); await say(R.intro, 0); } else await say(R.again); await cam.behind(1300); let first = true;
      while (S.n < S.steps.length) { const k = S.steps[S.n]; sound.ring(); await wait(500); if (isRide(k)) { await ride(k, first); first = false; } else await concept(k); S.n++; K.save(); }
      laws.on = false; await say(R.outro); await review(); G.stage = 'open'; K.save();
    }
    laws.on = false; await K.open(); await say(R.bye, 0); G.stage = 'done'; await K.finish();
  }
  const rows = () => [[R.parts.calls, gone(k => !isRide(k)), 8 * X.call[0], 1], [R.parts.rides, gone(isRide), 3 * X.ride[0], 1]];
  return {
    keys: [], stages: [], order: true, risk: () => 0, run, rows, stop: () => [0, 0], short: () => '', name: () => '', goal: () => '', here: () => false, path: () => null, where: () => R.where.replace('{n}', S.n),
    tick: () => { if (looking) goal(R.task, K.duo() ? NAV.goal : R.taskSub); }, notes: async () => {}, free: () => show(here, false),
    // what the certificate needs: points for geography, the weakest part, the concepts of this shift, how many calls were solved at once
    sum: () => ({ geo: sum(() => true), weak: (() => { const l = [['survey', sum(k => !isRide(k)) / 40], ['site', sum(isRide) / 45], ['drive', laws.pts / MAX.drive]].sort((a, b) => a[1] - b[1]); return l[0][1] >= 1 ? 'full' : l[0][0]; })(), all: S.steps.filter(k => !isRide(k)).map(k => R.calls[k].right), right: S.steps.filter(k => S.got[k] === worth(k)[0]).length }),
    photo: () => [[-196, 88, 214], [-20, 18, -40], 46, [-60, 40, 260]],
  };
}
