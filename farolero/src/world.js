// Mundo infinito: cada parcela se genera siempre igual a partir de su posición.

export const CHUNK = 20;

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const hash2 = (x, y) =>
  (Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ 0x5bd1e995) >>> 0;

// radio de choque por tipo (0 = solo decoración)
const SOLID = { tumba: 0.75, cruz: 0.5, ofrenda: 1.05, arbol: 0.6, maguey: 0.65, roca: 0.7 };

const cache = new Map();

export function chunkProps(cx, cz) {
  const key = cx + ',' + cz;
  const hit = cache.get(key);
  if (hit) return hit;
  const rand = rng(hash2(cx, cz));
  const list = [];
  const ox = cx * CHUNK, oz = cz * CHUNK;
  const place = (type, gap, tries = 8) => {
    for (let i = 0; i < tries; i++) {
      const x = ox + rand() * CHUNK, z = oz + rand() * CHUNK;
      if (Math.hypot(x, z) < 4.5) continue;                  // claro inicial
      if (list.some((p) => Math.hypot(p.x - x, p.z - z) < gap + p.gap)) continue;
      const s = 0.85 + rand() * 0.35;
      const face = type === 'tumba' || type === 'cruz' || type === 'ofrenda' || type === 'arco';
      list.push({ type, x, z, s, gap, rot: face ? (rand() - 0.5) * 0.5 : rand() * 6.28, r: (SOLID[type] || 0) * s });
      return;
    }
  };
  if (rand() < 0.45) place('arco', 2.6);
  if (rand() < 0.7) place('ofrenda', 1.6);
  const tombs = Math.floor(rand() * 4) + 1;
  for (let i = 0; i < tombs; i++) place(rand() < 0.55 ? 'tumba' : 'cruz', 1.3);
  if (rand() < 0.75) place('arbol', 1.5);
  if (rand() < 0.6) place('maguey', 1.2);
  if (rand() < 0.5) place('roca', 1.1);
  for (let i = 0; i < 3; i++) place('velas', 0.7);
  for (let i = 0; i < 16; i++) place('flor', 0.35);
  for (let i = 0; i < 16; i++) place('pasto', 0.2);
  if (cache.size > 400) cache.clear();
  const out = { all: list, solid: list.filter((p) => p.r > 0) };
  cache.set(key, out);
  return out;
}

// Saca a una entidad circular de los obstáculos cercanos.
export function pushOut(e, radius) {
  const cx = Math.floor(e.x / CHUNK), cz = Math.floor(e.z / CHUNK);
  const lx = e.x - cx * CHUNK, lz = e.z - cz * CHUNK;
  const x0 = lx < 2 ? -1 : 0, x1 = lx > CHUNK - 2 ? 1 : 0;
  const z0 = lz < 2 ? -1 : 0, z1 = lz > CHUNK - 2 ? 1 : 0;
  for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) {
    const solid = chunkProps(cx + i, cz + j).solid;
    for (let k = 0; k < solid.length; k++) {
      const p = solid[k];
      const dx = e.x - p.x, dz = e.z - p.z, min = p.r + radius;
      const d2 = dx * dx + dz * dz;
      if (d2 >= min * min) continue;
      const d = Math.sqrt(d2) || 0.001;
      e.x = p.x + (dx / d) * min;
      e.z = p.z + (dz / d) * min;
    }
  }
}
