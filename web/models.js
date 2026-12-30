// Low-poly models, all made from code: merged shapes with a colour per vertex.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const paint = (g, color, change) => {
  g = g.index ? g.toNonIndexed() : g;
  g.deleteAttribute('uv');
  const p = g.attributes.position, c = new THREE.Color(color), out = new Float32Array(p.count * 3), v = new THREE.Color();
  for (let i = 0; i < p.count; i += 3) {
    v.copy(c);
    if (change) change(v, (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3);
    for (let k = 0; k < 3; k++) v.toArray(out, (i + k) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(out, 3));
  g.computeVertexNormals();
  return g;
};
const move = (g, x, y, z, ry = 0, rz = 0) => g.rotateZ(rz).rotateY(ry).translate(x, y, z);
const box = (w, h, d, color, x, y, z, ry, rz) => paint(move(new THREE.BoxGeometry(w, h, d), x, y, z, ry, rz), color);
const cone = (r, h, n, color, x, y, z, ry) => paint(move(new THREE.ConeGeometry(r, h, n), x, y, z, ry), color);
const tube = (a, b, h, n, color, x, y, z, ry) => paint(move(new THREE.CylinderGeometry(a, b, h, n), x, y, z, ry), color);
const jitter = (g, amount) => {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const h = (a) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + a) * 43758.5; return (s - Math.floor(s) - .5) * amount; };
    p.setXYZ(i, x + h(1), y + h(2), z + h(3));
  }
  return g;
};
const rock = (r, color, x, y, z) => paint(jitter(new THREE.DodecahedronGeometry(r, 0), r * .3).translate(x, y, z), color);

export const pine = () => mergeGeometries([
  tube(.05, .07, .3, 5, '#6b4528', 0, .15, 0),
  cone(.36, .5, 7, '#2f6b3a', 0, .48, 0), cone(.29, .46, 7, '#3a7d42', 0, .76, 0, .5), cone(.2, .42, 7, '#4b944c', 0, 1.04, 0, 1),
]);
export const oak = () => mergeGeometries([
  tube(.05, .08, .42, 5, '#74492b', 0, .21, 0),
  paint(jitter(new THREE.IcosahedronGeometry(.33, 1), .07).translate(0, .66, 0), '#5fa03f', (c, y) => c.multiplyScalar(.72 + y * .5)),
  paint(jitter(new THREE.IcosahedronGeometry(.2, 1), .05).translate(.2, .52, .1), '#559339'),
]);
export const deadTree = () => mergeGeometries([
  tube(.03, .08, .8, 5, '#4b3f4a', 0, .4, 0), tube(.012, .03, .45, 4, '#4b3f4a', .14, .72, 0, 0).rotateZ(-.25),
  box(.035, .4, .035, '#4b3f4a', -.13, .66, 0, 0, .75), box(.03, .3, .03, '#4b3f4a', .12, .55, .05, .6, -.85),
]);
export const tuft = () => mergeGeometries([0, 1, 2].map((i) => cone(.022, .17 + i * .03, 3, '#8cc153', Math.cos(i * 2.1) * .04, .08, Math.sin(i * 2.1) * .04)));
export const flower = () => mergeGeometries([tube(.008, .008, .14, 3, '#5a9440', 0, .07, 0), paint(new THREE.OctahedronGeometry(.045).translate(0, .16, 0), '#ffffff')]);
export const stone = () => rock(.14, '#8f8a8c', 0, .06, 0);
export const peak = () => {
  const snow = (c, y) => { if (y > 1.25) c.set('#f3f6ff'); else c.multiplyScalar(.8 + y * .25); };
  const m = (r, h, x, z) => paint(jitter(new THREE.ConeGeometry(r, h, 8, 4), .13).translate(x, h / 2 - .08, z), '#837b86', snow);
  return mergeGeometries([m(.74, 2.1, 0, 0), m(.46, 1.15, .4, .28), m(.42, .95, -.42, .22)]);
};
export const mineRock = () => mergeGeometries([
  rock(.46, '#6d6470', 0, .28, -.08), rock(.34, '#7d7380', .38, .17, .16), rock(.32, '#5f5763', -.38, .16, .14), rock(.2, '#7d7380', .05, .1, .5),
  box(.07, .5, .07, '#7a4e2b', -.17, .25, .42), box(.07, .5, .07, '#7a4e2b', .2, .25, .42), box(.52, .08, .09, '#8d5c33', .015, .52, .42),
]);
export const crystals = () => mergeGeometries([[.1, .68, .05, .15, .1], [-.2, .5, .14, .11, .5], [.42, .42, .22, .1, -.4], [-.42, .38, .2, .1, .4], [.23, .5, .28, .08, -.2], [-.05, .2, .62, .07, .2]]
  .map(([x, y, z, r, t]) => paint(new THREE.OctahedronGeometry(r).scale(1, 1.7, 1).rotateZ(t).translate(x, y, z), '#ffffff')));
/// Half a stretch of road, from the middle of a cell to its edge: beaten earth, two ruts, stones along the sides.
export const road = () => {
  const parts = [box(.9, .05, .5, '#a98a5f', .45, 0, 0), box(.9, .012, .08, '#7c6141', .45, .027, -.12), box(.9, .012, .08, '#7c6141', .45, .027, .12)];
  for (let i = 0; i < 5; i++) for (const z of [-.26, .26]) parts.push(box(.11 + (i * 7 % 3) * .02, .07, .08, (i + (z > 0)) % 2 ? '#b9b2a2' : '#9a9486', .1 + i * .18, .012, z + (i % 2) * .02));
  return mergeGeometries(parts);
};
export const crossing = () => tube(.25, .25, .05, 10, '#a98a5f', 0, 0, 0);
export const bridge = () => {
  const parts = [];
  for (let i = 0; i < 10; i++) { const x = -.99 + i * .22; parts.push(box(.19, .06, .78, i % 2 ? '#9a6a3c' : '#8a5c33', x, .05 + .16 * Math.cos(x * 1.5), 0)); }
  for (const z of [-.4, .4]) {
    for (const x of [-.95, 0, .95]) parts.push(box(.08, .75, .08, '#6b4325', x, .16 + .14 * Math.cos(x * 1.5), z));
    parts.push(box(1, .05, .05, '#7d5230', -.48, .5, z, 0, .14), box(1, .05, .05, '#7d5230', .48, .5, z, 0, -.14));
  }
  return mergeGeometries(parts);
};
const roof = (w, h, d, color, x, y, z) => {
  const s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)]);
  return paint(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(x, y, z - d / 2), color);
};
export const townHall = () => {
  const p = [tube(.86, .92, .16, 6, '#8d8790', 0, .08, 0),
    box(.82, .55, .62, '#e4cfa4', -.05, .43, .08), roof(1.02, .46, .78, '#b03a32', -.05, .7, .08),
    box(.24, .32, .05, '#5b3820', -.05, .32, .405), tube(.2, .23, 1.15, 8, '#9d96a0', .42, .7, -.26), tube(.27, .22, .14, 8, '#b5aeb6', .42, 1.32, -.26),
    cone(.31, .5, 8, '#c2453a', .42, 1.63, -.26), tube(.013, .013, .5, 4, '#6b4528', .42, 2.05, -.26)];
  for (const x of [-.45, .35]) p.push(box(.06, .56, .06, '#6b4325', x, .43, .4));
  p.push(box(.86, .05, .05, '#6b4325', -.05, .69, .4));
  for (let a = 0; a < 6; a++) if (a !== 0) p.push(box(.07, .34, .07, '#6b4325', Math.sin(a * Math.PI / 3) * .8, .28, Math.cos(a * Math.PI / 3) * .8));
  return mergeGeometries(p);
};
export const townWindows = () => mergeGeometries([[-.33, .47, .395], [.22, .47, .395]].map(([x, y, z]) => box(.13, .16, .03, '#ffffff', x, y, z))
  .concat([box(.08, .16, .03, '#ffffff', .42, 1, -.055)]));
export const torch = () => tube(.022, .03, .5, 5, '#5b3820', 0, .25, 0);
// Things that only make the land richer; none of them changes a rule.
/// A broken rock face, set against the side of high ground. It rises from 0 to 1 and faces +z.
export const cliff = () => mergeGeometries([[-.3, .34, .28, .74], [.04, .46, .3, 1.02], [.35, .34, .26, .78]].map(([x, y, r, h], i) =>
  paint(jitter(new THREE.DodecahedronGeometry(r, 0).scale(1, h / r / 1.5, .62), .07).translate(x, y, 0), ['#8d8078', '#9b8d82', '#857870', '#a3968a', '#94877c'][i], (c, h) => c.multiplyScalar(.72 + h * .38))));
export const reed = () => mergeGeometries([[-.1, .42, .05], [0, .55, -.05], [.1, .46, .04], [.04, .36, .12], [-.06, .5, -.1]].flatMap(([x, h, z], i) => [box(.018, h, .018, '#6f9a45', x, h / 2, z), ...(i % 2 ? [box(.045, .13, .045, '#7a4e2b', x, h, z)] : [])]));
export const lily = () => mergeGeometries([paint(new THREE.CylinderGeometry(.17, .17, .015, 7, 1, false, .4, 5.5), '#4f9a4b'), paint(new THREE.CylinderGeometry(.11, .11, .015, 6, 1, false, 2, 5.5).translate(.25, 0, .1), '#5fae55'), paint(new THREE.OctahedronGeometry(.05).translate(0, .05, 0), '#ffd3e2')]);
export const bush = () => mergeGeometries([ball(.17, '#4f9440', 0, .11, 0, .8), ball(.13, '#5fa84a', .15, .08, .06, .8), ball(.12, '#478a3b', -.13, .07, .07, .8), ...[[.05, .23, .1], [.2, .15, .13], [-.12, .15, .16]].map(([x, y, z]) => ball(.022, '#e2483d', x, y, z))]);
export const mushroom = () => mergeGeometries([tube(.03, .04, .12, 5, '#f0e6d2', 0, .06, 0), cone(.1, .09, 7, '#d8483a', 0, .15, 0), tube(.02, .026, .08, 5, '#f0e6d2', .11, .04, .05), cone(.065, .06, 6, '#d8483a', .11, .1, .05)]);
export const log = () => mergeGeometries([paint(new THREE.CylinderGeometry(.075, .085, .55, 7).rotateZ(Math.PI / 2).translate(0, .07, 0), '#7a5030'), paint(new THREE.CylinderGeometry(.055, .055, .56, 7).rotateZ(Math.PI / 2).translate(0, .07, 0), '#d9b07a')]);
export const grave = () => mergeGeometries([box(.24, .3, .07, '#8b8894', 0, .13, 0, 0, .09), paint(new THREE.CylinderGeometry(.12, .12, .07, 8).rotateX(Math.PI / 2).translate(-.025, .28, 0), '#8b8894'), box(.03, .17, .02, '#5c5966', -.02, .2, .04, 0, .09), box(.1, .03, .02, '#5c5966', -.02, .23, .04, 0, .09), paint(jitter(new THREE.IcosahedronGeometry(.2, 0).scale(.9, .3, 1.3), .04).translate(0, .01, .26), '#57434a')]);
export const ruin = () => mergeGeometries([tube(.12, .14, .75, 7, '#8d8a98', 0, .37, 0), tube(.17, .17, .08, 7, '#7b7887', 0, .04, 0), rock(.12, '#7b7887', .3, .06, .15), paint(new THREE.CylinderGeometry(.11, .11, .4, 7).rotateZ(1.45).rotateY(.7).translate(-.32, .1, .16), '#85829a')]);
export const wheat = () => mergeGeometries(Array.from({ length: 15 }, (_, i) => cone(.028, .3, 4, i % 3 ? '#e8bf4d' : '#d5a63a', (i % 5 - 2) * .11, .15, (Math.floor(i / 5) - 1) * .14)));
export const fence = () => mergeGeometries([box(.045, .24, .045, '#7d5230', -.36, .12, 0), box(.045, .24, .045, '#7d5230', 0, .12, 0), box(.045, .24, .045, '#7d5230', .36, .12, 0), box(.8, .035, .025, '#94653b', 0, .19, .03), box(.8, .035, .025, '#94653b', 0, .1, .03)]);
export const cloud = () => mergeGeometries([[0, 0, 0, 1.3], [1.2, -.15, .2, .95], [-1.2, -.2, 0, .9], [.4, .4, -.3, .9], [2, -.35, 0, .55]]
  .map(([x, y, z, r]) => paint(new THREE.IcosahedronGeometry(r, 1).scale(1, .62, 1).translate(x, y, z), '#ffffff')));

