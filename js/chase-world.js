// Places of mission 4 "the chase": the stream valley far from the city, and the factory on plot D. Built only when the mission starts.
import { makeTrees } from './nature.js?v=6f9e428';
import { Crowd } from './veh-crowd.js?v=6f9e428';
import { setSeed } from './materials.js?v=6f9e428';
import { T, Geo, L, P, frame, makeK, waveSigns, Signs, drum, rod, CONC, STEEL, DARK, rnd } from './wave-kit.js?v=6f9e428';
import { buildFactory } from './city.js?v=6f9e428';
import { buildValley, VX } from './chase-valley.js?v=6f9e428';

const SIGNS = [['plant', 'מפעל ציפוי המתכות', '#3b4650', '#ffffff', 1], ['treat', 'מתקן טיפול בפסולת', '#1f6b57', '#ffffff', 1], ['landfill', 'אתר הפסולת', '#5a4a34', '#ffe9b8', 1], ['sewage', 'מכון טיהור שפכים', '#4a5a5e', '#ffffff', 1], ['scrap', 'מגרש גרוטאות', '#7a2f1c', '#ffe9b8', 1], ['shop', 'מכולת השכונה', '#c8342b', '#ffffff', 1], ['nodump', 'אסור לשפוך! האזור מצולם', '#ffd21f', '#111111', 0], ['stream', 'הנחל', '#1d5c8c', '#ffffff', 1], ['danger', 'סכנה: פסולת רעילה', '#ffd21f', '#111111', 0], ['hood', 'שכונת הנחל', '#1f6b3a', '#ffffff', 1], ['green', 'חממות העמק', '#f4f1e8', '#1f6b3a', 1], ['reserve', 'שמורת הנחל', '#5b3d1e', '#ffffff', 1]];

// the factory with its waste yard, and the plant that treats the waste
function buildPlant(C, group) {
  const { W } = C, g = new Geo(), S = new Signs(C.signs), F = buildFactory(C.mat); F.position.set(372, 0, 120); group.add(F); W.city.plotMesh.D.visible = false;
  const X0 = 389.6, X1 = 396.4; g.flat(X0, 86, X1, 155, .27, L.paver, [.78, .76, .72]);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { const x = 390.6 + j * .8, z = 121 + i * .85; drum(g, x, z, .28, [[.86, .62, .08], [.16, .34, .56], [.62, .20, .10]][(i + j) % 3], .34, 1); if ((i + j) % 3) drum(g, x, z, 1.28, [[.86, .62, .08], [.62, .20, .10]][i % 2], .34, 1); }
  for (const x of [X0, X1]) for (let z = 112; z <= 134; z += 2.75) g.box(x - .04, .2, z - .04, x + .04, 2.4, z + .04, { t: STEEL }); for (const x of [X0, X1]) for (const y of [.7, 1.5, 2.3]) g.box(x - .015, y, 112, x + .015, y + .05, 134, { t: STEEL }); S.put('danger', X1 + .09, 1.5, 123, 4.4, 1.25, Math.PI / 2);
  for (const z of [89, 101]) g.box(396.2, 0, z - .15, 396.5, 6.4, z + .15, { t: STEEL }); g.box(396.2, 3.3, 88, 396.45, 6.4, 102, { t: [.16, .20, .24] }); S.put('plant', 396.5, 4.85, 95, 12.6, 2.9, Math.PI / 2); S.put('plant', 366, 6.4, 90.9, 13.4, 3.2, Math.PI); S.put('plant', 396.15, 4.85, 95, 12.6, 2.9, -Math.PI / 2);
  group.add(g.mesh(C.mat), S.mesh()); let acc = 0, tr = null;
  const treat = on => { if (on && !tr) { tr = new T.Group(); const q = new Geo(), s = new Signs(C.signs), x0 = 389.8, z0 = 136; q.box(x0, .27, z0, X1 - .2, 5.4, z0 + 7, { l: L.metal, t: [.80, .90, .86], tl: L.roof, tt: [.86, .92, .9] }); q.box(x0 - .1, .27, z0 - .1, X1 - .1, 1.2, z0 + 7.1, { t: [.12, .42, .34], top: false }); s.put('treat', X1 - .05, 3.6, z0 + 3.5, 6.6, 1.7, Math.PI / 2); for (const [x, z, c] of [[393, 146.6, [.34, .22, .10]], [393, 152.2, [.12, .40, .44]]]) { q.cyl(x, z, .27, 2.4, 2.6, 2.6, 20, P, [.90, .92, .92], { ct: c }); q.box(x - 2.6, 2.6, z - .2, x + 2.6, 2.75, z + .2, { t: STEEL, bot: 1 }); } for (const x of [391.2, 394.4]) { q.cyl(x, 131.5, .27, 6.2, 1.1, 1.1, 14, L.metal, [.86, .94, .92], { dome: .6 }); rod(q, [x, 5.6, 131.5], [x, 5.6, 136], .12, [.12, .42, .34]); } tr.add(q.mesh(C.mat), s.mesh()); tr.visible = false; group.add(tr); } if (tr) tr.visible = !!on; };
  void DARK; void CONC;
  return { treat, step(dt) { acc += dt; if (acc < .34) return; acc = 0; for (const [z, y] of [[98, 40.4], [107, 33.4]]) W.smoke.emit(386 + rnd() * .6, y, z, 1.2, 3.6, -.3, 1.8, 13, 11, .3); }, view: [[466, 40, 186], [380, 2, 112], 48], tall: [[476, 46, 204], [385, 15, 116], 58], near: [[424, 17, 158], [391, 2, 134], 50], spots: { yard: [391.5, 2.6, 123], office: [372, 13, 116], hall: [360, 13, 146] } };
}

