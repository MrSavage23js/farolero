// Modelos low poly construidos con código. Cada pieza lleva su color, su brillo
// propio (aGlow) y su articulación (aLimb: amplitud, altura del eje, aleteo).
import * as T from '../vendor/three.js';
import { rng } from './world.js';

const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), V = new T.Vector3(), S = new T.Vector3();

const box = (x, y, z) => new T.BoxGeometry(x, y, z);
const cone = (r, h, n = 6) => new T.ConeGeometry(r, h, n);
const cyl = (a, b, h, n = 6) => new T.CylinderGeometry(a, b, h, n);
const ico = (r, d = 0) => new T.IcosahedronGeometry(r, d);
const oct = (r) => new T.OctahedronGeometry(r);

function part(geo, color, o = {}) {
  let g = geo.index ? geo.toNonIndexed() : geo;
  const { p = [0, 0, 0], r = [0, 0, 0], s = 1, glow = 0, limb = [0, 0, 0], jitter = 0, seed = 1 } = o;
  const pos = g.attributes.position;
  if (jitter) {
    // el mismo vértice se mueve igual en todas sus caras
    for (let i = 0; i < pos.count; i++) {
      const k = Math.round(pos.getX(i) * 91 + pos.getY(i) * 313 + pos.getZ(i) * 757) + seed * 1009;
      const q = rng(k);
      pos.setXYZ(i, pos.getX(i) + (q() - 0.5) * jitter, pos.getY(i) + (q() - 0.5) * jitter, pos.getZ(i) + (q() - 0.5) * jitter);
    }
  }
  S.set(...(Array.isArray(s) ? s : [s, s, s]));
  g.applyMatrix4(M.compose(V.set(...p), Q.setFromEuler(E.set(...r)), S));
  const n = pos.count, c = new T.Color(color), out = new T.BufferGeometry();
  const col = new Float32Array(n * 3), gl = new Float32Array(n).fill(glow), li = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { col.set([c.r, c.g, c.b], i * 3); li.set(limb, i * 3); }
  out.setAttribute('position', pos);
  out.setAttribute('color', new T.BufferAttribute(col, 3));
  out.setAttribute('aGlow', new T.BufferAttribute(gl, 1));
  out.setAttribute('aLimb', new T.BufferAttribute(li, 3));
  return out;
}
const bake = (parts) => { const g = T.mergeGeometries(parts); g.computeVertexNormals(); g.computeBoundingSphere(); return g; };

const FLAME = '#ffb648', BONE = '#eadfca', WAX = '#fff0d2';
const flame = (x, y, z, s = 1) => [
  part(oct(0.09), FLAME, { p: [x, y + 0.1 * s, z], s: [s, 1.9 * s, s], glow: 5 }),
];
const candle = (x, z, h, r = 0.09, color = WAX) => [
  part(cyl(r, r * 1.1, h, 6), color, { p: [x, h / 2, z], glow: 0.35 }), ...flame(x, h + 0.04, z, 0.9),
];
const marigold = (x, y, z, s = 1, c = '#ff8a12') => [
  part(ico(0.15), c, { p: [x, y, z], s: [s, s * 0.7, s], glow: 0.32 }),
  part(ico(0.09), '#ffc23d', { p: [x, y + 0.07 * s, z], s, glow: 0.45 }),
];