// People face +z. Moving parts pivot at the hip or shoulder, so each is its own shape.
const ball = (r, color, x, y, z, sy = 1) => paint(new THREE.IcosahedronGeometry(r, 1).scale(1, sy, 1).translate(x, y, z), color);
const leg = (cloth, boot) => mergeGeometries([box(.1, .24, .11, cloth, 0, -.12, 0), box(.115, .1, .17, boot, 0, -.27, .025)]);
const arm = (sleeve, hand, extra = []) => mergeGeometries([box(.085, .24, .09, sleeve, 0, -.11, 0), box(.08, .08, .085, hand, 0, -.26, 0), ...extra]);
const skin = '#e8b48a';
const helm = (color) => [ball(.12, skin, 0, .77, 0), ball(.14, color, 0, .81, -.015)];
const corpse = (coat, flesh, size = 1) => ({ // shared by the undead
  body: () => mergeGeometries([paint(new THREE.BoxGeometry(.29 * size, .34, .18 * size).rotateX(.22).translate(0, .47, .02), coat), box(.1, .12, .02, flesh, .06, .5, .1 + .035 * size), box(.25 * size, .1, .17 * size, '#65526f', 0, .33, 0),
    ball(.13, flesh, 0, .75, .1), box(.12, .045, .06, '#38252d', 0, .675, .2), box(.13, .035, .15, '#4e4258', 0, .87, .07)]),
  eyes: () => mergeGeometries([box(.04, .035, .02, '#ffffff', -.05, .77, .225), box(.04, .035, .02, '#ffffff', .05, .77, .225)]),
  leg: () => leg('#66566f', flesh),
  left: () => arm(coat, flesh, [box(.075, .14, .08, flesh, 0, -.33, 0)]),
  right: () => arm(coat, flesh, [box(.075, .14, .08, flesh, 0, -.33, 0)]),
});
const stoneRing = (n, r, y, w, h, color) => Array.from({ length: n }, (_, a) => box(w, h, w * .7, color, Math.sin(a / n * 6.283) * r, y, Math.cos(a / n * 6.283) * r, a / n * 6.283));
export const arrow = () => mergeGeometries([box(.025, .025, .42, '#a8713c', 0, 0, 0), box(.06, .06, .09, '#eef3f8', 0, 0, .22), box(.09, .015, .09, '#f0e6d2', 0, 0, -.18)]);
// In the order of KIND in rules.js.
export const figures = [
  { // miner
    body: () => mergeGeometries([box(.3, .32, .2, '#2f6fb3', 0, .48, 0), box(.32, .06, .22, '#5b3820', 0, .36, 0), box(.24, .28, .15, '#8a5a31', 0, .5, -.17), tube(.06, .06, .28, 6, '#c9a26b', 0, .68, -.17).rotateZ(0),
      ball(.125, skin, 0, .77, 0), box(.19, .11, .08, '#6d4022', 0, .71, .09), tube(.13, .15, .08, 8, '#e0b13d', 0, .86, 0), ball(.115, '#f2c74f', 0, .88, 0, .8), box(.07, .06, .05, '#fff7c9', 0, .89, .12)]),
    leg: () => leg('#5a4a3c', '#3d2a1c'),
    left: () => arm('#f0e6d2', skin),
    right: () => arm('#f0e6d2', skin, [box(.035, .035, .56, '#8a5c33', 0, -.27, .14), box(.035, .36, .05, '#c4ccd6', 0, -.27, .4), box(.03, .1, .045, '#eef3f8', 0, -.09, .385)]),
  },
  { // swordsman
    body: () => mergeGeometries([box(.31, .33, .21, '#b9c2cf', 0, .48, 0), box(.2, .4, .225, '#c5332f', 0, .43, 0), box(.33, .055, .23, '#5b3820', 0, .37, 0), ball(.085, '#d7dee8', -.19, .62, 0), ball(.085, '#d7dee8', .19, .62, 0),
      ball(.12, skin, 0, .77, 0), ball(.14, '#cfd7e2', 0, .81, -.015), box(.035, .13, .04, '#aeb8c6', 0, .77, .125), box(.05, .11, .24, '#e0483f', 0, .97, -.03), box(.26, .4, .03, '#9d2a2a', 0, .43, -.13)]),
    leg: () => leg('#8b95a5', '#4b525f'),
    left: () => arm('#b9c2cf', '#6b4325', [paint(new THREE.CylinderGeometry(.19, .19, .04, 6).rotateX(Math.PI / 2).rotateY(-.35).translate(-.03, -.2, .1), '#2f6fb3'), ball(.055, '#f2c74f', -.035, -.2, .125)]),
    right: () => arm('#b9c2cf', '#6b4325', [box(.17, .04, .05, '#e0b13d', 0, -.27, .08), box(.05, .02, .52, '#f3f7fc', 0, -.27, .36)]),
  },
  corpse('#8a7396', '#a9d477'),
  { // archer
    body: () => mergeGeometries([box(.28, .33, .19, '#3f7d46', 0, .48, 0), box(.3, .05, .21, '#5b3820', 0, .37, 0), ball(.12, skin, 0, .77, 0), paint(new THREE.ConeGeometry(.17, .28, 7).rotateX(-.35).translate(0, .89, -.04), '#2f6237'),
      tube(.05, .045, .3, 6, '#7a4e2b', .07, .55, -.15), box(.02, .1, .02, '#f0e6d2', .05, .74, -.15), box(.02, .1, .02, '#d8372c', .09, .73, -.15)]),
    leg: () => leg('#6d5b42', '#3d2a1c'),
    left: () => arm('#3f7d46', skin, [paint(new THREE.TorusGeometry(.27, .018, 4, 10, Math.PI).rotateZ(-Math.PI / 2).rotateY(-Math.PI / 2).translate(0, -.27, .05), '#a8713c'), box(.008, .54, .008, '#f0e6d2', 0, -.27, .05)]),
    right: () => arm('#3f7d46', skin),
  },
  { // knight, on a horse
    hips: [[0, .36, .3], [0, .36, -.3]], shoulders: [[-.2, 1.02, 0], [.2, 1.02, 0]], tall: .4,
    body: () => mergeGeometries([box(.27, .27, .8, '#8b5a34', 0, .47, 0), paint(new THREE.BoxGeometry(.17, .42, .2).rotateX(.5).translate(0, .74, .43), '#8b5a34'), paint(new THREE.BoxGeometry(.15, .16, .33).rotateX(.25).translate(0, .93, .62), '#7a4d2b'),
      box(.05, .34, .1, '#3a2418', 0, .84, .34), box(.07, .3, .07, '#3a2418', 0, .43, -.44), box(.31, .2, .36, '#2f6fb3', 0, .53, 0), box(.33, .04, .38, '#f2c74f', 0, .43, 0),
      box(.28, .32, .2, '#dce3ec', 0, .83, 0), box(.18, .3, .215, '#2f6fb3', 0, .82, 0), ball(.14, '#eef3f8', 0, 1.13, 0), box(.2, .03, .06, '#2a2f38', 0, 1.13, .115), box(.05, .15, .22, '#f2c74f', 0, 1.3, -.03)]),
    leg: () => mergeGeometries([-.1, .1].map((x) => box(.075, .36, .09, '#6f4527', x, -.18, 0))),
    left: () => arm('#dce3ec', '#aab4c2', [paint(new THREE.CylinderGeometry(.17, .17, .04, 6).rotateX(Math.PI / 2).rotateY(-.5).translate(-.05, -.18, .08), '#f2c74f')]),
    right: () => arm('#dce3ec', '#aab4c2', [box(.035, .035, 1.15, '#8a5c33', 0, -.25, .35), paint(new THREE.ConeGeometry(.05, .2, 5).rotateX(Math.PI / 2).translate(0, -.25, 1.02), '#f3f7fc')]),
  },
  { // healer
    body: () => mergeGeometries([paint(new THREE.ConeGeometry(.25, .62, 8).translate(0, .4, 0), '#f3eee2'), box(.25, .2, .18, '#f3eee2', 0, .57, 0), box(.05, .3, .02, '#3aa58a', 0, .5, .13), box(.16, .05, .02, '#3aa58a', 0, .54, .13), ball(.12, skin, 0, .77, 0), ball(.14, '#3aa58a', 0, .82, -.04)]),
    leg: () => leg('#d8d0be', '#6b4325'),
    left: () => arm('#f3eee2', skin),
    right: () => arm('#f3eee2', skin, [box(.035, 1.0, .035, '#8a5c33', 0, -.1, .06), paint(new THREE.OctahedronGeometry(.085).translate(0, .45, .06), '#7ff0c8')]),
  },
  { ...corpse('#a3584b', '#c3d67a', .75), size: .88 }, // runner
  { ...corpse('#5d6f86', '#8fb067', 1.55), size: 1.42 }, // brute
  { ...corpse('#6f8a3f', '#cfe05a'), size: 1, // spitter
    body: () => mergeGeometries([corpse('#6f8a3f', '#cfe05a').body(), ball(.17, '#d8ee4a', 0, .47, .12), ball(.07, '#e9f77c', .12, .6, .1), ball(.05, '#e9f77c', -.11, .4, .17)]) },
  { // wall
    body: () => mergeGeometries([0, 1, 2, 3, 4, 5].flatMap((a) => { const t = a * Math.PI / 3 + Math.PI / 6, x = Math.sin(t) * .5, z = Math.cos(t) * .5; return [box(.56, .5, .16, a % 2 ? '#9a949c' : '#8d8790', x, .25, z, t), box(.15, .13, .17, '#b5aeb6', x + Math.cos(t) * .18, .56, z - Math.sin(t) * .18, t), box(.15, .13, .17, '#b5aeb6', x - Math.cos(t) * .18, .56, z + Math.sin(t) * .18, t)]; })),
  },
  { tall: .75, // tower
    body: () => mergeGeometries([tube(.36, .44, .22, 8, '#7f7984', 0, .11, 0), tube(.29, .35, .85, 8, '#9d96a0', 0, .62, 0), tube(.4, .3, .16, 8, '#8a5c33', 0, 1.1, 0), ...stoneRing(8, .36, 1.24, .14, .14, '#b5aeb6'), box(.12, .22, .04, '#4a3d36', 0, .3, .37),
      ...[[-.2, -.2], [.2, -.2], [-.2, .2], [.2, .2]].map(([x, z]) => box(.045, .4, .045, '#6b4325', x, 1.36, z)), cone(.42, .36, 8, '#2f6fb3', 0, 1.72, 0)]),
  },
  { tall: .3, // barracks
    body: () => mergeGeometries([box(1, .42, .62, '#9d96a0', 0, .21, 0), roof(1.14, .4, .78, '#2f6fb3', 0, .42, 0), box(.24, .3, .04, '#5b3820', 0, .15, .32), box(.05, .3, .02, '#dce3ec', -.34, .24, .33, 0, .6), box(.05, .3, .02, '#dce3ec', -.34, .24, .335, 0, -.6),
      tube(.12, .12, .04, 6, '#f2c74f', .33, .25, .32).rotateX(0), tube(.015, .015, .7, 4, '#6b4528', .48, .75, .28), box(.22, .14, .015, '#f2c74f', .6, 1.02, .28)]),
  },
  { tall: .15, // house
    body: () => mergeGeometries([box(.66, .36, .52, '#e4cfa4', 0, .18, 0), roof(.82, .38, .68, '#c98a3d', 0, .36, 0), box(.15, .25, .04, '#5b3820', -.12, .125, .265), box(.13, .12, .03, '#ffe08a', .15, .21, .265), box(.12, .34, .12, '#8d8790', .2, .64, -.12)]),
  },
  { tall: .1, light: true, // torch
    body: () => mergeGeometries([tube(.2, .26, .1, 6, '#7f7984', 0, .05, 0), tube(.045, .06, .7, 6, '#6b4325', 0, .42, 0), tube(.13, .07, .12, 6, '#4b525f', 0, .8, 0)]),
    eyes: () => mergeGeometries([paint(new THREE.OctahedronGeometry(.11).scale(1, 1.8, 1).translate(0, .98, 0), '#ffffff')]),
  },
  { // Joan of Arc: plate armour, cropped hair and the white banner she said she loved more than her sword
    size: 1.16, tall: .45, frame: [.5, .19, 0],
    body: () => { const STEEL = '#dfe6ee', HAIR = '#3a2418', WHITE = '#fbf8ef', LILY = '#e2b23c'; const lily = (x, y) => [box(.022, .08, .012, LILY, x, y, -.085), box(.05, .02, .012, LILY, x, y - .012, -.085), box(.018, .05, .012, LILY, x - .024, y + .012, -.085, 0, .5), box(.018, .05, .012, LILY, x + .024, y + .012, -.085, 0, -.5)]; return mergeGeometries([
      box(.29, .3, .2, STEEL, 0, .52, 0), box(.05, .3, .215, '#c3ccd8', 0, .52, 0), box(.3, .045, .22, '#8a94a3', 0, .39, 0), ...[-.1, 0, .1].map((x) => box(.09, .11, .215, STEEL, x, .315, 0)), ball(.085, STEEL, -.19, .65, 0), ball(.085, STEEL, .19, .65, 0), tube(.085, .1, .05, 8, '#c3ccd8', 0, .685, 0),
      ball(.12, skin, 0, .79, 0), ball(.137, HAIR, 0, .825, -.025), box(.05, .13, .13, HAIR, -.115, .77, -.02), box(.05, .13, .13, HAIR, .115, .77, -.02), box(.2, .045, .05, HAIR, 0, .872, .1), box(.03, .025, .02, '#2a2f38', -.045, .795, .112), box(.03, .025, .02, '#2a2f38', .045, .795, .112),
      paint(new THREE.BoxGeometry(.33, .46, .03).rotateX(.18).translate(0, .43, -.16), '#2f55a8'), box(.34, .035, .035, LILY, 0, .645, -.115),
      box(.028, 1.5, .028, '#8a5c33', .25, .85, -.1), cone(.04, .14, 5, STEEL, .25, 1.66, -.1), box(.58, .36, .018, WHITE, -.05, 1.32, -.1), paint(new THREE.ConeGeometry(.18, .24, 3).rotateZ(Math.PI / 2).scale(1, 1, .05).translate(-.45, 1.32, -.1), WHITE), box(.58, .022, .024, LILY, -.05, 1.5, -.1), box(.58, .022, .024, LILY, -.05, 1.14, -.1), ...lily(.12, 1.37), ...lily(-.05, 1.27), ...lily(-.22, 1.37)]); },
    leg: () => leg('#dfe6ee', '#8a94a3'),
    left: () => arm('#dfe6ee', '#aab4c2'),
    right: () => arm('#dfe6ee', '#aab4c2', [box(.045, .025, .6, '#f7fbff', 0, -.28, .36), box(.18, .045, .045, '#e2b23c', 0, -.28, .07)]),
  },
  { // William Glasdale, back from the bottom of the Loire in the armour that drowned him
    ...corpse('#4d5b63', '#8fae9e', 1.35), size: 1.8, tall: .3,
    body: () => { const RUST = '#7d4a33', PLATE = '#56636b', WEED = '#3f7a4c'; return mergeGeometries([paint(new THREE.BoxGeometry(.4, .4, .25).rotateX(.16).translate(0, .5, 0), PLATE), paint(new THREE.BoxGeometry(.3, .44, .27).rotateX(.16).translate(0, .45, .005), '#d5d8cc'), paint(new THREE.BoxGeometry(.075, .44, .28).rotateX(.16).translate(0, .45, .008), '#a8322f'), paint(new THREE.BoxGeometry(.3, .075, .28).rotateX(.16).translate(0, .52, .012), '#a8322f'), box(.42, .06, .28, RUST, 0, .33, -.02),
      ...[-1, 1].flatMap((k) => [ball(.13, PLATE, k * .26, .68, 0), box(.09, .06, .14, RUST, k * .27, .76, 0)]), tube(.1, .13, .08, 8, RUST, 0, .73, .04), ball(.155, PLATE, 0, .85, .06, 1.1), paint(new THREE.ConeGeometry(.12, .2, 6).rotateX(1.75).translate(0, .82, .22), '#6d7a82'), box(.24, .03, .05, '#14191d', 0, .88, .19), cone(.05, .12, 6, PLATE, 0, 1.05, .04),
      ...[[-.16, .62, .15, .3], [.11, .58, .17, -.2], [.2, .74, .08, .4], [-.08, 1.0, .1, -.6], [-.22, .4, .12, .1]].map(([x, y, z, t]) => box(.035, .3, .025, WEED, x, y, z, 0, t)), ...[0, 1, 2, 3].map((i) => paint(new THREE.TorusGeometry(.04, .013, 4, 6).rotateY(i % 2 * 1.4).translate(-.2 + i * .015, .3 - i * .065, .17), '#3a3f45')), paint(new THREE.BoxGeometry(.44, .6, .03).rotateX(.24).translate(0, .4, -.2), '#25404a')]); },
    eyes: () => mergeGeometries([box(.05, .032, .02, '#ffffff', -.055, .88, .215), box(.05, .032, .02, '#ffffff', .055, .88, .215)]),
    shoulders: [[-.29, .66, 0], [.29, .66, 0]], leg: () => leg('#56636b', '#3f4a51'), left: () => arm('#56636b', '#8fae9e', [box(.03, .22, .03, '#3f7a4c', .05, -.2, .04)]),
    right: () => arm('#56636b', '#8fae9e', [box(.045, .045, 1.15, '#4a3a2f', 0, -.3, .3), box(.035, .24, .2, '#c4ccd6', 0, -.24, .78), paint(new THREE.ConeGeometry(.03, .22, 4).rotateX(Math.PI / 2).translate(0, -.3, .98), '#c4ccd6'), box(.07, .09, .1, '#7d4a33', 0, -.4, .78)]),
  },
];

// --- Gaugamela, 331 BC ---
const BRONZE = '#c8923e', LINEN = '#f1ead8', ROYAL = '#2c4f9e', GOLD = '#f2c74f', PURPLE = '#6b2f7d', HORSE = '#8b5a34';
const sunburst = (x, y, z, r = .07) => [paint(new THREE.CylinderGeometry(r, r, .02, 8).rotateX(Math.PI / 2).translate(x, y, z), GOLD), ...[0, 1, 2, 3].map((i) => box(r * 3.1, r * .3, .015, GOLD, x, y, z, 0, 0).translate(-x, -y, 0).rotateZ(i * Math.PI / 4).translate(x, y, 0))];
const pelta = (r, color, x, y, z) => [paint(new THREE.CylinderGeometry(r, r * .96, .045, 12).rotateX(Math.PI / 2).translate(x, y, z), color), ...sunburst(x, y, z + .03, r * .36)];
const phrygian = (color, y = .81) => [ball(.142, color, 0, y, -.012), paint(new THREE.ConeGeometry(.085, .17, 7).rotateX(.55).translate(0, y + .14, .035), color), box(.03, .13, .05, color, -.11, y - .06, .07), box(.03, .13, .05, color, .11, y - .06, .07)];
const skirt = (color, y = .33) => [-.12, -.04, .04, .12].flatMap((x) => [box(.065, .15, .03, color, x, y, .1), box(.065, .15, .03, color, x, y, -.1)]);
const steed = (coat, mane, cloth, trim) => [box(.27, .27, .8, coat, 0, .47, 0), paint(new THREE.BoxGeometry(.17, .42, .2).rotateX(.5).translate(0, .74, .43), coat), paint(new THREE.BoxGeometry(.15, .16, .33).rotateX(.25).translate(0, .93, .6), coat),
  cone(.03, .1, 4, coat, -.05, 1.05, .5), cone(.03, .1, 4, coat, .05, 1.05, .5), paint(new THREE.BoxGeometry(.05, .4, .1).rotateX(.5).translate(0, .82, .32), mane), box(.07, .34, .07, mane, 0, .43, -.44), box(.31, .2, .4, cloth, 0, .53, 0), box(.33, .04, .42, trim, 0, .43, 0)];
