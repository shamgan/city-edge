// The hour of the day: afternoon (mission 1), morning (the sun in the east), and the way of the sun between them; smog over the centre.
import * as T from '../vendor/three.module.min.js?v=1cbe0b4';
import { SUN } from './materials.js?v=1cbe0b4';
import { look, PM, AM, bake } from './light-look.js?v=1cbe0b4';

const LAT = 32.1 * Math.PI / 180, sL = Math.sin(LAT), cL = Math.cos(LAT), PS = SUN.clone(), AS = new T.Vector3(-SUN.x, SUN.y, SUN.z);
// The day whose sun stands at PS in the afternoon (about 15:00 on a day in October) has it at AS in the morning; between them it crosses the south at 50 degrees.
const sD = sL * PS.y - cL * PS.z, cD = Math.sqrt(1 - sD * sD), H0 = Math.asin(-PS.x / cD);
const path = (t, v) => { const h = H0 * (2 * t - 1), c = cD * Math.cos(h); return v.set(-cD * Math.sin(h), sL * sD + cL * c, sL * c - cL * sD).normalize(); };
const ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t;
const LIGHT = [[new T.Color(0xffe8d0), 5.1, .64, .00046], [new T.Color(0xfff2e2), 5.5, .70, .00046], [new T.Color(0xffdfbc), 5.0, .62, .00052]]; // morning, noon, afternoon: colour, sun, sky, haze

// The blue hour, about 25 minutes after sunset (layout: light-look.js): west = the glow over the sea, TOP = the soft light of the sky itself, from almost overhead
const EVE = [-.962, .05, .268, 0, .040, .058, .108, -.96, .052, .068, .125, .27, .150, .105, .115, 1, .26, .100, .010, 0, .50, .17, .030, 1], TOP = new T.Vector3(-.30, .93, .21).normalize(), GOLD = new T.Color(0xff7a30), COOL = new T.Color(0x9fb6ea);

