// Surfaces: photographs (assets/tex, CC0) and painted facades live in one texture array,
// so the whole city is drawn with a single material. Glass gets rooms and reflections in the shader.
import * as T from '../vendor/three.module.min.js?v=d85abd8';
import { TONE, bake, BAKE_PARS, BAKE_SUN, BAKE_AO } from './light-look.js?v=d85abd8';

export const SUN = new T.Vector3(-0.72, 0.5, 0.48).normalize();
export const L = { resA:0, resB:1, ribbon:2, glassDark:3, glassFin:4, hotel:5, shop:6, metal:7, stone:8,
  roof:9, tiles:10, paver:11, grass:12, dirt:13, plain:14, asphalt:15, crops:16, curb:17, water:18, road:19, sand:20, bark:21, plaster:22 };
const N = 23, S = 512, M = 40; // 512px = 12.8 metres
// how often a layer repeats inside one 12.8 m tile (photographs are 2.5 to 6.4 m wide)
const REP = [1, 1, 1, 1, 1, 1, 1, 4, 1, 2, 1, 5, 5, 3, 1, 6, 1, 1, 1, 1, 3, 1, 1];
// photographs in assets/tex/surface.jpg, top to bottom: layer, bump amplitude (px), roughness
const PHOTO = [[15, .5, 214], [19, .2, 225], [11, 1.0, 205], [12, 1.3, 240], [13, 1.6, 242], [20, 1.9, 240], [10, 6, 190], [7, 5, 118], [9, .6, 228], [21, 4, 240], [22, .2, 215], [8, .7, 208]];

let seed = 7; export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const setSeed = s => { seed = s; };
export const pick = a => a[Math.floor(rnd() * a.length)];