/* ---------- personajes ---------- */
function farolero() {
  const red = '#c5283d', cream = '#f3e2c0', teal = '#1f9d92', skin = '#a5673f', straw = '#c08a42', dark = '#2b2140';
  const leg = (x, a) => [
    part(box(0.17, 0.42, 0.19), '#e9dfcf', { p: [x, 0.32, 0], limb: [a, 0.55, 0] }),
    part(box(0.2, 0.1, 0.3), '#5b3524', { p: [x, 0.07, 0.04], limb: [a, 0.55, 0] }),
  ];
  return bake([
    ...leg(-0.14, 0.75), ...leg(0.14, -0.75),
    // sarape en franjas
    part(cyl(0.44, 0.52, 0.16, 8), red, { p: [0, 0.6, 0] }),
    part(cyl(0.38, 0.44, 0.12, 8), cream, { p: [0, 0.74, 0] }),
    part(cyl(0.33, 0.38, 0.12, 8), teal, { p: [0, 0.86, 0] }),
    part(cyl(0.26, 0.33, 0.14, 8), '#f0a12b', { p: [0, 0.99, 0] }),
    part(cyl(0.15, 0.26, 0.12, 8), red, { p: [0, 1.12, 0] }),
    // cabeza
    part(ico(0.23, 1), skin, { p: [0, 1.36, 0] }),
    part(box(0.2, 0.05, 0.06), dark, { p: [0, 1.29, 0.21] }),
    part(box(0.045, 0.06, 0.04), dark, { p: [-0.08, 1.4, 0.21] }),
    part(box(0.045, 0.06, 0.04), dark, { p: [0.08, 1.4, 0.21] }),
    // sombrero
    part(cyl(0.62, 0.5, 0.07, 10), straw, { p: [0, 1.53, 0] }),
    part(cyl(0.66, 0.62, 0.06, 10), '#d3a050', { p: [0, 1.59, 0] }),
    part(cyl(0.29, 0.31, 0.09, 8), red, { p: [0, 1.63, 0] }),
    part(cone(0.29, 0.42, 8), straw, { p: [0, 1.87, 0] }),
    // brazo, vara y farol
    part(box(0.13, 0.13, 0.42), skin, { p: [0.4, 0.98, 0.18], r: [-0.25, 0.2, 0] }),
    part(cyl(0.035, 0.045, 1.9, 5), '#6b4226', { p: [0.5, 1.05, 0.36], r: [0.12, 0, 0] }),
    part(box(0.05, 0.05, 0.42), '#6b4226', { p: [0.5, 1.97, 0.62] }),
    part(cone(0.18, 0.15, 6), '#3a2f4f', { p: [0.5, 1.83, 0.8] }),
    part(cyl(0.12, 0.14, 0.26, 6), '#ffc766', { p: [0.5, 1.63, 0.8], glow: 3.2 }),
    part(cyl(0.16, 0.16, 0.05, 6), '#3a2f4f', { p: [0.5, 1.48, 0.8] }),
  ]);
}

function calaca() {
  const cloth = '#6a43a8', eye = '#ff4d2e';
  return bake([
    part(box(0.1, 0.5, 0.12), BONE, { p: [-0.12, 0.27, 0], limb: [0.95, 0.52, 0] }),
    part(box(0.1, 0.5, 0.12), BONE, { p: [0.12, 0.27, 0], limb: [-0.95, 0.52, 0] }),
    part(box(0.34, 0.12, 0.2), cloth, { p: [0, 0.56, 0] }),
    part(box(0.1, 0.4, 0.1), BONE, { p: [0, 0.78, 0] }),
    part(box(0.42, 0.07, 0.24), BONE, { p: [0, 0.76, 0.02] }),
    part(box(0.48, 0.07, 0.26), BONE, { p: [0, 0.89, 0.02] }),
    part(cone(0.34, 0.26, 6), cloth, { p: [0, 1.02, 0] }),
    part(box(0.09, 0.09, 0.52), BONE, { p: [-0.29, 0.96, 0.24], r: [-0.1, 0, 0], limb: [0, 0, 0] }),
    part(box(0.09, 0.09, 0.52), BONE, { p: [0.29, 0.9, 0.24], r: [0.1, 0, 0] }),
    part(ico(0.33, 1), '#fbf3e2', { p: [0, 1.34, 0], s: [1, 0.95, 0.98], glow: 0.12 }),
    part(box(0.24, 0.12, 0.2), '#f7eeda', { p: [0, 1.12, 0.09] }),
    part(oct(0.095), '#1c1236', { p: [-0.12, 1.36, 0.27] }), part(oct(0.05), eye, { p: [-0.12, 1.36, 0.34], glow: 3 }),
    part(oct(0.095), '#1c1236', { p: [0.12, 1.36, 0.27] }), part(oct(0.05), eye, { p: [0.12, 1.36, 0.34], glow: 3 }),
    part(box(0.05, 0.02, 0.3), '#e23b86', { p: [0, 1.57, 0.06] }),
    ...marigold(0.21, 1.52, 0.04, 0.85, '#ff3d7f'),
  ]);
}

