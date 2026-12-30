// Player car: engine, tyres, suspension, and the grid of fixed obstacles. Hits are resolved in crash.js. (owner: crash agent)
import { XS, ZS, HALF } from './city.js?v=3a89209';
import { clamp, tyres } from './crash-phys.js?v=3a89209';

export class Grid { // spatial hash of building boxes and tree trunks
  constructor(boxes, trees) { this.m = new Map(); this.s = 30; this.add(boxes, trees); }
  add(boxes, trees = []) { // also for places that are built later
    const put = (o, x0, z0, x1, z1) => { for (let i = Math.floor(x0 / 30); i <= Math.floor(x1 / 30); i++) for (let j = Math.floor(z0 / 30); j <= Math.floor(z1 / 30); j++) { const k = i * 1000 + j; (this.m.get(k) || this.m.set(k, []).get(k)).push(o); } }; for (const b of boxes) put(b, b.x0 - 3, b.z0 - 3, b.x1 + 3, b.z1 + 3); for (const t of trees) put({ x: t[0], z: t[1], r: t[2] ? .3 : .26 }, t[0] - 3, t[1] - 3, t[0] + 3, t[1] + 3); }
  near(x, z) { return this.m.get(Math.floor(x / 30) * 1000 + Math.floor(z / 30)) || []; }
}

const FA = 1.485, RA = 1.315, WB = FA + RA, TW = .98, MASS = 1300, K2 = 1.8; // axles, track, mass, inertia per kg: from the car model
const GRIP = 19.5; // m/s2. About twice a real tyre: keeps the car easy to hold with a thumb
const spring = (o, k, v, aim, w, z, dt) => { o[v] += ((aim - o[k]) * w * w - 2 * z * w * o[v]) * dt; o[k] += o[v] * dt; };

export class Player {
  constructor(car, grid) {
    this.limits = [{ x0: -466, z0: -338, x1: 640, z1: 338 }]; this.town = null; // the suburb: { box, onRoad(x, z), heights }
    Object.assign(this, { car, grid, x: -130, z: 57.4, h: -Math.PI / 2, vx: 0, vz: 0, w: 0, y: 0, steer: 0, roll: 0, pitch: 0, spin: 0, crashes: 0, speed: 0, thr: 0, brk: 0, skid: 0, hp: 1, dead: false, wet: 0 }); // hp: how well the engine still pulls after crashes
    Object.assign(this, { mass: MASS, im: 1 / MASS, ii: 1 / (MASS * K2), k2: K2, hl: 2.18, hw: 1.0, oz: .24, a: FA, b: RA }); // for crash-phys: box from -1.94 to 2.42 m
    Object.assign(this, { bk: 0, slip: 0, daze: 0, calm: 9, pv: 0, rv: 0, hy: 0, hv: 0, gp: 0, gr: 0, tip: 0, tipV: 0, lift: 0, liftV: 0, al: 0, as: 0, hand: 0, gh: [0, 0, 0, 0] }); // gh = ground height under each wheel
    this.onHit = () => {}; this.fit(car);
  }
  // another car: its size for crashes, and how it pulls
  fit(car) { this.car = car; car.root.rotation.order = 'YXZ'; this.size = car.box || { hl: 2.18, oz: .24, hw: 1.0 }; Object.assign(this, this.size); this.pull = car.pull || 1; this.top = car.top || 31; this.fast = car.fast || 31.7; this.half = car.track || .96; }
  place(x, z, h) { this.x = x; this.z = z; this.h = h; this.vx = this.vz = this.w = 0; this.pv = this.rv = this.hy = this.hv = this.tip = this.tipV = this.lift = this.liftV = this.daze = this.slip = 0; this.calm = 9; this.gh.fill(this.ground(x, z)); this.moved = true; }
  step(dt, inp) { this.drive(dt, inp); this.body(dt); this.sync(); } // without obstacles; the game runs the parts through crash.js

