// Loose street objects: instanced drawing, a lookup grid, and what happens when a car knocks one over. (owner: crash agent)
import * as T from '../vendor/three.module.min.js?v=6410fc2';
import { Geo } from './city.js?v=6410fc2';
import { PROPS } from './propgeo.js?v=6410fc2';
import { clamp } from './crash-phys.js?v=6410fc2';
const CELL = 12, key = (x, z) => Math.floor(x / CELL) * 4096 + Math.floor(z / CELL), R = Math.random;
const M = new T.Matrix4(), Q = new T.Quaternion(), V = new T.Vector3(), U = new T.Vector3(), N = new T.Vector3(), ONE = new T.Vector3(1, 1, 1), UP = new T.Vector3(0, 1, 0);

// what a shape needs to tumble: centre of mass, inertia per kg about it, and up to 16 outermost points that touch the ground
function shapeOf(g) {
  const p = g.attributes.position, ix = g.index, c = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), d = new T.Vector3(), tris = []; let A = 0;
  for (let i = 0, n = ix ? ix.count : p.count; i < n; i += 3) { const q = k => (ix ? ix.getX(i + k) : i + k); a.fromBufferAttribute(p, q(0)); b.fromBufferAttribute(p, q(1)); d.fromBufferAttribute(p, q(2)); const m = a.clone().add(b).add(d).divideScalar(3), s = b.sub(a).cross(d.sub(a)).length() / 2; A += s; c.addScaledVector(m, s); tris.push([m, s]); }
  c.divideScalar(A || 1); const I = new T.Vector3(); for (const [m, s] of tris) { m.sub(c); I.x += (m.y * m.y + m.z * m.z) * s; I.y += (m.x * m.x + m.z * m.z) * s; I.z += (m.x * m.x + m.y * m.y) * s; } I.divideScalar(A || 1).addScalar(.012);
  const pts = [], seen = new Set(); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) { if (!i && !j && !k) continue; let best = -1e9, w = 0; for (let v = 0; v < p.count; v++) { const e = p.getX(v) * (i + .01) + p.getY(v) * (j + .013) + p.getZ(v) * (k + .017); if (e > best) { best = e; w = v; } } if (!seen.has(w) && pts.length < 16) { seen.add(w); pts.push(new T.Vector3().fromBufferAttribute(p, w).sub(c)); } }
  let h = 0; for (let v = 0; v < p.count; v++) h = Math.max(h, p.getY(v)); return { c, I, pts, h };
}
const post = h => { const g = new T.CylinderGeometry(.1, .12, h, 6).translate(0, h / 2, 0); return shapeOf(g); }; // a pole of unknown looks