const hooves = (coat) => mergeGeometries([-.1, .1].flatMap((x) => [box(.075, .3, .09, coat, x, -.15, 0), box(.08, .07, .1, '#2b211b', x, -.325, .005)]));
const MOUNTED = { hips: [[0, .36, .3], [0, .36, -.3]], shoulders: [[-.2, 1.02, 0], [.2, 1.02, 0]], tall: .4 };
figures.push(
  { // phalangite: small shield, very long spear
    body: () => mergeGeometries([box(.29, .3, .2, LINEN, 0, .5, 0), box(.31, .05, .22, ROYAL, 0, .38, 0), box(.31, .04, .22, GOLD, 0, .64, 0), ...skirt(LINEN), ball(.12, skin, 0, .77, 0), ...phrygian(BRONZE), box(.03, .14, .16, ROYAL, 0, 1.0, -.05)]),
    leg: () => mergeGeometries([box(.09, .14, .1, skin, 0, -.07, 0), box(.1, .14, .11, BRONZE, 0, -.18, 0), box(.11, .07, .16, '#5b3820', 0, -.285, .025)]),
    left: () => arm(LINEN, skin, pelta(.17, '#dfe6ee', -.03, -.16, .1)),
    right: () => arm(LINEN, skin, [box(.028, .028, 1.75, '#8a5c33', 0, -.25, .55), paint(new THREE.ConeGeometry(.045, .2, 5).rotateX(Math.PI / 2).translate(0, -.25, 1.5), '#f3f7fc'), box(.05, .05, .08, BRONZE, 0, -.25, -.34)]),
  },
  { // Companion cavalry
    ...MOUNTED,
    body: () => mergeGeometries([...steed(HORSE, '#3a2418', '#e8dcc0', PURPLE), box(.27, .3, .19, BRONZE, 0, .84, 0), box(.29, .05, .21, PURPLE, 0, .71, 0), paint(new THREE.BoxGeometry(.32, .46, .03).rotateX(.35).translate(0, .8, -.19), PURPLE),
      ball(.12, skin, 0, 1.12, 0), ball(.14, '#dfe3e8', 0, 1.16, -.015), tube(.19, .2, .02, 9, '#dfe3e8', 0, 1.14, -.01), box(.03, .12, .2, GOLD, 0, 1.31, -.03)]),
    leg: () => hooves('#6f4527'),
    left: () => arm(PURPLE, skin), right: () => arm(PURPLE, skin, [box(.03, .03, 1.35, '#8a5c33', 0, -.25, .3), paint(new THREE.ConeGeometry(.05, .2, 5).rotateX(Math.PI / 2).translate(0, -.25, 1.05), '#f3f7fc')]),
  },
  { // Alexander on Bucephalus, the black horse with a white star
    ...MOUNTED, size: 1.18,
    body: () => mergeGeometries([...steed('#26232b', '#121016', '#e3b23c', PURPLE), box(.07, .07, .03, '#ffffff', 0, 1.0, .765), box(.28, .31, .2, '#f7f2e4', 0, .85, 0), box(.3, .05, .22, GOLD, 0, .71, 0), ...sunburst(0, .88, .105, .05),
      paint(new THREE.BoxGeometry(.38, .62, .03).rotateX(.4).translate(0, .78, -.23), PURPLE), box(.32, .05, .23, GOLD, 0, 1.0, 0), ball(.12, skin, 0, 1.13, 0), ball(.142, '#f4f1e6', 0, 1.17, -.018), box(.045, .13, .26, '#c5332f', 0, 1.33, -.04),
      box(.02, .24, .05, '#ffffff', -.14, 1.32, -.02, 0, .3), box(.02, .24, .05, '#ffffff', .14, 1.32, -.02, 0, -.3), box(.03, .1, .06, GOLD, 0, 1.18, .125)]),
    leg: () => hooves('#1d1a21'),
    left: () => arm('#f7f2e4', skin, pelta(.18, ROYAL, -.05, -.18, .08)),
    right: () => arm('#f7f2e4', skin, [box(.14, .035, .05, GOLD, 0, -.27, .07), box(.045, .02, .58, '#f7fbff', 0, -.27, .38)]),
  },
  { // war elephant, dead, with what is left of its rider
    hips: [[0, .5, .3], [0, .5, -.32]], shoulders: [[0, .88, .66], [.17, 1.5, -.02]], tall: .75, size: 1.22,
    body: () => { const HIDE = '#75706f', BONE = '#ddd6c4'; return mergeGeometries([
      paint(jitter(new THREE.IcosahedronGeometry(.46, 1).scale(.8, .82, 1.15), .03).translate(0, .78, -.05), HIDE), ball(.27, HIDE, 0, .98, .48), ball(.12, '#615c5d', 0, 1.17, .44),
      ...[-1, 1].flatMap((k) => [paint(new THREE.CylinderGeometry(.21, .19, .035, 7).rotateZ(Math.PI / 2).rotateY(k * .55).translate(k * .3, .98, .38), '#625d60'), paint(new THREE.ConeGeometry(.045, .42, 5).rotateX(1.95).translate(k * .13, .8, .84), BONE)]),
      ...[.12, -.04, -.2].map((z) => box(.03, .3, .045, BONE, .35, .78, z, 0, .28)), box(.5, .05, .52, PURPLE, 0, 1.13, -.1), box(.52, .03, .1, GOLD, 0, 1.12, -.1), box(.44, .2, .4, '#7a4e2b', 0, 1.24, -.1),
      box(.22, .24, .15, '#8d4a3a', 0, 1.46, -.05), ball(.1, '#a9d477', 0, 1.67, -.02), cone(.1, .15, 6, '#d9a53a', 0, 1.77, -.04)]); },
    eyes: () => mergeGeometries([box(.05, .05, .03, '#ffffff', -.15, 1.04, .69), box(.05, .05, .03, '#ffffff', .15, 1.04, .69), box(.03, .025, .02, '#ffffff', -.04, 1.68, .08), box(.03, .025, .02, '#ffffff', .04, 1.68, .08)]),
    leg: () => mergeGeometries([-.2, .2].flatMap((x) => [tube(.105, .115, .44, 7, '#68635f', x, -.22, 0), box(.2, .04, .05, '#c9c1ae', x, -.45, .09)])),
    left: () => mergeGeometries([0, 1, 2, 3].map((i) => tube(.075 - i * .013, .09 - i * .013, .2, 6, i % 2 ? '#6b6667' : '#75706f', 0, -.08 - i * .17, 0))),
    right: () => arm('#8d4a3a', '#a9d477', [box(.025, .025, .9, '#8a5c33', 0, -.25, .2)]),
  },
  { // Darius III, risen, in his chariot
    hips: [[0, .36, .62], [0, .36, .16]], shoulders: [[-.21, 1.03, -.42], [.21, 1.03, -.42]], tall: .55, size: 1.3,
    body: () => { const BONE = '#cfc7b2', ROBE = '#5a2468'; const wheel = (x) => [paint(new THREE.TorusGeometry(.25, .035, 5, 12).rotateY(Math.PI / 2).translate(x, .27, -.42), '#b98a2e'), ...[0, 1, 2].map((i) => paint(new THREE.BoxGeometry(.03, .48, .03).rotateX(i * Math.PI / 3).translate(x, .27, -.42), '#7a4e2b')), paint(new THREE.ConeGeometry(.05, .3, 4).rotateZ(x > 0 ? -Math.PI / 2 : Math.PI / 2).translate(x * 1.4, .27, -.42), '#dfe6ee')]; return mergeGeometries([
      box(.24, .25, .66, '#4b4654', 0, .48, .4), paint(new THREE.BoxGeometry(.15, .38, .17).rotateX(.5).translate(0, .72, .72), '#4b4654'), paint(new THREE.BoxGeometry(.13, .14, .3).rotateX(.25).translate(0, .88, .87), BONE), box(.26, .06, .5, '#b98a2e', 0, .6, .42), ...[.2, .32, .44].map((z) => box(.25, .16, .025, BONE, 0, .46, z)),
      box(.04, .04, .5, '#7a4e2b', 0, .42, -.05), ...wheel(-.33), ...wheel(.33), box(.56, .06, .5, '#7a4e2b', 0, .38, -.42), box(.58, .32, .05, '#b98a2e', 0, .56, -.18), box(.05, .26, .44, '#8a2f3a', -.28, .53, -.4), box(.05, .26, .44, '#8a2f3a', .28, .53, -.4), ...sunburst(0, .57, -.15, .07),
      paint(new THREE.CylinderGeometry(.13, .2, .5, 8).translate(0, .66, -.42), ROBE), box(.32, .3, .2, ROBE, 0, .97, -.42), box(.34, .05, .22, GOLD, 0, .84, -.42), box(.06, .3, .21, GOLD, 0, .97, -.415), ball(.13, '#b9c9a0', 0, 1.23, -.4), box(.13, .13, .07, '#2a2226', 0, 1.13, -.3),
      tube(.15, .125, .26, 8, '#e2b545', 0, 1.43, -.42), tube(.13, .13, .04, 8, '#8a2f3a', 0, 1.33, -.42), paint(new THREE.BoxGeometry(.42, .6, .03).rotateX(.18).translate(0, .85, -.57), '#3a1846')]); },
    eyes: () => mergeGeometries([box(.045, .04, .02, '#ffffff', -.05, 1.25, -.275), box(.045, .04, .02, '#ffffff', .05, 1.25, -.275), box(.03, .03, .02, '#ffffff', -.07, .92, .98), box(.03, .03, .02, '#ffffff', .07, .92, .98)]),
    leg: () => mergeGeometries([-.09, .09].map((x) => box(.065, .35, .08, '#cfc7b2', x, -.175, 0))),
    left: () => arm('#5a2468', '#b9c9a0'), right: () => arm('#5a2468', '#b9c9a0', [box(.03, .03, 1.1, '#b98a2e', 0, -.25, .2), paint(new THREE.OctahedronGeometry(.075).translate(0, -.25, .78), '#ffdf7a')]),
  },
);
const persian = (coat, trim, flesh, size = 1) => ({
  ...corpse(coat, flesh, size),
  body: () => mergeGeometries([paint(new THREE.BoxGeometry(.29 * size, .38, .18 * size).rotateX(.2).translate(0, .46, .02), coat), box(.3 * size, .05, .2 * size, trim, 0, .36, .0), box(.05, .3, .02, trim, 0, .5, .13 * size + .02), box(.09, .1, .02, flesh, .08, .54, .13 * size + .025),
    ball(.13, flesh, 0, .75, .1), box(.13, .08, .06, '#2a2226', 0, .665, .18), paint(new THREE.ConeGeometry(.145, .2, 7).rotateX(-.35).translate(0, .89, .05), trim), box(.05, .16, .05, trim, -.125, .73, .06), box(.05, .16, .05, trim, .125, .73, .06)]),
});
const wicker = [box(.3, .46, .035, '#b08a4c', -.02, -.2, .1), box(.31, .05, .045, '#6b4325', -.02, -.08, .1), box(.31, .05, .045, '#6b4325', -.02, -.32, .1)];
const stripes = (w, y, z, color) => [-.36, 0, .36].map((k) => box(w * .09, .02, z, color, k * w, y, 0));
const tent = (w, h, d, cloth, trim) => [roof(w, h, d, cloth, 0, .1, 0), box(w, .1, d * .98, cloth, 0, .05, 0), box(w * 1.02, .035, d * 1.01, trim, 0, .115, 0), box(.02, h + .3, .02, '#6b4528', 0, (h + .3) / 2, d / 2 + .01), paint(new THREE.ConeGeometry(w * .17, h * .75, 3).rotateY(Math.PI / 6).scale(1, 1, .1).translate(0, h * .4, d / 2 + .01), '#3a2a2a')];
/// Same rules, other clothes: how the shared kinds look in each battle, by KIND.
export const skins = { 1: {
  0: { ...figures[0], body: () => mergeGeometries([box(.29, .32, .19, '#d9c9a4', 0, .48, 0), box(.31, .05, .21, '#7a4e2b', 0, .37, 0), ...skirt('#d9c9a4'), tube(.06, .06, .28, 6, '#c9a26b', 0, .6, -.15), ball(.125, skin, 0, .77, 0), box(.19, .1, .08, '#4a2f1c', 0, .71, .09), cone(.21, .15, 9, '#c9a45c', 0, .9, 0)]), leg: () => mergeGeometries([box(.09, .22, .1, skin, 0, -.11, 0), box(.11, .07, .16, '#5b3820', 0, -.285, .025)]), left: () => arm('#d9c9a4', skin) },
  3: { ...figures[3], body: () => mergeGeometries([box(.27, .33, .18, '#b5533a', 0, .48, 0), box(.29, .05, .2, '#5b3820', 0, .37, 0), ...skirt('#b5533a'), ball(.12, skin, 0, .77, 0), ball(.13, '#3a2418', 0, .8, -.025), box(.25, .035, .25, LINEN, 0, .835, 0), tube(.05, .045, .3, 6, '#7a4e2b', .07, .55, -.15), box(.02, .1, .02, LINEN, .05, .74, -.15), box(.02, .1, .02, '#2c4f9e', .09, .73, -.15)]), leg: () => mergeGeometries([box(.09, .22, .1, skin, 0, -.11, 0), box(.11, .07, .16, '#5b3820', 0, -.285, .025)]),
    left: () => arm('#b5533a', skin, [paint(new THREE.TorusGeometry(.27, .018, 4, 10, Math.PI).rotateZ(-Math.PI / 2).rotateY(-Math.PI / 2).translate(0, -.27, .05), '#a8713c'), box(.008, .54, .008, '#f0e6d2', 0, -.27, .05)]), right: () => arm('#b5533a', skin) },
  5: { ...figures[5], body: () => mergeGeometries([paint(new THREE.ConeGeometry(.24, .6, 8).translate(0, .39, 0), '#f6f1e4'), box(.25, .2, .18, '#f6f1e4', 0, .57, 0), paint(new THREE.BoxGeometry(.1, .52, .22).rotateZ(.5).translate(0, .5, 0), ROYAL), ball(.12, skin, 0, .77, 0), ball(.13, '#c9c3b8', 0, .8, -.03), box(.15, .13, .07, '#c9c3b8', 0, .69, .09)]) },
  2: { ...persian('#9a6a2c', '#5a2468', '#a9d477'), left: () => arm('#9a6a2c', '#a9d477', wicker), right: () => arm('#9a6a2c', '#a9d477', [box(.03, .03, .85, '#6b4325', 0, -.3, .15), paint(new THREE.ConeGeometry(.04, .14, 5).rotateX(Math.PI / 2).translate(0, -.3, .64), '#c9c1ae')]) },
  6: { ...persian('#a8352c', '#d9a53a', '#c3d67a', .8), size: .9 },
  8: { ...persian('#2f6f78', '#d9a53a', '#cfe05a', .9), arrows: true, left: () => arm('#2f6f78', '#cfe05a', [paint(new THREE.TorusGeometry(.27, .02, 4, 10, Math.PI).rotateY(Math.PI / 2).rotateX(Math.PI / 2).translate(0, -.3, 0), '#6b4325')]) },
  9: { body: () => mergeGeometries([0, 1, 2, 3, 4, 5].flatMap((a) => [-.32, -.11, .11, .32].flatMap((k, i) => { const t = a * Math.PI / 3 + Math.PI / 6, x = Math.sin(t) * .52 + Math.cos(t) * k * .8, z = Math.cos(t) * .52 - Math.sin(t) * k * .8, h = .5 + (i % 2) * .07; return [tube(.06, .065, h, 5, i % 2 ? '#8a5c33' : '#7a4e2b', x, h / 2, z), cone(.062, .14, 5, '#d6b27c', x, h + .07, z)]; }).concat([box(.6, .05, .05, '#5b3820', Math.sin(a * Math.PI / 3 + Math.PI / 6) * .46, .32, Math.cos(a * Math.PI / 3 + Math.PI / 6) * .46, a * Math.PI / 3 + Math.PI / 6)]))) },
  10: { tall: .75, body: () => mergeGeometries([...[[-.28, -.28], [.28, -.28], [-.28, .28], [.28, .28]].map(([x, z]) => box(.08, 1.1, .08, '#6b4325', x, .55, z)), ...[.12, .42, .72].map((y, i) => box(.6 - i * .02, .24, .6 - i * .02, i % 2 ? '#9a6a3c' : '#8a5c33', 0, y + .04, 0)), box(.76, .07, .76, '#7a4e2b', 0, 1.08, 0),
      ...[[-.34, 0, .06, .7], [.34, 0, .06, .7]].map(([x, z, w, d]) => box(w, .2, d, '#9a6a3c', x, 1.2, z)), box(.7, .2, .06, '#9a6a3c', 0, 1.2, -.34), box(.3, .3, .02, ROYAL, 0, .78, .31), ...sunburst(0, .78, .33, .06), box(.09, .09, .62, '#6b4325', 0, 1.36, .08), box(.09, .3, .09, '#6b4325', 0, 1.24, 0), box(.6, .05, .05, BRONZE, 0, 1.4, .26), box(.025, .025, .6, '#f0e6d2', 0, 1.43, .16)]) },
  11: { tall: .3, body: () => mergeGeometries([box(1.02, .4, .06, '#8a5c33', 0, .2, -.3), box(.06, .4, .6, '#9a6a3c', -.5, .2, 0), box(.06, .4, .6, '#9a6a3c', .5, .2, 0), ...[-.17, .17].map((x) => box(.05, .4, .55, '#7a4e2b', x, .2, 0)), box(1.02, .05, .05, '#6b4325', 0, .28, .3), roof(1.2, .32, .8, '#d8b566', 0, .4, 0), box(.9, .12, .16, '#d5a63a', 0, .08, .12), box(.09, .26, .1, HORSE, -.33, .38, .32), paint(new THREE.BoxGeometry(.1, .1, .22).rotateX(.4).translate(-.33, .47, .4), HORSE), tube(.015, .015, .8, 4, '#6b4528', .52, .7, .3), box(.24, .16, .015, PURPLE, .64, 1, .3)]) },
  12: { tall: .15, body: () => mergeGeometries([...tent(.8, .56, .74, LINEN, ROYAL), ...stripes(.5, .24, .74, ROYAL).map((g) => g.translate(0, -.12, 0))]) },
} };

