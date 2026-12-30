// The police: a car that is called when somebody drives wildly. It starts out of sight on the way the player came from, follows the same way,
// pulls up beside a car that does not stop, and holds it. The rest of the traffic sees it as an ordinary car. (used by trouble.js)
import { XS, ZS } from './city.js?v=6410fc2';
import { route } from './ui.js?v=6410fc2';
import { acc } from './access.js?v=6410fc2';
const hyp = Math.hypot, ang = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), STEP = 2.5;
export class Police {
  constructor(W) { this.W = W; this.state = 'off'; this.trail = []; this.path = []; this.i = 0; this.c = this.car = null; this.hold = false; this.far = 0; this.t = this.ran = this.grab = 0; this.time = 0; }
  get on() { return this.state !== 'off'; }
  // the car is fetched at the first offence, so that whoever drives well never loads it
  async load(words) { if (this.car || this.loading) return; this.loading = true; try { const own = await import('./veh-own.js?v=6410fc2'), car = await own.family('police', words); car.root.rotation.order = 'YXZ'; car.root.visible = false; car.passenger.visible = true; this.W.scene.add(car.root); this.car = car; } catch (e) { this.loading = false; } }
  call() { if (this.on) return; this.state = 'wait'; this.t = this.ran = this.grab = this.lost = 0; }
  off() { const c = this.c; if (c) { if (c.body) { const B = this.W.crash.bodies, i = B.indexOf(c.body); if (i >= 0) B.splice(i, 1); c.body = null; } c.vip = null; c.ghost = false; c.on = false; c.x = 0; c.z = -9999; c.v = 0; } this.c = null; this.state = 'off'; this.grab = 0; if (this.car) this.car.root.visible = false; }

  // where the player has driven: a point every few metres. A jump to another place starts it again
  record(P) { const l = this.trail, q = l[l.length - 1], d = q ? hyp(P.x - q[0], P.z - q[1]) : 99; if (q && d > 14) { this.trail = [[P.x, P.z]]; if (this.on) this.off(); return; } if (d < STEP) return; l.push([P.x, P.z]); if (this.c) this.path.push([P.x, P.z]); if (l.length > 420) l.shift(); }
  seen(x, z) { const e = this.W.cam.matrixWorld.elements, dx = x - e[12], dz = z - e[14], d = hyp(dx, dz); return d < 150 && -(dx * e[8] + dz * e[10]) > d * .3; }
  empty(x, z, r = 7) { return !this.W.traffic.cars.some(c => c.on && hyp(c.x - x, c.z - z) < r); }
  wall(x, z, m = 1.1) { for (const o of this.W.grid.near(x, z)) if (o.r ? hyp(o.x - x, o.z - z) < o.r + m : x > o.x0 - m && x < o.x1 + m && z > o.z0 - m && z < o.z1 + m) return true; return false; }
  clear(ax, az, bx, bz) { const n = Math.ceil(hyp(bx - ax, bz - az) / 1.6); for (let i = 1; i < n; i++) if (this.wall(ax + (bx - ax) * i / n, az + (bz - az) * i / n)) return false; return true; }

  start() { // the first place on the player's own way that is far enough, out of sight and free
    const P = this.W.player, l = this.trail, D = q => hyp(q[0] - P.x, q[1] - P.z); let k = -1; for (let i = l.length - 24; i >= 0; i--) if (D(l[i]) > 66 && !this.seen(...l[i]) && this.empty(...l[i])) { k = i; break; }
    let path = k >= 0 ? l.slice(k) : null;
    const lay = r => { const o = []; for (let i = 1; i < r.length; i++) { const [ax, az] = r[i - 1], [bx, bz] = r[i], L = hyp(bx - ax, bz - az), n = Math.max(1, Math.round(L / STEP)), sx = -(bz - az) / (L || 1) * 1.7, sz = (bx - ax) / (L || 1) * 1.7; for (let j = 0; j < n; j++) o.push([ax + (bx - ax) * j / n + sx, az + (bz - az) * j / n + sz]); } return o; }; // points along a line of corners, on its right-hand side
    if (!path && !(P.town && P.town.far) && Math.abs(P.z) < 335 && P.x < 440) { let b = null; for (const x of XS) for (const z of ZS) { const q = [x, z], d = D(q); if (d < 70 || d > 190 || this.seen(x, z) || !this.empty(x, z, 9)) continue; if (!b || d < b.d) b = { d, q }; } if (b) path = lay(route(P.x, P.z, ...b.q).reverse()); }
    if (!path && this.t > 1.6 && this.way) { const w = this.way(); if (w && w.length > 1) { const o = lay([...w].reverse()); let i = o.length - 1; while (i >= 0 && !(D(o[i]) > (this.seen(...o[i]) ? 105 : this.t < 4 ? 60 : 32) && this.empty(...o[i]))) i--; if (i >= 0) path = o.slice(i); } } // outside the city: towards the player, from where the way leads
    if (!path && this.t > 9 && l.length > 14) { let m = 0; l.forEach((q, i) => { if (D(q) > D(l[m])) m = i; }); if (D(l[m]) > 26) path = l.slice(m); }
    if (!path || path.length < 4) return; const T = this.W.traffic, far = q => (q.on ? hyp(q.x - P.x, q.z - P.z) : 1e6), c = T.cars.filter(q => q.kd === 0 && !q.vip && !q.temp && !q.rush && !q.body).sort((a, b) => far(b) - far(a))[0]; if (!c) return;
    Object.assign(c, { vip: { hand: 1, move: (o, dt) => this.move(o, dt) }, seg: null, body: null, dent: null, wreck: 0, on: true, ghost: true, x: path[0][0], z: path[0][1], h: Math.atan2(path[3][0] - path[0][0], path[3][1] - path[0][1]), v: 14, a: 0, y: 0, pitch: 0, roll: 0, idle: 0 }); this.c = c; this.path = path.slice(); this.i = 0; this.side = 0; this.jam = 0; this.state = 'chase'; this.t = 0;
  }

