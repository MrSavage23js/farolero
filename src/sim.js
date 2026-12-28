// Reglas de la partida. Sin DOM ni Three.js: también corre en Node.
// La vista lee el estado y vacía `run.events` en cada cuadro.

import { RUN, PLAYER, ENEMIES, WEAPONS, PASSIVES, SPAWN_TABLE, EVENTS, xpForLevel, hpScale, spawnRate } from './config.js';
import { rng, pushOut } from './world.js';

const TAU = Math.PI * 2;

export function createRun(seed = 1, altar = {}) {
  const hp = PLAYER.hp + (altar.vida || 0) * 10;
  const run = {
    phase: 'play', time: 0, rand: rng(seed), events: [], nextId: 1,
    player: {
      x: 0, z: 0, dirX: 0, dirZ: 1, vx: 0, vz: 0, hp, maxHp: hp,
      invuln: 0, dash: 0, dashCd: 0, level: 1, xp: 0, need: xpForLevel(1),
    },
    altar, revives: altar.otra || 0,
    weapons: [], passives: {}, choices: [], pending: 0, rerolls: PLAYER.rerolls,
    enemies: [], bolts: [], shots: [], gems: [], rockets: [], dogs: [],
    orbit: 0, spawnAcc: 0, eventIndex: 0, bossDead: false,
    kills: 0, coins: 0, damage: {},
  };
  addWeapon(run, 'chispa');
  return run;
}

/* ---------- estadísticas derivadas ---------- */
const pas = (run, id) => run.passives[id] || 0;
export const stats = (run) => ({
  speed: PLAYER.speed * (1 + pas(run, 'huaraches') * 0.08 + (run.altar.paso || 0) * 0.04),
  dmg: 1 + pas(run, 'aceite') * 0.12 + (run.altar.fuerza || 0) * 0.05,
  rate: 1 + pas(run, 'ritmo') * 0.08,
  pickup: PLAYER.pickup * (1 + pas(run, 'iman') * 0.35 + (run.altar.iman || 0) * 0.15),
  armor: pas(run, 'sarape') * 2,
  regen: pas(run, 'pan') * 0.5,
});

/* ---------- mejoras ---------- */
function addWeapon(run, id) {
  const w = run.weapons.find((v) => v.id === id);
  if (w) w.level++;
  else run.weapons.push({ id, level: 1, t: 0.4 });
}

export function rollChoices(run) {
  const pool = [];
  for (const id in WEAPONS) {
    const own = run.weapons.find((w) => w.id === id);
    if (own ? own.level < WEAPONS[id].levels.length : run.weapons.length < PLAYER.maxWeapons)
      pool.push({ kind: 'weapon', id, level: own ? own.level + 1 : 1, w: own ? 1.5 : 1.2 });
  }
  const owned = Object.keys(run.passives).length;
  for (const id in PASSIVES) {
    const n = pas(run, id);
    if (n ? n < PASSIVES[id].max : owned < PLAYER.maxPassives)
      pool.push({ kind: 'passive', id, level: n + 1, w: 0.9 });
  }
  const out = [];
  while (out.length < 3 && pool.length) {
    let r = run.rand() * pool.reduce((a, c) => a + c.w, 0), i = 0;
    while (i < pool.length - 1 && (r -= pool[i].w) > 0) i++;
    out.push(pool.splice(i, 1)[0]);
  }
  if (out.length < 3) out.push({ kind: 'heal', id: 'atole' });
  if (out.length < 3) out.push({ kind: 'coins', id: 'monedas' });
  run.choices = out;
}

function openLevelUp(run) {
  run.pending--;
  run.phase = 'levelup';
  rollChoices(run);
}

export function reroll(run) {
  if (run.phase !== 'levelup' || run.rerolls <= 0) return false;
  run.rerolls--;
  rollChoices(run);
  return true;
}

export function choose(run, i) {
  const c = run.choices[i];
  if (run.phase !== 'levelup' || !c) return false;
  const p = run.player;
  if (c.kind === 'weapon') addWeapon(run, c.id);
  else if (c.kind === 'passive') {
    run.passives[c.id] = pas(run, c.id) + 1;
    if (c.id === 'corazon') { p.maxHp += 25; p.hp += 25; }
  } else if (c.kind === 'heal') p.hp = Math.min(p.maxHp, p.hp + 40);
  else run.coins += 25;
  run.choices = [];
  run.phase = 'play';
  p.invuln = Math.max(p.invuln, 0.6);
  if (run.pending > 0) openLevelUp(run);
  return true;
}

