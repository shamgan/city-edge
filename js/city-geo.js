// Geometry collector: every shape gets a texture layer, a tint and metric uv (12.8 m per tile), and one block becomes one mesh.
import * as T from '../vendor/three.module.min.js?v=d85abd8';
import { L } from './materials.js?v=d85abd8';

export class Geo {
  constructor() { this.p = []; this.n = []; this.u = []; this.l = []; this.c = []; this.i = []; }
  quad(a, b, c, d, n, u0, v0, u1, v1, l, t) {
    const k = this.p.length / 3; this.p.push(...a, ...b, ...c, ...d);
    for (let q = 0; q < 4; q++) { this.n.push(n[0], n[1], n[2]); this.l.push(l); this.c.push(t[0], t[1], t[2]); }
    this.u.push(u0, v0, u1, v0, u1, v1, u0, v1); this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  // axis-aligned box. o: l side layer, t tint, tl top layer, tt top tint, k metres per tile, v0, top=false, bot=1 underside, m = sides to draw (1 south, 2 north, 4 east, 8 west)
  box(x0, y0, z0, x1, y1, z1, o) {
    const { l = L.plain, t = [1, 1, 1], k = 12.8, u0 = 0 } = o, vk = o.vk || k, v0 = o.v0 ?? 0, v1 = v0 + (y1 - y0) / vk, w = (x1 - x0) / k, d = (z1 - z0) / k, m = o.m ?? 15;
    if (m & 1) this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], u0, v0, u0 + w, v1, l, t);
    if (m & 2) this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], u0, v0, u0 + w, v1, l, t);
    if (m & 4) this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], u0, v0, u0 + d, v1, l, t);
    if (m & 8) this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], u0, v0, u0 + d, v1, l, t);
    if (o.top !== false) this.flat(x0, z0, x1, z1, y1, o.tl ?? (l > 8.5 ? l : L.roof), o.tt || (l === L.plain ? t : [1, 1, 1]), o.tk || 12.8);
    if (o.bot) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], x0 / 12.8, z0 / 12.8, x1 / 12.8, z1 / 12.8, L.plain, o.bt || t);
  }
  flat(x0, z0, x1, z1, y, l, t, k = 12.8) { this.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], [0, 1, 0], x0 / k, -z1 / k, x1 / k, -z0 / k, l, t); }
  cyl(x, z, y0, y1, r0, r1, s, l, t, o = {}) {
    const k = o.k || 12.8, sl = (r0 - r1) / Math.max(.01, y1 - y0), b = this.p.length / 3;
    for (let i = 0; i <= s; i++) { const a = i / s * 6.28319, c = Math.cos(a), q = Math.sin(a), m = Math.hypot(1, sl);
      for (const [r, y, v] of [[r0, y0, 0], [r1, y1, (y1 - y0) / k]]) { this.p.push(x + c * r, y, z + q * r); this.n.push(c / m, sl / m, q / m); this.u.push(i / s * Math.max(1, Math.round(6.28 * r0 / k)), v); this.l.push(l); this.c.push(...t); } }
    for (let i = 0; i < s; i++) { const a = b + i * 2; this.i.push(a, a + 1, a + 3, a, a + 3, a + 2); }
    if (o.cap !== false) { const c0 = this.p.length / 3; this.p.push(x, y1 + (o.dome || 0), z); this.n.push(0, 1, 0); this.u.push(0, 0); this.l.push(o.cl ?? l); this.c.push(...(o.ct || t)); for (let i = 0; i <= s; i++) { const a = i / s * 6.28319; this.p.push(x + Math.cos(a) * r1, y1, z + Math.sin(a) * r1); this.n.push(0, 1, 0); this.u.push(Math.cos(a) * r1 / 12.8, Math.sin(a) * r1 / 12.8); this.l.push(o.cl ?? l); this.c.push(...(o.ct || t)); if (i) this.i.push(c0, c0 + i + 1, c0 + i); } }
  }
  tri(a, b, c, n, l, t) { const k = this.p.length / 3; this.p.push(...a, ...b, ...c); for (let q = 0; q < 3; q++) { this.n.push(...n); this.l.push(l); this.c.push(...t); } this.u.push(a[0] / 12.8 + a[2] / 12.8, a[1] / 12.8, b[0] / 12.8 + b[2] / 12.8, b[1] / 12.8, c[0] / 12.8 + c[2] / 12.8, c[1] / 12.8); this.i.push(k, k + 1, k + 2); }
  hip(x0, z0, x1, z1, y, h, l, t) { // hipped roof, eaves at y
    const w = x1 - x0, d = z1 - z0, a = Math.min(w, d) / 2, s = Math.hypot(a, h), ny = a / s, nh = h / s, q = 6.4;
    const long = w >= d, r0 = long ? [x0 + a, y + h, (z0 + z1) / 2] : [(x0 + x1) / 2, y + h, z0 + a], r1 = long ? [x1 - a, y + h, (z0 + z1) / 2] : [(x0 + x1) / 2, y + h, z1 - a];
    const A = [x0, y, z0], B = [x1, y, z0], C = [x1, y, z1], D = [x0, y, z1];
    const sq = (p, p2, r2, r, n, len, off) => { const k = this.p.length / 3; this.p.push(...p, ...p2, ...r2, ...r); for (let i = 0; i < 4; i++) { this.n.push(...n); this.l.push(l); this.c.push(...t); } this.u.push(0, 0, len / q, 0, (len - off) / q, s / q, off / q, s / q); this.i.push(k, k + 1, k + 2, k, k + 2, k + 3); };
    if (long) { sq(D, C, r1, r0, [0, ny, nh], w, a); sq(B, A, r0, r1, [0, ny, -nh], w, a); sq(C, B, r1, r1, [nh, ny, 0], d, a); sq(A, D, r0, r0, [-nh, ny, 0], d, a); }
    else { sq(C, B, r0, r1, [nh, ny, 0], d, a); sq(A, D, r1, r0, [-nh, ny, 0], d, a); sq(D, C, r1, r1, [0, ny, nh], w, a); sq(B, A, r0, r0, [0, ny, -nh], w, a); }
  }
  // free quad: normal from the points, metric uv, both = also the back side
  face(a, b, c, d, l, t, k = 12.8, both) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], q = Math.hypot(...n) || 1, U = Math.hypot(...u) / k, V = Math.hypot(...v) / k;
    this.quad(a, b, c, d, n.map(e => e / q), 0, 0, U, V, l, t); if (both) this.quad(b, a, d, c, n.map(e => -e / q), 0, 0, U, V, l, t);
  }
  // round bar lying along x (ax=0) or z (ax=1) from a0 to a1; b = the other axis, y = height
  bar(ax, a0, a1, b, y, r, s, l, t) {
    const P = (a, w) => { const c = Math.cos(w), q = Math.sin(w); return ax ? [[b + c * r, y + q * r, a], [c, q, 0]] : [[a, y + q * r, b + c * r], [0, q, c]]; };
    const k = this.p.length / 3; for (let i = 0; i <= s; i++) for (const a of [a0, a1]) { const [p, n] = P(a, i / s * 6.28319); this.p.push(...p); this.n.push(...n); this.u.push(0, 0); this.l.push(l); this.c.push(...t); }
    for (let i = 0; i < s; i++) { const q = k + i * 2; ax ? this.i.push(q, q + 2, q + 3, q, q + 3, q + 1) : this.i.push(q, q + 3, q + 2, q, q + 1, q + 3); }
    for (const [a, e] of [[a0, -1], [a1, 1]]) { const c = this.p.length / 3, n = ax ? [0, 0, e] : [e, 0, 0]; for (let i = 0; i < s; i++) { this.p.push(...P(a, i / s * 6.28319)[0]); this.n.push(...n); this.u.push(0, 0); this.l.push(l); this.c.push(...t); } for (let i = 1; i < s - 1; i++) (e > 0) === !!ax ? this.i.push(c, c + i, c + i + 1) : this.i.push(c, c + i + 1, c + i); }
  }
  // a lumpy crown: s = points round it. The shape and the shade differ from bush to bush
  crown(x, y, z, r, h, t, s = 7) {
    const b = this.p.length / 3, n = Math.max(4, Math.round(s * .72)), f = x * 1.7 + z * 2.3, lump = (a, e) => 1 + .13 * Math.sin(a * 2 + f + e * 2.1) + .10 * Math.sin(a * 3 - f * 1.3 + e * 3.7) + .06 * Math.sin(a * 5 + f * 2.1 - e * 5), P = [];
    for (let j = 0; j <= n; j++) { const e = -.62 + (j / n) * (Math.PI / 2 + .62), w = Math.cos(e), v = (Math.sin(e) + .58) / 1.58; for (let i = 0; i <= s; i++) { const a = i / s * 6.28319 + j * .35, q = lump(i === s ? j * .35 : a, e), R = r * w * q; P.push([x + Math.cos(a) * R, y + h * v * (.90 + .10 * q), z + Math.sin(a) * R, a, w, e]); } }
    for (const [X, Y, Z, a, w, e] of P) { const ny = Math.sin(e) * r / h + .25, m = Math.hypot(w, ny) || 1, sh = .62 + .50 * Math.max(0, (Y - y) / h) + .07 * Math.sin(a * 4 + f + e * 6); this.p.push(X, Y, Z); this.n.push(Math.cos(a) * w / m, ny / m, Math.sin(a) * w / m); this.u.push(a / 6.28319 * Math.max(1, Math.round(2.1 * r)), (Y - y) / 3); this.l.push(L.grass); this.c.push(t[0] * sh, t[1] * sh, t[2] * sh); }
    for (let j = 0; j < n; j++) for (let i = 0; i < s; i++) { const q = b + j * (s + 1) + i, o = q + s + 1; this.i.push(q, o, o + 1); if (j < n) this.i.push(q, o + 1, q + 1); }
  }
  bush(x, y, z, r, h, t = [.62, .78, .5], s = 6) { this.crown(x, y, z, r, h, [t[0] * 1.12, t[1] * 1.12, t[2] * 1.05], s + 1); }
  gable(x0, z0, x1, z1, y, h, l, t, ax, wt = t, wl = L.plain, o = .5) { // pitched roof, ridge along x (ax=0) or z (ax=1), o = overhang
    if (ax) { const c = (x0 + x1) / 2, e = -h / (c - x0) * o; this.face([x1 + o, y + e, z1 + o], [x1 + o, y + e, z0 - o], [c, y + h, z0 - o], [c, y + h, z1 + o], l, t, 6.4, 1); this.face([x0 - o, y + e, z0 - o], [x0 - o, y + e, z1 + o], [c, y + h, z1 + o], [c, y + h, z0 - o], l, t, 6.4, 1); this.tri([x0, y, z1], [x1, y, z1], [c, y + h, z1], [0, 0, 1], wl, wt); this.tri([x1, y, z0], [x0, y, z0], [c, y + h, z0], [0, 0, -1], wl, wt); }
    else { const c = (z0 + z1) / 2, e = -h / (c - z0) * o; this.face([x0 - o, y + e, z1 + o], [x1 + o, y + e, z1 + o], [x1 + o, y + h, c], [x0 - o, y + h, c], l, t, 6.4, 1); this.face([x1 + o, y + e, z0 - o], [x0 - o, y + e, z0 - o], [x0 - o, y + h, c], [x1 + o, y + h, c], l, t, 6.4, 1); this.tri([x1, y, z1], [x1, y, z0], [x1, y + h, c], [1, 0, 0], wl, wt); this.tri([x0, y, z0], [x0, y, z1], [x0, y + h, c], [-1, 0, 0], wl, wt); }
  }
  add(o, x, y, z, h = 0) { // copy another shape, turned by h around the vertical
    const k = this.p.length / 3, s = Math.sin(h), c = Math.cos(h); for (let i = 0; i < o.p.length; i += 3) { this.p.push(x + o.p[i] * c + o.p[i + 2] * s, y + o.p[i + 1], z - o.p[i] * s + o.p[i + 2] * c); this.n.push(o.n[i] * c + o.n[i + 2] * s, o.n[i + 1], -o.n[i] * s + o.n[i + 2] * c); }
    for (const e of o.u) this.u.push(e); for (const e of o.l) this.l.push(e); for (const e of o.c) this.c.push(e); for (const e of o.i) this.i.push(e + k);
  }
  mesh(mat, o = {}) {
    const g = new T.BufferGeometry(), F = (a, n) => new T.BufferAttribute(new Float32Array(a), n);
    g.setAttribute('position', F(this.p, 3)); g.setAttribute('normal', F(this.n, 3)); g.setAttribute('uv', F(this.u, 2)); g.setAttribute('layer', F(this.l, 1)); g.setAttribute('tint', F(this.c, 3));
    g.setIndex(this.p.length / 3 > 65535 ? new T.BufferAttribute(new Uint32Array(this.i), 1) : new T.BufferAttribute(new Uint16Array(this.i), 1));
    const m = new T.Mesh(g, mat); m.castShadow = o.cast !== false; m.receiveShadow = true; m.matrixAutoUpdate = false; return m;
  }
}
