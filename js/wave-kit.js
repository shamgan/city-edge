// Shared parts of mission 3 "the wave": small houses, yards, stalls, signs, standing people. (owner: world builder)
import * as T from '../vendor/three.module.min.js?v=c4c9351';
import { Geo } from './city-geo.js?v=c4c9351';
import { L, rnd, pick } from './materials.js?v=c4c9351';
import { makeKit } from './city-kit.js?v=c4c9351';
import { SignGeo } from './city-signs.js?v=c4c9351';
import { crowdData } from './veh-crowd.js?v=c4c9351';

export const P = L.plain, nop = () => {}, frame = () => new Promise(r => setTimeout(r, 0));
export const BRICK = [.80, .43, .30], BLOCK = [.74, .73, .71], CONC = [.70, .68, .65], WOOD = [.46, .32, .21], IRON = [.42, .30, .24], TIN = [.80, .79, .77], RUST = [.74, .52, .40], WHITE = [.93, .91, .86], DARK = [.10, .10, .11], STEEL = [.55, .57, .58];
export const DOORS = [[.10, .34, .52], [.12, .42, .34], [.62, .20, .14], [.80, .56, .14], [.34, .22, .42], [.42, .28, .17]];
export const CLOTHS = [[.86, .30, .22], [.95, .74, .24], [.18, .48, .62], [.92, .90, .84], [.34, .58, .36], [.62, .28, .50], [.24, .28, .46], [.94, .56, .40]];
export const PLASTER = [[.93, .86, .72], [.90, .78, .60], [.86, .66, .50], [.95, .92, .84], [.72, .82, .80], [.88, .72, .62]];
export const makeK = phone => makeKit({ col: nop, shade: nop, parked: nop, prop: nop, S: new SignGeo(), phone });
export const fwd = h => [Math.sin(h), Math.cos(h)], lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

// a strip of ground along a line of points; w = width, or a function of the point's number
export function strip(g, pts, w, y, l, t, side = 0) {
  const e = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], q = Math.hypot(dx, dz), W = typeof w === 'function' ? w(i) : w, n = [dz / q, -dx / q]; return [[p[0] + n[0] * (side + W / 2), y, p[1] + n[1] * (side + W / 2)], [p[0] + n[0] * (side - W / 2), y, p[1] + n[1] * (side - W / 2)]]; });
  for (let i = 1; i < e.length; i++) { const k = g.p.length / 3; for (const v of [e[i - 1][0], e[i - 1][1], e[i][1], e[i][0]]) { g.p.push(...v); g.n.push(0, 1, 0); g.u.push(v[0] / 12.8, -v[2] / 12.8); g.l.push(l); g.c.push(...t); } g.i.push(k, k + 1, k + 2, k, k + 2, k + 3); }
}
// long low ridge (crop row, furrow, bund) along z or along x
export function ridge(g, ax, a0, a1, b, w, h, y, l, t) {
  const f = ax ? (u, v, q) => [b + u, y + q, v] : (u, v, q) => [v, y + q, b + u], s = Math.hypot(w / 2, h), n1 = h / s, n2 = w / 2 / s, m = (a1 - a0) / 6;
  if (ax) { g.quad(f(w / 2, a1, 0), f(w / 2, a0, 0), f(0, a0, h), f(0, a1, h), [n1, n2, 0], 0, 0, m, .1, l, t); g.quad(f(-w / 2, a0, 0), f(-w / 2, a1, 0), f(0, a1, h), f(0, a0, h), [-n1, n2, 0], 0, 0, m, .1, l, t); } else { g.quad(f(w / 2, a0, 0), f(w / 2, a1, 0), f(0, a1, h), f(0, a0, h), [0, n2, n1], 0, 0, m, .1, l, t); g.quad(f(-w / 2, a1, 0), f(-w / 2, a0, 0), f(0, a0, h), f(0, a1, h), [0, n2, -n1], 0, 0, m, .1, l, t); }
}
// thin rod between two points (wire, iron bar, leg)
export function rod(g, a, b, r, t, l = P) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], up = Math.abs(d[1]) > Math.hypot(d[0], d[2]); const o = up ? [[r, 0, 0], [0, 0, r]] : [[0, r, 0], (() => { const q = Math.hypot(d[0], d[2]) || 1; return [-d[2] / q * r, 0, d[0] / q * r]; })()]; for (const v of o) g.face([a[0] - v[0], a[1] - v[1], a[2] - v[2]], [a[0] + v[0], a[1] + v[1], a[2] + v[2]], [b[0] + v[0], b[1] + v[1], b[2] + v[2]], [b[0] - v[0], b[1] - v[1], b[2] - v[2]], l, t, 12.8, 1); }
export function wire(g, a, b, sag, t = [.12, .12, .13], r = .02, n = 5) { let p = a; for (let i = 1; i <= n; i++) { const u = i / n, q = [lerp(a[0], b[0], u), lerp(a[1], b[1], u) - sag * 4 * u * (1 - u), lerp(a[2], b[2], u)]; g.face([p[0], p[1] - r, p[2]], [q[0], q[1] - r, q[2]], [q[0], q[1] + r, q[2]], [p[0], p[1] + r, p[2]], P, t, 12.8, 1); p = q; } }