function murcielago() {
  const c = '#8d2c6b', d = '#d4488e';
  const wing = (s) => {
    const g = new T.BufferGeometry();
    const v = (a) => a.map(([x, y, z]) => [x * s, y, z]).flat();
    let tri = [[0.1, 0, 0.16], [0.62, 0.05, 0.2], [0.1, 0, -0.18], [0.62, 0.05, 0.2], [0.55, 0, -0.2], [0.1, 0, -0.18], [0.62, 0.05, 0.2], [1.0, 0, -0.12], [0.55, 0, -0.2]];
    g.setAttribute('position', new T.Float32BufferAttribute([...v(tri), ...v([...tri].reverse())], 3));
    return part(g, d, { p: [0, 1.25, 0], limb: [0, 0, 0.75], glow: 0.15 });
  };
  return bake([
    part(ico(0.2, 0), c, { p: [0, 1.25, 0], s: [1, 1, 1.35] }),
    part(cone(0.07, 0.2, 4), c, { p: [-0.1, 1.47, 0.1] }), part(cone(0.07, 0.2, 4), c, { p: [0.1, 1.47, 0.1] }),
    part(oct(0.05), '#ffe14d', { p: [-0.08, 1.3, 0.26], glow: 3 }), part(oct(0.05), '#ffe14d', { p: [0.08, 1.3, 0.26], glow: 3 }),
    wing(1), wing(-1),
  ]);
}

function anima() {
  const a = '#37c9c4', b = '#1d7f94';
  return bake([
    part(cone(0.44, 1.2, 7), a, { p: [0, 0.95, 0], glow: 0.55, jitter: 0.06 }),
    part(cone(0.34, 0.5, 7), b, { p: [0, 0.35, -0.1], r: [Math.PI - 0.3, 0, 0], glow: 0.4 }),
    part(ico(0.27, 1), '#0b1c33', { p: [0, 1.38, 0.1] }),
    part(ico(0.31, 0), a, { p: [0, 1.46, -0.04], glow: 0.6 }),
    part(oct(0.07), '#eaffff', { p: [-0.1, 1.4, 0.36], glow: 3.4 }), part(oct(0.07), '#eaffff', { p: [0.1, 1.4, 0.36], glow: 3.4 }),
    part(cone(0.1, 0.5, 5), a, { p: [-0.42, 1.0, 0.25], r: [1.2, 0, 0.4], glow: 0.6 }),
    part(cone(0.1, 0.5, 5), a, { p: [0.42, 1.0, 0.25], r: [1.2, 0, -0.4], glow: 0.6 }),
  ]);
}

