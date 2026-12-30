// Street trees and palms: photographed leaves on cards, three levels of detail chosen per tree,
// light shining through the leaves, a westerly breeze.
import * as T from '../vendor/three.module.min.js?v=c75fd63';
import { L, rnd, setSeed } from './materials.js?v=c75fd63';
import { useBake } from './light-look.js?v=c75fd63';

export const wind = { value: 0 };
// jpg with the colours on the left and the mask on the right -> RGBA with own mip levels that keep the crown as full far away as near
export async function loadLeaves() {
  const get = u => new Promise((ok, no) => new T.ImageLoader().load(new URL('../assets/tex/' + u, import.meta.url).href, ok, undefined, no));
  return Promise.all(['leaf.jpg', 'palm.jpg'].map(async u => { try { return cut(await get(u)); } catch (e) { return null; } }));
}
function cut(im) {
  const w = im.width / 2, h = im.height, c = document.createElement('canvas'); c.width = w * 2; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); const s = x.getImageData(0, 0, w * 2, h).data; let d = new Uint8Array(w * h * 4), full = 0;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = ((h - 1 - j) * w * 2 + i) * 4, b = (j * w + i) * 4; d[b] = s[a]; d[b + 1] = s[a + 1]; d[b + 2] = s[a + 2]; const m = s[a + w * 4]; d[b + 3] = m; if (m > 107) full++; }
  full /= w * h; const mips = [{ data: d, width: w, height: h }]; let W = w, H = h;
  while (W > 1 || H > 1) { const nw = Math.max(1, W >> 1), nh = Math.max(1, H >> 1), n = new Uint8Array(nw * nh * 4), sx = W > 1 ? 1 : 0, sy = H > 1 ? 1 : 0; for (let j = 0; j < nh; j++) for (let i = 0; i < nw; i++) for (let k = 0; k < 4; k++) { const X = i * (sx + 1), Y = j * (sy + 1); n[(j * nw + i) * 4 + k] = (d[(Y * W + X) * 4 + k] + d[(Y * W + X + sx) * 4 + k] + d[((Y + sy) * W + X) * 4 + k] + d[((Y + sy) * W + X + sx) * 4 + k]) / 4; }
    let lo = .6, hi = 4; for (let q = 0; q < 9; q++) { const g = (lo + hi) / 2; let c2 = 0; for (let i = 3; i < n.length; i += 4) if (n[i] * g > 107) c2++; if (c2 / (nw * nh) < full) lo = g; else hi = g; } const o = new Uint8Array(n); for (let i = 3; i < o.length; i += 4) o[i] = Math.min(255, n[i] * hi); mips.push({ data: o, width: nw, height: nh }); d = n; W = nw; H = nh; }
  const t = new T.DataTexture(mips[0].data, w, h, T.RGBAFormat); t.mipmaps = mips; t.generateMipmaps = false; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const nz = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); };