export class Props {
  constructor(scene, mat, list) {
    this.items = []; this.moving = []; this.away = []; this.cells = new Map(); this.shapes = {}; const by = {};
    for (const [t, x, z, h] of list) { const k = PROPS[t]; if (!k) continue; const o = { t, x, z, h, y: .14, r: k.r, m: k.m, up: true }; (by[t] ||= []).push(o); this.items.push(o); this.put(o); }
    for (const [t, l] of Object.entries(by)) { const g = new Geo(); PROPS[t].build(g); const src = g.mesh(mat), m = new T.InstancedMesh(src.geometry, mat, l.length); this.shapes[t] = src.geometry; l.forEach((o, i) => { o.mesh = m; o.i = i; M.compose(new T.Vector3(o.x, o.y, o.z), Q.setFromAxisAngle(UP, o.h), ONE); m.setMatrixAt(i, M); }); m.castShadow = PROPS[t].cast !== 0; m.receiveShadow = true; m.computeBoundingSphere(); m.boundingSphere.radius += 40; scene.add(m); }
  }
  put(o) { const k = key(o.x, o.z), l = this.cells.get(k); l ? l.push(o) : this.cells.set(k, [o]); }
  // traffic lights join the lookup when signals.js offers them (items with t = 'signal' and a pose() function)
  join(sig) { if (!sig || !Array.isArray(sig.items) || !sig.pose || this.sig === sig) return; this.sig = sig; sig.items.forEach((o, k) => { if (o.t !== 'signal') return; o.k = k; o.up = o.up !== false; this.put(o); }); }
  shape(o) { const s = this.shapes[o.t]; if (s && s.attributes) return (this.shapes[o.t] = shapeOf(s)); return s || (this.shapes[o.t] = post(5.2)); }
  // standing objects within about 12 m
  near(x, z, fn) { const i = Math.floor(x / CELL), j = Math.floor(z / CELL); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const l = this.cells.get((i + a) * 4096 + j + b); if (l) for (const o of l) if (o.up) fn(o); } }
  // Knock it over. (dx, dz) = direction of the push, v = speed of the car at the contact, m/s
  topple(o, dx, dz, v) {
    const s = this.shape(o), tall = s.h > 2; o.up = false; const b = o.b || (o.b = { p: new T.Vector3(), v: new T.Vector3(), q: new T.Quaternion(), w: new T.Vector3(), t: 0, still: 0 }); b.t = b.still = 0; b.q.setFromAxisAngle(UP, o.h); b.p.copy(s.c).applyQuaternion(b.q).add(V.set(o.x, o.y, o.z));
    N.set(dz, 0, -dx); // axis that tips the top along (dx, dz)
    if (!tall) { const q = v * (.75 + R() * .3); b.v.set(dx * q + (R() - .5) * v * .15, .5 + v * (.10 + R() * .10), dz * q + (R() - .5) * v * .15); b.w.copy(N).multiplyScalar(Math.min(14, v * .55) * (.5 + R())); b.w.y += (R() - .5) * v * .5; }
    else { const k = clamp((v - 6) / 6, 0, 1); // slow: it is pushed over and falls away from the car. Fast: the foot is kicked out and the top drops back over the car
      b.v.set(dx, 0, dz).multiplyScalar(k * v * .36 + (1 - k) * .16 * v); b.v.y = k * (1 + v * .06); b.w.copy(N).multiplyScalar((1 - k) * (.45 + v * .06) - k * (.6 + v * .16)); b.w.y += (R() - .5) * .8; }
    if (!this.moving.includes(o)) this.moving.push(o);
  }
  // a second kick for something light that lies in the way
  kick(o, dx, dz, v) { const b = o.b; b.v.x = dx * v * 1.1; b.v.z = dz * v * 1.1; b.v.y = Math.max(b.v.y, .4 + v * .08); b.w.set(dz * v, (R() - .5) * v, -dx * v); b.t = b.still = 0; if (!this.moving.includes(o)) { const i = this.away.indexOf(o); if (i >= 0) this.away.splice(i, 1); this.moving.push(o); } }
  draw(o) { const b = o.b, s = this.shape(o); V.copy(s.c).applyQuaternion(b.q); V.set(b.p.x - V.x, b.p.y - V.y, b.p.z - V.z); M.compose(V, b.q, ONE); if (o.mesh) { o.mesh.setMatrixAt(o.i, M); o.mesh.instanceMatrix.needsUpdate = true; } else if (this.sig) this.sig.pose(o.k, M); }
  stand(o) { o.up = true; M.compose(V.set(o.x, o.y, o.z), Q.setFromAxisAngle(UP, o.h), ONE); if (o.mesh) { o.mesh.setMatrixAt(o.i, M); o.mesh.instanceMatrix.needsUpdate = true; } else if (this.sig) this.sig.pose(o.k, M); }
  step(dt, px, pz, ground, grid, onLand) {
    const n = Math.max(1, Math.ceil(dt / .0085)), h = dt / n;
    for (let i = this.moving.length - 1; i >= 0; i--) { const o = this.moving[i], b = o.b, s = this.shape(o); let hard = 0;
      for (let k = 0; k < n; k++) hard = Math.max(hard, tumble(b, s, h, ground, o));
      if (hard > 2.2 && onLand) onLand(o, hard); b.t += dt;
      if (s.h < 2) for (const c of grid.near(b.p.x, b.p.z)) if (!c.r && c.h > 1 && b.p.x > c.x0 && b.p.x < c.x1 && b.p.z > c.z0 && b.p.z < c.z1) { const e = [b.p.x - c.x0, c.x1 - b.p.x, b.p.z - c.z0, c.z1 - b.p.z], k = e.indexOf(Math.min(...e)); if (k < 2) { b.p.x += (k ? 1 : -1) * e[k]; b.v.x = Math.abs(b.v.x) * (k ? .3 : -.3); } else { b.p.z += (k === 3 ? 1 : -1) * e[k]; b.v.z = Math.abs(b.v.z) * (k === 3 ? .3 : -.3); } }
      const q = b.v.lengthSq() + b.w.lengthSq() * .3; b.still = q < .05 ? b.still + dt : 0; this.draw(o); if (b.still > .35 || b.t > 12 || !(q < 1e5)) { this.moving.splice(i, 1); this.away.push(o); } }
    // back in place once nobody can see it happen
    if (this.away.length) { const o = this.away[this.tick = ((this.tick || 0) + 1) % this.away.length]; if (Math.hypot(o.x - px, o.z - pz) > 170) { this.away.splice(this.away.indexOf(o), 1); this.stand(o); } }
  }
  reset() { for (const o of [...this.moving, ...this.away]) this.stand(o); this.moving.length = this.away.length = 0; }
}

