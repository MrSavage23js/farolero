import test from 'node:test';
import assert from 'node:assert/strict';
import { createRun, step, choose, reroll, spawnEnemy, hurtEnemy, stats } from '../src/sim.js';
import { RUN, PLAYER, WEAPONS, PASSIVES } from '../src/config.js';
import { chunkProps, pushOut } from '../src/world.js';

const STILL = { x: 0, z: 0, dash: false };
const DT = 1 / 60;
const quiet = (seed = 3, altar) => { const r = createRun(seed, altar); r.weapons = []; r.st = stats(r); r.spawnAcc = -1e9; return r; };
const run4 = (r, secs, input = STILL) => { for (let t = 0; t < secs && r.phase === 'play'; t += DT) step(r, DT, input); };

test('el jugador se mueve a la misma velocidad en diagonal', () => {
  const a = quiet(), b = quiet();
  run4(a, 0.6, { x: 1, z: 0 }); run4(b, 0.6, { x: 1, z: 1 });
  assert.ok(Math.abs(Math.hypot(a.player.x, a.player.z) - Math.hypot(b.player.x, b.player.z)) < 0.05);
});

test('esquivar evita el daño y tiene tiempo de espera', () => {
  const r = quiet();
  spawnEnemy(r, 'gargola', 0.4, 0);
  step(r, DT, { x: 1, z: 0, dash: true });
  assert.equal(r.player.hp, PLAYER.hp);
  assert.ok(r.player.dashCd > 2);
});

test('el contacto daña una sola vez durante la invulnerabilidad', () => {
  const r = quiet();
  for (let i = 0; i < 5; i++) spawnEnemy(r, 'calaca', 0.3, 0.1 * i);
  run4(r, 0.3);
  assert.equal(r.player.hp, PLAYER.hp - 8);
});

test('la chispa apunta al más cercano y lo vence', () => {
  const r = quiet();
  r.weapons = [{ id: 'chispa', level: 1, t: 0 }];
  spawnEnemy(r, 'calaca', 6, 0); spawnEnemy(r, 'calaca', -9, 0);
  run4(r, 0.6);
  assert.equal(r.kills, 1);
  assert.ok(r.enemies[0].x < 0);
});

test('un enemigo vencido solo cuenta una vez', () => {
  const r = quiet(), e = spawnEnemy(r, 'calaca', 5, 5);
  hurtEnemy(r, e, 999, 'x'); hurtEnemy(r, e, 999, 'x');
  assert.equal(r.kills, 1);
});

test('subir varios niveles a la vez ofrece una elección por nivel', () => {
  const r = quiet();
  r.player.xp = r.player.need + 60;
  step(r, DT, STILL);
  let n = 0;
  while (r.phase === 'levelup') { choose(r, 0); n++; }
  assert.equal(n, r.player.level - 1);
  assert.ok(n >= 2);
});

test('nunca se pasa de armas, amuletos ni niveles máximos', () => {
  const r = createRun(11);
  for (let i = 0; i < 80; i++) {
    r.pending = 1; r.phase = 'play'; r.player.hp = r.player.maxHp; r.player.invuln = 9;
    step(r, DT, STILL);
    assert.ok(r.choices.length >= 1);
    assert.equal(new Set(r.choices.map((c) => c.id)).size, r.choices.length);
    choose(r, i % r.choices.length);
  }
  assert.equal(r.weapons.length, PLAYER.maxWeapons);
  for (const w of r.weapons) assert.ok(w.level <= WEAPONS[w.id].levels.length);
  assert.ok(Object.keys(r.passives).length <= PLAYER.maxPassives);
  for (const k in r.passives) assert.ok(r.passives[k] <= PASSIVES[k].max);
});

test('cambiar opciones se agota', () => {
  const r = quiet(); r.pending = 1; step(r, DT, STILL);
  for (let i = 0; i < PLAYER.rerolls; i++) assert.ok(reroll(r));
  assert.equal(reroll(r), false);
});

test('morir termina la partida y el vaso de agua revive una vez', () => {
  const r = quiet(1, { otra: 1 });
  r.player.hp = 1; spawnEnemy(r, 'gargola', 0.3, 0);
  step(r, DT, STILL);
  assert.equal(r.phase, 'play'); assert.equal(r.player.hp, r.player.maxHp / 2);
  r.player.hp = 1; r.player.invuln = 0; spawnEnemy(r, 'gargola', r.player.x + 0.3, r.player.z);
  step(r, DT, STILL);
  assert.equal(r.phase, 'dead');
});

test('vencer al jefe final gana la partida', () => {
  const r = quiet(); r.time = RUN.duration; r.eventIndex = 6;
  step(r, DT, STILL);
  const boss = r.enemies.find((e) => e.type === 'granNahual');
  assert.ok(boss);
  hurtEnemy(r, boss, 1e6, 'x');
  step(r, DT, STILL);
  assert.equal(r.phase, 'win');
});

test('el mundo es determinista y nadie queda dentro de un obstáculo', () => {
  assert.deepEqual(chunkProps(3, -2).all, chunkProps(3, -2).all);
  const p = chunkProps(3, -2).solid[0], e = { x: p.x + 0.01, z: p.z };
  pushOut(e, 0.4);
  assert.ok(Math.hypot(e.x - p.x, e.z - p.z) >= p.r + 0.4 - 1e-6);
});

test('la misma semilla produce la misma partida', () => {
  const play = () => { const r = createRun(42); for (let i = 0; i < 3000; i++) { if (r.phase === 'levelup') choose(r, 0); step(r, DT, { x: Math.sin(i / 90), z: Math.cos(i / 90) }); } return [r.kills, r.player.x, r.player.hp, r.enemies.length]; };
  assert.deepEqual(play(), play());
});
