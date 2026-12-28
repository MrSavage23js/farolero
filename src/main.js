import { createRun, step, choose, reroll } from './sim.js';
import { View } from './view.js';
import { createInput } from './input.js';
import { save, persist } from './save.js';
import * as ui from './ui.js';
import * as audio from './audio.js';

const { $ } = ui;
const STEP = 1 / 60;
const QUALITY = ['baja', 'media', 'alta'];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touchDevice = matchMedia('(hover: none) and (pointer: coarse)').matches;
if (touchDevice) document.documentElement.classList.add('touch');

let view;
try { view = new View($('game'), { reduced }); } catch (err) { console.error(err); $('fail').hidden = false; throw err; }

const ctx2d = $('numbers').getContext('2d');
const input = createInput($('game'), $('stick'), $('dashBtn'));
let run = createRun(7), mode = 'menu', acc = 0, last = 0, endT = 0;

view.setQuality(save.quality ?? (touchDevice ? 1 : 2));
audio.setSound(save.sound);

function fit() {
  view.resize();
  const d = Math.min(devicePixelRatio || 1, 2);
  $('numbers').width = view.w * d; $('numbers').height = view.h * d;
  ctx2d.setTransform(d, 0, 0, d, 0, 0);
}
addEventListener('resize', fit);
fit();

/* ---------- pantallas ---------- */
function toMenu() {
  run = createRun(7);
  view.reset();
  mode = 'menu';
  $('hud').hidden = true;
  audio.stopMusic();
  ui.menu(save);
}
function start() {
  audio.unlock(); audio.startMusic(); audio.duck(false); audio.sfx({ t: 'ui' });
  run = createRun((Math.random() * 2 ** 31) | 0, { ...save.altar });
  view.reset(); input.clear();
  mode = 'play'; acc = 0; endT = 0; slow.reset();
  ui.show(null);
  $('hud').hidden = false;
  document.activeElement?.blur();
}
function pause() {
  if (mode !== 'play' || run.phase !== 'play') return;
  mode = 'pause'; input.clear(); audio.duck(true);
  ui.build(run); ui.show('pause'); $('resumeBtn').focus();
}
function resume() { mode = 'play'; audio.unlock(); audio.duck(false); ui.show(null); document.activeElement?.blur(); }
function pick(i) {
  if (!choose(run, i)) return;
  audio.sfx({ t: 'ui' });
  if (run.phase === 'levelup') ui.levelUp(run, pick);
  else resume();
}
function finish() {
  mode = 'end';
  const record = run.time > save.best;
  save.coins += run.coins;
  save.best = Math.max(save.best, run.time);
  if (run.phase === 'win') save.wins++;
  persist();
  $('hud').hidden = true;
  audio.stopMusic();
  ui.end(run, record);
}
function buy(id) {
  const n = save.altar[id] || 0, cost = ui.costOf(id, n);
  if (save.coins < cost) return;
  save.coins -= cost; save.altar[id] = n + 1;
  persist(); audio.unlock(); audio.sfx({ t: 'pick', kind: 'pan' });
  ui.altar(save, buy);
}

/* ---------- ajustes ---------- */
function labels() {
  for (const id of ['soundBtn', 'soundBtn2']) $(id).textContent = `Sonido: ${save.sound ? 'sí' : 'no'}`;
  for (const id of ['qualityBtn', 'qualityBtn2']) $(id).textContent = `Gráficos: ${QUALITY[view.quality]}`;
}
const toggleSound = () => { save.sound = !save.sound; audio.unlock(); audio.setSound(save.sound); persist(); labels(); };
const cycleQuality = () => { save.quality = (view.quality + 2) % 3; view.setQuality(save.quality); persist(); labels(); };
$('soundBtn').onclick = $('soundBtn2').onclick = toggleSound;
$('qualityBtn').onclick = $('qualityBtn2').onclick = cycleQuality;
labels();

$('playBtn').onclick = $('againBtn').onclick = start;
$('altarBtn').onclick = () => ui.altar(save, buy);
$('menuBtn').onclick = () => { toMenu(); ui.altar(save, buy); };
$('altarClose').onclick = toMenu;
$('pauseBtn').onclick = pause;
$('resumeBtn').onclick = resume;
$('quitBtn').onclick = finish;
$('rerollBtn').onclick = () => { if (reroll(run)) { audio.sfx({ t: 'ui' }); ui.levelUp(run, pick); } };

addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.code === 'Escape' || e.code === 'KeyP') mode === 'pause' ? resume() : pause();
  else if (e.code === 'KeyM') toggleSound();
  else if (mode === 'levelup' && /^(Digit|Numpad)[123]$/.test(e.code)) pick(+e.code.slice(-1) - 1);
  else if (mode === 'levelup' && e.code === 'KeyR') $('rerollBtn').click();
  else if (mode === 'levelup' && /^Arrow(Left|Right|Up|Down)$/.test(e.code)) {
    const c = [...$('cards').children], i = c.indexOf(document.activeElement);
    c[(i + (/Right|Down/.test(e.code) ? 1 : c.length + (i < 0 ? 1 : 0) - 1)) % c.length].focus();
  } else if (mode === 'menu' && !$('menu').hidden && e.code === 'Enter' && document.activeElement === document.body) start();
});
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

/* ---------- baja la calidad si el equipo no alcanza ---------- */
const slow = {
  t: 0, n: 0,
  reset() { this.t = this.n = 0; },
  tick(dt) {
    if (save.quality !== null || view.quality === 0 || dt > 0.25) return;
    this.t += dt; this.n++;
    if (this.t < 4) return;
    if (this.n / this.t < 42) { view.setQuality(view.quality - 1); labels(); }
    this.reset();
  },
};

/* ---------- bucle ---------- */
function drain() {
  for (const ev of run.events) {
    view.handle(ev); audio.sfx(ev);
    if (ev.t === 'notice') ui.notice(ev.text, ev.boss);
  }
  run.events.length = 0;
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000 || 0);
  last = now;
  if (mode === 'play') {
    slow.tick(dt);
    acc += dt;
    while (acc >= STEP && run.phase === 'play') {
      step(run, STEP, input.read());
      input.consume();
      acc -= STEP;
    }
    drain();
    audio.setHeat(Math.min(1, run.time / 300 + (view.boss ? 0.5 : 0)));
    if (run.phase === 'levelup') { mode = 'levelup'; acc = 0; input.clear(); audio.duck(true); ui.levelUp(run, pick); }
    else if (run.phase !== 'play') { endT += dt; if (endT > (run.phase === 'win' ? 3.4 : 1.6)) finish(); }
    ui.hud(run, view.boss);
  }
  view.render(run, dt, { menu: mode === 'menu', paused: mode === 'pause' || mode === 'levelup' });
  view.drawNumbers(ctx2d, mode === 'play' ? dt : 0);
}
toMenu();
requestAnimationFrame(frame);

// Solo para pruebas: abrir con #prueba
if (location.hash === '#prueba') window.farolero = { get run() { return run; }, get mode() { return mode; }, view, start, save };