const quads = l => { const p = [], n = [], u = [], c = [], ix = []; for (const q of l) { const k = p.length / 3; for (let i = 0; i < 4; i++) { p.push(...q.p[i]); n.push(...q.n[i]); const v = Array.isArray(q.c) ? q.c[i] : q.c; c.push(v, v, v); } u.push(...q.u); ix.push(k, k + 1, k + 2, k, k + 2, k + 3); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(ix); return g; };
// lumps of a crown: x, y, z, radius
const LUMPS = [[0, 5.2, 0, 1.55], [1.45, 4.55, .45, 1.2], [-1.25, 4.45, .95, 1.25], [.3, 4.3, -1.5, 1.25], [-1.0, 5.7, -.7, 1.05], [.85, 6.0, .7, 1.05], [-.1, 6.5, -.1, .9], [1.0, 5.2, -.9, 1.0], [-1.6, 4.9, -.4, .9], [.1, 4.4, 1.6, 1.05]];
function crown(per, size, seed) { setSeed(seed); const Q = []; LUMPS.forEach(([bx, by, bz, R], bi) => { for (let i = 0; i < per; i++) { const y = 1 - 2 * (i + .5) / per, r = Math.sqrt(1 - y * y), a = i * 2.39996 + bi * 1.7, d = [Math.cos(a) * r, y, Math.sin(a) * r], C = [bx + d[0] * R * .70, by + d[1] * R * .62, bz + d[2] * R * .70], s = R * size * (.8 + rnd() * .4);
  const f = nz([d[0] + (rnd() - .5) * 1.3, d[1] * .8 + .35 + (rnd() - .5) * 1.1, d[2] + (rnd() - .5) * 1.3]), ax = nz([rnd() - .5, rnd() - .5, rnd() - .5]), t = nz([f[1] * ax[2] - f[2] * ax[1], f[2] * ax[0] - f[0] * ax[2], f[0] * ax[1] - f[1] * ax[0]]), b = [f[1] * t[2] - f[2] * t[1], f[2] * t[0] - f[0] * t[2], f[0] * t[1] - f[1] * t[0]];
  const P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([e, g]) => [0, 1, 2].map(k => C[k] + (t[k] * e + b[k] * g) * s)); const dark = q => { const o = Math.hypot(q[0] / 2.7, (q[1] - 5.1) / 2.3, q[2] / 2.7); return Math.min(1, .46 + .54 * Math.pow(Math.min(1, o), 1.6)) * (.70 + .30 * Math.max(0, Math.min(1, (q[1] - 3.2) / 2.4))); };
  Q.push({ p: P, n: P.map(q => nz([(q[0] - bx) * .55 + q[0] * .5 + f[0] * .7, (q[1] - by) * .55 + (q[1] - 4.6) * .5 + f[1] * .7, (q[2] - bz) * .55 + q[2] * .5 + f[2] * .7])), u: [0, 0, 1, 0, 1, 1, 0, 1], c: P.map(dark) }); } }); return quads(Q); }
function fronds(n, seg, fold, seed) { setSeed(seed); const Q = [], o = [.37, 8.75, .08]; for (let i = 0; i < n; i++) { const e = i / n, a = i * 2.39996, up = 1.25 - e * 1.95, len = (3.3 + rnd() * .7) * (e > .85 ? .8 : 1), w = seg < 3 ? 1.7 : fold ? 1.05 : 1.3, dx = Math.cos(a), dz = Math.sin(a), tw = (rnd() - .5) * .5; let pr = null;
  for (let s = 0; s <= seg; s++) { const t = s / seg, r = len * t * (1 - .20 * t) * (1 - Math.max(0, up - .7) * .45), y = up * len * t * .62 - t * t * len * (.55 + .28 * e), C = [o[0] + dx * r, o[1] + y, o[2] + dz * r], dr = fold ? .30 : .10, l = [C[0] - dz * w, C[1] - dr + tw * t * .5, C[2] + dx * w], m = [C[0] + dz * w, C[1] - dr - tw * t * .5, C[2] - dx * w];
    if (pr) { const c = .55 + .45 * (1 - e), cc = [c * (.55 + .45 * pr.t), c * (.55 + .45 * pr.t), c * (.55 + .45 * t), c * (.55 + .45 * t)], nl = nz([dx * .35 - dz * .55, .8, dz * .35 + dx * .55]), nr = nz([dx * .35 + dz * .55, .8, dz * .35 - dx * .55]), nn = nz([dx * .45, .8, dz * .45]);
      if (fold) { Q.push({ p: [pr.l, pr.C, C, l], n: [nl, nl, nl, nl], u: [0, pr.t, .5, pr.t, .5, t, 0, t], c: cc }, { p: [pr.C, pr.m, m, C], n: [nr, nr, nr, nr], u: [.5, pr.t, 1, pr.t, 1, t, .5, t], c: cc }); } else Q.push({ p: [pr.l, pr.m, m, l], n: [nn, nn, nn, nn], u: [0, pr.t, 1, pr.t, 1, t, 0, t], c: cc }); } pr = { l, m, C, t }; } } return quads(Q); }
