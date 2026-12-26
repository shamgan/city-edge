// Flat rigid bodies on the road plane: oriented boxes, impulses with friction, tyres. (owner: crash agent)
// A body has x, z, h, vx, vz, w (yaw rate), im = 1/mass, ii = 1/inertia, hl, hw (half length, half width),
// oz (box centre ahead of the centre of mass), a, b (axle distances), k2 = inertia/mass.
// Velocity of a point at offset r: (vx + w*rz, vz - w*rx). Nothing here allocates.
const abs = Math.abs, max = Math.max, min = Math.min;
export const clamp = (v, a, b) => max(a, min(b, v));
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// the contact found last; the normal points from the obstacle to body A
export const C = { n: 0, nx: 0, nz: 0, x: [0, 0], z: [0, 0], d: [0, 0] };
// what the last solve() did: J impulse, v closing speed, vt sliding speed, x/z contact centre, half = half width of the contact
export const S = { J: 0, v: 0, vt: 0, x: 0, z: 0, half: 0 };
const GRAZE = .22; // overlap up to which the shallowest side always wins, so clipping a corner is a graze

// Two oriented boxes. rvx/rvz: speed of A relative to B, needed to know through which side a fast car came in.
export function boxBox(A, B, rvx, rvz) {
  const sa = Math.sin(A.h), ca = Math.cos(A.h), sb = Math.sin(B.h), cb = Math.cos(B.h), acx = A.x + sa * A.oz, acz = A.z + ca * A.oz, bcx = B.x + sb * B.oz, bcz = B.z + cb * B.oz, dx = acx - bcx, dz = acz - bcz;
  C.n = 0; let mk = 0, mo = 1e9, tk = 0, tb = 1e9, mg = 1, tg = 1;
  for (let k = 0; k < 4; k++) {
    const ux = k === 0 ? sa : k === 1 ? ca : k === 2 ? sb : cb, uz = k === 0 ? ca : k === 1 ? -sa : k === 2 ? cb : -sb, q = dx * ux + dz * uz;
    const o = A.hl * abs(sa * ux + ca * uz) + A.hw * abs(ca * ux - sa * uz) + B.hl * abs(sb * ux + cb * uz) + B.hw * abs(cb * ux - sb * uz) - abs(q); if (o <= 0) return 0;
    const g = q < 0 ? -1 : 1, t = o / (max(0, -(rvx * ux + rvz * uz) * g) + 4);
    if (o < mo - 1e-4) { mo = o; mk = k; mg = g; } if (t < tb - 1e-5) { tb = t; tk = k; tg = g; }
  }
  const k = mo < GRAZE ? mk : tk, g = mo < GRAZE ? mg : tg, own = k < 2;
  let ux = k === 0 ? sa : k === 1 ? ca : k === 2 ? sb : cb, uz = k === 0 ? ca : k === 1 ? -sa : k === 2 ? cb : -sb; ux *= g; uz *= g; C.nx = ux; C.nz = uz;
  // reference face on R with outward normal (rx, rz); the facing side of I is clipped to it
  const R = own ? A : B, I = own ? B : A, rx = own ? -ux : ux, rz = own ? -uz : uz, rcx = own ? acx : bcx, rcz = own ? acz : bcz, icx = own ? bcx : acx, icz = own ? bcz : acz;
  const si = own ? sb : sa, ci = own ? cb : ca, eu = k & 1 ? R.hw : R.hl, ev = k & 1 ? R.hl : R.hw, vx = -rz, vz = rx;
  const qf = rx * si + rz * ci, ql = rx * ci - rz * si, lon = abs(qf) > abs(ql), sg = (lon ? qf : ql) > 0 ? -1 : 1;
  const fx = (lon ? si : ci) * sg, fz = (lon ? ci : -si) * sg, fe = lon ? I.hl : I.hw, ge = lon ? I.hw : I.hl, tx = -fz * ge, tz = fx * ge;
  let ax = icx + fx * fe - tx - rcx, az = icz + fz * fe - tz - rcz, bx = ax + 2 * tx, bz = az + 2 * tz;
  let ta = ax * vx + az * vz, tc = bx * vx + bz * vz; const len = tc - ta;
  if (abs(len) > 1e-6) { const ca0 = clamp(ta, -ev, ev), cb0 = clamp(tc, -ev, ev), ka = (ca0 - ta) / len, kb = (cb0 - ta) / len, ox = ax, oz = az, wx = bx - ax, wz = bz - az; ax = ox + wx * ka; az = oz + wz * ka; bx = ox + wx * kb; bz = oz + wz * kb; ta = ca0; tc = cb0; }
  const da = eu - (ax * rx + az * rz), db = eu - (bx * rx + bz * rz);
  const put = (px, pz, d) => { const i = C.n++; C.x[i] = rcx + px + rx * d * .5; C.z[i] = rcz + pz + rz * d * .5; C.d[i] = d; };
  if (da > 0) put(ax, az, da); if (db > 0 && abs(ta - tc) > .02) put(bx, bz, db); if (!C.n) put((ax + bx) / 2, (az + bz) / 2, mo);
  return C.n;
}