/* ---------- aparición ---------- */
export function spawnEnemy(run, type, x, z) {
  const c = ENEMIES[type];
  const hp = c.boss ? c.hp : c.hp * hpScale(run.time);
  const e = {
    id: run.nextId++, type, x, z, r: c.r, hp, maxHp: hp, speed: c.speed * (0.9 + run.rand() * 0.2),
    dir: 0, kx: 0, kz: 0, flash: 0, orbitCd: 0, slow: 0, age: run.rand() * 10,
    cd: 1.5 + run.rand() * 2, mode: 'chase', modeT: 3, cx: 0, cz: 0, dead: false,
  };
  run.enemies.push(e);
  return e;
}

function ringPos(run, a = run.rand() * TAU, r = RUN.spawnRadius) {
  return [run.player.x + Math.cos(a) * r, run.player.z + Math.sin(a) * r];
}

function pickType(run) {
  let row = SPAWN_TABLE[0];
  for (const s of SPAWN_TABLE) if (run.time >= s.from) row = s;
  const ids = Object.keys(row.w);
  let r = run.rand() * ids.reduce((a, k) => a + row.w[k], 0);
  for (const k of ids) if ((r -= row.w[k]) <= 0) return k;
  return ids[0];
}

function spawning(run, dt) {
  const finale = run.time >= RUN.duration;
  run.spawnAcc += spawnRate(Math.min(run.time, RUN.duration)) * (finale ? 0.45 : 1) * dt;
  while (run.spawnAcc >= 1) {
    run.spawnAcc--;
    if (run.enemies.length < RUN.maxEnemies) spawnEnemy(run, pickType(run), ...ringPos(run));
  }
  const ev = EVENTS[run.eventIndex];
  if (!ev || run.time < ev.at) return;
  run.eventIndex++;
  run.events.push({ t: 'notice', text: ev.text, boss: ev.type === 'boss' });
  if (ev.type === 'boss') spawnEnemy(run, ev.enemy, ...ringPos(run, undefined, 15));
  else if (ev.type === 'ring')
    for (let i = 0; i < ev.n; i++) spawnEnemy(run, ev.enemy, ...ringPos(run, (i / ev.n) * TAU, 15));
  else {
    const a = run.rand() * TAU;
    for (let i = 0; i < ev.n; i++) spawnEnemy(run, ev.enemy, ...ringPos(run, a + (run.rand() - 0.5) * 0.9, 17 + run.rand() * 6));
  }
}

/* ---------- daño ---------- */
export function hurtEnemy(run, e, base, source, knock = 0, fx = run.player.x, fz = run.player.z) {
  if (e.dead) return;
  const crit = run.rand() < PLAYER.critChance;
  const dmg = base * run.st.dmg * (crit ? 2 : 1);
  e.hp -= dmg;
  e.flash = 0.12;
  run.damage[source] = (run.damage[source] || 0) + dmg;
  if (knock && !ENEMIES[e.type].boss) {
    const dx = e.x - fx, dz = e.z - fz, d = Math.hypot(dx, dz) || 1;
    const k = knock * (e.type === 'gargola' ? 0.35 : 1);
    e.kx += (dx / d) * k; e.kz += (dz / d) * k;
  }
  run.events.push({ t: 'hit', x: e.x, z: e.z, dmg, crit, source });
  if (e.hp <= 0) killEnemy(run, e);
}

function killEnemy(run, e) {
  e.dead = true;
  const c = ENEMIES[e.type];
  run.kills++;
  if (run.kills % 10 === 0) run.coins++;
  run.events.push({ t: 'kill', x: e.x, z: e.z, type: e.type });
  if (c.boss) {
    run.coins += e.type === 'granNahual' ? 120 : 40;
    if (e.type === 'granNahual') { run.bossDead = true; return; }
    run.gems.push({ kind: 'ofrenda', x: e.x, z: e.z, v: 0, pull: 0 });
    return;
  }
  const r = run.rand();
  if (r < 0.006) run.gems.push({ kind: 'pan', x: e.x, z: e.z, v: 0, pull: 0 });
  else if (r < 0.009) run.gems.push({ kind: 'iman', x: e.x, z: e.z, v: 0, pull: 0 });
  else dropGem(run, e.x, e.z, c.xp);
}