export const temple = () => { const M = '#f4efe3', p = [box(1.62, .08, 1.3, '#d9d0bd', 0, .1, 0), box(1.48, .08, 1.16, '#e7dfce', 0, .18, 0), box(1.34, .08, 1.02, M, 0, .26, 0), box(.84, .66, .56, '#e9dcc0', 0, .62, -.04)];
  for (const z of [-.41, .41]) for (const x of [-.56, -.28, 0, .28, .56]) p.push(tube(.045, .055, .62, 8, M, x, .61, z), box(.14, .045, .14, GOLD, x, .94, z));
  for (const x of [-.56, .56]) p.push(tube(.045, .055, .62, 8, M, x, .61, 0), box(.14, .045, .14, GOLD, x, .94, 0));
  p.push(box(1.32, .09, 1, ROYAL, 0, 1.005, 0), box(1.35, .03, 1.03, GOLD, 0, 1.06, 0), roof(1.42, .36, 1.08, '#3a63b4', 0, 1.075, 0), ...sunburst(0, 1.2, .56, .06), cone(.06, .16, 5, GOLD, 0, 1.5, .5), cone(.06, .16, 5, GOLD, 0, 1.5, -.5), tube(.014, .014, 1.2, 4, '#6b4528', .7, 1.6, -.5), tube(.03, .04, 1.1, 5, M, .7, .6, -.5));
  return mergeGeometries(p); };
export const templeLight = () => mergeGeometries([box(.24, .42, .03, '#ffffff', 0, .53, .245), box(.1, .2, .03, '#ffffff', -.28, .66, .245), box(.1, .2, .03, '#ffffff', .28, .66, .245)]);
export const cypress = () => mergeGeometries([tube(.035, .05, .2, 5, '#6b4528', 0, .1, 0), paint(jitter(new THREE.ConeGeometry(.17, 1.25, 7, 3), .03).translate(0, .76, 0), '#3f6b3c', (c, y) => c.multiplyScalar(.75 + y * .35))]);
export const olive = () => mergeGeometries([tube(.04, .08, .36, 5, '#85694a', 0, .18, 0), paint(jitter(new THREE.IcosahedronGeometry(.3, 1).scale(1.1, .75, 1.1), .07).translate(0, .54, 0), '#8d9f63', (c, y) => c.multiplyScalar(.7 + y * .55)), paint(jitter(new THREE.IcosahedronGeometry(.17, 1), .05).translate(.2, .44, .1), '#7e9158')]);
export const persianTent = () => mergeGeometries([...tent(.72, .46, .6, '#8a5a6a', '#b98a2e')]);
export const brokenWheel = () => mergeGeometries([paint(new THREE.TorusGeometry(.24, .03, 5, 11, 4.6).rotateX(1.25).translate(0, .1, 0), '#7a5a3a'), ...[0, 1].map((i) => box(.44, .025, .03, '#6b4a2e', 0, .1, 0, i * 1.2)), box(.03, .03, .7, '#6b4a2e', .25, .05, .1, .6)]);

// --- People apart: small things worn over the shared bodies, chosen for each soldier. Height 0 is the chin. ---
const beard = (color, long) => () => mergeGeometries([box(.17, .09 + long, .07, color, 0, -.02 - long / 2, .1), box(.05, .08, .12, color, -.1, .03, .05), box(.05, .08, .12, color, .1, .03, .05)]);
const scarf = (color) => () => mergeGeometries([tube(.13, .155, .07, 8, color, 0, -.1, 0), box(.07, .2, .03, color, .09, -.2, -.13, 0, .2)]);
export const extras = { beards: [beard('#3a2418', 0), beard('#8a4a22', .06), beard('#b9b2a6', .1), beard('#c79a55', .02)], scarves: [scarf('#c5332f'), scarf('#3aa58a'), scarf('#e0a32e'), scarf('#7a4aa0')] };
/// A soldier's grave: a stone, the shield against it, and a lamp that burns at night.
export const tomb = () => mergeGeometries([box(.4, .06, .26, '#9a8f7e', 0, .03, .06), box(.26, .46, .07, '#d8d0bf', 0, .27, 0), roof(.32, .1, .1, '#c4bba8', 0, .5, 0), box(.16, .02, .01, '#8f8676', 0, .38, .04), box(.13, .02, .01, '#8f8676', 0, .33, .04),
  paint(new THREE.CylinderGeometry(.12, .12, .03, 10).rotateX(Math.PI / 2 - .3).translate(.13, .15, .09), '#b98a2e'), tube(.035, .025, .04, 6, '#7a4e2b', -.11, .08, .12)]);
export const tombLight = () => paint(new THREE.OctahedronGeometry(.028).scale(1, 1.7, 1).translate(-.11, .14, .12), '#ffffff');

// --- Life around the camp. Everyone faces +z and is about as big as they should be beside a soldier. ---
export const goat = () => mergeGeometries([box(.17, .17, .34, '#efe7d6', 0, .27, 0), box(.1, .12, .15, '#d9cdb6', 0, .4, .22), box(.03, .1, .03, '#6d6252', -.03, .5, .19), box(.03, .1, .03, '#6d6252', .03, .5, .19), box(.05, .07, .04, '#efe7d6', 0, .33, -.19), ...[[-.06, .12], [.06, .12], [-.06, -.12], [.06, -.12]].map(([x, z]) => box(.04, .2, .04, '#6d5b42', x, .1, z))]);
export const hen = () => mergeGeometries([ball(.085, '#c9743a', 0, .12, 0), cone(.05, .12, 5, '#8f4a22', 0, .19, -.08), ball(.045, '#d98a4a', 0, .22, .07), box(.02, .04, .03, '#d8372c', 0, .27, .07), box(.02, .02, .04, '#f2c74f', 0, .215, .12), box(.015, .07, .015, '#e0a32e', -.03, .035, 0), box(.015, .07, .015, '#e0a32e', .03, .035, 0)]);
export const dog = () => mergeGeometries([box(.11, .12, .3, '#8a6038', 0, .22, 0), box(.1, .11, .13, '#7a5230', 0, .33, .19), box(.05, .05, .08, '#4a2f1c', 0, .305, .28), box(.03, .06, .02, '#4a2f1c', -.04, .4, .16), box(.03, .06, .02, '#4a2f1c', .04, .4, .16), box(.03, .14, .03, '#7a5230', 0, .32, -.16), ...[[-.04, .1], [.04, .1], [-.04, -.1], [.04, -.1]].map(([x, z]) => box(.03, .17, .03, '#7a5230', x, .085, z))]);
const settler = (robe, hair, extra) => () => mergeGeometries([paint(new THREE.ConeGeometry(.2, .6, 7).translate(0, .3, 0), robe), box(.22, .16, .15, robe, 0, .5, 0), ball(.11, skin, 0, .69, 0), ball(.12, hair, 0, .72, -.03), ...extra]);
export const folk = [settler('#b5533a', '#3a2418', [tube(.06, .08, .22, 7, '#a8683a', .17, .5, .08), tube(.035, .05, .07, 7, '#a8683a', .17, .64, .08)]), settler('#5f7f9a', '#c9c3b8', [box(.02, .8, .02, '#8a5c33', -.18, .4, .08)]), settler('#d9c08a', '#5a3420', [box(.26, .1, .18, '#8a5c33', 0, .43, .15), ball(.045, '#d8b566', -.05, .5, .15), ball(.045, '#d8b566', .05, .5, .16)])];
export const campfire = () => mergeGeometries([...stoneRing(7, .2, .04, .1, .08, '#8f8a8c'), ...[0, 1.05, 2.1].map((a) => box(.36, .05, .05, '#5b3820', 0, .06, 0, a)), ...[-.24, .24].map((x) => box(.025, .4, .025, '#6b4528', x, .2, 0)), box(.52, .02, .02, '#6b4528', 0, .4, 0), tube(.07, .055, .08, 7, '#3b3f46', 0, .32, 0)]);
export const campflame = () => mergeGeometries([paint(new THREE.OctahedronGeometry(.08).scale(1, 1.7, 1).translate(0, .15, 0), '#ffffff'), paint(new THREE.OctahedronGeometry(.05).scale(1, 1.6, 1).translate(.07, .11, .03), '#ffffff')]);
export const jars = () => mergeGeometries([[0, 0, 1], [.16, .06, .8], [.03, .17, .7]].flatMap(([x, z, s]) => [tube(.09 * s, .04 * s, .2 * s, 7, '#b0683a', x, .1 * s, z), tube(.03 * s, .09 * s, .07 * s, 7, '#b0683a', x, .23 * s, z), tube(.045 * s, .035 * s, .04 * s, 7, '#8f5230', x, .28 * s, z)]));
export const rack = () => mergeGeometries([box(.03, .5, .03, '#6b4528', -.22, .25, 0), box(.03, .5, .03, '#6b4528', .22, .25, 0), box(.5, .03, .03, '#6b4528', 0, .42, 0), ...[-.12, 0, .12].map((x) => box(.02, .8, .02, '#8a5c33', x, .4, .04)), ...[-.12, 0, .12].map((x) => cone(.025, .1, 4, '#f3f7fc', x, .84, .04)), ...pelta(.12, ROYAL, .02, .2, .08)]);
export const smallTent = () => mergeGeometries(tent(.66, .48, .62, LINEN, ROYAL));
export const statue = () => mergeGeometries([box(.4, .2, .4, '#e7dfce', 0, .1, 0), box(.32, .06, .32, '#f4efe3', 0, .23, 0), box(.17, .3, .12, GOLD, 0, .55, 0), box(.07, .22, .08, GOLD, -.05, .35, 0), box(.07, .22, .08, GOLD, .05, .35, 0), ball(.075, GOLD, 0, .78, 0), box(.05, .28, .05, GOLD, .13, .78, 0, 0, -.35), box(.05, .22, .05, GOLD, -.12, .55, 0, 0, -.3), cone(.03, .1, 4, GOLD, 0, .9, 0)]);
/// A bird from far below: two wings that fold with the height of the model.
export const bird = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, .16, 0, 0, -.12, .42, .1, -.04, 0, 0, .16, -.42, .1, -.04, 0, 0, -.12]), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(12), 2)); return paint(g, '#2b2a33'); };

// --- Alesia, 52 BC ---
const RED = '#a8252b', IRON = '#aeb6c0', TUNIC = '#b5473a', LEATHER = '#8a5a34', HIDE_TENT = '#b98f62', BLOND = '#c98f3c';
const scutum = (x, y, z, s = 1) => [paint(new THREE.CylinderGeometry(.3 * s, .3 * s, .52 * s, 7, 1, true, -.62, 1.24).translate(x, y, z - .22 * s), RED), paint(new THREE.CylinderGeometry(.27 * s, .27 * s, .52 * s, 7, 1, false, -.62, 1.24).translate(x, y, z - .215 * s), '#7c191f'),
  ball(.05 * s, GOLD, x, y, z + .09 * s), box(.03 * s, .4 * s, .02, GOLD, x, y, z + .085 * s), box(.24 * s, .03 * s, .02, GOLD, x, y, z + .075 * s)];
