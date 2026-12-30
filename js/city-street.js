// From kerb to kerb: what stands on the pavements, what is painted on the asphalt, traffic and direction signs, bus stops.
import * as T from '../vendor/three.module.min.js?v=3a89209';
import { L, rnd, pick } from './materials.js?v=3a89209';
import { Geo } from './city-geo.js?v=3a89209';
import { XS, ZS, HALF, WALK } from './city.js?v=3a89209';
import { W, DK, STEEL, CREAM, CONC } from './city-kit.js?v=3a89209';
const P = L.plain, PI = Math.PI, HEAD = [-PI / 2, PI / 2, 0, PI]; // heading of the drivers who have side f of a block on their right
const FACE = [2, 3, 1, 0]; // a sign for those drivers looks to this side
// place on the pavement of side f: t = metres along the drive, d = metres from the kerb
const spot = (f, [x0, z0, x1, z1], t, d) => f === 0 ? [x1 - t, z1 - d] : f === 1 ? [x0 + t, z0 + d] : f === 2 ? [x1 - d, z0 + t] : [x0 + d, z1 - t];
const LAMP = [0, PI, PI / 2, -PI / 2];

// direction signs: which junction side carries one [i, j, f]
const GUIDE = new Set(['1,3,1', '3,3,1', '5,3,1', '6,2,0', '5,2,0', '3,2,0', '1,2,0', '2,0,2', '2,3,2', '3,4,3', '4,3,2', '5,3,3', '0,3,3', '0,1,3', '2,4,1', '5,4,1', '4,1,1', '4,0,0', '1,1,1', '6,1,2', '6,4,2']);
function guide(C, f, i, j, R) {
  const a = [[i, j + 1], [i + 1, j], [i + 1, j + 1], [i, j]][f], X = XS[a[0]], Z = ZS[a[1]], h = HEAD[f], fw = [Math.sin(h), Math.cos(h)], rt = [-Math.cos(h), Math.sin(h)], rows = [];
  for (const [k, v] of [['road', [410 - X, 0]], ['ind', [350 - X, 0]], ['mid', [-70 - X, -60 - Z]], ['sea', [-430 - X, 0]]]) { const al = v[0] * fw[0] + v[1] * fw[1], la = v[0] * rt[0] + v[1] * rt[1]; if (al > 50 && al >= Math.abs(la)) rows.push(k + 1); else if (Math.abs(la) > 50) rows.push(k + (la > 0 ? 2 : 0)); }
  if (i === 6 && f === 2) { rows.length = 0; rows.push('road1'); if (X === 410) rows.push('mid2'); }
  panel(C, spot(f, R, 64, 1.95), f, rows.slice(0, 3));
}
export function panel({ K, S, col }, [x, z], f, rows, w = 3.1) { // rows of a direction sign on two posts, facing the drivers of side f
  const q = w * 64 / 340, n = rows.length, y0 = 2.35, y1 = y0 + n * q + .06, e = FACE[f], g = K.g; if (!n) return; const ax = f > 1, B = (a0, a1, b0, b1, y, Y, o) => ax ? g.box(x + a0, y, z + b0, x + a1, Y, z + b1, o) : g.box(x + b0, y, z + a0, x + b1, Y, z + a1, o);
  for (const s of [-1, 1]) { const a = s * w * .36; B(a - .05, a + .05, -.05, .05, .14, y1, { t: STEEL, top: false }); const [cx, cz] = ax ? [x + a, z] : [x, z + a]; col(cx - .06, cz - .06, cx + .06, cz + .06, 1.9); } B(-w / 2 - .04, w / 2 + .04, -.03, .03, y0 - .04, y1, { t: [.36, .38, .40], bot: 1 });
  rows.forEach((k, r) => { const y = y1 - .04 - (r + 1) * q; S.wall(k, e, (ax ? z : x) + (e === 0 || e === 2 ? .05 : -.05), (ax ? x : z) - w / 2, (ax ? x : z) + w / 2, y, y + q - .03); });
}

