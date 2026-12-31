// The garage: a colour and a name on the number plate for every car, and more cars for the first mission and for free driving. What opens depends on finished missions, scores and hidden places.
import * as T from '../vendor/three.module.min.js?v=d85abd8';
import { $, el, show, press } from './ui.js?v=d85abd8';
import { GARAGE as U, FINDS } from './content-extra.js?v=d85abd8';
import { kept } from './keep.js?v=d85abd8';
import { found, album } from './finds.js?v=d85abd8';
import { tall } from './camera.js?v=d85abd8';
import { acc } from './access.js?v=d85abd8';
const GAMES = ['factory', 'rush', 'wave', 'chase', 'final'], OF = { rush: 'family', wave: 'pickup', chase: 'eco', final: 'city' }, FIXED = ['eco', 'city', 'police'], NEED = { family: 'rush', pickup: 'wave', eco: 'chase', city: 'final' }, BASE = { sport: 0, family: 1, pickup: 2 };
// what was opened stays open, also after the results themselves were deleted from the device
function open() { const o = new Set(kept.habit('open') || ['sport']); for (const [c, g] of Object.entries(NEED)) if (kept.best(g) !== null) o.add(c); const s = GAMES.map(g => kept.best(g) ?? -1); if (s.filter(v => v >= 90).length >= 3) o.add('police'); if (s.some(v => v >= 90)) o.add('p8'); if (found().length >= FINDS.list.length) o.add('p9'); return o; }
// after a mission: the names of what has just been opened
export function news() { const was = new Set(kept.habit('open') || ['sport']), now = open(), l = [...now].filter(k => !was.has(k)); kept.habit('open', [...now]); return l.map(k => (k[0] === 'p' && k.length === 2 ? `${U.paint} ${U.paints[+k[1]][0]}` : U.cars[k][0])); }
const mine = () => ({ car: 'sport', paint: null, plate: '', ...kept.habit('garage') });
const clean = t => t.replace(/[^\u0590-\u05ffA-Za-z0-9 .'"-]/g, '').trim().slice(0, 8);
function dress(car, kind) { // colour and plate on a car that is not yet in the scene
  const g = mine(); if (g.paint !== null && !FIXED.includes(kind)) { const p = U.paints[g.paint]; if (p) { car.mats.paint.color.setHex(p[1]); if (kind !== 'pickup') { const gold = g.paint === 9; car.mats.paint.metalness = gold ? .85 : g.paint === 2 ? .05 : .45; car.mats.paint.roughness = gold ? .26 : .33; } } }
  const t = clean(g.plate), m = []; car.root.traverse(o => { if (/^plate-/.test(o.name)) m.push(o); }); if (!t || !m.length || kind === 'police') return; const c = document.createElement('canvas'); c.width = 416; c.height = 92; const x = c.getContext('2d'); x.fillStyle = '#0c0c0c'; x.fillRect(0, 0, 416, 92); x.fillStyle = '#f6c414'; x.fillRect(4, 4, 408, 84); x.fillStyle = '#1c3f94'; x.fillRect(4, 4, 34, 84); x.fillStyle = '#111'; x.font = '700 70px Rubik, Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 224, 51, 356);
  const q = new T.CanvasTexture(c); q.colorSpace = T.SRGBColorSpace; q.anisotropy = 8; const s = new T.MeshStandardMaterial({ map: q, roughness: .45 }); for (const o of m) o.material = s;
}
async function make(kind) { await document.fonts.load('700 70px Rubik', 'אב').catch(() => 0); const own = await import('./veh-own.js?v=d85abd8'), car = kind === 'sport' ? await (await import('./vehicles.js?v=d85abd8')).loadCar() : kind === 'pickup' ? own.pickup() : await own.family({ family: '', eco: 'eco', city: 'city', police: 'police' }[kind]); dress(car, kind); return { own, car }; }
let now = 'sport'; // which car stands in the scene
export async function outfit(W, sound, mission, free) { // the right car for this mission, with the student's colour and plate
  const g = mine(), kind = mission === 'factory' || free ? (open().has(g.car) ? g.car : 'sport') : OF[mission]; if (free && g.car === 'sport' && mission !== 'factory') return; // free driving goes on in the car of the story, unless another one was chosen
  if (kind === now && kind === 'sport') { const plain = g.paint === null && !clean(g.plate); if (plain) return; } else if (kind === now && free) return; const { own, car } = await make(kind); own.swap(W, car); now = kind; sound.motor = car.motor;
}
// the page itself: the car stands on the square, the camera goes round it
export async function garage({ W, cam, sound, name }) {
  const P = W.player, was = [P.x, P.z, P.h], g = mine(), o = open(), box = show($('#garage')), U1 = {}; if (!g.plate && name) g.plate = clean(name); let busy = false, again = false; const keep = () => kept.habit('garage', g); W.traffic.rush.clear(-116, 40, 30); P.place(-116, 41, 2.5); cam.show();
  async function put() { if (busy) { again = true; return; } busy = true; do { again = false; keep(); const { own, car } = await make(g.car); own.swap(W, car); now = g.car; sound.motor = car.motor; } while (again); busy = false; }
  const row = (name, l) => el('div', { className: 'gr' }, el('b', { textContent: name }), el('div', { className: 'gl' }, ...l));
  const draw = () => { for (const [k, b] of Object.entries(U1)) b.setAttribute('aria-pressed', k === 'c_' + g.car || k === 'p_' + (g.paint ?? BASE[g.car])); for (const k in U1) if (k[0] === 'p') U1[k].disabled = FIXED.includes(g.car) || !!U1[k].dataset.no; hint.textContent = FIXED.includes(g.car) ? U.fixed : ''; };
  const hint = el('p', { className: 'gh' }); hint.setAttribute('role', 'status');
  const cars = Object.entries(U.cars).map(([k, [n, need]]) => { const no = !o.has(k), b = U1['c_' + k] = el('button', { type: 'button', className: 'gc' + (no ? ' no' : '') }, el('span', { textContent: n }), no ? el('small', { textContent: need }) : ''); b.onclick = () => { if (no) { hint.textContent = `${n}: ${need}`; sound.bad(); return; } sound.tap(); g.car = k; draw(); put(); }; return b; });
  const paints = U.paints.map(([n, c, need], i) => { const no = need && !o.has('p' + i), b = U1['p_' + i] = el('button', { type: 'button', className: 'gp' + (no ? ' no' : '') }); b.style.setProperty('--c', '#' + new T.Color(c).getHexString()); b.setAttribute('aria-label', no ? `${n}. ${need}` : n); b.title = n; b.onclick = () => { if (no) { hint.textContent = `${n}: ${need}`; sound.bad(); return; } sound.tap(); g.paint = i; draw(); put(); }; return b; });
  const inp = el('input', { id: 'plate', maxLength: 8, value: g.plate, autocomplete: 'off', placeholder: U.plateTip }); let tm = 0; inp.oninput = () => { g.plate = clean(inp.value); clearTimeout(tm); tm = setTimeout(put, 450); };
  const go = el('button', { type: 'button', className: 'go', textContent: U.done }), alb = el('button', { type: 'button', className: 'alt', textContent: FINDS.count.replace('{n}', found().length) }); alb.onclick = () => album();
  box.replaceChildren(el('h2', { textContent: U.title }), el('p', { textContent: U.sub }), row(U.car, cars), row(U.paint, paints), el('div', { className: 'gr' }, el('label', { htmlFor: 'plate', textContent: U.plate }), inp), hint, el('div', { className: 'ft' }, go, alb)); draw(); put(); go.focus({ preventScroll: true });
  await press(go); clearTimeout(tm); keep(); while (busy) await new Promise(r => setTimeout(r, 60)); show(box, false); P.place(...was); cam.mode = 'title';
}
void acc; void tall;
