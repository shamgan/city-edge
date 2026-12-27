// The hour of the day: afternoon (mission 1), morning (the sun in the east), and the way of the sun between them; smog over the centre.
import * as T from '../vendor/three.module.min.js?v=b7f1d0e';
import { SUN } from './materials.js?v=b7f1d0e';
import { look, PM, AM, bake } from './light-look.js?v=b7f1d0e';

const LAT = 32.1 * Math.PI / 180, sL = Math.sin(LAT), cL = Math.cos(LAT), PS = SUN.clone(), AS = new T.Vector3(-SUN.x, SUN.y, SUN.z);
// The day whose sun stands at PS in the afternoon (about 15:00 on a day in October) has it at AS in the morning; between them it crosses the south at 50 degrees.
const sD = sL * PS.y - cL * PS.z, cD = Math.sqrt(1 - sD * sD), H0 = Math.asin(-PS.x / cD);
const path = (t, v) => { const h = H0 * (2 * t - 1), c = cD * Math.cos(h); return v.set(-cD * Math.sin(h), sL * sD + cL * c, sL * c - cL * sD).normalize(); };
const ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t;
const LIGHT = [[new T.Color(0xffe8d0), 5.1, .64, .00046], [new T.Color(0xfff2e2), 5.5, .70, .00046], [new T.Color(0xffdfbc), 5.0, .62, .00052]]; // morning, noon, afternoon: colour, sun, sky, haze

export function makeDay({ r, scene, sun, sky, baker, loadMorning, turn }) {
  const env = [null, scene.environment], map = [null, bake.tK.value]; let day = 1, ready = null, swing = null, want = null, file = null, dark = false;
  const D = { smog: 0, get day() { return day; } };
  const fetchSky = D.preload = () => file ||= loadMorning().catch(() => null);
  function set(t, dip = 0) { // 0 morning .. 1 afternoon
    day = t = Math.max(0, Math.min(1, t)); if (t === 1) SUN.copy(PS); else if (t === 0) SUN.copy(AS); else path(t, SUN);
    for (let i = 0; i < 32; i++) if (i < 24 || i > 27) look[i] = t === 1 ? PM[i] : mix(AM[i], PM[i], t); if (t > 0 && t < 1) { look.set([SUN.x, SUN.y, SUN.z], 0); look[15] = ss(.12, .88, t); }
    const n = 1 - Math.abs(2 * t - 1), a = LIGHT[t < .5 ? 0 : 2], b = LIGHT[1], k = ss(0, 1, n), e = 1 - dip * .34 * (1 - ss(0, .22, Math.abs(t - .5))); sun.color.copy(a[0]).lerp(b[0], k); sun.intensity = mix(a[1], b[1], k) * e; look[23] = e;
    scene.environmentIntensity = mix(a[2], b[2], k) * e; scene.fog.density = mix(a[3], b[3], k); const i = t < .5 ? 0 : 1; scene.environment = env[i]; bake.tK.value = map[i];
    bake.bK.value.y = ss(.25, .85, Math.abs(2 * t - 1)); // long baked shadows melt away while the sun climbs and come back on the other side
    if (turn) turn();
  }
  // the second light: sky picture, reflections, baked shadows. Once, about as long as a scene change.
  const prepare = () => ready ||= fetchSky().then(t => { const d = day; if (!sky.morning(t)) look[27] = 1; set(0); if (t) r.initTexture(t); map[0] = baker(AS); const pm = new T.PMREMGenerator(r); env[0] = pm.fromScene(sky.env, .02).texture; pm.dispose(); set(d); });
  const stop = () => { if (swing) { const s = swing; swing = null; s.ok(); } };
  D.setSun = async m => { stop(); const t = m === 'am' ? 0 : 1; want = t; if (t < 1) await prepare(); if (want === t && !swing) set(t); };
  D.setDay = t => { stop(); want = t; if (t >= 1 || env[0]) return set(t); prepare().then(() => { if (want === t && !swing) set(t); }); };
  D.dayTo = async (m, ms = 1200) => { const t = m === 'am' ? 0 : 1; stop(); want = t; await prepare(); if (want !== t) return; if (matchMedia('(prefers-reduced-motion:reduce)').matches || !(ms > 0)) return set(t); if (day === t) return; stop(); return new Promise(ok => { swing = { a: day, b: t, ms, t0: 0, ok }; }); };
  D.step = () => { if (swing) { const now = performance.now(), s = swing; s.t0 ||= now; const q = Math.min(1, (now - s.t0) / s.ms), e = q * q * (3 - 2 * q); set(q >= 1 ? s.b : mix(s.a, s.b, e), Math.abs(s.b - s.a)); if (q >= 1) { swing = null; s.ok(); } } }; // also from W.tick, so that it ends even when nothing is drawn
  // before each picture. Half-covered leaf edges leave the canvas a little transparent on phones: black behind it keeps them from glowing
  D.frame = (y, time) => {
    D.step();
    const g = Math.max(0, Math.min(1, D.smog || 0)); look[24] = g && g * mix(.0058, .044, ss(8, 95, y)); look[25] = time * .07 % 6283; if ((day < 1 || g > 0) !== dark) { dark = !dark; r.domElement.style.background = dark ? '#000' : ''; } // thick from the drone, mild for the driver in it
  };
  return D;
}