function dropGem(run, x, z, v) {
  // Con muchos pétalos en el suelo, los nuevos se suman a uno existente.
  if (run.gems.length > 320) {
    const g = run.gems.find((q) => q.kind === 'xp');
    if (g) { g.v += v; return; }
  }
  run.gems.push({ kind: 'xp', x, z, v, pull: 0 });
}

function hurtPlayer(run, dmg) {
  const p = run.player;
  if (p.invuln > 0 || p.dash > 0) return;
  p.hp -= Math.max(1, dmg - run.st.armor);
  p.invuln = PLAYER.invuln;
  run.events.push({ t: 'hurt', x: p.x, z: p.z });
  if (p.hp > 0) return;
  if (run.revives > 0) {
    run.revives--;
    p.hp = p.maxHp * 0.5; p.invuln = 2.5;
    for (const e of run.enemies) if (Math.hypot(e.x - p.x, e.z - p.z) < 8) hurtEnemy(run, e, 80, 'otra', 12);
    run.events.push({ t: 'nova', x: p.x, z: p.z, r: 8 }, { t: 'notice', text: 'El agua te devolvió el camino' });
    return;
  }
  p.hp = 0;
  run.phase = 'dead';
  run.events.push({ t: 'dead' });
}

/* ---------- cuadrícula espacial ---------- */
const G = 48, CELL = 1.6;
const heads = new Int32Array(G * G);
let nexts = new Int32Array(1024);
let gx0 = 0, gz0 = 0;
const cellOf = (v, o) => Math.floor((v - o) / CELL);

function buildGrid(run) {
  gx0 = run.player.x - (G * CELL) / 2;
  gz0 = run.player.z - (G * CELL) / 2;
  heads.fill(-1);
  const en = run.enemies;
  if (nexts.length < en.length) nexts = new Int32Array(en.length * 2);
  for (let i = 0; i < en.length; i++) {
    const a = cellOf(en[i].x, gx0), b = cellOf(en[i].z, gz0);
    if (a < 0 || b < 0 || a >= G || b >= G) continue;
    nexts[i] = heads[b * G + a];
    heads[b * G + a] = i;
  }
}

// Llama a fn(enemigo) con cada enemigo vivo que toque el círculo. Si fn devuelve true, se detiene.
function near(run, x, z, r, fn) {
  const m = r + 1.9;
  const a0 = Math.max(0, cellOf(x - m, gx0)), a1 = Math.min(G - 1, cellOf(x + m, gx0));
  const b0 = Math.max(0, cellOf(z - m, gz0)), b1 = Math.min(G - 1, cellOf(z + m, gz0));
  for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++)
    for (let i = heads[b * G + a]; i >= 0; i = nexts[i]) {
      const e = run.enemies[i];
      if (e.dead) continue;
      const dx = e.x - x, dz = e.z - z, rr = r + e.r;
      if (dx * dx + dz * dz < rr * rr && fn(e)) return;
    }
}

function nearest(run, x, z, max, skip) {
  let best = null, bd = max * max;
  for (const e of run.enemies) {
    if (e.dead || (skip && skip.has(e.id))) continue;
    const d = (e.x - x) ** 2 + (e.z - z) ** 2;
    if (d < bd) { bd = d; best = e; }
  }
  return best;
}