function gargola() {
  const s = '#7d86a8', d = '#565d80', crack = '#ff6a2b';
  return bake([
    part(box(0.38, 0.55, 0.42), d, { p: [-0.32, 0.28, 0], limb: [0.45, 0.6, 0], jitter: 0.08 }),
    part(box(0.38, 0.55, 0.42), d, { p: [0.32, 0.28, 0], limb: [-0.45, 0.6, 0], jitter: 0.08, seed: 2 }),
    part(new T.DodecahedronGeometry(0.75), s, { p: [0, 1.15, 0], s: [1.1, 0.95, 0.85], jitter: 0.12 }),
    part(new T.DodecahedronGeometry(0.34), d, { p: [-0.92, 1.0, 0.1], s: [1, 1.5, 1], jitter: 0.08, limb: [-0.3, 1.4, 0] }),
    part(new T.DodecahedronGeometry(0.34), d, { p: [0.92, 1.0, 0.1], s: [1, 1.5, 1], jitter: 0.08, limb: [0.3, 1.4, 0] }),
    part(box(0.55, 0.42, 0.45), s, { p: [0, 1.85, 0.25], jitter: 0.08 }),
    part(cone(0.12, 0.42, 5), d, { p: [-0.28, 2.15, 0.15], r: [0, 0, 0.45] }), part(cone(0.12, 0.42, 5), d, { p: [0.28, 2.15, 0.15], r: [0, 0, -0.45] }),
    part(oct(0.09), crack, { p: [-0.14, 1.9, 0.49], glow: 3 }), part(oct(0.09), crack, { p: [0.14, 1.9, 0.49], glow: 3 }),
    part(box(0.07, 0.5, 0.05), crack, { p: [0.1, 1.2, 0.68], r: [0, 0, 0.5], glow: 2 }),
    part(box(0.06, 0.3, 0.05), crack, { p: [-0.12, 1.05, 0.68], r: [0, 0, -0.7], glow: 2 }),
  ]);
}

function nahual() {
  // jaguar de obsidiana con manchas encendidas
  const b = '#2c2350', d = '#1b1638', g = '#ff8a1f', e = '#7dffcf';
  const leg = (x, z, a) => [
    part(box(0.3, 0.85, 0.36), b, { p: [x, 0.45, z], limb: [a, 0.95, 0], jitter: 0.06 }),
    part(box(0.36, 0.18, 0.5), d, { p: [x, 0.1, z + 0.08], limb: [a, 0.95, 0] }),
  ];
  const spots = [];
  const q = rng(8);
  for (let i = 0; i < 16; i++) {
    const side = i % 2 ? 1 : -1, z = -1.05 + q() * 1.9, y = 1.1 + q() * 0.6;
    spots.push(part(oct(0.09 + q() * 0.05), g, { p: [side * 0.56, y, z], s: [0.5, 1, 1.3], glow: 2.2 }));
  }
  for (let i = 0; i < 7; i++) spots.push(part(oct(0.1), g, { p: [(q() - 0.5) * 0.5, 1.93, -0.95 + i * 0.27], s: [1.2, 0.5, 1], glow: 2.2 }));
  return bake([
    ...leg(-0.38, 0.75, 0.8), ...leg(0.38, 0.75, -0.8), ...leg(-0.38, -0.85, -0.8), ...leg(0.38, -0.85, 0.8),
    part(box(1.05, 0.95, 2.3), b, { p: [0, 1.4, -0.05], jitter: 0.14 }),
    part(box(0.85, 0.75, 0.75), b, { p: [0, 1.85, 1.35], jitter: 0.1 }),
    part(box(0.5, 0.34, 0.4), d, { p: [0, 1.68, 1.82] }),
    part(cone(0.08, 0.26, 4), '#fff3d6', { p: [-0.16, 1.45, 1.95], r: [Math.PI, 0, 0], glow: 0.4 }),
    part(cone(0.08, 0.26, 4), '#fff3d6', { p: [0.16, 1.45, 1.95], r: [Math.PI, 0, 0], glow: 0.4 }),
    part(oct(0.12), e, { p: [-0.24, 2.0, 1.72], glow: 4 }), part(oct(0.12), e, { p: [0.24, 2.0, 1.72], glow: 4 }),
    part(cone(0.17, 0.34, 4), b, { p: [-0.32, 2.33, 1.25] }), part(cone(0.17, 0.34, 4), b, { p: [0.32, 2.33, 1.25] }),
    // penacho
    ...[-2, -1, 0, 1, 2].map((i) => part(cone(0.14, 1.0, 4), ['#e0355f', '#ff9d1f', '#24c9a8', '#ff9d1f', '#e0355f'][i + 2], { p: [i * 0.24, 2.65 - Math.abs(i) * 0.12, 0.95], r: [-0.45, 0, -i * 0.24], glow: 0.6 })),
    part(box(0.16, 0.16, 1.1), b, { p: [0, 1.75, -1.6], r: [0.5, 0, 0] }),
    part(ico(0.2), g, { p: [0, 2.05, -2.1], glow: 2.4 }),
    ...spots,
  ]);
}

