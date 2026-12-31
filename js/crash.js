// Crashes: contacts of the player's car and of every car it has hit, damage, debris, knocked-over objects. (owner: crash agent)
import { KINDS } from './vehicles.js?v=d85abd8';
import { clamp, smooth, C, S, boxBox, boxCircle, solve, push, soft, tyres } from './crash-phys.js?v=d85abd8';
import { Fx, BITS } from './crash-fx.js?v=d85abd8';
import { Damage } from './crash-damage.js?v=d85abd8';
const R = Math.random, abs = Math.abs, hyp = Math.hypot, turn = a => Math.atan2(Math.sin(a), Math.cos(a));
const MASS = [[11, 2.5, 12000], [6, 2.42, 9000], [4.7, 1.94, 2200], [0, 1.84, 1300]]; // length from, width, kg; a car's own w (half width) and KINDS mass win
const TOUCH = 3, GAP = 1.2; // closing speed that counts as a crash (m/s), quiet time that ends an incident (s)
const DUST = [.70, .64, .55], SMOKE = [.74, .73, .72];
const box = c => { if (!c.box) { const K = KINDS[c.kd] || {}, L = c.len || K.len || 4.5, m = MASS.find(q => L > q[0]); c.box = { x: 0, z: 0, h: 0, vx: 0, vz: 0, w: 0, hl: L / 2, hw: c.w || (K.wid || m[1]) / 2, oz: 0, mass: K.mass || m[2], im: 0, ii: 0 }; } return c.box; };
const c2 = b => hyp(b.vx, b.vz);
// the harder the hit, the more energy goes into bending metal and the less into bouncing
const closing = (A, B) => { const x = C.x[0], z = C.z[0]; let vx = A.vx + A.w * (z - A.z), vz = A.vz - A.w * (x - A.x); if (B) { vx -= B.vx + B.w * (z - B.z); vz -= B.vz - B.w * (x - B.x); } return -(vx * C.nx + vz * C.nz); };
const bounce = (A, B) => .20 - .13 * smooth(3, 16, closing(A, B));

export class Crash {
  constructor(W) {
    // onImpact({ v, x, y, z, kind, nx, nz, dv, fault, first, prop }) for impacts of the player's car. v = closing speed, dv = speed the player lost (m/s),
    // first = true once per incident, on the contact that makes it a crash; fault = false if the player stood still or was run into; prop = a street object
    this.W = W; this.onImpact = () => {};
    this.onOther = () => {}; // the same for hits between other cars, for sound only
    this.shake = 0; this.slow = 1; this.scrape = 0; // for the camera, the time scale and the scraping sound
    this.bodies = []; this.fx = new Fx(W.scene, W.phone, (x, z) => W.player.ground(x, z)); this.dmg = new Damage(W.car); this.quiet = 9; this.open = false; this.slowT = 0; this.scrT = this.scrE = -9; this.steam = this.crush = 0; this.near = []; this.wheels = [0, 1, 2, 3].map(() => ({ on: 0 })); this.time = 0; this.puffT = 0;
    this.health = 100; /* of the player's car: 0 = beyond repair */ this.still = new Map(); for (const c of W.traffic.still || []) { c.home = [c.x, c.z, c.h, c.y || 0]; this.settled(c); } // parked cars
  }
  cell(x, z) { return Math.floor(x / 24) * 4096 + Math.floor(z / 24); }
  settled(c) { const o = this.still.get(c.cell), i = o ? o.indexOf(c) : -1; if (i >= 0) o.splice(i, 1); const k = c.cell = this.cell(c.x, c.z), l = this.still.get(k); l ? l.push(c) : this.still.set(k, [c]); }
  before() { for (const c of this.W.traffic.cars) if (!c.body) { c.px = c.x; c.pz = c.z; c.ph = c.h; c.pon = c.on; } } // where the cars were before traffic moved them