/* ---------- movimiento de enemigos ---------- */
function moveEnemies(run, dt) {
  const p = run.player, en = run.enemies;
  for (let i = 0; i < en.length; i++) {
    const e = en[i], c = ENEMIES[e.type];
    e.age += dt;
    if (e.flash > 0) e.flash -= dt;
    if (e.orbitCd > 0) e.orbitCd -= dt;
    let dx = p.x - e.x, dz = p.z - e.z;
    let d = Math.hypot(dx, dz) || 0.001;
    if (d > RUN.despawnRadius) {
      [e.x, e.z] = ringPos(run, c.boss ? undefined : Math.atan2(p.dirZ, p.dirX) + (run.rand() - 0.5) * 2.4);
      continue;
    }
    dx /= d; dz /= d;
    let vx = dx, vz = dz, sp = e.speed * (1 - e.slow);
    if (e.slow > 0) e.slow = Math.max(0, e.slow - dt);

    if (e.type === 'murcielago') {
      const w = Math.sin(e.age * 3.1) * 0.7;
      vx = dx - dz * w; vz = dz + dx * w;
    } else if (e.type === 'anima') {
      const side = e.id % 2 ? 1 : -1;
      if (d < c.range) { vx = -dz * side * 0.6 - dx * (d < c.range * 0.65 ? 0.7 : 0); vz = dx * side * 0.6 - dz * (d < c.range * 0.65 ? 0.7 : 0); }
      e.cd -= dt;
      if (e.cd <= 0 && d < c.range * 1.5) {
        e.cd = c.shotCd;
        run.shots.push({ x: e.x, z: e.z, vx: dx * c.shotSpeed, vz: dz * c.shotSpeed, dmg: c.dmg, life: 5 });
        run.events.push({ t: 'shot' });
      }
    } else if (c.boss) {
      e.modeT -= dt;
      if (e.mode === 'chase' && e.modeT <= 0) { e.mode = 'aim'; e.modeT = 0.8; e.cx = dx; e.cz = dz; run.events.push({ t: 'growl' }); }
      else if (e.mode === 'aim') {
        sp = 0;
        if (e.modeT > 0.3) { e.cx = dx; e.cz = dz; }
        if (e.modeT <= 0) { e.mode = 'charge'; e.modeT = 0.85; }
      } else if (e.mode === 'charge') {
        vx = e.cx; vz = e.cz; sp = 13;
        if (e.modeT <= 0) {
          e.mode = 'chase';
          e.modeT = e.hp < e.maxHp / 2 ? 1.9 : 3.2;
          const off = run.rand() * TAU;
          for (let k = 0; k < c.shots; k++) {
            const a = off + (k / c.shots) * TAU;
            run.shots.push({ x: e.x, z: e.z, vx: Math.cos(a) * 5.2, vz: Math.sin(a) * 5.2, dmg: c.dmg * 0.55, life: 4 });
          }
          run.events.push({ t: 'slam', x: e.x, z: e.z });
        }
      }
    }

    // separación entre enemigos
    if (!c.boss) {
      let sx = 0, sz = 0, n = 0;
      const a = cellOf(e.x, gx0), b = cellOf(e.z, gz0);
      for (let bb = Math.max(0, b - 1); bb <= Math.min(G - 1, b + 1); bb++)
        for (let aa = Math.max(0, a - 1); aa <= Math.min(G - 1, a + 1); aa++)
          for (let j = heads[bb * G + aa]; j >= 0 && n < 10; j = nexts[j]) {
            if (j === i) continue;
            const o = en[j], ox = e.x - o.x, oz = e.z - o.z, m = e.r + o.r, q = ox * ox + oz * oz;
            if (q >= m * m) continue;
            const l = Math.sqrt(q) || 0.01, f = (m - l) / l;
            sx += (ox + (l < 0.02 ? 0.01 * (i % 2 ? 1 : -1) : 0)) * f; sz += oz * f; n++;
          }
      e.x += Math.max(-0.12, Math.min(0.12, sx * 0.35));
      e.z += Math.max(-0.12, Math.min(0.12, sz * 0.35));
    }
    e.x += (vx * sp + e.kx) * dt;
    e.z += (vz * sp + e.kz) * dt;
    const drag = Math.exp(-7 * dt);
    e.kx *= drag; e.kz *= drag;
    if (e.type !== 'murcielago' && e.type !== 'anima' && !c.boss) pushOut(e, e.r * 0.8);
    const want = e.mode === 'charge' || e.mode === 'aim' ? Math.atan2(e.cx, e.cz) : Math.atan2(dx, dz);
    e.dir += Math.atan2(Math.sin(want - e.dir), Math.cos(want - e.dir)) * Math.min(1, dt * 9);

    if (d < e.r + PLAYER.radius) hurtPlayer(run, c.dmg);
  }
}