export function streetSide(C, f, i, j, R, type, use) {
  const { K, S, tree, prop, col } = C, n = K.n, g = K.g, at = (t, d) => spot(f, R, t, d), key = i * 7 + j * 3 + f * 5, busy = use === 'cbd' || use === 'shop', palm = use === 'tour' ? 1 : 0, east = i === 6 && f === 2, row = i === 6 && f === 3 || i === 5 && f === 2;
  // trees; a dense double row along x = 290 parts homes from industry
  if (row) for (let t = 9; t < 100; t += 7.4) { const [x, z] = at(t + (f === 3 ? 0 : 3.6), 1.35); tree(x, z, 0, 1.02); } else if (!east) for (const t of [12, 32.8, 74.2, 95]) { const [x, z] = at(t, 1.3); tree(x, z, palm, .85); }
  for (const t of [22.4, 53.5, 84.6]) { const [x, z] = at(t, .62); prop('lamp', x, z, LAMP[f]); }
  if ((f < 2 || busy) && use !== 'ind') for (const t of use === 'home' ? [37.5] : [37.5, 69.5]) { const [x, z] = at(t, 2.95), [a, b] = at(t + 1.7, .8); if (!(f === 3 && i === 3 && j === 2)) prop('bench', x, z, LAMP[f] + PI); if (f < 2) prop('bin', a, b); }
  // traffic signs face the drivers on this side
  const face = HEAD[f] + PI, sg = (k, t) => { const [x, z] = at(t, .55); prop(k, x, z, face); };
  if (east) { if (j !== 1) sg('sign80', 15); } else { if (i === 6 && f === 0 || key % 3 === 0) sg('sign50', 9.4); if (key % 4 === 1 && use !== 'ind') sg('signX', 100.4); }
  if (GUIDE.has(i + ',' + j + ',' + f)) guide(C, f, i, j, R);
  // bollards at busy corners, planters, containers
  if ((busy || type === 'hall') && f < 2) for (const t of [4.6, 6, 7.4, 98.2, 99.6, 101.2]) { const [x, z] = at(t, .4); prop('bollard', x, z); }
  if (busy || use === 'tour') { const [x, z] = at(43.4, 1); if (f !== 3 || type !== 'hotelA') prop('planter', x, z, LAMP[f]); }
  if (use === 'home' && f % 2 === 0) { const [x, z] = at(42.6, .95); prop('dumpster', x, z, LAMP[f]); if (type === 'res') { const [a, b] = at(44.8, .95); prop('dumpster', a, b, LAMP[f]); } }
  // fixed small things: electricity cabinet, notice board, tactile strips at the crossings
  const flat = (t0, t1, d0, d1, y, t) => { const [a, b] = at(t0, d0), [c, e] = at(t1, d1); n.flat(Math.min(a, c), Math.min(b, e), Math.max(a, c), Math.max(b, e), y, P, t); }, solid = (t0, t1, d0, d1, y0, y1, o, q = n) => { const [a, b] = at(t0, d0), [c, e] = at(t1, d1); q.box(Math.min(a, c), y0, Math.min(b, e), Math.max(a, c), y1, Math.max(b, e), o); };
  for (const [a, b] of [[.8, 3.6], [103.4, 106.2]]) flat(a, b, .22, .82, .147, [.86, .74, .36]);
  if (key % 3 === 1 && use !== 'ind') { solid(46, 47.3, 3.05, 3.5, .14, 1.4, { t: [.66, .70, .62] }, g); solid(46.62, 46.66, 3.03, 3.05, .2, 1.35, { t: DK }); const [a, b] = at(46.65, 3.28), e = f < 2 ? [.65, .23] : [.23, .65]; col(a - e[0], b - e[1], a + e[0], b + e[1], 1.4); }
  if (key % 5 === 2 && (busy || use === 'home' || use === 'pub')) { const [a, b] = at(58, 3.3), e = f < 2 ? [1.1, .05] : [.05, 1.1]; solid(56.9, 59.1, 3.25, 3.35, .75, 2.15, { t: [.30, .36, .33], bot: 1 }, g); solid(56.9, 57, 3.25, 3.35, .14, .75, { t: DK }); solid(59, 59.1, 3.25, 3.35, .14, .75, { t: DK }); col(a - e[0], b - e[1], a + e[0], b + e[1], 1.9); const [x, z] = at(58, 3.235), c = f < 2 ? x : z, w = f < 2 ? z : x; for (const s of [0, 1]) S.wall('post' + Math.floor(rnd() * 4), f, w, c - 1.02 + s * 1.05, c - .03 + s * 1.05, .95, 1.95); }
  // street names on the corner of the block
  if (f === 0 || f === 1) { const [x, z] = f ? [R[0] + 3.35, R[1] + 3.35] : [R[2] - 3.35, R[3] - 3.35], a = f ? i : i + 1, b = f ? j : j + 1, s = f ? 1 : -1; g.box(x - .04, .14, z - .04, x + .04, 3.25, z + .04, { t: STEEL }); col(x - .05, z - .05, x + .05, z + .05, 1.9);
    const X0 = Math.min(x, x + s * 1.9), Z0 = Math.min(z, z + s * 1.9); n.box(X0, 2.72, z - .02, X0 + 1.9, 3.2, z + .02, { t: STEEL }); n.box(x - .02, 2.2, Z0, x + .02, 2.68, Z0 + 1.9, { t: STEEL }); S.wall('z' + b, 0, z + .03, X0, X0 + 1.9, 2.72, 3.195); S.wall('z' + b, 1, z - .03, X0, X0 + 1.9, 2.72, 3.195); S.wall('x' + a, 2, x + .03, Z0, Z0 + 1.9, 2.2, 2.675); S.wall('x' + a, 3, x - .03, Z0, Z0 + 1.9, 2.2, 2.675); }
}

