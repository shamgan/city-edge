// Every readable sign of the city lives in one drawn texture: shop signs, street names, direction signs,
// posters, and what is painted on the road. Two draw calls: signs on walls and posts, decals on the asphalt.
// All names are invented. Hebrew is drawn by the browser (direction rtl), so it can never come out reversed.
import * as T from '../vendor/three.module.min.js';

const N = 2048, AT = {}; // AT[name] = [x, y, w, h] in pixels of the 2048 sheet
// key, name, second line, background, text colour, font (0 plain, 1 display), icon of the hanging sign
export const SHOPS = [
  ['bakery', 'מאפיית הבוקר', 'לחם · עוגות · בורקס', '#6b3a1e', '#ffe9c0', 1, 'bread'], ['pharm', 'בית מרקחת השחף', 'PHARMACY', '#f4f6f4', '#12804a', 0, 'cross'],
  ['hard', 'חומרי בניין הפינה', 'צבע · כלי עבודה · מפתחות', '#e9b21e', '#1c1c1c', 0, 'key'], ['falafel', 'פלאפל השכונה', 'חומוס · סלטים · צ\'יפס', '#1f6b3a', '#fff4d6', 1, 'balls'],
  ['books', 'ספרי הגל', 'ספרים · מפות · עיתונים', '#1d3557', '#f1e7d0', 0, 'book'], ['hair', 'מספרת רונית', 'נשים · גברים · ילדים', '#f3e9ee', '#8c2f55', 0, 'cut'],
  ['veg', 'ירקות השדה', 'טרי כל בוקר', '#2f7d32', '#ffffff', 1, 'apple'], ['phone', 'מעבדת סלולר', 'תיקון במקום', '#16181c', '#4fd0ff', 0, 'phone'],
  ['cafe', 'קפה שקיעה', 'COFFEE', '#efe2cc', '#5a2f1a', 1, 'cup'], ['law', 'אלון ושות\'', 'עורכי דין ונוטריון', '#2b2f36', '#d9c48f', 0, 0],
  ['pizza', 'הפיצה של מאיה', 'משלוחים עד הבית', '#c22a1e', '#ffffff', 1, 'pizza'], ['optic', 'אופטיקה צלולה', 'בדיקות ראייה', '#ffffff', '#14508a', 0, 'glasses'],
  ['flower', 'פרחי לילך', 'זרים לכל אירוע', '#f7eef6', '#6b3f8f', 1, 'flower'], ['grocery', 'המכולת של חנה', 'פתוח עד 22:00', '#d9432c', '#fff6dc', 0, 0],
  ['toys', 'קופסת ההפתעות', 'צעצועים ומתנות', '#0f7f8c', '#ffe45c', 1, 0], ['ice', 'גלידת הטיילת', '32 טעמים', '#ffd9e2', '#b5264f', 1, 'cone'],
  ['bike', 'גלגל שני', 'אופניים וקורקינטים', '#20342c', '#a8e05f', 0, 'bike'], ['wash', 'מכבסת הבועות', 'ניקוי יבש', '#dff1f7', '#1b5f8a', 0, 0],
  ['estate', 'תיווך מפתח', 'דירות למכירה ולהשכרה', '#113b6b', '#ffffff', 0, 0], ['grill', 'שיפודי הגחל', 'על האש', '#23130c', '#ff9b3d', 1, 0],
  ['bank', 'בנק השדרה', '', '#0c4a5c', '#ffffff', 0, 'coin'], ['market', 'סופר השכונה', 'פתוח גם בערב', '#e6e9ea', '#c3201f', 0, 0],
  ['dent', 'מרפאת שיניים', 'כניסה מהחצר', '#ffffff', '#1a7f86', 0, 'tooth'], ['beach', 'בגדי ים וחוף', 'קיץ כל השנה', '#1794a8', '#fff3c9', 1, 0]];