function xolo() {
  const a = '#3fe0c0', d = '#1f9f94';
  const leg = (x, z, s) => part(box(0.1, 0.42, 0.12), d, { p: [x, 0.22, z], limb: [s, 0.45, 0], glow: 0.7 });
  return bake([
    leg(-0.13, 0.28, 1), leg(0.13, 0.28, -1), leg(-0.13, -0.3, -1), leg(0.13, -0.3, 1),
    part(box(0.36, 0.34, 0.85), a, { p: [0, 0.6, 0], glow: 0.7, jitter: 0.05 }),
    part(box(0.3, 0.3, 0.32), a, { p: [0, 0.9, 0.5], glow: 0.8 }), part(box(0.17, 0.15, 0.24), d, { p: [0, 0.83, 0.74], glow: 0.8 }),
    part(cone(0.08, 0.34, 4), a, { p: [-0.12, 1.2, 0.44], glow: 0.9 }), part(cone(0.08, 0.34, 4), a, { p: [0.12, 1.2, 0.44], glow: 0.9 }),
    part(oct(0.045), '#ffffff', { p: [-0.09, 0.95, 0.67], glow: 4 }), part(oct(0.045), '#ffffff', { p: [0.09, 0.95, 0.67], glow: 4 }),
    part(cone(0.05, 0.5, 4), a, { p: [0, 0.85, -0.58], r: [-0.7, 0, 0], glow: 0.8 }),
    ...marigold(0, 0.8, 0.28, 0.9),
  ]);
}

/* ---------- escenario ---------- */
const STONE = '#8f93b3', STONE2 = '#6d7196', WOOD = '#6a4330';
const wreath = (y, z, r, s = 0.7) => Array.from({ length: 8 }, (_, i) => marigold(Math.cos(i * 0.785) * r, y + Math.sin(i * 0.785) * r, z, s)).flat();

