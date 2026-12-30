// Ten hidden places in the city: a golden coin on the road, and behind it a view from above with a concept from the booklet. What was found stays on this device.
import * as T from '../vendor/three.module.min.js?v=3a89209';
import { $, el, show, press, tip, wait } from './ui.js?v=3a89209';
import { FINDS as F } from './content-extra.js?v=3a89209';
import { kept } from './keep.js?v=3a89209';
import { voice, speaker } from './voice.js?v=3a89209';
import { tall } from './camera.js?v=3a89209';
export const found = () => (kept.habit('finds') || []).filter(id => F.list.some(f => f.id === id));
// the album: what was found, and how many are still waiting
export async function album() {
  const p = show($('#note')), l = found(), go = el('button', { className: 'go', textContent: F.back }); p.scrollTop = 0;
  p.replaceChildren(el('h2', { textContent: F.album }), el('p', { textContent: l.length ? F.count.replace('{n}', l.length) : F.none }), el('ul', { className: 'nl' }, ...F.list.map(f => (l.includes(f.id) ? el('li', {}, el('b', { textContent: f.name }), el('span', { textContent: f.text })) : el('li', { className: 'miss' }, el('b', { textContent: '?' }), el('span', { textContent: F.missing }))))), el('div', { className: 'ft' }, go)); await press(go); show(p, false);
}
export function finds(K) {
  const { W, P, cam, input, sound, G } = K, coins = []; let group = null, t = 0, seen = 0, hinted = new Set(), busy = false;
  function make() {
    group = new T.Group(); const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#ffc53d'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#a8690c'; x.lineWidth = 9; x.beginPath(); x.arc(64, 64, 54, 0, 7); x.stroke(); x.fillStyle = '#7a4a05'; x.font = '800 88px Rubik, Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('?', 64, 69);
    const q = new T.CanvasTexture(c); q.colorSpace = T.SRGBColorSpace; const face = new T.MeshStandardMaterial({ map: q, metalness: .35, roughness: .3, emissive: 0xffb020, emissiveMap: q, emissiveIntensity: .55 }), rim = new T.MeshStandardMaterial({ color: 0xd99a1e, metalness: .8, roughness: .3, emissive: 0xb87408, emissiveIntensity: .4 }), g = new T.CylinderGeometry(.78, .78, .13, 36).rotateX(Math.PI / 2);
    for (const f of F.list) { const m = new T.Mesh(g, [rim, face, face]); m.position.set(f.at[0], 1.35, f.at[1]); m.castShadow = true; group.add(m); coins.push({ f, m }); } W.scene.add(group);
  }
  // the coins stand only in the city itself, and not while the player follows somebody
  const here = () => ['factory', 'rush', 'final'].includes(G.mission) || G.stage === 'done', city = () => !(P.town && P.town.far) && here();
  async function open(f) {
    busy = true; const l = [...found(), f.id]; kept.habit('finds', l); K.stop(); sound.win(); await wait(250); K.hud(false); const c = f.cam, far = tall() ? 1.12 : 1; await cam.flyTo([c[1][0] + (c[0][0] - c[1][0]) * far, c[0][1] * far, c[1][2] + (c[0][2] - c[1][2]) * far], [c[1][0], c[1][1] - (tall() ? 16 : 6), c[1][2]], 2600, tall() ? c[2] + 10 : c[2]);
    const p = show($('#card')), go = el('button', { className: 'go', textContent: F.go }); p.replaceChildren(el('small', { textContent: F.title.replace('{n}', l.length) }), el('h2', { textContent: f.name }), el('p', { textContent: f.text }), ...(l.length === F.list.length ? [el('p', { className: 'ex', textContent: F.all })] : []), speaker(), go); voice.say('', `${f.name}. ${f.text}`); await press(go); voice.hush(); show(p, false); await cam.behind(1500); busy = false; K.drive(); K.onFind?.(l.length);
  }
  return {
    get busy() { return busy; },
    step(dt) {
      const on = city(); if (!group) { if (!on || cam.mode !== 'chase') return; make(); } group.visible = on; if (!on) return; t += dt; const l = found(), live = cam.mode === 'chase' && !input.freeze && !busy && !K.trouble(); if (live) seen += dt; /* the first seconds of driving belong to the rules of the road */
      for (const { f, m } of coins) { const got = l.includes(f.id), d = Math.hypot(P.x - f.at[0], P.z - f.at[1]); m.visible = !got && d < 170; if (!m.visible) continue; m.rotation.y = t * 2.2; m.position.y = 1.35 + Math.sin(t * 2.6) * .12; if (!live) continue; if (d < 62 && seen > 12 && !hinted.has(f.id)) { hinted.add(f.id); tip(F.near, 4200, 'ok'); } if (d < 3.6) { m.visible = false; open(f); return; } }
    },
    marks: () => (group && group.visible ? coins.filter(c => c.m.visible && Math.hypot(P.x - c.f.at[0], P.z - c.f.at[1]) < 95).map(c => ({ t: '?', x: c.f.at[0], z: c.f.at[1], gold: true })) : []),
  };
}