// window with frame and shutters, on side f of the rectangle R
export function win(g, K, R, f, a, y, w, h, o = {}) {
  const t = o.t || [.30, .22, .16]; K.fbox(g, R, f, a - w / 2 - .07, a + w / 2 + .07, y - .07, y + h + .07, 0, .035, { t });
  K.fbox(g, R, f, a - w / 2, a + w / 2, y, y + h, .02, .045, { l: L.glassDark, k: 5, u0: Math.floor(rnd() * 4) * .25 + .035, v0: Math.floor(rnd() * 4) * .25 + .09, top: false, m: [1, 2, 4, 8][f] });
  K.fbox(g, R, f, a - .025, a + .025, y, y + h, .04, .06, { t }); K.fbox(g, R, f, a - w / 2 - .12, a + w / 2 + .12, y - .13, y - .05, 0, .12, { t: CONC });
  if (o.sh) for (const s of [-1, 1]) K.fbox(g, R, f, a + s * (w / 2 + .05 + w / 4) - w / 4 + .02, a + s * (w / 2 + .05 + w / 4) + w / 4 - .02, y - .04, y + h + .04, .01, .06, { t: o.sh });
  if (o.bars) for (let i = 1; i < 5; i++) K.fbox(g, R, f, a - w / 2 + w * i / 5 - .012, a - w / 2 + w * i / 5 + .012, y, y + h, .07, .09, { t: DARK, top: false });
}
export function door(g, K, R, f, a, y, w, h, t, open) { K.fbox(g, R, f, a - w / 2 - .09, a + w / 2 + .09, y, y + h + .1, 0, .05, { t: WHITE.map(v => v * .86) }); K.fbox(g, R, f, a - w / 2, a + w / 2, y, y + h, .02, .07, { t: open ? [.13, .10, .08] : t }); if (open) K.fbox(g, R, f, a - w / 2 - .06, a - w / 2, y, y + h, .06, w * .9, { t }); else { for (const q of [.12, .56]) K.fbox(g, R, f, a - w * .36, a + w * .36, y + h * q, y + h * (q + .34), .06, .085, { t: t.map(v => v * .8), top: false }); K.fbox(g, R, f, a + w * .34, a + w * .40, y + 1, y + 1.06, .08, .12, { t: [.8, .7, .4] }); } K.fbox(g, R, f, a - w / 2 - .25, a + w / 2 + .25, y - .3, y, 0, .5, { t: CONC }); }

