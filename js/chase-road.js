// The long road of mission 4, before and after the valley: open country downstream (south) and a wood upstream (north),
// the speed limits, and the other cars. Local coordinates as in chase-valley.js: north (-z) is upstream.
import { Geo, L, P, rnd, pick, ridge, rod, wire, Signs, person, place, WOOD, WHITE, STEEL, DARK, TIN } from './wave-kit.js?v=6bd219d';
import { house } from './wave-village.js?v=6bd219d';
import { PROPS, speed30 } from './propgeo.js?v=6bd219d';

export const SOUTH = 1180, NORTH = -740, FROM_S = 1100, FROM_N = -640; // ends of the road; where the player enters from each side
const ZONES = [[-300, 'road', 80], [90, 'city', 50], [250, 'sub', 30], [520, 'city', 50], [1e9, 'road', 80]], zone = z => ZONES.find(q => z < q[0]); // open road, fields, neighbourhood, bridge, open road
export const pace = z => zone(z)[1];
const GREENS = [[.38, .62, .22], [.52, .66, .26], [.80, .72, .30], [.34, .56, .22], [.44, .62, .26], [.72, .66, .34], [.60, .70, .28]];

// a tuft of grass or a flower: a few leaning blades
export const tuft = (g, x, z, h, c, w = .05, m = 4) => { for (let i = 0; i < m; i++) { const a = rnd() * 6.28, u = Math.cos(a), q = Math.sin(a), k = h * (.7 + rnd() * .5), X = x + u * .1, Z = z + q * .1, t = k * .4; g.face([X - q * w, 0, Z + u * w], [X + q * w, 0, Z - u * w], [X + u * t, k, Z + q * t], [X + u * t, k, Z + q * t], P, c.map(v => v * (.8 + rnd() * .4)), 12.8, 1); } };

