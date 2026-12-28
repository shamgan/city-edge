// Assembles the scene and renders it.
import * as T from '../vendor/three.module.min.js?v=c5e1228';
import { cityMaterial, loadSurfaces, SUN } from './materials.js?v=c5e1228';
import { cityBaker, bake, bakeOnly, nightSign } from './light-look.js?v=c5e1228';
import { makeDay } from './light-day.js?v=c5e1228';
import { loadLeaves, wind, makeShrubs, shrubs } from './light-trees.js?v=c5e1228';
import { Post } from './light-post.js?v=c5e1228';
import { buildCity, buildFactory, PLOTS } from './city.js?v=c5e1228';
import { makeSky, makeSea, makeTrees, Smoke } from './nature.js?v=c5e1228';
import { loadTraffic } from './veh-body.js?v=c5e1228';
import { loadCar } from './vehicles.js?v=c5e1228';
import { Grid, Player } from './player.js?v=c5e1228';
import { Traffic } from './traffic.js?v=c5e1228';
import { Signals } from './signals.js?v=c5e1228';
import { People } from './people.js?v=c5e1228';
import { Props } from './props.js?v=c5e1228';
import { Crash } from './crash.js?v=c5e1228';

const nextFrame = () => new Promise(r => setTimeout(r, 0));
const tex = u => new Promise((ok, no) => new T.TextureLoader().load(u, ok, undefined, no));

