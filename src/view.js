// Todo lo que se ve en 3D. Lee el estado de la partida, nunca lo modifica.
import * as T from '../vendor/three.js';
import { MODELS, makeMaterial } from './models.js';
import { CHUNK, chunkProps, hash2, rng } from './world.js';
import { WEAPONS, ENEMIES } from './config.js';

const TAU = Math.PI * 2;
const m4 = new T.Matrix4(), q4 = new T.Quaternion(), v3 = new T.Vector3(), s3 = new T.Vector3(), eu = new T.Euler(), col = new T.Color();

const PROP_LIMIT = { tumba: 110, cruz: 110, ofrenda: 40, arbol: 40, maguey: 40, roca: 40, velas: 120, flor: 620, pasto: 620, arco: 30 };
const MOB_LIMIT = { calaca: 420, murcielago: 420, anima: 160, gargola: 160, nahual: 4 };
const LIGHTS = { velas: [1.5, 6, 8], ofrenda: [2.6, 15, 11], arco: [2.7, 15, 11], arbol: [2.3, 7, 8] }; // altura, intensidad, alcance

class Swarm {
  // Lote instanciado: begin(), add(...), end()
  constructor(scene, geo, mat, max, { anim = false, color = false, shadow = false } = {}) {
    this.max = max;
    if (anim) {
      geo = geo.clone();
      this.anim = new T.InstancedBufferAttribute(new Float32Array(max * 2), 2);
      this.anim.setUsage(T.DynamicDrawUsage);
      geo.setAttribute('iAnim', this.anim);
    }
    this.mesh = new T.InstancedMesh(geo, mat, max);
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = shadow;
    this.mesh.receiveShadow = shadow;
    if (color) this.mesh.setColorAt(0, col.set('#fff'));
    this.mesh.count = 0;
    scene.add(this.mesh);
  }
  begin() { this.n = 0; }
  add(x, y, z, rx, ry, rz, sx, sy = sx, sz = sx, a = 0, b = 0, color) {
    if (this.n >= this.max) return;
    m4.compose(v3.set(x, y, z), q4.setFromEuler(eu.set(rx, ry, rz, 'YXZ')), s3.set(sx, sy, sz));
    this.mesh.setMatrixAt(this.n, m4);
    if (this.anim) this.anim.setXY(this.n, a, b);
    if (color) this.mesh.setColorAt(this.n, color);
    this.n++;
  }
  end() {
    this.mesh.count = this.n;
    this.mesh.visible = this.n > 0;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.anim) this.anim.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
}