const galea = (y, crest) => [ball(.12, skin, 0, y, 0), ball(.142, IRON, 0, y + .045, -.015), box(.2, .025, .07, '#c8923e', 0, y + .06, .11), box(.045, .11, .07, IRON, -.115, y - .04, .05), box(.045, .11, .07, IRON, .115, y - .04, .05), box(.2, .03, .08, IRON, 0, y - .03, -.13), ...(crest ? [box(.05, .13, .26, crest, 0, y + .22, -.02)] : [ball(.03, '#c8923e', 0, y + .19, -.015)])];
const sandal = (shin) => mergeGeometries([box(.09, .2, .1, skin, 0, -.1, 0), ...(shin ? [box(.1, .13, .11, shin, 0, -.17, .005)] : []), box(.11, .07, .16, '#5b3820', 0, -.285, .025)]);
const wheelX = (r, x, y, z) => [paint(new THREE.TorusGeometry(r, r * .16, 5, 11).rotateY(Math.PI / 2).translate(x, y, z), '#6b4325'), ...[0, 1, 2].map((i) => paint(new THREE.BoxGeometry(.03, r * 1.9, .035).rotateX(i * Math.PI / 3).translate(x, y, z), '#8a5c33'))];
figures.push(
  { // legionary: mail over a red tunic, tall curved shield, short sword
    body: () => mergeGeometries([box(.3, .28, .2, IRON, 0, .5, 0), box(.33, .07, .23, IRON, 0, .62, 0), box(.32, .05, .22, '#5b3820', 0, .37, 0), ...skirt(TUNIC, .3), box(.05, .17, .02, '#c8923e', 0, .29, .115), ...galea(.77), box(.14, .05, .13, RED, 0, .665, .03)]),
    leg: () => sandal(), left: () => arm(TUNIC, skin, scutum(.02, -.17, .16)),
    right: () => arm(TUNIC, skin, [box(.12, .035, .05, GOLD, 0, -.27, .07), box(.05, .02, .36, '#f3f7fc', 0, -.27, .27)]),
  },
  { // ballista with its gunner; the wheels stand in for legs
    tall: .1, hips: [[-.27, .2, .18], [.27, .2, .18]], shoulders: [[-.17, .6, -.42], [.17, .6, -.42]],
    body: () => mergeGeometries([box(.4, .06, .07, '#6b4325', 0, .2, .18), box(.1, .4, .1, '#7a4e2b', 0, .38, .18), paint(new THREE.BoxGeometry(.11, .08, .86).rotateX(-.09).translate(0, .6, .08), '#8a5c33'), box(.62, .07, .09, '#6b4325', 0, .56, .4), box(.62, .07, .09, '#6b4325', 0, .8, .4),
      ...[-.27, .27].flatMap((x) => [tube(.055, .055, .24, 7, '#d8c49a', x, .68, .4), box(.06, .24, .1, '#c8923e', x * 1.13, .68, .4)]), ...[-1, 1].map((k) => box(.36, .04, .04, '#5b3820', k * .4, .68, .3, k * .5)), ...[-1, 1].map((k) => box(.6, .012, .012, '#f0e6d2', k * .27, .68, .05, k * -.42)),
      paint(new THREE.CylinderGeometry(.018, .018, .7, 5).rotateX(Math.PI / 2 - .09).translate(0, .68, .24), '#d9b98a'), paint(new THREE.ConeGeometry(.04, .13, 5).rotateX(Math.PI / 2 - .09).translate(0, .715, .64), '#eef3f8'), box(.34, .035, .035, '#6b4325', 0, .58, -.32),
      ...[-.07, .07].map((x) => box(.09, .3, .1, skin, x, .15, -.46)), box(.27, .32, .18, TUNIC, 0, .46, -.46), box(.29, .05, .2, '#5b3820', 0, .36, -.46), ...[ball(.12, skin, 0, .76, -.46), ball(.13, '#4a2f1c', 0, .79, -.48)]]),
    leg: () => mergeGeometries(wheelX(.2, 0, 0, 0)),
    left: () => arm(TUNIC, skin), right: () => arm(TUNIC, skin),
  },
  { // Caesar: laurel wreath and the red cloak his soldiers knew from afar
    size: 1.17, tall: .12,
    body: () => mergeGeometries([box(.31, .32, .21, '#d9a53a', 0, .5, 0), box(.12, .09, .02, '#f7e3a0', -.075, .56, .11), box(.12, .09, .02, '#f7e3a0', .075, .56, .11), box(.33, .05, .23, RED, 0, .37, 0), box(.33, .05, .22, GOLD, 0, .65, 0), ...skirt('#f4efe3', .3), ball(.12, skin, 0, .77, 0), ball(.127, '#8b8378', 0, .8, -.03),
      ...Array.from({ length: 11 }, (_, i) => { const a = .5 + i * .53; return box(.075, .045, .03, i % 2 ? '#6f9a3f' : '#87b04c', Math.sin(a) * .135, .84, Math.cos(a) * .135 - .015, a, .5); }),
      paint(new THREE.BoxGeometry(.42, .68, .035).rotateX(.24).translate(0, .37, -.2), '#c2272d'), box(.38, .09, .2, '#c2272d', 0, .665, -.05), ball(.035, GOLD, -.13, .67, .075), box(.2, .34, .03, '#a01f26', -.12, .47, .115, 0, .5)]),
    leg: () => sandal(GOLD), left: () => arm(TUNIC, skin, [box(.05, .05, .24, '#f4efe3', 0, -.29, .06), box(.055, .055, .03, GOLD, 0, -.29, .18)]),
    right: () => arm(TUNIC, skin, [box(.13, .035, .05, GOLD, 0, -.27, .07), box(.05, .02, .46, '#f7fbff', 0, -.27, .32)]),
  },
  { // Vercingetorix, risen, on the horse he rode out on
    ...MOUNTED, size: 1.42, tall: .5,
    body: () => { const BONE = '#d2cab6', F = '#b9c9a0'; return mergeGeometries([...steed('#5a5862', '#2a2731', '#3f6b4a', GOLD), ...[-.24, -.1, .04].map((z) => box(.285, .13, .03, BONE, 0, .4, z)), paint(new THREE.BoxGeometry(.155, .1, .22).rotateX(.25).translate(0, .9, .68), BONE),
      box(.3, .33, .21, '#6d4a2c', 0, .84, 0), ...[-.09, 0, .09].map((x) => box(.025, .33, .215, '#c98f3c', x, .84, 0)), ...[.76, .88].map((y) => box(.305, .025, .215, '#3f6b4a', 0, y, 0)), tube(.12, .135, .05, 9, GOLD, 0, 1.01, 0), ball(.13, F, 0, 1.14, .01), box(.22, .22, .12, '#7a4a20', 0, 1.06, -.1), ...[-.07, .07].map((x) => box(.035, .17, .04, '#8a5524', x, 1.02, .12)), box(.17, .035, .045, '#8a5524', 0, 1.09, .125),
      ball(.142, '#b98a2e', 0, 1.19, -.015), tube(.15, .155, .03, 9, GOLD, 0, 1.17, -.01), cone(.05, .1, 6, GOLD, 0, 1.35, -.015), ...[-1, 1].flatMap((k) => [0, 1, 2].map((i) => box(.035, .22 - i * .05, .07, '#e9e2d0', k * (.16 + i * .025), 1.32 - i * .03, -.03 - i * .065, 0, -k * .3))),
      paint(new THREE.BoxGeometry(.42, .66, .035).rotateX(.35).translate(0, .78, -.24), '#2f5238'), ...[-.12, .12].map((x) => paint(new THREE.BoxGeometry(.03, .665, .04).rotateX(.35).translate(x, .78, -.24), '#c98f3c'))]); },
    eyes: () => mergeGeometries([box(.045, .04, .02, '#ffffff', -.05, 1.15, .135), box(.045, .04, .02, '#ffffff', .05, 1.15, .135), box(.03, .03, .02, '#ffffff', -.075, .98, .68), box(.03, .03, .02, '#ffffff', .075, .98, .68)]),
    leg: () => hooves('#4b4954'), left: () => arm('#6d4a2c', '#b9c9a0', [paint(new THREE.CylinderGeometry(.2, .2, .04, 9).scale(.72, 1, 1.35).rotateX(Math.PI / 2).translate(-.05, -.18, .09), '#3f6b4a'), box(.04, .5, .03, GOLD, -.05, -.18, .12), ball(.055, GOLD, -.05, -.18, .12)]),
    right: () => arm('#6d4a2c', '#b9c9a0', [box(.16, .04, .05, GOLD, 0, -.27, .07), box(.06, .02, .86, '#dfe9ff', 0, -.27, .53)]),
  },
);
// The dead Gauls: checked trousers, long hair and moustaches.
const gaul = (coat, check, flesh, size = 1, hair = BLOND) => ({
  ...corpse(coat, flesh, size),
  body: () => mergeGeometries([paint(new THREE.BoxGeometry(.29 * size, .34, .18 * size).rotateX(.2).translate(0, .48, .02), coat), ...[-.08, .08].map((x) => box(.03, .32, .02, check, x * size, .49, .1 * size + .035)), box(.3 * size, .02, .2 * size, check, 0, .52, .03), box(.3 * size, .06, .2 * size, '#5b3820', 0, .335, 0), box(.1, .1, .02, flesh, .05, .57, .1 * size + .04),
    ball(.13, flesh, 0, .75, .1), ball(.135, hair, 0, .8, .06), box(.24, .24, .08, hair, 0, .68, -.02), box(.17, .035, .04, hair, 0, .7, .21), ...[-.08, .08].map((x) => box(.035, .11, .035, hair, x, .655, .205))]),
  leg: () => mergeGeometries([box(.11, .24, .12, check, 0, -.12, 0), box(.113, .035, .123, coat, 0, -.08, 0), box(.113, .035, .123, coat, 0, -.17, 0), box(.1, .1, .16, flesh, 0, -.27, .025)]),
});
const longShield = (color) => [paint(new THREE.CylinderGeometry(.17, .17, .035, 9).scale(.8, 1, 1.5).rotateX(Math.PI / 2).translate(-.02, -.22, .11), color), box(.035, .46, .03, '#6b4325', -.02, -.22, .135), ball(.05, IRON, -.02, -.22, .14)];
skins[2] = {
  0: { ...figures[0], body: () => mergeGeometries([box(.29, .32, .19, '#c08a55', 0, .48, 0), box(.31, .05, .21, '#5b3820', 0, .37, 0), ...skirt('#c08a55'), box(.2, .24, .12, LEATHER, 0, .52, -.16), ball(.125, skin, 0, .77, 0), ball(.13, '#4a2f1c', 0, .8, -.02), box(.27, .035, .27, RED, 0, .835, 0)]), leg: () => sandal(), left: () => arm('#c08a55', skin) },
  3: skins[1][3], 5: skins[1][5],
  2: { ...gaul('#6f7f4a', '#c2a24a', '#a9d477'), left: () => arm('#6f7f4a', '#a9d477', longShield('#4d6b8a')), right: () => arm('#6f7f4a', '#a9d477', [box(.03, .03, .85, '#6b4325', 0, -.3, .15), paint(new THREE.ConeGeometry(.045, .18, 5).rotateX(Math.PI / 2).translate(0, -.3, .66), '#c9c1ae')]) },
  6: { ...gaul('#a9d08a', '#4d6b8a', '#a9d08a', .78, '#a8552a'), size: .9 },
  7: { ...gaul('#7a4a34', '#c98f3c', '#93b56b', 1.5, '#8a4a22'), size: 1.4, body: () => mergeGeometries([gaul('#7a4a34', '#c98f3c', '#93b56b', 1.5, '#8a4a22').body(), tube(.12, .14, .05, 8, GOLD, 0, .645, .06), ball(.145, '#8f8f98', 0, .83, .06), ...[-1, 1].map((k) => cone(.04, .24, 5, '#e9e2d0', k * .16, .98, .05))]), right: () => arm('#93b56b', '#93b56b', [box(.045, .045, .72, '#6b4325', 0, -.32, .22), box(.03, .3, .2, '#c4ccd6', 0, -.24, .5)]) },
  8: { ...gaul('#4d6b8a', '#c2a24a', '#cfe05a', .9, '#6b4a2a'), arrows: true, left: () => arm('#4d6b8a', '#cfe05a', [paint(new THREE.TorusGeometry(.27, .02, 4, 10, Math.PI).rotateY(Math.PI / 2).rotateX(Math.PI / 2).translate(0, -.3, 0), '#6b4325')]) },
  // Palisade over a bank, with sharpened stakes pointing out all around.
  9: { body: () => mergeGeometries([tube(.5, .64, .16, 6, '#8f6f45', 0, .08, 0), ...[0, 1, 2, 3, 4, 5].flatMap((a) => { const t = a * Math.PI / 3 + Math.PI / 6, s = Math.sin(t), c = Math.cos(t); return [...[-.2, 0, .2].flatMap((k, i) => { const x = s * .42 + c * k, z = c * .42 - s * k, h = .46 + (i % 2) * .06; return [tube(.055, .06, h, 5, i % 2 ? '#8a5c33' : '#7a4e2b', x, .14 + h / 2, z), cone(.058, .13, 5, '#d6b27c', x, .14 + h + .06, z)]; }),
    ...[-.17, .17].map((k) => paint(new THREE.ConeGeometry(.03, .46, 5).rotateX(1.05).translate(0, 0, .1).rotateY(t).translate(s * .56 + c * k, .24, c * .56 - s * k), '#d6b27c'))]; })]) },
  10: { tall: .75, body: () => mergeGeometries([...[[-.27, -.27], [.27, -.27], [-.27, .27], [.27, .27]].map(([x, z]) => box(.07, 1.75, .07, '#6b4325', x, .87, z)), ...[.35, .78, 1.2].map((y) => box(.68, .05, .68, '#7a4e2b', 0, y, 0)), ...[0, 1, 2, 3].flatMap((i) => { const a = i * Math.PI / 2; return [.17, .58].map((y) => paint(new THREE.BoxGeometry(.03, .62, .03).rotateZ(.8 * (y > .3 ? 1 : -1)).translate(0, y + .02, .28).rotateY(a), '#8a5c33')).concat([paint(new THREE.BoxGeometry(.66, .2, .04).translate(0, 1.32, .31).rotateY(a), '#9a6a3c')]); }), ...scutum(0, 1.32, .36, .55), roof(.86, .24, .8, '#8f3a2c', 0, 1.74, 0)]) },
  11: { tall: .3, body: () => mergeGeometries([...[[-.48, -.26], [.48, -.26], [-.48, .26], [.48, .26]].map(([x, z]) => box(.06, .46, .06, '#6b4325', x, .23, z)), box(1, .4, .05, '#9a6a3c', 0, .2, -.27), roof(1.2, .3, .78, '#a5533a', 0, .46, 0), box(.5, .05, .2, '#8a5c33', -.18, .24, .1), ...[-.38, .02].map((x) => box(.04, .24, .16, '#6b4325', x, .12, .1)), paint(new THREE.BoxGeometry(.3, .04, .05).translate(-.15, .3, .1), IRON), ...wheelX(.19, 0, 0, 0).map((g) => g.rotateY(Math.PI / 2).rotateX(-.25).translate(.32, .19, .34)), tube(.015, .015, .8, 4, '#6b4528', .52, .7, .3), box(.22, .2, .015, RED, .52, 1, .3), ball(.04, GOLD, .52, 1.14, .3)]) },
  12: { tall: .15, body: () => mergeGeometries([...tent(.84, .5, .78, HIDE_TENT, RED)]) },
};
/// Caesar's headquarters: a great red tent behind a wooden rampart, with the eagle beside it.
export const praetorium = () => mergeGeometries([box(1.66, .1, 1.4, '#9a7a4c', 0, .08, 0), box(1.02, .52, .84, '#d8bf94', 0, .4, 0), ...[-.34, 0, .34].map((x) => box(.05, .5, .86, RED, x, .4, 0)), roof(1.24, .62, 1.06, '#a8252b', 0, .64, 0), box(1.26, .06, 1.08, GOLD, 0, .655, 0), box(.05, .05, 1.16, GOLD, 0, 1.27, 0), box(.36, .42, .06, '#5a1418', 0, .34, .425), ...[-.24, .24].map((x) => paint(new THREE.BoxGeometry(.16, .5, .04).rotateZ(x > 0 ? .14 : -.14).translate(x, .4, .47), '#f1e2c4')),
  ...[-.72, .72].flatMap((x) => [-.45, -.15, .15, .45].flatMap((z) => [tube(.05, .055, .4, 5, '#7a4e2b', x, .3, z), cone(.052, .11, 5, '#d6b27c', x, .55, z)])),
  tube(.018, .018, 1.35, 5, '#6b4528', -.6, .75, .62), box(.2, .05, .05, GOLD, -.6, 1.42, .62), ball(.05, GOLD, -.6, 1.5, .62), ...[-1, 1].map((k) => box(.17, .035, .07, GOLD, -.6 + k * .1, 1.56, .62, 0, k * .6)), tube(.05, .05, .02, 9, GOLD, -.6, 1.25, .62), tube(.05, .05, .02, 9, GOLD, -.6, 1.14, .62), box(.16, .16, .015, RED, -.6, 1.0, .62),
  tube(.014, .014, 1.25, 4, '#6b4528', .66, 1.35, -.5), tube(.03, .04, .9, 5, '#8a5c33', .66, .5, -.5)]);
export const praetoriumLight = () => mergeGeometries([box(.2, .36, .03, '#ffffff', 0, .32, .455), box(.07, .1, .03, '#ffffff', -.42, .45, .425), box(.07, .1, .03, '#ffffff', .42, .45, .425)]);
/// A Gaulish round house: wattle walls under deep thatch.
export const hut = () => mergeGeometries([tube(.36, .38, .3, 9, '#b79a6c', 0, .15, 0), paint(jitter(new THREE.ConeGeometry(.56, .56, 10, 2), .025).translate(0, .55, 0), '#c0984f', (c, y) => c.multiplyScalar(.66 + y * .5)), box(.17, .25, .05, '#3a2418', 0, .125, .365), tube(.05, .05, .08, 6, '#7a5a30', 0, .84, 0)]);
export const burntHut = () => mergeGeometries([tube(.35, .38, .2, 9, '#6d5a4a', 0, .1, 0), ...[0, 1, 2, 3, 4].map((i) => paint(new THREE.BoxGeometry(.035, .62, .035).rotateX(-.75).translate(0, .36, .18).rotateY(i * 1.3), '#3d2f2a')), box(.17, .2, .05, '#241a18', 0, .1, .365)]);
/// The boar on a pole that Gauls carried to war.
export const boar = () => mergeGeometries([tube(.03, .04, 1.3, 6, '#6b4325', 0, .65, 0), box(.12, .15, .34, '#b98a2e', 0, 1.42, 0), box(.09, .11, .13, '#b98a2e', 0, 1.42, .21), box(.02, .1, .26, '#8a5524', 0, 1.53, -.02), ...[[-.04, .1], [.04, .1], [-.04, -.1], [.04, -.1]].map(([x, z]) => box(.025, .1, .025, '#b98a2e', x, 1.31, z))]);
export const autumnOak = () => mergeGeometries([tube(.05, .08, .4, 5, '#6b4528', 0, .2, 0), paint(jitter(new THREE.IcosahedronGeometry(.33, 1), .07).translate(0, .62, 0), '#d0852f', (c, y) => c.multiplyScalar(.66 + y * .5)), paint(jitter(new THREE.IcosahedronGeometry(.2, 1), .05).translate(.2, .5, .1), '#b9532a')]);
export const legionTent = () => mergeGeometries(tent(.66, .46, .62, HIDE_TENT, RED));
export const eagle = () => mergeGeometries([box(.36, .1, .36, '#9a8f7e', 0, .05, 0), tube(.022, .022, 1.2, 5, '#6b4528', 0, .65, 0), box(.2, .2, .02, RED, 0, .88, .02), box(.26, .025, .03, GOLD, 0, .99, 0), ball(.055, GOLD, 0, 1.28, 0), box(.04, .05, .07, GOLD, 0, 1.34, .04), ...[-1, 1].map((k) => box(.2, .04, .08, GOLD, k * .12, 1.34, 0, 0, k * .6)), ...[.72, .64].map((y) => tube(.05, .05, .02, 9, GOLD, 0, y, 0))]);