// yellow sides on the lorry, so that it is easy to recognise from behind, and a sign that hangs over it during the chase
function buildLorry(C) {
  const g = new Geo(), Y = [.90, .56, .03], K = [.10, .10, .10], w = 1.245; g.box(-w, 1.0, -4.05, w, 3.3, 1.66, { t: Y }); for (const x of [-w - .006, w + .006]) { g.box(Math.min(x, x * .99), 1.45, -3.95, Math.max(x, x * .99), 1.75, 1.6, { t: K }); for (let z = -3.4; z < 1.4; z += .92) g.box(Math.min(x, x * .995), 1.02, z, Math.max(x, x * .995), 3.26, z + .02, { t: [.62, .38, .02] }); }
  g.box(-.012, 1.05, -4.062, .012, 3.25, -4.04, { t: K }); for (const x of [-.95, -.55, .55, .95]) g.box(x - .02, 1.1, -4.075, x + .02, 3.2, -4.045, { t: STEEL }); for (let i = 0; i < 8; i++) g.box(-w + i * w / 4, 1.02, -4.066, -w + (i + .5) * w / 4, 1.22, -4.045, { t: K }); g.box(-.62, 2.05, -4.07, -.2, 2.12, -4.04, { t: STEEL }); g.box(.2, 2.05, -4.07, .62, 2.12, -4.04, { t: STEEL });
  const G = new T.Group(), m = g.mesh(C.mat); m.matrixAutoUpdate = true; G.add(m); const mark = new T.Mesh(new T.ConeGeometry(.75, 1.3, 4).rotateX(Math.PI), new T.MeshBasicMaterial({ color: 0xff5b3a, toneMapped: false, fog: false })); mark.position.y = 5.2; G.add(mark); G.visible = false; C.W.scene.add(G);
  return { group: G, follow(c, time, sign) { G.visible = !!c && c.on; if (!G.visible) return; G.position.set(c.x, c.y || 0, c.z); m.rotation.set(c.pitch || 0, c.h, c.roll || 0, 'YXZ'); mark.visible = !!sign; mark.position.y = 5.1 + Math.sin(time * 4) * .25; mark.rotation.y = time * 1.5; } };
}

export async function buildChase(W) {
  const { scene, city, phone } = W; setSeed(41011);
  const land = new T.Group(), town = new T.Group(); land.name = 'chase-valley'; town.name = 'chase-city'; land.position.x = VX; land.visible = town.visible = false; scene.add(land, town);
  const old = new Set(scene.children), crowd = new Crowd(scene, 40), mine = new Set([land, town, ...scene.children.filter(o => !old.has(o))]);
  const C = { W, T, phone, mat: W.mat, signs: waveSigns(SIGNS), K: makeK(phone), col: [], trees: [], people: [] };
  const lorry = buildLorry(C); mine.add(lorry.group); const valley = buildValley(C, land); await frame(); const plant = buildPlant(C, town); await frame();
  const maps = [null, null]; scene.traverse(o => { const m = o.material; if (m && m.alphaTest === .42 && m.map) maps[m.roughness < .7 ? 1 : 0] = m.map; });
  const wood = makeTrees(C.trees.map(t => [t[0] + VX, ...t.slice(1)]), W.mat, maps, phone); wood.group.visible = false; scene.add(wood.group); mine.add(wood.group);
  const trees = W.trees; W.trees = { update(...a) { if (where === 'valley') wood.update(...a); else trees.update(...a); } };
  // only one place is drawn; the cars, the sky, smoke and the bits of a crash belong to both
  const f = W.traffic.fleet, fx = new Set(W.crash && W.crash.fx ? Object.values(W.crash.fx).filter(o => o && o.isObject3D) : []), both = new Set([W.sun, W.sun.target, W.car.root, W.smoke.mesh, W.flare.mesh, W.dust.mesh, f.blob, ...f.near, ...f.far, ...f.mini]);
  const cityThings = scene.children.filter(o => !mine.has(o) && !both.has(o) && !fx.has(o) && !(o.isMesh && o.geometry && o.material && o.material.side === T.BackSide)), seen = new Map(); let where = 'city';
  const show = w => { where = w; const v = w === 'valley'; for (const o of cityThings) { if (v) { if (!seen.has(o)) seen.set(o, o.visible); o.visible = false; } else if (seen.has(o)) { o.visible = seen.get(o); seen.delete(o); } } land.visible = wood.group.visible = v; town.visible = !v; };
  W.grid.add(C.col, C.trees.map(t => [t[0] + VX, t[1], t[2]]));
  show('city');
  return { show, lorry, get where() { return where; }, valley: valley.api, plant, step(dt, time) { dt = Math.min(dt, .1); if (where === 'valley') { valley.step(dt, time); for (const o of C.people) o.t += dt * o.rate; crowd.draw(C.people, W.cam, phone ? 11 : 24); } else { plant.step(dt); crowd.draw([], W.cam, 1); } } };
}