function paintLayers(photo) {
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = S; return c.getContext('2d', { willReadFrequently: true }); };
  const a = mk(), b = mk();
  const A = new Uint8Array(N * S * S * 4), Bt = new Uint8Array(N * S * S * 4);
  const H = (h, r, g) => `rgb(${h},${r},${g})`;
  const R = (c, col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  const both = (col, h, x, y, w, hh) => { R(a, col, x, y, w, hh); R(b, h, x, y, w, hh); };
  const base = (col, r = 215) => { R(a, col, 0, 0, S, S); R(b, H(128, r, 0), 0, 0, S, S); };
  const streaks = (n, al) => { for (let i = 0; i < n; i++) { const x = rnd() * S, w = 4 + rnd() * 26, h = 60 + rnd() * 300, y = rnd() * S; const g = a.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, `rgba(70,60,45,${al})`); g.addColorStop(1, 'rgba(70,60,45,0)'); a.fillStyle = g; a.fillRect(x, y, w, h); } };
  const win = (x, y, w, h, o = {}) => {
    both(o.frame || '#e4e1da', H(150, 150, 0), x - 4, y - 4, w + 8, h + 8);
    const g = a.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, o.g0 || '#4a5b66'); g.addColorStop(1, o.g1 || '#222d36');
    a.fillStyle = g; a.fillRect(x, y, w, h); R(b, H(78, 20, 255), x, y, w, h);
    const n = o.n || 2; for (let k = 1; k < n; k++) both(o.frame || '#d5d1c8', H(120, 140, 0), x + w * k / n - 2, y, 4, h);
    if (o.sill !== 0) both('#cfc8ba', H(205, 190, 0), x - 9, y + h + 4, w + 18, 7);
    if (o.shut) { both('#b9b4a8', H(140, 170, 0), x, y, w, h * o.shut); for (let q = y; q < y + h * o.shut; q += 6) both('#9d998e', H(105, 180, 0), x, q, w, 2); }
  };
  const paint = [], shots = {}; // shots[layer] = {c, h}: canvases cut out of the photo strips
  if (photo) PHOTO.forEach(([l], i) => { const cut = im => { const c = mk(); c.drawImage(im, 0, i * S, S, S, 0, 0, S, S); return c; }; shots[l] = { c: cut(photo.color), h: cut(photo.height) }; });
  const plaster = (al = 1) => { if (!shots[22]) return; a.globalCompositeOperation = 'multiply'; a.globalAlpha = al; a.drawImage(shots[22].c.canvas, 0, 0); a.globalCompositeOperation = 'lighter'; a.globalAlpha = .22 * al; a.drawImage(a.canvas, 0, 0); a.globalAlpha = 1; a.globalCompositeOperation = 'source-over'; }; // weathering from a photographed wall
  paint[L.resA] = () => { base('#efeae0'); streaks(26, .10); for (let r = 0; r < 4; r++) { both('#ddd6c8', H(160, 210, 0), 0, r * 128 + 120, S, 8); for (let c = 0; c < 4; c++) { const x = c * 128, y = r * 128; if ((c + r * 0) % 4 === 1) win(x + 24, y + 20, 84, 98, { n: 2, sill: 0 }); else { win(x + 36, y + 32, 58, 54, { n: 2, shut: [0, .45, 0, .9][(c * 3 + r * 5) % 4] }); if ((c + r) % 3 === 0) { both('#d9d9d6', H(220, 150, 0), x + 100, y + 78, 24, 18); both('#8d9092', H(150, 160, 0), x + 104, y + 81, 12, 12); } } } } };
  paint[L.resB] = () => { base('#f3efe6'); streaks(20, .09); for (let r = 0; r < 4; r++) { const y = r * 128; both('#8f8778', H(40, 220, 0), 14, y + 14, 228, 104); win(28, y + 20, 92, 96, { n: 3, sill: 0, g0: '#3b4a54' }); win(136, y + 24, 60, 60, { n: 2, sill: 0 }); both('#c9d6da', H(175, 40, 90), 10, y + 78, 236, 40); both('#f3efe6', H(190, 200, 0), 6, y + 116, 244, 12); both('#c4bfb4', H(200, 90, 0), 10, y + 74, 236, 5); win(286, y + 34, 56, 54, { n: 2, shut: r % 2 ? .5 : 0 }); win(400, y + 34, 80, 54, { n: 3 }); } };
  paint[L.ribbon] = () => { base('#e6e3dc', 170); for (let r = 0; r < 4; r++) { const y = r * 128; win(0, y + 30, S, 66, { n: 16, sill: 0, frame: '#7d8489', g0: '#53666f', g1: '#26343d' }); both('#cfcbc2', H(175, 170, 0), 0, y + 100, S, 6); for (let x = 0; x < S; x += 128) both('#c8c4bb', H(100, 190, 0), x, y + 106, 2, 52); } };
  paint[L.glassDark] = () => { base('#2f3d47', 60); for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) { const x = c * 64, y = r * 128, t = rnd() * 14 | 0; R(a, `rgb(${52 + t},${74 + t},${88 + t})`, x, y, 64, 128); R(b, H(120 + rnd() * 12, 14, 255), x, y, 64, 128); both(`rgb(${38 + t},${54 + t},${64 + t})`, H(122, 30, 220), x, y + 100, 64, 28); both('#9aa3a8', H(165, 80, 0), x, y, 3, 128); both('#6d777d', H(150, 90, 0), x, y + 98, 64, 3); } };
  paint[L.glassFin] = () => { base('#6d8a8f', 60); for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) { const x = c * 64, y = r * 128, t = rnd() * 18 | 0; R(a, `rgb(${92 + t},${124 + t},${130 + t})`, x, y, 64, 128); R(b, H(100, 18, 255), x, y, 64, 128); both('#dfe2e0', H(150, 120, 0), x, y + 104, 64, 24); both('#f0eee8', H(235, 130, 0), x, y, 9, 128); both('rgba(20,30,34,.45)', H(100, 20, 255), x + 9, y, 7, 104); } };
  paint[L.hotel] = () => { base('#f6f3ec'); streaks(12, .06); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const x = c * 128, y = r * 128; both('#a79f90', H(45, 210, 0), x + 8, y + 10, 112, 108); win(x + 18, y + 18, 92, 98, { n: 3, sill: 0, g0: '#47606c', g1: '#1d2a33' }); if ((c * 5 + r * 3) % 4 === 0) both('#e9dfc9', H(82, 200, 0), x + 18, y + 18, 40, 98); both('#d6e2e4', H(180, 35, 110), x + 4, y + 80, 120, 36); both('#ffffff', H(205, 200, 0), x, y + 116, 128, 12); } };
  paint[L.shop] = () => { base('#d9d3c7', 200); const sg = ['#c8452f', '#1f6f78', '#e0a52b', '#30475e', '#7a3b69', '#3d7a4a', '#d96b43', '#264653', '#b5838d']; const H3 = S / 3; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) { const x = c * (S / 3), y = r * H3, w = S / 3; const s = sg[r * 3 + c]; win(x + 10, y + 52, w - 58, 108, { n: 2, sill: 0, frame: '#3a3f43', g0: '#6b6a5c', g1: '#39342b' }); win(x + w - 42, y + 52, 32, 116, { n: 1, sill: 0, frame: '#2d3134', g0: '#54564d', g1: '#2a2925' }); for (let k = 0; k < 7; k++) { a.fillStyle = `hsla(${rnd() * 360},45%,60%,.55)`; a.fillRect(x + 16 + rnd() * (w - 90), y + 88 + rnd() * 50, 6 + rnd() * 16, 8 + rnd() * 22); } both(s, H(190, 110, 0), x + 6, y + 14, w - 12, 32); a.fillStyle = 'rgba(255,255,255,.88)'; let q = x + 18; const q1 = x + w - 26 - rnd() * 40; while (q < q1) { const ww = 5 + rnd() * 10; a.fillRect(q, y + 24, ww, 12); q += ww + 4; } } };
  paint[L.metal] = () => { base('#e2e4e3', 120); for (let x = 0; x < S; x += 16) { both('#c5c9c9', H(70, 120, 0), x, 0, 6, S); both('#f1f2f1', H(190, 110, 0), x + 9, 0, 4, S); } streaks(30, .16); for (let y = 0; y < S; y += 256) both('#aeb3b3', H(90, 130, 0), 0, y, S, 4); };
  paint[L.stone] = () => { base('#e7d9bd', 220); for (let r = 0; r < 16; r++) { let x = (r % 2) * 40; const y = r * 32; while (x < S + 60) { const w = 46 + rnd() * 50, t = rnd() * 26 - 13; a.fillStyle = `rgb(${228 + t},${213 + t},${184 + t})`; a.fillRect(x + 1, y + 1, w - 2, 30); b.fillStyle = H(128 + rnd() * 50, 220, 0); b.fillRect(x + 1, y + 1, w - 2, 30); x += w; } both('#b8a98a', H(80, 230, 0), 0, y, S, 2); } for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) win(c * 128 + 34, r * 128 + 24, 60, 82, { n: 2, frame: '#5b6468' }); };
  paint[L.roof] = () => { base('#d6d3cb', 230); for (let i = 0; i < 500; i++) { a.fillStyle = `rgba(${rnd() > .5 ? 255 : 90},${rnd() > .5 ? 250 : 90},${rnd() > .5 ? 240 : 80},.05)`; a.beginPath(); a.arc(rnd() * S, rnd() * S, 4 + rnd() * 40, 0, 7); a.fill(); } for (let y = 0; y < S; y += 64) both('#bdb9b0', H(150, 230, 0), 0, y, S, 3); };
  paint[L.tiles] = () => { base('#b5573a', 190); for (let r = 0; r < 32; r++) for (let c = 0; c < 26; c++) { const x = c * S / 26 + (r % 2) * 10, y = r * 16, t = rnd() * 40 - 20; a.fillStyle = `rgb(${186 + t},${92 + t * .7},${62 + t * .5})`; a.fillRect(x, y, S / 26 - 1, 15); const g = b.createLinearGradient(x, 0, x + S / 26, 0); g.addColorStop(0, H(60, 190, 0)); g.addColorStop(.5, H(210, 190, 0)); g.addColorStop(1, H(60, 190, 0)); b.fillStyle = g; b.fillRect(x, y, S / 26, 16); R(a, 'rgba(60,20,10,.45)', x, y + 13, S / 26, 3); } };
  paint[L.paver] = () => { base('#c3bcb0', 225); const s = 16; for (let r = 0; r < S / s; r++) for (let c = 0; c < S / 32; c++) { const x = c * 32 + (r % 2) * 16, y = r * s, t = rnd() * 22 - 11, e = r % 16 === 0 ? -26 : 0; a.fillStyle = `rgb(${198 + t + e},${189 + t + e},${176 + t + e})`; a.fillRect(x + 1, y + 1, 30, s - 2); if (x + 32 > S) a.fillRect(x - S + 1, y + 1, 30, s - 2); b.fillStyle = H(150 + rnd() * 16, 215, 0); b.fillRect(x + 1, y + 1, 30, s - 2); if (x + 32 > S) b.fillRect(x - S + 1, y + 1, 30, s - 2); } for (let i = 0; i < S; i += s) { R(a, 'rgba(70,60,50,.35)', 0, i, S, 1); R(b, H(90, 230, 0), 0, i, S, 1); } };
  paint[L.grass] = () => { base('#76813f', 240); for (let i = 0; i < 15000; i++) { const x = rnd() * S, y = rnd() * S, h = 3 + rnd() * 9; a.strokeStyle = `hsl(${62 + rnd() * 26},${28 + rnd() * 22}%,${27 + rnd() * 23}%)`; a.lineWidth = 1 + rnd(); a.beginPath(); a.moveTo(x, y); a.lineTo(x + rnd() * 6 - 3, y - h); a.stroke(); if (i % 3 === 0) { b.fillStyle = H(90 + rnd() * 90, 240, 0); b.fillRect(x, y - h, 2, h); } } };
  paint[L.dirt] = () => { base('#b99b70', 245); for (let i = 0; i < 2600; i++) { const t = rnd() * 60 - 30, x = rnd() * S, y = rnd() * S, q = 1 + rnd() * rnd() * 7; a.fillStyle = `rgba(${176 + t},${148 + t},${108 + t},.8)`; a.beginPath(); a.arc(x, y, q, 0, 7); a.fill(); b.fillStyle = H(118 + rnd() * 70, 245, 0); b.beginPath(); b.arc(x, y, q, 0, 7); b.fill(); } };
  paint[L.plain] = () => { base('#ffffff', 190); };
  paint[L.asphalt] = () => { base('#77746f', 225); for (let i = 0; i < 26000; i++) { const t = 78 + rnd() * 80 | 0; a.fillStyle = `rgba(${t},${t - 2},${t - 6},.55)`; const x = rnd() * S, y = rnd() * S; a.fillRect(x, y, 1.6, 1.6); if (i % 2) { b.fillStyle = H(100 + rnd() * 60, 200 + rnd() * 40, 0); b.fillRect(x, y, 2, 2); } } for (let k = 0; k < 7; k++) { let x = rnd() * S, y = rnd() * S; a.strokeStyle = 'rgba(28,28,30,.55)'; a.lineWidth = 1.6; a.beginPath(); a.moveTo(x, y); for (let i = 0; i < 16; i++) { x += rnd() * 30 - 12; y += rnd() * 30 - 12; a.lineTo(x, y); } a.stroke(); } };
  paint[L.crops] = () => { base('#8d7449', 245); for (let y = 0; y < S; y += 32) { R(b, H(70, 245, 0), 0, y, S, 12); for (let i = 0; i < 260; i++) { a.fillStyle = `hsl(${78 + rnd() * 22},${40 + rnd() * 20}%,${28 + rnd() * 20}%)`; const x = rnd() * S, r = 2 + rnd() * 5; a.beginPath(); a.arc(x, y + 20 + rnd() * 9 - 4, r, 0, 7); a.fill(); } } };
  paint[L.curb] = () => { base('#ece9e2', 180); for (let x = 0; x < S; x += 80) { R(a, '#c23b2e', x, S / 2, 40, S / 2); R(a, '#2c67a8', x, 0, 40, S / 2); } };
  paint[L.water] = () => { base('#ffffff', 16); for (let i = 0; i < 240; i++) { const x = rnd() * S, y = rnd() * S, r = 14 + rnd() * 40, g = b.createRadialGradient(x, y, 0, x, y, r), u = rnd() > .5; g.addColorStop(0, `rgba(${u ? 190 : 66},16,0,.35)`); g.addColorStop(1, `rgba(${u ? 190 : 66},16,0,0)`); b.fillStyle = g; b.fillRect(0, 0, S, S); } };
  const speck = [6, 5, 4, 0, 0, 4, 4, 4, 8, 10, 6, 10, 10, 12, 3, 8, 12, 6, 0], str = [2.2, 2.2, 2, .5, 2.4, 2.4, 2, 2.6, 1.8, 1, 2.4, 1.6, 1.4, 2, 0, 1.1, 2.4, 0, 1.2], ph = {}; PHOTO.forEach(([l, amp, ro]) => { ph[l] = [amp, ro]; });
  const old = paint[L.stone];
  paint[L.stone] = () => { if (!shots[8]) return old(); a.drawImage(shots[8].c.canvas, 0, 0); b.drawImage(shots[8].h.canvas, 0, 0); b.globalCompositeOperation = 'multiply'; R(b, '#f00', 0, 0, S, S); b.globalCompositeOperation = 'lighter'; R(b, H(0, 208, 0), 0, 0, S, S); b.globalCompositeOperation = 'source-over'; for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) win(c * 128 + 34, r * 128 + 24, 60, 82, { n: 2, frame: '#5b6468' }); };
  for (const l of [L.road, L.sand, L.bark, L.plaster]) paint[l] = () => base('#bdbdbd'); // only if the photographs did not load
  for (let l = 0; l < N; l++) {
    setSeed(101 + l * 77); const pic = shots[l] && l !== L.stone; if (!pic) { paint[l](); if (l < 7 && l !== L.glassDark && l !== L.glassFin) plaster(.5); if (l === L.plain) plaster(.55); }
    const da = (pic ? shots[l].c : a).getImageData(0, 0, S, S).data, db = (pic ? shots[l].h : b).getImageData(0, 0, S, S).data, o = l * S * S * 4, sp = pic ? 0 : (speck[l] || 0) * (photo ? .5 : 1), st = pic || (shots[l] && l === L.stone) ? ph[l][0] : str[l] || 1; if (pic) for (let i = 0; i < db.length; i += 4) { db[i + 1] = ph[l][1]; db[i + 2] = 0; }
    for (let y = 0; y < S; y++) { const yr = S - 1 - y, yu = ((y + S - 1) & 511) * S, yd = ((y + 1) & 511) * S;
      for (let x = 0; x < S; x++) { const s = (y * S + x) * 4, d = o + (yr * S + x) * 4, n = sp ? (Math.random() - .5) * 2 * sp : 0;
        A[d] = Math.max(0, Math.min(255, da[s] + n)); A[d + 1] = Math.max(0, Math.min(255, da[s + 1] + n)); A[d + 2] = Math.max(0, Math.min(255, da[s + 2] + n)); A[d + 3] = 255;
        const dx = (db[(y * S + ((x + 1) & 511)) * 4] - db[(y * S + ((x + 511) & 511)) * 4]) / 255 * st, dy = (db[(yd + x) * 4] - db[(yu + x) * 4]) / 255 * st, il = 1 / Math.sqrt(1 + dx * dx + dy * dy);
        Bt[d] = 127.5 - dx * il * 127; Bt[d + 1] = 127.5 + dy * il * 127; Bt[d + 2] = db[s + 1]; Bt[d + 3] = db[s + 2]; } }
  }
  const tex = d => { const t = new T.DataArrayTexture(d, S, S, N); t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; };
  return { tA: { value: tex(A) }, tB: { value: tex(Bt) } };
}


