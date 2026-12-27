// The lights of the evening, loaded with the first W.evening(k > 0): lamp heads with a halo, a map of the light on the ground
// (street lamps and shop windows, read by every material), headlights and tail lights, and districts without power.
import * as T from '../vendor/three.module.min.js?v=8372e1a';
import { bake, hdr, lk, look, POWER, mapView } from './light-look.js?v=8372e1a';

const HEAD = { lamp: [7.02, 1.9, 5.6, 21, 1], lantern: [3.5, .5, 3, 11, .7] }; // height, arm, spread, reach, strength
const WARM = [1, .66, .34], ADD = { transparent: true, depthWrite: false, toneMapped: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor };
const quad = (n, names, ground) => { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(ground ? [-1, 0, 0, 1, 0, 0, 1, 0, 1, -1, 0, 1] : [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex(ground ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]); for (const k of names) { const a = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.usage = T.DynamicDrawUsage; g.setAttribute(k, a); } g.instanceCount = 0; return g; };
const put = (g, i, a, b) => { g.attributes.iP.array.set(a, i * 4); g.attributes.iC.array.set(b, i * 4); }, sent = (g, n) => { g.instanceCount = n; g.attributes.iP.needsUpdate = g.attributes.iC.needsUpdate = true; };

export function makeEve({ W, r, scene }) {
  const group = new T.Group(); group.visible = false; group.matrixAutoUpdate = false; scene.add(group);
  const u = { hdr, lk, cR: bake.cR, cL: bake.cL, px: { value: 800 } };
  // iP place and radius; iC colour and the way it shines (heading), or -99: a lamp of the power grid, seen from all sides
  const spriteM = new T.ShaderMaterial({ ...ADD, uniforms: u, vertexShader: `attribute vec4 iP; attribute vec4 iC; uniform vec4 lk[8]; uniform float px; varying vec2 q; varying vec3 c; varying float b; ${POWER}
    void main(){ q=position.xy; vec4 m=viewMatrix*vec4(iP.xyz,1.); float z=max(.1,-m.z), s=iP.w, p1=2.*z/(projectionMatrix[1][1]*px), k=lk[6].z; if(iC.w<-50.) k*=power(iP.xz); else k*=smoothstep(-.05,.6,dot(normalize(cameraPosition.xz-iP.xz),vec2(sin(iC.w),cos(iC.w))));
      s=max(s,p1*3.); b=clamp(s*s/(p1*p1*2.6),3.,130.); c=iC.rgb*k*exp(-z*.0009); m.xyz*=1.-min(.4/z,.4); m.xy+=q*s*step(.004,k); gl_Position=projectionMatrix*m; }`,
    fragmentShader: `uniform float hdr; varying vec2 q; varying vec3 c; varying float b; void main(){ float r=dot(q,q); if(r>1.) discard; float e=1.-sqrt(r), core=exp(-r*b), halo=e*e*e; gl_FragColor=vec4(hdr>.5?c*(core*9.+halo*.26):mix(c,vec3(1.),core*.6)*core*1.1+sqrt(c)*halo*.42,0.); }` });
  const beamM = new T.ShaderMaterial({ ...ADD, uniforms: u, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10, vertexShader: `attribute vec4 iP; attribute vec4 iC; varying vec2 q; varying float k; uniform vec4 lk[8];
    void main(){ q=position.xz; float s=sin(iP.w),c=cos(iP.w); vec2 a=vec2(position.x*4.2,position.z*iC.x); vec4 m=viewMatrix*vec4(iP.x+a.x*c+a.y*s,iP.y,iP.z-a.x*s+a.y*c,1.); k=lk[6].z*iC.y*exp(m.z*.004); gl_Position=projectionMatrix*m; }`,
    fragmentShader: `uniform float hdr; varying vec2 q; varying float k; void main(){ float w=.26+.74*q.y, v=q.x/w; float a=smoothstep(.0,.13,q.y)*exp(-q.y*2.6)*(1.-smoothstep(.72,1.,q.y))*exp(-v*v*3.4)*k; vec3 c=vec3(1.,.90,.74)*a; gl_FragColor=vec4(hdr>.5?c*.52:c*.46,0.); }` });
  const mesh = (g, m, o) => { const x = new T.Mesh(g, m); x.frustumCulled = false; x.matrixAutoUpdate = false; x.renderOrder = o; group.add(x); return x; };
  const NC = 130, cars = mesh(quad(NC * 4, ['iP', 'iC']), spriteM, 6), beams = mesh(quad(NC, ['iP', 'iC'], true), beamM, 3); let lamps = null, extra = [];

  // ---- light on the ground: same area as the baked map of the city ----
  const [view, PX, PZ] = mapView(), rt = new T.WebGLRenderTarget(PX, PZ, { depthBuffer: false }), ms = new T.Scene(); let dirty = true, count = -1, spots = null, shops = null;
  const mapM = new T.ShaderMaterial({ ...ADD, blendSrcAlpha: T.OneFactor, depthTest: false, side: T.DoubleSide, uniforms: u, vertexShader: `attribute vec4 iP; attribute vec4 iC; varying vec2 q; varying vec4 c; ${POWER}
    void main(){ q=position.xy; c=iC; vec2 a=q*iP.zw, w=iP.xy; if(iC.x<0.){ float s=sin(iC.w),k=cos(iC.w); q.y=q.y*.5+.5; a.y=q.y*iP.w; w+=vec2(a.x*k+a.y*s,-a.x*s+a.y*k); } else w+=a; c.y*=power(iP.xy); gl_Position=projectionMatrix*viewMatrix*vec4(w.x,1.,w.y,1.); }`,
    fragmentShader: `varying vec2 q; varying vec4 c; void main(){ if(c.x<0.){ float e=exp(-q.y*3.4)*(1.-smoothstep(.6,1.,q.y))*(1.-smoothstep(.72,1.,abs(q.x)))*c.y; gl_FragColor=vec4(vec3(1.,.77,.50)*e,e*.42); }
      else { float r=dot(q,q), g=c.x*r, w=1.-smoothstep(.35,1.,r); gl_FragColor=vec4(vec3(1.,.68,.37)*pow(1.+g,-1.9)*w*c.y,pow(1.+g,-1.1)*w*c.y*.55); } }` });
  const head = o => { const [y, a, h, R, s] = HEAD[o.t]; return [o.x + Math.sin(o.h) * a, y + o.y, o.z + Math.cos(o.h) * a, h, R, s]; };
  // shop fronts: every vertical quad of the shop layer that stands on the ground, also of buildings that came later
  function fronts() {
    const L = []; scene.traverseVisible(o => { if (!o.isMesh || o.isInstancedMesh || o.material !== W.mat) return; const a = o.geometry.attributes, l = a.layer, p = a.position, n = a.normal; if (!l) return; o.updateWorldMatrix(true, false); const v = new T.Vector3(), w = new T.Vector3();
      for (let i = 0; i + 3 < p.count; i += 4) { if (l.getX(i) !== 6 || l.getX(i + 3) !== 6 || Math.abs(n.getY(i)) > .3) continue; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, y0 = 1e9, y1 = -1e9; for (let k = 0; k < 4; k++) { v.fromBufferAttribute(p, i + k).applyMatrix4(o.matrixWorld); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); z0 = Math.min(z0, v.z); z1 = Math.max(z1, v.z); }
        const len = Math.hypot(x1 - x0, z1 - z0); if (y0 > 1.6 || y1 < 1.8 || len < 1.2) continue; w.fromBufferAttribute(n, i).transformDirection(o.matrixWorld); L.push([(x0 + x1) / 2, (z0 + z1) / 2, len / 2 + 1.4, 8, -1, .62, 0, Math.atan2(w.x, w.z)]); } }); return L;
  }
  function gather() { // lamps that stand, those of other builders, shop fronts, red lights on the highest roofs
    const S = W.props.items.filter(o => HEAD[o.t]), all = [...S.filter(o => o.up).map(head), ...extra.flat()]; count = S.reduce((s, o) => s + (o.up ? 1 : 0), 0); if (lamps) { group.remove(lamps); lamps.geometry.dispose(); }
    lamps = mesh(quad(all.length, ['iP', 'iC']), spriteM, 6); const g = lamps.geometry; all.forEach(([x, y, z, h, , s], i) => put(g, i, [x, y, z, h > 5 ? 3.1 : 1.7], [WARM[0] * (s + .1), WARM[1] * (s + .1), WARM[2] * (s + .1), -99])); sent(g, all.length);
    if (spots) { ms.remove(spots); spots.geometry.dispose(); } const q = quad(all.length + shops.length, ['iP', 'iC']); all.forEach(([x, , z, h, R, s], i) => put(q, i, [x, z, R, R], [R * R / h / h, s, 0, 0])); shops.forEach((a, i) => put(q, all.length + i, a.slice(0, 4), a.slice(4))); sent(q, all.length + shops.length); spots = new T.Mesh(q, mapM); spots.frustumCulled = false; ms.add(spots); dirty = true;
  }
  function paint() { dirty = false; const cc = r.getClearColor(new T.Color()), ca = r.getClearAlpha(), was = r.getRenderTarget(), sh = r.shadowMap.needsUpdate, au = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = r.shadowMap.needsUpdate = false; r.setClearColor(0, 0); r.setRenderTarget(rt); r.clear(); r.render(ms, view); r.setRenderTarget(was); r.setClearColor(cc, ca); r.shadowMap.needsUpdate = sh; r.shadowMap.autoUpdate = au; bake.tN.value = rt.texture; }

  // ---- power cut: the light trembles, comes back for a moment, and is gone ----
  const OFF = [[0, .25], [70, .9], [150, .12], [210, .7], [420, .55], [470, .95], [640, .08], [700, .35], [760, 0]], ON = [[0, .3], [90, 0], [260, .7], [330, .25], [450, 1]]; let act = null;
  const cut = rects => { const L = (rects || []).slice(0, 3), on = !L.length; if (on && bake.cL.value === 1 && !act) return; if (!on) bake.cR.value.forEach((v, i) => { const q = L[i]; if (q) v.set(Math.min(q[0], q[2]), Math.min(q[1], q[3]), Math.max(q[0], q[2]), Math.max(q[1], q[3])); else v.set(1, 1, 0, 0); }); act = { on, t0: 0, S: on ? ON : OFF }; if (!group.visible) level(1e9); };
  const level = t => { const S = act.S; let v = S[0][1]; for (const [a, b] of S) if (t >= a) v = b; if (v !== bake.cL.value) { bake.cL.value = v; dirty = true; } if (t >= S[S.length - 1][0]) { if (act.on) for (const q of bake.cR.value) q.set(1, 1, 0, 0); act = null; } };

  const E = { cut, group,
    show(k) { const on = k > 0; if (on && !group.visible) { shops = fronts(); gather(); } group.visible = on; },
    // lamps that are not in W.props: [[x, y, z, 'lamp' | 'lantern'], ...], y = height of the light. Returns a function that takes them away
    add(list) { const L = list.map(([x, y, z, t = 'lamp']) => { const h = HEAD[t]; return [x, y, z, h[2], h[3], h[4]]; }); extra.push(L); if (group.visible) gather(); return () => { extra = extra.filter(q => q !== L); if (group.visible) gather(); }; },
    refresh() { if (group.visible) { shops = fronts(); gather(); } },
    step(now) { if (act) { act.t0 ||= now; level(now - act.t0); } if (!group.visible) return; if (W.props.moving.length || W.props.away.length || count < 0) { let n = 0; for (const o of W.props.items) if (HEAD[o.t] && o.up) n++; if (n !== count) gather(); } if (dirty) paint(); },
    draw(cam) { // lights of the cars
      u.px.value = r.domElement.height; const e = cam.matrixWorld.elements, g = cars.geometry, b = beams.geometry; let n = 0; const far = W.phone ? 260 : 420;
      const one = (x, y, z, h, len, w, tall, brake) => { const s = Math.sin(h), c = Math.cos(h), l = len / 2 + .02, a = w * .5 - .24, yh = y + (tall ? .85 : .68), yt = y + (tall ? 1.05 : .86); for (const k of [-1, 1]) { put(g, n * 4 + (k > 0 ? 1 : 0), [x + s * l + c * a * k, yh, z + c * l - s * a * k, .95], [1, .93, .80, h]); put(g, n * 4 + (k > 0 ? 3 : 2), [x - s * l + c * a * k, yt, z - c * l - s * a * k, brake ? .8 : .5], [brake ? 1 : .62, .035, .02, h + Math.PI]); } put(b, n, [x + s * l, y + .07, z + c * l, h], [tall ? 17 : 15, 1, 0, 0]); n++; };
      const p = W.player; if (W.car?.root?.visible !== false) one(p.x, p.y || 0, p.z, p.h, W.car.len || 4.66, W.car.wide || 1.84, false, window.input?.brake > .1 || Math.abs(p.speed || 0) < .4);
      for (const c of W.traffic.cars) if (c.on && n < NC && Math.hypot(c.x - e[12], c.z - e[14]) < (c.rush ? 700 : far)) one(c.x, c.y || 0, c.z, c.h, c.len, c.w * 2 || 1.84, c.long, (c.a || 0) < -.6 || c.v < .3);
      sent(g, n * 4); sent(b, n);
    } };
  return E;
}
