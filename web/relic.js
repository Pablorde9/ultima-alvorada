// The relic of a battle: it floats over the field until someone takes it, and then goes with them.
import * as THREE from 'three';
import { relics } from './models.js';

/// How each one is carried, by battle: size, height, and how far behind its bearer. The chariot goes under them.
const HELD = [[.62, .36, .13], [.8, .02, .1], [.72, .42, .13], [.5, .42, .14], [.5, .4, .17]];

export function createRelic(world, units) {
  const root = new THREE.Group(), body = new THREE.Group(), sign = new THREE.Group(); root.visible = false; root.add(body, sign); world.scene.add(root);
  // Its own material: it shows through the fog, and at night.
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .55, emissive: '#6b5220', emissiveIntensity: .4 }), thing = new THREE.Mesh(new THREE.BufferGeometry(), mat); body.add(thing);
  const beam = new THREE.CylinderGeometry(.2, .5, 3.4, 12, 1, true).translate(0, 1.7, 0), n = beam.attributes.position.count, shade = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) shade.fill(beam.attributes.position.getY(i) < 1 ? 1 : 0, i * 3, i * 3 + 3);
  beam.setAttribute('color', new THREE.BufferAttribute(shade, 3));
  const light = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide };
  const ray = new THREE.Mesh(beam, new THREE.MeshBasicMaterial({ ...light, color: '#ffcf5a', vertexColors: true, opacity: .2 })), ring = new THREE.Mesh(new THREE.RingGeometry(.62, .74, 6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ ...light, color: '#ffcf5a', opacity: .8 }));
  ring.position.y = .06; ray.renderOrder = ring.renderOrder = 6; sign.add(ray, ring);
  let land = -1, bearer = 0;
  world.onFrame.push((_, time) => {
    if (!bearer) { body.rotation.y = time * .8; body.position.y = .35 + Math.sin(time * 1.7) * .07; ring.material.opacity = .6 + Math.sin(time * 2.4) * .2; return; }
    const u = units.get(bearer); root.visible = !!u && !u.hidden; if (!u) return;
    const [size, up, back] = HELD[land], turn = u.body.rotation.y, far = (back + (u.legs.length && u.tall > .2 ? .06 : 0)) * u.size;
    body.rotation.y = turn; body.scale.setScalar(size * u.size); body.position.y = 0;
    root.position.copy(u.root.position); root.position.x -= Math.sin(turn) * far; root.position.z -= Math.cos(turn) * far; root.position.y += (up + (land === 1 ? 0 : u.tall)) * u.size + u.body.position.y;
  });
  const self = {
    /// Which battle's relic it is.
    dress(battle) { if (battle === land) return; land = battle; thing.geometry.dispose(); thing.geometry = relics[battle](); },
    carry(id) { bearer = id; sign.visible = false; },
    lay(cell) { bearer = 0; sign.visible = root.visible = true; body.scale.setScalar(2); world.place(cell, root.position); },
    /// Matches the state of the match, where `relic` is a cell or -1.
    sync({ relic, bearer: id }) { if (id) self.carry(id); else if (relic >= 0) self.lay(relic); else { bearer = 0; root.visible = false; } },
  };
  return self;
}