const GradeShader = {
  uniforms: { tDiffuse: { value: null }, uHurt: { value: 0 }, uLow: { value: 0 }, uDawn: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uHurt, uLow, uDawn; varying vec2 vUv;
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      vec2 d = vUv - 0.5; float v = dot(d, d);
      float l = dot(c.rgb, vec3(0.3, 0.6, 0.1));
      c.rgb = mix(vec3(l), c.rgb, 1.12);
      c.rgb *= 1.0 - v * mix(1.15, 0.4, uDawn);
      c.rgb = mix(c.rgb, vec3(0.75, 0.05, 0.12), clamp(v * 2.4 * (uHurt + uLow), 0.0, 0.75));
      gl_FragColor = c;
    }`,
};

export class View {
  constructor(canvas, { reduced = false } = {}) {
    this.reduced = reduced;
    this.canvas = canvas;
    const r = this.renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true;
    r.shadowMap.type = T.PCFShadowMap;
    r.toneMapping = T.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.15;

    const s = this.scene = new T.Scene();
    this.night = { bg: new T.Color('#141a42'), sky: new T.Color('#7f8fe8'), ground: new T.Color('#3b2a55'), moon: new T.Color('#9db4ff') };
    this.day = { bg: new T.Color('#f7a368'), sky: new T.Color('#ffd9b0'), ground: new T.Color('#a8607a'), moon: new T.Color('#ffd08a') };
    s.background = this.night.bg.clone();
    s.fog = new T.Fog(s.background, 20, 46);
    this.camera = new T.PerspectiveCamera(42, 1, 0.5, 90);
    this.focus = new T.Vector3();

    this.hemi = new T.HemisphereLight(this.night.sky, this.night.ground, 1.35);
    s.add(this.hemi);
    const moon = this.moon = new T.DirectionalLight(this.night.moon, 2.3);
    moon.castShadow = true;
    moon.shadow.mapSize.set(2048, 2048);
    Object.assign(moon.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 70 });
    moon.shadow.bias = -0.0006; moon.shadow.normalBias = 0.04;
    s.add(moon, moon.target);
    this.lamp = new T.PointLight('#ffa04a', 30, 17, 1.25);
    s.add(this.lamp);
    this.fires = Array.from({ length: 5 }, () => { const l = new T.PointLight('#ff9440', 0, 9, 1.8); s.add(l); return l; });
    this.flash = new T.PointLight('#ff7ab0', 0, 14, 1.6);
    s.add(this.flash);

    const inst = this.instMat = makeMaterial({ instanced: true });
    const stat = makeMaterial({ instanced: true });
    this.geo = {};
    const geo = (k) => (this.geo[k] ||= MODELS[k]());

    this.props = {};
    for (const k in PROP_LIMIT) this.props[k] = new Swarm(s, geo(k), stat, PROP_LIMIT[k], { anim: true, shadow: k !== 'pasto' });
    this.mobs = {};
    for (const k in MOB_LIMIT) this.mobs[k] = new Swarm(s, geo(k), inst, MOB_LIMIT[k], { anim: true, shadow: true });
    this.items = {};
    for (const [k, n] of [['petalo1', 400], ['petalo2', 200], ['petalo3', 200], ['pan', 20], ['iman', 20], ['sagrario', 4], ['veladora', 8], ['cohete', 24]])
      this.items[k] = new Swarm(s, geo(k), inst, n, { anim: true });
    this.dogs = new Swarm(s, geo('xolo'), inst, 4, { anim: true, shadow: true });

    this.playerMat = makeMaterial();
    this.player = new T.Mesh(geo('farolero'), this.playerMat);
    this.player.castShadow = true;
    s.add(this.player);

    // efectos sin iluminación (colores > 1 para que florezcan)
    const glow = () => new T.MeshBasicMaterial({ color: '#fff' });
    this.bolts = new Swarm(s, new T.OctahedronGeometry(0.2), glow(), 80, { color: true });
    this.shots = new Swarm(s, new T.IcosahedronGeometry(0.2, 1), glow(), 240, { color: true });
    this.bits = new Swarm(s, new T.TetrahedronGeometry(0.11), glow(), 900, { color: true });
    const ringGeo = new T.RingGeometry(0.86, 1, 40).rotateX(-Math.PI / 2);
    const ringMat = new T.MeshBasicMaterial({ color: '#fff', transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
    this.rings = new Swarm(s, ringGeo, ringMat, 40, { color: true });
    this.balls = new Swarm(s, new T.IcosahedronGeometry(1, 1), new T.MeshBasicMaterial({ transparent: true, blending: T.AdditiveBlending, depthWrite: false }), 16, { color: true });
    this.discMat = new T.ShaderMaterial({
      transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      uniforms: { t: { value: 0 } },
      vertexShader: 'varying vec2 p; void main(){ p = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `varying vec2 p; uniform float t;
        void main(){ float r = length(p); float a = atan(p.y, p.x);
          float s = sin(a*3.0 + t*0.8 + r*7.0)*0.5 + sin(a*5.0 - t*1.1 - r*5.0)*0.5;
          float k = smoothstep(1.0, 0.92, r) * (0.10 + 0.14*smoothstep(0.1, 0.9, s) + 0.45*smoothstep(0.9, 0.985, r));
          gl_FragColor = vec4(vec3(0.62, 0.48, 1.0) * k, 1.0); }`,
    });
    this.aura = new T.Mesh(new T.CircleGeometry(1, 48).rotateX(-Math.PI / 2), this.discMat);
    this.aura.visible = false;
    s.add(this.aura);
    this.aim = new T.Mesh(new T.PlaneGeometry(2.4, 11).rotateX(-Math.PI / 2).translate(0, 0, 5.5), new T.MeshBasicMaterial({ color: '#ff3040', transparent: true, opacity: 0.3, depthWrite: false }));
    this.aim.visible = false;
    s.add(this.aim);

    this.groundMat = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    this.ground = new T.Mesh(new T.PlaneGeometry(96, 96, 72, 72).rotateX(-Math.PI / 2).toNonIndexed(), this.groundMat);
    const n = this.ground.geometry.attributes.position.count;
    this.ground.geometry.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 3), 3));
    this.ground.geometry.deleteAttribute('uv');
    this.groundBase = this.ground.geometry.attributes.position.array.slice();
    this.ground.receiveShadow = true;
    this.ground.frustumCulled = false;
    s.add(this.ground);

    this.moonBall = new T.Mesh(new T.IcosahedronGeometry(3, 2), new T.MeshBasicMaterial({ color: new T.Color(1.0, 0.86, 0.62), fog: false }));
    s.add(this.moonBall);

    this.particles = []; this.fxRings = []; this.fxBalls = []; this.numbers = [];
    this.shake = 0; this.hurt = 0; this.dawn = 0; this.dawnTarget = 0; this.time = 0; this.walk = 0; this.face = 0.5;
    this.lampFlash = 0; this.fireflies = [];
    for (let i = 0; i < 46; i++) this.fireflies.push({ a: Math.random() * TAU, x: (Math.random() - 0.5) * 40, z: (Math.random() - 0.5) * 34, y: 0.5 + Math.random() * 2, c: Math.random() });

    this.composer = new T.EffectComposer(r, new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 }));
    this.composer.addPass(new T.RenderPass(s, this.camera));
    this.bloom = new T.UnrealBloomPass(new T.Vector2(256, 256), 0.32, 0.45, 1.05);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new T.OutputPass());
    this.grade = new T.ShaderPass(GradeShader);
    this.composer.addPass(this.grade);
    this.setQuality(2);
  }

  /* 2 = alta, 1 = media, 0 = baja */
  setQuality(level) {
    this.quality = level;
    this.bloom.enabled = level > 0;
    this.moon.castShadow = level > 0;
    const size = level === 2 ? 2048 : 1024;
    if (this.moon.shadow.mapSize.x !== size) {
      this.moon.shadow.mapSize.set(size, size);
      if (this.moon.shadow.map) { this.moon.shadow.map.dispose(); this.moon.shadow.map = null; }
    }
    this.resize();
  }

  resize() {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight;
    const dpr = Math.min(devicePixelRatio || 1, [1, 1.35, 2][this.quality]) * (this.quality === 0 ? 0.8 : 1);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.composer.setPixelRatio(dpr);
    this.composer.setSize(w, h);
    this.camera.aspect = w / h;
    // en vertical se aleja un poco para ver a los lados
    this.dist = w / h < 1 ? 1.16 : 1;
    this.camera.fov = w / h < 1 ? 52 : 42;
    this.camera.updateProjectionMatrix();
    this.w = w; this.h = h;
  }

  reset() {
    this.particles.length = this.fxRings.length = this.fxBalls.length = this.numbers.length = 0;
    this.chunkKey = null;
    this.dawn = this.dawnTarget = 0;
    this.focus.set(0, 0, 0);
  }

  /* ---------- escenario ---------- */
  buildGround(cx, cz) {
    const g = this.ground.geometry, pos = g.attributes.position, c = g.attributes.color, b = this.groundBase;
    const ox = cx * CHUNK + CHUNK / 2, oz = cz * CHUNK + CHUNK / 2;
    const A = new T.Color('#33456e'), B = new T.Color('#2c5a5e'), P = new T.Color('#7a5a68'), t = new T.Color();
    const height = (x, z) => ((hash2(Math.round(x * 2), Math.round(z * 2)) % 1000) / 1000) * 0.16 - 0.13;
    for (let i = 0; i < pos.count; i += 3) {
      let mx = 0, mz = 0;
      for (let k = 0; k < 3; k++) {
        const x = b[(i + k) * 3] + ox, z = b[(i + k) * 3 + 2] + oz;
        pos.setXYZ(i + k, x, height(x, z), z);
        mx += x / 3; mz += z / 3;
      }
      const n1 = Math.sin(mx * 0.17 + Math.sin(mz * 0.11) * 2) * 0.5 + 0.5;
      const path = Math.abs(Math.sin(mx * 0.085 + Math.sin(mz * 0.07) * 1.4) * Math.cos(mz * 0.06 - 0.4 + Math.sin(mx * 0.05)));
      t.copy(A).lerp(B, n1);
      if (path < 0.2) t.lerp(P, Math.min(0.8, (0.2 - path) * 7));
      t.multiplyScalar(0.82 + ((hash2(Math.round(mx * 9), Math.round(mz * 9)) % 100) / 100) * 0.26);
      for (let k = 0; k < 3; k++) c.setXYZ(i + k, t.r, t.g, t.b);
    }
    pos.needsUpdate = c.needsUpdate = true;
    g.computeVertexNormals();
  }

  buildProps(cx, cz) {
    for (const k in this.props) this.props[k].begin();
    this.lightProps = [];
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++)
      for (const p of chunkProps(cx + i, cz + j).all) {
        const y = p.type === 'flor' || p.type === 'pasto' ? -0.04 : -0.03;
        this.props[p.type].add(p.x, y, p.z, 0, p.rot, 0, p.s);
        if (LIGHTS[p.type]) this.lightProps.push(p);
      }
    for (const k in this.props) this.props[k].end();
  }

  /* ---------- efectos ---------- */
  burst(x, y, z, n, color, speed = 4, up = 4, life = 0.7, size = 1) {
    if (this.reduced) n = Math.ceil(n / 3);
    const c = new T.Color(color);
    for (let i = 0; i < n && this.particles.length < 880; i++) {
      const a = Math.random() * TAU, s = speed * (0.35 + Math.random() * 0.8);
      const k = 0.7 + Math.random() * 0.7;
      this.particles.push({ x, y, z, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: up * (0.3 + Math.random() * 0.9), t: life * (0.6 + Math.random() * 0.6), life, r: c.r * k, g: c.g * k, b: c.b * k, s: size * (0.6 + Math.random() * 0.8), spin: Math.random() * 9 });
    }
  }
  ring(x, z, r, color, t = 0.45, from = 0.2) { this.fxRings.push({ x, z, r, from, t, life: t, c: new T.Color(color) }); }
  ball(x, z, r, color, t = 0.28) { this.fxBalls.push({ x, z, r, t, life: t, c: new T.Color(color) }); }
  light(x, z, color, power) { this.flash.position.set(x, 1.6, z); this.flash.color.set(color); this.flash.intensity = power; }
  kick(k) { if (!this.reduced) this.shake = Math.min(1, Math.max(this.shake, k)); }

  handle(ev) {
    switch (ev.t) {
      case 'hit':
        this.numbers.push({ x: ev.x + (Math.random() - 0.5) * 0.5, z: ev.z, y: 1.7, t: 0.6, v: Math.round(ev.dmg), crit: ev.crit });
        if (this.numbers.length > 70) this.numbers.shift();
        if (ev.source !== 'copal') this.burst(ev.x, 1, ev.z, 2, WEAPONS[ev.source]?.color || '#fff', 3, 3, 0.35, 0.8);
        break;
      case 'kill': {
        const boss = ENEMIES[ev.type].boss;
        const c = { calaca: '#efe3cc', murcielago: '#e0509a', anima: '#4fe6e0', gargola: '#8f98bd', nahual: '#ff9d3c', granNahual: '#ff9d3c' }[ev.type];
        this.burst(ev.x, 0.9, ev.z, boss ? 130 : ev.type === 'gargola' ? 18 : 8, c, boss ? 10 : 3.6, boss ? 10 : 4.5, boss ? 1.5 : 0.65, boss ? 2.2 : 1.25);
        if (boss) { this.ring(ev.x, ev.z, 11, '#ffb35c', 0.9); this.ball(ev.x, ev.z, 4, '#ff9d3c', 0.5); this.light(ev.x, ev.z, '#ffb060', 220); this.kick(1); }
        break;
      }
      case 'nova':
        this.ring(ev.x, ev.z, ev.r, '#ff9a20', 0.42);
        for (let i = 0; i < (this.reduced ? 8 : 26); i++) {
          const a = (i / 26) * TAU, s = ev.r * 2.1;
          this.particles.push({ x: ev.x, y: 0.5, z: ev.z, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: 2.2 + Math.random() * 1.5, t: 0.55, life: 0.55, r: 2.2, g: 0.75 + Math.random() * 0.5, b: 0.05, s: 1.7, spin: Math.random() * 9 });
        }
        break;
      case 'boom': {
        const c = ['#ff3d8a', '#ffc12e', '#38e0c0', '#a86bff', '#4aa8ff'][Math.floor(ev.hue * 5)];
        this.ball(ev.x, ev.z, ev.r * 0.9, c); this.ring(ev.x, ev.z, ev.r * 1.25, c, 0.35);
        this.burst(ev.x, 0.8, ev.z, 26, c, 7.5, 6, 0.8, 1.1); this.burst(ev.x, 0.8, ev.z, 8, '#fff2c0', 5, 7, 0.7);
        this.light(ev.x, ev.z, c, 90); this.kick(0.28);
        break;
      }
      case 'slam': this.ring(ev.x, ev.z, 5, '#ff7a2b', 0.45); this.burst(ev.x, 0.2, ev.z, 26, '#b08a80', 6, 4, 0.7, 1.5); this.kick(0.6); break;
      case 'bite': this.burst(ev.x, 0.9, ev.z, 6, '#7dffe2', 4, 3, 0.4); break;
      case 'hurt': this.hurt = 1; this.kick(0.5); this.burst(ev.x, 1.1, ev.z, 10, '#ff4050', 5, 4, 0.5); break;
      case 'dash': this.ring(ev.x, ev.z, 1.6, '#ffc870', 0.3); this.burst(ev.x, 0.4, ev.z, 12, '#ffb648', 4, 2, 0.5); break;
      case 'fire': this.lampFlash = 1; break;
      case 'pick':
        if (ev.kind === 'xp') this.burst(ev.x, 0.9, ev.z, 2, '#ffb347', 1.5, 3, 0.4, 0.8);
        else { this.ring(ev.x, ev.z, 3, '#ffe08a', 0.5); this.burst(ev.x, 1, ev.z, 24, '#ffd060', 4, 6, 0.8); }
        break;
      case 'level': this.ring(ev.x, ev.z, 4.5, '#ffd060', 0.7); this.burst(ev.x, 0.6, ev.z, 36, '#ffc040', 4, 8, 1.1, 1.2); this.light(ev.x, ev.z, '#ffc860', 110); break;
      case 'win': this.dawnTarget = 1; break;
    }
  }

  /* ---------- cuadro ---------- */
  render(run, dt, { menu = false, paused = false } = {}) {
    const t = (this.time += dt), p = run.player;
    const cx = Math.floor(p.x / CHUNK), cz = Math.floor(p.z / CHUNK), key = cx + ',' + cz;
    if (key !== this.chunkKey) { this.chunkKey = key; this.buildGround(cx, cz); this.buildProps(cx, cz); }
    const ft = paused ? 0 : dt;

    // jugador
    const sp = Math.hypot(p.vx, p.vz) * (run.phase === 'play' && !menu ? 1 : 0);
    this.walk += ft * sp * 2.5;
    const want = menu ? 0.45 + Math.sin(t * 0.5) * 0.15 : Math.atan2(p.dirX, p.dirZ);
    this.face += Math.atan2(Math.sin(want - this.face), Math.cos(want - this.face)) * Math.min(1, dt * 14);
    const mv = Math.min(1, sp / 4);
    this.player.position.set(p.x, Math.abs(Math.sin(this.walk)) * 0.09 * mv, p.z);
    this.player.rotation.set(mv * 0.13 + (p.dash > 0 ? 0.35 : 0), this.face, Math.sin(this.walk) * 0.05 * mv, 'YXZ');
    this.player.scale.setScalar(1.12);
    if (run.phase === 'dead') { this.player.rotation.x = -1.45; this.player.position.y = 0.3; }
    this.player.visible = !(p.invuln > 0 && run.phase === 'play' && Math.sin(t * 45) > 0.35);
    this.playerMat.userData.u.uAnim.value.set(this.walk, mv * 0);
    if (mv < 0.05) this.playerMat.userData.u.uAnim.value.x = 0;

    // enemigos
    for (const k in this.mobs) this.mobs[k].begin();
    this.aim.visible = false;
    let boss = null;
    for (const e of run.enemies) {
      const c = ENEMIES[e.type], fl = e.flash > 0 ? 0.42 : 0;
            if (e.type === 'calaca') this.mobs.calaca.add(e.x, Math.abs(Math.sin(e.age * 7)) * 0.07, e.z, 0.12, e.dir, Math.sin(e.age * 7) * 0.09, 1.05, undefined, undefined, e.age * 7, fl);
      else if (e.type === 'murcielago') this.mobs.murcielago.add(e.x, Math.sin(e.age * 4) * 0.22, e.z, 0.1, e.dir, Math.sin(e.age * 3.1) * 0.35, 1.15, undefined, undefined, e.age * 13, fl);
      else if (e.type === 'anima') this.mobs.anima.add(e.x, 0.25 + Math.sin(e.age * 2.4) * 0.14, e.z, 0.1, e.dir, Math.sin(e.age * 1.7) * 0.1, 1.05, undefined, undefined, 0, fl);
      else if (e.type === 'gargola') this.mobs.gargola.add(e.x, Math.abs(Math.sin(e.age * 3.4)) * 0.08, e.z, 0.06, e.dir, Math.sin(e.age * 3.4) * 0.06, 1, undefined, undefined, e.age * 3.4, fl);
      else {
        boss = boss && boss.maxHp > e.maxHp ? boss : e;
        const run2 = e.mode === 'charge' ? 16 : e.mode === 'aim' ? 0 : 7, crouch = e.mode === 'aim' ? 0.85 : 1;
        this.mobs.nahual.add(e.x, 0, e.z, e.mode === 'aim' ? 0.12 : 0, e.dir, 0, c.scale, c.scale * crouch, c.scale, e.age * run2, fl * 0.5);
        if (e.mode === 'aim') {
          this.aim.visible = true;
          this.aim.position.set(e.x, 0.07, e.z);
          this.aim.rotation.y = Math.atan2(e.cx, e.cz);
          this.aim.scale.set(c.scale, 1, 1);
          this.aim.material.opacity = 0.2 + Math.sin(t * 28) * 0.1;
        }
      }
    }
    for (const k in this.mobs) this.mobs[k].end();
    this.boss = boss;

    // objetos
    for (const k in this.items) this.items[k].begin();
    for (const g of run.gems) {
      const y = 0.42 + Math.sin(t * 3 + g.x * 3) * 0.08;
      if (g.kind === 'xp') this.items[g.v >= 6 ? 'petalo3' : g.v >= 3 ? 'petalo2' : 'petalo1'].add(g.x, y, g.z, 0.35, t * 2 + g.x, 0, g.v >= 3 ? 1.3 : 1);
      else if (g.kind === 'ofrenda') this.items.sagrario.add(g.x, 0, g.z, 0, Math.sin(t) * 0.2, 0, 0.75 + Math.sin(t * 4) * 0.03);
      else this.items[g.kind].add(g.x, y + 0.25, g.z, 0.2, t * 2, 0, 1.35);
    }
    const vw = run.weapons.find((w) => w.id === 'veladoras');
    if (vw && !menu) {
      const c = WEAPONS.veladoras.levels[vw.level - 1];
      for (let i = 0; i < c.count; i++) {
        const a = run.orbit + (i / c.count) * TAU, x = p.x + Math.cos(a) * c.radius, z = p.z + Math.sin(a) * c.radius;
        this.items.veladora.add(x, 0.95, z, 0, 0, Math.sin(t * 5 + i) * 0.1, 1.35);
        if (ft && Math.random() < 0.35) this.burst(x, 1.2, z, 1, '#ff8a3c', 0.4, 1.2, 0.4, 0.8);
      }
    }
    for (const r of run.rockets) {
      const k = r.t / r.total;
      this.items.cohete.add(r.x + k * 5, 0.4 + k * 13, r.z - k * 4, 0, 0, -0.35, 1.5);
      this.rings.pre ||= [];
      this.rings.pre.push([r.x, r.z, r.area * (0.5 + 0.5 * (1 - k))]);
      if (ft) this.burst(r.x + k * 5, 0.8 + k * 13, r.z - k * 4, 1, '#ffc040', 0.5, 0.6, 0.4);
    }
    for (const k in this.items) this.items[k].end();

    this.dogs.begin();
    run.dogs.forEach((d, i) => this.dogs.add(d.x, d.moving ? Math.abs(Math.sin(t * 13 + i)) * 0.14 : 0, d.z, 0, d.dir, 0, 1.15, undefined, undefined, d.moving ? t * 15 + i : 0, 0));
    this.dogs.end();

    this.bolts.begin();
    for (const b of run.bolts) {
      this.bolts.add(b.x, 1.05, b.z, 0, Math.atan2(b.vx, b.vz), 0, 0.75, 0.75, 2.6, 0, 0, col.setRGB(3.6, 1.25, 0.2));
      if (ft && Math.random() < 0.5) this.burst(b.x, 1.05, b.z, 1, '#ff8a2c', 0.6, 0.6, 0.3, 0.8);
    }
    this.bolts.end();
    this.shots.begin();
    for (const s of run.shots) this.shots.add(s.x, 0.9, s.z, t * 6, t * 4, 0, 1.1 + Math.sin(t * 20) * 0.12, undefined, undefined, 0, 0, col.setRGB(0.6, 3.4, 3.2));
    this.shots.end();

    const cw = run.weapons.find((w) => w.id === 'copal');
    this.aura.visible = !!cw && !menu;
    if (cw) { this.aura.position.set(p.x, 0.1, p.z); this.aura.scale.setScalar(WEAPONS.copal.levels[cw.level - 1].radius); this.discMat.uniforms.t.value = t; }

    // partículas y luciérnagas
    this.bits.begin();
    let keep = 0;
    for (const b of this.particles) {
      b.t -= ft;
      if (b.t <= 0) continue;
      b.vy -= 13 * ft; b.x += b.vx * ft; b.y += b.vy * ft; b.z += b.vz * ft;
      if (b.y < 0.06) { b.y = 0.06; b.vy *= -0.4; b.vx *= 0.7; b.vz *= 0.7; }
      const k = Math.min(1, (b.t / b.life) * 2) * b.s;
      this.bits.add(b.x, b.y, b.z, b.spin + t * 7, b.spin, 0, k, undefined, undefined, 0, 0, col.setRGB(b.r * 1.15, b.g * 1.15, b.b * 1.15));
      this.particles[keep++] = b;
    }
    this.particles.length = keep;
    for (const f of this.fireflies) {
      const wrap = (v, c, s) => c + ((((v - c + s / 2) % s) + s) % s) - s / 2;
      const x = wrap(f.x + Math.sin(t * 0.5 + f.a) * 1.4, p.x, 40), z = wrap(f.z + Math.cos(t * 0.4 + f.a * 2) * 1.4, p.z - 3, 34);
      const k = (Math.sin(t * 2 + f.a * 5) * 0.5 + 0.5) * 0.5 + 0.15;
      this.bits.add(x, f.y + Math.sin(t + f.a) * 0.4, z, t, f.a, 0, k, undefined, undefined, 0, 0, f.c < 0.7 ? col.setRGB(3.2, 1.6, 0.4) : col.setRGB(0.5, 2.6, 2.2));
    }
    this.bits.end();

    this.rings.begin();
    for (const [x, z, r] of this.rings.pre || []) this.rings.add(x, 0.09, z, 0, 0, 0, r, 1, r, 0, 0, col.setRGB(0.9, 0.18, 0.4));
    this.rings.pre = [];
    this.fxRings = this.fxRings.filter((r) => (r.t -= ft) > 0);
    for (const r of this.fxRings) {
      const k = 1 - r.t / r.life, e = 1 - (1 - k) ** 3, s = r.from + (r.r - r.from) * e, f = (1 - k) * 1.5;
      this.rings.add(r.x, 0.14, r.z, 0, 0, 0, s, 1, s, 0, 0, col.setRGB(r.c.r * f, r.c.g * f, r.c.b * f));
    }
    if (p.dashCd <= 0 && run.phase === 'play' && !menu) this.rings.add(p.x, 0.1, p.z, 0, 0, 0, 0.72, 1, 0.72, 0, 0, col.setRGB(0.55, 0.34, 0.1));
    this.rings.end();
    this.balls.begin();
    this.fxBalls = this.fxBalls.filter((r) => (r.t -= ft) > 0);
    for (const r of this.fxBalls) { const k = 1 - r.t / r.life, f = (1 - k) * 0.75; this.balls.add(r.x, 0.6, r.z, k * 2, k * 3, 0, r.r * (0.35 + 0.65 * Math.sqrt(k)), undefined, undefined, 0, 0, col.setRGB(r.c.r * f, r.c.g * f, r.c.b * f)); }
    this.balls.end();

    // luces
    this.lampFlash *= Math.exp(-9 * dt);
    this.flash.intensity *= Math.exp(-7 * dt);
    const fl = 1 + Math.sin(t * 9.3) * 0.05 + Math.sin(t * 23) * 0.04;
    const a = this.face;
    this.lamp.position.set(p.x + Math.sin(a) * 0.7 + Math.cos(a) * 0.4, 4.1, p.z + Math.cos(a) * 0.7 - Math.sin(a) * 0.4);
    this.lamp.intensity = (27 * fl + this.lampFlash * 7) * (run.phase === 'dead' ? 0.25 : 1) * (1 - this.dawn * 0.7);
    const near = this.lightProps.map((l) => [(l.x - p.x) ** 2 + (l.z - p.z) ** 2, l]).sort((x, y) => x[0] - y[0]);
    this.fires.forEach((l, i) => {
      const n = near[i];
      if (!n) { l.intensity = 0; return; }
      const [h, pow, reach] = LIGHTS[n[1].type];
      const cut = near[this.fires.length] ? Math.sqrt(near[this.fires.length][0]) : 20;
      const fade = Math.max(0, Math.min(1, (cut - Math.sqrt(n[0])) / 2.5)); // evita saltos al cambiar de vela
      l.position.set(n[1].x, h, n[1].z + 0.5);
      l.distance = reach;
      l.intensity = pow * fade * (1 + Math.sin(t * 11 + n[1].x * 7) * 0.12);
    });

    // amanecer
    this.dawn += (this.dawnTarget - this.dawn) * Math.min(1, dt * 0.7);
    const d = this.dawn;
    this.scene.background.copy(this.night.bg).lerp(this.day.bg, d);
    this.scene.fog.color.copy(this.scene.background);
    this.hemi.color.copy(this.night.sky).lerp(this.day.sky, d);
    this.hemi.groundColor.copy(this.night.ground).lerp(this.day.ground, d);
    this.moon.color.copy(this.night.moon).lerp(this.day.moon, d);
    this.moon.intensity = 2.3 + d * 1.4;

    // cámara
    this.focus.x += (p.x + p.vx * 0.12 * !menu - this.focus.x) * Math.min(1, dt * 7);
    this.focus.z += (p.z + p.vz * 0.12 * !menu - this.focus.z) * Math.min(1, dt * 7);
    const f = this.focus, k = this.dist;
    this.shake *= Math.exp(-6 * dt);
    const sx = Math.sin(t * 61) * this.shake * 0.4, sy = Math.cos(t * 53) * this.shake * 0.4;
    this.moonBall.visible = menu;
    const wide = this.w / this.h > 1;
    if (menu) {
      const o = wide ? 1.9 : 0;
      this.camera.position.set(f.x - o + Math.sin(t * 0.12) * 0.6, wide ? 3.0 : 3.2, f.z + (wide ? 8.2 : 9.4));
      this.camera.lookAt(f.x - o, wide ? 1.75 : 0.2, f.z);
      this.moonBall.position.set(f.x + (wide ? 15 : 5.5), wide ? 8.7 : 8.2, f.z - 40);
    } else {
      this.camera.position.set(f.x + sx, 14.2 * k + sy, f.z + 12 * k);
      this.camera.lookAt(f.x + sx, 0.6, f.z - 0.4);
    }
    this.moon.position.set(Math.round(f.x) - 13, 24, Math.round(f.z) - 9);
    this.moon.target.position.set(Math.round(f.x), 0, Math.round(f.z));

    this.hurt *= Math.exp(-4 * dt);
    const u = this.grade.uniforms;
    u.uHurt.value = this.hurt; u.uDawn.value = d;
    u.uLow.value = run.phase === 'play' && p.hp < p.maxHp * 0.3 ? 0.35 + Math.sin(t * 5) * 0.12 : 0;
    this.composer.render(dt);
  }

  // Números de daño en un lienzo 2D aparte: cientos no cuestan casi nada.
  drawNumbers(ctx, dt) {
    ctx.clearRect(0, 0, this.w, this.h);
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    this.numbers = this.numbers.filter((n) => (n.t -= dt) > 0);
    for (const n of this.numbers) {
      const k = 1 - n.t / 0.6;
      v3.set(n.x, n.y + k * 0.9, n.z).project(this.camera);
      const x = (v3.x * 0.5 + 0.5) * this.w, y = (-v3.y * 0.5 + 0.5) * this.h;
      ctx.globalAlpha = Math.min(1, n.t * 5);
      ctx.font = `800 ${n.crit ? 24 : 16}px "Alegreya Sans", sans-serif`;
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(20,12,40,.85)';
      ctx.fillStyle = n.crit ? '#ffc93d' : '#fff6e6';
      ctx.strokeText(n.v, x, y); ctx.fillText(n.v, x, y);
    }
    ctx.globalAlpha = 1;
  }
}
