// The people on the map: their bodies, movements, blows and sparks.
import * as THREE from 'three';
import { arrow, extras, figures, skins } from './models.js';
import { SIDE, isBoss } from './rules.js';

const SIZE = 1.55;
/// The colours of the two players.
export const TEAM = ['#3f9dff', '#ff9430'];
/// Mirrors `rank` in game.blood.
export const rankOf = (unit) => (unit.xp >= 9 ? 2 : unit.xp >= 4 ? 1 : 0);
const turnTo = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

export function createUnits(world, stats) {
  const forge = (f) => Object.fromEntries(Object.entries(f).map(([k, make]) => [k, typeof make === 'function' ? make() : make]));
  const plain = figures.map(forge), dressed = new Map(); let shaded = 0, hurried = false;
  /// Everyone in the clothes of a battle; shapes are made the first time they are needed.
  const shapesOf = (id) => { if (!dressed.has(id)) dressed.set(id, plain.map((s, k) => (skins[id]?.[k] ? forge(skins[id][k]) : s))); return dressed.get(id); };
  // When two play, a ring on the ground in the colour of its player goes with everyone.
  const teamRings = TEAM.map((c) => [new THREE.RingGeometry(.27, .36, 22).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.25), transparent: true, opacity: .95, depthWrite: false })]);
  const isUndead = (kind) => stats[kind].side === SIDE.UNDEAD, isBuilding = (kind) => stats[kind].side === SIDE.BUILDING;
  const eyes = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, .7, .25) });
  const arrowShape = arrow(), spitShape = new THREE.IcosahedronGeometry(.12, 0), spitMat = new THREE.MeshBasicMaterial({ color: '#d5f04a' });
  // Light on the ground around a torch: a soft disc, much cheaper than a real lamp.
  const disc = document.createElement('canvas'); disc.width = disc.height = 128;
  const pen = disc.getContext('2d'), fade = pen.createRadialGradient(64, 64, 0, 64, 64, 64);
  fade.addColorStop(0, '#fff'); fade.addColorStop(.45, '#777'); fade.addColorStop(1, '#000'); pen.fillStyle = fade; pen.fillRect(0, 0, 128, 128);
  const glowMap = new THREE.CanvasTexture(disc), glowShape = new THREE.PlaneGeometry(7.4, 7.4).rotateX(-Math.PI / 2);
  const shadeShape = new THREE.PlaneGeometry(.8, .8).rotateX(-Math.PI / 2), shadeMat = new THREE.MeshBasicMaterial({ color: '#0b1020', alphaMap: glowMap, transparent: true, opacity: .75, depthWrite: false });
  const beards = extras.beards.map((f) => f()), scarves = extras.scarves.map((f) => f()); let looks = () => null;
  const all = new Map(), tweens = new Set();

  // Figures are plain skeletons; equal parts of all of them are drawn together, in one call per shape.
  const LIMIT = 400, drawn = new Set(), batches = new Map();
  function piece(shape, material, castShadow = false, order = 0) {
    if (!batches.has(shape)) {
      const m = new THREE.InstancedMesh(shape, material, LIMIT);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.count = 0; m.frustumCulled = false; m.renderOrder = order;
      m.castShadow = castShadow; m.receiveShadow = material === world.solid;
      world.scene.add(m); batches.set(shape, m);
    }
    const joint = new THREE.Object3D();
    joint.userData.batch = batches.get(shape);
    return joint;
  }
  function draw() {
    for (const m of batches.values()) m.count = 0;
    for (const u of drawn) {
      if (u.glow) u.glow.visible = !u.hidden;
      if (u.hidden) continue;
      u.root.updateMatrixWorld();
      for (const p of u.pieces) { const m = p.userData.batch; if (m.count < LIMIT) m.setMatrixAt(m.count++, p.matrixWorld); }
    }
    for (const m of batches.values()) {
      m.visible = m.count > 0;
      m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, m.count * 16); m.instanceMatrix.needsUpdate = m.visible;
    }
  }

  // Sparks: one mesh of small cubes, reused in turn.
  const N = 260, sparks = new THREE.InstancedMesh(new THREE.BoxGeometry(.07, .07, .07), new THREE.MeshBasicMaterial(), N), bits = Array.from({ length: N }, () => ({ life: 0, at: new THREE.Vector3(), go: new THREE.Vector3() }));
  sparks.frustumCulled = false; world.scene.add(sparks);
  const dummy = new THREE.Object3D(), tint = new THREE.Color();
  let nextBit = 0;
  for (let i = 0; i < N; i++) sparks.setColorAt(i, tint.set('#fff'));
  function burst(at, color, n = 12, power = 2) {
    for (let i = 0; i < n; i++) {
      const b = bits[nextBit], a = Math.random() * 6.28, s = Math.random() * power;
      b.life = .5 + Math.random() * .4; b.at.copy(at); b.go.set(Math.cos(a) * s, 1.2 + Math.random() * power, Math.sin(a) * s);
      sparks.setColorAt(nextBit, tint.set(color)); nextBit = (nextBit + 1) % N;
    }
    sparks.instanceColor.needsUpdate = true;
  }

  const wait = (s) => new Promise((done) => setTimeout(done, hurried ? 0 : s * 1000));
  function tween(seconds, step) {
    return new Promise((done) => tweens.add({ t: 0, seconds, step, done }));
  }
  world.onFrame.push((dt, time) => {
    if (tweens.size) world.wake();
    for (const w of [...tweens]) {
      w.t = hurried ? 1 : Math.min(1, w.t + dt / w.seconds); w.step(w.t);
      if (w.t === 1) { tweens.delete(w); w.done(); }
    }
    for (const u of all.values()) {
      if (u.glow) { u.glow.material.opacity = world.dark * (.42 + Math.sin(time * 9 + u.id) * .03); u.eyes.scale.y = 1 + Math.sin(time * 12 + u.id) * .06; }
      if (isBuilding(u.kind)) continue;
      u.body.rotation.y = turnTo(u.body.rotation.y, u.face, Math.min(1, dt * 14));
      const swing = Math.sin(time * 17 + u.id) * u.walking, breathe = Math.sin(time * 2.2 + u.id * 1.7);
      u.legs[0].rotation.x = swing * .8; u.legs[1].rotation.x = -swing * .8;
      const zombie = isUndead(u.kind);
      u.arms[0].rotation.x = zombie ? -1.35 + breathe * .12 : -swing * .6 - .1;
      u.arms[1].rotation.x = zombie ? -1.2 - breathe * .14 - u.swing * .9 : swing * .5 - .2 - u.swing * 2.2;
      u.body.position.y = Math.abs(swing) * .07 + (u.hop ?? 0); u.body.scale.y = 1 + breathe * .012;
      if (zombie) u.body.rotation.z = Math.sin(time * 1.6 + u.id) * .06;
    }
    for (let i = 0; i < N; i++) {
      const b = bits[i];
      if (b.life > 0) { b.life -= dt; b.go.y -= 7 * dt; b.at.addScaledVector(b.go, dt); }
      dummy.position.copy(b.at); dummy.scale.setScalar(Math.max(.0001, b.life * 1.4)); dummy.rotation.set(b.life * 5, b.life * 7, 0); dummy.updateMatrix(); sparks.setMatrixAt(i, dummy.matrix);
    }
    sparks.instanceMatrix.needsUpdate = true;
    draw();
  });

  function add(unit) {
    const s = shapesOf(unit.host)[unit.kind], solid = isBuilding(unit.kind), undead = isUndead(unit.kind), look = looks(unit), size = SIZE * (s.size ?? 1) * (look?.size ?? 1), root = new THREE.Group(), body = new THREE.Group();
    const pieces = [], part = (shape, [x, y, z], material = world.solid) => { const p = piece(shape, material, solid); p.position.set(x, y, z); body.add(p); pieces.push(p); return p; };
    part(s.body, [0, 0, 0]);
    const eyeMesh = s.eyes && part(s.eyes, [0, 0, 0], eyes);
    const chin = s.hips ? 1.01 : .655;
    if (look?.beard >= 0) part(beards[look.beard], [0, chin, 0]);
    if (look?.scarf >= 0) part(scarves[look.scarf], [0, chin, 0]);
    const [hipL, hipR] = s.hips ?? [[-.08, .32, 0], [.08, .32, 0]], [armL, armR] = s.shoulders ?? [[-.205, .61, 0], [.205, .61, 0]];
    const u = { rank: rankOf(unit), owner: unit.owner, host: unit.host, arrows: !!s.arrows, id: unit.id, kind: unit.kind, cell: unit.cell, hp: unit.hp, maxHp: unit.maxHp, carry: unit.carry, wood: unit.wood, size, tall: s.tall ?? 0, eyes: eyeMesh, pieces, root, body, face: isBuilding(unit.kind) ? 0 : undead || shaded === 2 && unit.owner ? -Math.PI / 2 : Math.PI / 2, walking: 0, swing: 0,
      legs: s.leg ? [part(s.leg, hipL), part(s.leg, hipR)] : [], arms: s.left ? [part(s.left, armL), part(s.right, armR)] : [] };
    // Whoever moves gets a soft disc: redrawing real shadows would mean the whole forest every frame.
    if (solid) world.shadows(); else { const p = piece(shadeShape, shadeMat, false, 3); p.position.y = .035; p.scale.setScalar(s.hips ? 1.35 : 1); root.add(p); pieces.push(p); }
    if (shaded && !undead) { const p = piece(...teamRings[unit.owner], false, 4); p.position.y = .05; p.scale.setScalar(solid ? 1.35 : s.hips ? 1.25 : 1); root.add(p); pieces.push(p); }
    if (s.light) { u.glow = new THREE.Mesh(glowShape, new THREE.MeshBasicMaterial({ map: glowMap, color: '#ffa04a', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); u.glow.position.y = .5; root.add(u.glow); }
    body.rotation.y = u.face; root.scale.setScalar(size); root.add(body);
    world.place(unit.cell, root.position); world.scene.add(root); all.set(u.id, u); drawn.add(u);
    return u;
  }
  function remove(u) { erase(u); all.delete(u.id); }
  function erase(u) { u.glow?.material.dispose(); world.scene.remove(u.root); drawn.delete(u); if (isBuilding(u.kind)) world.shadows(); }
  const aim = (u, to) => { const dx = to.x - u.root.position.x, dz = to.z - u.root.position.z; if (Math.hypot(dx, dz) > .01) u.face = Math.atan2(dx, dz); };

  // Rings that run over the ground when a power is used.
  const ringShape = new THREE.RingGeometry(.86, 1, 40).rotateX(-Math.PI / 2);
  async function pulse(at, color, reach) {
    const m = new THREE.Mesh(ringShape, new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.8), transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    m.position.copy(at); m.position.y += .3; m.renderOrder = 6; world.scene.add(m);
    burst(at.clone().setY(at.y + .7), color, 34, reach * 1.5);
    await tween(.5, (t) => { m.scale.setScalar(.3 + reach * 1.75 * (1 - Math.pow(1 - t, 2))); m.material.opacity = 1 - t * t; });
    world.scene.remove(m); m.material.dispose();
  }

  return {
    pulse, set teams(mode) { shaded = mode; }, set hurry(on) { hurried = on; }, get moving() { return tweens.size > 0; },
    /// `f` gives each unit its size, beard and scarf, or null for the plain figure.
    set looks(f) { looks = f; },
    /// Puts someone somewhere at once, for steps nobody sees.
    put(u, cell) { u.cell = cell; aim(u, world.place(cell)); world.place(cell, u.root.position); },
    all, burst, wait, remove, get: (id) => all.get(id),
    /// Makes the figures match the true state of the match.
    sync(units) {
      const ids = new Set(units.map((u) => u.id));
      for (const u of [...all.values()]) if (!ids.has(u.id)) remove(u);
      for (const unit of units) {
        const u = all.get(unit.id) ?? add(unit);
        Object.assign(u, { rank: rankOf(unit), maxHp: unit.maxHp, stunned: unit.stunned, guarded: unit.guarded, blessed: unit.blessed, furious: unit.furious, lured: unit.lured, cell: unit.cell, hp: unit.hp, carry: unit.carry, wood: unit.wood, walking: 0 });
        world.place(unit.cell, u.root.position); u.root.scale.setScalar(u.size);
      }
    },
    async walk(u, cell, seconds) {
      const from = u.root.position.clone(), to = world.place(cell);
      aim(u, to); u.walking = 1; u.cell = cell;
      if (to.y - from.y > .45) { // up the rock face first, then onto the ledge
        const foot = from.clone().lerp(to, .3).setY(from.y), edge = foot.clone().setY(to.y);
        await tween(.5, (t) => { if (t < .25) u.root.position.lerpVectors(from, foot, t * 4); else if (t < .75) u.root.position.lerpVectors(foot, edge, (t - .25) * 2); else u.root.position.lerpVectors(edge, to, (t - .75) * 4); });
        return;
      }
      await tween(seconds, (t) => { u.root.position.lerpVectors(from, to, t); if (Math.abs(from.y - to.y) > .1) u.root.position.y += Math.sin(t * Math.PI) * .22; });
    },
    rest(u) { u.walking = 0; },
    /// A little jump, for whoever is called.
    hop(u) { tween(.3, (t) => { u.hop = Math.sin(t * Math.PI) * .26; }); },
    /// Swings at a point; `land` runs when the blow lands.
    async blow(u, to, land) {
      const from = u.root.position.clone(), near = from.clone().lerp(to, .28); near.y = from.y;
      u.walking = 0; aim(u, to);
      await tween(.2, (t) => { u.swing = t; });
      await tween(.09, (t) => { u.swing = 1 - t * 1.4; u.root.position.lerpVectors(from, near, t); });
      land();
      await tween(.18, (t) => { u.swing = -.4 * (1 - t); u.root.position.lerpVectors(near, from, t); });
    },
    /// An arrow, a stone or spit flies to its target; `land` runs when it hits.
    async shoot(u, to, land) {
      const from = u.root.position.clone().setY(u.root.position.y + .9 + u.tall * 1.5), end = to.clone().setY(to.y + .8), spit = isUndead(u.kind) && !u.arrows;
      const shot = new THREE.Mesh(spit ? spitShape : arrowShape, spit ? spitMat : world.solid), high = .4 + from.distanceTo(end) * .12, next = new THREE.Vector3();
      u.walking = 0; aim(u, to);
      await tween(.22, (t) => { u.swing = t * .6; });
      u.swing = 0; world.scene.add(shot);
      const at = (t, into) => { into.lerpVectors(from, end, t); into.y += Math.sin(t * Math.PI) * high; return into; };
      await tween(.08 + from.distanceTo(end) * .035, (t) => { at(t, shot.position); shot.lookAt(at(Math.min(1, t + .05), next)); });
      world.scene.remove(shot); land();
    },
    async flinch(u) { await tween(.2, (t) => { const k = Math.sin(t * Math.PI) * .22; u.root.scale.set(u.size * (1 + k), u.size * (1 - k), u.size * (1 + k)); }); },
    async die(u) {
      all.delete(u.id); u.walking = 0;
      if (isBuilding(u.kind)) { world.shadows(); burst(u.root.position, '#a59aa5', 26, 2.6); world.shake(.3); }
      else await tween(.35, (t) => { u.body.rotation.x = -t * t * 1.5; });
      await tween(.6, (t) => { u.root.position.y -= .012; u.root.scale.setScalar(u.size * (1 - t * .5)); });
      erase(u);
    },
    async appear(unit) {
      const u = add(unit), y = u.root.position.y, zombie = isUndead(unit.kind);
      burst(u.root.position, zombie ? '#6d4a86' : '#ffd977', 10, 1.6);
      await tween(isBoss(unit.kind) ? 1.8 : zombie ? .8 : .3, (t) => { if (isBuilding(unit.kind)) world.shadows(); const k = 1 - Math.pow(1 - t, 3); if (zombie) u.root.position.y = y - 1.2 * (1 - k); else u.root.scale.setScalar(u.size * k); });
    },
  };
}
