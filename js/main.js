// Game loop and the "factory" mission.
import * as T from '../vendor/three.module.min.js?v=6410fc2';
import { createWorld } from './world.js?v=6410fc2';
import { buildFactory } from './city.js?v=6410fc2';
import { stepWorld } from './step.js?v=6410fc2';
import { Rig, ease, tall } from './camera.js?v=6410fc2';
import { Laws } from './laws.js?v=6410fc2';
import { Sound } from './audio.js?v=6410fc2';
import { TEXT, MAX, textOf } from './content.js?v=6410fc2';
import { rush } from './mission-rush.js?v=6410fc2';
import { drawCert, weakest, faults } from './cert.js?v=6410fc2';
import * as mats from './materials.js?v=6410fc2';
import { kept } from './keep.js?v=6410fc2';
import { voice, speaker } from './voice.js?v=6410fc2';
import { openQuestion } from './open.js?v=6410fc2';
import { acc, settings, tell } from './access.js?v=6410fc2';
import { ACC } from './content-access.js?v=6410fc2';
import { lms } from './lms.js?v=6410fc2';
import { mail } from './mail.js?v=6410fc2';
import { trouble } from './trouble.js?v=6410fc2';
import { mates } from './mates.js?v=6410fc2';
import { radio } from './radio.js?v=6410fc2';
import { finds } from './finds.js?v=6410fc2';
import { weather } from './weather.js?v=6410fc2';
import { garage, outfit, news as opened } from './garage.js?v=6410fc2';
import { replay } from './replay.js?v=6410fc2';
import { DARE, CLIP, SKY, NAV, GARAGE } from './content-extra.js?v=6410fc2';
import { $, show, wait, input, bindInput, drawBase, route, minimap, bigMap, call, press, arrival, notebook, fileBoxes, chooseSite, pickReasons, pickFollow, pickCare, tip, goal, el, stepName, meet } from './ui.js?v=6410fc2';

const KEY = 'city-edge-2', U = TEXT.ui, KS = ['A', 'B', 'C', 'D'], fill = t => t.replaceAll('{name}', G.name);
let M = null; // the running mission: where its stops are, what the HUD says, how it runs
const G = { mission: 'factory', name: '', stage: 'survey', pts: { A: null, B: null, C: null, D: null, site: 0, why: 0, follow: 0 }, first: null, outcome: 'first', concepts: [], drive: null, target: null, second: null, miss: {} }; // miss: wrong answers so far, so that a reload does not give a fresh first try
const sound = new Sound(); let bad = null, mate = null, air = null, coins = null, sky = null, film = null; /* trouble, the passenger, the radio, hidden places, the weather, the film of the best moment */ let duo = false; /* a driver without a map, and a navigator */ let W, P, cam, laws, release, ghost, path = null, horn = 0;
const store = { get: k => { try { return JSON.parse(sessionStorage.getItem(k)); } catch (e) { return null; } }, set: (k, v) => { try { v === null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage is optional */ } } };
const save = () => { if (G.over) return; if (G.stage !== 'done') kept.put(G.mission, { care: G.care, name: G.name, stage: G.stage, pts: G.pts, first: G.first, outcome: G.outcome, second: G.second, miss: G.miss, concepts: G.concepts, open: G.open, more: G.more, where: M?.where ? M.where() : G.stage === 'survey' ? TEXT.keep.stops.replace('{n}', done()) : TEXT.keep.after, drive: [laws.pts, laws.log, laws.warned, { paid: laws.paid, given: laws.given, slips: laws.slips, fit: W.crash.health, held: G.held }] }); drawLost(); };
const done = () => KS.filter(k => G.pts[k] !== null).length, concept = c => { if (!G.concepts.includes(c)) G.concepts.push(c); };

// ---- how many points are gone so far, also for a question that is still open after a wrong answer ----
const PART = { site: MAX.site.first, why: MAX.reason[0] * 2, follow: MAX.follow[0] };
const driven = () => [[TEXT.lost.drive, Math.min(MAX.drive, MAX.drive - laws.pts), MAX.drive, 1], ...(laws.pts < 0 ? [[TEXT.lost.wild, -laws.pts, 0, 1]] : [])]; // below zero the driving eats into the whole score
function lost() { // [name, lost, out of, reached]
  if (M.rows) return M.rows().concat(driven());
  const at = M.stages.indexOf(G.stage), past = at >= 0 ? at : G.stage === 'survey' ? 0 : M.stages.length, names = (textOf(G.mission).parts || TEXT.lost.parts), top = MAX.survey[0];
  return [['stops', KS.reduce((n, k) => n + (G.pts[k] !== null ? top - G.pts[k] : G.miss[k] ? top - MAX.survey[1] : 0), 0), top * 4, 1], ...M.stages.map((p, i) => { const fin = i < past || !!M.early?.(p); return [p, fin ? PART[p] - G.pts[p] : i === past ? M.risk(p) : 0, PART[p], fin || (i === past && G.stage !== 'survey')]; })].map(([p, ...r]) => [names[p], ...r]).concat(driven());
}
let lostN = -1; function drawLost() {
  if (!M || !laws) return; const T = TEXT.lost, n = G.stage === 'done' ? -1 : Math.min(100, lost().reduce((a, r) => a + r[1], 0)); if (n === lostN) return; lostN = n; const f = t => t.replace('{n}', n).replace('{m}', 100 - n), b = $('#pts'); show(b, n >= 0); show($('#lost2'), n >= 0); if (n < 0) { document.body.style.removeProperty('--lost'); return; }
  b.replaceChildren(el('b', { textContent: f(T.chip) }), el('span', { textContent: f(T.can) })); b.setAttribute('aria-label', `${f(T.chip)} ${f(T.can)}. ${T.open}`); $('#lost2').textContent = f(T.board); document.body.style.setProperty('--lost', JSON.stringify(f(T.board)));
}
// the list behind the small number: go on, or start again
async function scoreBoard() {
  if (input.freeze || G.stage === 'done') return; stop(); const T = TEXT.lost, L = lost(), n = Math.min(100, L.reduce((a, r) => a + r[1], 0)), p = show($('#score')), f = (t, a, of) => t.replace('{n}', a).replace('{m}', 100 - a).replace('{of}', of);
  const go = el('button', { className: 'go', textContent: T.go }), again = el('button', { className: 'alt', textContent: T.again }), out = el('button', { className: 'alt', textContent: T.leave }); p.replaceChildren(el('h2', { textContent: T.title }), el('p', { textContent: n ? f(T.sum, n) : T.none }), el('ul', { className: 'nl' }, ...L.map(([name, a, of, on]) => el('li', { className: a ? 'less' : '' }, el('b', { textContent: name }), el('span', { textContent: a ? f(of ? T.row : T.rowWild, a, of) : on ? T.full : f(T.ahead, 0, of) })))), ...(laws.pts < MAX.drive && G.stage === 'survey' ? [el('p', { className: 'ex', textContent: T.hint })] : []), el('div', { className: 'ft' }, go, out, again));
  await new Promise(r => { press(go).then(r); out.onclick = () => { save(); history.replaceState(null, ''); location.reload(); }; again.onclick = () => { if (!again.dataset.sure) { again.dataset.sure = performance.now(); again.textContent = T.sure; } else if (performance.now() - again.dataset.sure > 500) restart(); }; }); show(p, false); input.freeze = false;
}
function restart(name = G.name, mission = G.mission) { kept.drop(mission); store.set(KEY + '-name', name); store.set(KEY + '-mission', mission); location.reload(); }

