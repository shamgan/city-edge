// "התעודות שלי": finished missions are kept on this device only (small photo + results) and redrawn on demand.
import { TEXT, textOf } from './content.js?v=4a0fd75';
import { $, show, el } from './ui.js?v=4a0fd75';
const KEY = 'city-edge-certs', MAX = 24;
const mem = []; let off = false; // when the browser refuses storage, certificates live until the page closes
export const list = () => { if (off) return mem.slice(); try { const l = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(l) ? l : []; } catch (e) { off = true; return mem.slice(); } };
const write = l => { mem.splice(0, mem.length, ...l); if (off) return { ok: false }; for (let k = l.length; k >= 0; k--) { try { localStorage.setItem(KEY, JSON.stringify(l.slice(0, k))); return { ok: k > 0 || !l.length, dropped: k < l.length }; } catch (e) { if (k <= 1) { off = true; return { ok: false }; } } } return { ok: false }; };
export function keep(d, photo) { const c = document.createElement('canvas'); c.width = 720; c.height = 507; c.getContext('2d').drawImage(photo, 0, 0, 720, 507); const l = list(); l.unshift({ ...d, id: Date.now(), photo: c.toDataURL('image/jpeg', .8) }); return write(l.slice(0, MAX)); }
export const best = m => list().filter(c => c.mission === m).reduce((b, c) => (!b || c.score > b.score ? c : b), null);
const img = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
// opens the archive; resolves when it is closed
export function archive(openCert) {
  const p = show($('#certs')); return new Promise(done => {
    const draw = () => { const l = list(), T = TEXT.archive; const g = el('ul', { className: 'cl' }); const tops = new Set(Object.keys(TEXT.missions).map(m => best(m)?.id)); for (const c of l) { const im = el('img', { alt: '', width: 144, height: 101 }); if (/^data:image\/jpeg;base64,[\w+/=]+$/.test(c.photo || '')) im.src = c.photo; const b = el('button', { className: 'cc' }, im, el('span', {}, el('b', { textContent: c.name }), el('i', { textContent: `${TEXT.missions[c.mission]?.name || ''}, ${c.date}` }), el('u', { textContent: tops.has(c.id) ? (c.weak === 'full' ? TEXT.improve.full : T.best) : T.next + (textOf(c.mission).improve[c.weak] || '') })), el('strong', { textContent: c.score })); b.setAttribute('aria-label', `תעודה: ${c.name}, ניקוד ${c.score}, ${c.date}`); b.onclick = async () => { show(p, false); await openCert(c, await img(im.src)); show(p); draw(); };
        const x = el('button', { className: 'cx', textContent: T.del }); x.onclick = () => { if (x.dataset.sure) { if (performance.now() - x.dataset.sure < 500) return; /* a double click is not a yes */ write(list().filter(q => q.id !== c.id)); draw(); } else { x.dataset.sure = performance.now(); x.textContent = T.sure; setTimeout(() => { delete x.dataset.sure; x.textContent = T.del; }, 3000); } }; g.append(el('li', {}, b, x)); }
      const back = el('button', { className: 'go', textContent: T.back }); back.onclick = () => { show(p, false); done(); }; p.replaceChildren(el('h2', { textContent: T.title }), el('p', { textContent: off && l.length ? T.noStore : l.length ? T.sub : T.empty }), g, el('div', { className: 'ft' }, back)); back.focus({ preventScroll: true }); };
    draw(); });
}