// --- Yehuling, 1211 ---
const FELT = '#efe9db', BLUE = '#2f62a8', DUN = '#b98a55', FUR = '#6b4a2e', ORANGE = '#c9772e', PLATE = '#6f7681', JIN = '#7a2f2a';
const furHat = (y, top) => [ball(.12, skin, 0, y, 0), paint(new THREE.ConeGeometry(.115, .19, 8).translate(0, y + .19, -.01), top), tube(.135, .145, .07, 9, FUR, 0, y + .075, -.01), box(.05, .13, .07, FUR, -.125, y - .02, -.01), box(.05, .13, .07, FUR, .125, y - .02, -.01), ball(.025, '#c5332f', 0, y + .295, -.01)];
const deel = (color, sash, y = .84) => [box(.28, .32, .2, color, 0, y, 0), box(.3, .06, .22, sash, 0, y - .1, 0), paint(new THREE.BoxGeometry(.035, .3, .02).rotateZ(.55).translate(.03, y + .06, .105), sash)];
const bowAt = (y = -.27) => [paint(new THREE.TorusGeometry(.2, .02, 4, 9, 2.5).rotateZ(-1.25).rotateY(-Math.PI / 2).translate(0, y, .05), '#7a4e2b'), ...[-1, 1].map((k) => paint(new THREE.BoxGeometry(.025, .1, .025).rotateX(k * -.7).translate(0, y + k * .215, .02), '#d8c49a')), box(.007, .42, .007, '#f0e6d2', 0, y, .02)];
const quiver = (y) => [tube(.05, .045, .28, 6, '#7a4e2b', .14, y, -.1), ...[-.02, .02].map((x) => box(.02, .1, .02, '#f0e6d2', .14 + x, y + .18, -.1))];
const scales = (w, h, d, color, y, z = 0) => [box(w, h, d, color, 0, y, z), ...[-.32, 0, .32].map((k) => box(w * 1.03, .018, d * 1.05, '#3a3f48', 0, y + k * h, z))];
figures.push(
  { // horse archer
    ...MOUNTED, body: () => mergeGeometries([...steed(DUN, '#3a2418', '#c5332f', '#7a4e2b'), ...deel(BLUE, ORANGE), ...furHat(1.12, BLUE), ...quiver(.84)]),
    leg: () => hooves('#8a6238'), left: () => arm(BLUE, skin, bowAt()), right: () => arm(BLUE, skin),
  },
  { // keshig lancer, horse and rider in lamellar
    ...MOUNTED, body: () => mergeGeometries([...steed('#5d4030', '#241812', '#3d434d', ORANGE), ...scales(.3, .22, .24, PLATE, .52, .28), ...scales(.3, .3, .21, PLATE, .84), box(.32, .05, .23, ORANGE, 0, .72, 0), ...[-1, 1].map((k) => box(.1, .14, .2, PLATE, k * .19, .92, 0)), ball(.12, skin, 0, 1.12, 0), ball(.14, '#aeb6c0', 0, 1.16, -.015), box(.24, .1, .08, '#8b929d', 0, 1.06, -.1), cone(.045, .13, 6, '#aeb6c0', 0, 1.33, -.015), paint(new THREE.ConeGeometry(.045, .15, 6).translate(0, 1.44, -.02), '#c5332f')]),
    leg: () => hooves('#4b3325'), left: () => arm(PLATE, skin, [paint(new THREE.CylinderGeometry(.15, .15, .035, 9).rotateX(Math.PI / 2).translate(-.04, -.18, .08), '#8a5c33'), ball(.045, GOLD, -.04, -.18, .1)]),
    right: () => arm(PLATE, skin, [box(.03, .03, 1.3, '#8a5c33', 0, -.25, .32), paint(new THREE.ConeGeometry(.045, .2, 5).rotateX(Math.PI / 2).translate(0, -.25, 1.06), '#f3f7fc'), box(.02, .13, .2, '#c5332f', 0, -.31, .84)]),
  },
  { // Genghis Khan
    ...MOUNTED, size: 1.18,
    body: () => mergeGeometries([...steed('#d9d2c4', '#8f887b', BLUE, GOLD), ...deel('#f4efe3', GOLD), box(.36, .09, .26, FUR, 0, 1.0, -.01), ...furHat(1.14, '#f4efe3'), ball(.035, GOLD, 0, 1.25, .13), box(.12, .13, .06, '#4a4038', 0, 1.03, .11), box(.16, .025, .04, '#4a4038', 0, 1.09, .12), ...quiver(.84), paint(new THREE.BoxGeometry(.38, .52, .03).rotateX(.4).translate(0, .8, -.22), BLUE), paint(new THREE.BoxGeometry(.4, .06, .035).rotateX(.4).translate(0, .57, -.32), GOLD)]),
    leg: () => hooves('#b7ae9d'), left: () => arm('#f4efe3', skin, [ball(.05, FUR, 0, -.2, 0)]),
    right: () => arm('#f4efe3', skin, [box(.12, .035, .05, GOLD, 0, -.27, .07), paint(new THREE.BoxGeometry(.045, .02, .3).translate(0, -.27, .24), '#f7fbff'), paint(new THREE.BoxGeometry(.045, .02, .28).rotateX(-.28).translate(0, -.23, .5), '#f7fbff')]),
  },
  { // Wanyan Jiujin, risen, who led the Jin at the pass
    ...MOUNTED, size: 1.42, tall: .5,
    body: () => { const BONE = '#d2cab6', F = '#b9c9a0'; return mergeGeometries([...steed('#3f3b45', '#1d1a22', JIN, GOLD), ...scales(.31, .24, .28, '#4b505b', .53, .27), box(.16, .13, .22, '#4b505b', 0, .97, .6), ...[-.28, -.14].map((z) => box(.285, .13, .03, BONE, 0, .4, z)),
      ...scales(.32, .34, .22, '#8a6a34', .84), ball(.06, GOLD, -.07, .9, .11), ball(.06, GOLD, .07, .9, .11), ...[-1, 1].map((k) => box(.13, .13, .24, '#8a6a34', k * .21, .96, 0, 0, k * -.25)), ball(.13, F, 0, 1.14, .01), box(.13, .13, .05, '#2a2226', 0, 1.02, .11), ball(.145, '#4b505b', 0, 1.19, -.015), tube(.16, .17, .035, 9, GOLD, 0, 1.17, -.01), box(.28, .15, .08, '#4b505b', 0, 1.07, -.11), cone(.04, .2, 6, GOLD, 0, 1.4, -.015), ...[-1, 0, 1].map((k) => paint(new THREE.ConeGeometry(.045, .32, 5).rotateZ(k * -.5).translate(k * .11, 1.56 - Math.abs(k) * .05, -.03), '#b3282d')),
      paint(new THREE.BoxGeometry(.44, .66, .035).rotateX(.35).translate(0, .78, -.25), JIN), paint(new THREE.BoxGeometry(.45, .05, .04).rotateX(.35).translate(0, .5, -.35), GOLD)]); },
    eyes: () => mergeGeometries([box(.045, .04, .02, '#ffffff', -.05, 1.15, .135), box(.045, .04, .02, '#ffffff', .05, 1.15, .135), box(.03, .03, .02, '#ffffff', -.075, .98, .72), box(.03, .03, .02, '#ffffff', .075, .98, .72)]),
    leg: () => hooves('#2f2c35'), left: () => arm('#8a6a34', '#b9c9a0'),
    right: () => arm('#8a6a34', '#b9c9a0', [box(.035, .035, 1.35, '#5a2a22', 0, -.27, .22), box(.05, .05, .07, GOLD, 0, -.27, .82), paint(new THREE.BoxGeometry(.03, .17, .36).translate(0, -.22, 1.02), '#dfe9ff'), paint(new THREE.BoxGeometry(.03, .1, .16).rotateX(-.6).translate(0, -.12, 1.2), '#dfe9ff')]),
  },
);
// The dead of the Jin army: lamellar coats and iron pots.
const jin = (coat, flesh, size = 1, hat = PLATE) => ({
  ...corpse(coat, flesh, size),
  body: () => mergeGeometries([...[-.13, 0, .13].map((k) => paint(new THREE.BoxGeometry((.3 + (k < 0 ? .04 : 0)) * size, .12, .2 * size).rotateX(.2).translate(0, .48 + k, .02 + k * .2), k ? coat : '#4a4650')), box(.31 * size, .05, .21 * size, '#3a2a22', 0, .37, 0), box(.1, .09, .02, flesh, -.06, .56, .1 * size + .045), ball(.13, flesh, 0, .75, .1), box(.12, .04, .05, '#2a2226', 0, .665, .19),
    ...(hat ? [ball(.14, hat, 0, .8, .075), tube(.165, .18, .025, 9, hat, 0, .8, .08), cone(.03, .11, 5, hat, 0, .98, .07), box(.2, .12, .05, hat, 0, .7, -.02)] : [ball(.133, '#241d1d', 0, .79, .06), ball(.05, '#241d1d', 0, .94, .02), box(.05, .22, .04, '#241d1d', 0, .64, -.05)])]),
});
const crossbow = [box(.05, .05, .42, '#6b4325', 0, -.3, .16), box(.42, .03, .035, '#8a5c33', 0, -.28, .34), box(.4, .008, .008, '#f0e6d2', 0, -.27, .24)];
skins[3] = {
  0: { ...figures[0], body: () => mergeGeometries([...deel('#9a7a4c', '#c5332f', .48), box(.24, .24, .13, LEATHER, 0, .52, -.16), ...furHat(.77, '#9a7a4c')]), leg: () => leg('#5a4a3c', '#3d2a1c'), left: () => arm('#9a7a4c', skin) },
  3: { ...figures[3], body: () => mergeGeometries([...deel('#4c7a5a', ORANGE, .48), ...furHat(.77, '#4c7a5a'), ...quiver(.5)]), leg: () => leg('#5a4a3c', '#3d2a1c'), left: () => arm('#4c7a5a', skin, bowAt()), right: () => arm('#4c7a5a', skin) },
  5: { ...figures[5], body: () => mergeGeometries([paint(new THREE.ConeGeometry(.25, .62, 8).translate(0, .4, 0), '#4a5f8a'), box(.25, .2, .18, '#4a5f8a', 0, .57, 0), ...[-.1, 0, .1].map((x, i) => box(.03, .26, .02, ['#f4efe3', '#c5332f', GOLD][i], x, .42, .15)), ball(.12, skin, 0, .77, 0), ball(.13, '#3a2a22', 0, .8, -.03), tube(.135, .135, .05, 9, '#c5332f', 0, .84, -.01), ...[-.08, 0, .08].map((x) => box(.025, .17, .02, '#f4efe3', x, .94, .03, 0, x * -3)), ...[-.11, .11].map((x) => box(.035, .24, .035, '#3a2a22', x, .66, .06))]), left: () => arm('#4a5f8a', skin, [paint(new THREE.CylinderGeometry(.17, .17, .05, 10).rotateX(Math.PI / 2).translate(-.03, -.24, .1), '#e6d3ab'), paint(new THREE.TorusGeometry(.17, .02, 4, 10).translate(-.03, -.24, .125), '#a5382e')]), right: () => arm('#4a5f8a', skin, [box(.025, .025, .26, '#8a5c33', 0, -.28, .13), ball(.045, FUR, 0, -.28, .27)]) },
  2: { ...jin(JIN, '#a9d477'), right: () => arm(JIN, '#a9d477', [box(.03, .03, 1.0, '#6b4325', 0, -.3, .2), box(.02, .1, .22, '#c9c1ae', 0, -.3, .76)]) },
  6: { ...jin('#8a6a3c', '#c3d67a', .8, null), size: .9 },
  7: { // the iron pagoda: horse and rider under one coat of iron
    ...corpse(PLATE, '#93b56b', 1), ...MOUNTED, size: 1.32,
    body: () => mergeGeometries([...steed('#565b66', '#2a2d34', '#4b505b', '#2f333b'), ...scales(.34, .34, .82, PLATE, .5), box(.17, .15, .32, PLATE, 0, .94, .58), ...scales(.33, .34, .24, '#5d636e', .86), ...[-1, 1].map((k) => box(.12, .16, .22, PLATE, k * .2, .94, 0)), ball(.12, '#93b56b', 0, 1.13, .02), paint(new THREE.ConeGeometry(.18, .32, 8).translate(0, 1.28, 0), '#7d8591'), tube(.17, .18, .08, 9, PLATE, 0, 1.1, -.02), cone(.025, .16, 5, '#b3282d', 0, 1.5, 0)]),
    eyes: () => mergeGeometries([box(.045, .035, .02, '#ffffff', -.05, 1.15, .145), box(.045, .035, .02, '#ffffff', .05, 1.15, .145), box(.03, .03, .02, '#ffffff', -.08, .97, .7), box(.03, .03, .02, '#ffffff', .08, .97, .7)]),
    leg: () => hooves('#4b505b'), left: () => arm(PLATE, '#93b56b'), right: () => arm(PLATE, '#93b56b', [box(.035, .035, 1.1, '#5a4a3c', 0, -.27, .24), box(.09, .09, .26, '#9aa2ad', 0, -.27, .86)]) },
  8: { ...jin('#4a5a7a', '#cfe05a', .9), arrows: true, left: () => arm('#4a5a7a', '#cfe05a', crossbow) },
  // A ring of wagons, as Mongol camps were closed at night.
  9: { body: () => mergeGeometries([0, 1, 2].flatMap((i) => { const a = i * Math.PI * 2 / 3 + Math.PI / 6; return [box(.86, .06, .3, '#7a4e2b', 0, .3, 0), box(.86, .22, .04, '#9a6a3c', 0, .42, .15), box(.86, .22, .04, '#8a5c33', 0, .42, -.15), ...[-.22, 0, .22].map((x) => box(.2, .2, .22, x ? '#c9b58a' : '#b5533a', x, .42, 0)), ...[-.28, .28].flatMap((x) => wheelX(.18, 0, 0, 0).map((g) => g.rotateY(Math.PI / 2).translate(x, .19, .2)))].map((g) => g.translate(0, 0, .42).rotateY(a)); })) },
  10: { tall: .75, body: () => mergeGeometries([...[[-.26, -.26], [.26, -.26], [-.26, .26], [.26, .26]].map(([x, z]) => box(.07, 1.2, .07, '#6b4325', x * 1.05, .6, z * 1.05)), ...[.3, .75].map((y) => box(.6, .045, .6, '#7a4e2b', 0, y, 0)), ...[0, 1, 2, 3].map((i) => paint(new THREE.BoxGeometry(.03, .62, .03).rotateZ(.8).translate(0, .53, .27).rotateY(i * Math.PI / 2), '#8a5c33')), box(.74, .06, .74, '#8a5c33', 0, 1.2, 0), tube(.33, .34, .26, 9, FELT, 0, 1.36, 0), tube(.345, .345, .04, 9, BLUE, 0, 1.46, 0), cone(.44, .28, 9, FELT, 0, 1.63, 0), box(.16, .12, .02, '#3a2a22', 0, 1.38, .335), tube(.012, .012, .3, 4, '#6b4325', 0, 1.88, 0), box(.02, .16, .03, '#2a2226', 0, 1.9, .03)]) },
  11: { tall: .2, body: () => mergeGeometries([...[0, 1, 2, 3, 4, 5].flatMap((i) => { const a = i * Math.PI / 3 + Math.PI / 6; return [tube(.03, .035, .42, 5, '#6b4325', Math.sin(a + .52) * .56, .21, Math.cos(a + .52) * .56), ...(i === 5 ? [] : [.16, .32].map((y) => box(.56, .04, .035, '#8a5c33', Math.sin(a) * .485, y, Math.cos(a) * .485, a)))]; }), box(.17, .17, .44, DUN, -.1, .34, .02, .5), paint(new THREE.BoxGeometry(.1, .26, .12).rotateX(.5).rotateY(.5).translate(.02, .5, .24), DUN), box(.09, .1, .22, '#8a6238', .08, .6, .33, .5), ...[[-.22, -.1], [-.08, -.17], [-.08, .22], [.06, .15]].map(([x, z]) => box(.045, .27, .045, '#8a6238', x, .135, z)), tube(.2, .22, .14, 8, '#d8b566', .24, .07, -.2), tube(.015, .015, .8, 4, '#6b4528', .5, .5, .2), box(.2, .14, .015, BLUE, .6, .8, .2)]) },
  12: { tall: .15, body: () => ger(.42, BLUE) },
};
/// A round felt tent: `r` is its radius.
export const ger = (r = .36, trim = BLUE) => mergeGeometries([tube(r, r * 1.03, r * .8, 11, FELT, 0, r * .4, 0), tube(r * 1.04, r * 1.05, r * .12, 11, trim, 0, r * .68, 0), tube(r * 1.05, r * 1.06, r * .06, 11, '#8a5c33', 0, r * .3, 0), tube(r * .2, r * 1.1, r * .5, 11, '#f6f1e6', 0, r * 1.04, 0), tube(r * .16, r * .2, r * .1, 8, '#8a5c33', 0, r * 1.33, 0), box(r * .5, r * .64, r * .12, '#b5533a', 0, r * .33, r * 1.0), box(r * .36, r * .5, r * .13, '#8a2f24', 0, r * .3, r * 1.005)]);
/// The white standard of Genghis Khan, with its nine horse tails.
const tails = (x, y, z, s = 1) => [tube(.02 * s, .025 * s, y, 5, '#6b4325', x, y / 2, z), tube(.13 * s, .13 * s, .03 * s, 9, GOLD, x, y, z), cone(.035 * s, .2 * s, 5, '#dfe6ee', x, y + .12 * s, z), ...Array.from({ length: 9 }, (_, i) => box(.035 * s, .3 * s, .035 * s, '#f6f3ea', x + Math.sin(i * .698) * .12 * s, y - .16 * s, z + Math.cos(i * .698) * .12 * s))];
export const khanTent = () => mergeGeometries([box(1.7, .1, 1.44, '#8a5c33', 0, .08, 0), tube(.62, .64, .5, 14, FELT, 0, .38, -.02), tube(.65, .65, .09, 14, BLUE, 0, .56, -.02), tube(.655, .655, .03, 14, GOLD, 0, .49, -.02), tube(.12, .7, .42, 14, '#f6f1e6', 0, .84, -.02), ...Array.from({ length: 7 }, (_, i) => paint(new THREE.BoxGeometry(.05, .5, .02).rotateX(-.94).translate(0, .85, .42).rotateY(i * .898 + .45), BLUE)), tube(.12, .13, .09, 9, GOLD, 0, 1.08, -.02), box(.34, .42, .08, '#b5533a', 0, .34, .61), box(.24, .34, .09, '#7a2a20', 0, .31, .615), box(.4, .05, .12, GOLD, 0, .57, .61),
  ...tails(-.7, 1.35, .55, 1), ...[[-.72, -.5], [.72, .55], [.72, -.1]].flatMap(([x, z]) => [tube(.03, .035, .42, 5, '#6b4325', x, .32, z), ball(.045, GOLD, x, .55, z)]), tube(.014, .014, 1.25, 4, '#6b4528', .66, 1.35, -.5), tube(.03, .04, .9, 5, '#8a5c33', .66, .5, -.5)]);