// Box against a round post or trunk
export function boxCircle(A, x, z, r, rvx, rvz) {
  const s = Math.sin(A.h), c = Math.cos(A.h), dx = x - A.x - s * A.oz, dz = z - A.z - c * A.oz, f = dx * s + dz * c, l = dx * c - dz * s; C.n = 0;
  if (abs(f) > A.hl + r || abs(l) > A.hw + r) return 0;
  let cf = clamp(f, -A.hl, A.hl), cl = clamp(l, -A.hw, A.hw), nf, nl, d; const q = Math.hypot(f - cf, l - cl);
  if (q > 1e-5) { if (q >= r) return 0; nf = (cf - f) / q; nl = (cl - l) / q; d = r - q; }
  else { const gf = f < 0 ? -1 : 1, gl = l < 0 ? -1 : 1, of = A.hl - abs(f), ol = A.hw - abs(l), tf = of / (max(0, (rvx * s + rvz * c) * gf) + 2), tl = ol / (max(0, (rvx * c - rvz * s) * gl) + 2); if (tf < tl) { nf = -gf; nl = 0; cf = gf * A.hl; d = of + r; } else { nf = 0; nl = -gl; cl = gl * A.hw; d = ol + r; } }
  C.n = 1; C.nx = nf * s + nl * c; C.nz = nf * c - nl * s; C.x[0] = A.x + s * (A.oz + cf) + c * cl; C.z[0] = A.z + c * (A.oz + cf) - s * cl; C.d[0] = d; return 1;
}

export function push(A, jx, jz, x, z) { A.vx += jx * A.im; A.vz += jz * A.im; A.w += ((z - A.z) * jx - (x - A.x) * jz) * A.ii; }
// inverse of the mass felt at a point along a direction
export const soft = (A, x, z, nx, nz) => { const q = (z - A.z) * nx - (x - A.x) * nz; return A.im + A.ii * q * q; };

const jn = [0, 0], jt = [0, 0], tg = [0, 0], kn = [0, 0], kt = [0, 0];
// Resolve the contact in C between A and B (null = immovable): bounce e, friction mu. Speeds change first, then the overlap is removed.
export function solve(A, B, e, mu) {
  const nx = C.nx, nz = C.nz, tx = -nz, tz = nx, n = C.n; S.J = 0; S.v = 0; S.vt = 0; S.x = 0; S.z = 0;
  const vel = (i, ux, uz) => { const x = C.x[i], z = C.z[i]; let vx = A.vx + A.w * (z - A.z), vz = A.vz - A.w * (x - A.x); if (B) { vx -= B.vx + B.w * (z - B.z); vz -= B.vz - B.w * (x - B.x); } return vx * ux + vz * uz; };
  for (let i = 0; i < n; i++) { const x = C.x[i], z = C.z[i], v = vel(i, nx, nz); jn[i] = jt[i] = 0; kn[i] = soft(A, x, z, nx, nz) + (B ? soft(B, x, z, nx, nz) : 0); kt[i] = soft(A, x, z, tx, tz) + (B ? soft(B, x, z, tx, tz) : 0); tg[i] = v < -.8 ? -v * e : 0; S.v = max(S.v, -v); const t = vel(i, tx, tz); if (abs(t) > S.vt) S.vt = abs(t); }
  for (let it = 0; it < 8; it++) for (let i = 0; i < n; i++) {
    const x = C.x[i], z = C.z[i]; let j = max(0, jn[i] + (tg[i] - vel(i, nx, nz)) / kn[i]), d = j - jn[i]; jn[i] = j; if (d) { push(A, nx * d, nz * d, x, z); if (B) push(B, -nx * d, -nz * d, x, z); }
    j = clamp(jt[i] - vel(i, tx, tz) / kt[i], -mu * jn[i], mu * jn[i]); d = j - jt[i]; jt[i] = j; if (d) { push(A, tx * d, tz * d, x, z); if (B) push(B, -tx * d, -tz * d, x, z); }
  }
  let dm = 0; for (let i = 0; i < n; i++) { const q = jn[i] + 1e-6; S.J += jn[i]; S.x += C.x[i] * q; S.z += C.z[i] * q; dm = max(dm, C.d[i]); } const q = S.J + 1e-6 * n; S.x /= q; S.z /= q; S.half = n > 1 ? Math.hypot(C.x[1] - C.x[0], C.z[1] - C.z[0]) / 2 : 0;
  const o = max(0, dm - .008) * .85, w = A.im + (B ? B.im : 0); A.x += nx * o * A.im / w; A.z += nz * o * A.im / w; if (B) { B.x -= nx * o * B.im / w; B.z -= nz * o * B.im / w; }
}

// Tyres: two axles that refuse to move sideways until they run out of grip. Exact at low speed, stable at any step length.
// tan = tangent of the steering angle, gf/gr = grip of the front and rear axle in m/s2. Returns how fast the worse axle slides.
export function tyres(o, dt, tan, gf, gr) {
  const s = Math.sin(o.h), c = Math.cos(o.h), f = o.vx * s + o.vz * c, a = o.a, b = o.b, k = o.k2; let l = o.vx * c - o.vz * s, w = o.w, jf = 0, jr = 0; const aim = f * tan;
  const sf = abs(l + w * a - aim), sr = abs(l - w * b), mf = gf * dt * .5 * (1 - .52 * smooth(1.6, 6, sf)), mr = gr * dt * .5 * (1 - .52 * smooth(1.6, 6, sr)); // a sliding tyre holds less
  for (let i = 0; i < 4; i++) { let j = clamp(jf - (l + w * a - aim) / (1 + a * a / k), -mf, mf), d = j - jf; jf = j; l += d; w += d * a / k; j = clamp(jr - (l - w * b) / (1 + b * b / k), -mr, mr); d = j - jr; jr = j; l += d; w -= d * b / k; }
  o.vx = s * f + c * l; o.vz = c * f - s * l; o.w = w; return max(abs(l + w * a - aim), abs(l - w * b));
}