export function makeDay({ W, r, scene, sun, sky, baker, loadMorning, turn }) {
  const env = [null, scene.environment], map = [null, bake.tK.value]; let day = 1, ready = null, swing = null, want = null, file = null, dark = false; let eve = 0, wantE = 0, swingE = null, envE = null, E = null, ready2 = null;
  const D = { smog: 0, get day() { return day; } };
  const fetchSky = D.preload = () => file ||= loadMorning().catch(() => null);
  function set(t, dip = 0) { // 0 morning .. 1 afternoon
    day = t = Math.max(0, Math.min(1, t)); if (eve) { eve = look[26] = 0; E.show(0); } if (t === 1) SUN.copy(PS); else if (t === 0) SUN.copy(AS); else path(t, SUN);
    for (let i = 0; i < 32; i++) if (i < 24 || i > 27) look[i] = t === 1 ? PM[i] : mix(AM[i], PM[i], t); if (t > 0 && t < 1) { look.set([SUN.x, SUN.y, SUN.z], 0); look[15] = ss(.12, .88, t); }
    const n = 1 - Math.abs(2 * t - 1), a = LIGHT[t < .5 ? 0 : 2], b = LIGHT[1], k = ss(0, 1, n), e = 1 - dip * .34 * (1 - ss(0, .22, Math.abs(t - .5))); sun.color.copy(a[0]).lerp(b[0], k); sun.intensity = mix(a[1], b[1], k) * e; look[23] = e;
    scene.environmentIntensity = mix(a[2], b[2], k) * e; scene.fog.density = mix(a[3], b[3], k); const i = t < .5 ? 0 : 1; scene.environment = env[i]; bake.tK.value = map[i];
    bake.bK.value.y = ss(.25, .85, Math.abs(2 * t - 1)); // long baked shadows melt away while the sun climbs and come back on the other side
    if (turn) turn();
  }
  // the second light: sky picture, reflections, baked shadows. Once, about as long as a scene change.
  const prepare = () => ready ||= fetchSky().then(t => { const d = day; if (!sky.morning(t)) look[27] = 1; set(0); if (t) r.initTexture(t); map[0] = baker(AS); const pm = new T.PMREMGenerator(r); env[0] = pm.fromScene(sky.env, .02).texture; pm.dispose(); set(d); });
  // evening: k 0 afternoon .. .5 the sun touches the sea .. 1 blue hour
  function night(k) {
    set(1); if (!(k > 0)) return; eve = k = Math.min(1, k); const h = ss(.06, .95, k), a = ss(0, .55, k), L = LIGHT[2]; for (let i = 4; i < 23; i++) look[i] = mix(PM[i], EVE[i], h); look[26] = ss(.10, .95, k);
    SUN.set(mix(PS.x, EVE[0], a), mix(PS.y, .03, a), mix(PS.z, EVE[2], a)).normalize(); look.set([SUN.x, SUN.y, SUN.z], 0); scene.fog.density = mix(L[3], .00062, h); bake.bK.value.y = 1 - ss(0, .35, k);
    if (k < .55) { sun.color.copy(L[0]).lerp(GOLD, a); sun.intensity = L[1] * (1 - ss(.08, .52, k)); } else { SUN.copy(TOP); sun.color.copy(COOL); sun.intensity = .24 * ss(.55, 1, k); }
    if (k < .5) scene.environmentIntensity = L[2] * (1 - .80 * ss(0, .5, k)); else { scene.environment = envE; scene.environmentIntensity = mix(.72, .98, ss(.5, 1, k)); } E.show(k); if (turn) turn();
  }
  const prepareE = () => ready2 ||= import('./light-eve.js?v=1cbe0b4').then(m => { E = m.makeEve({ W, r, scene }); const d = day; set(1); look.set(EVE, 0); look[26] = 1; const pm = new T.PMREMGenerator(r); envE = pm.fromScene(sky.env, .02).texture; pm.dispose(); look[26] = 0; set(d); return E; });
  const endE = () => { wantE = 0; if (swingE) { const s = swingE; swingE = null; s.ok(); } };
  D.evening = async (k, ms = 0) => { k = Math.max(0, Math.min(1, +k || 0)); stop(); endE(); wantE = k; want = 1; if (k > 0 || eve > 0) await prepareE(); if (wantE !== k || want !== 1) return; if (!(ms > 0) || eve === k || matchMedia('(prefers-reduced-motion:reduce)').matches) return night(k); return new Promise(ok => { swingE = { a: eve, b: k, ms, t0: 0, ok }; }); };
  D.cut = async rects => { if (E || rects?.length) (await prepareE()).cut(rects); };
  D.lamps = async list => (await prepareE()).add(list);
  D.relight = () => { if (E) E.refresh(); };
  Object.defineProperty(D, 'eve', { get: () => eve });
  const stop = () => { if (swing) { const s = swing; swing = null; s.ok(); } };
  D.setSun = async m => { stop(); endE(); const t = m === 'am' ? 0 : 1; want = t; if (t < 1) await prepare(); if (want === t && !swing) set(t); };
  D.setDay = t => { stop(); endE(); want = t; if (t >= 1 || env[0]) return set(t); prepare().then(() => { if (want === t && !swing) set(t); }); };
  D.dayTo = async (m, ms = 1200) => { const t = m === 'am' ? 0 : 1; stop(); endE(); want = t; await prepare(); if (want !== t) return; if (matchMedia('(prefers-reduced-motion:reduce)').matches || !(ms > 0)) return set(t); if (day === t) return; stop(); return new Promise(ok => { swing = { a: day, b: t, ms, t0: 0, ok }; }); };
  D.step = () => { if (E) E.step(performance.now()); if (swingE) { const now = performance.now(), s = swingE; s.t0 ||= now; const q = Math.min(1, (now - s.t0) / s.ms); night(q >= 1 ? s.b : mix(s.a, s.b, q)); if (q >= 1) { swingE = null; s.ok(); } } if (swing) { const now = performance.now(), s = swing; s.t0 ||= now; const q = Math.min(1, (now - s.t0) / s.ms), e = q * q * (3 - 2 * q); set(q >= 1 ? s.b : mix(s.a, s.b, e), Math.abs(s.b - s.a)); if (q >= 1) { swing = null; s.ok(); } } }; // also from W.tick, so that it ends even when nothing is drawn
  // before each picture. Half-covered leaf edges leave the canvas a little transparent on phones: black behind it keeps them from glowing
  D.frame = (y, time) => {
    D.step(); if (eve > 0) E.draw(W.cam);
    const g = Math.max(0, Math.min(1, D.smog || 0)); look[24] = g && g * mix(.0058, .044, ss(8, 95, y)); look[25] = time * .07 % 6283; if ((day < 1 || g > 0 || eve > 0) !== dark) { dark = !dark; r.domElement.style.background = dark ? '#000' : ''; } // thick from the drone, mild for the driver in it
  };
  return D;
}