// clay water jar, bucket, plastic drum, roof tank, satellite dish, washing line, bench
export const jar = (g, x, z, y = 0, s = 1, t = [.72, .40, .26]) => { g.cyl(x, z, y, y + .28 * s, .13 * s, .24 * s, 8, P, t, { cap: false }); g.cyl(x, z, y + .28 * s, y + .5 * s, .24 * s, .1 * s, 8, P, t, { cap: false }); g.cyl(x, z, y + .5 * s, y + .58 * s, .1 * s, .14 * s, 8, P, t.map(v => v * .8)); };
export const drum = (g, x, z, y, t = [.14, .34, .60], r = .3, h = .9) => { g.cyl(x, z, y, y + h, r, r, 8, P, t, { ct: t.map(v => v * .7) }); g.cyl(x, z, y + h * .48, y + h * .54, r + .02, r + .02, 8, P, t.map(v => v * .8), { cap: false }); };
export const tank = (g, x, z, y, t = [.09, .09, .10]) => { g.box(x - .5, y, z - .5, x + .5, y + .25, z + .5, { l: L.paver, k: 5, t: BLOCK }); g.cyl(x, z, y + .25, y + 1.35, .52, .52, 9, P, t, { dome: .22 }); g.cyl(x, z, y + .75, y + .82, .55, .55, 9, P, t.map(v => v * 1.6 + .02), { cap: false }); };
export const dish = (g, x, z, y, h) => { const s = Math.sin(h), c = Math.cos(h), n = 8, C = [x + s * .12, y + .72, z + c * .12]; rod(g, [x, y, z], [x, y + .75, z], .03, STEEL); const pt = i => { const a = i / n * 6.283, r = .36, u = Math.cos(a) * r, v = Math.sin(a) * r; return [C[0] + c * u + s * (.14 - v * .35), C[1] + .1 + v * .9, C[2] - s * u + c * (.14 - v * .35)]; }; for (let i = 0; i < n; i += 2) g.face(C, pt(i), pt(i + 1), pt(i + 2), P, [.86, .86, .84], 12.8, 1); rod(g, C, [C[0] + s * .4, C[1] + .14, C[2] + c * .4], .012, DARK); };
export function laundry(g, a, b, y = 1.75) { const n = Math.max(2, Math.floor(Math.hypot(b[0] - a[0], b[1] - a[1]) / .72)), at = u => [lerp(a[0], b[0], u), y - .14 * 4 * u * (1 - u), lerp(a[1], b[1], u)]; wire(g, [a[0], y, a[1]], [b[0], y, b[1]], .14, [.8, .8, .76], .012, 4); for (let i = 0; i < n; i++) { if (rnd() < .14) continue; const p = at((i + .16) / n), q = at((i + .86) / n), h = pick([.5, .7, .95, 1.1]); g.face([p[0], p[1] - h, p[2]], [q[0], q[1] - h * (.94 + rnd() * .08), q[2]], q, p, P, pick(CLOTHS), 12.8, 1); } }
export const bench = (g, R, K, f, a, w = 1.5, t = WOOD) => { K.fbox(g, R, f, a - w / 2, a + w / 2, .42, .48, .1, .5, { t, bot: 1 }); for (const s of [-1, 1]) K.fbox(g, R, f, a + s * (w / 2 - .15) - .04, a + s * (w / 2 - .15) + .04, 0, .42, .14, .46, { t }); };
export const plantPot = (g, x, z, y = 0, c = [.86, .26, .30]) => { g.cyl(x, z, y, y + .3, .14, .19, 7, P, pick([[.72, .40, .26], [.80, .78, .72], [.2, .42, .56]])); g.bush(x, y + .28, z, .26, .5, [.30, .48, .20], 5); g.bush(x + .05, y + .52, z, .16, .24, c, 4); };

// signs: one small canvas, Hebrew, invented names
const SIGNS = [['clinic', 'מרפאת הכפר', '#f7f7f2', '#b3261e', 1], ['school', 'בית הספר', '#1d5c8c', '#fff', 1], ['foodplant', 'מפעל המזון של הכפר', '#2f6b3c', '#fff', 1], ['power', 'תחנת החשמל', '#12395c', '#ffd34d', 1],
  ['phones', 'תיקון טלפונים', '#ffcf33', '#1b1b1b', 1], ['fruit', 'פירות וירקות', '#2e7d3a', '#fff', 1], ['grocery', 'מכולת השכונה', '#c8342b', '#fff', 1], ['tailor', 'תופרת', '#7a3f86', '#fff', 0], ['barber', 'מספרה', '#1c6f8a', '#fff', 0], ['bakery', 'פיתות חמות', '#e8a33a', '#3b2109', 0],
  ['pots', 'כלי בית', '#f2efe6', '#1d4f7a', 0], ['clothes', 'בגדים', '#d6496b', '#fff', 0], ['build', 'חומרי בניין', '#454b50', '#ffd34d', 0], ['bikes', 'תיקון אופניים', '#f4f1e8', '#b03a1e', 0], ['tea', 'תה ופנקייקים', '#286a5b', '#fff', 0], ['danger', 'סכנה! מתח גבוה', '#ffd21f', '#111', 0], ['charge', 'טעינת טלפון', '#fff', '#256b2e', 0], ['spice', 'תבלינים', '#8a4b1f', '#fff', 0], ['plant', 'מפעל המזון: דרוש עובד', '#2f6b3c', '#fff', 1]];