function tubes(list, sides) { const p = [], n = [], u = [], l = [], c = [], ix = []; for (const pts of list) { const b0 = p.length / 3; pts.forEach(([x, y, z, r, k], i) => { for (let s = 0; s <= sides; s++) { const a = s / sides * 6.28319; p.push(x + Math.cos(a) * r, y, z + Math.sin(a) * r); n.push(Math.cos(a), 0, Math.sin(a)); u.push(s / sides, y / 1.7 + pts[0][0]); l.push(L.bark); c.push(...k); if (i && s < sides) { const q = b0 + (i - 1) * (sides + 1) + s, e = sides + 1; ix.push(q, q + e, q + 1, q + 1, q + e, q + e + 1); } } }); }
  const g = new T.BufferGeometry(), F = (a, k) => new T.Float32BufferAttribute(a, k); g.setAttribute('position', F(p, 3)); g.setAttribute('normal', F(n, 3)); g.setAttribute('uv', F(u, 2)); g.setAttribute('layer', F(l, 1)); g.setAttribute('tint', F(c, 3)); g.setIndex(ix); return g; }

function leafMat(tex, k) { const m = new T.MeshStandardMaterial({ map: tex[k], alphaTest: .42, alphaToCoverage: true, side: T.DoubleSide, roughness: k ? .62 : .72, metalness: 0, envMapIntensity: .8, vertexColors: true }); if (!tex[k]) { m.color.set(0x5b6e2c); }
  m.onBeforeCompile = s => { useBake(s, '0.'); s.uniforms.wt = wind;
      // breeze from the sea: the whole tree leans east, tips move faster
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n uniform float wt;').replace('#include <project_vertex>', `vec4 mvPosition=instanceMatrix*vec4(transformed,1.); { float h=max(0.,mvPosition.y-1.5), ph=instanceMatrix[3].x*.21+instanceMatrix[3].z*.17; float g=.55+.45*sin(wt*.9-instanceMatrix[3].x*.045)+.25*sin(wt*2.3+ph); mvPosition.x+=h*h*.0042*g; vec3 q=mvPosition.xyz*2.1; mvPosition.xyz+=vec3(sin(wt*3.1+q.y+q.z),sin(wt*3.7+q.x+q.z)*.7,sin(wt*2.7+q.x+q.y))*.022*smoothstep(1.,3.5,h); } mvPosition=viewMatrix*mvPosition; gl_Position=projectionMatrix*mvPosition;`);
      s.fragmentShader = s.fragmentShader.replace('normal *= faceDirection;', '').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n #ifdef DOUBLE_SIDED\n normal=normalize(vNormal);\n #endif')
        // light through the leaf: yellow-green, on the side away from the sun; directLight already holds the shadow
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
          #if NUM_DIR_LIGHTS > 0
          { float bk=max(0.,-dot(geometryNormal,directLight.direction)), fw=pow(max(0.,-dot(geometryViewDir,directLight.direction)),3.); reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.25,1.15,.38)*directLight.color*(bk*.13+fw*.17+.02); }
          #endif`); }; m.customProgramCacheKey = () => 'leaf' + k; return m; }
export function makeTrees(list, mat, tex, phone) {
  const group = new T.Group(), col = new T.Color();
  const br = [.62, .60, .58], pb = [1.15, 1.08, .98], limbs = [[.9, 4.3, .3], [-.8, 4.3, .7], [.2, 4.2, -1]].map(([x, y, z]) => [[.03, 1.9, .02, .12, br], [x * .5, 3.1, z * .5, .085, br], [x, y, z, .045, br]]);
  const pt = [[0, 0, 0, .36, pb], [.02, .5, 0, .25, pb], [.10, 3, .03, .205, pb], [.22, 6, .05, .185, pb], [.35, 8.3, .08, .23, [.8, .72, .55]], [.37, 8.9, .08, .1, [.7, .75, .4]]];
  const G = [ // [leaf, trunk] per level: near, middle, far
    [[crown(phone ? 6 : 8, phone ? .80 : .72, 9), tubes([[[0, 0, 0, .24, br], [.02, .35, 0, .16, br], [.03, 2.2, .02, .13, br], [0, 5, 0, .05, br]], ...limbs], 7)], [crown(3, 1.12, 21), tubes([[[0, 0, 0, .2, br], [.03, 2.2, .02, .13, br], [0, 4.6, 0, .06, br]]], 5)], [crown(1, 1.75, 5), tubes([[[0, 0, 0, .18, br], [0, 4, 0, .1, br]]], 4)]],
    [[fronds(phone ? 26 : 38, phone ? 3 : 4, 1, 3), tubes([pt], 8)], [fronds(phone ? 20 : 30, 3, 0, 4), tubes([pt.filter((p, i) => i !== 1)], 5)], [fronds(phone ? 14 : 18, 2, 0, 5), tubes([[pt[0], pt[3], pt[5]]], 4)]]];
  const mats = [leafMat(tex, 0), leafMat(tex, 1)], count = [0, 1].map(k => list.filter(t => t[2] === k).length), kinds = [0, 1].map(k => [0, 1, 2].map(lv => { const cap = Math.max(1, count[k]); const a = new T.InstancedMesh(G[k][lv][0], mats[k], cap), b = new T.InstancedMesh(G[k][lv][1], mat, cap); a.instanceColor = new T.InstancedBufferAttribute(new Float32Array(cap * 3), 3); for (const m of [a, b]) { m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.count = 0; group.add(m); } return [a, b]; }));
  setSeed(77); const M = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), trees = list.map((t, i) => { const s = t[3], k = t[2]; M.compose(new T.Vector3(t[0], .1, t[1]), q.setFromAxisAngle(up, t[4]), new T.Vector3(s * (.92 + rnd() * .2), s * (k ? .82 + (i % 5) * .08 : .9 + rnd() * .22), s * (.92 + rnd() * .2)));
    const v = 1.12 + rnd() * .5, h = rnd(); col.setRGB(v * (h > .75 ? 1.12 : .96), v, v * (h < .3 ? 1.12 : .86)); return { x: t[0], z: t[1], k, s, m: M.toArray(), c: [col.r, col.g, col.b] }; });
  const fr = new T.Frustum(), pm = new T.Matrix4(), sp = new T.Sphere(), last = new Float32Array(9).fill(1e9), D = phone ? [34, 95] : [62, 170];
  // every tree picks its level; trees out of sight stay only if their shadow can be seen
  function update(cam, fx, fz, R, far = 1) {
    const e = cam.matrixWorld.elements, now = [e[12], e[13], e[14], e[8] * 60, e[9] * 60, e[10] * 60, fx, fz, R + far * 1000 + cam.fov * .3]; let ch = 0; for (let i = 0; i < 9; i++) ch = Math.max(ch, Math.abs(now[i] - last[i])); if (ch < 1.5) return; last.set(now);
    fr.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const zoom = 58 / cam.fov, d0 = (D[0] / zoom) ** 2 * far, d1 = (D[1] / zoom) ** 2 * far, R2 = (R * 1.3) ** 2, n = [[0, 0, 0], [0, 0, 0]];
    for (const t of trees) { const dx = t.x - e[12], dy = 5 - e[13], dz = t.z - e[14], d = dx * dx + dy * dy + dz * dz, fxz = (t.x - fx) ** 2 + (t.z - fz) ** 2; sp.center.set(t.x, 5 * t.s, t.z); sp.radius = 6.5 * t.s; if (!fr.intersectsSphere(sp) && fxz > R2) continue; const lv = d < d0 ? 0 : d < d1 ? 1 : 2, i = n[t.k][lv]++, [a, b] = kinds[t.k][lv]; a.instanceMatrix.array.set(t.m, i * 16); b.instanceMatrix.array.set(t.m, i * 16); a.instanceColor.array.set(t.c, i * 3); }
    for (const k of [0, 1]) for (const lv of [0, 1, 2]) { const c = n[k][lv]; for (const m of kinds[k][lv]) { m.count = c; m.visible = c > 0; m.castShadow = lv < 2 || R > 100; for (const at of [m.instanceMatrix, m.instanceColor]) if (at) { at.clearUpdateRanges(); at.addUpdateRange(0, c * at.itemSize); at.needsUpdate = true; } } }
  }
  return { group, update, n: trees.length };
}

