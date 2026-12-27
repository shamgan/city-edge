// Traffic laws: watches the player's driving and keeps the driving points. Fair by design:
// first offence of the softer rules is a warning, nothing counts right after the start, after a crash or in reverse.
import { XS, ZS, HALF } from './city.js?v=6f9e428';
import { LAWS as R, TEXT } from './content.js?v=6f9e428';
const D = [[1, 0], [0, 1], [-1, 0], [0, -1]], near = (l, v) => l.reduce((b, q) => Math.abs(q - v) < Math.abs(b - v) ? q : b);
const dirOf = h => ((Math.round((Math.PI / 2 - h) / (Math.PI / 2)) % 4) + 4) % 4; // 0 east, 1 south, 2 west, 3 north
export class Laws {
  constructor(W) { this.W = W; this.pts = R.max; this.log = {}; this.warned = {}; this.leg = 0; this.t = { speed: 0, side: 0, walk: 0 }; this.cool = {}; this.redFor = new Map(); this.on = false; this.time = 0; this.hold = R.grace; this.near = false; this.onNote = () => {}; }
  get road() { return Math.abs(this.W.player.x - XS[7]) < HALF + 2; }
  get sub() { const p = this.W.player, t = p.town && p.town.box; return !!t && !this.road && p.x > t.x0 && p.x < t.x1 && p.z > t.z0 && p.z < t.z1; } // in the suburb: 30, and the grid of the city does not apply
  get rule() { return this.road ? R.speed.road : this.sub ? R.speed[this.W.player.town.pace ? this.W.player.town.pace(this.W.player.z) : 'sub'] : R.speed.city; }
  get limit() { return this.rule[0]; }
  // 0 fine, 1 above the sign, 2 above what is tolerated
  get pace() { const v = Math.abs(this.W.player.speed) * 3.6, l = this.rule; return v > l[1] ? 2 : v > l[0] + 1 ? 1 : 0; }
  fault(k, data = {}) {
    if (!this.on || (this.cool[k] || 0) > this.time) return; this.cool[k] = this.time + R.cool; const fill = s => s.replace('{v}', data.v).replace('{max}', data.max);
    if (R[k].warn && !this.warned[k]) { this.warned[k] = 1; this.onNote(fill(TEXT.laws[k + 'Warn']), 'warn', k); return; }
    this.log[k] = (this.log[k] || 0) + 1; this.leg++; const had = this.pts; this.pts = Math.max(0, this.pts - R[k].pts); if (had > 0) this.onNote(this.pts ? fill(TEXT.laws[data.say || k]) : TEXT.laws.zero, 'bad', k);
  }
  // driving starts: the first seconds are free of offences
  begin() { this.on = true; if (!this.begun) { this.begun = 1; this.hold = R.grace; } }
  // people come first: also said when the driving points are gone and in free driving
  people() { if (this.on && this.pts > 0) { this.fault('people'); return; } if ((this.cool.people || 0) > this.time) return; this.cool.people = this.time + R.cool; this.onNote(TEXT.laws.peopleWarn, 'warn', 'people'); }
  // an impact reported by the crash module
  impact(e) { this.hold = Math.max(this.hold, R.after); if (e.first === false || e.fault === false) return; if (e.kind === 'prop' || e.prop) { if (e.v > 2.5) this.fault('prop'); } else if (e.kind !== 'scrape' && e.v > R.hit.v) this.fault('hit', e.kind === 'car' && !e.parked ? { say: 'hitCar' } : {}); }
  // reached a plot: a clean leg gives a point back, up to half of what was lost: an offence always costs something
  arrive() { const clean = !this.leg; this.leg = 0; const lost = Object.entries(this.log).reduce((n, [k, c]) => n + c * R[k].pts, 0), back = this.pts - (R.max - lost), g = Math.min(R.back, Math.floor(lost / 2) - back); if (!clean || g < 1) return null; this.pts += g; return TEXT.laws['clean' + g]; }
  step(dt) {
    const p = this.W.player, tr = this.W.traffic; this.time += dt; this.hold = Math.max(0, this.hold - dt); this.watch(tr, dt); const x0 = this.px, z0 = this.pz; this.px = p.x; this.pz = p.z; if (!this.on || x0 === undefined || Math.hypot(p.x - x0, p.z - z0) > 6) return;
    const v = Math.abs(p.speed), d = dirOf(p.h), [dx, dz] = D[d], along = p.vx * dx + p.vz * dz;
    if (along > 2) { // the nose crosses the stop line of a junction
      const line = HALF + 4.2, sg = dx + dz, a0 = (dx ? x0 : z0) * sg + 2.1, a1 = (dx ? p.x : p.z) * sg + 2.1, L = dx ? XS : ZS, C = dx ? ZS : XS, c = C.findIndex(q => Math.abs(q - (dx ? p.z : p.x)) < HALF + 1);
      if (c >= 0) L.forEach((q, k) => { const s = q * sg - line; if (a0 < s && a1 >= s && (this.redFor.get((dx ? k * 10 + c : c * 10 + k) * 10 + d) || 0) > R.red.since) this.fault('red'); }); }
    if (this.hold > 0 || p.speed < 0) { this.t.speed = this.t.side = this.t.walk = 0; return; }
    const pace = this.pace; if (!this.near && pace === 2) { this.t.speed += dt; if (this.t.speed > R.speed.hold) { this.t.speed = -7; this.fault('speed', { v: Math.round(v * 3.6), max: this.limit }); } } else if (!pace) this.t.speed = 0;
    const nx = near(XS, p.x), nz = near(ZS, p.z), inJ = Math.abs(p.x - nx) < 14 && Math.abs(p.z - nz) < 14, onS = dx ? Math.abs(p.z - nz) < HALF : Math.abs(p.x - nx) < HALF, right = dx ? (p.z - nz) * dx : -(p.x - nx) * dz;
    this.t.side = !this.sub && !this.near && onS && !inJ && along > v * .92 && v > 4.2 && right < -.9 ? this.t.side + dt : Math.max(0, this.t.side - dt * 2); if (this.t.side > R.side.hold) { this.t.side = 0; this.fault('side'); }
    const walk = Math.abs(p.x - nx) > HALF + .9 && Math.abs(p.z - nz) > HALF + .9 && p.x > -452 && p.x < 417 && !(p.extra && p.extra(p.x, p.z, .9)); this.t.walk = !this.near && walk && v > 2.8 ? this.t.walk + dt : 0; if (this.t.walk > R.walk.hold) { this.t.walk = 0; this.fault('walk'); }
  }
  watch(tr, dt) { const p = this.W.player; XS.forEach((x, i) => { if (Math.abs(x - p.x) > 45) return; ZS.forEach((z, j) => { if (Math.abs(z - p.z) > 45) return; for (let d = 0; d < 4; d++) { const k = (i * 10 + j) * 10 + d, r = tr.state ? tr.state(i, j, d) === 'red' : !tr.green(i, j, d); this.redFor.set(k, r ? (this.redFor.get(k) || 0) + dt : 0); } }); }); }
}