export const NAMES = { h0: ['מלון קו המים', '#0d3b4c', '#ffffff'], h1: ['מלון שבע רוחות', '#f6efe2', '#7a4a1c'], h2: ['מלון הצדף הכחול', '#0f5f9a', '#ffffff'], h3: ['מלון שקיעה', '#ffffff', '#c2452d'], h4: ['מלון האלמוגים', '#d9573f', '#fff7ea'],
  t0: ['מגדל האופק', '#10222d', '#ffffff'], t1: ['נתיב תוכנה', '#f1f4f4', '#0b7a75'], hosp: ['בית חולים הדקל', '#ffffff', '#c1272d'], school: ['תיכון השקמה', '#f4e6c8', '#7a2f1d'], hall: ['בית העירייה', '#e9dcc0', '#5a3a1a'],
  i0: ['מרכז לוגיסטי', '#143a63', '#ffffff'], i1: ['מפעלי מתכת', '#e2a11b', '#1b1b1b'], i2: ['מחסני קירור', '#e9f1f4', '#1f6f98'],
  ban: ['לא ליד הבית שלנו', '#f6f2e6', '#b3201a'], sale: ['למכירה: קו ראשון לים', '#ffd23f', '#1b1b1b'], rent: ['משרדים להשכרה', '#ffffff', '#14508a'] };
export const ST_X = ['שדרות הים', 'רחוב הצדף', 'רחוב הגפן', 'שדרות התמרים', 'רחוב הזית', 'רחוב הרימון', 'דרך התעשייה', 'הכביש המזרחי'];
export const ST_Z = ['רחוב הברוש', 'רחוב האלון', 'רחוב המייסדים', 'רחוב הדקל', 'רחוב הכלנית', 'רחוב השקמה'];
const DEST = { sea: ['החוף', '#7a4a20', '#ffffff'], mid: ['מרכז העיר', '#f7f7f4', '#15181a'], ind: ['אזור התעשייה', '#f7f7f4', '#15181a'], road: ['כביש בין־עירוני', '#0c6b3c', '#ffffff'] };
const MISC = ['manhole', 'grate', 'cover', 'patchA', 'patchB', 'stain', 'post0', 'post1', 'post2', 'post3', 'bus', 'park', 'works', 'dead', 'bikeSym', 'wc'];
{ // sheet layout
  const put = (l, x, y, w, h, n) => l.forEach((k, i) => { AT[k] = [x + (i % n) * w, y + Math.floor(i / n) * h, w, h]; });
  put(SHOPS.map(s => s[0]), 0, 0, 512, 128, 4); put(SHOPS.filter(s => s[6]).map(s => 'b_' + s[0]), 0, 768, 128, 128, 16); put(MISC, 0, 896, 128, 128, 16);
  put(['arS', 'arSR', 'arR'], 0, 1024, 128, 256, 3); put(['aw0', 'aw1', 'aw2', 'aw3'], 384, 1024, 128, 256, 4); put(['ad0', 'ad1', 'ad2'], 896, 1024, 384, 256, 3);
  put(Object.keys(NAMES), 0, 1280, 512, 128, 4); put(['sea', 'mid', 'ind', 'road'].flatMap(k => [0, 1, 2].map(d => k + d)), 0, 1792, 340, 64, 6);
  put([...ST_X.map((s, i) => 'x' + i), ...ST_Z.map((s, i) => 'z' + i), 'dock', 'gate'], 0, 1920, 256, 64, 8);
}

