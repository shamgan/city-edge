// What stays on this device between visits: games that were stopped in the middle, the best result of every mission, and a few choices (sound, radio, reading aloud, accessibility, the car in the garage, the hidden places that were found).
// Everything sits in the browser's own storage. Nothing is sent anywhere, and all of it can be deleted with one button.
const KEY = 'city-edge-kept', DAY = 864e5, DAYS = 30;
let box = null; for (const get of [() => localStorage, () => sessionStorage]) { try { const b = get(); b.setItem(KEY + '-try', '1'); b.removeItem(KEY + '-try'); box = b; break; } catch (e) { /* blocked: the next one, or nothing at all */ } }
const fresh = o => Object.fromEntries(Object.entries(o || {}).filter(([, v]) => v && Date.now() - v.at < DAYS * DAY));
function read() { let o = {}; try { o = JSON.parse(box.getItem(KEY)) || {}; } catch (e) { /* nothing here */ } return { games: fresh(o.games), best: fresh(o.best), habit: o.habit || {} }; }
function write(o) { try { [o.games, o.best, o.habit].some(q => Object.keys(q).length) ? box.setItem(KEY, JSON.stringify(o)) : box.removeItem(KEY); } catch (e) { /* storage is optional */ } }
const change = f => { const o = read(); f(o); write(o); };
export const kept = {
  // games that can go on, the latest first: [[mission, state], ...]
  games: () => Object.entries(read().games).filter(([, g]) => g.name && g.stage !== 'done').sort((a, b) => b[1].at - a[1].at),
  game: id => kept.games().find(([k]) => k === id)?.[1] || null,
  put: (id, g) => change(o => { o.games[id] = { ...g, at: Date.now() }; }),
  drop: id => change(o => { delete o.games[id]; }),
  best: id => read().best[id]?.score ?? null,
  win: (id, score) => change(o => { o.best[id] = { score: Math.max(score, o.best[id]?.score || 0), at: Date.now() }; }),
  habit: (k, v) => { if (v === undefined) return read().habit[k]; change(o => { if (v === null) delete o.habit[k]; else o.habit[k] = v; }); },
  any: () => { const o = read(); return Object.keys(o.games).length + Object.keys(o.best).length > 0 || !!(o.habit.garage || o.habit.finds); },
  clear: () => { try { box.removeItem(KEY); } catch (e) { /* nothing to delete */ } },
};
