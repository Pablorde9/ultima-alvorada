// What lives around the hall and passes over it: camp followers, animals, fires, smoke, birds, graves.
// None of it touches the rules, and all of it can be switched off.
import * as THREE from 'three';
import * as models from './models.js';

export function createLife(world, base, count) {
  const home = new THREE.Vector3(), dummy = new THREE.Object3D(), group = new THREE.Group(); world.scene.add(group);
  const fire = new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 1.7, .4) }), flying = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const mesh = (shape, n, mat = world.solid) => { const m = new THREE.InstancedMesh(shape, mat, n); m.count = 0; m.frustumCulled = false; m.receiveShadow = mat === world.solid; group.add(m); return m; };
  const beasts = { goat: mesh(models.goat(), 5), hen: mesh(models.hen(), 5), dog: mesh(models.dog(), 1), folk0: mesh(models.folk[0](), 2), folk1: mesh(models.folk[1](), 2), folk2: mesh(models.folk[2](), 2) };
  const PACE = { goat: .28, hen: .5, dog: 1.1, folk0: .5, folk1: .38, folk2: .55 };
  const props = Object.fromEntries(['campfire', 'jars', 'rack', 'smallTent', 'statue', 'legionTent', 'eagle', 'smallGer', 'tug', 'smallHut', 'horsePost'].map((k) => [k, mesh(models[k](), 10)])), flames = mesh(models.campflame(), 4, fire);
  for (const m of Object.values(props)) m.castShadow = true;
  const tombs = mesh(models.tomb(), 80), lamps = mesh(models.tombLight(), 80, fire); tombs.castShadow = true;
  const flock = mesh(models.bird(), 9, flying);

  // Smoke: points that rise from up to six places and lean with the wind.
  const PUFFS = 90, smokeShape = new THREE.BufferGeometry(), from = new Float32Array(PUFFS * 3), luck = new Float32Array(PUFFS);
  for (let i = 0; i < PUFFS; i++) luck[i] = Math.random();
  smokeShape.setAttribute('position', new THREE.BufferAttribute(from, 3)); smokeShape.setAttribute('luck', new THREE.BufferAttribute(luck, 1));
  const smokeU = { time: { value: 0 }, tint: { value: new THREE.Color('#d9d4cc') } };
  const smoke = new THREE.Points(smokeShape, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: smokeU,
    vertexShader: `attribute float luck; uniform float time; varying float a; void main(){ float k=fract(time*.11+luck); vec3 p=position; p.y+=k*2.6; p.x+=k*k*1.5+sin(time*.8+luck*40.)*.12*k; p.z+=cos(time*.6+luck*55.)*.14*k;
      a=smoothstep(0.,.12,k)*(1.-k)*.42; vec4 v=viewMatrix*vec4(p,1.); gl_PointSize=(90.+k*330.)/-v.z; gl_Position=projectionMatrix*v; }`,
    fragmentShader: 'uniform vec3 tint; varying float a; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(tint,a*smoothstep(.5,.08,d));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
  })); smoke.frustumCulled = false; smoke.renderOrder = 6; group.add(smoke);

  let spots = [], herd = [], sources = [], on = true, moving = true, level = 0, battle = 0, danger = false, night = false, taken = [], order = [], cheering = 0;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const put = (m, at, turn, size = 1, squash = 1, tilt = 0) => { dummy.position.copy(at); dummy.rotation.set(tilt, turn, 0); dummy.scale.set(size, size * squash, size); dummy.updateMatrix(); m.setMatrixAt(m.count++, dummy.matrix); };

  /// Corners between three open cells near the hall: no soldier ever stands there.
  function survey(tiles, open) {
    const near = []; world.place(base, home);
    for (let i = 0; i < count; i++) if (open(tiles[i])) { const p = world.place(i); if (Math.hypot(p.x - home.x, p.z - home.z) < 6.4) near.push(p.clone()); }
    const found = new Map();
    for (const c of near) for (let k = 0; k < 6; k++) {
      const x = c.x + Math.sin(k * Math.PI / 3), z = c.z + Math.cos(k * Math.PI / 3), key = `${Math.round(x * 4)},${Math.round(z * 4)}`;
      if (found.has(key)) continue;
      const sharing = near.filter((p) => Math.hypot(p.x - x, p.z - z) < 1.1), y = sharing.map((p) => p.y);
      const away = Math.hypot(x - home.x, z - home.z);
      if (sharing.length === 3 && Math.max(...y) - Math.min(...y) < .2 && away > 1.3) found.set(key, Object.assign(V(x, Math.max(...y), z), { away }));
    }
    return [...found.values()].sort((a, b) => a.away - b.away);
  }
  function furnish() {
    for (const m of [...Object.values(props), flames]) m.count = 0;
    sources = [V(home.x + (battle ? 0 : .35), home.y + (battle ? 1.45 : 1.7), home.z - .2)];
    order.slice(0, [0, 6, 11, 16][level]).forEach(([kind, at, turn]) => { put(props[kind], at, turn, kind === 'statue' || kind === 'eagle' || kind === 'tug' || kind === 'horsePost' ? 1.25 : 1.1); if (kind === 'campfire') { put(flames, at, 0, 1.1); sources.push(at.clone().setY(at.y + .4)); } });
    for (const m of [...Object.values(props), flames]) m.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < PUFFS; i++) sources[i % sources.length].toArray(from, i * 3);
    smokeShape.attributes.position.needsUpdate = true; world.shadows();
  }
  const life = {
    build(tiles, open, seed, id) {
      battle = id; level = 0; danger = false; cheering = 0; spots = survey(tiles, open); let s = seed * 31 + 7; const rnd = () => ((s = (s * 16807 + 11) % 2147483647) / 2147483647);
      // The same places in the same match: first the fires, then more as the hall grows.
      const free = spots.filter((p) => p.away > 1.8 && p.away < 5).sort(() => rnd() - .5), kinds = id ? ['campfire', 'smallTent', 'jars', 'rack', 'smallTent', 'jars', 'smallTent', 'campfire', 'rack', 'smallTent', 'jars', 'statue', 'smallTent', 'campfire', 'rack', 'smallTent'] : ['campfire', 'jars', 'jars', 'rack', 'jars', 'campfire', 'jars', 'rack', 'jars', 'jars', 'campfire', 'jars', 'rack', 'jars', 'jars', 'rack'];
      const own = [, , { smallTent: 'legionTent', statue: 'eagle' }, { smallTent: 'smallGer', statue: 'tug' }, { smallTent: 'smallHut', statue: 'horsePost' }][id]; if (own) kinds.forEach((k, i) => { kinds[i] = own[k] ?? k; });
      const used = new Set(); order = kinds.map((k) => { const at = free.pop(); used.add(at); return at && [k, at, k === 'campfire' ? 0 : (rnd() - .5) * 1.2]; }).filter(Boolean);
      const walks = spots.filter((p) => !used.has(p)); spots = walks.length > 4 ? walks : spots; herd = [];
      const door = V(home.x, home.y, home.z + 1.05);
      for (const [kind, n] of [['goat', id === 3 ? 5 : 4], ['hen', id === 3 ? 0 : 5], ['dog', 1], ['folk0', 1], ['folk1', 1], ['folk2', 2]]) for (let i = 0; i < n && spots.length; i++) herd.push({ kind, at: spots[Math.floor(rnd() * spots.length)].clone(), goal: null, wait: rnd() * 5, turn: rnd() * 6, inside: false, door, luck: rnd() * 9 });
      life.grow(1);
    },
    /// Nobody lives here in this match.
    clear() { order = []; herd = []; spots = []; sources = [V(0, -50, 0)]; level = 0; for (const m of [...Object.values(props), flames]) m.count = 0; for (let i = 0; i < PUFFS; i++) sources[0].toArray(from, i * 3); smokeShape.attributes.position.needsUpdate = true; },
    grow(to) { if (to === level || !order.length) return; level = to; furnish(); },
    /// `cells` are where units stand, `alarm` when the dead are near, `dark` at night.
    look(cells, alarm, dark) { taken = cells; danger = alarm; night = dark; },
    /// Graves: a cell holds up to four, on the side the camera sees.
    graves(list) {
      tombs.count = lamps.count = 0; const full = new Map();
      for (const g of list.slice(-80)) { const n = full.get(g.cell) ?? 0; full.set(g.cell, n + 1); const a = [.55, -.55, 0, 1.2][n % 4], at = world.place(g.cell).clone(); at.x += Math.sin(a) * .66; at.z += Math.cos(a) * .66; put(tombs, at, a * .35, 1.05 + g.rank * .14); put(lamps, at, a * .35, 1.05 + g.rank * .14); }
      tombs.instanceMatrix.needsUpdate = lamps.instanceMatrix.needsUpdate = true; world.shadows();
    },
    cheer(seconds) { cheering = seconds; },
    set({ camp, motion }) { on = camp; moving = motion; for (const m of [...Object.values(beasts), ...Object.values(props), flames]) m.visible = on; smoke.visible = on && motion; flock.visible = motion; },
    get count() { return { herd: herd.filter((a) => !a.inside).length, props: order.slice(0, [0, 6, 11, 16][level]).length, graves: tombs.count, spots: spots.length }; },
  };
  /// A straight walk that does not cross the hall or anyone standing.
  function clear(a, b) {
    const dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz || 1;
    return [[home, 1.1], ...taken.map((p) => [p, .42])].every(([p, r]) => { const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / l2)); return Math.hypot(a.x + dx * t - p.x, a.z + dz * t - p.z) > r; });
  }
  world.onFrame.push((dt, w) => {
    lamps.visible = world.dark > .3; smokeU.time.value = w; smokeU.tint.value.set('#d9d4cc').multiplyScalar(1 - world.dark * .68);
    if (moving) {
      flock.count = 0;
      if (world.dark < .5) for (let i = 0; i < 9; i++) { const k = w * .055 + (i > 5 ? 2.4 : 0), r = 13 + (i > 5 ? 4 : 0), row = (i % 6) - 2.5, x = Math.cos(k) * r + Math.sin(k) * Math.abs(row) * .8 + Math.cos(k) * row * .7, z = Math.sin(k) * r * .6 - 2 - Math.cos(k) * Math.abs(row) * .8 + Math.sin(k) * row * .7; dummy.position.set(x, 6.2 + Math.sin(w * .4 + i) * .3, z); put(flock, dummy.position.clone(), -k, 1, 1 + Math.sin(w * 9 + i * 1.7) * 2.6); }
      flock.instanceMatrix.needsUpdate = true;
    }
    if (!on) return;
    cheering = Math.max(0, cheering - dt);
    for (const m of Object.values(beasts)) m.count = 0;
    flames.visible = true;
    for (const a of herd) {
      const person = a.kind.startsWith('folk'), hide = cheering ? false : danger || (night && person), sleep = night && !person && !danger;
      if (a.inside) { if (hide) continue; a.inside = false; a.at.copy(a.door); a.goal = null; a.wait = Math.random(); }
      let bob = 0;
      if (hide && a.goal !== a.door) a.goal = a.door;
      if (!hide && a.goal === a.door) a.goal = null;
      if (a.goal) {
        const dx = a.goal.x - a.at.x, dz = a.goal.z - a.at.z, d = Math.hypot(dx, dz), go = PACE[a.kind] * (hide ? 2.6 : 1) * dt;
        a.turn += Math.atan2(Math.sin(Math.atan2(dx, dz) - a.turn), Math.cos(Math.atan2(dx, dz) - a.turn)) * Math.min(1, dt * 8);
        if (d <= go) { a.at.copy(a.goal); if (hide) { a.inside = true; continue; } a.goal = null; a.wait = 1.5 + Math.random() * 7; } else { a.at.x += dx / d * go; a.at.z += dz / d * go; a.at.y += (a.goal.y - a.at.y) * go / d; bob = Math.abs(Math.sin(w * (hide ? 15 : 9) + a.luck)) * (a.kind === 'hen' ? .03 : .045); }
      } else if (!sleep) {
        a.wait -= dt;
        if (a.wait < 0 && !cheering) { a.wait = 1; for (let i = 0; i < 6; i++) { const to = spots[Math.floor(Math.random() * spots.length)]; if (to && to.distanceTo(a.at) < 3.4 && clear(a.at, to)) { a.goal = to; break; } } }
      }
      const peck = !a.goal && !sleep && !person ? Math.max(0, Math.sin(w * (a.kind === 'hen' ? 7 : 1.6) + a.luck)) * .35 : 0;
      if (cheering && person) bob = Math.abs(Math.sin(w * 8 + a.luck)) * .2;
      dummy.position.copy(a.at); dummy.position.y += bob; put(beasts[a.kind], dummy.position.clone(), a.turn, person ? 1.18 : 1.25, sleep ? .66 : 1, peck);
    }
    for (const m of Object.values(beasts)) m.instanceMatrix.needsUpdate = true;
  });
  return life;
}