export const khanLight = () => mergeGeometries([box(.12, .26, .03, '#ffffff', 0, .3, .66), tube(.07, .07, .02, 9, '#ffffff', 0, 1.13, -.02), box(.1, .08, .03, '#ffffff', -.34, .42, .52, -.6), box(.1, .08, .03, '#ffffff', .34, .42, .52, .6)]);
export const tug = () => mergeGeometries([tube(.2, .24, .08, 8, '#9a8f7e', 0, .04, 0), ...tails(0, 1.2, 0, 1)]);
export const smallGer = () => ger(.36, BLUE);
/// Stones piled at a pass by travellers, with blue silk tied to a branch.
export const ovoo = () => mergeGeometries([...Array.from({ length: 13 }, (_, i) => rock(.13 - (i > 8 ? .02 : 0), i % 2 ? '#8f8a80' : '#a39c8e', Math.sin(i * 2.4) * (i < 7 ? .27 : i < 11 ? .14 : .04), i < 7 ? .08 : i < 11 ? .22 : .35, Math.cos(i * 2.4) * (i < 7 ? .27 : i < 11 ? .14 : .04))), tube(.018, .024, .8, 5, '#6b4325', 0, .7, 0), ...[.62, .78, .94].map((y, i) => box(.2, .07, .02, i % 2 ? '#7fb4e6' : '#3f82c9', .09, y, 0, i * .9, -.25))]);
/// A plain pile of stones over a grave.
export const cairn = () => mergeGeometries(Array.from({ length: 9 }, (_, i) => rock(.1, i % 2 ? '#87817c' : '#9a948c', Math.sin(i * 2.4) * (i < 6 ? .19 : .06), i < 6 ? .06 : .17, Math.cos(i * 2.4) * (i < 6 ? .13 : .04))));
export const bones = () => mergeGeometries([ball(.085, '#e6dfcc', -.2, .07, .08), box(.09, .05, .07, '#d8d0bb', -.2, .03, .14), ...[0, 1, 2, 3].map((i) => paint(new THREE.TorusGeometry(.11, .014, 4, 7, 2.6).rotateZ(.27).translate(0, .02, 0).rotateY(1.4).translate(i * .085, 0, 0), '#e6dfcc')), box(.42, .025, .03, '#d8d0bb', .12, .025, -.13, .2), box(.3, .03, .03, '#e6dfcc', .05, .02, .24, -.5), box(.03, .03, .55, '#7a5a3a', .4, .03, .05, .7)]);
export const jinBanner = () => mergeGeometries([tube(.018, .022, 1.15, 5, '#5a4030', 0, .55, 0, 0).rotateZ(.16), paint(new THREE.BoxGeometry(.26, .5, .015).rotateZ(.16).translate(.03, .82, .02), '#6d2b28'), paint(new THREE.BoxGeometry(.28, .04, .02).rotateZ(.16).translate(-.01, 1.07, .02), '#b98a2e'), box(.12, .12, .02, '#b98a2e', .02, .84, .03, 0, .16)]);
export const larch = () => mergeGeometries([tube(.035, .055, .3, 5, '#6b4a30', 0, .15, 0), ...[[.3, .5, .42], [.23, .45, .74], [.15, .4, 1.04]].map(([r, h, y], i) => paint(jitter(new THREE.ConeGeometry(r, h, 7), .025).translate(0, y, 0), ['#c99a35', '#d6a93f', '#e2ba52'][i], (c, k) => c.multiplyScalar(.74 + k * .24)))]);

/// The Gate of the Dead: two standing stones and a lintel at the back, so that people can stand under it.
export const gateStones = () => mergeGeometries([[-.93, .16], [.93, -.14]].flatMap(([x, lean], i) => [paint(jitter(new THREE.BoxGeometry(.4, 1.9, .34, 2, 5, 2), .035).rotateZ(lean * .4).translate(x, .92, -.5), i ? '#6d6a78' : '#757280'), rock(.2, '#5f5c69', x - .26, .07, -.3), rock(.15, '#7b7887', x + .28, .06, -.36)]).concat(paint(jitter(new THREE.BoxGeometry(2.5, .32, .42, 7, 2, 2), .035).rotateZ(-.03).translate(0, 1.98, -.5), '#6a6775')));
export const gateRunes = () => mergeGeometries([...[-.93, .93].flatMap((x) => [.5, .85, 1.2, 1.5].map((y, i) => box(i % 2 ? .06 : .17, i % 2 ? .17 : .045, .03, '#ffffff', x + (i % 2 ? .04 : 0), y, -.315))), ...[-.7, -.35, 0, .35, .7].map((x, i) => box(i % 2 ? .05 : .15, i % 2 ? .13 : .045, .03, '#ffffff', x, 1.98 - x * .03, -.275))]);

// --- Orléans, 1429 ---
// The dead English: a red cross on white, soaked by the river.
const english = (coat, flesh, size = 1, hat = '#6f7a80') => ({
  ...corpse(coat, flesh, size),
  body: () => mergeGeometries([paint(new THREE.BoxGeometry(.29 * size, .36, .18 * size).rotateX(.2).translate(0, .47, .02), coat), paint(new THREE.BoxGeometry(.05, .365, .185 * size).rotateX(.2).translate(0, .47, .026), '#a8322f'), paint(new THREE.BoxGeometry(.295 * size, .05, .185 * size).rotateX(.2).translate(0, .52, .03), '#a8322f'), box(.3 * size, .05, .2 * size, '#5b3820', 0, .35, 0), ball(.13, flesh, 0, .75, .1), box(.12, .045, .05, '#2a2226', 0, .67, .19),
    ...(hat ? [ball(.135, hat, 0, .81, .075), tube(.21, .225, .025, 10, hat, 0, .8, .075)] : [ball(.135, '#5a3a22', 0, .8, .06), box(.2, .16, .06, '#5a3a22', 0, .7, -.02)])]),
});
skins[0] = {
  1: { ...figures[1], body: () => mergeGeometries([box(.31, .33, .21, '#b9c2cf', 0, .48, 0), box(.21, .4, .225, '#2f55a8', 0, .43, 0), ...[[-.05, .55], [.05, .47], [-.05, .37]].map(([x, y]) => box(.035, .045, .015, GOLD, x, y, .118, 0, .785)), box(.33, .055, .23, '#5b3820', 0, .37, 0), ball(.085, '#d7dee8', -.19, .62, 0), ball(.085, '#d7dee8', .19, .62, 0), ball(.12, skin, 0, .77, 0), ball(.14, '#cfd7e2', 0, .81, -.015), tube(.2, .215, .025, 10, '#cfd7e2', 0, .82, -.01), box(.24, .1, .08, '#aeb8c6', 0, .69, -.07)]),
    left: () => arm('#b9c2cf', '#6b4325', [paint(new THREE.CylinderGeometry(.19, .19, .04, 6).rotateX(Math.PI / 2).rotateY(-.35).translate(-.03, -.2, .1), '#f3eee2'), box(.05, .05, .02, '#2f55a8', -.04, -.2, .13, 0, .785)]) },
  2: { ...english('#c9cdbf', '#a9d477'), right: () => arm('#8d9488', '#a9d477', [box(.03, .03, .95, '#6b4325', 0, -.3, .2), box(.02, .18, .12, '#a9b0b5', 0, -.26, .64), paint(new THREE.ConeGeometry(.025, .14, 4).rotateX(Math.PI / 2).translate(0, -.3, .74), '#a9b0b5')]) },
  6: { ...english('#8a6a4c', '#c3d67a', .78, null), size: .9 },
  7: { ...english('#c9cdbf', '#93b56b', 1.5, null), size: 1.4, body: () => mergeGeometries([english('#c9cdbf', '#93b56b', 1.5, null).body(), ...[-1, 1].map((k) => ball(.12, '#6f7a80', k * .24, .66, .02)), ball(.15, '#6f7a80', 0, .8, .08), box(.22, .05, .05, '#23282c', 0, .8, .21), box(.05, .2, .06, '#7d4a33', 0, .84, .2)]), right: () => arm('#6f7a80', '#93b56b', [box(.045, .045, .8, '#6b4325', 0, -.32, .24), ball(.11, '#8f979c', 0, -.32, .66), ...[0, 1, 2, 3].map((i) => paint(new THREE.ConeGeometry(.03, .1, 4).translate(0, .13, 0).rotateX(i * Math.PI / 2).translate(0, -.32, .66), '#c4ccd6'))]) },
  8: { ...english('#5f7a55', '#cfe05a', .9, null), arrows: true, left: () => arm('#5f7a55', '#cfe05a', [paint(new THREE.TorusGeometry(.34, .02, 4, 11, Math.PI).rotateY(Math.PI / 2).rotateX(Math.PI / 2).translate(0, -.3, 0), '#a8713c')]) },
};

// --- Camulodunum, AD 60 or 61 ---
const WOAD = '#3f6fae', COPPER = '#b4501f', MOSS = '#4f7a4a', OCHRE = '#cf9a3a', WICKER = '#b08a4c';
const plaid = (w, h, d, a, b, y, z = 0) => [box(w, h, d, a, 0, y, z), ...[-.3, .3].map((k) => box(w * .1, h * 1.01, d * 1.02, b, k * w, y, z)), ...[-.25, .25].map((k) => box(w * 1.02, h * .09, d * 1.03, b, 0, y + k * h, z))];
const trews = (a, b) => mergeGeometries([box(.11, .24, .12, a, 0, -.12, 0), box(.113, .035, .123, b, 0, -.07, 0), box(.113, .035, .123, b, 0, -.17, 0), box(.115, .1, .17, '#5b3820', 0, -.27, .025)]);
const torc = (y, z = 0) => paint(new THREE.TorusGeometry(.095, .02, 5, 10, 5.2).rotateZ(-1.03).rotateX(Math.PI / 2 + .25).translate(0, y, z), GOLD);
/// A light war chariot behind two ponies: open in front, wicker at the sides, no blades on the wheels.
const essedum = (coat, mane, trim) => [...[-.15, .15].flatMap((x) => [box(.19, .23, .62, coat, x, .45, .42), paint(new THREE.BoxGeometry(.12, .34, .15).rotateX(.5).translate(x, .68, .72), coat), paint(new THREE.BoxGeometry(.11, .13, .27).rotateX(.25).translate(x, .83, .86), coat), paint(new THREE.BoxGeometry(.04, .32, .09).rotateX(.5).translate(x, .75, .64), mane), box(.05, .28, .05, mane, x, .4, .1)]),
  box(.52, .05, .06, trim, 0, .62, .52), box(.045, .045, .8, '#7a4e2b', 0, .44, .1), box(.56, .05, .46, '#7a4e2b', 0, .36, -.4), ...[-.28, .28].flatMap((x) => [paint(new THREE.CylinderGeometry(.21, .21, .035, 10, 1, false, 0, Math.PI).rotateX(-Math.PI / 2).rotateY(Math.PI / 2).translate(x, .38, -.4), WICKER), ...wheelX(.25, x * 1.28, .27, -.4), ball(.05, GOLD, x * 1.42, .27, -.4)])];
