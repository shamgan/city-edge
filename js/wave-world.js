// World of mission 3 "the wave": the village far from the city, the new neighbourhood, the market, the power station and the
// remedies. Built only when the mission starts: const { buildWave } = await import('./wave-world.js?v=1cbe0b4'); (owner: world builder)
import { makeTrees } from './nature.js?v=1cbe0b4';
import { Crowd } from './veh-crowd.js?v=1cbe0b4';
import { setSeed } from './materials.js?v=1cbe0b4';
import { T, frame, makeK, waveSigns } from './wave-kit.js?v=1cbe0b4';
import { buildVillage, VX } from './wave-village.js?v=1cbe0b4';
import { buildHood } from './wave-hood.js?v=1cbe0b4';
import { buildMarket } from './wave-market.js?v=1cbe0b4';
import { buildPower, buildRemedy } from './wave-city.js?v=1cbe0b4';

export async function buildWave(W) {
  const { scene, city, phone } = W; setSeed(31007);
  const land = new T.Group(), town = new T.Group(); land.name = 'wave-village'; town.name = 'wave-city'; land.position.x = VX; land.visible = town.visible = false; scene.add(land, town);
  const old = new Set(scene.children), crowd = new Crowd(scene, 64), mine = new Set([land, town, ...scene.children.filter(o => !old.has(o))]);
  const C = { W, T, phone, mat: W.mat, signs: waveSigns(), K: makeK(phone), col: [], trees: [], people: { village: [], city: [] }, lamps: [] };
  const run = (f, g) => { const t = performance.now(), r = f(C, g); C.ms = (C.ms || '') + f.name + ' ' + Math.round(performance.now() - t) + ' '; return r; };
  const village = run(buildVillage, land); await frame(); const hood = run(buildHood, town); await frame(); const market = run(buildMarket, town); await frame(); const power = run(buildPower, town), remedy = run(buildRemedy, town); await frame();

  // trees of the village: the same leaves as in the city (their pictures are already on the graphics card)
  const maps = [null, null]; scene.traverse(o => { const m = o.material; if (m && m.alphaTest === .42 && m.map) maps[m.roughness < .7 ? 1 : 0] = m.map; });
  const wood = makeTrees(C.trees.map(t => [t[0] + VX, ...t.slice(1)]), W.mat, maps, phone); wood.group.visible = false; scene.add(wood.group); mine.add(wood.group);
  const trees = W.trees; W.trees = { update(...a) { if (where === 'village') wood.update(...a); else trees.update(...a); } };

  // only one place is drawn; the car, the sky, smoke and the bits of a crash belong to both
  const fx = new Set(W.crash && W.crash.fx ? Object.values(W.crash.fx).filter(o => o && o.isObject3D) : []), both = new Set([W.sun, W.sun.target, W.car.root, W.smoke.mesh, W.flare.mesh, W.dust.mesh]);
  const cityThings = scene.children.filter(o => !mine.has(o) && !both.has(o) && !fx.has(o) && !(o.isMesh && o.geometry && o.material && o.material.side === T.BackSide)), seen = new Map(); let where = 'city';
  const show = w => { where = w; const v = w === 'village'; for (const o of cityThings) { if (v) { if (!seen.has(o)) seen.set(o, o.visible); o.visible = false; } else if (seen.has(o)) { o.visible = seen.get(o); seen.delete(o); } } land.visible = wood.group.visible = v; town.visible = !v; };

  W.grid.add(C.col, C.trees.map(t => [t[0] + VX, t[1], t[2]]));
  const list = C.people;
  const V = {
    show, get where() { return where; }, get ms() { return C.ms; }, colliders: C.col, lamps: C.lamps,
    step(dt, time) { dt = Math.min(dt, .1); if (where === 'village') village.step(dt, time); else { hood.step(dt, time); market.step(dt, time); power.step(dt, time); } for (const o of list[where]) o.t += dt * o.rate; crowd.draw(list[where], W.cam, phone ? 11 : 24); },
    village: village.api, hood: hood.api, market: market.api, power: power.api, remedy,
    // the results: the neighbourhood in front, the power station and the towers of the centre behind it
    over: { from: [624.7, 61.4, 122.4], to: [280.3, 0, 101.8], fov: 52.2 }, overTall: { from: [708, 152.6, 180.3], to: [255.2, 0, 47.3], fov: 56.2 },
    photo: [[590, 44, 192], [360, 0, 78], 50, [470, 110, 130]],
    zones: [hood.zone, market.zone],
  };
  show('city'); return V;
}