  // driving: called by the traffic for this car, before the crash module looks at it
  move(c, dt) {
    if (c.body) return; if (this.hold || this.state === 'halt') { c.v = this.state === 'halt' ? Math.max(0, c.v - 14 * dt) : 0; c.x += Math.sin(c.h) * c.v * dt; c.z += Math.cos(c.h) * c.v * dt; return; }
    const P = this.W.player, l = this.path, d = hyp(P.x - c.x, P.z - c.z), slow = Math.abs(P.speed) < 3, s = Math.sin(P.h), k = Math.cos(P.h); let i = this.i, gx, gz, stop = false;
    for (let j = l.length - 1; j > i; j--) if (Math.abs(l[j][0] - c.x) < 5 && hyp(l[j][0] - c.x, l[j][1] - c.z) < 4.6) { i = j; break; } this.i = i; const left = (l.length - i) * STEP;
    if (d < 34 && this.clear(c.x, c.z, P.x, P.z)) { // in sight: behind a car that stops, beside one that does not
      if (slow || d > 17) { const a = [P.x - s * 11.4, P.z - k * 11.4], b = [P.x + s * 8, P.z + k * 8], q = hyp(a[0] - c.x, a[1] - c.z) < hyp(b[0] - c.x, b[1] - c.z) + 1 ? a : b; [gx, gz] = q; stop = slow; }
      else { let e = this.e || 1; const at = m => [P.x + k * 3.4 * m + s * 2.5, P.z - s * 3.4 * m + k * 2.5], bad = m => { const q = at(m); return this.wall(...q, 1.3) || this.W.traffic.cars.some(o => o !== c && o.on && hyp(o.x - q[0], o.z - q[1]) < 4.2); }; if (bad(e) && !bad(-e)) e = -e; this.e = e; [gx, gz] = bad(e) ? [P.x - s * 6.6, P.z - k * 6.6] : at(e); }
    } else { const look = 5 + c.v * .42; let j = i, m = 0; while (j < l.length - 1 && m < look) { m += hyp(l[j + 1][0] - l[j][0], l[j + 1][1] - l[j][1]); j++; } [gx, gz] = l[Math.min(j, l.length - 1)] || [P.x, P.z]; }
    // how fast: slower where the way turns, quick while nobody sees it, and never into the player
    let top = left > 130 || d > 120 ? 40 : 33; { let m = 0, a = 0, h = c.h; for (let j = i; j < l.length - 1 && m < 8 + c.v * .9; j++) { const q = Math.atan2(l[j + 1][0] - l[j][0], l[j + 1][1] - l[j][1]); a = Math.max(a, Math.abs(ang(q - h))); m += STEP; } if (d > 20) top = Math.min(top, a > .9 ? 9.5 : a > .45 ? 15 : a > .22 ? 24 : 99); }
    const G = hyp(gx - c.x, gz - c.z), along = P.vx * Math.sin(c.h) + P.vz * Math.cos(c.h); let v = d < 34 ? Math.min(top, Math.max(0, along) + Math.sqrt(2 * 6 * Math.max(0, G - (stop ? .6 : 0)))) : top; if (stop && G < 1.4) v = 0; if (slow && !stop) v = Math.min(v, Math.sqrt(2 * 7 * Math.max(0, d - 11))); // something stands between them: it still stops at a distance
    // other cars on the way: round them, on the side that is free
    const H = Math.sin(c.h), K = Math.cos(c.h); if (d > 13) { const o = []; for (const q of this.W.traffic.cars) { if (q === c || !q.on) continue; const X = q.x - c.x, Z = q.z - c.z, f = X * H + Z * K; if (f < 1 || f > 11 + c.v * .95) continue; o.push([f, X * K - Z * H, (q.w || 1) + 1.15 + (q.len > 6 ? .8 : 0), q.v || 0]); } const free = m => !o.some(q => Math.abs(q[1] - m) < q[2]) && !this.wall(c.x + H * 9 + K * m, c.z + K * 9 - H * m, 1.3) && !this.wall(c.x + H * 4 + K * m, c.z + K * 4 - H * m, 1.2);
      let want = 0; if (!free(0) && this.jam > -1) { want = [1.7, -1.7, 3.3, -3.3, 5, -5, 6.6, -6.6].find(free); if (want === undefined) { want = 0; this.jam += dt; v = Math.min(v, Math.max(3, ...o.filter(q => q[0] < 13).map(q => q[3] + 2))); if (this.jam > 2.2) this.jam = -3; } } if (this.jam < 0) this.jam = Math.min(0, this.jam + dt); this.side += (want - this.side) * Math.min(1, dt * 3.4); gx += K * this.side; gz -= H * this.side; } else this.side *= 1 - Math.min(1, dt * 3);
    const dh = ang(Math.atan2(gx - c.x, gz - c.z) - c.h), lim = Math.min(2.5, 15 / Math.max(3, c.v)) * Math.min(1, c.v / 2.5); if (Math.abs(dh) > 1.2) v = Math.min(v, 5); const w = clamp(dh * 5.5, -lim, lim), near = stop && G < 1.4;
    c.v += clamp(v - c.v, -15 * dt, 10.5 * dt); if (!near) c.h += w * dt; c.x += Math.sin(c.h) * c.v * dt; c.z += Math.cos(c.h) * c.v * dt; c.st = (c.st || 0) + (clamp(w * 2.8 / Math.max(2, c.v), -.5, .5) - (c.st || 0)) * Math.min(1, dt * 8); c.spin += c.v * dt / .36; c.roll = clamp(c.v * w * .003, -.05, .05); c.y = P.ground(c.x, c.z);
    if (this.wall(c.x, c.z, .7) && l[i]) { const q = l[Math.min(l.length - 1, i + 1)]; c.x += (q[0] - c.x) * Math.min(1, dt * 4); c.z += (q[1] - c.z) * Math.min(1, dt * 4); } // never inside a wall
    this.still = c.v < 1 && d > 16 ? (this.still || 0) + dt : 0; if (this.still > 2.5) { this.still = 0; const q = l[Math.min(l.length - 1, i + 5)]; if (q) { c.x = q[0]; c.z = q[1]; } }
  }