export function buildRoad(C, group, { sx, rx, VX, Y }) {
  const { phone, K, people } = C, tree = (x, z, k, s) => { if (Math.abs(x - rx(z)) > 7.5) C.trees.push([x, z, k, s, rnd() * 6]); }, n = k => Math.round(phone ? k * .55 : k);
  // each stretch is a mesh of its own, so that only what is near the camera is drawn
  const part = (z0, z1, f) => { const g = new Geo(), S = new Signs(C.signs); K.use(g, g); f(g, S);
    for (let z = 1184; z > z0; z -= 34) { if (z > z1 || (z <= 300 && z > -300)) continue; const x = rx(z) + 6.4, X = rx(z - 34) + 6.4; g.cyl(x, z, 0, 7.4, .13, .09, 6, P, WOOD, { cap: false }); g.box(x - .8, 6.8, z - .06, x + .8, 6.92, z + .06, { t: WOOD }); for (const e of [-.7, 0, .7]) wire(g, [x + e, 7, z], [X + e, 7, z - 34], .7, [.12, .12, .13], .02, 4); }
    const w = () => z0 + rnd() * (z1 - z0), len = z1 - z0;
    for (let k = 0; k < n(len * .55); k++) { const z = w(), e = rnd() < .5 ? -1 : 1, x = sx(z) + e * (5.4 + rnd() * 1.8), c = pick([[.42, .54, .24], [.58, .58, .30], [.34, .48, .22]]); if (Math.abs(z - 400) < 3) continue; for (let i = 0; i < 4; i++) { const a = rnd() * 6.28, X = x + Math.cos(a) * .3, Q = z + Math.sin(a) * .4, h = .8 + rnd() * 1.1, u = Math.cos(a) * .06, q = Math.sin(a) * .06, t = .16 * h; g.face([X - u, -.6, Q - q], [X + u, -.6, Q + q], [X + u * .3 + t * Math.cos(a), -.6 + h, Q + q * .3 + t * Math.sin(a)], [X - u * .3 + t * Math.cos(a), -.6 + h, Q - q * .3 + t * Math.sin(a)], P, c.map(v => v * (.8 + rnd() * .4)), 12.8, 1); } }
    for (let k = 0; k < n(len * .34); k++) { const z = w(), x = rx(z) + (rnd() < .5 ? -1 : 1) * (5.6 + rnd() * 5); tuft(g, x, z, .3 + rnd() * .4, pick([[.36, .46, .16], [.52, .50, .22], [.30, .42, .14]]), .06, 6); }
    group.add(g.mesh(C.mat)); if (S.p.length) group.add(S.mesh()); };
  const post = (g, f, z, d) => { const q = new Geo(); f(q); g.add(q, rx(z) + d * 5.3, 0, z, d > 0 ? 0 : Math.PI); }, // a speed sign on the right side of the road; d = 1 for cars going north
    board = (g, S, key, z, d, w = 6.4) => { const x = rx(z) + d * 8.8; S.put(key, x, 3.1, z + d * .07, w, w * .28, d > 0 ? 0 : Math.PI); g.box(x - w / 2, 3.1 - w * .14, z - .05, x + w / 2, 3.1 + w * .14, z + .05, { t: STEEL }); for (const e of [-w * .3, w * .3]) g.box(x + e - .06, 0, z - .04, x + e + .06, 3.1, z + .04, { t: STEEL }); };
  const plot = (g, x0, z0, x1, z1, i, h = .5) => { const c = GREENS[i % GREENS.length]; g.flat(x0, z0, x1, z1, .025, L.dirt, [.86, .68, .48]); for (let u = x0 + .8; u < x1 - .3; u += phone ? 2.1 : 1.6) ridge(g, 1, z0 + .5, z1 - .5, u, 1, h * (.85 + rnd() * .3), .02, L.grass, c.map(q => q * (.9 + rnd() * .2))); };
  const farm = (g, S, x, z, h) => { const [q, s] = house(K, { w: 11, d: 7.5, h: 3.2, roof: 'hip', porch: 1, t: [.95, .90, .80], door: [.12, .36, .32], sh: [.12, .36, .32] }); place(g, q, x, z, h, S, s); };

  // ---- downstream: bridge to the hot houses ----
  part(262, 640, (g, S) => {
    plot(g, 16, 280, 58, 372, 0); plot(g, 62, 280, 106, 372, 2, .8); plot(g, 16, 420, 60, 470, 3); plot(g, -122, 270, -66, 360, 4); plot(g, -122, 368, -66, 470, 5, .7); plot(g, -118, 486, -64, 560, 1); farm(g, S, 28, 392, -Math.PI / 2);
    // the cow shed, and cows that come to drink
    for (const x of [22, 34, 46]) for (const z of [540, 552, 564, 576, 588]) g.box(x - .12, 0, z - .12, x + .12, 4.4, z + .12, { t: STEEL }); g.gable(21, 539, 47, 589, 4.4, 2.2, L.metal, TIN, 1, [.8, .8, .78], L.metal, .8); g.flat(20, 537, 48, 591, .03, L.dirt, [.78, .66, .50]); for (const x of [21.4, 46.6]) for (const y of [.6, 1.1]) g.box(x - .03, y, 540, x + .03, y + .07, 588, { t: STEEL, bot: 1 });
    const cow = (x, z, h, y = 0, down = 0) => { const q = new Geo(), w = rnd() < .6 ? [.93, .92, .88] : [.42, .26, .16], b = w[0] > .8 ? [.10, .09, .09] : [.36, .22, .14], p = [.86, .62, .56]; q.box(-.34, .72, -.95, .34, 1.42, .85, { t: w, bot: 1 }); q.box(-.35, .9, -.55, .35, 1.43, .05, { t: b }); q.box(-.35, 1.0, .4, .35, 1.43, .8, { t: b }); for (const [a, c] of [[-.22, -.8], [.22, -.8], [-.22, .66], [.22, .66]]) q.box(a - .09, 0, c - .09, a + .09, .76, c + .09, { t: w }); const v = down ? .25 : 1.32; q.box(-.15, Math.min(v, .95) + .1, .8, .15, 1.4, 1.12, { t: b }); q.box(-.17, v, 1.0, .17, v + .36, 1.6, { t: w, bot: 1 }); q.box(-.12, v, 1.58, .12, v + .24, 1.72, { t: p }); q.box(-.3, v + .3, 1.02, .3, v + .37, 1.12, { t: b }); q.box(-.16, .58, -.5, .16, .74, -.1, { t: p, bot: 1 }); g.add(q, x, y, z, h); };
    for (let i = 0; i < 6; i++) { const z = 546 + i * 8.5; cow(sx(z) + 8.2 + rnd() * .5, z, -Math.PI / 2 + rnd() * .5 - .25, 0, 1); } for (const [x, z, h] of [[-12, 556, 1.2], [-9.5, 574, 2.6], [-14, 590, .4], [-11, 604, -1], [28, 550, 0], [40, 566, 3], [30, 580, 1.4]]) cow(x, z, h);
    for (let z = 536; z < 616; z += 4) { const x = rx(z) - 7.4; g.box(x - .06, 0, z - .06, x + .06, 1.15, z + .06, { t: WOOD }); for (const y of [.5, .95]) rod(g, [x, y, z], [rx(z + 4) - 7.4, y, z + 4], .03, WOOD); }
    post(g, PROPS.sign50.build, 524, 1); post(g, PROPS.sign80.build, 516, -1); post(g, speed30, 254, 1); post(g, PROPS.sign50.build, 246, -1); board(g, S, 'hood', 300, 1);
  });
  part(640, 1200, (g, S) => {
    // hot houses that are watered from the stream, with a pump and a pipe under the road
    const W0 = 660, W1 = 748; for (let i = 0; i < 6; i++) { const x = 21 + i * 11, r = 4.6; g.flat(x - r, W0, x + r, W1, .03, L.dirt, [.80, .62, .44]); const pt = k => { const a = k / 7 * Math.PI; return [x - Math.cos(a) * r, .2 + Math.sin(a) * 3.7]; }; for (let k = 0; k < 7; k++) { const [a, b] = pt(k), [c, d] = pt(k + 1); g.face([a, b, W1], [c, d, W1], [c, d, W0], [a, b, W0], P, [.90, .94, .92].map(v => v * (.86 + k % 2 * .08)), 12.8, 1); for (const z of [W0, W1]) g.face([x, .2, z], [a, b, z], [c, d, z], [c, d, z], P, [.78, .86, .82], 12.8, 1); } g.box(x - 1.1, .03, W1, x + 1.1, 2.4, W1 + .08, { t: [.30, .44, .36] }); for (let z = W0; z <= W1; z += 11) for (let k = 0; k < 7; k++) rod(g, [...pt(k), z], [...pt(k + 1), z], .05, [.62, .66, .66]); }
    board(g, S, 'green', 772, 1, 6); { const z = 764, x = sx(z) + 10; g.box(x - 1.5, 0, z - 1.4, x + 1.5, 2.5, z + 1.4, { l: L.plaster, k: 6, t: [.86, .84, .78], tl: L.metal, tt: TIN }); g.bar(0, x - 6.4, x - 1.4, z, .55, .16, 8, P, [.16, .34, .56]); rod(g, [x - 6.4, .6, z], [x - 7, -1, z], .15, [.16, .34, .56]); g.bar(0, x + 1.4, rx(z) - 5, z, .35, .14, 8, P, [.16, .34, .56]); g.bar(0, rx(z) + 5, 17, z, .35, .14, 8, P, [.16, .34, .56]); g.bar(1, W1, z, 17, .35, .14, 8, P, [.16, .34, .56]); g.bar(0, 17, 78, W1 + 2, .35, .12, 7, P, [.16, .34, .56]); }
    // orchard, fields, a tractor
    for (let i = 0; i < 7; i++) for (let j = 0; j < 14; j++) { const x = 17 + i * 6.4, z = 800 + j * 7.2; g.bush(x, .5, z, 1.7, 2.5, [.24, .44, .18], 6); g.cyl(x, z, 0, .7, .14, .12, 4, P, WOOD, { cap: false }); if ((i + j) % 2) for (let k = 0; k < 4; k++) { const a = rnd() * 6.28, y = 1 + rnd() * 1.2; g.box(x + Math.cos(a) * 1.5 - .1, y, z + Math.sin(a) * 1.5 - .1, x + Math.cos(a) * 1.5 + .1, y + .2, z + Math.sin(a) * 1.5 + .1, { t: [.96, .52, .08] }); } } g.flat(13, 796, 60, 900, .02, L.dirt, [.88, .72, .52]);
    plot(g, 16, 920, 66, 1010, 5, .8); plot(g, 16, 1040, 66, 1150, 0); plot(g, 70, 920, 120, 1010, 1); plot(g, 70, 1040, 120, 1150, 3); farm(g, S, 30, 1025, -Math.PI / 2); for (const [i, z] of [660, 760, 860, 960, 1060].entries()) plot(g, -124, z, -66, z + 88, i + 1, .4 + i % 2 * .4);
    { const q = new Geo(), r = [.16, .46, .22]; q.box(-.45, .9, -.2, .45, 1.6, 1.7, { t: r }); q.box(-.8, .8, -1.5, .8, 1.5, -.2, { t: r }); q.box(-.7, 1.5, -1.3, .7, 2.7, -.1, { l: L.glassDark, k: 5, tl: P, tt: WHITE }); for (const e of [-1, 1]) { q.bar(0, e * 1.0 - .2, e * 1.0 + .2, -.85, .85, .85, 12, P, DARK); q.bar(0, e * .8 - .13, e * .8 + .13, 1.2, .5, .5, 10, P, DARK); } g.add(q, 40, 0, 968, Math.PI); g.box(38.4, .3, 972, 41.6, .7, 973.4, { t: [.72, .20, .10] }); }
    for (let i = 0; i < 9; i++) { const x = 74 + i % 3 * 7, z = 812 + Math.floor(i / 3) * 14; g.bar(0, x - .7, x + .7, z, .8, .8, 12, P, [.86, .72, .36]); }
    post(g, PROPS.sign80.build, 1082, 1);
  });

  // ---- upstream: a wood around clean water ----
  part(-760, -290, (g, S) => {
    board(g, S, 'reserve', -585, -1, 6.4); post(g, PROPS.sign80.build, -622, -1); post(g, PROPS.sign50.build, -296, -1); post(g, PROPS.sign80.build, -304, 1);
    for (let i = 0; i < 26; i++) { const z = -300 - rnd() * 430, r = .35 + rnd() * .6; g.bush(sx(z) + (rnd() - .5) * 7, -1.1, z, r, r * 1.3, [.52, .52, .50], 5); } // stones in the water
    for (const z of [-440, -455, -470]) { const x = rx(z) - 13 - rnd() * 3; g.box(x - .9, .7, z - .4, x + .9, .78, z + .4, { t: WOOD, bot: 1 }); for (const e of [-.75, .75]) { g.box(x - .9, .42, z + e - .14, x + .9, .48, z + e + .14, { t: WOOD, bot: 1 }); g.box(x + e - .05, 0, z - .7, x + e + .05, .7, z + .7, { t: WOOD }); } }
    for (const [x, z, c] of [[17, -470, [.92, .46, .12]], [22, -481, [.18, .46, .66]], [16, -490, [.86, .78, .24]]]) { const a = [x - 1.6, 0, z - 2], b = [x + 1.6, 0, z - 2], d = [x + 1.6, 0, z + 2], e = [x - 1.6, 0, z + 2], t = [x, 1.9, z - 2], u = [x, 1.9, z + 2]; g.face(a, t, u, e, P, c, 12.8, 1); g.face(b, t, u, d, P, c.map(v => v * .8), 12.8, 1); g.face(a, b, t, t, P, c.map(v => v * .6), 12.8, 1); }
    for (let k = 0; k < n(260); k++) { const z = -300 - rnd() * 440, x = rx(z) + (rnd() < .5 ? -1 : 1) * (7 + rnd() * 12); tuft(g, x, z, .34, [.30, .42, .14], .04, 2); g.cyl(x, z, .28, .42, .03, .13, 5, P, pick([[.86, .12, .08], [.94, .76, .12], [.72, .42, .80], [.94, .92, .88]]), {}); }
  });
  for (let z = -300; z > -735; z -= phone ? 12 : 8) { for (const q of [rx(z) + 11 + rnd() * 12, rx(z) + 26 + rnd() * 30, sx(z) - 12 - rnd() * 10, sx(z) - 28 - rnd() * 34]) if (rnd() < .82 && !(z < -460 && z > -500 && q > 8 && q < 28)) tree(q, z + rnd() * 6, rnd() < .55 ? 0 : 1, 1.1 + rnd() * .7); if (rnd() < .4 && (z > -430 || z < -482)) tree(sx(z) + 9.5 + rnd() * 3, z, 0, 1 + rnd() * .4); }
  for (let z = 270; z < 1170; z += 21) { if (Math.abs(z - 400) < 9) continue; for (const e of [-1, 1]) if (rnd() < .62 && !(e > 0 && ((z > 534 && z < 612) || Math.abs(z - 764) < 10))) tree(sx(z) + e * (9.8 + rnd() * 2.4), z + rnd() * 6, rnd() < .75 ? 0 : 1, 1 + rnd() * .5); }
  for (let z = 280; z < 1170; z += 19) if (rnd() < .7 && !(z > 505 && z < 625) && !(z > 640 && z < 800) && Math.abs(z - 300) > 16) tree(rx(z) + 10.5 + rnd() * 2, z, rnd() < .8 ? 0 : 1, .9 + rnd() * .4); // along the road
  for (const [x, z] of [[19, 404], [40, 380], [38, 402], [44, 1016], [20, 1034], [42, 1036], [54, 530], [56, 560], [18, 780], [60, 780]]) tree(x, z, rnd() < .8 ? 0 : 1, 1 + rnd() * .35);
  const add = (x, z, h, o) => { const q = person(x + VX, z, h, o); q.y = Y; people.push(q); };
  add(rx(-440) - 11.6, -441, -1, { k: 8, clip: 'talk' }); add(rx(-455) - 12, -453.6, 2, { k: 1, clip: 'idle' }); add(rx(-470) - 11.8, -470, -1.2, { k: 11, clip: 'talk' }); add(-9, -462, 1, { kid: 1, clip: 'run' }); add(sx(764) + 13, 767, 1, { k: 4, clip: 'idle' }); add(20, 756, -1.5, { k: 12, clip: 'talk' }); add(20, 596, -1.4, { k: 2, clip: 'idle' });
}

