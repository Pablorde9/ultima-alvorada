// What happens to the land for a day, and the people cut off in it: marked cells, fires, a camp that signals.
import * as THREE from 'three';
import * as models from './models.js';

/// By battle: the colour of the cells it will strike or strikes now.
const TINT = ['#4fb4ff', '#e0b060', '#e0584f', '#d9a066', '#ff7a1f'];

export function createOmens(world, count) {
  const flat = new THREE.InstancedMesh(new THREE.CircleGeometry(.9, 6, Math.PI / 6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: .5, depthWrite: false }), count);
  const blaze = new THREE.InstancedMesh(models.campflame(), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, .5, .06) }), 7 * 60);
  for (const m of [flat, blaze]) { m.count = 0; m.frustumCulled = false; world.scene.add(m); } flat.renderOrder = 2;
  const own = (color, power) => new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .8, emissive: color, emissiveIntensity: power }), cloth = own('#5a4326', .35);
  // The camp keeps its own light, so it shows through the fog.
  const camp = new THREE.Group(), fire = new THREE.Mesh(models.campflame(), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 1.7, .4) })); camp.visible = false; world.scene.add(camp);
  const add = (shape, x, z, size, turn = 0) => { const m = new THREE.Mesh(shape, cloth); m.position.set(x, 0, z); m.scale.setScalar(size); m.rotation.y = turn; m.castShadow = true; camp.add(m); return m; };
  add(models.campfire(), 0, .3, 1.3); add(models.smallTent(), -.28, -.36, 1, .4); const folk = [add(models.folk[1](), .5, .1, 1, -1.9), add(models.folk[2](), -.5, .42, 1, 1.9)];
  fire.position.set(0, 0, .3); fire.scale.setScalar(1.7); camp.add(fire);
  const column = new THREE.CylinderGeometry(.34, .1, 4.6, 10, 1, true).translate(0, 2.5, 0), n = column.attributes.position.count, shade = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) shade.fill(column.attributes.position.getY(i) < 1 ? 1 : 0, i * 3, i * 3 + 3);
  column.setAttribute('color', new THREE.BufferAttribute(shade, 3));
  const smoke = new THREE.Mesh(column, new THREE.MeshBasicMaterial({ color: '#ff9a55', vertexColors: true, transparent: true, opacity: .34, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); smoke.position.z = .3; smoke.renderOrder = 6; camp.add(smoke);

  let burning = [], soon = false; const dummy = new THREE.Object3D(), at = new THREE.Vector3(), tint = new THREE.Color();
  world.onFrame.push((_, time) => {
    if (flat.count) flat.material.opacity = soon ? .42 + Math.sin(time * 2.6) * .16 : .42;
    if (camp.visible) { fire.scale.set(1.7, 1.7 * (1 + Math.sin(time * 12) * .2), 1.7); smoke.material.opacity = .32 + Math.sin(time * 1.8) * .08; folk.forEach((f, i) => { f.position.y = Math.max(0, Math.sin(time * 5 + i * 2)) * .09; }); }
    if (!burning.length) return;
    let k = 0;
    for (const i of burning.slice(0, 60)) { world.place(i, at); for (let j = 0; j < 7; j++) { const a = j * .9 + i, d = j ? .52 : 0; dummy.position.set(at.x + Math.cos(a) * d, at.y, at.z + Math.sin(a) * d); const s = 2.6 + Math.sin(i * 3 + j * 5) * .8; dummy.scale.set(s, s * (1.15 + Math.sin(time * 11 + j * 2 + i) * .28), s); dummy.rotation.y = a; dummy.updateMatrix(); blaze.setMatrixAt(k++, dummy.matrix); } }
    blaze.count = k; blaze.instanceMatrix.needsUpdate = true; world.wake();
  });
  const self = {
    /// `cells` has 1 where the event will strike and 2 where it does; `stranded` is a cell or -1.
    sync({ cells, stage }, { battle, stranded }) {
      const list = []; cells.forEach((v, i) => { if (v) list.push([i, v]); });
      flat.count = list.length; soon = stage === 1; burning = battle === 4 ? list.filter(([, v]) => v === 2).map(([i]) => i) : []; if (!burning.length) blaze.count = 0;
      list.forEach(([i], k) => { world.place(i, dummy.position).y += .05; dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1); dummy.updateMatrix(); flat.setMatrixAt(k, dummy.matrix); flat.setColorAt(k, tint.set(TINT[battle])); });
      flat.instanceMatrix.needsUpdate = true; if (flat.instanceColor) flat.instanceColor.needsUpdate = true;
      world.setFlood(battle === 0 && list.some(([, v]) => v === 2));
      camp.visible = stranded >= 0; if (camp.visible) world.place(stranded, camp.position); world.shadows();
    },
    /// Where to draw a warning sign.
    marked: (cells) => [...cells.keys()].filter((i) => cells[i]).map((i) => world.place(i).clone()),
    /// They leave with whoever came for them.
    leave() { camp.visible = false; },
  };
  return self;
}