// Bus stops [i, j, f, t]. None east of x = 290: that is the drawback of the eastern plot.
const STOPS = [[0, 3, 3, 63.5], [3, 2, 3, 43.5], [4, 3, 2, 43.5], [2, 2, 0, 79], [1, 0, 0, 50], [4, 2, 1, 44], [3, 4, 1, 66], [5, 3, 0, 60], [1, 1, 2, 60]];
// one shelter with its sign post on side f of the block R, t metres along the drive
export function shelter({ S, col }, g, R, f, t) { const b = (t0, t1, d0, d1, y0, y1, o) => { const [a, c] = spot(f, R, t + t0, d0), [e, h] = spot(f, R, t + t1, d1); g.box(Math.min(a, e), y0, Math.min(c, h), Math.max(a, e), y1, Math.max(c, h), o); return [Math.min(a, e), Math.min(c, h), Math.max(a, e), Math.max(c, h)]; }, green = [.12, .30, .30];
    b(-2.3, 2.3, 1.9, 3.6, 2.5, 2.62, { t: green, bot: 1, bt: [.7, .72, .7] }); for (const s of [-2.2, 2.1]) for (const d of [3.42, 1.98]) b(s, s + .1, d, d + .1, .14, 2.5, { t: green, top: false }); b(-2.1, 2.1, 3.46, 3.5, .5, 2.3, { l: L.glassFin, t: W, u0: .02, v0: .06 }); b(-1.2, 1.4, 2.95, 3.35, .52, .6, { t: [.55, .34, .2], bot: 1 }); for (const s of [-1, 1.1]) b(s, s + .08, 3.05, 3.3, .14, .52, { t: DK, top: false });
    const [a, c, e, h] = b(1.55, 2.1, 3.38, 3.46, .55, 2.2, { t: DK }); void a; void c; void e; void h; const q = b(-2.3, 2.3, 3.4, 3.55, .14, .2, { t: green }); col(...q, 1.9); const [px, pz] = spot(f, R, t - 1.5, 3.44), [wx, wz] = f < 2 ? [px, pz] : [pz, px]; S.wall('ad2', f, wz, wx - .66, wx + .66, 1.1, 1.98);
    const o = spot(f, R, t + 3.1, .6), y = 2.2; g.box(o[0] - .04, .14, o[1] - .04, o[0] + .04, 3, o[1] + .04, { t: STEEL }); col(o[0] - .05, o[1] - .05, o[0] + .05, o[1] + .05, 1.9); const n = f < 2; for (const s of [0, 1]) S.wall('bus', n ? 2 + s : s, (n ? o[0] : o[1]) + (s ? -.05 : .05), (n ? o[1] : o[0]) - .38, (n ? o[1] : o[0]) + .38, y, y + .76); }
export function busStops({ S, col }, g) {
  return STOPS.map(([i, j, f, t]) => { const R = [XS[i] + HALF, ZS[j] + HALF, XS[i + 1] - HALF, ZS[j + 1] - HALF]; shelter({ S, col }, g, R, f, t); const w = spot(f, R, t, 2.2); return { x: w[0], z: w[1], h: LAMP[f], i, j, f }; });
}