// ---- the other cars on the road: they come towards the player, or drive ahead of him, and keep to the limit ----
export function roadCars(W, { rx, slope, VX }) {
  const tr = W.traffic, l = []; let dir = 0;
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), base = (z, d) => slope(z) + (d > 0 ? Math.PI : 0), lane = (z, d) => VX + rx(z) - d * 1.9;
  const put = (c, z, d) => { Object.assign(c, { z, x: VX + rx(z) - d * 1.9, h: slope(z) + (d > 0 ? Math.PI : 0), v: zone(z)[2] * .85 / 3.6, a: 0, on: true, y: .07 }); Object.assign(c.vip, { d, hurt: 0, dx: 0, dh: 0 }); c.body = c.dent = null; c.wreck = c.hz = c.hazard = c.stun = 0; c.pitch = c.roll = 0; };
  const move = (c, dt, pl) => { // called from traffic.step, before the crash check
    const o = c.vip; if (!c.on) return; if (c.body) { o.hurt = .001; return; } // crash.js moves it now
    let v = zone(c.z)[2] * .9 / 3.6, s = 99; for (const q of [pl, tr.vip, ...l]) { if (!q || q === c || q.on === false) continue; const e = (q.z - c.z) * o.d; if (e > 0 && e < s && Math.abs(q.x - lane(q.z, o.d)) < 2.2) s = e; }
    if (o.hurt) { // it stands where the crash left it, with hazard lights; after a while it drives on, if it still can
      c.v = c.a = 0; c.hz = 1; o.hurt += dt; const dh = wrap(c.h - base(c.z, o.d)); if (o.hurt < 7 || s < 14 || Math.abs(dh) > .6 || (c.dent && c.dent[2] > .42)) return; o.dx = c.x - lane(c.z, o.d); o.dh = dh + Math.atan(o.dx / 7) * o.d; o.hurt = c.hz = 0; }
    if (s < 70) v = Math.min(v, Math.sqrt(Math.max(0, s - 8.5) * 6)); const a = Math.max(-7 * dt, Math.min(2 * dt, v - c.v)); c.v += a; c.a = a / dt; c.z += o.d * c.v * dt; { const k = Math.exp(-c.v * dt / 7); o.dx *= k; o.dh *= k; } c.x = lane(c.z, o.d) + o.dx; c.h = base(c.z, o.d) + o.dh - Math.atan(o.dx / 7) * o.d; c.spin += c.v * dt / (c.r || .33);
  };
  const free = (z, me) => z > NORTH + 8 && z < SOUTH - 8 && l.every(q => q === me || !q.on || Math.abs(q.z - z) > 42), hide = c => { c.on = false; c.x = 0; c.z = -9999; };
  return {
    start(d) { dir = d; this.stop(); for (const kd of W.phone ? [1, 4, 0] : [1, 4, 0, 2]) { const c = tr.hand(kd, move); if (c) l.push(c); } const p = W.player; l.forEach((c, i) => { const z = p.z + dir * [150, 270, 390, 95][i], k = i === 3 ? dir : -dir; if (free(z, c)) put(c, z, k); else hide(c); }); },
    stop() { for (const c of l) { const i = c.body ? W.crash.bodies.indexOf(c.body) : -1; if (i >= 0) W.crash.drop(c.body, i); hide(c); c.vip = null; c.seg = null; c.body = c.dent = null; c.wreck = 0; } l.length = 0; },
    step() { const p = W.player; for (const c of l) { const s = c.on ? (c.z - p.z) * dir : -999; if (c.body || (s > -75 && s < 520 && c.z > NORTH && c.z < SOUTH)) continue; const z = p.z + dir * (330 + rnd() * 130), k = rnd() < .75 ? -dir : dir; if (free(z, c)) put(c, z, k); else hide(c); } },
  };
}