function icon(c, k, x, y, s, col) { // small pictures of the hanging signs, drawn around (x, y)
  c.save(); c.translate(x, y); c.scale(s / 50, s / 50); c.fillStyle = c.strokeStyle = col; c.lineWidth = 7; c.lineCap = c.lineJoin = 'round'; const A = (x, y, r, a = 0, b = 6.3) => { c.beginPath(); c.arc(x, y, r, a, b); }, P = (...p) => { c.beginPath(); p.forEach(([a, b], i) => i ? c.lineTo(a, b) : c.moveTo(a, b)); };
  if (k === 'cross') { c.fillRect(-12, -36, 24, 72); c.fillRect(-36, -12, 72, 24); }
  else if (k === 'bread') { c.beginPath(); c.ellipse(0, 4, 40, 22, -.3, 0, 7); c.fill(); c.strokeStyle = 'rgba(0,0,0,.4)'; for (const q of [-18, 0, 18]) { P([q - 5, -8 - q * .3], [q + 7, 12 - q * .3]); c.stroke(); } }
  else if (k === 'key') { A(-20, 0, 15); c.stroke(); P([-4, 0], [36, 0], [36, 14]); c.stroke(); P([22, 0], [22, 11]); c.stroke(); }
  else if (k === 'balls') { for (const [a, b] of [[-18, 12], [18, 12], [0, -14]]) { A(a, b, 17); c.fill(); } }
  else if (k === 'book') { P([0, -22], [-36, -28], [-36, 22], [0, 30], [36, 22], [36, -28], [0, -22], [0, 30]); c.stroke(); }
  else if (k === 'cut') { A(-18, 22, 11); c.stroke(); A(18, 22, 11); c.stroke(); P([-12, 13], [20, -34]); c.stroke(); P([12, 13], [-20, -34]); c.stroke(); }
  else if (k === 'apple') { A(-11, 6, 22); c.fill(); A(11, 6, 22); c.fill(); P([0, -14], [8, -34]); c.stroke(); }
  else if (k === 'phone') { c.strokeRect(-18, -34, 36, 68); A(0, 22, 3); c.fill(); }
  else if (k === 'cup') { c.beginPath(); c.moveTo(-30, -14); c.lineTo(20, -14); c.quadraticCurveTo(20, 28, -5, 28); c.quadraticCurveTo(-30, 28, -30, -14); c.fill(); A(24, 2, 11, -1.4, 1.6); c.stroke(); P([-14, -36], [-10, -24]); c.stroke(); P([4, -36], [8, -24]); c.stroke(); }
  else if (k === 'pizza') { P([-34, -22], [34, -22], [0, 38], [-34, -22]); c.fill(); c.fillStyle = '#c22a1e'; for (const [a, b] of [[-12, -8], [12, -8], [0, 12]]) { A(a, b, 6); c.fill(); } }
  else if (k === 'glasses') { A(-20, 4, 15); c.stroke(); A(20, 4, 15); c.stroke(); P([-6, 0], [6, 0]); c.stroke(); }
  else if (k === 'flower') { for (let i = 0; i < 6; i++) { A(Math.cos(i * 1.047) * 20, Math.sin(i * 1.047) * 20, 12); c.fill(); } }
  else if (k === 'cone') { A(0, -14, 20); c.fill(); P([-16, 4], [16, 4], [0, 40], [-16, 4]); c.fill(); }
  else if (k === 'bike') { A(-22, 12, 16); c.stroke(); A(22, 12, 16); c.stroke(); P([-22, 12], [-6, -16], [16, -16], [2, 12], [-22, 12]); c.stroke(); P([22, 12], [12, -26], [22, -28]); c.stroke(); }
  else if (k === 'coin') { A(0, 0, 30); c.stroke(); c.font = '700 40px SignA'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('₪', 0, 3); }
  else if (k === 'tooth') { c.beginPath(); c.moveTo(-24, -24); c.quadraticCurveTo(0, -34, 24, -24); c.quadraticCurveTo(34, 0, 16, 34); c.quadraticCurveTo(6, 34, 0, 10); c.quadraticCurveTo(-6, 34, -16, 34); c.quadraticCurveTo(-34, 0, -24, -24); c.fill(); }
  c.restore();
}

