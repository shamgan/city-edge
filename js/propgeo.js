// Shapes of loose street objects. Local space: standing on y=0, front towards +z. (owner: city agent)
import { L } from './materials.js?v=1cbe0b4';
import { Geo } from './city-geo.js?v=1cbe0b4';
const DK = [.16, .17, .18], WOOD = [.55, .34, .2], POLE = [.24, .28, .29], ZINC = [.60, .62, .63], WHITE = [.95, .95, .93], RED = [.80, .07, .06], BLACK = [.05, .05, .05], BLUE = [.05, .22, .55];
const P = L.plain;
// upright plates facing +z at depth z
const rect = (g, x0, y0, x1, y1, z, t) => g.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, 1], 0, 0, .1, .1, P, t);
const fan = (g, pts, z, t, n = 1) => { const k = g.p.length / 3; for (const [x, y] of pts) { g.p.push(x, y, z); g.n.push(0, 0, n); g.u.push(0, 0); g.l.push(P); g.c.push(...t); } for (let i = 1; i < pts.length - 1; i++) n > 0 ? g.i.push(k, k + i, k + i + 1) : g.i.push(k, k + i + 1, k + i); };
const ring = (y, r, s) => Array.from({ length: s }, (_, i) => [Math.cos(i / s * 6.28319) * r, y + Math.sin(i / s * 6.28319) * r]);
const pole = (g, h, t = ZINC) => g.cyl(0, 0, 0, h, .045, .045, 5, P, t, { cap: false });
// digits built from strokes, because loose signs share the city material and cannot carry lettering from the sign sheet
const SEG = { 5: 'tamcb'.split(''), 0: 'tablc'.split('').concat('r'), 8: 'tamrclb'.split(''), 3: 'tmrcb'.split('') };
function digit(g, d, x, y, w, h, z, t) { const q = w * .27, H = h / 2; for (const s of SEG[d]) { if (s === 't') rect(g, x, y + h - q, x + w, y + h, z, t); if (s === 'b') rect(g, x, y, x + w, y + q, z, t); if (s === 'm') rect(g, x, y + H - q / 2, x + w, y + H + q / 2, z, t); if (s === 'a') rect(g, x, y + H, x + q, y + h, z, t); if (s === 'r') rect(g, x + w - q, y + H, x + w, y + h, z, t); if (s === 'l') rect(g, x, y, x + q, y + H, z, t); if (s === 'c') rect(g, x + w - q, y, x + w, y + H, z, t); } }
const speed = a => g => { const y = 2.55; pole(g, 2.6); fan(g, ring(y, .40, 14), .055, RED); fan(g, ring(y, .40, 14), .045, ZINC, -1); fan(g, ring(y, .31, 14), .062, WHITE); digit(g, a, -.215, y - .15, .19, .30, .070, BLACK); digit(g, 0, .025, y - .15, .19, .30, .070, BLACK); };
export const speed30 = speed(3);
export function noEntry(g) { const y = 2.4; pole(g, 2.5); fan(g, ring(y, .36, 14), .055, RED); fan(g, ring(y, .36, 14), .045, ZINC, -1); rect(g, -.26, y - .07, .26, y + .07, .064, WHITE); }
export function giveWay(g) { const y = 2.45, T = r => [[0, y - r], [r * .87, y + r * .5], [-r * .87, y + r * .5]]; pole(g, 2.5); fan(g, T(.46), .055, RED); fan(g, T(.46), .045, ZINC, -1); fan(g, T(.29), .062, WHITE); }
// r = collision radius, m = mass in kg (what it takes to knock it over), h = height, cast: 0 = too small to need a shadow
export const PROPS = {
  lamp: { r: .16, m: 180, h: 7.4, build(g) { g.cyl(0, 0, 0, .9, .15, .13, 6, P, POLE, { cap: false }); g.cyl(0, 0, .9, 7.3, .085, .06, 5, P, POLE, { cap: false }); g.box(-.05, 7.2, -.05, .05, 7.32, 1.95, { t: POLE }); g.box(-.24, 7.1, 1.5, .24, 7.24, 2.3, { t: [.98, .95, .85] }); } },
  lantern: { r: .13, m: 90, h: 4.1, build(g) { g.cyl(0, 0, 0, 3.7, .06, .045, 5, P, POLE, { cap: false }); g.box(-.04, 3.62, 0, .04, 3.7, .5, { t: POLE }); g.cyl(0, .5, 3.4, 3.72, .2, .12, 6, P, [.97, .94, .84]); } }, // low lamp of a quiet street
  bench: { r: .8, m: 60, h: 1, build(g) { for (const z of [-.25, .02]) g.box(-.9, .41, z, .9, .47, z + .23, { t: WOOD }); for (const y of [.58, .78]) g.box(-.9, y, .24, .9, y + .14, .29, { t: WOOD, m: 3 }); for (const x of [-.8, .72]) g.box(x, 0, -.2, x + .08, .41, .26, { t: DK, top: false }); } },
  bin: { r: .32, m: 25, h: .95, build(g) { g.cyl(0, 0, .06, .86, .26, .29, 6, P, [.2, .36, .34], { cap: false }); g.cyl(0, 0, .86, .98, .32, .24, 6, P, DK); } },
  sign50: { r: .07, m: 22, h: 3, build: speed(5) },
  sign80: { r: .07, m: 22, h: 3, build: speed(8) },
  signX: { r: .07, m: 22, h: 3, build(g) { const y = 2.5; pole(g, 2.6); rect(g, -.36, y - .36, .36, y + .36, .055, BLUE); fan(g, [[-.36, y - .36], [-.36, y + .36], [.36, y + .36], [.36, y - .36]], .045, ZINC, -1); fan(g, [[-.29, y - .26], [.29, y - .26], [0, y + .27]], .062, WHITE); fan(g, ring(y + .10, .045, 6), .07, BLACK); fan(g, [[-.045, y - .06], [.05, y - .06], [.035, y + .05], [-.03, y + .05]], .07, BLACK); fan(g, [[-.13, y - .20], [-.07, y - .20], [.02, y - .05], [-.04, y - .05]], .07, BLACK); fan(g, [[.07, y - .20], [.13, y - .20], [.05, y - .05], [-.01, y - .05]], .07, BLACK); } },
  bollard: { r: .12, m: 45, h: .85, cast: 0, build(g) { g.cyl(0, 0, 0, .8, .08, .075, 6, P, POLE, { dome: .05 }); g.cyl(0, 0, .62, .72, .083, .083, 6, P, [.92, .90, .82], { cap: false }); } },
  planter: { r: .62, m: 260, h: 1.1, build(g) { g.box(-.6, 0, -.6, .6, .52, .6, { t: [.78, .74, .68], tl: L.dirt, tt: [.6, .5, .4] }); g.bush(-.15, .5, .1, .42, .62, [.5, .7, .42], 5); g.bush(.3, .5, -.2, .3, .42, [.95, .50, .62], 4); } },
  table: { r: .95, m: 32, h: 2.7, build(g) { const c = [.86, .84, .80]; g.cyl(0, 0, .70, .74, .42, .42, 6, P, c); g.cyl(0, 0, 0, 2.35, .035, .035, 3, P, POLE, { cap: false }); g.cyl(0, 0, 2.15, 2.65, 1.45, .06, 8, P, [.93, .88, .76], { cap: false }); for (const s of [-1, 1]) { g.box(s * .78 - .2, .42, -.2, s * .78 + .2, .47, .2, { t: WOOD }); g.box(s * .97 - .025, .47, -.2, s * .97 + .025, .9, .2, { t: WOOD }); for (const z of [-.17, .13]) g.box(s * .78 - .16, 0, z, s * .78 - .12, .42, z + .04, { t: DK, top: false, m: 3 }); } } },
  stand: { r: .85, m: 40, h: 1.1, build(g) { const c = [[.85, .20, .12], [.95, .62, .12], [.42, .62, .18], [.90, .82, .25], [.45, .22, .42], [.72, .30, .15]]; g.box(-.9, 0, -.35, .9, .5, .35, { t: WOOD }); for (let i = 0; i < 6; i++) { const x = -.88 + (i % 3) * .6, z = i > 2 ? .28 : -.10, y = i > 2 ? .78 : .56; g.box(x, y - .2, z - .28, x + .56, y, z + .1, { t: [.62, .46, .28], tt: c[i] }); } } },
  dumpster: { r: .85, m: 140, h: 1.35, build(g) { const c = [.16, .34, .24]; g.box(-.85, .18, -.5, .85, 1.1, .5, { t: c, top: false }); g.quad([-.88, 1.1, .54], [.88, 1.1, .54], [.88, 1.32, -.54], [-.88, 1.32, -.54], [0, .98, .2], 0, 0, .1, .1, P, [.12, .27, .19]); g.box(-.85, 1.1, -.5, .85, 1.3, -.46, { t: c }); for (const x of [-.7, .58]) g.box(x, 0, -.4, x + .12, .2, .4, { t: DK, top: false }); } },
  cone: { r: .2, m: 3, h: .7, cast: 0, build(g) { g.box(-.2, 0, -.2, .2, .04, .2, { t: [.9, .32, .08] }); g.cyl(0, 0, .04, .7, .14, .025, 7, P, [.95, .34, .08]); g.cyl(0, 0, .3, .45, .098, .068, 7, P, WHITE, { cap: false }); } },
  barrier: { r: .95, m: 55, h: 1, build(g) { for (let i = 0; i < 4; i++) g.box(-1 + i * .5, 0, -.2, -.5 + i * .5, .95, .2, { t: i % 2 ? WHITE : [.85, .16, .10] }); } },
};