// ---- things drawn in the street: light column at the stop, route on the right-hand side of the road ----
let beam, ribbon; const RN = 26;
function guides() {
  const c = document.createElement('canvas'); c.width = 8; c.height = 128; const g = c.getContext('2d'), q = g.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(.55, 'rgba(255,255,255,.28)'); q.addColorStop(1, 'rgba(255,255,255,.95)'); g.fillStyle = q; g.fillRect(0, 0, 8, 128); beam = new T.Mesh(new T.CylinderGeometry(5.4, 5.4, 17, 40, 1, true).translate(0, 8.5, 0), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), color: 0xff5b3a, transparent: true, opacity: .7, side: T.DoubleSide, depthWrite: false, toneMapped: false, fog: false })); beam.renderOrder = 6; beam.visible = false; W.scene.add(beam);
  { const k = document.createElement('canvas'); k.width = 384; k.height = 112; const x = k.getContext('2d'); x.fillStyle = '#ff5b3a'; x.beginPath(); x.roundRect(4, 4, 376, 84, 20); x.fill(); x.beginPath(); x.moveTo(168, 86); x.lineTo(216, 86); x.lineTo(192, 110); x.fill(); x.fillStyle = '#fff'; x.font = '700 58px Rubik, Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(U.here, 192, 49); const q = new T.CanvasTexture(k); q.colorSpace = T.SRGBColorSpace; const s = new T.Sprite(new T.SpriteMaterial({ map: q, transparent: true, depthWrite: false, toneMapped: false, fog: false })); s.scale.set(7.2, 2.1, 1); s.position.y = 4; s.renderOrder = 7; beam.add(s); }
  const a = document.createElement('canvas'); a.width = 64; a.height = 64; const h = a.getContext('2d'); h.fillStyle = '#fff'; h.beginPath(); h.moveTo(32, 6); h.lineTo(60, 34); h.lineTo(60, 54); h.lineTo(32, 28); h.lineTo(4, 54); h.lineTo(4, 34); h.fill(); const t = new T.CanvasTexture(a); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(new Float32Array(RN * 12), 3)); geo.setAttribute('uv', new T.BufferAttribute(new Float32Array(RN * 8), 2)); geo.setIndex([].concat(...Array.from({ length: RN }, (_, i) => [i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3]))); ribbon = new T.Mesh(geo, new T.MeshBasicMaterial({ map: t, color: 0xff6a45, transparent: true, opacity: .9, side: T.DoubleSide, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -9 })); ribbon.frustumCulled = false; ribbon.renderOrder = 2; W.scene.add(ribbon);
}
const LANE = 3.2;
function drawRibbon(pts, time) {
  ribbon.visible = !!pts && pts.length > 1; if (!ribbon.visible) return; const dir = pts.slice(1).map(([x, z], i) => { const l = Math.hypot(x - pts[i][0], z - pts[i][1]) || 1; return [(x - pts[i][0]) / l, (z - pts[i][1]) / l]; });
  const off = pts.map(([x, z], i) => { const a = dir[i - 1], b = dir[i], r = d => [-d[1] * LANE, d[0] * LANE]; let o = [0, 0]; if (!a) o = r(b); else if (!b) o = r(a); else { const s = Math.abs(a[0] * b[0] + a[1] * b[1]); const p = r(a), q = r(b); o = s > .5 ? p : [p[0] + q[0], p[1] + q[1]]; } return [x + o[0], z + o[1]]; });
  const p = ribbon.geometry.attributes.position, u = ribbon.geometry.attributes.uv; let l = 0; for (let i = 0; i < RN; i++) { if (i >= off.length - 1) { for (let k = 0; k < 4; k++) p.setXYZ(i * 4 + k, 0, -9, 0); continue; } const [ax, az] = off[i], [bx, bz] = off[i + 1], d = Math.hypot(bx - ax, bz - az) || 1, dx = (bx - ax) / d, dz = (bz - az) / d, w = 1, s = i ? 1.2 : 0, e = i < off.length - 2 ? -1.2 : 0; [[ax + dx * s - dz * w, az + dz * s + dx * w], [ax + dx * s + dz * w, az + dz * s - dx * w], [bx + dx * e + dz * w, bz + dz * e - dx * w], [bx + dx * e - dz * w, bz + dz * e + dx * w]].forEach(([x, z], k) => { p.setXYZ(i * 4 + k, x, .05, z); u.setXY(i * 4 + k, k === 0 || k === 3 ? 0 : 1, (l + (k > 1 ? d : 0)) / 4.2 - time * 1.3); }); l += d; } p.needsUpdate = u.needsUpdate = true;
}