const CHARIOT = { hips: [[0, .36, .62], [0, .36, .18]], shoulders: [[-.2, 1.0, -.38], [.2, 1.0, -.38]], tall: .4 };
const ponies = (coat) => mergeGeometries([-.2, -.1, .1, .2].flatMap((x) => [box(.055, .3, .07, coat, x, -.15, 0), box(.06, .07, .08, '#2b211b', x, -.325, .005)]));
figures.push(
  { // warrior of the Iceni: bare chest, blue woad, limed hair and a long shield
    body: () => mergeGeometries([box(.29, .3, .19, skin, 0, .5, 0), box(.05, .26, .2, WOAD, -.07, .52, 0, 0, .3), box(.05, .26, .2, WOAD, .07, .5, 0, 0, .3), box(.31, .07, .21, '#5b3820', 0, .35, 0), torc(.655, .02), ball(.12, skin, 0, .77, 0), box(.24, .03, .02, WOAD, 0, .785, .112), box(.14, .035, .04, '#e9d9a8', 0, .72, .115), ball(.128, '#e9d9a8', 0, .815, -.025), ...[[-.07, .93, .02, .35], [0, .96, .02, 0], [.07, .93, .02, -.35], [-.04, .93, -.08, .2], [.05, .92, -.09, -.2]].map(([x, y, z, t]) => cone(.04, .17, 4, '#f1e4bd', 0, 0, 0).rotateZ(t).translate(x, y, z))]),
    leg: () => trews(MOSS, OCHRE), left: () => arm(skin, skin, longShield(WOAD)), right: () => arm(skin, skin, [box(.13, .035, .05, OCHRE, 0, -.27, .07), box(.055, .02, .55, '#eef3f8', 0, -.27, .36)]),
  },
  { // chariot, with a warrior and javelins
    ...CHARIOT, frame: [-.4, 0, -.2], body: () => mergeGeometries([...essedum('#9a6a45', '#3a2418', '#a8322f'), ...plaid(.27, .32, .19, MOSS, OCHRE, .82, -.38), torc(.985, -.36), ball(.12, skin, 0, 1.1, -.38), ball(.13, COPPER, 0, 1.14, -.4), box(.15, .035, .04, COPPER, 0, 1.05, -.265), box(.2, .16, .06, COPPER, 0, 1.03, -.48), ...[-.05, 0, .05].map((k) => box(.018, .75, .018, '#d8c49a', .22 + k * .4, .75, -.55 + k, 0, -.1))]),
    leg: () => ponies('#85593a'), left: () => arm(MOSS, skin), right: () => arm(MOSS, skin, [box(.025, .025, 1.0, '#8a5c33', 0, -.25, .15), paint(new THREE.ConeGeometry(.04, .17, 5).rotateX(Math.PI / 2).translate(0, -.25, .72), '#f3f7fc')]),
  },
  { // Boudica, as Dio describes her: tawny hair to the hips, a great golden torc, a tunic of many colours and a thick cloak
    ...CHARIOT, size: 1.2, tall: .5, frame: [-.95, .02, -.3],
    body: () => mergeGeometries([...essedum('#ece6d8', '#c9bfa9', GOLD), paint(new THREE.CylinderGeometry(.14, .21, .44, 8).translate(0, .6, -.38), '#7a2f5a'), ...plaid(.28, .3, .19, '#7a2f5a', OCHRE, .84, -.38), box(.3, .05, .21, GOLD, 0, .7, -.38), box(.05, .3, .2, MOSS, 0, .84, -.379), paint(new THREE.TorusGeometry(.1, .026, 5, 11, 5.2).rotateZ(-1.03).rotateX(Math.PI / 2 + .2).translate(0, .985, -.37), GOLD),
      ball(.12, skin, 0, 1.13, -.37), ball(.142, COPPER, 0, 1.17, -.4), box(.25, .52, .08, COPPER, 0, .96, -.52), box(.045, .36, .1, COPPER, -.145, 1.02, -.4), box(.045, .36, .1, COPPER, .145, 1.02, -.4), box(.2, .04, .05, COPPER, 0, 1.225, -.27), box(.26, .025, .06, GOLD, 0, 1.195, -.29), box(.03, .025, .02, '#2a2f38', -.045, 1.135, -.255), box(.03, .025, .02, '#2a2f38', .045, 1.135, -.255),
      paint(new THREE.BoxGeometry(.42, .6, .035).rotateX(.22).translate(0, .74, -.6), MOSS), ...[-.12, .12].map((x) => paint(new THREE.BoxGeometry(.03, .605, .04).rotateX(.22).translate(x, .74, -.6), OCHRE)), ball(.045, GOLD, -.12, .98, -.27)]),
    leg: () => ponies('#d8d0be'), left: () => arm('#7a2f5a', skin, [tube(.055, .055, .04, 8, GOLD, 0, -.2, 0)]),
    right: () => arm('#7a2f5a', skin, [tube(.055, .055, .04, 8, GOLD, 0, -.2, 0), box(.03, .03, 1.25, '#8a5c33', 0, -.25, .2), paint(new THREE.ConeGeometry(.055, .26, 5).rotateX(Math.PI / 2).translate(0, -.25, .92), '#f3f7fc'), box(.02, .1, .14, COPPER, 0, -.3, .7)]),
  },
  { // Favonius Facilis, centurion of the Twentieth, with his own broken tombstone for a shield
    ...corpse('#6f7681', '#b9c9a0', 1.3), size: 1.8, tall: .3,
    body: () => { const F = '#b9c9a0'; return mergeGeometries([...scales(.36, .34, .23, '#7d8490', .52, .01), ...[[-.09, .6], [.09, .6], [-.09, .49], [.09, .49], [0, .545]].map(([x, y]) => paint(new THREE.CylinderGeometry(.04, .04, .02, 9).rotateX(Math.PI / 2).translate(x, y, .135), GOLD)), box(.03, .3, .02, '#7a4e2b', -.13, .53, .128), box(.03, .3, .02, '#7a4e2b', .13, .53, .128), box(.38, .06, .25, '#5b3820', 0, .35, 0), ...[-.15, -.075, 0, .075, .15].flatMap((x) => [box(.06, .16, .03, '#a8252b', x, .27, .11), box(.06, .16, .03, '#a8252b', x, .27, -.11)]),
      ...[-1, 1].map((k) => box(.14, .06, .24, '#7d8490', k * .22, .71, 0, 0, k * -.2)), ball(.13, F, 0, .79, .04), box(.12, .045, .05, '#2a2226', 0, .715, .14), ball(.15, '#8f979c', 0, .84, .015), box(.24, .03, .08, '#c8923e', 0, .86, .13), box(.045, .13, .07, '#8f979c', -.125, .75, .07), box(.045, .13, .07, '#8f979c', .125, .75, .07), tube(.02, .02, .08, 5, '#c8923e', 0, 1.0, .01), ...[-3, -2, -1, 0, 1, 2, 3].map((k) => box(.055, .17 - Math.abs(k) * .012, .06, k % 2 ? '#8f1d22' : '#b3282d', k * .052, 1.1 - Math.abs(k) * .022, .01, 0, k * -.12)),
      paint(new THREE.BoxGeometry(.46, .64, .03).rotateX(.2).translate(0, .42, -.2), '#5a1418')]); },
    eyes: () => mergeGeometries([box(.045, .04, .02, '#ffffff', -.05, .805, .165), box(.045, .04, .02, '#ffffff', .05, .805, .165)]),
    shoulders: [[-.27, .66, 0], [.27, .66, 0]], leg: () => sandal('#8f979c'),
    left: () => arm('#7d8490', '#b9c9a0', [box(.4, .56, .07, '#c9c1ae', -.04, -.22, .14, 0, .06), box(.3, .3, .02, '#a89f8b', -.03, -.14, .18, 0, .06), ball(.045, '#d8d0bf', -.03, -.06, .19), box(.11, .15, .03, '#d8d0bf', -.03, -.17, .185), ...[-.36, -.41, -.45].map((y) => box(.26, .018, .012, '#8f8676', -.04, y, .178, 0, .06)), box(.03, .4, .03, '#7d7566', .1, -.2, .165, 0, -.5)]),
    right: () => arm('#7d8490', '#b9c9a0', [box(.15, .045, .06, '#c8923e', 0, -.28, .07), box(.065, .02, .62, '#dfe9ff', 0, -.28, .4)]),
  },
);
// The dead of Rome: rusted plate over a red tunic.
const roman = (flesh, size = 1, hat = 1) => ({
  ...corpse('#8f3a2c', flesh, size),
  body: () => mergeGeometries([paint(new THREE.BoxGeometry(.28 * size, .36, .17 * size).rotateX(.2).translate(0, .46, .02), '#8f3a2c'), ...[0, 1, 2].map((i) => paint(new THREE.BoxGeometry(.3 * size, .075, .195 * size).rotateX(.2).translate(0, .43 + i * .085, .012 + i * .017), i % 2 ? '#7d7f84' : '#8a7568')), box(.3 * size, .05, .2 * size, '#5b3820', 0, .33, 0), ...[-.08, 0, .08].map((x) => box(.045, .13, .02, '#5b3820', x * size, .27, .09 * size)), ball(.13, flesh, 0, .75, .1), box(.12, .04, .05, '#2a2226', 0, .672, .195),
    ...(hat ? [ball(.142, '#8a8278', 0, .8, .08), box(.2, .025, .06, '#a5783a', 0, .82, .205), box(.2, .03, .08, '#8a8278', 0, .73, -.05), box(.04, .1, .06, '#8a8278', -.12, .73, .12), box(.04, .1, .06, '#8a8278', .12, .73, .12)] : [ball(.133, '#3a2a22', 0, .79, .06)])]),
  leg: () => mergeGeometries([box(.1, .2, .11, flesh, 0, -.1, 0), box(.11, .08, .16, '#5b3820', 0, -.28, .025)]),
});
/// A round house of the Iceni: posts, wattle and deep thatch. `r` is its radius.
const roundhouse = (r, band) => [tube(r * .86, r * .9, r * .62, 12, '#b79a6c', 0, r * .31, 0), tube(r * .905, r * .905, r * .09, 12, band, 0, r * .42, 0), ...Array.from({ length: 10 }, (_, i) => box(r * .07, r * .64, r * .07, '#6b4325', Math.sin(i * .628 + .314) * r * .9, r * .32, Math.cos(i * .628 + .314) * r * .9)), paint(jitter(new THREE.ConeGeometry(r * 1.3, r * 1.15, 12, 3), r * .04).translate(0, r * 1.15, 0), '#c0984f', (c, y) => c.multiplyScalar(.62 + y * .28 / r)), box(r * .42, r * .6, r * .1, '#3a2418', 0, r * .3, r * .88), box(r * .56, r * .09, r * .16, '#6b4325', 0, r * .63, r * .9)];
skins[4] = {
  0: { ...figures[0], body: () => mergeGeometries([...plaid(.29, .32, .19, '#8a7a4c', '#5d6f3f', .48), box(.31, .05, .21, '#5b3820', 0, .37, 0), box(.22, .24, .12, WICKER, 0, .53, -.16), ball(.125, skin, 0, .77, 0), ball(.135, COPPER, 0, .81, -.025), box(.16, .035, .04, COPPER, 0, .72, .115)]), leg: () => trews('#6d5b42', '#8a7a4c'), left: () => arm('#8a7a4c', skin), right: () => arm('#8a7a4c', skin, [box(.035, .035, .56, '#8a5c33', 0, -.27, .14), box(.035, .36, .05, '#c4ccd6', 0, -.27, .4), box(.03, .1, .045, '#eef3f8', 0, -.09, .385)]) },
  3: { ...figures[3], body: () => mergeGeometries([...plaid(.28, .33, .19, '#6d4a2c', MOSS, .48), box(.3, .05, .21, '#3a2418', 0, .37, 0), ball(.12, skin, 0, .77, 0), ball(.132, '#8a4a22', 0, .81, -.03), box(.22, .22, .06, '#8a4a22', 0, .7, -.09), box(.25, .03, .25, WOAD, 0, .835, 0), box(.32, .12, .23, FUR, 0, .635, -.01), ...quiver(.5)]), leg: () => trews('#6d4a2c', MOSS), left: () => arm('#6d4a2c', skin, [paint(new THREE.TorusGeometry(.27, .018, 4, 10, Math.PI).rotateZ(-Math.PI / 2).rotateY(-Math.PI / 2).translate(0, -.27, .05), '#a8713c'), box(.008, .54, .008, '#f0e6d2', 0, -.27, .05)]), right: () => arm('#6d4a2c', skin) },
  5: { ...figures[5], body: () => mergeGeometries([paint(new THREE.ConeGeometry(.25, .62, 8).translate(0, .4, 0), '#e9ead9'), box(.25, .2, .18, '#e9ead9', 0, .57, 0), box(.27, .04, .2, GOLD, 0, .47, 0), paint(new THREE.BoxGeometry(.32, .5, .03).rotateX(.18).translate(0, .42, -.16), MOSS), ball(.12, skin, 0, .77, 0), ball(.137, '#5a2f1c', 0, .81, -.03), box(.24, .34, .06, '#5a2f1c', 0, .64, -.1), tube(.137, .137, .035, 9, MOSS, 0, .845, -.01), ...[0, 1, 2, 3, 4].map((i) => box(.04, .05, .02, '#7fae4a', Math.sin(i * .6 - 1.2) * .14, .87, Math.cos(i * .6 - 1.2) * .14, i * .6 - 1.2, .6))]), left: () => arm('#e9ead9', skin, [ball(.07, '#7fae4a', 0, -.3, .06)]) },
  2: { ...roman('#a9d477'), left: () => arm('#8f3a2c', '#a9d477', scutum(-.02, -.2, .14, .85)), right: () => arm('#8f3a2c', '#a9d477', [box(.05, .02, .42, '#b0b5b8', 0, -.33, .24)]) },
  6: { ...roman('#c3d67a', .78, 0), size: .9 },
  7: { ...roman('#93b56b', 1.5), size: 1.4, body: () => mergeGeometries([roman('#93b56b', 1.5).body(), box(.05, .15, .24, '#b3282d', 0, 1.0, .05), ...[[-.1, .6], [.1, .6], [0, .52]].map(([x, y]) => paint(new THREE.CylinderGeometry(.045, .045, .02, 8).rotateX(Math.PI / 2).translate(x, y, .185), GOLD)), box(.44, .1, .2, '#4a3a2a', 0, .68, -.02)]), left: () => arm('#8a7568', '#93b56b', scutum(-.03, -.2, .16, 1.05)), right: () => arm('#8a7568', '#93b56b', [box(.045, .045, .62, '#6b4325', 0, -.32, .18), box(.09, .26, .11, '#8f979c', 0, -.32, .5)]) },
  8: { ...roman('#cfe05a', .9, 0), arrows: true, left: () => arm('#8f3a2c', '#cfe05a', [paint(new THREE.TorusGeometry(.27, .02, 4, 10, Math.PI).rotateY(Math.PI / 2).rotateX(Math.PI / 2).translate(0, -.3, 0), '#6b4325')]) },
  9: skins[1][9],
  10: { tall: .75, body: () => mergeGeometries([...[[-.27, -.27], [.27, -.27], [-.27, .27], [.27, .27]].map(([x, z]) => box(.08, 1.3, .08, '#6b4325', x, .65, z)), ...[.34, .8].map((y) => box(.62, .045, .62, '#7a4e2b', 0, y, 0)), ...[0, 1, 2, 3].flatMap((i) => [paint(new THREE.BoxGeometry(.03, .64, .03).rotateZ(.8).translate(0, .57, .28).rotateY(i * Math.PI / 2), '#8a5c33'), paint(new THREE.BoxGeometry(.68, .2, .035).translate(0, 1.28, .33).rotateY(i * Math.PI / 2), WICKER)]), box(.74, .05, .74, '#8a5c33', 0, 1.16, 0), ...[[-.27, -.27], [.27, -.27], [-.27, .27], [.27, .27]].map(([x, z]) => box(.05, .42, .05, '#6b4325', x, 1.5, z)), paint(jitter(new THREE.ConeGeometry(.6, .5, 10, 2), .02).translate(0, 1.92, 0), '#c0984f', (c, y) => c.multiplyScalar(.35 + y * .34)), ...longShield(WOAD).map((g) => g.scale(.8, .8, .8).translate(0, 1.42, .28))]) },
  11: { tall: .3, body: () => mergeGeometries([...[[-.48, -.26], [.48, -.26], [-.48, .26], [.48, .26]].map(([x, z]) => box(.06, .44, .06, '#6b4325', x, .22, z)), box(1, .38, .05, WICKER, 0, .2, -.27), roof(1.2, .4, .8, '#c0984f', 0, .44, 0), ...[-.3, .3].flatMap((x) => wheelX(.18, 0, 0, 0).map((g) => g.rotateY(Math.PI / 2).rotateX(-.2).translate(x, .19, .36))), box(.3, .05, .3, '#7a4e2b', 0, .22, .1), box(.04, .04, .5, '#7a4e2b', 0, .2, .3), tube(.015, .015, .8, 4, '#6b4528', .53, .7, .3), box(.2, .16, .015, MOSS, .63, 1.0, .3), ball(.04, GOLD, .53, 1.12, .3)]) },
  12: { tall: .15, body: () => mergeGeometries(roundhouse(.42, WOAD)) },
};
export const greatHouse = () => mergeGeometries([tube(.96, 1.0, .1, 12, '#8f7a50', 0, .07, 0), ...roundhouse(.74, WOAD).map((g) => g.translate(0, .1, 0)), ...[-1, 1].flatMap((k) => [tube(.04, .05, 1.0, 6, '#6b4325', k * .3, .6, .78), ball(.06, GOLD, k * .3, 1.13, .78), ...longShield(k > 0 ? '#a8322f' : WOAD).map((g) => g.translate(k * .52, .55, .55))]), box(.7, .07, .07, '#6b4325', 0, .98, .78), box(.2, .16, .16, '#e4dcc8', 0, 1.1, .8), ...[-1, 1].map((k) => box(.2, .035, .035, '#e4dcc8', k * .16, 1.2, .8, 0, k * .7)), tube(.014, .014, 1.25, 4, '#6b4528', .66, 1.35, -.5), tube(.03, .04, .9, 5, '#8a5c33', .66, .5, -.5)]);
export const greatLight = () => mergeGeometries([box(.26, .38, .03, '#ffffff', 0, .33, .72), ...[-1.1, 1.1].map((a) => box(.09, .1, .03, '#ffffff', Math.sin(a) * .68, .42, Math.cos(a) * .68, a))]);
export const smallHut = () => mergeGeometries(roundhouse(.36, MOSS));
/// A carved post with a horse's head, the beast on Iceni coins.
export const horsePost = () => mergeGeometries([tube(.2, .24, .08, 8, '#9a8f7e', 0, .04, 0), box(.11, .95, .11, '#6b4325', 0, .52, 0), ...[.35, .6].map((y) => box(.13, .04, .13, WOAD, 0, y, 0)), paint(new THREE.BoxGeometry(.12, .3, .16).rotateX(.35).translate(0, 1.08, .04), '#8a5c33'), paint(new THREE.BoxGeometry(.11, .13, .3).rotateX(.3).translate(0, 1.22, .16), '#8a5c33'), box(.03, .28, .06, GOLD, 0, 1.16, -.07), cone(.025, .09, 4, '#8a5c33', -.035, 1.34, .06), cone(.025, .09, 4, '#8a5c33', .035, 1.34, .06)]);
/// What was left of the Roman town: a wall with its door burnt out, and a fallen roof.
export const romanRuin = () => mergeGeometries([box(.5, .36, .08, '#d9c7a4', -.08, .18, 0), box(.16, .24, .09, '#2a211e', -.1, .12, 0), box(.16, .56, .08, '#c9b591', -.32, .28, 0), box(.08, .26, .4, '#cbb791', -.36, .13, .2), box(.1, .1, .09, '#4a3a34', .1, .36, 0), paint(new THREE.BoxGeometry(.4, .03, .3).rotateZ(.35).translate(.12, .12, .26), '#a5533a'), paint(new THREE.BoxGeometry(.03, .5, .03).rotateX(.7).translate(.02, .22, .2), '#3d2f2a')]);

// --- Relics, one for each battle, about as tall as half a soldier and centred on the ground ---
const VERDIGRIS = '#5f8f78', OLD_BRONZE = '#a9783a';
export const relics = [
  // The sword of Fierbois, point down: rust in places, five crosses near the hilt.
  () => mergeGeometries([box(.085, .62, .025, '#dfe7ee', 0, .36, 0), paint(new THREE.ConeGeometry(.06, .12, 4).rotateY(Math.PI / 4).scale(1, 1, .3).rotateX(Math.PI).translate(0, 0, 0), '#dfe7ee'), box(.02, .5, .03, '#a9b6c2', 0, .38, 0), box(.086, .06, .027, '#a4633a', 0, .2, 0), box(.05, .04, .028, '#a4633a', .015, .45, 0),
    ...[.3, .37, .44, .51, .58].flatMap((y) => [box(.012, .045, .034, GOLD, 0, y, 0), box(.034, .012, .034, GOLD, 0, y + .006, 0)]), box(.32, .045, .055, GOLD, 0, .69, 0), tube(.024, .024, .17, 6, '#6b2f2a', 0, .79, 0), ball(.045, GOLD, 0, .9, 0)]),
  // The chariot Darius left behind.
  () => mergeGeometries([box(.46, .05, .42, '#6b4325', 0, .2, 0), box(.46, .3, .04, PURPLE, 0, .36, .2), ...[-.22, .22].map((x) => box(.04, .24, .38, PURPLE, x, .33, 0)), box(.5, .035, .05, GOLD, 0, .52, .2), ...[-.22, .22].map((x) => box(.05, .035, .4, GOLD, x, .46, 0)), box(.1, .12, .02, GOLD, 0, .37, .225),
    ...[-.29, .29].flatMap((x) => [paint(new THREE.TorusGeometry(.19, .028, 5, 12).rotateY(Math.PI / 2).translate(x, .2, 0), GOLD), ...[0, 1, 2].map((i) => paint(new THREE.BoxGeometry(.02, .36, .025).rotateX(i * Math.PI / 3).translate(x, .2, 0), '#8a5c33'))]), box(.035, .035, .5, '#6b4325', 0, .19, .44)]),
  // The eagle of a legion, on what is left of its pole.
  () => mergeGeometries([tube(.022, .022, .62, 5, '#6b4528', 0, .31, 0), box(.16, .04, .06, GOLD, 0, .62, 0), ball(.075, GOLD, 0, .72, 0), box(.06, .07, .09, GOLD, 0, .82, .04), cone(.02, .06, 4, '#fff1b8', 0, .82, .1), ...[-1, 1].flatMap((k) => [box(.2, .05, .05, GOLD, k * .13, .78, 0, 0, k * .7), box(.12, .04, .05, '#d9a835', k * .16, .73, 0, 0, k * .7)]), tube(.07, .07, .025, 9, GOLD, 0, .45, 0), tube(.055, .055, .025, 9, OLD_BRONZE, 0, .36, 0)]),
  // A paiza: a tablet with a ring to hang it by.
  () => mergeGeometries([box(.25, .58, .045, '#d8dde4', 0, .36, 0), box(.29, .05, .055, GOLD, 0, .08, 0), box(.29, .05, .055, GOLD, 0, .64, 0), paint(new THREE.TorusGeometry(.075, .02, 5, 11).translate(0, .75, 0), GOLD), ...[-1, 1].flatMap((k) => [.18, .27, .36, .45, .54].map((y, i) => box(i % 2 ? .05 : .11, .022, .01, '#8a6a1e', i % 2 ? .02 : 0, y, k * .025)))]),
  // The bronze head of an emperor, torn off at the neck and green with age.
  () => mergeGeometries([tube(.1, .13, .16, 7, OLD_BRONZE, 0, .1, 0), box(.3, .34, .3, VERDIGRIS, 0, .36, 0), box(.32, .1, .32, OLD_BRONZE, 0, .54, 0), ...[-.11, -.04, .03, .1].map((x, i) => box(.05, .06, .03, OLD_BRONZE, x, .49 - (i % 2) * .015, .155)), box(.05, .1, .06, VERDIGRIS, 0, .36, .17), ...[-.075, .075].flatMap((x) => [box(.06, .03, .02, '#1f2f2a', x, .41, .152), box(.08, .02, .03, OLD_BRONZE, x, .445, .155)]), box(.1, .022, .02, '#2e463c', 0, .27, .152), ...[-.17, .17].map((x) => box(.04, .09, .07, OLD_BRONZE, x, .37, 0))]),
];
