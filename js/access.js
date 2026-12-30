// Accessibility: the settings page (text size, strong colours, less motion, no driving, letter shortcuts), and the rules that every open page follows:
// what is behind it cannot be reached, Escape closes it where that is allowed, and the focus goes back to where it was.
import { kept } from './keep.js?v=6410fc2';
import { ACC as T } from './content-access.js?v=6410fc2';
const $ = s => document.querySelector(s), el = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e; };
const S = Object.assign({ text: 0, strong: 0, calm: matchMedia('(prefers-reduced-motion:reduce)').matches ? 1 : 0, ride: 0, keys: 1 }, kept.habit('acc'));
export const acc = { get calm() { return !!S.calm; }, get ride() { return !!S.ride; }, get letters() { return !!S.keys; }, get strong() { return !!S.strong; } };
function apply() { const c = document.body.classList; c.toggle('big1', S.text === 1); c.toggle('big2', S.text === 2); c.toggle('strong', !!S.strong); c.toggle('calm', !!S.calm); c.toggle('nokeys', !S.keys); }
const put = (k, v) => { S[k] = v; kept.habit('acc', { ...S }); apply(); };
apply();

// one page with all the settings; resolves when it is closed
export function settings() {
  const p = $('#acc'), size = el('div', { className: 'seg' }), go = el('button', { type: 'button', className: 'go', textContent: T.close }), list = el('div', { className: 'sw' }); size.setAttribute('role', 'group'); size.setAttribute('aria-label', T.size);
  const bs = T.sizes.map((t, i) => { const b = el('button', { type: 'button', textContent: t }); b.setAttribute('aria-pressed', S.text === i); b.onclick = () => { put('text', i); bs.forEach((q, j) => q.setAttribute('aria-pressed', i === j)); b.scrollIntoView({ block: 'nearest' }); }; size.append(b); return b; });
  for (const [k, [name, what]] of Object.entries(T.flags)) { const st = el('i'), b = el('button', { type: 'button' }, el('span', {}, el('b', { textContent: name }), el('small', { textContent: what })), st), draw = () => { b.setAttribute('aria-checked', !!S[k]); st.textContent = S[k] ? T.on : T.off; }; b.setAttribute('role', 'switch'); st.setAttribute('aria-hidden', 'true'); b.onclick = () => { put(k, S[k] ? 0 : 1); draw(); }; draw(); list.append(b); }
  p.replaceChildren(el('h2', { textContent: T.title }), el('p', { textContent: T.sub }), el('h3', { textContent: T.size }), size, list, el('p', { className: 'st' }, el('a', { href: 'accessibility.html', target: '_blank', rel: 'noopener', textContent: T.statement })), el('div', { className: 'ft' }, go)); p.hidden = false; p.scrollTop = 0; bs[S.text].focus({ preventScroll: true });
  return new Promise(r => { go.onclick = () => { p.hidden = true; r(); }; });
}

// ---- open pages ----
const DLG = ['#call', '#arrive', '#note', '#board', '#score', '#bigmap', '#over', '#card', '#cert'], BACK = ['#hud', '#drone', '#title']; let last = null;
addEventListener('focusin', e => { if (!e.target.closest?.([...DLG, '#acc'].join())) last = e.target; });
function sync() {
  const top = !$('#acc').hidden, l = DLG.filter(q => !$(q).hidden), open = top || l.length > 0; for (const q of BACK) $(q).inert = open; for (const q of DLG) $(q).inert = top;
  for (const q of l) { const d = $(q), h = d.querySelector('h2,b'); if (h) d.setAttribute('aria-label', h.textContent); }
  const now = document.activeElement; if (!open && (!now || now === document.body || now.closest('[hidden]')) && last?.isConnected && last.offsetParent) last.focus({ preventScroll: true });
}
{ const o = new MutationObserver(sync); for (const q of [...DLG, '#acc']) o.observe($(q), { attributes: true, attributeFilter: ['hidden'] }); }
addEventListener('keydown', e => { if (e.code !== 'Escape') return; for (const q of ['#acc', '#bigmap', '#score']) if (!$(q).hidden) { e.stopImmediatePropagation(); $(q).querySelector('.ft .go')?.click(); return; } }, true);
addEventListener('input', e => { if (e.target.type === 'range') setTimeout(() => e.target.setAttribute('aria-valuetext', $('#ask .time')?.textContent || e.target.value)); });
// a line for screen readers only
export const tell = t => { const e = $('#live'); e.textContent = ''; setTimeout(() => { e.textContent = t; }, 60); };
