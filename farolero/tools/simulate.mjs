// Juega partidas sin pantalla para revisar el balance: node tools/simulate.mjs [partidas]
import { createRun, step, choose } from '../src/sim.js';

const N = Number(process.argv[2] || 6);
const TAU = Math.PI * 2;

// Jugador artificial: prueba 16 direcciones y va hacia pétalos sin acercarse a enemigos.
function steer(run) {
  const p = run.player;
  let best = -1e9, bx = 0, bz = 0;
  let goal = null, gd = 1e9;
  for (const g of run.gems) {
    const d = Math.hypot(g.x - p.x, g.z - p.z) - (g.kind === 'xp' ? 0 : 6);
    if (d < gd) { gd = d; goal = g; }
  }
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU, x = Math.cos(a), z = Math.sin(a);
    const fx = p.x + x * 1.6, fz = p.z + z * 1.6;
    let s = goal ? -Math.hypot(goal.x - fx, goal.z - fz) * 0.6 : 0;
    s += (x * p.dirX + z * p.dirZ) * 0.3;
    for (const e of run.enemies) {
      const d = Math.hypot(e.x - fx, e.z - fz) - e.r;
      if (d < 2.6) s -= 1.1 / Math.max(0.12, d) ** 1.5;
    }
    for (const b of run.shots) {
      const d = Math.hypot(b.x + b.vx * 0.3 - fx, b.z + b.vz * 0.3 - fz);
      if (d < 1.5) s -= 6;
    }
    if (s > best) { best = s; bx = x; bz = z; }
  }
  return { x: bx, z: bz };
}

export function play(seed, altar = {}, limit = 700) {
  const run = createRun(seed, altar);
  let input = { x: 0, z: 0, dash: false }, n = 0, peak = 0;
  while (run.time < limit && (run.phase === 'play' || run.phase === 'levelup')) {
    if (run.phase === 'levelup') { choose(run, 0); continue; }
    if (n++ % 8 === 0) {
      input = steer(run);
      input.dash = run.enemies.some((e) => Math.hypot(e.x - run.player.x, e.z - run.player.z) < e.r + 0.7);
    }
    step(run, 1 / 60, input);
    peak = Math.max(peak, run.enemies.length);
    run.events.length = 0;
  }
  return { run, peak };
}

if (process.argv[1].endsWith('simulate.mjs')) {
  for (const [label, altar] of [['sin altar', {}], ['altar completo', { vida: 5, fuerza: 5, paso: 3, iman: 3, otra: 1 }]]) {
    console.log(`\n${label}`);
    for (let i = 1; i <= N; i++) {
      const { run, peak } = play(i * 7919, altar);
      const w = run.weapons.map((v) => v.id + v.level).join(' ');
      console.log(`${run.phase.padEnd(5)} ${(run.time / 60).toFixed(1)} min  nivel ${run.player.level}  vida ${run.player.hp | 0}/${run.player.maxHp}  bajas ${run.kills}  pico ${peak}  monedas ${run.coins}  ${w}`);
    }
  }
}