const load = u => new Promise((ok, no) => new T.ImageLoader().load(new URL('../assets/tex/' + u, import.meta.url).href, ok, undefined, no));
let photo = null, rooms = null;
export async function loadSurfaces() { try { const [color, height, rm] = await Promise.all(['surface.jpg', 'height.jpg', 'rooms.jpg'].map(load)); photo = { color, height }; rooms = rm; } catch (e) { console.warn('photo textures missing, painted ones are used'); } }

function roomTexture() { // six panoramas of real rooms, 512 x 256 each
  const n = 6, w = 512, h = 256, c = document.createElement('canvas'); c.width = w; c.height = h * n; const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#6b6457'; x.fillRect(0, 0, w, h * n); if (rooms) x.drawImage(rooms, 0, 0, w, h * n);
  const d = x.getImageData(0, 0, w, h * n).data, o = new Uint8Array(d.length); for (let l = 0; l < n; l++) for (let y = 0; y < h; y++) o.set(d.subarray((l * h + y) * w * 4, (l * h + y + 1) * w * 4), (l * h + h - 1 - y) * w * 4);
  const t = new T.DataArrayTexture(o, w, h, n); t.format = T.RGBAFormat; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.wrapS = T.RepeatWrapping; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

export const WET = { value: 0 }; // rain on roads and pavements, 0..1 (weather.js)
export function cityMaterial(lite) {
  const u = { ...paintLayers(photo), tR: { value: roomTexture() }, uWet: WET, ...bake };
  photo = rooms = null;
  const m = new T.MeshStandardMaterial({ roughness: 1, metalness: 1 });
  m.defines = { ...m.defines, USE_UV: '' }; if (lite) m.defines.LITE = '';
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute float layer; attribute vec3 tint; flat varying float vL; flat varying float vK; flat varying vec3 vT; varying vec3 vW; varying vec3 vN3;
      const float REP[${N}]=float[${N}](${REP.map(v => v.toFixed(1)).join(',')});`)
      .replace('#include <fog_vertex>', `#include <fog_vertex>\n vL=layer; vT=tint; vec4 wq=vec4(transformed,1.); vec3 wn=normal;
 #ifdef USE_INSTANCING
 wq=instanceMatrix*wq; wn=mat3(instanceMatrix)*wn;
 #endif
 vW=(modelMatrix*wq).xyz; vN3=mat3(modelMatrix)*wn;
 if(layer>12.5&&layer<13.5&&vW.x<-452.) vL=20.; // the beach is sand, not soil
 vK=REP[int(vL+.5)];`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler2DArray; uniform sampler2DArray tA; uniform sampler2DArray tB; uniform sampler2DArray tR;
      flat varying float vL; flat varying float vK; flat varying vec3 vT; varying vec3 vW; varying vec3 vN3; vec4 gB; float gGlass,gRough,gBump,gMet,gPud; uniform float uWet; vec3 gRoom; vec4 gK;
      ${BAKE_PARS}
      float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
      vec3 l3(vec3 c){return c*c*(c*.305306+.682171)+c*.012523;}
      // a room behind the glass: the eye ray meets a box, a panorama gives the colour there
      vec3 room(vec3 n,vec3 v,vec2 c,vec2 sz,float dep,float h,float lay){ vec3 ux=vec3(n.z,0.,-n.x); vec3 d=vec3(dot(v,ux),v.y,max(.02,-dot(v,n))); vec3 p=vec3((c.x-.5)*sz.x,c.y*sz.y,0.);
        vec3 t=vec3(((d.x>0.?.5:-.5)*sz.x-p.x)/d.x,((d.y>0.?sz.y:0.)-p.y)/d.y,dep/d.z); float q=min(t.x,min(t.y,t.z)); vec3 k=p+d*q-vec3(0.,sz.y*.42,dep*.5); k.x*=1.15;
        return l3(textureLod(tR,vec3(atan(k.z,k.x)*.1591549+h*.5,.5+asin(clamp(k.y/length(k),-1.,1.))*.3183099,lay),0.).rgb)*(1.-.35*clamp(q/9.,0.,1.)); }`)
      .replace('#include <map_fragment>', `
      vec2 uv=vUv*vK; vec4 gA=texture(tA,vec3(uv,vL)); gB=texture(tB,vec3(uv,vL)); gGlass=vL<8.5?gB.a:0.; gRough=gB.b; gBump=1.; gMet=0.; gPud=0.; gRoom=vec3(0.);
      vec3 alb=l3(gA.rgb); vec2 wx=vW.xz, dx=dFdx(wx), dy=dFdy(wx); float eye=length(vViewPosition); bool flatUp=vN3.y>.5;
      gK=bakeAt(vW.xz+(abs(vN3.y)<.5?vN3.xz*1.3:vec2(0.)));
      if(vL<6.5||vL>7.5&&vL<8.5) alb=mix(alb*vT,alb,gGlass); else alb*=vT;
      if(flatUp&&vL>8.5){
        if(vL>14.5&&vL<15.5){ // asphalt: grain, then a photographed 26 m stretch of worn road, then lanes
          vec3 mc=l3(textureGrad(tA,vec3(wx*.0390625,19.),dx*.0390625,dy*.0390625).rgb)*2.; alb=mix(alb,vec3(.118,.116,.113)*vT,.42)*mix(vec3(1.),mc,.46); float nz=vn(wx*.13);
          alb*=.86+.30*nz;
          if(vW.y<.06){ vec2 q=abs(mod(wx+vec2(490.,360.),120.)-60.); float lat=min(q.x,q.y),lon=max(q.x,q.y),on=smoothstep(6.4,8.5,lon); float cen=lat<3.25?1.68:4.85, e=abs(lat-cen);
            float tr=1.-smoothstep(.08,.42,abs(e-.78)), oil=(1.-smoothstep(.0,.42,e))*(.35+.65*vn(wx*.45+7.)); float stop=1.-smoothstep(12.,42.,lon);
            alb*=1.-on*(tr*.13+oil*(.10+.22*stop)); gRough-=tr*.10*on+oil*.12*stop; alb=mix(alb,alb*vec3(.62,.60,.56)+vec3(.012,.010,.007),smoothstep(5.55,6.5,lat)*on*(.45+.4*nz));
            vec2 pc=(q.x<q.y?wx.yx:wx)/vec2(13.,3.3)+vec2(.0,.03), id=floor(pc), f=(fract(pc)-.5)*vec2(13.,3.3); float hh=h21(id+3.7); // repair patches with a sealed edge
            if(hh>.86&&lat<6.3){ vec2 hs=vec2(1.2+4.*fract(hh*37.),.55+.9*fract(hh*91.)); vec2 g=hs-abs(f+ (gA.r-.35)*.12); float ins=min(g.x,g.y); if(ins>0.){ alb*=mix(.40,mix(.66,1.22,step(.94,hh)),smoothstep(.03,.10,ins)); gRough+=.05; } } } }
        else if(vL>13.5&&vL<14.5){ if(vW.y<.05){ // worn road paint: the stones show through
            float gr=l3(textureGrad(tA,vec3(wx*.3125,15.),dx*.3125,dy*.3125).rgb).g*8.5, w=vn(wx*.9)*.55+vn(wx*.17+3.)*.45; alb=mix(vec3(.17,.165,.158),alb*.66,smoothstep(.34,.60,1.15-w*.85-max(0.,gr-1.)*.22)); gRough=.8; } }
        
        #ifdef LITE
        else if(vL>10.5&&vL<11.5) alb*=mix(.80,1.16,vn(wx*.045)*.6+vn(wx*.19)*.4); // phones: paving hides its repeat well enough
        #endif
        else if(vL>10.5&&vL<13.5||vL>19.5&&vL<20.5||vL>8.5&&vL<9.5||vL>15.5&&vL<16.5){ // a second, turned and larger sample hides the repeat
          mat2 R=mat2(.8,.6,-.6,.8); float k2=.0390625*vK; vec2 w2=R*wx*k2; vec3 a2=l3(textureGrad(tA,vec3(w2,vL),R*dx*k2,R*dy*k2).rgb); float n=vn(wx*.045)*.6+vn(wx*.19)*.4;
          float g2=dot(a2,vec3(.333))/max(.001,dot(l3(textureLod(tA,vec3(.5,.5,vL),8.).rgb),vec3(.333))); alb*=mix(1.,g2,vL<11.5?.35:.6)*mix(.78,1.18,n);
          if(vL>11.5&&vL<12.5){ float dry=smoothstep(.42,.86,vn(wx*.027+7.)*.7+n*.35)*.7+smoothstep(420.,520.,vW.x)*.6; alb*=1.42; alb=mix(alb,alb*vec3(1.62,1.28,1.25),min(1.,dry)); }
          if(vL>15.5&&vL<16.5) alb*=vec3(.80,.74,.80); } }
      if(uWet>0.&&flatUp&&vL>10.5&&vW.y<3.){ bool hard=vL<11.5||vL>13.5&&vL<16.5; float pn=vn(wx*.23)*.6+vn(wx*.71+3.)*.4; gPud=uWet*(hard?.35+.65*smoothstep(.50,.62,pn):.12); alb*=1.-uWet*(hard?.46:.26); gRough=mix(gRough,hard?mix(.36,.10,smoothstep(.50,.62,pn)):.7,uWet*(hard?1.:.5)); } // wet: darker, and puddles that mirror
      float nt=lk[6].z, li=0.; bool work=vL>1.5&&vL<4.5; vec3 lc=vec3(0.),rn=vec3(0.);
      if(nt>0.&&gGlass>.04&&abs(vN3.y)<.3){ // evening: who has the light on. The seed is the plane of the wall and the corner of the building, so no two houses are alike
        vec3 n=normalize(vN3); bool shop=vL>5.5&&vL<6.5; vec2 cu=vUv*(shop?3.:4.), id=floor(cu); float al=dot(vW.xz,vec2(n.z,-n.x)), kk=fwidth(al)/max(1e-7,fwidth(vUv.x)); if(kk<8.) work=false; /* metres per tile: small single windows belong to homes */ float se=floor(dot(vW.xz,n.xz)*.37+.13)*.731+floor((al-vUv.x*kk)*.37+.41)*.377+vT.r*3.1+vL;
        float q=h21(id*.173+se),q2=fract(q*57.31),q3=fract(q*131.7), share=shop?.93:work?.54:kk<8.?.80:vL>4.5&&vL<5.5?.62:.50; if(work) q=mix(h21(vec2(floor(id.x*.34)*.317,id.y*.519)+se),q,.35); else q=mix(q,h21(vec2(id.x*.41,1.7)+se),.18);
        float cool=shop?.55:work?.30:.12; lc=q2<cool?vec3(1.,.70,.40):q2>.955&&!work?vec3(.42,.62,1.):mix(vec3(1.,.46,.15),vec3(1.,.59,.27),q3); li=step(q,share)*(shop?1.:work?.12+.85*q3*q3:(kk<8.?.9:.40)+1.15*q3*q3);
        vec2 fw=fwidth(vUv)*(shop?3.:4.); float m=smoothstep(.45,1.1,max(fw.x,fw.y)); li=mix(li,share*(work?.6:1.05),m)*power(vW.xz-n.xz*.6); lc=mix(lc,vec3(1.,.58,.27),m); }
      if(gGlass>.4){ vec3 V=normalize(vW-cameraPosition), n=normalize(vN3); float nr; gRoom=alb*.55; rn=lc*li*(work?.42:.66);
        #ifndef LITE
        const float FAR=1.;
        #else
        const float FAR=.45;
        #endif
        nr=1.-smoothstep(55.*FAR,95.*FAR,eye);
        if(nr>0.01&&abs(n.y)<.3){ bool shop=vL>5.5&&vL<6.5; vec2 k=shop?vec2(3.):vec2(4.); vec2 cu=vUv*k, id=floor(cu)+floor(vT.rg*97.)+floor(vW.xz*.02), c=fract(cu); float h=h21(id*.173+vL),h2=fract(h*57.31);
          vec2 sz=shop?vec2(4.27,3.9):vec2(3.2,3.); float lay=shop?floor(h*3.99):4.+step(.5,h2); vec3 rm=room(n,V,c,sz,shop?6.:4.2,h2,lay)*(shop?1.25:.20+.5*step(.84,h));
          if(!shop){ float cv=h2*.62, x=abs(c.x-.5)*2.; float cur=vL>2.5&&vL<4.5?0.:smoothstep(1.-cv,1.-cv+.02,x+.02*sin(c.y*9.)); vec3 cl=mix(vec3(.50,.46,.38),vec3(.34,.37,.40),step(.6,fract(h*13.)))*(.62+.38*abs(sin(vUv.x*230.+sin(c.y*7.))));
            if(h>.62&&h<.80){ cur=step(1.-h2*.9,c.y); cl=vec3(.45,.43,.39)*(.55+.45*step(.35,fract(vUv.y*170.))); } rn=mix(rn,lc*li*mix(rm/(.20+.5*step(.84,h))*2.6,cl*1.5,cur*.92),nr); rm=mix(rm,cl*.55,cur*.92); } else rn=mix(rn,lc*li*rm*2.2,nr);
          gRoom=mix(gRoom,rm,nr*smoothstep(.4,.8,gGlass)); }
        if(nt>0.) gRoom=mix(gRoom,rn+vec3(.0016,.0022,.0040),nt);
        alb=mix(alb,vec3(0.),smoothstep(.4,.8,gGlass)); gMet=0.; gRough=min(gRough,.045); }
      else if(nt>0.) gRoom=lc*li*gGlass*1.15*nt; // far away the glass is thinner than a pixel, its light is still there
      if(vL>6.5&&vL<7.5) gMet=.25;
      diffuseColor.rgb=alb;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(gRough,.03,1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gMet;')
      .replace('#include <normal_fragment_maps>', `{ vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition); vec2 s0=dFdx(uv),s1=dFdy(uv);
        vec3 q1p=cross(q1,normal),q0p=cross(normal,q0); vec3 tt=q1p*s0.x+q0p*s1.x, bb=q1p*s0.y+q0p*s1.y; float dt=max(dot(tt,tt),dot(bb,bb)); float sc=dt==0.?0.:inversesqrt(dt);
        vec2 nn=(gB.rg*2.-1.)*(1.-.92*gPud); float nz=sqrt(max(0.,1.-dot(nn,nn))); if(gGlass>.5&&vL<6.5){vec2 c=floor(vUv*vec2(8.,4.))+vL; nn=(vec2(h21(c),h21(c+9.1))-.5)*.022;}
        normal=normalize(tt*sc*nn.x+bb*sc*nn.y+normal*nz); }`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gRoom*.9;')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n if(gGlass>.4){ material.specularColor=vec3(vL>2.5&&vL<4.5?.30:.11); material.specularColorBlended=material.specularColor; }')
      .replace(...BAKE_SUN('gK', 'vW.y'))
      .replace(...BAKE_AO('bakeSky(gK,vW.y)', 'lampAt(vW.xz+(abs(vN3.y)<.5?vN3.xz*1.6:vec2(0.)),vW.y,1.-smoothstep(.3,.7,vN3.y))'))
      // what stands opposite is mirrored too: below the skyline the glass shows walls, not sky
      .replace('#include <opaque_fragment>', `if(gGlass>.4){ vec3 V=normalize(vW-cameraPosition), rr=reflect(V,inverseTransformDirection(normal,viewMatrix)); vec2 az=normalize(rr.xz+1e-4); vec2 far=vW.xz+az*34.; float yy=vW.y+rr.y*34.; vec2 bl=floor(far/14.); float top=6.+26.*h21(bl)-max(0.,vW.y-18.)*.35; float hid=1.-smoothstep(-.8,.8,yy-top);
        float w=step(.42,fract(yy*.3125))*step(.38,fract((far.x+far.y)*.29)); vec3 opp=mix(vec3(.34,.30,.24),vec3(.09,.105,.12),w)*(.55+.7*h21(bl+5.)); if(lk[6].z>0.) opp=mix(opp,vec3(.010,.013,.022)+(1.-w)*vec3(.42,.24,.10)*step(.55,h21(bl*.7+floor((far.x+far.y)*.29)*.31+floor(yy*.3125))),lk[6].z); float F=dot(material.specularColor,vec3(.333))+(1.-dot(material.specularColor,vec3(.333)))*pow(1.-clamp(abs(dot(V,normalize(vN3))),0.,1.),5.); outgoingLight=mix(outgoingLight,outgoingLight-reflectedLight.indirectSpecular+opp*F*1.1,hid); outgoingLight*=1.; }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'city' + (lite ? 'L' : '');
  return m;
}