  // one step of the pursuit. Returns 'held' when the player is caught, 'lost' when the police gave up
  step(dt) {
    const P = this.W.player; if (!this.hold) this.record(P); if (!this.on || this.hold) return null; if (this.state === 'wait') { this.t += dt; if (this.t > .8 && this.car) this.start(); return null; } if (this.state === 'halt') return null;
    const c = this.c; if (!c || !c.on) { this.state = 'wait'; this.c = null; this.t = 0; return null; } this.t += dt; const d = this.far = hyp(P.x - c.x, P.z - c.z), v = Math.abs(P.speed); if (this.t > 4 && v > 5) this.ran += dt;
    this.grab = clamp(this.grab + dt * (d < (v < 3 ? 13.4 : 9.6) ? (v < 3 ? (c.v < 4 || c.body ? 1.1 : .5) : .34) : -.2), 0, 1); this.lost = d > 210 ? this.lost + dt : 0;
    if (this.grab >= 1) { this.state = 'halt'; return 'held'; } if (this.lost > 7 || this.t > 80) return 'lost'; return null;
  }
  draw(dt) {
    const c = this.c, m = this.car; if (!m) return; m.root.visible = !!c && c.on; if (!c) return; { const e = this.W.cam.position, s = Math.sin(c.h), k = Math.cos(c.h), x = e.x - c.x, z = e.z - c.z; if (e.y < 4 && Math.abs(x * s + z * k) < 3 && Math.abs(x * k - z * s) < 1.7) m.root.visible = false; } /* the camera stands in it */ this.time += dt; const b = c.body; m.root.position.set(c.x, b ? c.y : this.W.player.ground(c.x, c.z) + .01, c.z); m.root.rotation.set(0, c.h, 0); m.lean.rotation.set(c.pitch || 0, 0, c.roll || 0);
    for (const w of m.wheels) { w.spin.rotation.x = c.spin; if (w.front) w.steer.rotation.y = c.st || 0; } const t = this.time * 2.2 % 1, k = q => (acc.calm ? .7 : .12 + 1.1 * Math.max(0, Math.sin((t + q) * Math.PI * 2))); m.mats.beacon.userData.lit.set(k(0), k(.5));
  }
}
