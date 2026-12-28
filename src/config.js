// Todos los números de balance viven aquí.
// Distancias en metros del mundo, tiempo en segundos.

export const RUN = {
  duration: 480,        // a los 8 minutos aparece el jefe final
  spawnRadius: 20,
  despawnRadius: 30,
  maxEnemies: 380,
};

export const PLAYER = {
  hp: 100, speed: 5, radius: 0.45, pickup: 2.3,
  invuln: 0.5, critChance: 0.08,
  dashSpeed: 17, dashTime: 0.18, dashCooldown: 2.2,
  maxWeapons: 4, maxPassives: 4, rerolls: 3,
};

export const xpForLevel = (level) => Math.floor(3 + level * 4 + Math.pow(level, 1.7));

export const ENEMIES = {
  calaca:     { name: 'Calaca',     hp: 14,   speed: 2.1, dmg: 8,  r: 0.42, xp: 1 },
  murcielago: { name: 'Murciélago', hp: 8,    speed: 3.7, dmg: 5,  r: 0.35, xp: 1 },
  anima:      { name: 'Ánima',      hp: 30,   speed: 2.0, dmg: 9,  r: 0.45, xp: 3, range: 7, shotCd: 3.2, shotSpeed: 5.5 },
  gargola:    { name: 'Gárgola',    hp: 95,   speed: 1.45, dmg: 16, r: 0.8, xp: 6 },
  nahual:     { name: 'El Nahual',  hp: 1300, speed: 2.5, dmg: 20, r: 1.3,  xp: 0, boss: true, shots: 12, scale: 1 },
  granNahual: { name: 'El Gran Nahual', hp: 11000, speed: 2.8, dmg: 26, r: 1.9, xp: 0, boss: true, shots: 20, scale: 1.5 },
};

// La vida de los enemigos comunes crece con el minuto de la partida.
export const hpScale = (t) => 1 + (t / 60) * 0.32 + Math.pow(t / 60, 2) * 0.045;
export const spawnRate = (t) => 1.3 + (t / 60) * 1.3;

// Peso de aparición de cada enemigo a partir de cierto segundo.
export const SPAWN_TABLE = [
  { from: 0,   w: { calaca: 1 } },
  { from: 45,  w: { calaca: 5, murcielago: 2 } },
  { from: 110, w: { calaca: 5, murcielago: 2, anima: 1 } },
  { from: 190, w: { calaca: 5, murcielago: 3, anima: 1.2, gargola: 0.7 } },
  { from: 320, w: { calaca: 4, murcielago: 4, anima: 1.6, gargola: 1.4 } },
];

export const EVENTS = [
  { at: 80,  type: 'swarm', enemy: 'murcielago', n: 22, text: 'Viene una parvada' },
  { at: 150, type: 'boss',  enemy: 'nahual', text: 'El Nahual te encontró' },
  { at: 215, type: 'ring',  enemy: 'calaca', n: 34, text: 'Te están rodeando' },
  { at: 280, type: 'swarm', enemy: 'murcielago', n: 45, text: 'Viene una parvada' },
  { at: 330, type: 'boss',  enemy: 'nahual', text: 'El Nahual regresó' },
  { at: 400, type: 'ring',  enemy: 'gargola', n: 18, text: 'Las piedras despiertan' },
  { at: 480, type: 'boss',  enemy: 'granNahual', text: 'El Gran Nahual. Véncelo y amanece' },
];