  step(dt, input) {
    const W = this.W, P = W.player, n = Math.max(1, Math.ceil(dt * 60 - .05)), h = dt / n; this.time += dt; W.props.join(W.signals);
    if (P.moved) { P.moved = false; this.quiet = 9; for (const w of this.wheels) w.on = 0; }
    this.gather(P); const x0 = P.x, z0 = P.z, h0 = P.h;
    for (let k = 1; k <= n; k++) {
      for (const c of this.near) if (!c.body) { const b = box(c), t = k / n; if (c.home) { b.x = c.x; b.z = c.z; b.h = c.h; continue; } const q = c.pon && hyp(c.x - c.px, c.z - c.pz) < 3; b.x = q ? c.px + (c.x - c.px) * t : c.x; b.z = q ? c.pz + (c.z - c.pz) * t : c.z; b.h = q ? c.ph + turn(c.h - c.ph) * t : c.h; b.vx = Math.sin(b.h) * c.v; b.vz = Math.cos(b.h) * c.v; }
      P.drive(h, input); this.quiet += h; for (const b of this.bodies) this.move(b, h); this.contacts(P);
    }
    if (!isFinite(P.x + P.z + P.h + P.vx + P.vz + P.w)) P.place(isFinite(x0) ? x0 : -130, isFinite(z0) ? z0 : 57.4, isFinite(h0) ? h0 : 0);
    this.dmg.flush(); P.body(dt); P.sync(); for (let i = this.bodies.length - 1; i >= 0; i--) this.after(this.bodies[i], i, dt); this.effects(P, dt);
    W.props.step(dt, P.x, P.z, (x, z) => P.ground(x, z), W.grid, (o, v) => this.land(o, v));
    this.shake = this.shake < .004 ? 0 : this.shake * Math.exp(-dt * 3.4); this.scrape = this.scrape < .01 ? 0 : this.scrape * Math.exp(-dt * 9);
    if (this.slowT > 0) this.slowT = Math.max(0, this.slowT - dt / this.slow); this.slow = this.slowT > 0 ? .35 + .65 * (1 - smooth(0, .22, this.slowT)) : 1; // slowT counts real seconds: the game multiplies dt by slow
  }
  // cars close enough to matter in this frame
  gather(P) {
    const l = this.near; l.length = 0; const at = (x, z) => { for (const b of this.bodies) if (abs(b.x - x) < 22 && abs(b.z - z) < 22) return true; return abs(P.x - x) < 22 && abs(P.z - z) < 22; };
    for (const c of this.W.traffic.cars) if (c.on && !c.body && at(c.x, c.z)) l.push(c);
    const i = Math.floor(P.x / 24), j = Math.floor(P.z / 24); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const q = this.still.get((i + a) * 4096 + j + b); if (q) for (const c of q) if (!c.body && at(c.x, c.z)) l.push(c); }
  }

  // ---- contacts ----
  contacts(P) {
    const B = this.bodies; this.loose(P, P); for (const b of B) if (c2(b) > 1) this.loose(b, null);
// a car on the rails becomes a body when it is hit; one that merely stands against us stays put, or it would never get to drive on
    for (const c of this.near) { if (c.body) continue; const q = box(c); for (let i = -1; i < B.length; i++) { const A = i < 0 ? P : B[i]; if (!this.meet(A, q)) continue; if (closing(A, q) > .5) { this.cars(A, this.free(c)); break; } solve(A, null, 0, .3); } }
    for (let i = 0; i < B.length; i++) { const b = B[i]; if (b.fresh) { b.fresh = 0; continue; } if (this.meet(P, b)) this.cars(P, b); for (let j = i + 1; j < B.length; j++) if (this.meet(b, B[j])) this.cars(b, B[j]); }
    this.fixed(P, P); for (const b of B) this.fixed(b, null); // walls last: nothing may end up inside one
  }
  meet(A, B) { return abs(A.x - B.x) < A.hl + B.hl + 1 && abs(A.z - B.z) < A.hl + B.hl + 1 && boxBox(A, B, A.vx - B.vx, A.vz - B.vz) > 0; }
  // walls and trees
  fixed(A, P) {
    const G = this.W.grid, s = Math.sin(A.h), c = Math.cos(A.h), long = A.hl > 3; let last = null;
    for (let k = long ? -1 : 0; k < (long ? 2 : 1); k++) { const l = G.near(A.x + s * k * A.hl * .7, A.z + c * k * A.hl * .7); if (l === last) continue; last = l;
      for (const o of l) { let kind;
        if (o.r) { if (abs(o.x - A.x) > A.hl + 1 || abs(o.z - A.z) > A.hl + 1 || !boxCircle(A, o.x, o.z, o.r, A.vx, A.vz)) continue; kind = 'tree'; }
        else { const e = A.hl + abs(A.oz) + A.hw; if (A.x < o.x0 - e || A.x > o.x1 + e || A.z < o.z0 - e || A.z > o.z1 + e) continue; const B = o.b || (o.b = { x: (o.x0 + o.x1) / 2, z: (o.z0 + o.z1) / 2, h: 0, hl: (o.z1 - o.z0) / 2, hw: (o.x1 - o.x0) / 2, oz: 0 }); if (!boxBox(A, B, A.vx, A.vz)) continue; kind = 'wall'; }
        const vx = A.vx, vz = A.vz; solve(A, null, bounce(A, null), kind === 'tree' ? .45 : .32); if (!P && S.v > 1) this.hurt(A, S.x, S.z, C.nx, C.nz, S.J * A.im, S.half); if (!P) A.rest = 0; this.report(A, P, null, kind, vx, vz, o.r ? 9 : o.h); } }
  }
  cars(A, B) {
    const P = this.W.player, own = A === P, ax = A.vx, az = A.vz, bx = B.vx, bz = B.vz; solve(A, B, bounce(A, B), .30); if (S.v > .6) { B.rest = 0; if (!own) A.rest = 0; }
    const x = S.x, z = S.z, nx = C.nx, nz = C.nz; if (S.v > 1) { this.hurt(B, x, z, -nx, -nz, S.J * B.im, S.half); if (!own) this.hurt(A, x, z, nx, nz, S.J * A.im, S.half); }
    this.report(A, own ? P : null, B, 'car', ax, az, 1, bx, bz);
  }
  // posts, bins, benches, signs, traffic lights
  loose(A, P) {
    const W = this.W, run = (x, z) => W.props.near(x, z, o => {
      if (abs(o.x - A.x) > A.hl + 2 || abs(o.z - A.z) > A.hl + 2 || !boxCircle(A, o.x, o.z, o.r, A.vx, A.vz)) return; const x = C.x[0], z = C.z[0], nx = C.nx, nz = C.nz, v = closing(A, null), ux = A.vx, uz = A.vz; if (v < .3 && o.m < 60) return;
      const heavy = o.m >= 80, hold = heavy ? o.m * 30 : o.m * 9, k = soft(A, x, z, nx, nz), J = v / k; // hold = impulse that snaps the foot, N s
      if (v < 1 || J < hold) { solve(A, null, .06, .3); this.report(A, P, null, 'pole', ux, uz, 9, 0, 0, o); return; }
      const j = Math.min(J, hold + .6 * v / (k + 1 / o.m)); push(A, nx * j, nz * j, x, z); S.J = j; S.v = v; S.vt = 0; S.x = x; S.z = z; S.half = .08; W.props.topple(o, -nx, -nz, v); this.report(A, P, null, heavy ? 'pole' : 'prop', ux, uz, 9, 0, 0, o); });
    run(A.x, A.z); if (A.hl > 4) { const s = Math.sin(A.h) * 4, c = Math.cos(A.h) * 4; run(A.x + s, A.z + c); run(A.x - s, A.z - c); }
    for (const l of [W.props.moving, W.props.away]) for (const o of l) { if (o.m > 80 || !o.b || o.b.p.y > 1.2 || abs(o.b.p.x - A.x) > 4 || abs(o.b.p.z - A.z) > 4 || !boxCircle(A, o.b.p.x, o.b.p.z, Math.min(.4, o.r), A.vx, A.vz)) continue; const v = -(A.vx * C.nx + A.vz * C.nz) + o.b.v.x * C.nx + o.b.v.z * C.nz; if (v > .8) { W.props.kick(o, -C.nx, -C.nz, v); const q = 1 - .4 * o.m / A.mass; A.vx *= q; A.vz *= q; break; } }
  }

  // what a contact means: count, damage, effects. (ux, uz) = speed of A before it, (bx, bz) = speed of B
  report(A, P, B, kind, ux, uz, high, bx = 0, bz = 0, prop = null) {
    const v = S.v, x = S.x, z = S.z, nx = C.nx, nz = C.nz, dv = S.J * A.im, W = this.W, fx = this.fx, g = W.player.ground(x, z), sl = S.vt, seen = hyp(x - W.player.x, z - W.player.z) < 120;
    if (P) {
      const own = -(ux * nx + uz * nz), s = Math.sin(P.h), c = Math.cos(P.h), lx = (x - P.x) * c - (z - P.z) * s, lz = (x - P.x) * s + (z - P.z) * c, dx = nx * c - nz * s, dz = nx * s + nz * c, fault = !B || (hyp(ux, uz) >= 2 && own > v * .25);
      if (this.quiet > GAP) this.open = true; if (v > 1.2 || this.quiet < GAP) this.quiet = 0; // one incident lasts until the car has been clear for a while
      if (v > 1.2) { P.jolt(dz * dv, dx * dv); P.daze = Math.max(P.daze, clamp((dv - 3) * .06, 0, .7)); }
      if (v > 1.5) {
        if (dv > 1.3) this.dmg.dent(lx, lz, dx, dz, clamp(dv * .026 - .02, 0, .52), kind === 'wall' || kind === 'car' ? Math.max(.30, S.half) : .10); else this.dmg.scrape(lx, lz, .1, .3);
        if (dv > 4 && dz < -.7 && S.half > .4 && (kind === 'wall' || kind === 'car')) { const k = Math.min(.36 - this.crush, dv * .016); if (k > 0) { this.crush += k; P.hl -= k / 2; P.oz -= k / 2; P.x -= nx * k; P.z -= nz * k; } } // the nose gets shorter and stays against what it hit
        if (dv > 3) this.dmg.lamps(lx, lz, .35 + dv * .05 + S.half * .5); if (dv > 7) this.dmg.glass(lx * .6, clamp((dv - 5) * .11, .35, 1.5)); if (dz < -.5 && dv > 2) this.steam = Math.min(1.4, this.steam + (dv / 15) ** 2);
        this.shake = Math.max(this.shake, clamp(dv / 13 + (dv > 1 ? .06 : 0), 0, 1));
      }
      if (v > 1.5 && this.health > 0) { const k = clamp((dv - 1.4) * 1.5, 0, 40) * (fault ? 1 : .35); this.health = Math.max(0, this.health - k); P.hp = this.health > 50 ? 1 : .55 + this.health * .009; P.dead = this.health <= 0; }
      const first = this.open && v >= TOUCH && (!prop || prop.m >= 15); if (first) this.open = false;
      if (v >= 2) this.onImpact({ v, x, y: g + .6, z, kind, nx, nz, dv, fault, first, prop: !!prop, parked: !!(B && B.c && B.c.home) });
      if (first && fault) { P.crashes++; P.onHit(v); }
      if (sl > 2.5 && S.J > 0 && !prop) { this.scrape = Math.max(this.scrape, clamp(sl / 14, .15, 1)); if (this.time - this.scrT > .07) { this.scrT = this.time; this.dmg.scrape(lx, lz, Math.min(1.6, S.half) * abs(dx), .05 + .012 * sl); fx.sparks((W.phone ? .6 : 1) * (4 + sl * .7) | 0, x, g + .35 + R() * .4, z, nx, nz, ux * .75, uz * .75, 3.2); if (kind === 'wall' && high > 1) fx.puff(x, g + .5, z, nx, .4, nz, .25, 1.1, .7, .22, ...DUST); if (v < 2 && this.time - this.scrE > .3) { this.scrE = this.time; this.onImpact({ v: sl, x, y: g + .6, z, kind: 'scrape', nx, nz, dv, fault, first: false, prop: false }); } } }
    } else if (v > 3 && seen) this.onOther({ v, x, y: g + .6, z, kind, nx, nz, dv, fault: false, first: false, prop: !!prop });
    if (v < 2 || !seen || dv < .3) return;
    if (!B) { const i = Math.min(0, ux * nx + uz * nz) * 1.12; ux -= nx * i; uz -= nz * i; } // fragments do not fly on through a wall
    const q = clamp(dv / 14, 0, 1.2), y = g + .55, N = k => Math.round(k * (W.phone ? .6 : 1)), cx = (ux + bx) * .4, cz = (uz + bz) * .4, paint = B ? B.c.c : null, wide = Math.min(1, S.half);
    const cloud = (n, p, up, r, a, col) => { for (let i = 0; i < n; i++) { const t = (R() - .5) * 2 * wide, o = 1 + R() * p; fx.puff(x - nz * t, y - .1 + R() * up, z + nx * t, nx * o + cx * .3, .4 + R() * .8, nz * o + cz * .3, .45, r * (.7 + R() * .6), 1 + R() * 1.3, a, ...col); } };
    if (kind !== 'tree' || dv > 5) fx.sparks(N(6 + q * 34), x, y, z, nx, nz, ux, uz, 2.5 + v * .32);
    fx.burst('black', N(2 + q * 16), x, y - .1, z, nx, nz, ux, uz, 1.5 + v * .22, .13); if (P) fx.burst('red', N(q * 12), x, y, z, nx, nz, ux, uz, 1.5 + v * .22, .12); if (paint) fx.burst('grey', N(1 + q * 9), x, y, z, -nx, -nz, bx, bz, 1.5 + v * .2, .12, paint);
    if (dv > 2.6) fx.burst('glass', N(5 + q * 34), x, y + .1, z, nx, nz, cx, cz, 1.5 + v * .25, .055); if (dv > 3 && B) fx.burst('lamp', N(3 + q * 5), x, y, z, -nx, -nz, cx, cz, 2 + v * .15, .06);
    if (kind === 'wall' && high > 1) { fx.burst('stone', N(4 + q * 22), x, y + .2, z, nx, nz, 0, 0, 1.5 + v * .2, .10); cloud(N(5 + q * 13), v * .20, 1.5, 2.2 + q * 2.8, .36 + q * .24, DUST); }
    else if (kind === 'tree') { fx.burst('bark', N(4 + q * 12), x, y, z, nx, nz, ux, uz, 1 + v * .15, .10); for (let i = 0; i < N(8 + q * 34); i++) { const a = R() * 6.28, r = R() * 1.9; fx.bit('leaf', x - nx * .3 + Math.cos(a) * r, 3.4 + R() * 2.6, z - nz * .3 + Math.sin(a) * r, R() - .5, -.4, R() - .5, .10 + R() * .05); } }
    if (kind !== 'prop') cloud(N(2 + q * 8), 2.2, .8, 1.5 + q * 1.9, .20 + q * .20, SMOKE);
  }
  land(o, v) { const b = o.b, p = this.W.player, x = b.p.x, z = b.p.z, d = hyp(x - p.x, z - p.z); if (d > 60 || o.m < 80 || b.t - (b.thud || -1) < .25) return; b.thud = b.t; const g = p.ground(x, z); for (let i = 0; i < 5; i++) this.fx.puff(x + (R() - .5) * 4, g + .1, z + (R() - .5) * 4, R() - .5, .3, R() - .5, .3, 1.4, .9, .16, ...DUST); this.fx.sparks(6, x, g + .1, z, 0, 0, b.v.x, b.v.z, 2); if (d < 25) this.shake = Math.max(this.shake, Math.min(.14, v * .03)); this.onOther({ v, x, y: g, z, kind: 'pole', nx: 0, nz: 0, dv: 0, fault: false, first: false, prop: true }); }

  // ---- cars that were hit ----
  // take a car out of the traffic rails and make it a body
  free(c) { const q = box(c), m = q.mass, k2 = (q.hl * q.hl + q.hw * q.hw) / 3 * 1.05, b = c.body = { c, x: q.x, z: q.z, h: q.h, vx: q.vx, vz: q.vz, w: 0, mass: m, im: 1 / m, ii: 1 / (m * k2), k2, hl: q.hl, hw: q.hw, oz: 0, a: q.hl * .6, b: q.hl * .6, t: 0, rest: 0, fresh: 1, p: 0, pv: 0, r: 0, rv: 0, slip: 0, ax: 0, as: 0, idle: 0, wl: [0, 1, 2, 3].map(() => ({ on: 0 })) }; if (c.home) b.vx = b.vz = 0; this.bodies.push(b); return b; }
  hurt(b, x, z, nx, nz, dv, half) { // dent and sway; (nx, nz) pushes this car
    const s = Math.sin(b.h), c = Math.cos(b.h), lx = (x - b.x) * c - (z - b.z) * s, lz = (x - b.x) * s + (z - b.z) * c, dl = (nx * c - nz * s) * dv, df = (nx * s + nz * c) * dv, big = Math.min(1, .3 + 1300 / b.mass); b.pv += clamp(-df * .09, -1, 1.2); b.rv += clamp(dl * .12, -1.2, 1.2);
    const d = clamp((dv + S.v * .25 * big) * .036, 0, .50); if (d > .05 && (!b.c.dent || d > b.c.dent[2])) b.c.dent = [lx, lz, d, clamp(.75 + half * .7 + d * 1.2, .8, 2.1)];
  }
  move(b, h) {
    b.t += h; if (b.rest > .25 && c2(b) < .3 && abs(b.w) < .1) { b.vx = b.vz = b.w = 0; b.rest += h; b.slip = b.ax = b.as = 0; return; }
    const s = Math.sin(b.h), c = Math.cos(b.h); let f = b.vx * s + b.vz * c, l = b.vx * c - b.vz * s; const f0 = f, l0 = l, br = b.c.home || b.t < .22 ? 5 : 7.2; f -= Math.sign(f) * Math.min(abs(f), br * h); b.vx = s * f + c * l; b.vz = c * f - s * l; b.slip = tyres(b, h, 0, 9.6, 9.6); // the driver brakes, wheels scrub
    b.h += b.w * h; b.x += b.vx * h; b.z += b.vz * h; b.rest = c2(b) < .25 && abs(b.w) < .12 ? b.rest + h : 0; b.ax = (f - f0) / h; b.as = (b.vx * c - b.vz * s - l0) / h; const T = this.W.player.town; if (T && T.far) { const l = this.W.player.limits, m = (k, f, e) => f(...l.map(q => q[k])) + e, x = clamp(b.x, m('x0', Math.min, -3), m('x1', Math.max, 3)), z = clamp(b.z, m('z0', Math.min, 0), m('z1', Math.max, 0)); if (x !== b.x) { b.x = x; b.vx = 0; } if (z !== b.z) { b.z = z; b.vz = 0; } return; } /* a place far from the city has its own edges */
    if (b.x < -468 || b.x > 645) { b.x = clamp(b.x, -468, 645); b.vx = 0; } const n = b.x > 396 && b.x < 424 ? -700 : b.z < -345 && b.x > 215 && b.x < 408 ? -600 : -345; if (b.z < n || b.z > 345) { b.z = clamp(b.z, n, 345); b.vz = 0; }
  }
  after(b, i, dt) {
    const c = b.c, P = this.W.player, cam = this.W.cam.matrixWorld.elements, n = Math.ceil(dt / .017), t = dt / n, dist = hyp(b.x - P.x, b.z - P.z);
    for (let k = 0; k < n; k++) { b.pv += ((clamp(-b.ax * .004, -.05, .05) - b.p) * 90 - 6.5 * b.pv) * t; b.p += b.pv * t; b.rv += ((clamp(b.as * .005, -.08, .08) - b.r) * 90 - 6.5 * b.rv) * t; b.r += b.rv * t; } b.p = clamp(b.p, -.10, .10); b.r = clamp(b.r, -.13, .13);
    if (!isFinite(b.x + b.z + b.h + b.vx + b.vz)) { this.drop(b, i); return; }
    c.x = b.x; c.z = b.z; c.h = b.h; c.v = c2(b); c.y = .01 + P.ground(b.x, b.z); c.pitch = b.p; c.roll = b.r; b.idle = c.v < .3 ? b.idle + dt : 0;
    if (c.home) { if (b.idle > 2 && dist > 60) { this.bodies.splice(i, 1); c.body = null; this.settled(c); } return; } // a parked car stays where it was pushed
    // at rest: traffic.js takes over (hazard lights, driving on or being removed). Hit again, it becomes a body again
    if (b.idle > .5 && (b.rest > .4 || b.idle > 1.5)) { if (this.W.traffic.wait) { this.bodies.splice(i, 1); c.body = null; c.pitch = c.roll = 0; c.px = c.x; c.pz = c.z; c.ph = c.h; return; } }
    const front = -(b.x - cam[12]) * cam[8] - (b.z - cam[14]) * cam[10] > 0; if ((b.idle > 3 && (dist > 150 || (dist > 45 && !front))) || dist > 230 || (this.bodies.length > 16 && i === 0 && !front)) this.drop(b, i);
  }
  drop(b, i) { const c = b.c; this.bodies.splice(i, 1); c.body = c.dent = null; c.pitch = c.roll = 0; if (c.home) { [c.x, c.z, c.h, c.y] = c.home; this.settled(c); return; } c.y = 0; c.on = false; c.stun = 0; c.x = 0; c.z = -9999; }

  // ---- things that go on: skid marks, tyre smoke, steam ----
  effects(P, dt) {
    const fx = this.fx, cam = this.W.cam.position; this.puffT -= dt; const puff = this.puffT <= 0; if (puff) this.puffT = this.W.phone ? .07 : .045;
    const wheels = (o, w, f, r, tw, a, fr) => { const s = Math.sin(o.h), c = Math.cos(o.h), v = c2(o), k = v > .5 ? .11 / v : 0, sx = k ? -o.vz * k : c * .11, sz = k ? o.vx * k : -s * .11; for (let i = 0; i < 4; i++) { const q = i < 2 ? f : -r, l = i & 1 ? -tw : tw, x = o.x + s * q + c * l, z = o.z + c * q - s * l; fx.skid(w[i], x, z, sx, sz, i < 2 ? fr : a); if (puff && a > .45 && i >= 2 && v > 4) fx.puff(x, P.ground(x, z) + .15, z, o.vx * .25 + (R() - .5), .5 + R() * .5, o.vz * .25 + (R() - .5), .35, 1.5 + R(), .7 + R() * .5, a * .20, ...SMOKE); } };
    const v = c2(P), side = clamp((P.slip - 1.3) * .22, 0, .8), lock = P.brk && P.bk > .8 && v > 9 ? .34 : 0, hand = P.hand && v > 2 ? .62 : 0; wheels(P, this.wheels, P.a, P.b, P.half, P.tip > .01 ? 0 : Math.max(side, lock, hand), Math.max(side, lock)); // braking marks are lighter than sliding marks
for (const b of this.bodies) { const m = c2(b), a = m > 1 ? clamp(b.slip * .16 + (m > 3 ? .30 : 0), 0, .8) : 0; wheels(b, b.wl, b.a, b.b, b.hw - .14, a, a); }
    if (this.steam > .35 && puff && R() < Math.min(.9, this.steam * .6)) { const s = Math.sin(P.h), c = Math.cos(P.h), l = (R() - .5) * .9, f = 1.35 + R() * .5, d = this.steam > 1 ? .55 : .8; fx.puff(P.x + s * f + c * l, P.y + .85, P.z + c * f - s * l, P.vx * .35 + (R() - .5) * .5, 1.2 + R() * .8, P.vz * .35 + (R() - .5) * .5, .3, 1.7 + R(), 1.3 + R() * .9, .20 + .10 * this.steam, d, d, d); } if (this.steam > .5) this.steam = Math.max(.5, this.steam - dt * .012);
    if (this.health < 55 && puff && R() < (P.dead ? 1 : .15 + (55 - this.health) / 70)) { const s = Math.sin(P.h), c = Math.cos(P.h), l = (R() - .5) * .8, f = 1.3 + R() * .5, d = P.dead ? .05 + R() * .05 : .10 + this.health * .006; fx.puff(P.x + s * f + c * l, P.y + .9, P.z + c * f - s * l, P.vx * .3 + (R() - .5) * .6, 1.5 + R() * 1.2, P.vz * .3 + (R() - .5) * .6, .35, P.dead ? 2.6 + R() * 1.6 : 1.7 + R(), P.dead ? 2.4 + R() * 1.4 : 1.4 + R(), P.dead ? .5 : .18 + (55 - this.health) * .005, d, d, d); } // the darker, the closer to the end
    fx.step(dt, cam.x, cam.z);
  }
  repair() { const P = this.W.player; this.dmg.repair(); this.steam = this.crush = 0; Object.assign(P, P.size); }
  wear(car) { this.dmg = new Damage(car); const c = car.mats.paint.color; BITS.red = [c.r, c.g, c.b]; this.repair(); this.renew(); }
  renew() { const P = this.W.player; this.health = 100; P.hp = 1; P.dead = false; P.crashes = 0; } // the player got another car
  // a clean street as well: no wrecks, fragments or marks
  clear() { this.repair(); while (this.bodies.length) this.drop(this.bodies[0], 0); this.fx.clear(); this.W.props.reset(); this.shake = this.slowT = this.scrape = 0; this.slow = 1; }
}