function tumba() {
  return bake([
    part(box(1.15, 0.22, 1.7), STONE2, { p: [0, 0.11, 0.35], jitter: 0.05 }),
    part(box(0.95, 0.14, 1.4), STONE, { p: [0, 0.28, 0.4], jitter: 0.04 }),
    part(box(0.95, 1.0, 0.24), STONE, { p: [0, 0.75, -0.42], jitter: 0.05 }),
    part(cyl(0.475, 0.475, 0.24, 10), STONE, { p: [0, 1.25, -0.42], r: [Math.PI / 2, 0, 0] }),
    part(box(0.12, 0.5, 0.05), STONE2, { p: [0, 1.12, -0.28] }), part(box(0.36, 0.12, 0.05), STONE2, { p: [0, 1.2, -0.28] }),
    ...marigold(-0.32, 0.42, 0.8, 1.1), ...marigold(0.3, 0.42, 0.9, 1.2), ...marigold(0, 0.42, 0.6, 1), ...marigold(-0.1, 0.42, 1.0, 0.9),
  ]);
}
function cruz() {
  return bake([
    part(box(0.95, 0.3, 0.75), STONE2, { p: [0, 0.15, 0], jitter: 0.06 }), part(box(0.65, 0.25, 0.5), STONE, { p: [0, 0.42, 0], jitter: 0.05 }),
    part(box(0.24, 1.5, 0.2), STONE, { p: [0, 1.2, 0], jitter: 0.04 }), part(box(0.95, 0.24, 0.2), STONE, { p: [0, 1.45, 0], jitter: 0.04 }),
    ...wreath(1.45, 0.16, 0.27, 0.6),
  ]);
}
function ofrenda() {
  const pink = '#e23b86', purple = '#7a3fb5';
  const parts = [
    part(box(2.0, 0.45, 1.3), purple, { p: [0, 0.23, 0.1] }), part(box(1.6, 0.45, 0.9), pink, { p: [0, 0.68, -0.08] }), part(box(1.15, 0.4, 0.5), purple, { p: [0, 1.1, -0.25] }),
    part(box(2.02, 0.07, 1.32), '#ffd9a0', { p: [0, 0.46, 0.1] }), part(box(1.62, 0.07, 0.92), '#ffd9a0', { p: [0, 0.91, -0.08] }),
    part(box(0.42, 0.52, 0.06), '#d9a441', { p: [0, 1.56, -0.25], r: [-0.1, 0, 0] }), part(box(0.32, 0.42, 0.06), '#3d3560', { p: [0, 1.56, -0.22], r: [-0.1, 0, 0] }),
  ];
  // arco de flores
  for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI; parts.push(...marigold(Math.cos(a) * 0.98, 0.95 + Math.sin(a) * 1.35, -0.32, 1.05, i % 3 ? '#ff8a12' : '#e0355f')); }
  for (const [x, y, z, h] of [[-0.8, 0.49, 0.55, 0.32], [0.8, 0.49, 0.55, 0.36], [-0.45, 0.49, 0.6, 0.22], [0.42, 0.49, 0.6, 0.24], [-0.62, 0.94, 0.2, 0.3], [0.62, 0.94, 0.2, 0.26], [-0.38, 1.3, -0.15, 0.24], [0.38, 1.3, -0.15, 0.28]])
    parts.push(part(cyl(0.07, 0.08, h, 6), WAX, { p: [x, y + h / 2, z], glow: 0.35 }), ...flame(x, y + h + 0.03, z, 0.8));
  parts.push(part(ico(0.15, 1), '#fff6e4', { p: [0, 1.08, 0.15] }), part(oct(0.035), '#e23b86', { p: [-0.05, 1.1, 0.29], glow: 1 }), part(oct(0.035), '#24c9a8', { p: [0.05, 1.1, 0.29], glow: 1 }));
  return bake(parts);
}
function arbol() {
  const parts = [part(cyl(0.2, 0.4, 1.5, 6), WOOD, { p: [0, 0.75, 0], jitter: 0.1 })];
  const branch = (x, y, z, rx, rz, len, r, depth, q) => {
    E.set(rx, 0, rz);
    const dir = new T.Vector3(0, 1, 0).applyEuler(E);
    parts.push(part(cyl(r * 0.55, r, len, 5), WOOD, { p: [x + dir.x * len / 2, y + dir.y * len / 2, z + dir.z * len / 2], r: [rx, 0, rz] }));
    if (depth) for (let i = 0; i < 2; i++) branch(x + dir.x * len, y + dir.y * len, z + dir.z * len, rx + (q() - 0.5) * 1.5, rz + (i ? 0.6 : -0.6) + (q() - 0.5) * 0.5, len * 0.72, r * 0.6, depth - 1, q);
  };
  const q = rng(21);
  branch(0, 1.4, 0, 0.1, 0.55, 1.1, 0.19, 2, q); branch(0, 1.4, 0, -0.35, -0.5, 1.2, 0.19, 2, q); branch(0, 1.4, 0, 0.6, -0.05, 0.95, 0.16, 1, q);
  // frascos con luz colgando
  for (const [x, y, z] of [[-0.95, 2.0, 0.2], [0.95, 1.9, -0.25], [0.15, 2.1, 0.85]])
    parts.push(part(box(0.02, 0.4, 0.02), '#cbb58a', { p: [x, y + 0.3, z] }), part(cyl(0.09, 0.09, 0.2, 6), '#ffd27a', { p: [x, y, z], glow: 2.2 }));
  return bake(parts);
}
function maguey() {
  const parts = [];
  for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 9 - ring * 3; i++) {
    const n = 9 - ring * 3, a = (i / n) * 6.283 + ring * 0.4, tilt = ring ? 0.4 : 0.95, len = ring ? 1.25 : 1.15;
    parts.push(part(cone(0.16, len, 4), i % 2 ? '#3b8f86' : '#2f7a78', { p: [Math.sin(a) * Math.sin(tilt) * len * 0.5, Math.cos(tilt) * len * 0.5 + 0.08, Math.cos(a) * Math.sin(tilt) * len * 0.5], r: [tilt * Math.cos(a), 0, -tilt * Math.sin(a)], s: [1, 1, 0.55] }));
  }
  return bake(parts);
}
const roca = () => bake([
  part(new T.DodecahedronGeometry(0.62), STONE2, { p: [0, 0.32, 0], s: [1.15, 0.8, 1], jitter: 0.16 }),
  part(new T.DodecahedronGeometry(0.34), STONE, { p: [0.62, 0.18, 0.35], jitter: 0.1 }),
]);
const velas = () => bake([
  part(cyl(0.42, 0.46, 0.05, 8), '#c98a4a', { p: [0, 0.03, 0] }),
  ...candle(0, 0, 0.55, 0.1), ...candle(0.24, 0.1, 0.34, 0.09, '#ffd6e2'), ...candle(-0.2, 0.17, 0.26, 0.09), ...candle(-0.12, -0.24, 0.42, 0.08, '#d8f3e6'),
]);
const flor = () => bake([
  part(cone(0.13, 0.26, 5), '#2f7d52', { p: [0, 0.13, 0] }), ...marigold(0, 0.3, 0, 1.25),
  part(cone(0.1, 0.2, 5), '#2f7d52', { p: [0.27, 0.1, 0.1] }), ...marigold(0.27, 0.23, 0.1, 0.95, '#ffa21f'),
  part(cone(0.1, 0.2, 5), '#2f7d52', { p: [-0.18, 0.1, 0.22] }), ...marigold(-0.18, 0.22, 0.22, 0.85),
]);
const pasto = () => bake([0, 1, 2, 3, 4].map((i) => part(cone(0.045, 0.36 + (i % 3) * 0.1, 3), i % 2 ? '#3d6f74' : '#2d5866', { p: [Math.cos(i * 1.3) * 0.14, 0.18, Math.sin(i * 1.3) * 0.14], r: [Math.sin(i * 1.3) * 0.35, 0, -Math.cos(i * 1.3) * 0.35] })));