// Cada arma tiene 5 niveles. "d" es la descripción que ve el jugador.
export const WEAPONS = {
  chispa: { name: 'Chispa del farol', color: '#ffb347', levels: [
    { dmg: 15, cd: 0.6, count: 1, pierce: 0, d: 'Dispara fuego al enemigo más cercano.' },
    { dmg: 18, cd: 0.58, count: 1, pierce: 1, d: 'Más daño y atraviesa a un enemigo.' },
    { dmg: 19, cd: 0.56, count: 2, pierce: 1, d: 'Dispara dos chispas.' },
    { dmg: 24, cd: 0.52, count: 2, pierce: 2, d: 'Más daño y atraviesa a dos.' },
    { dmg: 30, cd: 0.46, count: 3, pierce: 3, d: 'Tres chispas que atraviesan a tres.' },
  ] },
  veladoras: { name: 'Veladoras', color: '#ff7a59', levels: [
    { dmg: 11, count: 2, radius: 2.3, spin: 2.6, d: 'Dos veladoras giran a tu alrededor.' },
    { dmg: 14, count: 3, radius: 2.4, spin: 2.8, d: 'Una veladora más.' },
    { dmg: 19, count: 3, radius: 2.8, spin: 3.0, d: 'Más daño y más alcance.' },
    { dmg: 23, count: 4, radius: 2.9, spin: 3.2, d: 'Cuatro veladoras.' },
    { dmg: 30, count: 6, radius: 3.2, spin: 3.4, d: 'Seis veladoras, más rápidas.' },
  ] },
  petalos: { name: 'Lluvia de pétalos', color: '#ff9d1f', levels: [
    { dmg: 15, cd: 3.1, radius: 3.4, knock: 5, d: 'Una onda de cempasúchil daña y empuja.' },
    { dmg: 22, cd: 2.9, radius: 3.8, knock: 5, d: 'Más daño y más alcance.' },
    { dmg: 29, cd: 2.6, radius: 4.3, knock: 6, d: 'Más daño y más frecuente.' },
    { dmg: 38, cd: 2.3, radius: 4.8, knock: 7, d: 'Empuja con más fuerza.' },
    { dmg: 52, cd: 1.9, radius: 5.6, knock: 8, d: 'Una onda enorme.' },
  ] },
  cohetes: { name: 'Cohetones', color: '#ff4f8b', levels: [
    { dmg: 28, cd: 2.3, count: 1, area: 1.8, d: 'Un cohete cae sobre un enemigo y explota.' },
    { dmg: 34, cd: 2.2, count: 2, area: 1.8, d: 'Dos cohetes.' },
    { dmg: 42, cd: 2.0, count: 2, area: 2.2, d: 'Explosiones más grandes.' },
    { dmg: 50, cd: 1.9, count: 3, area: 2.3, d: 'Tres cohetes.' },
    { dmg: 64, cd: 1.6, count: 5, area: 2.5, d: 'Un castillo completo: cinco cohetes.' },
  ] },
  xolo: { name: 'Xolo guía', color: '#5ff0d0', levels: [
    { dmg: 20, count: 1, rest: 0.45, d: 'Un perro espíritu caza por ti.' },
    { dmg: 30, count: 1, rest: 0.38, d: 'Muerde más fuerte.' },
    { dmg: 34, count: 2, rest: 0.34, d: 'Llega otro xolo.' },
    { dmg: 46, count: 2, rest: 0.26, d: 'Más fuertes y rápidos.' },
    { dmg: 60, count: 3, rest: 0.2, d: 'Una jauría de tres.' },
  ] },
  copal: { name: 'Humo de copal', color: '#b9a4ff', levels: [
    { dmg: 5,  tick: 0.5, radius: 2.5, slow: 0.18, d: 'El humo daña y frena a quien se acerca.' },
    { dmg: 7,  tick: 0.5, radius: 2.8, slow: 0.22, d: 'Más daño y más alcance.' },
    { dmg: 10, tick: 0.5, radius: 3.1, slow: 0.26, d: 'Más daño y frena más.' },
    { dmg: 13, tick: 0.45, radius: 3.5, slow: 0.3, d: 'La nube crece.' },
    { dmg: 18, tick: 0.4, radius: 4.0, slow: 0.36, d: 'Una nube densa.' },
  ] },
};

export const PASSIVES = {
  huaraches: { name: 'Huaraches', color: '#e8b27a', max: 4, d: '+8 % de velocidad.' },
  corazon:   { name: 'Corazón de hojalata', color: '#ff5a5f', max: 4, d: '+25 de vida máxima y cura 25.' },
  iman:      { name: 'Milagrito', color: '#ffd75e', max: 4, d: '+35 % de alcance para recoger.' },
  aceite:    { name: 'Aceite fino', color: '#ff9440', max: 4, d: '+12 % de daño.' },
  ritmo:     { name: 'Son jarocho', color: '#7cc7ff', max: 4, d: 'Tus armas atacan 8 % más rápido.' },
  sarape:    { name: 'Sarape grueso', color: '#d86bff', max: 4, d: 'Recibes 2 menos de daño por golpe.' },
  pan:       { name: 'Pan de muerto', color: '#f2c48d', max: 4, d: 'Recuperas 0.5 de vida por segundo.' },
};

// Mejoras permanentes que se compran con monedas entre partidas.
export const ALTAR = {
  vida:   { name: 'Foto de los abuelos', max: 5, cost: 40, d: '+10 de vida' },
  fuerza: { name: 'Vela mayor',  max: 5, cost: 50, d: '+5 % de daño' },
  paso:   { name: 'Camino de flores', max: 3, cost: 60, d: '+4 % de velocidad' },
  iman:   { name: 'Incienso', max: 3, cost: 40, d: '+15 % para recoger' },
  otra:   { name: 'Vaso de agua', max: 1, cost: 250, d: 'Revives una vez' },
};