// shrubs in bloom: the same leaves on cards, once green and once in the colour of the flowers. list = [x, y, z, radius, height, colour, share of green]
export const shrubs = [];
export function makeShrubs(list, tex, phone) {
  const group = new T.Group(), ball = (n, size, r0, y0, seed) => { setSeed(seed); const Q = []; for (let i = 0; i < n; i++) { const y = y0 + (1 - y0) * (i + .5) / n, r = Math.sqrt(1 - y * y), a = i * 2.39996 + seed, d = [Math.cos(a) * r, y, Math.sin(a) * r], C = [d[0] * r0, .40 + d[1] * r0 * .50, d[2] * r0], s = size * (.8 + rnd() * .45), f = nz([d[0] + (rnd() - .5) * .9, d[1] + .3 + (rnd() - .5) * .8, d[2] + (rnd() - .5) * .9]), ax = nz([rnd() - .5, rnd() - .5, rnd() - .5]), t = nz([f[1] * ax[2] - f[2] * ax[1], f[2] * ax[0] - f[0] * ax[2], f[0] * ax[1] - f[1] * ax[0]]), b = [f[1] * t[2] - f[2] * t[1], f[2] * t[0] - f[0] * t[2], f[0] * t[1] - f[1] * t[0]];
    const P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([e, g]) => [0, 1, 2].map(k => k === 1 ? Math.max(.02, C[1] + (t[1] * e + b[1] * g) * s * .6) : C[k] + (t[k] * e + b[k] * g) * s)); Q.push({ p: P, n: P.map(q => nz([q[0] * 1.2 + f[0] * .5, (q[1] - .2) * 1.3 + f[1] * .5, q[2] * 1.2 + f[2] * .5])), u: [0, 0, 1, 0, 1, 1, 0, 1], c: P.map(q => (.45 + .55 * Math.min(1, Math.hypot(q[0], q[2], (q[1] - .3) * 1.4))) * (.62 + .38 * Math.min(1, Math.max(0, q[1]) * 1.6))) }); } return quads(Q); };
  const n = phone ? 14 : 20, m = leafMat(tex, 0), green = new T.InstancedMesh(ball(n, .56, .66, -.75, 4), m, Math.max(1, list.length)), bloom = new T.InstancedMesh(ball(n, .40, .84, -.30, 11), m, Math.max(1, list.length)); setSeed(31); const M = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), c = new T.Color();
  list.forEach(([x, y, z, r, h, t, e = .3], i) => { q.setFromAxisAngle(up, rnd() * 6.28); const v = .9 + rnd() * .3; M.compose(new T.Vector3(x, y, z), q, new T.Vector3(r, h, r)); green.setMatrixAt(i, M); green.setColorAt(i, c.setRGB(v * 1.25, v * 1.35, v)); const k = 1.06 - e * .25; M.compose(new T.Vector3(x, y + h * e * .12, z), q, new T.Vector3(r * k, h * k, r * k)); bloom.setMatrixAt(i, M); bloom.setColorAt(i, c.setRGB(t[0] * v, t[1] * v, t[2] * v)); });
  green.count = bloom.count = list.length; for (const o of [green, bloom]) { o.castShadow = o.receiveShadow = true; group.add(o); } return group;
}
