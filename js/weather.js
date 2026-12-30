// Rain and evening. Rain: falling streaks round the camera, a grey sky, a wet road that mirrors and that the tyres hold less well. Evening is the one of light-eve.js.
import * as T from '../vendor/three.module.min.js?v=6410fc2';
import { look, bake } from './light-look.js?v=6410fc2';
import { WET } from './materials.js?v=6410fc2';
export function weather(W) {
  const P = W.player, sc = W.scene, sun = W.sun; let kind = 'sun', v = 0, to = 0, base = null, mesh = null, t = 0;
  function make() {
    const n = W.phone ? 1500 : 3200, a = new Float32Array(n * 2 * 3), b = new Float32Array(n * 2), g = new T.BufferGeometry(); for (let i = 0; i < n; i++) { const q = [Math.random(), Math.random(), Math.random()]; for (const e of [0, 1]) { a.set(q, (i * 2 + e) * 3); b[i * 2 + e] = e; } }
    g.setAttribute('position', new T.BufferAttribute(a, 3)); g.setAttribute('end', new T.BufferAttribute(b, 1)); const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false, uniforms: { tm: { value: 0 }, k: { value: 0 }, mv: { value: new T.Vector2() } },
      vertexShader: `attribute float end; uniform float tm,k; uniform vec2 mv; varying float vA; void main(){ vec3 B=vec3(34.,17.,34.), q=position*B; q.y-=tm*(21.+position.x*5.); q.xz+=mv; q=mod(q-cameraPosition+B*.5,B)-B*.5+cameraPosition; q.y+=end*.62; q.x+=end*.05; float d=length(q-cameraPosition); vA=k*(.30+.50*end)*smoothstep(17.,7.,d)*smoothstep(.6,2.2,d); gl_Position=projectionMatrix*viewMatrix*vec4(q,1.); }`,
      fragmentShader: 'varying float vA; void main(){ gl_FragColor=vec4(.78,.84,.90,vA); }' }); mesh = new T.LineSegments(g, m); mesh.frustumCulled = false; mesh.renderOrder = 8; mesh.visible = false; sc.add(mesh);
  }
  // the light under the clouds, on top of whatever hour it is; the values of the hour are read again whenever they change
  function apply() {
    if (!base || sun.intensity !== base.s1) base = { s: sun.intensity, s1: 0, e: sc.environmentIntensity, f: sc.fog.density, b: bake.bK.value.y }; const k = v * (2 - v);
    sun.intensity = base.s1 = base.s * (1 - .90 * k) + 1e-6; sc.environmentIntensity = base.e * (1 - .38 * k); sc.fog.density = base.f + .0011 * k; bake.bK.value.y = base.b * (1 - .85 * k); look[31] = k; WET.value = v; P.wet = v; mesh.material.uniforms.k.value = k; mesh.visible = v > .01 && !document.body.classList.contains('calm'); /* less motion: only the wet road and the grey sky */
    if (v === 0) { sun.intensity = base.s; sc.environmentIntensity = base.e; sc.fog.density = base.f; bake.bK.value.y = base.b; look[31] = 0; base = null; }
  }
  return {
    get kind() { return kind === 'sun' && W.eve > .5 ? 'eve' : kind; }, get wet() { return v; },
    // 'sun' | 'rain' | 'eve'. now = without a slow change
    async set(k, now) { kind = k; to = k === 'rain' ? 1 : 0; if (to && !mesh) make(); if (now) { v = to; if (mesh) apply(); } if (k === 'eve') { if (v && now) apply(); await W.evening(1, now ? 0 : 3500); } else if (W.eve > 0) { await W.evening(0, now ? 0 : 2500); base = null; } },
    step(dt) { if (v === to && !v) return; t += dt; v = to > v ? Math.min(to, v + dt * .35) : Math.max(to, v - dt * .45); const u = mesh.material.uniforms; u.tm.value = t % 900; u.mv.value.set(0, 0); apply(); },
  };
}