  // engine, brakes and tyres for one short step
  drive(dt, inp) {
    const s = Math.sin(this.h), c = Math.cos(this.h); let f = this.vx * s + this.vz * c, l = this.vx * c - this.vz * s; const f0 = f, l0 = l; // forward, left
    const sp = Math.abs(f), gas = this.daze > 0 || this.dead ? 0 : inp.gas, rev = this.daze > 0 || this.dead ? 0 : inp.rev || 0, br = Math.max(inp.brake, rev && f > .6 ? 1 : 0), /* reverse gear while rolling forward: stop first */ off = !this.onRoad(); this.daze -= dt; this.calm += dt; let a = 0;
    this.bk = br ? this.bk < .45 ? Math.min(br, this.bk + dt * 6) : Math.min(br, this.bk + dt * 1.5) : Math.max(0, this.bk - dt * 14); // a short press is a gentle one; after half a second the pedal is all the way down
    if (gas > 0) a += f < -.5 ? 16 : this.hp * gas * Math.max(11.5 * this.pull * (1 - f / (this.top * this.hp)), 4.4 * this.pull * Math.max(0, Math.min(1, (this.fast * this.hp - f) / 1.5))); /* quick up to 65 km/h; above that a long, slow pull up to 110 */
    if (br > 0) a -= Math.sign(f) * Math.min(sp / dt, 16 * this.bk * (1 - .28 * this.wet)); else if (rev > 0) a -= 7.5 * rev * Math.max(0, 1 + f / 8.5); // the brake only stops the car, in both directions
    a -= f * .10 + Math.sign(f) * Math.min(sp / dt, gas || br || rev ? .2 : 2.6); this.thr = gas; this.brk = br > 0 ? 1 : 0; this.rev = rev > 0 && br <= 0 ? 1 : 0;
    if (inp.hand) a -= Math.sign(f) * Math.min(sp / dt, 5.5); this.hand = inp.hand ? 1 : 0;
    if (off && sp > 13) a -= (sp - 13) * 1.6 * Math.sign(f);
    f += a * dt; if (inp.freeze) { f *= Math.exp(-dt * 5); l *= Math.exp(-dt * 8); if (Math.abs(f) < .15) f = 0; }
    this.vx = s * f + c * l; this.vz = c * f - s * l;
    // steering: full lock when slow, never more than the tyres can follow when fast
    const lock = Math.min(.60 / (1 + Math.pow(sp / 12.5, 1.5)), Math.atan(WB * GRIP * .85 / Math.max(1, f * f))); this.steer += (inp.steer * lock - this.steer) * Math.min(1, dt * 9);
    const grip = GRIP * (off ? .68 : 1) * (1 - .30 * this.wet); this.slip = tyres(this, dt, Math.tan(this.steer), grip, grip * (inp.hand ? .52 : 1.22)); // the tail holds better than the nose, so gas in a bend never spins the car
    if (inp.hand && sp > 3) this.w *= Math.exp(-dt * 1.6 * Math.max(0, Math.abs(this.w) - 1.2)); // a handbrake turn swings the tail but does not whirl
    // hands off on a road: the car lines up with the street by itself
    if (Math.abs(inp.steer) < .08 && sp > 4 && !off && this.slip < 1 && this.calm > .6) { const q = Math.PI / 2, d = Math.round(this.h / q) * q - this.h; if (Math.abs(d) < .30) this.h += d * Math.min(1, dt * 1.9); }
    this.h += this.w * dt; this.x += this.vx * dt; this.z += this.vz * dt; this.spin += (inp.hand && sp > 1 ? 0 : f) * dt / .36; this.speed = f;
    this.skid = clamp(Math.max((this.slip - 1) / 5, br > 0 && f > 10 ? .45 * this.bk : 0, inp.hand && sp > 3 ? .7 : 0), 0, 1); // how loud the tyres are, 0..1
    { let b = null, d = 1e9; for (const q of this.limits) { const x = clamp(this.x, q.x0, q.x1), z = clamp(this.z, q.z0, q.z1), e = Math.abs(x - this.x) + Math.abs(z - this.z); if (e < d) { d = e; b = [x, z]; } } if (d > 0) { if (b[0] !== this.x) this.vx = 0; if (b[1] !== this.z) this.vz = 0; this.x = b[0]; this.z = b[1]; } } // the world has edges; behind each of them something solid can be seen
    const s2 = Math.sin(this.h), c2 = Math.cos(this.h), k = Math.min(1, dt * 12); this.al += ((this.vx * s2 + this.vz * c2 - f0) / dt - this.al) * k; this.as += ((this.vx * c2 - this.vz * s2 - l0) / dt + this.w * f - this.as) * k; // accelerations the springs feel
  }

