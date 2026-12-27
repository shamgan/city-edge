// Damage on the player's car: panels really move, paint is scraped off, lamps go out, the windscreen cracks. (owner: crash agent)
// Every shift depends only on the untouched shape, so parts that meet stay together, and repair() copies the untouched shape back.
import { clamp, smooth } from './crash-phys.js?v=6f9e428';
const h3 = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
// smooth noise, 0..1
function noise(x, y, z) { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = x - i, g = y - j, h = z - k, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), w = h * h * (3 - 2 * h), m = (a, b, t) => a + (b - a) * t; return m(m(m(h3(i, j, k), h3(i + 1, j, k), u), m(h3(i, j + 1, k), h3(i + 1, j + 1, k), u), v), m(m(h3(i, j, k + 1), h3(i + 1, j, k + 1), u), m(h3(i, j + 1, k + 1), h3(i + 1, j + 1, k + 1), u), v), w); }

const NOISE = 'float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y);}';
// add to a material's shader without losing what is there
function extend(m, key, fn) { const old = m.onBeforeCompile, k = m.customProgramCacheKey, k0 = k ? k.call(m) : ''; m.onBeforeCompile = function (s, r) { old && old.call(m, s, r); fn(s); }; m.customProgramCacheKey = () => k0 + key; m.needsUpdate = true; }

