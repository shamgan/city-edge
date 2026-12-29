// The open question at the end of a mission: the student writes, compares with a model answer and ticks what is there. No points. The draft is kept with the game.
import { $, show, el, press } from './ui.js?v=30f849f';
import { OPEN as U } from './content-open.js?v=30f849f';
const tasks = l => l.map((t, i) => el('p', { className: 'task' }, el('b', { textContent: l.length > 1 ? `(${i + 1})` : '' }), el('span', { textContent: t })));
export async function openQuestion(id, G, save, sound) {
  const Q = U[id], p = show($('#board')), O = G.open = Object.assign({ text: '', ticks: [] }, G.open); let t = 0; p.className = 'panel open';
  for (;;) {
    const a = el('textarea', { id: 'answer', value: O.text, maxLength: 1500, rows: 6, placeholder: U.place }), f = el('p', { className: 'fb' }), go = el('button', { className: 'go', textContent: U.go }), skip = el('button', { className: 'alt', textContent: U.skip }); f.setAttribute('role', 'status');
    a.oninput = () => { O.text = a.value; f.textContent = ''; clearTimeout(t); t = setTimeout(save, 400); };
    p.replaceChildren(el('h2', { textContent: U.title }), el('p', { textContent: U.sub }), el('div', { className: 'ask' }, el('p', { textContent: Q.text }), ...tasks(Q.tasks)), el('label', { htmlFor: 'answer', textContent: U.label }), a, el('p', { className: 'ex', textContent: U.kept }), f, el('div', { className: 'ft' }, go, skip)); p.scrollTop = 0;
    const done = await new Promise(r => { go.onclick = () => { if (O.text.trim().length < 12) { f.textContent = U.short; a.focus(); return; } r(1); }; skip.onclick = () => r(0); }); clearTimeout(t); a.blur(); if (!done) break; save(); sound.tap();
    const next = el('button', { className: 'go', textContent: U.next }), fix = el('button', { className: 'alt', textContent: U.fix }), copy = el('button', { className: 'alt small', textContent: U.copy }), sum = el('p', { className: 'fb' }); sum.setAttribute('role', 'status'); const tell = () => { sum.textContent = O.ticks.length === Q.check.length ? U.all : O.ticks.length ? U.some : ''; };
    const box = el('div', { className: 'opts ticks' }, ...Q.check.map((c, i) => { const b = el('button', { textContent: c }); b.setAttribute('aria-pressed', O.ticks.includes(i)); b.onclick = () => { O.ticks = O.ticks.includes(i) ? O.ticks.filter(q => q !== i) : [...O.ticks, i]; b.setAttribute('aria-pressed', O.ticks.includes(i)); sound.tap(); tell(); save(); }; return b; }));
    copy.onclick = async () => { const text = [Q.text, ...Q.tasks.map((q, i) => `(${i + 1}) ${q}`), '', O.text.trim()].join('\n'); try { await navigator.clipboard.writeText(text); copy.textContent = U.copied; } catch (e) { copy.textContent = U.noCopy; } };
    p.replaceChildren(el('h2', { textContent: U.title2 }), el('div', { className: 'two' }, el('section', {}, el('h3', { textContent: U.yours }), el('p', { className: 'own', textContent: O.text.trim() }), copy), el('section', { className: 'mod' }, el('h3', { textContent: U.model }), ...tasks(Q.model), ...(Q.also ? [el('p', { className: 'ex', textContent: Q.also })] : []))), el('h3', { textContent: U.check }), box, sum, el('div', { className: 'ft' }, next, fix)); p.scrollTop = 0; tell();
    const end = await new Promise(r => { press(next).then(() => r(1)); fix.onclick = () => r(0); }); if (end) break;
  }
  p.className = 'panel'; show(p, false);
}