// ---- main loop ----
let held = 0, last = 0, time = 0, hudT = 0, frames = 0, ft = 0, low = 0, factoryOn = false, emitT = 0, flare = 0, flareAt = [0, 0], running = true;
const marks = () => M.keys.map((k, i) => { const s = M.stop(k); return { t: 'אבגד'[i], k, name: M.short(k), x: s[0], z: s[1], done: G.pts[k] !== null, on: k === G.target }; }).filter(m => !M.unseen || !M.unseen(m.k));
const CH = [[14, -22, 40], [14, -13, 33]]; // chimney tops of the factory
export function update(dt) {
  time += dt; const driving = cam.mode === 'chase'; if (!acc.letters && input.down && !input.rev && !input.freeze && P.speed < .3) { input.rev = 1; input.brake = 0; } /* without letter keys: the down arrow goes on into reverse */ stepWorld(W, dt, input); laws.step(dt); if (M && bad) { bad.step(dt); bad.draw(dt); const live = driving && !input.freeze; mate.step(dt); air.step(dt, live); coins.step(dt); if (live) film.step(dt); } if (sky) sky.step(dt);
  emitT -= dt; if (emitT <= 0) { emitT = .11; if (factoryOn) { const f = W.factory.position; for (const [x, z, h] of CH) W.smoke.emit(f.x + x, h + 1, f.z + z, 1.5 + Math.random(), 3.4 + Math.random(), Math.random() - .5, 3, 26 + Math.random() * 8, 11, .40); } if (flare > 0) W.flare.emit(flareAt[0] + 14, 38, flareAt[1] - 20, 2 + Math.random(), 2.6 + Math.random() * 1.6, Math.random() * 2 - 1, 4, 40 + Math.random() * 12, 15, .6); } flare = Math.max(0, flare - dt);
  if (M && M.step) M.step(dt, time); cam.step(dt, time); const c = cam.p; const shore = Math.max(0, 1 - Math.max(0, c.x + 470) / 110);
  sound.car({ v: P.speed, thr: driving && !input.freeze ? input.gas : 0, skid: driving ? Math.min(1, +P.skid || 0) : 0, scrape: W.crash.scrape || 0, shore, live: driving, off: !P.onRoad() });
  if (driving) W.focus(P.x + Math.sin(P.h + cam.yaw) * 38, P.z + Math.cos(P.h + cam.yaw) * 38); else W.focus(cam.l.x, cam.l.z, Math.max(95, Math.min(250, c.distanceTo(cam.l) * 1.1)));
  if (beam.visible) beam.material.opacity = (.55 + Math.sin(time * 4) * .14) * Math.max(0, Math.min(1, (Math.hypot(c.x - beam.position.x, c.z - beam.position.z) - 9) / 16)); // fades as we drive in
  if (driving && !input.freeze && input.brake && Math.abs(P.speed) < .2) { held += dt; if (held > 1.2) { held = -30; if (document.body.classList.contains('keys')) tip(U.revTip, 2600); } } else if (!input.brake) held = Math.max(0, held);
  hudT -= dt; if (driving && hudT <= 0) { hudT = .066; hudStep(); } drawRibbon(driving ? path : null, time);
  if (driving && !input.freeze && G.target) { const s = M.stop(G.target), d = Math.hypot(P.x - s[0], P.z - s[1]); laws.near = d < 38 && !(M.quiet && M.quiet(G.target)); if (d < 70 && G.slow !== G.target && !(M.quiet && M.quiet(G.target))) { G.slow = G.target; tip(U.slow, 4600); } for (const k of M.order ? [G.target] : M.keys) if (G.pts[k] === null && G.arrive && !bad.on && !coins.busy && M.here(k)) { G.arrive(k); break; } } else laws.near = false;
}
function hudStep() {
  document.body.classList.toggle('duo', duo && G.stage !== 'done'); /* the driver has no map: the navigator has it */
  $('#speed b').textContent = Math.round(Math.abs(P.speed) * 3.6); $('#limit').textContent = laws.limit; $('#road').className = laws.on ? 'p' + laws.pace : '';
  const n = W.traffic.nextLight ? W.traffic.nextLight(P) : null, li = $('#light'); if (n && n.dist < 45) { show(li); li.className = n.state; li.setAttribute('role', 'img'); li.setAttribute('aria-label', { red: 'רמזור אדום', yellow: 'רמזור צהוב', green: 'רמזור ירוק' }[n.state]); } else show(li, false);
  const t = G.target; path = t ? M.path(t) : null; if (path && duo) { path = null; goal(M.name(t), NAV.goal); } if (path) { const l = path.reduce((s, p, i) => i ? s + Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1]) : 0, 0); goal(U.goal.replace('{plot}', M.name(t)).replace('{m}', Math.max(0, Math.round(l / 10) * 10)), M.goal(t)); } M.tick && M.tick(); bad.hud();
  minimap(P, (G.stage === 'done' || !M ? [] : marks()).concat(coins.marks()), path, bad.mark()); zone(); drawLost();
}
let zc = null, zAt = null; /* zAt = the land use beside the car right now */ function zone() { let u = null; for (const z of W.city.zones) if (P.x > z.x0 - 7 && P.x < z.x1 + 7 && P.z > z.z0 - 7 && P.z < z.z1 + 7) { const s = Math.sin(P.h), c = Math.cos(P.h), rx = P.x - c * 5, rz = P.z + s * 5; if (rx > z.x0 - 7 && rx < z.x1 + 7 && rz > z.z0 - 7 && rz < z.z1 + 7) { u = z.use; break; } u = u || z.use; } if (P.x > 424) u = P.town && P.town.use ? P.town.use(P.z) : 'open'; if (P.x < -440) u = 'tour'; if (!u && P.z < -318) u = 'open'; /* the fields between the city and the suburb */ zAt = u; if (u && u !== zc) { zc = u; const [n, c] = TEXT.uses[u]; const e = $('#use'); e.textContent = n; $('#map').setAttribute('aria-label', `${n}. פתיחת מפת שימושי הקרקע`); e.style.setProperty('--u', c); } }
function loop(t) { if (!running) return; requestAnimationFrame(loop); const raw = Math.max(0, t - last) / 1000 || .016; /* time never runs backwards after a pause */ last = t; if (film && film.on) { film.frame(Math.min(.05, raw)); return; } update(Math.min(.05, raw) * (W.crash.slow || 1)); W.render();
  if (raw < .5) { frames++; ft += raw; if (ft > 2.5) { const f = frames / ft; frames = ft = 0; low = f < 27 ? low + 1 : 0; if (fps) fps.textContent = `${Math.round(f)} fps, רמה ${W.tier}`; if (low >= 2) { low = 0; degrade(); } } } }
let fps = null;
function degrade() { if (W.setTier) { if (W.tier < 5) W.setTier(W.tier + 1); return; } W.tier++; if (W.tier === 1) W.dpr = Math.min(W.dpr, 1.15); else if (W.tier === 2) { W.dpr = .9; W.far = 150; } else if (W.tier === 3) { W.sun.shadow.mapSize.set(1024, 1024); W.sun.shadow.map?.dispose(); W.sun.shadow.map = null; } else if (W.tier === 4) { W.sun.castShadow = false; W.far = 110; } else if (W.tier === 5) W.dpr = .7; else return; W.resize(); }

// ---- mission: surveying the plots ----
const hud = v => show($('#hud'), v), sfx = ok => (ok ? sound.good() : sound.bad());
function drive() { voice.hush(); cam.chase(); show($('#drone'), false); hud(true); $('#hud').classList.remove('calm'); release(); input.freeze = false; }
function stop() { input.freeze = true; release(); }
// for students who cannot drive: a button takes them to the end of this drive (chosen in the accessibility page)
let hopTo = null; function hop(f, label = ACC.hop) { hopTo = f; if (f) $('#hop').textContent = label; drawHop(); } function drawHop() { const b = $('#hop'), v = !!hopTo && acc.ride; if (b.hidden === v) show(b, v); if (v && !input.freeze) b.focus({ preventScroll: true }); }
function arriveNow() { const k = G.target; if (!k || !G.arrive || input.freeze || bad.on) return; const l = M.path(k), n = l && l.length; if (n > 1 && !(M.quiet && M.quiet(k))) { const [ax, az] = l[n - 2], [x, z] = l[n - 1], s = Math.hypot(x - ax, z - az) || 1, dx = (x - ax) / s, dz = (z - az) / s, X = x - dz * LANE, Z = z + dx * LANE; if (!W.traffic.cars.some(c => c.on && Math.hypot(c.x - X, c.z - Z) < 11)) P.place(X, Z, Math.atan2(dx, dz)); } G.arrive(k); }
function nextTarget() { const l = M.keys.filter(k => G.pts[k] === null).map(k => [k, M.order ? 0 : Math.hypot(M.stop(k)[0] - P.x, M.stop(k)[1] - P.z)]).sort((a, b) => a[1] - b[1]); setTarget(l.length ? (l.length === 4 ? 'A' : l[0][0]) : null); }
function setTarget(k) { G.target = k; beam.visible = !!k && !(M.quiet && M.quiet(k)); if (k) beam.position.set(M.stop(k)[0], 0, M.stop(k)[1]); }
const ask = t => { $('#ask p').textContent = t; voice.say('', t); }, askBtn = (t, c = 'go') => { const b = el('button', { className: c, textContent: t }); $('#ask .bt').replaceChildren(b); b.focus({ preventScroll: true }); return b; }, noBtn = () => $('#ask .bt').replaceChildren();
// nothing on the drone's card moves on by itself: every text stays until the student presses
async function next() { const b = askBtn(U.next); if (relabel) relabel(); await press(b); noBtn(); sound.tap(); if (relabel) relabel(); }
const v1 = new T.Vector3(), v2 = new T.Vector3();