export class Damage {
  constructor(car) {
    this.car = car; this.crack = { value: [0, 0, 0, 1] }; this.parts = []; this.heat = 0; this.touched = false; const M = car.mats, scr = new Set([M.paint, M.trim]), lamp = new Set([M.head, M.brake, M.signal]);
    car.lean.updateMatrixWorld(true); const inv = car.lean.matrixWorld.clone().invert();
    car.lean.traverse(m => { if (!m.isMesh || !m.geometry.attributes.normal) return; const g = m.geometry, p = g.attributes.position, n = g.attributes.normal, o = { g, p, n, p0: p.array.slice(), n0: n.array.slice(), mv: new Uint8Array(p.count), rough: /inside|seat|dark/.test(Object.keys(M).find(k => M[k] === m.material) || ''), flat: m.matrixWorld.clone().premultiply(inv).elements.every((v, i) => Math.abs(v - (i % 5 ? 0 : 1)) < 1e-4) }; if (!o.flat) return; o.nc = new Float32Array(p.count); o.ne = new Float32Array(p.count); for (let i = 0; i < p.count; i++) { const X = o.p0[i * 3], Y = o.p0[i * 3 + 1], W = o.p0[i * 3 + 2]; o.nc[i] = noise(X * 5.2 + 3, Y * 6.5, W * 5.2 + 7); o.ne[i] = noise(X * 13, Y * 13 + 5, W * 13); } // the way this metal likes to fold
      if (scr.has(m.material) || lamp.has(m.material)) { const B = p.constructor; o.d = new B(new Float32Array(p.count), 1); g.setAttribute('aDmg', o.d); o.lamp = lamp.has(m.material); } this.parts.push(o); });
    for (const m of scr) extend(m, 'dmg', s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n attribute float aDmg; varying float vDmg; varying vec3 vOP;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vDmg=aDmg; vOP=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n varying float vDmg; varying vec3 vOP; ${NOISE}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
         float dS=0.,dD=0.; if(vDmg>.01){ vec2 u=vec2(vOP.x+vOP.z*1.07,vOP.y*1.6-vOP.z*.35+vOP.x*.22), w=mat2(.8,.6,-.6,.8)*u; float d=min(1.,vDmg), b=n2(w*5.)*.6+n2(u.yx*11.+3.)*.4, l=n2(vec2(w.x*2.2+n2(u*6.),vOP.y*150.+vOP.x*9.)), e=n2(w*46.)*.6+n2(u*88.)*.4;
           float line=smoothstep(.84-.20*d,.93-.15*d,l)*smoothstep(.36,.56,b+d*.16), chip=smoothstep(.74-.14*d,.79-.13*d,e*.55+b*.45)*.9; dS=max(line*.8,chip)*min(1.,d*2.2); dD=d*(.25+.75*smoothstep(.35,.75,b)); diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.58*dD),mix(vec3(.05,.047,.045),vec3(.27,.265,.26),smoothstep(.45,.62,e)),dS); }`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.62,max(dS,dD*.6));')
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n #ifdef USE_CLEARCOAT\n material.clearcoat*=1.-max(dS,dD*.75);\n #endif'); });
    for (const m of lamp) extend(m, 'lamp', s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n attribute float aDmg; varying float vDmg;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vDmg=aDmg;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n varying float vDmg;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n { float o=step(.5,vDmg); totalEmissiveRadiance*=1.-o; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03),o); }'); });
    // windscreen: a star of cracks round uCr.xy (local x, z), uCr.z = reach in metres
    extend(M.glass, 'crack', s => { s.uniforms.uCr = this.crack; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n varying vec3 vOP;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vOP=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n varying vec3 vOP; uniform vec4 uCr; ${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        if(uCr.z>0.&&vOP.z>.12){ vec2 q=vOP.xz-uCr.xy; q.y*=1.15; float r=length(q), px=fwidth(r)*.6, a=atan(q.y,q.x)*3.0239+uCr.w; a+=(n2(q*9.)-.5)*.55*min(1.,r*2.5)+(n2(q*2.3+uCr.w)-.5)*.8; float id=floor(a), l=abs(fract(a)-.5-(h2(vec2(id,3.))-.5)*.7)*r/3.0239, w=.0007+.0011*h2(vec2(id,5.));
          float ln=(1.-smoothstep(w,w+px,l))*min(1.,w/px*2.4+.25)*(1.-smoothstep(.75,1.,r/(uCr.z*(.3+.8*h2(vec2(id,uCr.w))))));
          float rr=r*(9.-r*3.)+(h2(vec2(id,9.))-.5)*1.2, rk=floor(rr), lr=abs(fract(rr)-.5)/9.; ln=max(ln,(1.-smoothstep(.0008,.0008+px,lr))*.6*step(r,uCr.z*.5)*step(.45,h2(vec2(id,rk)))); float star=smoothstep(.075,.01,r+.05*n2(q*60.)); ln=max(ln,star*(.35+.5*n2(q*140.)));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.67,.67),ln*.75); diffuseColor.a=mix(diffuseColor.a,.92,ln*.7); }`); });
  }

  // Push the bodywork in. Local point (x, z), inward direction (dx, dz), depth in metres, half width of what hit it.
  dent(x, z, dx, dz, depth, half) {
    depth = Math.min(depth, .52); if (depth < .015) return; this.touched = true;
    const Z = .42 + depth * 1.55, soft = .30 + depth * .9, tx = -dz, tz = dx, end = Math.abs(dz) > .7, lim = end ? .56 : .24; if (!end) depth = Math.min(depth, .22);
    for (const o of this.parts) {
      const p = o.p.array, q = o.p0, n = o.p.count; let any = 0;
      for (let i = 0; i < n; i++) { const k = i * 3, X = q[k], Y = q[k + 1], W = q[k + 2], s = (X - x) * dx + (W - z) * dz; if (s > Z) continue; const t = Math.abs((X - x) * tx + (W - z) * tz) - half; if (t > soft) continue;
        let w = t > 0 ? 1 - smooth(0, soft, t) : 1; const u = clamp(1 - Math.max(0, s) / Z, 0, 1); w *= u * u; w *= 1 - .72 * smooth(.86, 1.08, Y) * (end ? 1 : .8); // the cabin holds
        if (!end && Y < .8) { const a = Math.min(Math.abs(W - 1.485), Math.abs(W + 1.315)); w *= .3 + .7 * smooth(.32, .55, a); } if (w < .004) continue; // the wheels are in the way
        const c = o.nc[i], e = o.ne[i], m = depth * w * (.62 + .52 * c + .26 * e), fold = depth * w * (1 - u) * 4;
        p[k] += dx * m + tx * (c - .5) * depth * w * .5; p[k + 2] += dz * m + tz * (c - .5) * depth * w * .5; p[k + 1] += (fold * (c - .30) * .52 + (e - .5) * depth * w * .16) * smooth(.18, .5, Y);
        const ax = p[k] - X, ay = p[k + 1] - Y, az = p[k + 2] - W, l = Math.hypot(ax, az); if (l > lim) { p[k] = X + ax * lim / l; p[k + 2] = W + az * lim / l; } p[k + 1] = Y + clamp(ay, -.10, .17);
        o.mv[i] = 1; any = 1; if (o.d) { const v = o.lamp ? (w * depth > .055 ? 1 : 0) : clamp(w * (depth * 3.2 + .10) * (.6 + .8 * c), 0, 1); if (v > 0) o.d.array[i] = Math.min(1, o.d.array[i] + v); } }
      if (any) { o.bent = true; o.p.needsUpdate = true; if (o.d) o.d.needsUpdate = true; }
    }
  }
  // paint only: something slid along here
  scrape(x, z, half, add) { this.touched = true; for (const o of this.parts) { if (!o.d || o.lamp) continue; const q = o.p0, n = o.p.count, r = half + .34; let any = 0; for (let i = 0; i < n; i++) { const k = i * 3, a = q[k] - x, c = q[k + 2] - z, d = a * a + c * c; if (d > r * r || q[k + 1] > .95) continue; const w = (1 - Math.sqrt(d) / r) * (q[k + 1] < .25 ? .5 : 1); o.d.array[i] = Math.min(.95, o.d.array[i] + w * add); any = 1; } if (any) o.d.needsUpdate = true; } }
  lamps(x, z, r) { for (const o of this.parts) if (o.lamp) { const q = o.p0; let any = 0; for (let i = 0; i < o.p.count; i++) if (Math.hypot(q[i * 3] - x, q[i * 3 + 2] - z) < r) { o.d.array[i] = 1; any = 1; } if (any) o.d.needsUpdate = true; } }
  glass(x, reach) { const c = this.crack.value; if (reach > c[2]) { if (!c[2]) { c[0] = clamp(x, -.45, .45); c[1] = this.car.glassZ || .95; c[3] = 1 + Math.floor(Math.random() * 40); } c[2] = reach; this.touched = true; } }

  flush() { for (const o of this.parts) if (o.bent) { o.bent = false; if (!o.rough) this.normals(o); } } // once per frame, however many hits it had
  // turn the stored normals by as much as their faces turned
  normals(o) {
    const ix = o.g.index.array, p = o.p.array, q = o.p0, mv = o.mv, a = this.na && this.na.length >= p.length ? this.na : (this.na = new Float32Array(p.length)), b = this.nb && this.nb.length >= p.length ? this.nb : (this.nb = new Float32Array(p.length)); a.fill(0, 0, p.length); b.fill(0, 0, p.length);
    for (let i = 0; i < ix.length; i += 3) { const A = ix[i], B = ix[i + 1], C = ix[i + 2]; if (!mv[A] && !mv[B] && !mv[C]) continue; const u = A * 3, v = B * 3, w = C * 3; for (let k = 0; k < 2; k++) { const s = k ? p : q, t = k ? b : a, x1 = s[v] - s[u], y1 = s[v + 1] - s[u + 1], z1 = s[v + 2] - s[u + 2], x2 = s[w] - s[u], y2 = s[w + 1] - s[u + 1], z2 = s[w + 2] - s[u + 2], nx = y1 * z2 - z1 * y2, ny = z1 * x2 - x1 * z2, nz = x1 * y2 - y1 * x2; for (const j of [u, v, w]) { t[j] += nx; t[j + 1] += ny; t[j + 2] += nz; } } }
    const n = o.n.array, n0 = o.n0; for (let i = 0; i < p.length; i += 3) { const l = Math.hypot(a[i], a[i + 1], a[i + 2]); if (l < 1e-12) continue; const x = n0[i] * l + b[i] - a[i], y = n0[i + 1] * l + b[i + 1] - a[i + 1], z = n0[i + 2] * l + b[i + 2] - a[i + 2], m = Math.hypot(x, y, z) || 1; n[i] = x / m; n[i + 1] = y / m; n[i + 2] = z / m; }
    o.n.needsUpdate = true;
  }
  repair() { if (this.touched) for (const o of this.parts) { o.p.array.set(o.p0); o.n.array.set(o.n0); o.mv.fill(0); o.bent = false; o.p.needsUpdate = o.n.needsUpdate = true; if (o.d) { o.d.array.fill(0); o.d.needsUpdate = true; } } this.crack.value[2] = 0; this.heat = 0; this.touched = false; }
}