// one small step of a tumbling object; its outermost points hit the ground with friction. Returns the hardest contact, m/s
function tumble(b, s, h, ground, o) {
  b.v.y -= 9.81 * h; b.p.addScaledVector(b.v, h); const wl = b.w.length(); if (wl > 1e-6) { Q.setFromAxisAngle(U.copy(b.w).divideScalar(wl), wl * h); b.q.premultiply(Q).normalize(); } b.w.multiplyScalar(Math.exp(-h * .35));
  let deep = 0, hard = 0; const I = s.I, tall = s.h > 2;
  const inv = v => { Q.copy(b.q).conjugate(); v.applyQuaternion(Q); v.x /= I.x; v.y /= I.y; v.z /= I.z; return v.applyQuaternion(b.q); }; // inverse inertia, world axes
  for (const p of s.pts) { V.copy(p).applyQuaternion(b.q); const g = ground(b.p.x + V.x, b.p.z + V.z) + (o.y > .2 ? 0 : .01), d = g - b.p.y - V.y; if (d <= 0) continue; deep = Math.max(deep, d);
    const ux = b.v.x + b.w.y * V.z - b.w.z * V.y, uy = b.v.y + b.w.z * V.x - b.w.x * V.z, uz = b.v.z + b.w.x * V.y - b.w.y * V.x; if (uy >= 0) continue; hard = Math.max(hard, -uy);
    const r = V, e = uy < -1.2 ? (tall ? .12 : .30) : 0; inv(U.set(-r.z, 0, r.x)); const kn = 1 + (U.z * r.x - U.x * r.z), j = -(1 + e) * uy / kn; b.v.y += j; b.w.add(U.multiplyScalar(j)); // normal part, per kg
    const t = Math.hypot(ux, uz); if (t > 1e-3) { const tx = ux / t, tz = uz / t; inv(U.set(r.y * tz, r.z * tx - r.x * tz, -r.y * tx)); const kt = 1 + (U.y * r.z - U.z * r.y) * tx + (U.x * r.y - U.y * r.x) * tz, f = -Math.min(t / kt, j * (tall ? .5 : .55)); b.v.x += f * tx; b.v.z += f * tz; b.w.add(U.multiplyScalar(f)); }
  }
  if (deep) { b.p.y += deep * .5; b.w.multiplyScalar(Math.exp(-h * 1.5)); } return hard;
}
