// Sonido generado con Web Audio: sin archivos externos.
let ctx = null, master, music, noiseBuf, on = true, timer = 0, next = 0, beat = 0, heat = 0, playing = false;
const last = {};

export function unlock() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor();
    master = ctx.createGain(); master.gain.value = on ? 0.55 : 0;
    music = ctx.createGain(); music.gain.value = 0.5;
    music.connect(master); master.connect(comp); comp.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
}
export function setSound(v) { on = v; if (ctx) master.gain.setTargetAtTime(v ? 0.55 : 0, ctx.currentTime, 0.03); }

function tone(f, { type = 'sine', t = 0.15, v = 0.2, to = f, at = 0, out = master } = {}) {
  const s = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, s); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), s + t);
  g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(v, s + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, s + t);
  o.connect(g); g.connect(out); o.start(s); o.stop(s + t + 0.02);
}
function noise({ t = 0.2, v = 0.2, f = 900, to = 200, q = 0.8, at = 0, type = 'lowpass', out = master } = {}) {
  const s = ctx.currentTime + at, b = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
  b.buffer = noiseBuf; fl.type = type; fl.Q.value = q;
  fl.frequency.setValueAtTime(f, s); fl.frequency.exponentialRampToValueAtTime(to, s + t);
  g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(0.0001, s + t);
  b.connect(fl); fl.connect(g); g.connect(out); b.start(s, Math.random() * 0.5); b.stop(s + t + 0.02);
}

// separación mínima entre repeticiones, para que las hordas no saturen
const GAP = { hit: 0.05, kill: 0.045, pick: 0.035, fire: 0.07, boom: 0.07, bite: 0.08, nova: 0.1, shot: 0.12, hurt: 0.15 };
let streak = 0;
const SCALE = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22];

export function sfx(ev) {
  if (!ctx || !on) return;
  const now = ctx.currentTime, k = ev.t;
  if (now - (last[k] ?? -9) < (GAP[k] || 0)) return;
  if (k === 'pick') streak = now - (last.pick ?? -9) < 0.5 ? Math.min(streak + 1, SCALE.length - 1) : 0;
  last[k] = now;
  if (k === 'fire') tone(640, { type: 'triangle', to: 260, t: 0.09, v: 0.05 });
  else if (k === 'hit') noise({ t: 0.05, v: 0.06, f: 2600, to: 900 });
  else if (k === 'kill') { tone(ev.type === 'gargola' ? 90 : 210, { type: 'square', to: 60, t: 0.1, v: 0.05 }); if (ev.type.includes('ahual')) { noise({ t: 1.4, v: 0.6, f: 1600, to: 60 }); tone(120, { type: 'sawtooth', to: 30, t: 1.2, v: 0.35 }); } }
  else if (k === 'pick') ev.kind === 'xp' ? tone(523 * 2 ** (SCALE[streak] / 12), { type: 'triangle', t: 0.12, v: 0.07 }) : [0, 4, 7, 12].forEach((n, i) => tone(523 * 2 ** (n / 12), { type: 'triangle', at: i * 0.06, t: 0.25, v: 0.14 }));
  else if (k === 'level') [0, 5, 9, 12, 17].forEach((n, i) => tone(392 * 2 ** (n / 12), { type: 'triangle', at: i * 0.07, t: 0.4, v: 0.16 }));
  else if (k === 'boom') { noise({ t: 0.45, v: 0.32, f: 1500, to: 90 }); tone(130, { to: 38, t: 0.35, v: 0.3 }); noise({ t: 0.35, v: 0.05, f: 6000, to: 3000, type: 'highpass', at: 0.08 }); }
  else if (k === 'nova') { noise({ t: 0.4, v: 0.13, f: 500, to: 2600, type: 'bandpass' }); tone(196, { type: 'triangle', to: 392, t: 0.25, v: 0.09 }); }
  else if (k === 'bite') tone(300, { type: 'sawtooth', to: 120, t: 0.08, v: 0.06 });
  else if (k === 'shot') tone(880, { to: 440, t: 0.2, v: 0.05 });
  else if (k === 'dash') noise({ t: 0.22, v: 0.2, f: 700, to: 3500, type: 'bandpass' });
  else if (k === 'hurt') { tone(180, { type: 'sawtooth', to: 70, t: 0.22, v: 0.22 }); noise({ t: 0.12, v: 0.16 }); }
  else if (k === 'growl') tone(95, { type: 'sawtooth', to: 48, t: 0.7, v: 0.25 });
  else if (k === 'slam') { noise({ t: 0.6, v: 0.4, f: 500, to: 50 }); tone(80, { to: 30, t: 0.5, v: 0.4 }); }
  else if (k === 'notice') [0, 1].forEach((i) => tone(ev.boss ? 110 : 220, { type: 'sawtooth', to: ev.boss ? 82 : 196, at: i * 0.28, t: 0.5, v: 0.12 }));
  else if (k === 'dead') [0, -3, -7, -12].forEach((n, i) => tone(294 * 2 ** (n / 12), { type: 'triangle', at: i * 0.22, t: 0.6, v: 0.2 }));
  else if (k === 'win') [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => tone(294 * 2 ** (n / 12), { type: 'triangle', at: i * 0.13, t: 0.9, v: 0.17 }));
  else if (k === 'ui') tone(440, { type: 'triangle', to: 660, t: 0.08, v: 0.1 });
}

/* música: marimba y bajo en re menor, ritmo de 6/8; suma capas con la intensidad */
const CHORDS = [[38, 62, 65, 69], [34, 62, 65, 70], [31, 62, 67, 70], [33, 61, 64, 69]];
const hz = (n) => 440 * 2 ** ((n - 69) / 12);
function marimba(n, at, v) { tone(hz(n), { at, t: 0.42, v, out: music }); tone(hz(n) * 4, { at, t: 0.07, v: v * 0.35, out: music }); }
function schedule() {
  if (!ctx || !playing) return;
  const s8 = 60 / 104 / 2;
  while (next < ctx.currentTime + 0.25) {
    const at = Math.max(0, next - ctx.currentTime), i = beat % 12, c = CHORDS[Math.floor(beat / 12) % 4];
    if (i % 6 === 0) tone(hz(c[0]), { type: 'triangle', at, t: 0.5, v: 0.3, out: music });
    if (heat > 0.25 && (i === 4 || i === 10)) tone(hz(c[0] + 7), { type: 'triangle', at, t: 0.25, v: 0.2, out: music });
    const arp = [1, 2, 3, 2, 3, 1][i % 6];
    if (heat > 0.12 || i % 2 === 0) marimba(c[arp] + (i > 8 && heat > 0.5 ? 12 : 0), at, 0.1 + (i % 3 === 0 ? 0.05 : 0));
    if (heat > 0.4 && i % 3 === 0) noise({ at, t: 0.05, v: 0.07, f: 7000, to: 5000, type: 'highpass', out: music });
    if (heat > 0.6 && (i === 0 || i === 6)) tone(90, { at, to: 40, t: 0.18, v: 0.4, out: music });
    next += s8; beat++;
  }
}
export function startMusic() { if (!ctx) return; playing = true; next = ctx.currentTime + 0.05; clearInterval(timer); timer = setInterval(schedule, 60); }
export function stopMusic() { playing = false; clearInterval(timer); }
export function setHeat(v) { heat = v; }
export function duck(v) { if (ctx) music.gain.setTargetAtTime(v ? 0.18 : 0.5, ctx.currentTime, 0.1); }