export async function createWorld(canvas, progress) {
  const phone = matchMedia('(pointer:coarse)').matches;
  const r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  r.toneMapping = T.CustomToneMapping; r.toneMappingExposure = 1; // the curve is in light-look.js
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.outputColorSpace = T.SRGBColorSpace;
  const W = { r, T, phone, dpr: Math.min(devicePixelRatio || 1, phone ? 1.6 : 1.75), tier: 0 };
  const scene = W.scene = new T.Scene(); scene.fog = new T.FogExp2(0xcfc6b4, .00052);
  const cam = W.cam = new T.PerspectiveCamera(62, 1, .4, 7000);
  progress(.08); const [sky, water, car, leaves] = await Promise.all([tex('assets/sky.jpg'), tex('assets/water.jpg'), loadCar(), loadLeaves(), loadSurfaces(), loadTraffic()]);
  progress(.3); await nextFrame();
  const S = makeSky(sky); scene.add(S.sky); const pm = new T.PMREMGenerator(r); scene.environment = pm.fromScene(S.env, .02).texture; scene.environmentIntensity = .62; pm.dispose();
  const sun = W.sun = new T.DirectionalLight(0xffdfbc, 5.0); sun.castShadow = true; const m0 = phone ? 1536 : 2048; sun.shadow.mapSize.set(m0, m0); Object.assign(sun.shadow.camera, { near: 10, far: 700 }); scene.add(sun, sun.target);
  progress(.4); await nextFrame(); const mat = W.mat = cityMaterial(phone);
  progress(.6); await nextFrame(); const city = W.city = buildCity(mat); scene.add(city.group); if (city.sheet) { nightSign(city.sheet.mat); nightSign(city.sheet.road, 0); } W.nightSign = nightSign;
  progress(.75); await nextFrame(); const wood = makeTrees(city.trees, mat, leaves, phone); scene.add(wood.group, makeShrubs(shrubs, leaves, phone)); const own = makeTrees(city.plotTrees, mat, leaves, phone); city.plotMesh.C.add(own.group); W.trees = { update(...a) { wood.update(...a); if (city.plotMesh.C.visible) own.update(...a); } }; const baker = cityBaker(r, city.group, city.trees); bake.tK.value = baker(SUN); const sea = makeSea(water); scene.add(sea.mesh); W.sea = sea;
  progress(.85); await nextFrame();
  scene.add(car.root); W.car = car; W.grid = new Grid(city.colliders, city.trees); W.player = new Player(car, W.grid); W.traffic = new Traffic(scene); W.traffic.parked(city.parked); W.signals = new Signals(scene, W.traffic); W.people = new People(scene, phone ? 64 : 90); W.props = new Props(scene, mat, city.props); W.crash = new Crash(W); W.people.attach && W.people.attach(W);
  W.factory = buildFactory(mat); W.factory.visible = false; scene.add(W.factory); W.smoke = new Smoke(150, [.52, .50, .48]); W.flare = new Smoke(150, [.93, .22, .42]); W.dust = new Smoke(60, [.80, .70, .56]); scene.add(W.smoke.mesh, W.flare.mesh, W.dust.mesh);
  W.tick = (dt, time) => { day.step(); sea.u.tm.value = wind.value = time; W.smoke.update(dt); W.flare.update(dt, 9); W.dust.update(dt, 2); };
  W.PLOTS = PLOTS; const v = new T.Vector3(), ax = new T.Vector3(), ay = new T.Vector3(), foc = { x: 0, z: 0, R: 0 };
  const post = W.post = !phone && Post.ok(r) ? new Post(r, SUN) : null, top = { dpr: W.dpr }; r.info.autoReset = false;
  W.resize = () => { const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight; if (post) { post.ao = W.tier < 2; post.samples = W.tier < 2 ? 4 : 2; if (W.tier > 2) post.free(); } const dpr = post ? Math.min(W.dpr, Math.sqrt(2.7e6 / (w * h))) : W.dpr; /* big screens: a 4x multisampled float target needs a pixel limit */ r.setPixelRatio(dpr); r.setSize(w, h, false); cam.aspect = w / h; for (const s of [W.smoke, W.flare, W.dust]) s.u.h.value = h * dpr; cam.updateProjectionMatrix(); };
  // 0 best .. 5 cheapest. main.js may also change W.tier, W.dpr, W.far and the shadow itself and call W.resize().
  W.setTier = n => { W.tier = n = Math.max(0, Math.min(5, n)); W.dpr = Math.min(top.dpr, [9, 1.15, .9, .9, .9, .7][n]); W.far = [230, 230, 150, 150, 110, 110][n]; const m = n > 2 ? 1024 : m0, s = sun.shadow; if (s.mapSize.x !== m) { s.mapSize.set(m, m); s.map?.dispose(); s.map = null; foc.R = 0; } sun.castShadow = n < 4; W.resize(); };
  // Shadow map: crisp close to the car, wider for the drone; buildings beyond it are shaded by the baked map.
  W.focus = (x, z, radius) => { foc.x = x; foc.z = z; foc.want = radius; };
  const aim = () => { const s = sun.shadow, want = foc.want || (cam.position.y > 16 ? Math.min(250, 62 + (cam.position.y - 16) * 1.5) : 62), R = [62, 90, 130, 180, 250].find(q => q >= want - 4) || 250, m = s.mapSize.x, c = s.camera;
    if (foc.R !== R || foc.m !== m) { foc.R = R; foc.m = m; Object.assign(c, { left: -R, right: R, top: R, bottom: -R }); c.updateProjectionMatrix(); s.bias = -.00012 - R * 2e-6; s.normalBias = R * 2 / m * 1.1; }
    // move in whole shadow texels along the light's own axes: edges do not crawl
    const u = R * 2 / m; ax.set(0, 1, 0).cross(SUN).normalize(); ay.copy(SUN).cross(ax).normalize(); v.set(foc.x, 0, foc.z); const a = Math.round(v.dot(ax) / u) * u, b = Math.round(v.dot(ay) / u) * u, d = v.dot(SUN); v.set(0, 0, 0).addScaledVector(ax, a).addScaledVector(ay, b).addScaledVector(SUN, d); sun.target.position.copy(v); sun.position.copy(v).addScaledVector(SUN, 330); bakeOnly.value = sun.castShadow ? 0 : 1; };
  // Light of the day: setSun('am'|'pm'), dayTo('am'|'pm', ms), setDay(0 morning .. 1 afternoon), all but setDay return a promise; W.smog = 0..1
  // Evening: evening(0 afternoon .. 1 blue hour, ms), cut([[x0, z0, x1, z1], ...]) no power there, [] = all on; addLamps([[x, y, z, 'lamp'|'lantern'], ...]) -> promise of a function that removes them; relight() after new shops or lamps while it is dark
  const day = makeDay({ W, r, scene, sun, sky: S, baker, loadMorning: () => tex('assets/sky-am.jpg'), turn: () => { fr = 0; } }); W.setSun = day.setSun; W.dayTo = day.dayTo; W.setDay = day.setDay; W.evening = day.evening; W.cut = day.cut; W.addLamps = day.lamps; W.relight = day.relight; Object.defineProperties(W, { smog: { get: () => day.smog, set: v => { day.smog = v; } }, day: { get: () => day.day }, eve: { get: () => day.eve } }); setTimeout(day.preload, 5000);
  let fr = 0; if (phone) r.shadowMap.autoUpdate = false;
  W.render = () => { r.info.reset(); if (phone) r.shadowMap.needsUpdate = r.shadowMap.needsUpdate || (fr++ & 1) === 0; cam.updateMatrixWorld(); day.frame(cam.position.y, sea.u.tm.value); aim(); W.trees.update(cam, foc.x, foc.z, foc.R, W.tier > 2 ? .6 : 1); W.traffic.draw(cam, W.far || 230); if (post && W.tier < 3) post.render(scene, cam); else r.render(scene, cam); };
  W.resize(); progress(.95); await nextFrame(); return W;
}
