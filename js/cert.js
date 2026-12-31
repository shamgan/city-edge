// The certificate: one tall picture that fits a phone screenshot.
import { TEXT, MAX, textOf } from './content.js?v=d85abd8';
const INK = '#10262c', CO = '#ff5b3a', SAND = '#ffe9c7', TEAL = '#1b7c7e', B = 'Rubik,sans-serif', K = 'Karantina,Rubik,sans-serif';
export async function drawCert(c, d, photo) {
  await Promise.all(['700 90px Karantina', '800 60px Rubik', '600 40px Rubik'].map(f => document.fonts.load(f, 'אבג 123').catch(() => 0)));
  const g = c.getContext('2d'), W = 1080, H = 1620, R = W - 56, M = TEXT.missions[d.mission], Q = textOf(d.mission), L = TEXT.laws; g.setTransform(1, 0, 0, 1, 0, 0); g.direction = 'rtl'; g.textBaseline = 'alphabetic';
  const T = (t, x, y, f, col, al = 'right') => { g.font = f; g.fillStyle = col; g.textAlign = al; g.fillText(t, x, y); };
  const wrap = (t, y, f, col, lh, max) => { g.font = f; let l = ''; for (const w of t.split(' ')) { if (g.measureText(l + ' ' + w).width > max) { T(l, R, y, f, col); l = w; y += lh; } else l += (l ? ' ' : '') + w; } T(l, R, y, f, col); return y + lh; };
  g.fillStyle = SAND; g.fillRect(0, 0, W, H); if (photo) g.drawImage(photo, 0, 0, W, 760); else { g.fillStyle = TEAL; g.fillRect(0, 0, W, 760); }
  const q = g.createLinearGradient(0, 0, 0, 330); q.addColorStop(0, 'rgba(11,27,32,.72)'); q.addColorStop(1, 'rgba(11,27,32,0)'); g.fillStyle = q; g.fillRect(0, 0, W, 330);
  T('עיר על הקצה', R, 150, `700 150px ${K}`, SAND); T(`משימה ${M.n}: ${M.name}`, W - 60, 212, `600 40px ${B}`, '#fff');
  g.fillStyle = INK; g.fillRect(0, 640, W, H); g.fillStyle = SAND; g.fillRect(0, 700, W, H - 700); T('תעודת שטח', R, 684, `600 36px ${B}`, '#fff'); T(d.date, 56, 684, `600 36px ${B}`, '#ffc53d', 'left');
  // score disc
  const X = 226, Y = 884, r = 160; g.fillStyle = CO; g.beginPath(); g.arc(X, Y, r, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 8; g.beginPath(); g.arc(X, Y, r - 16, 0, 7); g.stroke(); T(String(d.score), X, Y + 58, `700 214px ${K}`, '#fff', 'center'); T('ניקוד', X, Y + 108, `700 36px ${B}`, '#fff', 'center');
  let fs = 150; g.font = `700 ${fs}px ${K}`; while (g.measureText(d.name).width > 600 && fs > 60) g.font = `700 ${fs -= 6}px ${K}`; T(d.name, R, 846, `700 ${fs}px ${K}`, INK);
  T(L.certGeo.replace('{n}', d.geo), R, 920, `700 38px ${B}`, INK); T(d.fine ? L.certFine.replace('{n}', d.fine) : L.certDrive.replace('{n}', d.drive), R, 974, `700 38px ${B}`, INK);
  if (!faults(d)) T(L.certClean, R, 1022, `600 32px ${B}`, '#176a6c'); // offences are told under the picture, not in the shared image
  g.fillStyle = INK; g.fillRect(56, 1080, W - 112, 4); let y = 1138; T(Q.certQ, R, y, `700 44px ${B}`, CO); const pr = Q.care.options[d.care]; wrap(Q.certWhy[d.outcome].replace('{plot}', TEXT.plots[d.first]?.name || '').replace('{n}', d.right) + (pr ? ' ' + Q.certPromise.replace('{promise}', pr[1]) : ''), y + 56, `600 36px ${B}`, INK, 49, W - 112);
  T(TEXT.certConcepts, R, 1398, `700 36px ${B}`, INK); let x = R; const all = d.all || Q.concepts, k = all.length > 6 ? .8 : 1; y = 1420; for (const t of all) { const ok = d.concepts.includes(t), ft = `700 ${34 * k}px ${B}`; g.font = ft; const w = g.measureText(t).width + 88 * k; if (x - w < 50) { x = R; y += 82 * k; } g.fillStyle = ok ? TEAL : 'rgba(16,38,44,.12)'; g.beginPath(); g.roundRect(x - w, y, w, 68 * k, 13); g.fill(); g.strokeStyle = ok ? '#fff' : 'rgba(16,38,44,.45)'; g.lineWidth = 6 * k; g.lineCap = g.lineJoin = 'round'; g.beginPath(); if (ok) { g.moveTo(x - 50 * k, y + 35 * k); g.lineTo(x - 40 * k, y + 46 * k); g.lineTo(x - 22 * k, y + 22 * k); } else { g.moveTo(x - 48 * k, y + 35 * k); g.lineTo(x - 24 * k, y + 35 * k); } g.stroke(); T(t, x - 64 * k, y + 47 * k, ft, ok ? '#fff' : 'rgba(16,38,44,.7)'); x -= w + 12 * k; }
  c.setAttribute('role', 'img'); c.setAttribute('aria-label', `תעודת שטח של ${d.name}. משימה: ${M.name}. ניקוד ${d.score}. ${L.certGeo.replace('{n}', d.geo)}. ${L.certDrive.replace('{n}', d.drive)}. ${TEXT.certConcepts}: ${d.concepts.join(', ')}.`);
}
export const faults = d => Object.entries(d.log || {}).filter(([, n]) => n).map(([k, n]) => `${TEXT.laws.names[k]} ${n}`).join(', ');
// the part that lost the most, compared with what it is worth
export function weakest(p) { const l = [['survey', p.survey / 20], ['site', p.site / 30], ['why', p.why / 20], ['follow', p.follow / 15], ['drive', p.drive / MAX.drive]].sort((a, b) => a[1] - b[1]); return l[0][1] >= 1 ? 'full' : l[0][0]; }