/* ---------- armas ---------- */
function updateWeapons(run, dt) {
  const p = run.player, st = run.st;
  for (const w of run.weapons) {
    const c = WEAPONS[w.id].levels[w.level - 1];
    if (w.id === 'veladoras') {
      run.orbit += c.spin * st.rate * dt;
      for (let i = 0; i < c.count; i++) {
        const a = run.orbit + (i / c.count) * TAU;
        const x = p.x + Math.cos(a) * c.radius, z = p.z + Math.sin(a) * c.radius;
        near(run, x, z, 0.42, (e) => {
          if (e.orbitCd > 0) return;
          e.orbitCd = 0.45;
          hurtEnemy(run, e, c.dmg, w.id, 4);
        });
      }
      continue;
    }
    if (w.id === 'xolo') { updateDogs(run, c, dt); continue; }
    w.t -= dt * st.rate;
    if (w.t > 0) continue;
    if (w.id === 'chispa') {
      const seen = new Set();
      let fired = false;
      for (let i = 0; i < c.count; i++) {
        const e = nearest(run, p.x, p.z, 11, seen) || (seen.size ? nearest(run, p.x, p.z, 11) : null);
        if (!e) break;
        seen.add(e.id);
        fired = true;
        const a = Math.atan2(e.z - p.z, e.x - p.x) + (i ? (run.rand() - 0.5) * 0.12 : 0);
        run.bolts.push({ x: p.x, z: p.z, vx: Math.cos(a) * 15, vz: Math.sin(a) * 15, dmg: c.dmg, pierce: c.pierce, life: 1, hit: [] });
      }
      if (fired) run.events.push({ t: 'fire' });
      w.t = fired ? c.cd : 0.1;
    } else if (w.id === 'petalos') {
      near(run, p.x, p.z, c.radius, (e) => { hurtEnemy(run, e, c.dmg, w.id, c.knock); });
      run.events.push({ t: 'nova', x: p.x, z: p.z, r: c.radius });
      w.t = c.cd;
    } else if (w.id === 'copal') {
      near(run, p.x, p.z, c.radius, (e) => {
        e.slow = Math.max(e.slow, ENEMIES[e.type].boss ? c.slow * 0.4 : c.slow + 0.3);
        hurtEnemy(run, e, c.dmg, w.id);
      });
      w.t = c.tick;
    } else if (w.id === 'cohetes') {
      const pool = run.enemies.filter((e) => !e.dead && Math.hypot(e.x - p.x, e.z - p.z) < 10);
      if (!pool.length) { w.t = 0.2; continue; }
      for (let i = 0; i < c.count; i++) {
        const e = pool[Math.floor(run.rand() * pool.length)];
        run.rockets.push({ x: e.x, z: e.z, t: 0.55 + i * 0.12, total: 0.55 + i * 0.12, dmg: c.dmg, area: c.area, hue: run.rand() });
      }
      w.t = c.cd;
    }
  }

  for (const b of run.bolts) {
    b.x += b.vx * dt; b.z += b.vz * dt; b.life -= dt;
    near(run, b.x, b.z, 0.28, (e) => {
      if (b.hit.includes(e.id)) return false;
      b.hit.push(e.id);
      hurtEnemy(run, e, b.dmg, 'chispa', 2.5, b.x - b.vx, b.z - b.vz);
      if (b.pierce-- <= 0) { b.life = 0; return true; }
      return false;
    });
  }
  run.bolts = run.bolts.filter((b) => b.life > 0);

  for (const r of run.rockets) {
    r.t -= dt;
    if (r.t > 0) continue;
    near(run, r.x, r.z, r.area, (e) => { hurtEnemy(run, e, r.dmg, 'cohetes', 5, r.x, r.z); });
    run.events.push({ t: 'boom', x: r.x, z: r.z, r: r.area, hue: r.hue });
  }
  run.rockets = run.rockets.filter((r) => r.t > 0);
}

function updateDogs(run, c, dt) {
  const p = run.player;
  while (run.dogs.length < c.count) run.dogs.push({ x: p.x + run.rand() - 0.5, z: p.z + 1, dir: 0, rest: 0, target: null, moving: false });
  run.dogs.forEach((g, i) => {
    g.rest -= dt * run.st.rate;
    if (g.target && (g.target.dead || Math.hypot(g.target.x - p.x, g.target.z - p.z) > 11)) g.target = null;
    if (!g.target && g.rest <= 0) {
      const taken = new Set(run.dogs.map((o) => o.target && o.target.id));
      g.target = nearest(run, p.x + Math.cos(i * 2.1) * 3, p.z + Math.sin(i * 2.1) * 3, 8, taken);
    }
    const a = i * 2.1 + 2.2;
    const tx = g.target ? g.target.x : p.x + Math.cos(a) * 1.6, tz = g.target ? g.target.z : p.z + Math.sin(a) * 1.6;
    const dx = tx - g.x, dz = tz - g.z, d = Math.hypot(dx, dz);
    const stop = g.target ? g.target.r + 0.3 : 0.25;
    g.moving = d > stop;
    if (d > 25) { g.x = p.x; g.z = p.z; }
    if (g.moving) {
      const s = Math.min(d, (g.target ? 12 : Math.min(12, 3 + d * 2)) * dt);
      g.x += (dx / d) * s; g.z += (dz / d) * s; g.dir = Math.atan2(dx, dz);
    }
    if (g.target && d <= stop + 0.35) {
      hurtEnemy(run, g.target, c.dmg, 'xolo', 5, g.x, g.z);
      run.events.push({ t: 'bite', x: g.target.x, z: g.target.z });
      g.target = null; g.rest = c.rest;
    }
  });
}