export function roads(C, g, group, mat) {
  const { K, S, D, col, prop } = C;
  const a = [1, .99, .97]; for (let i = 0; i < 6; i++) g.flat(-452 + i * 156, -318, -452 + (i + 1) * 156, 318, 0, L.asphalt, a);
  const EX = XS[7]; for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const z = s * (318 + k * 127.4); g.flat(EX - HALF - 1.5, Math.min(z, z + s * 127.4), EX + HALF, Math.max(z, z + s * 127.4), 0, L.asphalt, a); }
  // lane markings
  const w = [.93, .92, .88], M = new Geo(), q = (x0, z0, x1, z1, t = w) => M.flat(x0, z0, x1, z1, .012, P, t), e = HALF + 4.4;
  const alongX = (x, a, b) => { q(x - .16, a, x - .04, b); q(x + .04, a, x + .16, b); for (let z = a + 1; z < b - 3; z += 8) { q(x - 3.32, z, x - 3.18, z + 3); q(x + 3.18, z, x + 3.32, z + 3); } };
  for (const x of XS) for (let j = 0; j < 5; j++) alongX(x, ZS[j] + e, ZS[j + 1] - e);
  for (const z of ZS) for (let i = 0; i < 7; i++) { const a = XS[i] + e, b = XS[i + 1] - e; q(a, z - .16, b, z - .04); q(a, z + .04, b, z + .16); for (let x = a + 1; x < b - 3; x += 8) { q(x, z - 3.32, x + 3, z - 3.18); q(x, z + 3.18, x + 3, z + 3.32); } }
  alongX(EX, ZS[5] + e, 700); alongX(EX, -478, ZS[0] - e); alongX(EX, -700, -494); // the intercity road runs on, north and south, with edge lines
  for (const s of [-1, 1]) { const x = EX + s * (HALF - .32), l = s < 0 ? ZS : [ZS[0], ZS[5]]; s < 0 ? (q(x - .07, -479, x + .07, ZS[0] - e), q(x - .07, -700, x + .07, -493)) : q(x - .07, -700, x + .07, ZS[0] - e); q(x - .07, ZS[5] + e, x + .07, 700); if (s > 0) q(x - .07, ZS[0] - 6, x + .07, ZS[5] + 6); else for (let j = 0; j < 5; j++) q(x - .07, l[j] + e, x + .07, l[j + 1] - e); }
  for (let i = 0; i < 8; i++) for (let j = 0; j < 6; j++) { const x = XS[i], z = ZS[j]; for (let k = 0; k < 10; k++) { const o = -HALF + .65 + k * 1.25; if (i < 7) q(x + HALF + .8, z + o, x + HALF + 3.6, z + o + .6); if (i > 0) q(x - HALF - 3.6, z + o, x - HALF - .8, z + o + .6); if (j < 5) q(x + o, z + HALF + .8, x + o + .6, z + HALF + 3.6); if (j > 0) q(x + o, z - HALF - 3.6, x + o + .6, z - HALF - .8); }
    if (i < 7) q(x + HALF + 4, z - HALF + .2, x + HALF + 4.4, z - .3); if (i > 0) q(x - HALF - 4.4, z + .3, x - HALF - 4, z + HALF - .2); if (j < 5) q(x + .3, z + HALF + 4, x + HALF - .2, z + HALF + 4.4); if (j > 0) q(x - HALF + .2, z - HALF - 4.4, x - .3, z - HALF - 4);
    // lane arrows: what the traffic really does from each lane (outer lane straight or right, inner lane straight or left)
    for (const [dx, dz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const ok = (a, b) => i + a >= 0 && i + a < 8 && (j + b >= 0 || i === 7 && !a) && j + b < 6; /* x = 410 goes on to the suburb in the north */ if (!ok(-dx, -dz)) continue; const st = ok(dx, dz), r = ok(-dz, dx), l = ok(dz, -dx), h = Math.atan2(dx, dz);
      for (const [k, turn, flip] of [[4.85, r, 0], [1.65, l, 1]]) for (const back of [HALF + 9, HALF + 33]) { const nm = st && turn ? 'arSR' : st ? 'arS' : turn ? 'arR' : r || l ? 'arR' : 0, fl = st || turn ? flip : r ? 0 : 1; if (nm) D.floor(nm, x - dx * back - dz * k, z - dz * back + dx * k, 1.5, 4.2, .03, h, fl); } } }
  q(EX - HALF + .2, ZS[0] - HALF - 4.4, EX - .3, ZS[0] - HALF - 4);
  { const m = M.mesh(mat, { cast: false }), mm = mat.clone(); mm.onBeforeCompile = mat.onBeforeCompile; mm.customProgramCacheKey = mat.customProgramCacheKey; mm.defines = { ...mat.defines }; mm.polygonOffset = true; mm.polygonOffsetFactor = -2; mm.polygonOffsetUnits = -4; m.material = mm; group.add(m); C.paint = mm; }
  // manholes, covers, drain grates, oil under the stop line
  const seg = (x, z, ax, L0) => { for (let k = 0; k < 2; k++) { const t = (rnd() - .5) * (L0 - 40), o = pick([-4.9, -1.5, 1.7, 4.7]); D.floor(k ? 'cover' : 'manhole', ax ? x + o : x + t, ax ? z + t : z + o, .8, .8, .024, rnd() * 6); } for (const s of [-1, 1]) for (const t of [-31, 31]) D.floor('grate', ax ? x + s * (HALF - .42) : x + t, ax ? z + t : z + s * (HALF - .42), .95, .75, .024, ax ? PI / 2 : 0); };
  for (const x of XS) for (let j = 0; j < 5; j++) seg(x, (ZS[j] + ZS[j + 1]) / 2, 1, 107); for (const z of ZS) for (let i = 0; i < 7; i++) seg((XS[i] + XS[i + 1]) / 2, z, 0, 107);

  // eastern side of the intercity road: gravel shoulder, guard rail, signs for the drivers heading north
  const X = EX + HALF; g.flat(X, -700, X + 1.6, 700, .05, L.dirt, [.80, .78, .75]); const rail = [.70, .72, .73]; for (const [a, b] of [[-338, 338]]) { g.box(X + 1.72, .50, a, X + 1.80, .82, b, { t: rail, bot: 1 }); g.box(X + 1.68, .62, a, X + 1.84, .70, b, { t: [.6, .62, .63] }); for (let z = a; z <= b; z += 4) g.box(X + 1.80, .05, z - .06, X + 1.92, .84, z + .06, { t: STEEL }); col(X + 1.7, a, X + 1.92, b, 1); }
  for (const z of [186, 54, -78, -210]) prop('sign80', X + .9, z, 0); for (const z of [146, -90]) panel({ K, S, col }, [X + 3.9, z], 3, ['road1', 'mid0'], 3.6); // northbound drivers: town to the left
  panel({ K, S, col }, [EX - 8.6, 95], 2, ['road1'], 4.4); // the big green sign before the eastern plot
  // both ends are closed for road works, so nobody meets an invisible wall
  for (const s of [-1, 1]) { const z = s > 0 ? 332 : -690; for (let k = 0; k < 8; k++) { const x = EX - HALF - 1.4 + k * 2; g.box(x, 0, z - .28, x + 1.9, .5, z + .28, { t: k % 2 ? [.93, .92, .88] : [.82, .16, .10] }); g.box(x, .5, z - .12, x + 1.9, .95, z + .12, { t: k % 2 ? [.93, .92, .88] : [.82, .16, .10] }); } col(EX - HALF - 1.4, z - .28, EX + HALF + 1.8, z + .28, 1); for (const x of [EX - 4.2, EX + 4.2]) { g.box(x - .75, 1.05, z - (s > 0 ? .16 : -.10), x + .75, 2.55, z - (s > 0 ? .10 : -.16), { t: DK }); for (const q of [-.6, .52]) g.box(x + q, .9, z - .05, x + q + .08, 1.1, z + .05, { t: DK }); S.wall('works', s > 0 ? 1 : 0, z + (s > 0 ? -.18 : .18), x - .7, x + .7, 1.1, 2.5); } for (let k = 0; k < 6; k++) prop('cone', EX - 5.4 + k * 2.1, z - s * (3 + (k % 2) * 1.2)); }
  void CREAM; void CONC; void T; void WALK;
}