// in the drone view the picture moves away from the card, so the plot stays in the clear part of the screen
const beside = () => innerWidth > innerHeight && innerHeight < 480; let lean = 0, leanTo = 0;
function shift(v) { leanTo = v; const t0 = performance.now(), a = lean; const go = () => { if (leanTo !== v) return; const e = Math.min(1, (performance.now() - t0) / 1400); lean = a + (v - a) * e * e * (3 - 2 * e); frameLean(); if (e < 1) requestAnimationFrame(go); }; go(); }
function frameLean() { const w = innerWidth, h = innerHeight; if (lean < .001) { if (W.cam.view) W.cam.clearViewOffset(); return; } beside() ? W.cam.setViewOffset(w, h, w * .17 * lean, 0, w, h) : W.cam.setViewOffset(w, h, 0, -h * .07 * lean, w, h); }
// labels that sit on places in the scene
let relabel = null;
function labels(items) { const box = $('#labels'); box.replaceChildren(...items.map(i => i.b)); const place = () => { const h = innerHeight, q = $('#ask').getBoundingClientRect(), sd = beside(), w = innerWidth, wr = sd ? q.left - 6 : w, top = sd ? 62 : q.bottom + 64, used = []; for (const i of items) { v2.set(...i.at).applyMatrix4(W.cam.matrixWorldInverse); const back = v2.z > -1, side = Math.sign(v2.x) || 1; v1.set(...i.at).project(W.cam); if (back || Math.abs(v1.x) > 1.02) { v1.x = side * 2; if (back) v1.y = .2; i.b.classList.add('out', side > 0 ? 'rt' : 'lf'); } else i.b.classList.remove('out', 'rt', 'lf'); /* not in the picture: at the edge, with an arrow to its side */ const bw = i.b.offsetWidth / 2 + 8, bh = i.b.offsetHeight; let x = Math.max(bw, Math.min(wr - bw, (v1.x * .5 + .5) * w)), y = Math.max(top, Math.min(h - 26, (-v1.y * .5 + .5) * h)); if (y > h - 128 && x - bw < 130) x = 130 + bw; /* clear of the wind arrow */ const hit = q => used.some(u => Math.abs(u[0] - x) < u[2] + bw && Math.abs(u[1] - q) < bh + 12); if (hit(y)) for (let k = 1; k < 24; k++) { const q = y + (k & 1 ? 1 : -1) * Math.ceil(k / 2) * (bh + 14) * .34; if (q >= top && q <= h - 26 && !hit(q)) { y = q; break; } } used.push([x, y, bw]); /* the nearest free place above or below */ i.b.style.transform = `translate(calc(${x}px - 50%), calc(${y}px - 100% - 10px))`; } v1.copy(cam.l).project(W.cam); v2.set(cam.l.x + 30, cam.l.y, cam.l.z).project(W.cam); $('#wind svg').style.transform = `rotate(${Math.atan2((v2.x - v1.x) * w, (v2.y - v1.y) * h)}rad)`; }; place(); requestAnimationFrame(place); return relabel = place; }
async function question(t, bids, k) { stepName(t, 2); $('#ask').focus({ preventScroll: true }); let tries = G.miss[k] ? 1 : 0; ask(tries ? t.hint : t.q); noBtn(); const items = t.labels.map(([n, x, y, z, ok], i) => ({ b: el('button', { textContent: n }), at: [x, y, z], ok, i })), re = labels(items); addEventListener('resize', re); const p = await new Promise(r => { for (const i of items) i.b.onclick = () => { tries++; const bid = j => { if (bids && !j.b.querySelector('.bid')) j.b.append(el('span', { className: 'bid', textContent: bids[j.i] })); }; bid(i); if (i.ok || tries > 1) { for (const j of items) { j.b.onclick = null; j.b.className = j.ok ? 'ok' : 'no'; bid(j); } sfx(i.ok); r(i.ok ? MAX.survey[tries - 1] : MAX.survey[2]); } else { sound.bad(); i.b.className = 'no'; i.b.onclick = null; ask(t.hint); G.miss[k] = 1; save(); } re(); }; }); removeEventListener('resize', re); return p; }
// press and hold: the students release the smoke themselves
async function hold(t, p) { await holdBtn(t); sound.puff(); flareAt = [p.x, p.z]; flare = 90; await wait(900); await next(); }
async function holdBtn(t) { ask(t.act); const b = askBtn('', 'go hold'); b.append(el('span', { textContent: t.actBtn[0] })); await new Promise(r => { let k = 0, on = 0, raf = 0, l = 0; const run = n => { k = Math.max(0, Math.min(1, k + (on ? 1 : -2) * Math.min(.05, (n - l) / 1000) / .8)); l = n; b.style.setProperty('--k', k); if (k >= 1) { fin(); return; } raf = k > 0 || on ? requestAnimationFrame(run) : 0; }, go = () => { on = 1; l = performance.now(); if (!raf) raf = requestAnimationFrame(run); }, fin = () => { cancelAnimationFrame(raf); r(); }; b.onpointerdown = e => { e.preventDefault(); go(); }; for (const e of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(e, () => { on = 0; }); let last = 0; b.onclick = e => { if (e.detail === 0) fin(); else { last++; if (last > 1) fin(); } }; }); noBtn(); }
// put the factory on the park and take it off again: land value beside the homes moves
async function swap(t, k) { ask(t.act); let on = false, seen = 0; const tags = t.homes.map((at, i) => ({ at, b: el('button', { className: 'tag', textContent: t.bids[i], tabIndex: -1 }) })), re = labels(tags); addEventListener('resize', re); await new Promise(r => { const sw = el('button', { className: 'go', textContent: t.actBtn[0] }), ok = el('button', { className: 'alt', textContent: 'המשך', hidden: true }); $('#ask .bt').replaceChildren(sw, ok); sw.focus({ preventScroll: true }); re(); sw.onclick = () => { on = !on; seen++; ghostOn(k, on); on ? sound.rumble(.8) : sound.tap(); tags.forEach((q, i) => { q.b.textContent = (on ? '▼ ' : '') + (on ? t.after : t.bids)[i]; q.b.classList.toggle('dn', on); }); sw.textContent = t.actBtn[on ? 1 : 0]; if (seen === 1) { show(ok); re(); } }; ok.onclick = r; }); removeEventListener('resize', re); ghostOn(k, true); noBtn(); }
function ghostOn(k, v) { const p = W.PLOTS[k]; if (k === 'C') W.city.plotMesh.C.visible = !v; /* the factory takes the place of the trees */ ghost.visible = v; if (!v) return; ghost.position.set(p.x, 0, p.z); ghost.scale.setScalar(.01); const t0 = performance.now(); const up = () => { const e = Math.min(1, (performance.now() - t0) / 420); ghost.scale.setScalar(Math.max(.01, 1 - Math.pow(1 - e, 3))); if (e < 1) requestAnimationFrame(up); }; up(); }

let skip = false; // test bench only
async function survey(k) {
  stop(); const p = W.PLOTS[k], t = TEXT.plots[k]; const bonus = laws.arrive(); sound.good(); if (bonus) tip(bonus, 2600, 'ok'); else tip.off(); for (let i = 0; i < 16 && Math.abs(P.speed) > .6; i++) await wait(80); await wait(bonus ? 900 : 250);
  hud(false); await arrival(t); if (skip) { G.pts[k] = 5; await cam.behind(200); return; } setTarget(null); hud(false); noBtn(); $('#labels').replaceChildren(); stepName(t, 1); ask(t.goal); $('#wind span').textContent = U.wind; const air = t.kind === 'smoke' || t.kind === 'check'; show($('#drone')); $('#wind').style.visibility = 'hidden'; if (t.kind !== 'swap') ghostOn(k, true); sound.drone && sound.drone(true);
  shift(1); const far = tall() ? 1.18 : 1, o = t.cam; await cam.flyTo([p.x + o[0] * far, o[1] * far, p.z + o[2] * far], [p.x + o[3], 0, p.z - 8], 2300, tall() ? 62 : 50); if (air) $('#wind').style.visibility = ''; await next();
  let pts; if (t.kind === 'smoke') { await hold(t, p); pts = await question(t, null, k); } else if (t.kind === 'bid') pts = await question(t, t.bids, k); else if (t.kind === 'swap') { pts = await question(t, null, k); await next(); await swap(t, k); } else { pts = await question(t, null, k); await next(); await hold(t, p); }
  G.pts[k] = pts; if (pts === MAX.survey[0]) concept(t.concept); save(); stepName(t, 3); ask(t.why); const wb = askBtn(U.write); if (relabel) relabel(); await press(wb); noBtn(); sound.tap(); show($('#drone'), false); await notebook(k, done(), true, () => sound.tap()); $('#labels').replaceChildren(); flare = 0; W.flare.clear && W.flare.clear(); ghost.visible = false; W.city.plotMesh.C.visible = true; sound.drone && sound.drone(false); shift(0);
  await cam.behind(1500); fileBoxes(done(), true);
}
// one drive to the next stop; resolves with the stop that was reached
async function leg(first) { drive(); if (G.target) tell(ACC.target.replace('{name}', M.name(G.target)).replace('{goal}', M.goal(G.target))); hop(arriveNow); if (first) { tip(document.body.classList.contains('keys') || matchMedia('(pointer:fine)').matches ? U.keys : U.steer, 6400); setTimeout(() => { if (!input.freeze) tip(U.lawTip, 6000); }, 6600); } laws.begin(); return new Promise(r => { G.arrive = q => { G.arrive = null; hop(null); r(q); }; }); }
async function surveys() {
  nextTarget(); let n = done(); while (G.target) { const k = await leg(!n++); await survey(k); nextTarget(); }
}

// ---- mission: deciding ----
async function build(k, quick) { // the site rises, smoke follows the wind, the paper reports
  const p = W.PLOTS[k], f = W.factory, F = tall() ? 1.3 : 1; hud(false); if (!quick) await cam.flyTo([p.x - 84 * F, 44, p.z + 82 * F], [p.x + 8, 14, p.z - 4], 2300, tall() ? 62 : 48); for (const m of Object.values(W.city.plotMesh)) m.visible = true; W.city.plotMesh[k].visible = false; f.visible = true; f.position.set(p.x, quick ? 0 : -44, p.z); factoryOn = quick; W.smoke.clear && W.smoke.clear(); if (quick) return;
  sound.rumble(3.6); const t0 = time; while (time - t0 < 3.4) { f.position.y = -44 * (1 - ease(Math.min(1, (time - t0) / 3.4))); if (Math.random() < .8) W.dust.emit(p.x + (Math.random() - .5) * 46, 1, p.z + (Math.random() - .5) * 66, 0, 2.5, 0, 5, 18, 3.2, .5); await wait(40); } f.position.y = 0; factoryOn = true; await wait(1300);
  const n = $('#news'), good = k === TEXT.best; n.querySelector('strong').textContent = TEXT.news[k][0]; n.children[2].textContent = TEXT.news[k][1]; n.querySelector('em span').textContent = TEXT.newsTrust; n.querySelectorAll('em i').forEach((e, i) => e.classList.toggle('f', i < (good ? 4 : 2))); show(n); sfx(good); cam.flyTo([p.x - 46 * F, 66, p.z + 118 * F], [p.x + (tall() ? 26 : 50), 18, p.z - 6], 5600, tall() ? 66 : 48); await wait(900); await press(n); show(n, false);
}
const open_ = () => openQuestion(G.mission, G, save, sound);
const factory = {
  stages: ['site', 'why', 'follow'], risk: p => (p === 'site' ? (G.second ? (G.second === TEXT.best ? 15 : 30) : G.first && G.first !== TEXT.best ? 15 : 0) : p === 'why' ? (G.miss.why ? (2 - G.miss.why.got / MAX.reason[0]) * (MAX.reason[0] - MAX.reason[1]) : 0) : G.miss.follow === undefined ? 0 : MAX.follow[0] - MAX.follow[1]),
  keys: KS, stop: k => W.PLOTS[k].stop, short: k => TEXT.short[k], name: k => TEXT.plots[k].name, goal: k => TEXT.plots[k].goal, here: k => Math.hypot(P.x - W.PLOTS[k].stop[0], P.z - W.PLOTS[k].stop[1]) < 8.5, path: k => route(P.x, P.z, ...W.PLOTS[k].stop), run: mission,
  photo: () => { const p = W.PLOTS[TEXT.best]; return [[p.x + 46, 52, p.z + 172], [p.x - 46, 20, p.z - 10], 40, [p.x - 5, p.z + 20, 220]]; },
};
async function mission() {
  if (G.stage === 'survey') { if (!done()) { hud(false); await cam.flyTo([P.x + 7, 2, P.z - 5.5], [P.x - 1, 1, P.z], 2600, tall() ? 66 : 46); sound.ring(); await wait(700); await call('mayor', TEXT.mayor, TEXT.intro.map(fill)); await cam.behind(1300); } await surveys(); G.stage = 'site'; save(); }
  stop(); hud(false); laws.on = false;
  if (G.stage === 'site') { // every choice is kept at once: after a reload the game goes on from it
    if (!G.first) { sound.ring(); await wait(400); await call('mayor', TEXT.mayor, TEXT.decideCall); G.first = await chooseSite(null); save(); sound.tap(); if (G.first !== TEXT.best) await build(G.first); }
    if (G.first !== TEXT.best) {
      if (!G.second) { sound.ring(); await call('mayor', TEXT.mayor, TEXT.wrongCall[G.first]); G.second = await chooseSite(G.first); G.outcome = G.second === TEXT.best ? 'second' : 'moved'; save(); if (G.outcome === 'moved') await build(G.second); }
      if (G.outcome === 'moved') { sound.ring(); await call('mayor', TEXT.mayor, TEXT.wrongTwice); }
    }
    await build(TEXT.best); G.pts.site = MAX.site[G.outcome]; G.stage = 'why'; save(); }
  else await build(TEXT.best, true);
  if (G.stage === 'why') { const r = await pickReasons(MAX.reason, sfx, G.miss, save); G.pts.why = r.pts; if (r.pts === MAX.reason[0] * 2) concept('גורמי מיקום'); G.stage = 'follow'; save(); }
  if (G.stage === 'follow') { sound.ring(); await call('mayor', TEXT.mayor, TEXT.followCall); P.place(W.PLOTS.D.stop[0] + 4.85, W.PLOTS.D.stop[1] + 34, Math.PI); /* our car waits at the plot, across the road: the traffic lives around it, and the bus lane is free */ const r = await pickFollow(sfx, G.miss, save); G.pts.follow = MAX.follow[r]; if (!r) concept('נגישות'); bus(); const p = W.PLOTS.D, f = tall() ? 1.25 : 1; await cam.flyTo([p.x + 74 * f, 13, p.z + 66 * f], [p.x + 24, 9, p.z - 2], 2400, tall() ? 64 : 46); await wait(2400); await call('mayor', TEXT.mayor, [fill(TEXT.outro[0])]); G.care = await pickCare(() => sound.tap()); G.stage = 'open'; save(); }
  if (G.stage === 'open') { await open_(); await call('mayor', TEXT.mayor, [fill(TEXT.outro[1])]); G.stage = 'done'; save(); }
  await finish();
}
// the new line: a bus comes down the intercity road past the factory, towards the camera
function bus() { const T = W.traffic; T.eastBus = true; const b = T.cars.find(c => c.bus && !c.body); if (!b) return; for (const c of T.cars) if (c !== b && c.on && !c.body && c.x < 410 && c.x > 396 && c.z > 62 && c.z < 185) c.on = false; b.line = 1; b.on = T.start(b, 7, 3, 1, 4); b.v = 9; }
export function result() { // geography 85 + driving 15; a total never ends in 9, and the lines still add up
  const p = G.pts, own = M.sum?.(), survey = KS.reduce((a, k) => a + (p[k] || 0), 0); let geo = own ? own.geo : survey + p.site + p.why + p.follow, drv = Math.max(0, laws.pts), fine = Math.max(0, -laws.pts); if ((geo + drv - fine) % 10 === 9) fine ? fine-- : geo < MAX.geo ? geo++ : drv++; const d = new Date();
  return { mission: G.mission, name: G.name, score: Math.max(0, geo + drv - fine), geo, drive: drv, fine, log: { ...laws.log }, concepts: [...G.concepts], outcome: G.outcome, first: G.first, care: G.care, all: own?.all, right: own?.right, weak: own ? own.weak : weakest({ survey, site: p.site, why: p.why, follow: p.follow, drive: laws.pts }), date: `${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}` };
}
async function finish() { // photo of the city as the player left it
  if (result().score <= 0) { await bad.zero(); return; }
  hud(false); const [at, look, fov, foc] = M.photo(), ph = document.createElement('canvas'); ph.width = 1080; ph.height = 760; const r = W.r, c = W.cam; cam.mode = 'still'; const was = running; running = false; r.setPixelRatio(1); r.setSize(1620, 1140, false); c.aspect = 1620 / 1140; c.fov = fov; c.updateProjectionMatrix(); c.position.set(...at); c.lookAt(...look); W.focus(...foc); const far = W.far; W.far = 420; W.render(); ph.getContext('2d').drawImage(r.domElement, 0, 0, 1080, 760); W.far = far; cam.fov = 0; W.resize(); last = performance.now(); if (was) running = true; else { running = true; requestAnimationFrame(loop); } // the old loop is still queued: never start a second one
  const d = result(), c0 = store.get(KEY + '-dare'); kept.drop(G.mission); kept.win(G.mission, d.score); lms.done(d.score); sound.win(); { const l = opened(), w = c0 && c0.m === G.mission ? (d.score > c0.n ? DARE.win : d.score === c0.n ? DARE.draw : DARE.lose).replace('{a}', d.score).replace('{b}', c0.n) : ''; d.extra = [w, l.length ? GARAGE.got.replace('{list}', l.join(', ')) : ''].filter(Boolean).join(' '); } await openCert(d, ph);
}
// the certificate takes the height that the buttons leave; on a very small screen the page scrolls
function fitCert() { const c = $('#cert'); if (c.hidden) return; const side = innerWidth > innerHeight; $('#certC').style.maxHeight = side ? '' : `${Math.max(300, c.clientHeight - $('#cert .act').offsetHeight - 34)}px`; }
// the certificate goes out as a picture: straight to WhatsApp, mail and so on, or into the device. The game does not keep it
let file = null; const canShare = () => { try { return !!(file && navigator.canShare && navigator.canShare({ files: [file] })); } catch (e) { return false; } };
async function openCert(d, photo) {
  const c = $('#certC'), T = TEXT.cert; await drawCert(c, d, photo); const blob = await new Promise(r => c.toBlob(r, 'image/png')); file = new File([blob], `תעודה ${d.name}.png`, { type: 'image/png' }); const sh = canShare(); // the picture is ready before the click: a phone shares only at once
  show($('#share'), sh); $('#share').textContent = T.share; $('#save').className = sh ? 'alt' : 'go'; $('#save').textContent = T.save; $('#again').textContent = T.again; $('#fresh').textContent = T.fresh; $('#fresh').dataset.name = d.name; $('#fresh').dataset.mission = d.mission;
  const bad = faults(d); $('#cert .act p').replaceChildren(el('b', { textContent: sh ? T.tip : T.tipSave }), ' ' + [bad && TEXT.laws.list + bad + '.', d.weak === 'full' ? '' : T.next + textOf(d.mission).improve[d.weak]].filter(Boolean).join(' '), ...(d.extra ? [el('span', { className: 'won', textContent: d.extra })] : []));
  { const f = $('#clip'), q = $('#dare'); f.textContent = CLIP.btn; show(f, film.has); f.onclick = async () => { show($('#cert'), false); await film.play(); show($('#cert')); f.focus({ preventScroll: true }); }; q.textContent = DARE.btn; q.onclick = () => dare(d); }
  show($('#cert')); requestAnimationFrame(fitCert); (sh ? $('#share') : $('#save')).focus({ preventScroll: true }); $('#toCert').onclick = () => { stop(); openCert(d, photo); }; await new Promise(r => { $('#again').onclick = r; }); show($('#cert'), false); freeDrive();
}
function save_() { const a = el('a', { href: URL.createObjectURL(file), download: file.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
function saver() { $('#save').onclick = save_; $('#share').onclick = async () => { try { await navigator.share({ files: [file], title: file.name.replace('.png', '') }); } catch (e) { if (e.name !== 'AbortError') save_(); /* this phone cannot share it: it is saved instead */ } }; }
// a link that carries only the game and the score: no name, nothing is stored anywhere
async function dare(d) { const u = `${(document.querySelector('link[rel=canonical]') || {}).href || location.href.split('#')[0]}#c=${d.mission}.${d.score}`, text = DARE.text.replace('{n}', d.score).replace('{m}', TEXT.missions[d.mission].name), q = $('#dare'); try { if (navigator.share) { await navigator.share({ text, url: u }); return; } await navigator.clipboard.writeText(`${text}\n${u}`); q.textContent = DARE.copied; } catch (e) { if (e.name !== 'AbortError') q.textContent = DARE.noCopy.replace('{u}', u); } }
function freeDrive() { hop(null); M.free && M.free(); laws.on = false; laws.loose = true; laws.heat = 0; W.resize(); setTarget(null); goal(U.free, U.freeSub); path = null; show($('#file'), false); show($('#home')); show($('#toCert')); { const b = $('#sky'), K2 = ['sun', 'rain', 'eve'], draw = () => { const n = SKY.kinds[sky.kind]; b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${{ sun: 'M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zM12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M5 5l1.7 1.7M17.3 17.3L19 19M19 5l-1.7 1.7M6.7 17.3L5 19', rain: 'M7 14a4 4 0 1 1 .8-7.9 5 5 0 0 1 9.4 1.4A3.3 3.3 0 0 1 17 14zM8 17l-1 3.5M12.5 17l-1 3.5M17 17l-1 3.5', eve: 'M19 14.5A8 8 0 1 1 10 4.6a6.4 6.4 0 0 0 9 9.9z' }[sky.kind]}"/></svg>${n}`; b.setAttribute('aria-label', SKY.btn.replace('{k}', n)); }; show(b); draw(); b.onclick = () => { const k = K2[(K2.indexOf(sky.kind) + 1) % 3]; sky.set(k); draw(); if (k !== 'sun') tip(SKY[k], 3600); }; } outfit(W, sound, G.mission, true); drive(); }

// ---- start screen ----
let chosen = 'factory', ready = () => {};
const AT = { factory: '44% 70%', rush: '42% 80%', wave: '72% 70%', chase: '70% 80%', final: '62% 82%' }, WIDE = { factory: 1440, rush: 1440, wave: 1440, chase: 1440, final: 1440 }, pic = (e, k, sizes) => { e.style.setProperty('--at', AT[k]); return Object.assign(e, { sizes, srcset: `assets/g-${k}-s.webp 720w, assets/g-${k}.webp ${WIDE[k]}w`, src: `assets/g-${k}-s.webp` }); };
const named = (e, m) => { e.replaceChildren(el('i', { textContent: m.n }), m.name); return e; }, oops = t => { for (const e of document.querySelectorAll('.oops')) show(e, !!t).textContent = t; };
// the opening screen has two parts: all the games, and one game with its details, the name and the start
function lobby(back) { show($('#brief'), false); show($('#lobby')); $('#title').scrollTop = 0; if (back) $(`[data-g=${chosen}]`).focus({ preventScroll: true }); }
function brief(k, tile) {
  const m = TEXT.missions[k], a = tile && tile.querySelector('img').getBoundingClientRect(), p = $('#pic'), [h, l, n] = $('#info').children; chosen = k; pic(p, k, '(orientation:landscape) 56vw, 100vw'); named(h, m); l.textContent = m.line; n.textContent = m.learn; { const c = store.get(KEY + '-dare'), e = $('#dared'), on = !!c && c.m === k; show(e, on).textContent = on ? DARE.banner.replace('{n}', c.n) : ''; const q = k === 'factory' || k === 'final'; show($('#duo'), q); duo = duo && q; drawDuo(); } saved();
  show($('#lobby'), false); show($('#brief')); $('#title').scrollTop = 0; ready(); h.focus({ preventScroll: true }); if (history.state?.game !== k) history.pushState({ game: k }, ''); // the phone's back button returns to all the games
  if (a && !acc.calm) { const b = p.getBoundingClientRect(), x = a.left + a.width / 2 - b.left - b.width / 2, y = a.top + a.height / 2 - b.top - b.height / 2; p.animate([{ transform: `translate(${x}px,${y}px) scale(${a.width / b.width})` }, { transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.2,.7,.2,1)' }); }
}
function drawDuo() { $('#duo').textContent = NAV.btn[duo ? 1 : 0]; $('#duo').setAttribute('aria-pressed', duo); show($('#duoBox'), duo); }
function home(first) {
  $('#duo').onclick = () => { duo = !duo; drawDuo(); }; $('#duoBox').replaceChildren(el('img', { src: 'assets/nav-qr.svg', width: 96, height: 96, alt: '' }), el('p', {}, NAV.what, ' ', el('b', { textContent: NAV.how }), ' ', el('a', { href: 'nav.html', target: '_blank', rel: 'noopener', dir: 'ltr', textContent: NAV.url })));
  $('#shop').textContent = GARAGE.open; $('#shop').onclick = async () => { if (!W || !$('#garage').hidden) return; sound.start(); show($('#title'), false); await garage({ W, cam, sound, name: $('#name').value.trim() }); show($('#title')); $('#shop').focus({ preventScroll: true }); };
  $('#four').onclick = () => brief('final'); $('#miss').replaceChildren(...Object.entries(TEXT.missions).filter(([k]) => k !== 'final').map(([k, m]) => { const b = el('button', { type: 'button' }, el('span', {}, named(el('b'), m), m.hook), pic(el('img', { alt: '' }), k, '(orientation:landscape) 35vw, 50vw')); b.dataset.g = k; b.onclick = () => brief(k, b); return el('li', {}, b); }));
  const up = () => { if (history.state?.game) history.back(); else lobby(true); }; $('#back').onclick = up; addEventListener('keydown', e => { if (e.code === 'Escape' && !$('#title').hidden && !$('#brief').hidden) up(); });
  addEventListener('popstate', e => { if ($('#title').hidden) return; const k = e.state?.game; if (TEXT.missions[k]) brief(k); else lobby(true); }); if (first) brief(first); else if (history.state?.game) history.replaceState(null, '');
  mail($('#mail'), 'עיר על הקצה: עדכון על המשחק'); show($('#host'), /github\.io$/.test(location.hostname)); $('#lms').textContent = lms.on ? ACC.lms : ''; for (const b of document.querySelectorAll('.acb')) { b.lastElementChild.textContent = ACC.open; b.onclick = async () => { const was = input.freeze; if (!was) stop(); await settings(); if (!was) input.freeze = false; drawHop(); if (relabel && !$('#drone').hidden) relabel(); }; }
  $('#prize span').textContent = TEXT.cert.prize; try { localStorage.removeItem('city-edge-certs'); } catch (e) { /* the game used to keep certificates here */ }
}
let fit = 100; // the state of the car in a game that goes on
// a game that was stopped in the middle goes on from the last thing that was kept
function goOn(id) { const o = kept.game(id); if (!o || !W) return; Object.assign(G, { mission: id, care: o.care, name: o.name, pts: o.pts, first: o.first, outcome: o.outcome, second: o.second || null, miss: o.miss || {}, stage: o.stage, concepts: o.concepts, open: o.open, more: o.more }); [laws.pts, laws.log, laws.warned] = o.drive; const x = o.drive[3] || {}; laws.paid = x.paid ?? MAX.drive - laws.pts; laws.given = x.given || 0; laws.slips = x.slips || 0; G.held = x.held || 0; fit = x.fit ?? 100; fileBoxes(done()); begin(); }
// the home screen shows the latest of these games, a delete button, and the results on the pictures
function saved() {
  const T = TEXT.keep, [first] = kept.games(), g = first?.[1]; show($('#saved'), !!first && !!W); if (first) { $('#resume').replaceChildren(el('b', { textContent: T.resume.replace('{m}', TEXT.missions[first[0]].name).replace('{name}', g.name) }), el('small', { textContent: g.where || '' })); $('#resume').onclick = () => goOn(first[0]); }
  { const w = $('#wipe'); w.textContent = T.wipe; w.dataset.sure = ''; w.onclick = () => { if (!w.dataset.sure) { w.dataset.sure = 1; w.textContent = T.sure; return; } kept.drop(first[0]); saved(); }; }
  for (const [k, m] of Object.entries(TEXT.missions)) { const b = $(`[data-g=${k}]`), s = kept.best(k); b?.querySelector('.done')?.remove(); if (b && s !== null) b.append(el('em', { className: 'done', textContent: T.best.replace('{n}', s) })); void m; }
  { const o = kept.game(chosen), b = $('#goon'); show(b, !!o && !!W); if (o) { b.replaceChildren(el('b', { textContent: T.goon.replace('{name}', o.name) }), el('small', { textContent: o.where || '' })); b.onclick = () => goOn(chosen); } }
  { const b = $('#forget'); b.textContent = kept.any() ? T.all : T.none; b.disabled = !kept.any(); b.onclick = () => { kept.clear(); $('#name').value = ''; saved(); b.textContent = T.gone; }; }
}
async function boot() {
  { const c = /^#c=(\w+)\.(\d{1,3})$/.exec(location.hash); if (c && TEXT.missions[c[1]] && +c[2] <= 100) { store.set(KEY + '-dare', { m: c[1], n: +c[2] }); store.set(KEY + '-mission', c[1]); history.replaceState(null, '', location.pathname + location.search); } }
  { const m = store.get(KEY + '-mission'), u = history.state?.game; store.set(KEY + '-mission', null); home([m, u].find(k => TEXT.missions[k])); } const bar = $('#bar i'), nm = $('#name'), st = $('#start'); const ok = ready = () => { st.disabled = !W; if (W) { st.textContent = 'יוצאים לדרך'; oops(''); } }; nm.oninput = ok; const again = store.get(KEY + '-name'); if (again) { nm.value = again; store.set(KEY + '-name', null); }
  try { W = await createWorld($('#view'), p => { bar.style.width = p * 100 + '%'; }); } catch (e) { console.error(e); st.textContent = 'לא נטען'; oops('המכשיר הזה לא הצליח לטעון את העיר בתלת־ממד. נסו לרענן, או לפתוח בכרום מעודכן.'); return; }
  P = W.player; cam = new Rig(W); laws = new Laws(W); guides(); sky = weather(W); bad = trouble({ onPolice: () => { mate.event('police'); air.event('chase'); }, onWreck: () => { mate.event('smash'); air.event('wreck'); }, onMoment: s => film.moment(s), W, P, cam, laws, G, input, sound, lost, save, hud, stop, drive, restart, forget: () => { hop(null); G.arrive = null; kept.drop(G.mission); }, home: () => { history.replaceState(null, ''); location.reload(); }, way: () => (G.target && M ? M.path(G.target) : null) }); mate = mates({ G, P, cam, input, laws }); air = radio({ G, sound, mates: mate, done }); coins = finds({ W, P, cam, input, sound, G, stop, drive, hud, trouble: () => bad.on || bad.police.on }); film = replay({ W, P, cam, sound, G, police: bad.police, place: () => (M && M.place ? M.place() : ''), visit: async k => { if (M && M.visit) await M.visit(k); }, sky: () => sky.kind, setSky: k => sky.set(k, 1), rain: dt => sky.step(dt) }); drawBase(W.city.zones, W.city.suburb ? W.city.suburb.roads : []); if (W.city.limits) P.limits = W.city.limits; if (W.city.suburb) P.town = W.city.suburb; $('#file span').textContent = U.file; fileBoxes(0);
  { ghost = buildFactory(W.mat); mats.ghost(ghost); ghost.castShadow = false; ghost.visible = false; ghost.renderOrder = 4; W.scene.add(ghost); }
  release = bindInput(() => { if (cam.mode === 'chase' && time - horn > .3) { horn = time; sound.horn(); mate.horn(); } });
  { const v = $('#view'); let id = null, x = 0, y = 0; const end = e => { if (e.pointerId === id) { id = null; cam.held = false; } }; // look around with a finger or the mouse
    v.addEventListener('pointerdown', e => { if (id !== null || cam.mode !== 'chase' || input.freeze) return; id = e.pointerId; x = e.clientX; y = e.clientY; v.setPointerCapture(id); cam.held = true; });
    v.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const k = 3.2 / Math.max(420, Math.min(1100, innerWidth)); cam.drag((e.clientX - x) * k, (e.clientY - y) * k * .8); x = e.clientX; y = e.clientY; }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) v.addEventListener(n, end); }
  laws.onNote = (t, kind, k) => { tip(t, 3200, kind); mate.event(k); if (laws.wild) air.event('wild'); if (G.stage !== 'done') save(); if (kind === 'bad') { sound.whistle(); const e = $('#pts'); e.classList.remove('p'); void e.offsetWidth; e.classList.add('p'); } };
  if (W.people) W.people.onScare = () => laws.people();
  W.crash.onImpact = e => { if (cam.mode === 'title') return; const c = Math.cos(cam.ch), s = Math.sin(cam.ch), pan = Math.max(-1, Math.min(1, -((e.x - P.x) * c - (e.z - P.z) * s) / 3)); sound.crash(e.v, e.kind, pan * .5); film.moment(e.v + (bad.police.on ? 7 : 0), e); if (e.v > 4 && navigator.vibrate) { try { navigator.vibrate(Math.min(140, e.v * 9)); } catch (x) { /* not allowed here */ } } laws.impact(e); };
  W.traffic.honk = d => { if (d < 40) sound.horn(.05); };
  for (const c of W.traffic.cars) c.on = false; P.step(.016, input, []); addEventListener('resize', () => { W.resize(); frameLean(); if (relabel && !$('#drone').hidden) relabel(); fitCert(); }); document.body.classList.remove('loading'); ok(); if (/fps/.test(location.hash)) { fps = el('div', { style: 'position:fixed;bottom:0;left:0;z-index:9;background:#000;padding:2px 8px;font-size:13px' }); document.body.append(fps); } last = performance.now(); requestAnimationFrame(loop); saver();
  saved(); $('#ask').append(speaker());
  $('#enter').onsubmit = e => { e.preventDefault(); if (st.disabled) return; if (!nm.value.trim()) { oops('כתבו שם פרטי או כינוי, ואז אפשר לצאת לדרך.'); nm.focus(); return; } G.mission = chosen; G.name = nm.value.trim(); nm.blur(); begin(); };
  // sound on or off: a button on the start screen, while driving and in the drone view, and the M key; the choice is kept on this device
  { const all = [...document.querySelectorAll('.snd:not(#radio)')], draw = () => { for (const b of all) { b.classList.toggle('off', !sound.on); b.lastElementChild.textContent = U.sound[sound.on ? 0 : 1]; b.setAttribute('aria-pressed', !sound.on); } }, flip = () => { sound.mute(sound.on); kept.habit('mute', sound.on ? null : 1); draw(); }; for (const b of all) b.onclick = flip; if (kept.habit('mute')) sound.mute(true); draw(); addEventListener('keydown', e => { if (e.code === 'KeyM' && acc.letters && !e.repeat && !e.ctrlKey && !e.metaKey && !/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) flip(); }); }
  $('#map').onclick = async () => { if (input.freeze || duo || (M.noMap && M.noMap())) return; stop(); const free = G.stage === 'done'; const pick = !free && !M.order, t = await bigMap(P, free ? [] : marks(), pick, G.mission === 'rush'); if (t) setTarget(marks().find(m => m.t === t).k); input.freeze = false; };
  $('#file').onclick = async () => { if (M.notes) { if (input.freeze || !done()) return; stop(); await M.notes(); input.freeze = false; return; } const l = KS.filter(k => G.pts[k] !== null); if (input.freeze || !l.length) return; stop(); for (const k of l) await notebook(k, l.length, false); input.freeze = false; };
  $('#hop').onclick = () => hopTo && hopTo();
  $('#fresh').onclick = () => restart($('#fresh').dataset.name, $('#fresh').dataset.mission); $('#pts').onclick = scoreBoard;
  $('#home').onclick = () => restart();
}
// what a mission in another file may use
const kit = { zone: z => { W.city.zones.push(z); drawBase(W.city.zones, W.city.suburb.roads); }, G, sound, input, done, concept, save, fill, sfx, hud, drive, stop, leg, hop, setTarget, ask, askBtn, noBtn, labels, relabel: () => relabel && relabel(), question, holdBtn, shift, finish, open: open_, trouble: () => bad.on || coins.busy, sky: (k, now) => sky.set(k, now), duo: () => duo, use: () => { zone(); return zAt; }, next, get W() { return W; }, get P() { return P; }, get cam() { return cam; }, get laws() { return laws; } };
// mission 3 brings its own places: they are fetched only when it is chosen
// the red sports car belongs to mission 1; the others are fetched with their mission, together with a car that fits the story
const CAST = { factory: ['mayor', 'ruti', 'sami', 'noa', 'ibrahim', 'victor'], rush: ['mayor', 'maya', 'avi', 'suha', 'tamar'], wave: ['chief', 'nila', 'rosa', 'kaio', 'amara'], chase: ['yael', 'noam', 'amit', 'rami', 'orit'], final: ['dana'] }; // their pictures are fetched before the first phone call
async function begin() {
  const id0 = G.mission;
  window.focus(); sound.start(); voice.wake(); oops(''); show($('#title'), false); meet(CAST[G.mission] || []);
  if (G.mission !== 'factory') {
    const f = show($('#fade')); f.classList.add('on');
    try { const id = G.mission, [, late] = await Promise.all([import('./veh-own.js?v=6410fc2'), id === 'final' ? import('./mission-final.js?v=6410fc2') : id === 'wave' ? import('./mission-wave.js?v=6410fc2') : id === 'chase' ? import('./mission-chase.js?v=6410fc2') : null]); await outfit(W, sound, id); if (id === 'rush' || id === 'chase') W.car.passenger.visible = true; M = late ? late[id](kit) : rush(kit); }
    catch (e) { console.error(e); f.classList.remove('on'); show(f, false); show($('#title')); oops(U.noNet); return; }
  } else M = factory;
  if (fit < 100) { W.crash.health = fit; P.hp = fit > 50 ? 1 : .55 + fit * .009; }
  if (id0 === 'factory') await outfit(W, sound, 'factory'); air.start(); save(); M.run();
}
if (location.hash === '#dev') window.dev = { G, get path() { return path; }, get W() { return W; }, get P() { return P; }, get cam() { return cam; }, get laws() { return laws; }, get bad() { return bad; }, get sky() { return sky; }, get film() { return film; }, get coins() { return coins; }, get mate() { return mate; }, get air() { return air; }, update, begin, input, halt: () => { running = false; }, setTarget, result, sound, skip: () => { skip = true; $('#arrive .go').click(); } };
boot();
