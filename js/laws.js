// Traffic laws: watches the player's driving and keeps the driving points. Fair by design:
// first offence of the softer rules is a warning, nothing counts right after the start, after a crash or in reverse.
import { XS, ZS, HALF } from './city.js?v=d85abd8';
import { LAWS as R, TEXT } from './content.js?v=d85abd8';
const D = [[1, 0], [0, 1], [-1, 0], [0, -1]], near = (l, v) => l.reduce((b, q) => Math.abs(q - v) < Math.abs(b - v) ? q : b);
const dirOf = h => ((Math.round((Math.PI / 2 - h) / (Math.PI / 2)) % 4) + 4) % 4; // 0 east, 1 south, 2 west, 3 north
export class Laws {
  constructor(W) { this.W = W; this.pts = R.max; this.log = {}; this.warned = {}; this.paid = this.given = 0; /* points lost so far, and given back */ this.heat = this.h0 = 0; this.h1 = -99; /* how wild the driving is right now */ this.loose = false; /* free driving: no points, but the police still come */ this.leg = 0; this.t = { speed: 0, side: 0, walk: 0, field: 0, over: 0, turn: 0, near: 0 }; this.slips = 0; this.vs = []; /* speeds of the last moments */ this.cool = {}; this.redFor = new Map(); this.on = false; this.time = 0; this.hold = R.grace; this.near = false; this.onNote = () => {}; }
  get road() { return Math.abs(this.W.player.x - XS[7]) < HALF + 2; }
  get sub() { const p = this.W.player, t = p.town && p.town.box; return !!t && !this.road && p.x > t.x0 && p.x < t.x1 && p.z > t.z0 && p.z < t.z1; } // in the suburb: 30, and the grid of the city does not apply
  get rule() { return this.road ? R.speed.road : this.sub ? R.speed[this.W.player.town.pace ? this.W.player.town.pace(this.W.player.z) : 'sub'] : R.speed.city; }
  get limit() { return this.rule[0]; }
  get live() { return this.on || this.loose; }
  get far() { const t = this.W.player.town; return t && t.far ? t : null; } // the village and the valley, outside the city
  get cops() { return this.lived > R.risk.cops && this.heat >= (this.far ? R.copsFar : R.cops); }
  get wild() { return this.heat >= R.wild; }
  charge(n) { this.pts -= n; this.paid += n; }
  // 0 fine, 1 above the sign, 2 above what is tolerated
  get pace() { const v = Math.abs(this.W.player.speed) * 3.6, l = this.rule; return v > l[1] ? 2 : v > l[0] + 1 ? 1 : 0; }
  fault(k, data = {}) {
    if (!this.live || (this.cool[k] || 0) > this.time) return; const was = this.wild; this.cool[k] = this.time + (was ? R.coolWild : R.cool); const fill = s => s.replace('{v}', data.v).replace('{max}', data.max);
    if (R[k].warn && !this.warned[k]) { this.warned[k] = 1; this.heat += R[k].pts / 2; if (this.on) { this.lose(R.first); this.log[k] = (this.log[k] || 0) + 1; this.leg++; this.onNote(`${fill(TEXT.laws[k + 'Warn'])} ${this.said}`, 'warn', k); } return; } // the first time costs little, but it costs
    this.heat += k === 'people' ? 2 : R[k].pts; /* a fright costs three points, but an ordinary driver who missed somebody is not a wild one */ if (!this.on) return; const L = TEXT.laws, now = this.wild, n = R[k].pts * (now ? 2 : 1), had = this.pts; this.log[k] = (this.log[k] || 0) + 1; this.leg++; this.lose(n); // whoever drives wildly loses double, and it goes on below the driving points
    this.onNote(`${now && !was ? L.wild : had > 0 && this.pts <= 0 ? L.zero : fill(L[data.say || k])} ${this.said}`, 'bad', k);
  }
  // points go. The very first mistake costs one more: 100 is only for a drive without any
  lose(n) { if (!this.paid) n = Math.max(2, n); this.charge(n); const L = TEXT.laws.loss; this.said = n === 1 ? L[0] : L[1].replace('{n}', n); }
  // small slips of a driver who keeps the law but is not calm: up to R.smooth.max of them count
  slip(k, data = {}) { if (!this.on || this.slips >= R.smooth.max || (this.cool.slip || 0) > this.time) return; this.cool.slip = this.time + R.smooth.cool; this.slips++; this.lose(1); this.log[k] = (this.log[k] || 0) + 1; this.onNote(`${TEXT.laws[k].replace('{max}', data.max)} ${this.said}`, 'warn', k); }
  smooth(p, tr, dt) {
    const S = R.smooth, v = Math.abs(p.speed), l = this.vs; l.push([this.time, v]); while (l[0][0] < this.time - S.brake[1]) l.shift(); if (this.hold > 0 || p.speed < 0) { l.length = 0; this.t.over = this.t.turn = this.t.near = 0; return; }
    this.t.over = v * 3.6 > this.limit + S.over[0] ? this.t.over + dt : 0; if (this.t.over > S.over[1]) { this.t.over = -4; this.slip('over', { max: this.limit }); }
    this.t.turn = Math.abs(p.w * v) > S.turn[0] ? this.t.turn + dt : 0; if (this.t.turn > S.turn[1]) { this.t.turn = -2; this.slip('turn'); }
    let gap = 99; const s = Math.sin(p.h), c = Math.cos(p.h); for (const o of tr.cars) { if (!o.on || o.ghost) continue; const x = o.x - p.x, z = o.z - p.z, f = x * s + z * c; if (f > 0 && f < 40 && Math.abs(x * c - z * s) < 1.6 && Math.cos((o.h || 0) - p.h) > .7) gap = Math.min(gap, f - 2.3 - o.len / 2); }
    this.t.near = v > 7 && gap < v * S.near[0] ? this.t.near + dt : 0; if (this.t.near > S.near[1]) { this.t.near = -4; this.slip('close'); }
    if (l.length && l[0][1] - v > S.brake[0] && p.brk && !this.near && gap > 9 && !(tr.pl && tr.pl.state === 'yellow' && tr.pl.dist < 22)) { l.length = 0; this.slip('brake'); }
  }
  // driving starts: the first seconds are free of offences
  begin() { this.on = true; if (!this.begun) { this.begun = 1; this.hold = R.grace; } }
  // people come first: also said when the driving points are gone and in free driving
  people() { if (this.on) { this.fault('people'); return; } if ((this.cool.people || 0) > this.time) return; this.cool.people = this.time + R.cool; if (this.loose) this.heat += 2; this.onNote(TEXT.laws.peopleWarn, 'warn', 'people'); }
  // an impact reported by the crash module
  impact(e) { this.hold = Math.max(this.hold, this.wild ? 1 : R.after); if (e.fault === false) return; if (this.live && e.kind !== 'scrape' && e.v > R.hit.v && (this.cool.heat || 0) < this.time) { this.cool.heat = this.time + 1.2; this.heat += Math.min(R.risk.hit[2], R.risk.hit[0] + e.v / R.risk.hit[1]); } /* every hard hit calls the police closer, also one that costs no points because it came right after another */ if (e.first === false) return; if (e.kind === 'prop' || e.prop) { if (e.v > 2.5) this.fault('prop'); } else if (e.kind !== 'scrape' && e.v > R.hit.v) this.fault('hit', e.kind === 'car' && !e.parked ? { say: 'hitCar' } : {}); }
  // reached a plot: a clean leg gives a point back, up to half of what was lost: an offence always costs something
  arrive() { const clean = !this.leg; this.leg = 0; const g = Math.min(R.back, Math.floor(this.paid / 2) - this.given, R.max - 2 - this.pts); if (!clean || g < 1) return null; this.pts += g; this.given += g; return TEXT.laws['clean' + g]; }
  // how wild the driving is, all the time: also in the first seconds and right after a crash, when no points are lost
  risk(p, dt) {
    if (!this.live || (this.lived = (this.lived || 0) + dt) < R.risk.from || p.speed < 5) return; const K = R.risk, v = p.speed, T = this.far, over = v * 3.6 - this.rule[1]; let h = over > 0 ? over / K.speed : 0;
    if (!this.near) { const nx = near(XS, p.x), nz = near(ZS, p.z), city = !T && p.x > -452 && p.x < 417 && Math.abs(p.z) < 330, off = T ? !p.onRoad() : city && Math.abs(p.x - nx) > HALF + .9 && Math.abs(p.z - nz) > HALF + .9 && !(p.extra && p.extra(p.x, p.z, .9)); if (off) h += K.off;
      else if (T ? T.lane(p.x, p.z, p.h) < -.9 : this.t.side > .4) h += K.side; }
    if (Math.abs(p.w * v) > R.smooth.turn[0]) h += K.skid; this.heat += h * dt;
  }
  step(dt) {
    const p = this.W.player, tr = this.W.traffic; this.time += dt; if (this.heat > this.h0) this.h1 = this.time; /* an offence a moment ago */ if (this.time - this.h1 > R.quiet) this.heat = Math.max(0, this.heat - dt * R.calm); this.h0 = this.heat; this.hold = Math.max(0, this.hold - dt); this.watch(tr, dt); const x0 = this.px, z0 = this.pz; this.px = p.x; this.pz = p.z; if (!this.live || x0 === undefined || Math.hypot(p.x - x0, p.z - z0) > 6) return;
    this.risk(p, dt); this.smooth(p, tr, dt); const v = Math.abs(p.speed), d = dirOf(p.h), [dx, dz] = D[d], along = p.vx * dx + p.vz * dz;
    if (along > 2) { // the nose crosses the stop line of a junction
      const line = HALF + 4.2, sg = dx + dz, a0 = (dx ? x0 : z0) * sg + 2.1, a1 = (dx ? p.x : p.z) * sg + 2.1, L = dx ? XS : ZS, C = dx ? ZS : XS, c = C.findIndex(q => Math.abs(q - (dx ? p.z : p.x)) < HALF + 1);
      if (c >= 0) L.forEach((q, k) => { const s = q * sg - line; if (a0 < s && a1 >= s && (this.redFor.get((dx ? k * 10 + c : c * 10 + k) * 10 + d) || 0) > R.red.since) this.fault('red'); }); }
    if (this.hold > 0 || p.speed < 0) { this.t.speed = this.t.side = this.t.walk = this.t.field = 0; return; }
    const pace = this.pace; if (!this.near && pace === 2) { this.t.speed += dt; if (this.t.speed > R.speed.hold) { this.t.speed = -7; this.fault('speed', { v: Math.round(v * 3.6), max: this.limit }); } } else if (!pace) this.t.speed = 0;
    const T = this.far; if (T) { // one road between fields: its right-hand side, and not the fields beside it
      const on = p.onRoad(); this.t.side = !this.near && on && v > 4.2 && T.lane(p.x, p.z, p.h) < -.9 ? this.t.side + dt : Math.max(0, this.t.side - dt * 2); if (this.t.side > R.side.hold) { this.t.side = 0; this.fault('side'); }
      this.t.field = !this.near && !on && v > 5 ? this.t.field + dt : Math.max(0, this.t.field - dt * .5); if (this.t.field > R.field.hold) { this.t.field = 0; this.fault('field'); } return; }
    const nx = near(XS, p.x), nz = near(ZS, p.z), inJ = Math.abs(p.x - nx) < 14 && Math.abs(p.z - nz) < 14, onS = dx ? Math.abs(p.z - nz) < HALF : Math.abs(p.x - nx) < HALF, right = dx ? (p.z - nz) * dx : -(p.x - nx) * dz;
    this.t.side = !this.sub && !this.near && onS && !inJ && along > v * .92 && v > 4.2 && right < -.9 ? this.t.side + dt : Math.max(0, this.t.side - dt * 2); if (this.t.side > R.side.hold) { this.t.side = 0; this.fault('side'); }
    const walk = Math.abs(p.x - nx) > HALF + .9 && Math.abs(p.z - nz) > HALF + .9 && p.x > -452 && p.x < 417 && !(p.extra && p.extra(p.x, p.z, .9)); this.t.walk = !this.near && walk && v > 2.8 ? this.t.walk + dt : 0; if (this.t.walk > R.walk.hold) { this.t.walk = 0; this.fault('walk'); }
  }
  watch(tr, dt) { const p = this.W.player; XS.forEach((x, i) => { if (Math.abs(x - p.x) > 45) return; ZS.forEach((z, j) => { if (Math.abs(z - p.z) > 45) return; for (let d = 0; d < 4; d++) { const k = (i * 10 + j) * 10 + d, r = tr.state ? tr.state(i, j, d) === 'red' : !tr.green(i, j, d); this.redFor.set(k, r ? (this.redFor.get(k) || 0) + dt : 0); } }); }); }
}