function paint(cv) {
  const c = cv.getContext('2d'), q = cv.width / N; c.setTransform(q, 0, 0, q, 0, 0); c.clearRect(0, 0, N, N); c.direction = 'rtl'; c.textAlign = 'center'; c.textBaseline = 'middle';
  let s = 77; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const F = (f, z, w = 800) => { c.font = f ? `700 ${z * 1.22}px SignB, SignA, Arial` : `${w} ${z}px SignA, Arial`; };
  const text = (t, x, y, w, f, z, col, wt) => { F(f, z, wt); const m = c.measureText(t).width; if (m > w) F(f, z * w / m, wt); c.fillStyle = col; c.fillText(t, x, y); };
  const cell = (k, bg, fn) => { const [x, y, w, h] = AT[k]; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); if (bg) { c.fillStyle = bg; c.fillRect(0, 0, w, h); } fn(w, h); c.restore(); };
  const worn = (w, h, a = .1) => { for (let i = 0; i < 10; i++) { const x = R() * w, g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, `rgba(60,45,30,${a * R()})`); g.addColorStop(1, 'rgba(60,45,30,0)'); c.fillStyle = g; c.fillRect(x, 0, 3 + R() * 22, h); } };
  for (const [k, t, u, bg, fg, f, ic] of SHOPS) {
    cell(k, bg, (w, h) => { c.fillStyle = 'rgba(255,255,255,.10)'; c.fillRect(0, 0, w, h * .45); c.strokeStyle = fg; c.globalAlpha = .55; c.lineWidth = 4; c.strokeRect(7, 7, w - 14, h - 14); c.globalAlpha = 1; const i = ic && !u.match(/^[A-Z]/) ? 1 : ic ? 1 : 0, W = w - 50 - i * 96, X = i ? 24 + W / 2 : w / 2; if (i) icon(c, ic, w - 66, h / 2, 40, fg); text(t, X, u ? 50 : 66, W, f, 60, fg); if (u) text(u, X, 99, W, 0, 25, fg, 500); worn(w, h); });
    if (ic) cell('b_' + k, bg, (w, h) => { c.strokeStyle = fg; c.lineWidth = 5; c.strokeRect(6, 6, w - 12, h - 12); icon(c, ic, w / 2, h / 2, 41, fg); });
  }
  for (const [k, [t, bg, fg]] of Object.entries(NAMES)) cell(k, bg, (w, h) => { text(t, w / 2, h / 2 + 4, w - 44, k[0] === 'h' && k[1] < 9 ? 1 : 0, 84, fg); if (k[0] === 'i') worn(w, h, .2); });
  for (const [k, [t, bg, fg]] of Object.entries(DEST)) for (let d = 0; d < 3; d++) cell(k + d, bg, (w, h) => { // d: 0 left, 1 straight on, 2 right; the arrow stands on the side it points to
    c.strokeStyle = c.fillStyle = fg; c.lineWidth = 3; c.strokeRect(4, 4, w - 8, h - 8); const ax = d === 0 ? 34 : w - 34; c.save(); c.translate(ax, h / 2); c.rotate([-1.5708, 0, 1.5708][d]); c.lineWidth = 7; c.beginPath(); c.moveTo(0, 19); c.lineTo(0, -8); c.stroke(); c.beginPath(); c.moveTo(0, -23); c.lineTo(14, -3); c.lineTo(-14, -3); c.fill(); c.restore(); text(t, d === 0 ? w / 2 + 28 : w / 2 - 28, h / 2 + 2, w - 86, 0, 40, fg, 700); });
  ST_X.forEach((t, i) => cell('x' + i, '#123f86', (w, h) => { c.strokeStyle = '#fff'; c.lineWidth = 3; c.strokeRect(5, 5, w - 10, h - 10); text(t, w / 2, h / 2 + 2, w - 28, 0, 36, '#fff', 700); }));
  ST_Z.forEach((t, i) => cell('z' + i, '#123f86', (w, h) => { c.strokeStyle = '#fff'; c.lineWidth = 3; c.strokeRect(5, 5, w - 10, h - 10); text(t, w / 2, h / 2 + 2, w - 28, 0, 36, '#fff', 700); }));
  cell('dock', '#f3f3ee', (w, h) => text('פריקה וטעינה', w / 2, h / 2 + 2, w - 20, 0, 36, '#b3261e', 700)); cell('gate', '#ffd23f', (w, h) => text('כניסת משאיות', w / 2, h / 2 + 2, w - 20, 0, 36, '#1b1b1b', 700));
  // posters and advertising
  const post = (k, bg, l, fg) => cell(k, bg, (w, h) => { l.forEach((t, i) => text(t, w / 2, h * (i + .75) / (l.length + .5), w - 14, i === 0, i ? 17 : 26, fg, 600)); });
  post('post0', '#ffe27a', ['שוק איכרים', 'כל יום שישי', 'בכיכר'], '#5a2a10'); post('post1', '#e8f3f5', ['חוג גלישה', 'נוער וילדים', 'בחוף'], '#0f5f7a'); post('post2', '#f6d7cf', ['אבד חתול', 'אפור עם', 'פס לבן'], '#5b1d14'); post('post3', '#d8ecd2', ['ערב שירה', 'בספרייה', 'הכניסה חופשית'], '#1f5a2c');
  cell('ad0', '#0e6f86', (w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ffb25e'); g.addColorStop(.55, '#ff7d5a'); g.addColorStop(.56, '#127a92'); g.addColorStop(1, '#0a4c62'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = '#ffe9b0'; c.beginPath(); c.arc(w * .5, h * .55, 46, Math.PI, 0); c.fill(); text('פסטיבל הים', w / 2, 62, w - 40, 1, 74, '#ffffff'); text('מוזיקה · אוכל · שקיעה', w / 2, 196, w - 60, 0, 32, '#ffffff', 700); text('הכניסה חופשית', w / 2, 232, w - 60, 0, 24, '#ffe9b0', 600); });
  cell('ad1', '#f2efe6', (w, h) => { c.fillStyle = '#2f7d4f'; c.fillRect(0, h - 74, w, 74); text('קונים בשכונה', w / 2, 72, w - 40, 1, 78, '#22402e'); text('החנויות שלנו, האנשים שלנו', w / 2, 142, w - 40, 0, 28, '#22402e', 600); text('מועצת הסוחרים', w / 2, h - 36, w - 60, 0, 32, '#ffffff', 700); });
  cell('ad2', '#1b2f63', (w, h) => { c.fillStyle = '#ffd23f'; c.fillRect(0, 0, 18, h); c.fillRect(w - 18, 0, 18, h); text('בקרוב: קו 9', w / 2, 74, w - 60, 1, 80, '#ffd23f'); text('מהשכונות אל החוף', w / 2, 150, w - 60, 0, 32, '#ffffff', 700); text('כל עשר דקות', w / 2, 200, w - 60, 0, 28, '#cfd8f3', 500); });
  ['#c8372b', '#1f7a52', '#1f5f94', '#d98a1f'].forEach((k, i) => cell('aw' + i, '#f5efe2', (w, h) => { c.fillStyle = k; for (let x = 0; x < w; x += 32) c.fillRect(x, 0, 16, h); const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(0,0,0,.16)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); worn(w, h, .2); }));
  // on the road (transparent background)
  const line = p => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); };
  for (const [k, st, rt] of [['arS', 1, 0], ['arSR', 1, 1], ['arR', 0, 1]]) cell(k, 0, () => { c.fillStyle = '#efece2'; if (st) { line([[56, 250], [72, 250], [72, 88], [92, 88], [64, 10], [36, 88], [56, 88]]); } if (rt) { const y = st ? 170 : 120; line([[56, 250], [72, 250], [72, y + 10], [96, y - 14], [104, y + 4], [122, y - 62], [80, y - 44], [88, y - 28], [56, y + 2]]); } c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(0,0,0,${R() * .55})`; c.fillRect(R() * 128, R() * 256, 1 + R() * 5, 1 + R() * 7); } });
  cell('manhole', 0, () => { c.fillStyle = 'rgba(38,37,36,.96)'; c.beginPath(); c.arc(64, 64, 58, 0, 7); c.fill(); c.strokeStyle = '#6d6963'; c.lineWidth = 5; c.beginPath(); c.arc(64, 64, 50, 0, 7); c.stroke(); c.lineWidth = 4; c.strokeStyle = '#57544f'; for (let i = -3; i < 4; i++) for (let j = -3; j < 4; j++) if (i * i + j * j < 12) c.strokeRect(64 + i * 13 - 4, 64 + j * 13 - 4, 8, 8); });
  cell('grate', 0, () => { c.fillStyle = '#5d5a55'; c.fillRect(4, 26, 120, 76); c.fillStyle = '#121212'; for (let x = 14; x < 112; x += 13) c.fillRect(x, 34, 7, 60); });
  cell('cover', 0, () => { c.fillStyle = 'rgba(92,88,82,.95)'; c.fillRect(10, 10, 108, 108); c.strokeStyle = '#2f2d2b'; c.lineWidth = 4; c.strokeRect(14, 14, 100, 100); c.beginPath(); c.moveTo(64, 14); c.lineTo(64, 114); c.stroke(); });
  cell('patchA', 0, () => { c.fillStyle = 'rgba(26,26,28,.50)'; c.fillRect(6, 10, 116, 106); c.strokeStyle = 'rgba(12,12,14,.6)'; c.lineWidth = 4; c.strokeRect(6, 10, 116, 106); });
  cell('patchB', 0, () => { c.fillStyle = 'rgba(150,143,132,.40)'; c.fillRect(8, 40, 112, 46); c.fillStyle = 'rgba(30,30,32,.45)'; c.fillRect(4, 36, 120, 5); c.fillRect(4, 86, 120, 5); });
  cell('stain', 0, () => { for (let i = 0; i < 9; i++) { const x = 64 + (R() - .5) * 50, y = 64 + (R() - .5) * 50, r = 14 + R() * 26, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(16,14,14,.34)'); g.addColorStop(1, 'rgba(16,14,14,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); } });
  cell('bus', '#ffd21f', (w, h) => { c.fillStyle = '#1b1b1b'; c.fillRect(0, 84, w, 44); c.beginPath(); c.roundRect(26, 14, 76, 40, 8); c.fill(); c.fillStyle = '#ffd21f'; c.fillRect(33, 21, 26, 16); c.fillRect(66, 21, 29, 16); c.fillStyle = '#1b1b1b'; for (const x of [44, 84]) { c.beginPath(); c.arc(x, 56, 8, 0, 7); c.fill(); } text('7 · 12 · 40', w / 2, 107, w - 14, 0, 28, '#ffd21f', 700); });
  cell('park', '#1457a8', (w, h) => { c.strokeStyle = '#fff'; c.lineWidth = 5; c.strokeRect(6, 6, w - 12, h - 12); c.textAlign = 'center'; text('P', w / 2, 52, 90, 0, 84, '#fff'); text('חניה', w / 2, 104, 90, 0, 26, '#fff', 700); });
  cell('works', '#f08a1c', (w, h) => { text('עבודות', w / 2, 46, w - 14, 0, 34, '#111'); text('בכביש', w / 2, 88, w - 14, 0, 34, '#111'); }); cell('dead', '#f7f7f4', (w, h) => { text('אין', w / 2, 42, w - 14, 0, 36, '#c1201b'); text('מעבר', w / 2, 86, w - 14, 0, 36, '#c1201b'); });
  cell('bikeSym', 0, () => icon(c, 'bike', 64, 60, 50, '#efece2')); cell('wc', '#2a7f8c', (w, h) => { text('מלתחות', w / 2, 46, w - 12, 0, 32, '#fff'); text('ומקלחות', w / 2, 86, w - 12, 0, 32, '#fff'); });
}

export function makeSigns() {
  const phone = matchMedia('(pointer:coarse)').matches, cv = document.createElement('canvas'); cv.width = cv.height = phone ? 1536 : 2048;
  const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8;
  const mat = new T.MeshStandardMaterial({ map: tx, emissiveMap: tx, emissive: 0xffffff, emissiveIntensity: .10, roughness: .55, metalness: 0 }); // a touch of its own light keeps signs readable in the shade
  const road = new T.MeshStandardMaterial({ map: tx, transparent: true, depthWrite: false, roughness: .85, metalness: 0, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -5 });
  // draw once the fonts are here; without them the browser's own Hebrew font does the job
  const heb = 'U+0590-05FF,U+200C-2010,U+20AA', lat = 'U+0000-00FF', ff = (n, u, r, w) => new FontFace(n, `url(fonts/${u}.woff2)`, { unicodeRange: r, weight: w });
  Promise.all([ff('SignA', 'rubik-hebrew-wght-normal', heb, '300 900'), ff('SignA', 'rubik-latin-wght-normal', lat, '300 900'), ff('SignB', 'karantina-hebrew-700-normal', heb, '700'), ff('SignB', 'karantina-latin-700-normal', lat, '700')].map(f => f.load().then(l => document.fonts.add(l)))).catch(() => {}).then(() => { paint(cv); tx.needsUpdate = true; });
  return { mat, road, cv };
}

// collects textured rectangles; `n` is the outward side of the wall, so text always reads right for whoever faces it
export class SignGeo {
  constructor() { this.p = []; this.n = []; this.u = []; this.i = []; }
  quad(k, a, b, c, d, n, flip, rep = 1) { const [x, y, w, h] = AT[k], e = 1.5, u0 = (x + e) / N, u1 = (x + (w - e * 2) * rep + e) / N, v0 = 1 - (y + h - e) / N, v1 = 1 - (y + e) / N, q = this.p.length / 3; this.p.push(...a, ...b, ...c, ...d); for (let i = 0; i < 4; i++) this.n.push(...n); flip ? this.u.push(u1, v0, u0, v0, u0, v1, u1, v1) : this.u.push(u0, v0, u1, v0, u1, v1, u0, v1); this.i.push(q, q + 1, q + 2, q, q + 2, q + 3); }
  // upright sign on side f (0 south, 1 north, 2 east, 3 west) of a line at `at`, from a0 to a1 along it
  wall(k, f, at, a0, a1, y0, y1, rep) {
    if (f === 0) this.quad(k, [a0, y0, at], [a1, y0, at], [a1, y1, at], [a0, y1, at], [0, 0, 1], 0, rep); else if (f === 1) this.quad(k, [a1, y0, at], [a0, y0, at], [a0, y1, at], [a1, y1, at], [0, 0, -1], 0, rep);
    else if (f === 2) this.quad(k, [at, y0, a1], [at, y0, a0], [at, y1, a0], [at, y1, a1], [1, 0, 0], 0, rep); else this.quad(k, [at, y0, a0], [at, y0, a1], [at, y1, a1], [at, y1, a0], [-1, 0, 0], 0, rep);
  }
  // flat on the ground, top of the picture pointing to heading h
  floor(k, x, z, w, l, y, h, flip) { const s = Math.sin(h), c = Math.cos(h), P = (r, f) => [x - c * r + s * f, y, z + s * r + c * f]; this.quad(k, P(-w / 2, -l / 2), P(w / 2, -l / 2), P(w / 2, l / 2), P(-w / 2, l / 2), [0, 1, 0], flip); }
  mesh(mat, o = {}) { const g = new T.BufferGeometry(), F = (a, n) => new T.Float32BufferAttribute(a, n); g.setAttribute('position', F(this.p, 3)); g.setAttribute('normal', F(this.n, 3)); g.setAttribute('uv', F(this.u, 2)); g.setIndex(this.i); const m = new T.Mesh(g, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; if (o.order) m.renderOrder = o.order; return m; }
}
