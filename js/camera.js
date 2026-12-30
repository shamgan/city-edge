// Cameras: chase view, flights to a point, title tour. Adds shake from crashes and from speed.
import * as T from '../vendor/three.module.min.js?v=3a89209';
import { acc } from './access.js?v=3a89209';
export const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
export const tall = () => innerHeight > innerWidth;
const calm = () => acc.calm, ang = a => Math.atan2(Math.sin(a), Math.cos(a));
export class Rig {
  constructor(W) { this.W = W; this.p = new T.Vector3(-520, 90, 200); this.l = new T.Vector3(-300, 0, 60); this.a = new T.Vector3(); this.b = new T.Vector3(); this.fov = 60; this.ch = 0; this.mode = 'title'; this.snap = true; this.fly = null; this.roll = 0; this.lift = 0; this.back = 0; this.side = 0; this.yaw = this.pit = 0; this.held = false; }
  show() { this.mode = 'show'; } // round a car that stands: the garage
  chase() { this.mode = 'chase'; this.snap = true; this.yaw = this.pit = 0; }
  // a finger on the picture turns the view around the car; the picture follows the finger. Gas or reverse brings it back
  drag(dx, dy) { const P = this.W.player; if (this.mode !== 'chase' || P.thr > 0 || P.rev) return; this.yaw = ang(this.yaw + dx); this.pit = Math.max(-.5, Math.min(.85, this.pit + dy)); }
  flyTo(p, a, ms, f = 50) { this.mode = 'fly'; const o = this.fly = { p0: this.p.clone(), a0: this.l.clone(), f0: this.fov, p1: new T.Vector3(...p), a1: new T.Vector3(...a), f1: f, t: 0, d: calm() ? .01 : ms / 1000 }; return new Promise(r => { o.r = r; }); }
  behind(ms) { const P = this.W.player, s = Math.sin(P.h), c = Math.cos(P.h); return this.flyTo([P.x - s * 6.6, P.y + 2.4, P.z - c * 6.6], [P.x + s * 5, P.y + 1.15, P.z + c * 5], ms, tall() ? 74 : 58); }
  step(dt, time) {
    const { W, p, l } = this, P = W.player; let sh = 0;
    if (this.mode === 'fly' && this.fly) { const f = this.fly; f.t = Math.min(1, f.t + dt / f.d); const e = ease(f.t); p.lerpVectors(f.p0, f.p1, e); p.y += Math.sin(e * Math.PI) * Math.min(26, f.p0.distanceTo(f.p1) * .10); l.lerpVectors(f.a0, f.a1, e); this.fov = f.f0 + (f.f1 - f.f0) * e; if (f.t >= 1) { const r = f.r; f.r = null; r && r(); } this.roll = 0; }
    else if (this.mode === 'show') { const a = 1.1 + (calm() ? 0 : time * .22), d = tall() ? 9.4 : 7.4; p.set(P.x + Math.sin(a) * d, P.y + 1.75, P.z + Math.cos(a) * d); l.set(P.x, P.y + (tall() ? -1.5 : -.55), P.z); if (!tall()) { const k = 1.7; l.x -= Math.cos(a) * k; l.z += Math.sin(a) * k; } this.fov = tall() ? 52 : 44; this.roll = 0; }
    else if (this.mode === 'title') { const a = calm() ? 0 : time * .035; p.set(-250 + Math.cos(2.6 + a) * 270, 74 + Math.sin(a * 2) * 10, 60 + Math.sin(2.6 + a) * 250); l.set(-130, 26, -30); this.fov = tall() ? 66 : 48; }
    else if (this.mode === 'chase') {
      const v = P.speed, s = Math.abs(v), sn = this.snap, k = q => sn ? 1 : 1 - Math.exp(-dt * q);
      const mv = Math.atan2(P.vx, P.vz), tgt = s > 3 && v > 0 ? P.h + ang(mv - P.h) * .45 : P.h; this.ch = sn ? P.h : this.ch + ang(tgt - this.ch) * k(4.4);
      if (P.thr > 0 || P.rev || (!this.held && s > 1)) { const m = 1 - k(5.5); this.yaw *= m; this.pit *= m; if (Math.abs(this.yaw) + Math.abs(this.pit) < .003) this.yaw = this.pit = 0; } // driving: back to the road ahead
      const acc = ((v - (this.v0 ?? v)) / Math.max(dt, .004)); this.v0 = v; this.back += (Math.max(-1, Math.min(1, acc * .05)) - this.back) * k(3); // the car pulls away, then dives closer when braking
      const d = 6.1 + s * .05 + this.back * .75 + (tall() ? .8 : 0), va = this.ch + this.yaw, sx = Math.sin(va), sz = Math.cos(va), q = this.pit, h = q > 0 ? 2.15 + s * .010 + Math.sin(q) * 7 : 2.15 + s * .010 + q * 2.7;
      this.a.set(P.x - sx * d, P.y + h, P.z - sz * d);
      for (const f of [.3, .5, .7, .85, 1]) { const x = P.x - sx * d * f, z = P.z - sz * d * f; if (this.wall(x, z)) { const g = Math.max(.12, f - .28); this.a.set(P.x - sx * d * g, P.y + h + (1 - g) * 2.4, P.z - sz * d * g); break; } }
      const lead = 5 + s * .12; this.b.set(P.x + sx * lead + Math.cos(this.ch) * (P.steer || 0) * s * .10, P.y + 1.1 + (q < 0 ? -q * 9 : 0), P.z + sz * lead - Math.sin(this.ch) * (P.steer || 0) * s * .10);
      p.lerp(this.a, k(14)); l.lerp(this.b, k(12)); this.fov += ((tall() ? 73 : 57) + s * .46 - this.fov) * (sn ? 1 : k(4)); this.roll += (-(P.w || 0) * s * .0022 - this.roll) * k(5); this.snap = false;
      sh = calm() ? 0 : Math.max(0, s - 17) * .0009;
    }
    const c = W.cam; c.position.copy(p); const k = calm() ? 0 : (W.crash.shake || 0); sh += k * .30; if (sh > 0) { const t = time * 31; c.position.x += (Math.sin(t * 1.13) + Math.sin(t * 2.31 + 1)) * sh * .5; c.position.y += (Math.sin(t * 1.37 + 2) + Math.sin(t * 2.71)) * sh * .5; }
    c.lookAt(l); if (this.mode === 'chase') c.rotateZ(Math.max(-.05, Math.min(.05, this.roll)) + (k ? Math.sin(time * 43) * k * .025 : 0)); if (Math.abs(c.fov - this.fov) > .02) { c.fov = this.fov; c.updateProjectionMatrix(); }
  }
  wall(x, z) { for (const o of this.W.grid.near(x, z)) if (!o.r && o.h > 2 && x > o.x0 - .4 && x < o.x1 + .4 && z > o.z0 - .4 && z < o.z1 + .4) return true; return false; }
}