function arco() {
  // dos postes con papel picado y focos
  const cols = ['#ff3d7f', '#ffc21f', '#2fd6b4', '#a35bff', '#ff7a2b', '#3fb0ff'];
  const parts = [];
  for (const x of [-2.4, 2.4]) {
    parts.push(part(cyl(0.07, 0.1, 3.0, 6), WOOD, { p: [x, 1.5, 0] }), ...marigold(x, 3.02, 0, 1.5), ...marigold(x, 0.12, 0.16, 1.2), ...marigold(x + 0.18, 0.1, -0.1, 1));
  }
  for (let i = 0; i < 9; i++) {
    const u = (i + 0.5) / 9, x = -2.4 + u * 4.8, sag = Math.sin(u * Math.PI) * 0.55, y = 2.9 - sag;
    const slope = Math.cos(u * Math.PI) * 0.36;
    parts.push(part(box(0.55, 0.02, 0.02), '#e9d9b0', { p: [x, y, 0], r: [0, 0, -slope] }));
    parts.push(part(box(0.44, 0.36, 0.015), cols[i % 6], { p: [x, y - 0.2, 0], r: [0.12, 0, -slope], glow: 0.55 }));
    for (const k of [-0.15, 0, 0.15]) parts.push(part(cone(0.07, 0.13, 3), cols[i % 6], { p: [x + k, y - 0.44, 0.02], r: [Math.PI, 0, 0], s: [1, 1, 0.12], glow: 0.55 }));
    if (i) parts.push(part(oct(0.07), '#ffdf94', { p: [x - 0.27, y + 0.04, 0.04], glow: 4 }));
  }
  return bake(parts);
}