// See-through model of a building that is only planned: pale blue glass, brighter towards the edges.
// One mesh, drawn twice: first only depth, then the nearest faces, so inner walls never show.
export function ghostMaterial(mat) { void mat; // geometry of the city material fits as it is
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: true, depthFunc: T.LessEqualDepth, side: T.FrontSide, fog: true, toneMapped: true,
    uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, { tint: { value: new T.Color(.22, .56, .98) }, alpha: { value: .66 }, tm: { value: 0 } }]),
    vertexShader: `#include <common>\n#include <fog_pars_vertex>\n attribute float layer; attribute vec3 tint; varying vec3 vN2; varying vec3 vT; varying vec3 vW2;
      void main(){ vec4 p=vec4(position,1.); vec3 n=normal;
      #ifdef USE_INSTANCING
       p=instanceMatrix*p; n=mat3(instanceMatrix)*n;
      #endif
       vT=tint; p=modelMatrix*p; vW2=p.xyz; vN2=mat3(modelMatrix)*n; vec4 mvPosition=viewMatrix*p; gl_Position=projectionMatrix*mvPosition;
       #include <fog_vertex>
      }`,
    fragmentShader: `#include <common>\n#include <fog_pars_fragment>\n uniform vec3 tint; uniform float alpha; varying vec3 vN2; varying vec3 vT; varying vec3 vW2;
      void main(){ vec3 n=normalize(vN2),v=normalize(cameraPosition-vW2); float f=pow(1.-abs(dot(n,v)),2.2), s=.55+.45*max(0.,dot(n,lk[7].xyz)); vec3 c=mix(tint,tint*vT*1.3,.35)*s*1.15; float ln=smoothstep(.93,1.,abs(fract(vW2.y*.3125)*2.-1.));
       gl_FragColor=vec4(c+vec3(.75,.9,1.)*(f*.9+ln*.18*(1.-abs(n.y))),clamp((alpha+f*.45+ln*.10)*(n.y>.9&&vN2.y>.9?.72:1.),0.,.95));
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
      }` });
  return m;
}
// Attach the ghost to a mesh (keeps its geometry). Returns the mesh; draw order puts the depth pass first.
export function ghost(mesh) {
  const g = ghostMaterial(), z = new T.MeshBasicMaterial({ colorWrite: false }); mesh.material = g; mesh.castShadow = mesh.receiveShadow = false; mesh.renderOrder = 4; const pre = mesh.isInstancedMesh ? new T.InstancedMesh(mesh.geometry, z, mesh.count) : new T.Mesh(mesh.geometry, z); if (mesh.isInstancedMesh) pre.instanceMatrix = mesh.instanceMatrix; pre.renderOrder = 3; z.transparent = true; mesh.add(pre); return mesh;
}