  // suspension: weight moves when braking and turning, wheels climb kerbs, the body follows late and settles
  body(dt) {
    const s = Math.sin(this.h), c = Math.cos(this.h), g = this.gh, n = Math.ceil(dt / .017), t = dt / n;
    for (let i = 0; i < 4; i++) { const f = i < 2 ? FA : -RA, l = i & 1 ? -TW : TW, y = this.ground(this.x + s * f + c * l, this.z + c * f - s * l); g[i] += (y - g[i]) * Math.min(1, dt * 26); }
    const y = (g[0] + g[1] + g[2] + g[3]) / 4, gp = (g[2] + g[3] - g[0] - g[1]) / 2 / WB, gr = (g[0] + g[2] - g[1] - g[3]) / 2 / (TW * 2);
    this.hy = clamp(this.hy - (y - this.y), -.09, .09); this.pitch -= gp - this.gp; this.roll -= gr - this.gr; this.y = y; this.gp = gp; this.gr = gr;
    for (let k = 0; k < n; k++) {
      spring(this, 'pitch', 'pv', clamp(-this.al * .0034, -.045, .055), 10.5, .38, t); spring(this, 'roll', 'rv', clamp(this.as * .0036, -.065, .065), 10.5, .36, t); spring(this, 'hy', 'hv', 0, 12, .32, t);
      this.pitch = clamp(this.pitch, -.09, .11); this.roll = clamp(this.roll, -.11, .11); this.hy = clamp(this.hy, -.10, .10);
      this.tipV -= Math.sign(this.tip) * 7.5 * t; this.tip = fall(this, 'tip', 'tipV', t); this.liftV -= Math.sign(this.lift) * 9 * t; this.lift = fall(this, 'lift', 'liftV', t);
    }
  }
  // a hit throws the body about: df, dl = change of speed forward and to the left, m/s
  jolt(df, dl) { this.pv += clamp(-df * .11, -1.3, 1.5); this.rv += clamp(dl * .10, -1.3, 1.3); this.hv += Math.min(.8, Math.abs(df) * .03 + Math.abs(dl) * .03); if (Math.abs(df) > 7) this.tipV += clamp(-df * .055, -.7, 1.15); if (Math.abs(dl) > 5) this.liftV += clamp(dl * .11, -1.1, 1.1); this.calm = 0; }
  sync() {
    const c = this.car, y = this.y + Math.max(0, this.tip) * FA + Math.max(0, -this.tip) * RA + Math.abs(this.lift) * TW; c.root.position.set(this.x, y, this.z); c.root.rotation.set(this.gp + this.tip, this.h, this.gr + this.lift); c.lean.rotation.set(this.pitch, 0, this.roll); c.lean.position.y = this.hy; // tip and lift: wheels off the ground after a hard hit
    for (const w of c.wheels) { w.spin.rotation.x = this.spin; if (w.front) w.steer.rotation.y = this.steer * 1.05; } c.mats.brake.emissiveIntensity = this.brk ? 5 : .7;
  }
  extra(x, z, m = 0) { const t = this.town; return !!t && x > t.box.x0 - 2 && x < t.box.x1 + 6 && z > t.box.z0 - 2 && z < t.box.z1 + 2 && (t.onRoad(x, z) || (m > 0 && (t.onRoad(x + m, z) || t.onRoad(x - m, z) || t.onRoad(x, z + m) || t.onRoad(x, z - m)))); } // the streets of the suburb, outside the grid
  onRoad() { return this.extra(this.x, this.z, 1) || XS.some(x => Math.abs(this.x - x) < HALF + 1) || ZS.some(z => Math.abs(this.z - z) < HALF + 1); }
  ground(x, z) { if (this.town && this.town.far) return this.town.onRoad(x, z) ? this.town.heights.road : this.town.heights.walk; if (x < -452) return -.05 - (x < -470 ? .3 + (-470 - x) * .027 : (-452 - x) * .017); if (x > XS[7] + HALF) return .07; if (x < XS[0] - HALF) return .15; if (Math.abs(z) > 300 + HALF) return this.town && z < -440 && x < XS[7] - HALF ? this.extra(x, z) ? this.town.heights.road : this.town.heights.walk : 0; return XS.some(q => Math.abs(x - q) < HALF) || ZS.some(q => Math.abs(z - q) < HALF) ? 0 : .15; }
}
// lifted wheels come down with a thump, without swinging through
function fall(o, k, v, dt) { const a = o[k], b = a + o[v] * dt; if (a === 0 ? Math.abs(o[v]) < .12 : a * b <= 0) { if (a) { o.hv -= Math.min(.5, Math.abs(o[v]) * .3); } o[v] = 0; return 0; } return b; }
