// Pictures for the interface, taken once at the start from the same models that stand on the map.
import * as THREE from 'three';
import * as models from './models.js';
import { SIDE, isBoss } from './rules.js';
import { LANDS } from './battles.js';

/// With `only`, just the figures of those kinds.
export function takePortraits(stats, battle = 0, only = null) {
  const land = LANDS[battle], skins = models.skins[battle] ?? {};
  const W = 144, H = 120, renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(W, H, false); renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, W / H, .1, 30), key = new THREE.DirectionalLight('#fff1d6', 3.6), rim = new THREE.DirectionalLight('#8fb8ff', 2.2);
  key.position.set(2.5, 3, 4); rim.position.set(-3, 2, -3); scene.add(key, rim, new THREE.HemisphereLight('#dfeaff', '#5d5348', 1.1));
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .85 }), used = [];
  const mesh = (shape, at = [0, 0, 0], m = mat) => { const o = new THREE.Mesh(shape, m); o.position.set(...at); used.push(shape); return o; };
  const shoot = (group, eye, look) => { scene.add(group); camera.position.set(...eye); camera.lookAt(...look); renderer.render(scene, camera); scene.remove(group); return renderer.domElement.toDataURL(); };
  const glow = (c) => new THREE.MeshBasicMaterial({ color: c });

  const units = models.figures.map((plain, k) => {
    if (only && !only.includes(k)) return '';
    const f = skins[k] ?? plain;
    const g = new THREE.Group(), side = stats[k].side; g.add(mesh(f.body()));
    if (f.eyes) g.add(mesh(f.eyes(), undefined, glow(side === SIDE.UNDEAD ? '#ff6a35' : '#ffb04a')));
    if (side === SIDE.BUILDING) { g.rotation.y = -.45; const top = .55 + (f.tall ?? 0) * .75; return shoot(g, [0, top + 1.5, 3.1 + top * 1.1], [0, top * .78, 0]); }
    const hips = f.hips ?? [[-.08, .32, 0], [.08, .32, 0]], arms = f.shoulders ?? [[-.205, .61, 0], [.205, .61, 0]];
    hips.forEach((at) => g.add(mesh(f.leg(), at)));
    [f.left, f.right].forEach((make, i) => { const a = mesh(make(), arms[i]); a.rotation.x = side === SIDE.UNDEAD ? -.7 : -.25; g.add(a); });
    g.rotation.y = .5;
    // Some are framed by hand: how much further away, how much higher, and who stands behind their horses.
    const [far, up, back] = f.frame ?? [0, 0, 0]; g.position.set(-Math.sin(.5) * back, 0, -Math.cos(.5) * back);
    const mounted = f.hips ? .26 + (f.tall - .4) * .6 : 0;
    return shoot(g, [0, .86 + mounted + up, 1.95 + mounted * 3.2 + far + (isBoss(k) && !f.hips ? .5 : 0)], [0, .66 + mounted + up, 0]);
  });
  if (only) { used.forEach((s) => s.dispose()); renderer.dispose(); renderer.forceContextLoss(); return { units, tiles: [] }; }
  const ground = (color, side = '#7d5638', h = .3) => { const g = new THREE.Group(), m = (c) => new THREE.MeshStandardMaterial({ color: c, flatShading: true }); g.add(mesh(new THREE.CylinderGeometry(1, 1, .1, 6), [0, 0, 0], m(color)), mesh(new THREE.CylinderGeometry(1, 1, h, 6), [0, -h / 2 - .05, 0], m(side))); return g; };
  const view = (g, up = 0) => shoot(g, [0, 2.6, 4.6], [0, .12 + up, 0]);
  const plain = ground(land.plain, land.side); for (const [x, z] of [[-.4, .2], [.3, .4], [.1, -.3]]) plain.add(mesh(models.tuft(), [x, .05, z]));
  const forest = ground(land.forest, land.side); for (const [x, z, o] of [[-.45, .1], [.4, .2, 1], [0, -.4], [.05, .5], [-.4, -.4, 1]]) forest.add(mesh(models[land.trees[o ? 1 : 0]](), [x, .04, z]));
  const hill = ground(land.hill, land.hillSide, .95); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, c = mesh(models.cliff(), [Math.sin(a) * .86, -.95, Math.cos(a) * .86]); c.rotation.y = a; hill.add(c); } hill.position.y = .5;
  const peak = ground('#8b8a78'); peak.add(mesh(models.peak()));
  const water = ground('#3fa6b8', '#2c7f94', .1); water.add(mesh(models.lily(), [.2, .07, .2]));
  const bridge = ground('#3fa6b8', '#2c7f94', .1); bridge.add(mesh(models.bridge(), [0, .1, 0]));
  const mine = ground(land.mine, land.side); mine.add(mesh(models.mineRock()), mesh(models.crystals(), undefined, new THREE.MeshStandardMaterial({ color: '#ffb52e', emissive: '#ffb52e', emissiveIntensity: .4, flatShading: true })));
  const hall = new THREE.Group(); hall.add(mesh([models.townHall, models.temple, models.praetorium, models.khanTent, models.greatHouse][battle]()), mesh([models.townWindows, models.templeLight, models.praetoriumLight, models.khanLight, models.greatLight][battle](), undefined, glow('#ffd98a'))); hall.rotation.y = -.35;
  const tiles = [null, view(plain), view(forest, .25), view(hill), view(peak, .6), view(water), view(bridge, .1), view(mine, .1), shoot(hall, [0, 2.3, 5.3], [0, .95, 0])];
  const prize = new THREE.Group(); prize.add(mesh(models.relics[battle]())); prize.rotation.y = .45;
  const relic = [shoot(prize, [0, 1, 2.35], [0, .44, 0])];
  used.forEach((s) => s.dispose()); renderer.dispose(); renderer.forceContextLoss();
  return { units, tiles, relic };
}
