import { WEAPONS, PASSIVES, ALTAR, ENEMIES } from './config.js';
import { icon } from './icons.js';

export const $ = (id) => document.getElementById(id);
const nf = new Intl.NumberFormat('es-MX');
export const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const text = (el, v) => { if (el.textContent !== v) el.textContent = v; };
const monedas = (n) => `${nf.format(n)} ${n === 1 ? 'moneda' : 'monedas'}`;

export function show(id) {
  for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== id;
}

let sig = '';
export function hud(run, boss) {
  const p = run.player;
  $('xpFill').style.transform = `scaleX(${Math.min(1, p.xp / p.need)})`;
  $('hpFill').style.transform = `scaleX(${Math.max(0, p.hp / p.maxHp)})`;
  text($('hpText'), `${Math.ceil(p.hp)} / ${p.maxHp}`);
  text($('time'), clock(run.time));
  text($('level'), `Nivel ${p.level}`);
  $('dashBtn').classList.toggle('wait', p.dashCd > 0);
  const s = JSON.stringify([run.weapons.map((w) => [w.id, w.level]), run.passives]);
  if (s !== sig) {
    sig = s;
    $('arsenal').innerHTML = run.weapons.map((w) => `<span class="slot" title="${WEAPONS[w.id].name}">${icon(w.id, WEAPONS[w.id].color)}<b>${w.level}</b></span>`).join('') +
      Object.entries(run.passives).map(([k, n]) => `<span class="slot p" title="${PASSIVES[k].name}">${icon(k, PASSIVES[k].color)}<b>${n}</b></span>`).join('');
  }
  counter('kills', 'bajas', run.kills, 'Enemigos vencidos');
  counter('coins', 'monedas', run.coins, 'Monedas');
  $('boss').hidden = !boss;
  if (boss) {
    text($('bossName'), ENEMIES[boss.type].name);
    $('bossFill').style.transform = `scaleX(${Math.max(0, boss.hp / boss.maxHp)})`;
  }
}
const counts = {};
function counter(id, ic, n, label) {
  if (counts[id] === n) return;
  counts[id] = n;
  $(id).innerHTML = `${icon(ic, id === 'coins' ? '#ffc93d' : '#fff3dc')}${nf.format(n)}`;
  $(id).title = label;
}

export function notice(msg, boss) {
  const n = $('notice');
  n.textContent = msg;
  n.className = '';
  void n.offsetWidth;
  n.className = 'on' + (boss ? ' boss' : '');
}

function describe(c) {
  if (c.kind === 'weapon') { const w = WEAPONS[c.id]; return { name: w.name, color: w.color, d: w.levels[c.level - 1].d, tag: c.level === 1 ? 'Arma nueva' : `Nivel ${c.level}` }; }
  if (c.kind === 'passive') { const p = PASSIVES[c.id]; return { name: p.name, color: p.color, d: p.d, tag: c.level === 1 ? 'Amuleto nuevo' : `Nivel ${c.level}` }; }
  if (c.kind === 'heal') return { name: 'Atole caliente', color: '#f2c48d', d: 'Recuperas 40 de vida.', tag: 'Descanso' };
  return { name: 'Unas monedas', color: '#ffc93d', d: 'Ganas 25 monedas para el altar.', tag: 'Ofrenda' };
}

export function levelUp(run, pick) {
  show('levelup');
  $('luTitle').textContent = `Nivel ${run.player.level}: elige una mejora`;
  $('cards').innerHTML = run.choices.map((c, i) => {
    const o = describe(c);
    return `<button class="card" data-i="${i}"><span class="ico">${icon(c.id, o.color)}</span><strong>${o.name}</strong><em>${o.tag}</em><p>${o.d}</p></button>`;
  }).join('');
  for (const b of $('cards').children) b.onclick = () => pick(+b.dataset.i);
  $('rerollBtn').textContent = `Cambiar opciones (${run.rerolls})`;
  $('rerollBtn').disabled = run.rerolls <= 0;
}

export function build(run) {
  $('build').innerHTML = run.weapons.map((w) => `<span class="owned">${icon(w.id, WEAPONS[w.id].color)}${WEAPONS[w.id].name}, nivel ${w.level}</span>`).join('') +
    Object.entries(run.passives).map(([k, n]) => `<span class="owned">${icon(k, PASSIVES[k].color)}${PASSIVES[k].name}, nivel ${n}</span>`).join('');
}

export const costOf = (id, lvl) => ALTAR[id].cost * (lvl + 1);

export function altar(save, buy) {
  show('altar');
  $('altarCoins').textContent = monedas(save.coins);
  $('offers').innerHTML = Object.entries(ALTAR).map(([id, a]) => {
    const n = save.altar[id] || 0, full = n >= a.max, cost = costOf(id, n);
    return `<div class="offer"><strong>${a.name}</strong><span>${a.d}${a.max > 1 ? ' por nivel' : ''}</span>
      <span class="pips" role="img" aria-label="Nivel ${n} de ${a.max}">${Array.from({ length: a.max }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>
      <button class="alt" data-id="${id}" aria-label="Comprar ${a.name}" ${full || save.coins < cost ? 'disabled' : ''}>${full ? 'Completa' : nf.format(cost)}</button></div>`;
  }).join('');
  for (const b of $('offers').querySelectorAll('button')) b.onclick = () => buy(b.dataset.id);
}

export function end(run, record) {
  show('end');
  const win = run.phase === 'win';
  $('end').classList.toggle('win', win);
  $('endTitle').textContent = win ? 'Amaneció' : 'Se apagó el farol';
  $('endText').textContent = win ? 'Venciste al Gran Nahual y el panteón descansa en paz.' : record ? 'Es la noche más larga que has aguantado.' : 'Usa tus monedas en el altar y vuelve más fuerte.';
  $('endStats').innerHTML = [['Tiempo', clock(run.time)], ['Nivel', run.player.level], ['Enemigos', nf.format(run.kills)], ['Monedas', '+' + nf.format(run.coins)]].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  const rows = Object.entries(run.damage).filter(([k]) => WEAPONS[k]).sort((a, b) => b[1] - a[1]);
  const max = rows[0]?.[1] || 1;
  $('endDamage').innerHTML = rows.map(([k, v]) => `<div class="bar"><span>${WEAPONS[k].name}</span><i style="width:${(v / max) * 100}%;background:${WEAPONS[k].color}"></i><span>${nf.format(Math.round(v))}</span></div>`).join('');
}

export function menu(save) {
  show('menu');
  $('menuCoins').textContent = save.coins ? `(${nf.format(save.coins)})` : '';
  $('best').textContent = save.wins ? `Amaneceres logrados: ${save.wins}` : save.best ? `Tu mejor noche: ${clock(save.best)}` : '';
}