/* ---------- objetos ---------- */
const petalo = (c) => () => bake([0, 1, 2, 3, 4].map((i) => part(oct(0.15), c, { p: [Math.cos(i * 1.257) * 0.13, 0, Math.sin(i * 1.257) * 0.13], r: [0, -i * 1.257, 0.35], s: [1, 0.35, 0.6], glow: 1.1 })).concat(part(ico(0.08), '#fff0b0', { p: [0, 0.05, 0], glow: 2 })));
const pan = () => bake([
  part(ico(0.3, 1), '#d99a52', { s: [1, 0.6, 1], glow: 0.7 }), part(cyl(0.05, 0.05, 0.62, 5), '#f4cf97', { p: [0, 0.16, 0], r: [0, 0, 1.57], glow: 0.7 }),
  part(cyl(0.05, 0.05, 0.62, 5), '#f4cf97', { p: [0, 0.16, 0], r: [1.57, 0, 0], glow: 0.7 }), part(ico(0.1), '#fff0cf', { p: [0, 0.23, 0], glow: 1 }),
]);
const iman = () => bake([
  part(oct(0.3), '#ff3d66', { s: [1, 1.1, 0.5], glow: 1.4 }), part(oct(0.16), '#ffd75e', { p: [0, 0, 0.12], glow: 2 }), part(new T.TorusGeometry(0.36, 0.04, 4, 10), '#ffd75e', { glow: 1.6 }),
]);
const veladora = () => bake([
  part(cyl(0.17, 0.14, 0.42, 8), '#ff5c4a', { p: [0, 0, 0], glow: 1.0 }), part(cyl(0.18, 0.18, 0.05, 8), '#ffd27a', { p: [0, 0.2, 0], glow: 1.2 }), ...flame(0, 0.26, 0, 1.6),
]);
const cohete = () => bake([
  part(cyl(0.09, 0.09, 0.5, 6), '#ff3d7f', { glow: 1.2 }), part(cone(0.13, 0.22, 6), '#ffd75e', { p: [0, -0.35, 0], r: [Math.PI, 0, 0], glow: 1.6 }), part(cyl(0.02, 0.02, 0.8, 4), '#ffe6b0', { p: [0.08, 0.5, 0], glow: 0.8 }), ...flame(0, 0.3, 0, 2),
]);

export const MODELS = {
  farolero, calaca, murcielago, anima, gargola, nahual, xolo,
  tumba, cruz, ofrenda, arbol, maguey, roca, velas, flor, pasto, arco,
  petalo1: petalo('#ff8a12'), petalo2: petalo('#ff3d7f'), petalo3: petalo('#b06bff'), pan, iman, veladora, cohete, sagrario: ofrenda,
};

/* ---------- material común ---------- */
// Lambert con facetas planas + brillo por vértice + articulación + destello al recibir daño.
export function makeMaterial({ instanced = false } = {}) {
  const m = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const u = { uAnim: { value: new T.Vector2() } };
  m.userData.u = u;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float aGlow; attribute vec3 aLimb;
        ${instanced ? 'attribute vec2 iAnim;' : 'uniform vec2 uAnim;'}
        varying float vGlow; varying float vFlash;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec2 an = ${instanced ? 'iAnim' : 'uAnim'};
        vGlow = aGlow; vFlash = an.y;
        float sw = sin(an.x);
        transformed.z += sw * aLimb.x * (aLimb.y - position.y);
        transformed.y += max(0.0, cos(an.x) * sign(aLimb.x)) * abs(aLimb.x) * 0.12;
        transformed.y += sin(an.x * 1.6) * abs(position.x) * aLimb.z;`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vGlow; varying float vFlash;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * vGlow * 0.62 + vec3(1.0, 0.85, 0.7) * vFlash;');
  };
  m.customProgramCacheKey = () => 'farol' + instanced;
  return m;
}