export function waveSigns(list = SIGNS) {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 672; const c = cv.getContext('2d'), at = {}; c.textAlign = 'center'; c.textBaseline = 'middle';
  list.forEach(([k, s, bg, fg, big], i) => { const w = 341, h = 96, x = i % 3 * w, y = Math.floor(i / 3) * h; at[k] = [x + 3, y + 3, w - 6, h - 6]; c.fillStyle = bg; c.fillRect(x, y, w, h); c.strokeStyle = fg; c.lineWidth = 3; c.strokeRect(x + 9, y + 9, w - 18, h - 18); c.fillStyle = fg; let z = 58; do c.font = big ? `700 ${z}px SignB, SignA, Arial` : `800 ${z * .86}px SignA, Arial`; while (c.measureText(s).width > w - 46 && --z > 20); c.fillText(s, x + w / 2, y + h / 2 + 3); });
  const map = new T.CanvasTexture(cv); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4; return { at, mat: new T.MeshStandardMaterial({ map, roughness: .6, side: T.DoubleSide }) };
}
export class Signs { // collects sign boards for one mesh: put(key, x, y, z of the middle, width, height, heading of its face)
  constructor(sheet) { this.s = sheet; this.p = []; this.n = []; this.u = []; this.i = []; }
  put(key, x, y, z, w, h, a) { const [q, r, sw, sh] = this.s.at[key], c = Math.cos(a), s = Math.sin(a), k = this.p.length / 3; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { this.p.push(x + c * u * w / 2, y + v * h / 2, z - s * u * w / 2); this.n.push(s, 0, c); this.u.push((q + (u + 1) / 2 * sw) / 1024, 1 - (r + (1 - v) / 2 * sh) / 672); } this.i.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  mesh() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); g.setIndex(this.i); const m = new T.Mesh(g, this.s.mat); m.receiveShadow = true; m.matrixAutoUpdate = false; return m; }
}
// copy a house built at the origin (front to +z) to its place, with its signs [[key, x, y, z, w, h, side heading]]
export function place(g, q, x, z, h, S, signs, y = 0) { g.add(q, x, y, z, h); const s = Math.sin(h), c = Math.cos(h); for (const [k, a, b, d, w, e, o = 0] of signs || []) S.put(k, x + a * c + d * s, y + b, z - a * s + d * c, w, e, h + o); }

// ---- people ----
const KID = [14, 15], MEN = [0, 1, 2, 3, 4, 5, 6], WOMEN = [7, 8, 9, 10, 11, 12, 13]; let turn = 0;
export function person(x, z, h, o = {}) { const kid = !!o.kid, k = o.k ?? (kid ? KID[turn++ % 2] : (turn++ % 2 ? pick(MEN) : pick(WOMEN))), f = crowdData().av[k].f, tint = () => Math.floor((.25 + rnd() * .7) * 8) + rnd() * .98, m = o.clip || 'idle'; return { on: true, x, y: o.y ?? .07, z, h, k, f, kid, s: kid ? .84 + rnd() * .16 : .95 + rnd() * .08, clip: m + (f ? 'F' : 'M'), t: rnd() * 12, rate: 1, t1: rnd() < .8 ? tint() : 0, t2: rnd() < .5 ? tint() : 0, ...(o.more || {}) }; }
export const setClip = (o, c) => { const n = c + (o.f ? 'F' : 'M'); if (o.clip !== n) { o.clip = n; } };
export { Geo, L, rnd, pick, T };