/* ---------- objetos ---------- */
function updateGems(run, dt) {
  const p = run.player, reach = run.st.pickup;
  let keep = 0;
  for (const g of run.gems) {
    const dx = p.x - g.x, dz = p.z - g.z, d = Math.hypot(dx, dz) || 0.001;
    if (d < reach || g.pull) {
      g.pull = Math.min(20, (g.pull || 5) + 26 * dt);
      const s = Math.min(d, g.pull * dt);
      g.x += (dx / d) * s; g.z += (dz / d) * s;
    }
    if (d < 0.6) {
      run.events.push({ t: 'pick', kind: g.kind, x: g.x, z: g.z });
      if (g.kind === 'xp') p.xp += g.v;
      else if (g.kind === 'pan') p.hp = Math.min(p.maxHp, p.hp + 25);
      else if (g.kind === 'iman') { for (const o of run.gems) if (o.kind === 'xp') o.pull = o.pull || 8; }
      else { p.hp = Math.min(p.maxHp, p.hp + 30); run.pending++; }
      continue;
    }
    run.gems[keep++] = g;
  }
  run.gems.length = keep;
  while (p.xp >= p.need) {
    p.xp -= p.need;
    p.level++;
    p.need = xpForLevel(p.level);
    run.pending++;
    run.events.push({ t: 'level', x: p.x, z: p.z });
  }
}

/* ---------- paso principal ---------- */
export function step(run, dt, input) {
  if (run.phase !== 'play') return;
  const p = run.player;
  run.st = stats(run);
  run.time += dt;

  // jugador
  const len = Math.hypot(input.x, input.z);
  const ix = len > 1 ? input.x / len : input.x, iz = len > 1 ? input.z / len : input.z;
  if (len > 0.1) { p.dirX = input.x / len; p.dirZ = input.z / len; }
  p.dashCd = Math.max(0, p.dashCd - dt);
  p.invuln = Math.max(0, p.invuln - dt);
  if (input.dash && p.dashCd <= 0) {
    p.dash = PLAYER.dashTime; p.dashCd = PLAYER.dashCooldown;
    run.events.push({ t: 'dash', x: p.x, z: p.z });
  }
  if (p.dash > 0) {
    p.dash -= dt;
    p.vx = p.dirX * PLAYER.dashSpeed; p.vz = p.dirZ * PLAYER.dashSpeed;
  } else {
    const k = Math.min(1, dt * 14);
    p.vx += (ix * run.st.speed - p.vx) * k; p.vz += (iz * run.st.speed - p.vz) * k;
  }
  p.x += p.vx * dt; p.z += p.vz * dt;
  pushOut(p, PLAYER.radius);
  p.hp = Math.min(p.maxHp, p.hp + run.st.regen * dt);

  spawning(run, dt);
  buildGrid(run);
  moveEnemies(run, dt);
  updateWeapons(run, dt);

  for (const s of run.shots) {
    s.x += s.vx * dt; s.z += s.vz * dt; s.life -= dt;
    if (Math.hypot(s.x - p.x, s.z - p.z) < PLAYER.radius + 0.2 && p.dash <= 0) { hurtPlayer(run, s.dmg); s.life = 0; }
  }
  run.shots = run.shots.filter((s) => s.life > 0);
  run.enemies = run.enemies.filter((e) => !e.dead);
  updateGems(run, dt);

  if (run.phase === 'dead') return;
  if (run.bossDead) { run.phase = 'win'; run.coins += 50; run.events.push({ t: 'win' }); return; }
  if (run.pending > 0) openLevelUp(run);
}
