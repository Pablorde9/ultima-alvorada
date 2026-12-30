// Roads between the hall and the mines, drawn over the ground cell by cell; which cells have one comes from Blood.
import * as THREE from 'three';
import * as models from './models.js';
import { T } from './world.js';

const HALF = Math.sqrt(3) / 2;

export function createRoads(world, cols, count) {
  const strips = new THREE.InstancedMesh(models.road(), world.solid, count * 6), middles = new THREE.InstancedMesh(models.crossing(), world.solid, count);
  for (const m of [strips, middles]) { m.count = 0; m.frustumCulled = false; m.receiveShadow = true; world.scene.add(m); }
  const around = (i) => { const c = i % cols, r = Math.floor(i / cols), o = r & 1; return [[1, 0], [o, -1], [o - 1, -1], [-1, 0], [o - 1, 1], [o, 1]].map(([a, b]) => (c + a < 0 || c + a >= cols || r + b < 0 || (r + b) * cols >= count ? -1 : (r + b) * cols + c + a)); };
  const dummy = new THREE.Object3D(), a = new THREE.Vector3(), b = new THREE.Vector3(); dummy.rotation.order = 'YZX';
  let last = '';
  return {
    /// `known` tells whether whoever is looking knows of the road on a cell; the ones out of `bases` always are.
    sync(roads, tiles, bases, seen) {
      const known = new Set(), queue = [...bases];
      while (queue.length) for (const n of around(queue.pop())) if (n >= 0 && roads[n] && !known.has(n)) { known.add(n); queue.push(n); }
      if (seen) roads.forEach((on, i) => { if (on && seen[i]) known.add(i); });
      const key = [...known].sort((x, y) => x - y).map((i) => `${i}:${around(i).map((n) => (n >= 0 ? tiles[n] : 0)).join('')}`).join(); if (key === last) return known; last = key;
      let s = 0, m = 0;
      for (const i of known) {
        if (tiles[i] === T.BRIDGE) continue;
        world.place(i, a); dummy.position.copy(a).y += .012; dummy.rotation.set(0, i, 0); dummy.scale.setScalar(1); dummy.updateMatrix(); middles.setMatrixAt(m++, dummy.matrix);
        for (const n of around(i)) {
          if (n < 0 || !known.has(n) && tiles[n] !== T.MINE && !bases.includes(n)) continue;
          // The lower side climbs to the edge of the higher one, which stays level. A bridge has its own height.
          world.place(n, b); const up = known.has(n) && tiles[n] !== T.BRIDGE ? Math.max(0, b.y - a.y) : 0;
          dummy.position.copy(a).y += .012; dummy.rotation.set(0, Math.atan2(a.z - b.z, b.x - a.x), Math.atan2(up, HALF)); dummy.scale.set(Math.hypot(up, HALF) / HALF, 1, 1); dummy.updateMatrix(); strips.setMatrixAt(s++, dummy.matrix);
        }
      }
      strips.count = s; middles.count = m; strips.instanceMatrix.needsUpdate = middles.instanceMatrix.needsUpdate = true; world.shadows();
      return known;
    },
    /// A new battle has other ground, even where the cells are the same.
    forget() { last = ''; },
  };
}
