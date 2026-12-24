// Звукові ефекти мультика. Кожен рецепт малює звук у «голосі» V і не знає, живий це контекст чи офлайн.
import { liveRig, isPaused, whenUnlocked, cached, noiseBuffer, pluckBuffer, curve, cheapFilter, panner, mtof, rnd } from './audio.js';

const pick = (a) => a[Math.floor(Math.random() * a.length)];
const pts = (x) => (Array.isArray(x) ? x : [[0, x]]);

// ---------- голос: усі джерела одного ефекту ----------
class V {
  constructor(rig, t, { gain = 1, pan = 0, rate = 1, dur } = {}) {
    this.ctx = rig.ctx; this.t = t; this.rate = rate; this.dur = dur;
    this.srcs = []; this.end = t; this.left = 0; this.done = null;
    this.master = this.ctx.createGain(); this.master.gain.value = gain;
    this.pan = panner(this.ctx, pan);
    this.send = this.ctx.createGain(); this.send.gain.value = 0;
    this.master.connect(this.pan); this.pan.connect(rig.sfx);
    this.master.connect(this.send); this.send.connect(rig.verb);
    this.out = this.master;
  }
  reverb(x) { this.send.gain.value = x; }
  /** Точки часу з урахуванням темпу відтворення. */
  tp(p, at = 0) { return pts(p).map(([a, v]) => [(a + at) / this.rate, v]); }
  gain(v = 1, to) { const g = this.ctx.createGain(); g.gain.value = v; g.connect(to || this.out); return g; }
  env(e, at, to, mul = 1) {
    const g = this.ctx.createGain();
    g.gain.value = 0;
    curve(g.gain, this.t, this.tp(e, at), { mul });
    g.connect(to || this.out);
    return g;
  }
  filter(type, f, q = 0.7, to, at = 0) {
    const b = this.ctx.createBiquadFilter();
    b.type = type; b.Q.value = q; cheapFilter(b);
    curve(b.frequency, this.t, this.tp(f, at), { mul: this.rate, exp: true });
    b.connect(to || this.out);
    return b;
  }
  run(src, at, len, offset) {
    const t0 = this.t + at / this.rate, t1 = t0 + len / this.rate;
    if (offset === undefined) src.start(t0); else src.start(t0, offset);
    src.stop(t1 + 0.02);
    this.srcs.push(src); this.left++; this.end = Math.max(this.end, t1);
    src.onended = () => { if (--this.left <= 0) this.free(); };
    return src;
  }
  free() {
    if (this.freed) return;
    this.freed = true;
    try { this.master.disconnect(); this.pan.disconnect(); this.send.disconnect(); } catch { /* уже від'єднано */ }
    this.done?.();
  }
  /** Тон: w форма, f висота, e гучність, vib [швидкість, глибина у герцах], lp фільтр. */
  tone({ w = 'sine', f = 440, e, at = 0, det = 0, vib, lp, q = 0.7, to }) {
    const len = e[e.length - 1][0], o = this.ctx.createOscillator();
    o.type = w; o.detune.value = det;
    curve(o.frequency, this.t, this.tp(f, at), { mul: this.rate, exp: true });
    const g = this.env(e, at, to);
    o.connect(lp ? this.filter('lowpass', lp, q, g, at) : g);
    if (vib) this.lfo(vib[0], vib[1], o.frequency, at, len);
    this.run(o, at, len);
    return this;
  }
  lfo(rate, depth, param, at, len, w = 'sine') {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = w; o.frequency.value = rate; g.gain.value = depth;
    o.connect(g); g.connect(param);
    this.run(o, at, len);
  }
  /** Дзвін на частотній модуляції: r співвідношення, i яскравість. */
  bell({ f, r = 3.5, i = 1.5, e, at = 0, to }) {
    const len = e[e.length - 1][0], c = this.ctx.createOscillator(), m = this.ctx.createOscillator(), mg = this.ctx.createGain();
    c.frequency.value = f * this.rate; m.frequency.value = f * r * this.rate;
    mg.gain.value = 0;
    curve(mg.gain, this.t, this.tp([[0, i * f], [len * 0.4, i * f * 0.12], [len, 0]], at));
    m.connect(mg); mg.connect(c.frequency); c.connect(this.env(e, at, to));
    this.run(c, at, len); this.run(m, at, len);
    return this;
  }
  noise({ c = 'white', ty = 'bandpass', f = 1000, q = 0.7, e, at = 0, to }) {
    const len = e[e.length - 1][0], s = this.ctx.createBufferSource();
    s.buffer = noiseBuffer(this.ctx, c); s.loop = true;
    s.connect(this.filter(ty, f, q, this.env(e, at, to), at));
    this.run(s, at, len, rnd(0, 1.6));
    return this;
  }
  /** Тремтіння гучності: повертає вузол, у який лити звук. */
  am(rate, depth, at, len, to, w = 'sine') {
    const g = this.gain(1 - depth / 2, to);
    this.lfo(rate, depth / 2, g.gain, at, len, w);
    return g;
  }
  /** Горло або корпус: паралельні резонанси [частота чи точки, добротність, гучність]. */
  mouth(forms, at = 0, to) {
    const inp = this.ctx.createGain();
    for (const [f, q, g] of forms) inp.connect(this.filter('bandpass', f, q, this.gain(g, to), at));
    return inp;
  }
  pluck(midi, g, at = 0, opt) {
    const s = this.ctx.createBufferSource(), n = this.gain(g);
    s.buffer = pluckBuffer(this.ctx, midi, opt); s.playbackRate.value = this.rate;
    s.connect(n); this.run(s, at, s.buffer.duration);
    return this;
  }
  sample(buf, { g = 1, at = 0, len = buf.duration, loop = false, e, speed = 1 }) {
    const s = this.ctx.createBufferSource();
    s.buffer = buf; s.loop = loop; s.playbackRate.value = this.rate * speed;
    if (loop) { s.loopStart = 0.6; s.loopEnd = buf.duration - 0.6; }
    s.connect(e ? this.env(e, at, null, g) : this.gain(g));
    this.run(s, at, len, loop ? 0.6 : 0);
    return this;
  }
  stop(fade = 0.2) {
    const t = this.ctx.currentTime, p = this.master.gain, f = Math.max(0.01, fade);
    p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); p.linearRampToValueAtTime(0, t + f);
    for (const s of this.srcs) try { s.stop(t + f + 0.02); } catch { /* вже стих */ }
  }
}

// ---------- дрібні цеглинки ----------
const hit = (g, len, a = 0.002) => [[0, 0], [a, g], [len, 0]];
const hold = (g, len, a = 0.05, r = 0.1) => [[0, 0], [a, g], [Math.max(a + 0.001, len - r), g], [len, 0]];
const tick = (v, at, f, g, len = 0.02) => v.noise({ ty: 'bandpass', f, q: 2.5, e: hit(g, len, 0.001), at });
// удар: низ для навушників і «тук» вище, бо телефон низу не грає
const thump = (v, at, f, g, len = 0.18) => {
  v.tone({ f: [[0, f * 2], [0.03, f * 1.15], [len, f * 0.7]], e: hit(g, len), at });
  v.tone({ w: 'triangle', f: [[0, f * 5.5], [0.03, f * 4], [len * 0.6, f * 2.8]], e: hit(g * 0.42, len * 0.6), at });
};
const chime = (v, midi, at, g, len = 1.2) => v.bell({ f: mtof(midi), r: 3.01, i: 1.1, e: hit(g, len), at });
const cloth = (v, at, g, len = 0.12, f = 1500) => v.noise({ c: 'pink', f: [[0, f * 0.7], [len * 0.5, f * 1.3], [len, f * 0.6]], q: 0.6, e: [[0, 0], [len * 0.35, g], [len, 0]], at });
const crackle = (v, n, len, f0, f1, g, at = 0) => { for (let i = 0; i < n; i++) tick(v, at + rnd(0, len), rnd(f0, f1), g * rnd(0.3, 1), rnd(0.008, 0.03)); };
const jingle = (v, at, g) => {
  for (const f of [4180, 5230, 6410, 7790, 9350]) v.tone({ f: f * rnd(0.985, 1.015), e: hit(g * rnd(0.12, 0.26), rnd(0.09, 0.2), 0.001), at: at + rnd(0, 0.012) });
  v.noise({ ty: 'highpass', f: 6500, e: hit(g * 0.22, 0.05, 0.001), at });
};
/** Собаче «гав»: f висота, s розмір пащі (1 — велика). */
const woof = (v, at, f, s, g, len = 0.18) => {
  const m = v.mouth([[[[0, 500 / s], [len * 0.35, 1050 / s], [len, 520 / s]], 3, 1.6], [1750 / s, 4, 0.9], [2900 / s, 4, 0.35]], at);
  v.tone({ w: 'sawtooth', f: [[0, f * 0.75], [len * 0.3, f * 1.35], [len, f * 0.7]], e: [[0, 0], [0.012, g], [len * 0.5, g * 0.7], [len, 0]], at, to: m });
  v.noise({ c: 'pink', f: 1400 / s, q: 0.8, e: hit(g * 0.4, len * 0.6, 0.008), at });
};
/** Скрип: сухе тертя «прилип-зірвався» крізь резонанси дерева. */
const squeak = (v, at, len, f0, f1, g, res = [620, 1180, 2050]) => {
  const m = v.mouth([[res[0], 9, 1.5], [res[1], 11, 1.2], [res[2], 12, 0.7]], at);
  const p = [];
  for (let i = 0; i <= 8; i++) p.push([len * i / 8, (f0 + (f1 - f0) * Math.sin(Math.PI * i / 9)) * rnd(0.86, 1.14)]);
  v.tone({ w: 'sawtooth', f: p, e: [[0, 0], [len * 0.15, g * 0.6], [len * 0.55, g], [len, 0]], at, to: m });
};
const putt = (v, at, g, f = 62) => {
  v.tone({ w: 'triangle', f: [[0, f * 1.9], [0.07, f]], e: hit(g, 0.09), at });
  v.noise({ c: 'pink', f: 420, q: 0.8, e: hit(g * 0.9, 0.07), at });
  tick(v, at + 0.006, 1500, g * 0.3);
};
const engineBody = (v, D, g, lp) => {
  const e = hold(g, D, Math.min(0.35, D / 4), Math.min(0.6, D / 3)), a = v.am(5.3, 0.22, 0, D);
  for (const [f, w, k] of [[73, 'sawtooth', 0.5], [73.9, 'sawtooth', 0.5], [146.6, 'square', 0.18], [220.4, 'triangle', 0.4]]) {
    v.tone({ w, f, e: e.map(([t, x]) => [t, x * k]), lp, vib: [0.7, f * 0.012], to: a });
  }
  v.noise({ c: 'pink', f: lp * 1.6, q: 0.5, e: e.map(([t, x]) => [t, x * 0.35]), to: a });
  return e;
};

// ---------- рецепти ----------
const R = {
  // --- лист ---
  seal(v) { v.reverb(0.12); thump(v, 0, 130, 0.5, 0.12); tick(v, 0, 2100, 0.9, 0.03); tick(v, 0.028, 3300, 0.6); tick(v, 0.07, 1700, 0.5, 0.03); crackle(v, 9, 0.16, 1800, 5200, 0.4, 0.04); cloth(v, 0.16, 0.35, 0.26, 3600); },
  paper(v) {
    v.reverb(0.08);
    for (const [at, g, l] of [[0, 0.5, 0.2], [0.17, 0.4, 0.16], [0.34, 0.55, 0.26]]) v.noise({ ty: 'bandpass', f: [[0, 2300], [l * 0.6, 5200], [l, 3000]], q: 0.6, e: [[0, 0], [l * 0.3, g], [l, 0]], at });
    crackle(v, 22, 0.52, 2500, 7000, 0.35);
  },
  pen(v) {
    const n = pick([2, 2, 3]);
    let at = 0;
    for (let i = 0; i < n; i++) {
      const l = rnd(0.035, 0.075), f = rnd(2700, 4300), g = rnd(0.16, 0.26);
      v.noise({ f: [[0, f], [l, f * rnd(0.75, 1.35)]], q: 1.3, e: [[0, 0], [l * 0.3, g], [l * 0.75, g * 0.7], [l, 0]], at });
      at += l + rnd(0.004, 0.022);
    }
    tick(v, 0, 1500, 0.09);
  },
  tap(v) { v.tone({ f: [[0, 1150], [0.03, 620]], e: hit(0.5, 0.07, 0.001) }); tick(v, 0, 2600, 0.5, 0.015); },
  fold(v) { cloth(v, 0, 0.45, 0.17, 3800); tick(v, 0.17, 3000, 0.8, 0.025); tick(v, 0.186, 4600, 0.5); crackle(v, 6, 0.12, 3000, 6500, 0.25, 0.02); },
  envelope(v) { v.reverb(0.12); cloth(v, 0, 0.5, 0.16, 3000); tick(v, 0.15, 2200, 0.55, 0.03); cloth(v, 0.24, 0.42, 0.34, 4300); chime(v, 91, 0.3, 0.1, 0.9); chime(v, 98, 0.38, 0.07, 0.9); },

  // --- повітря ---
  whoosh(v) { v.reverb(0.15); v.noise({ c: 'pink', f: [[0, 260], [0.26, 2300], [0.62, 380]], q: 1, e: [[0, 0], [0.25, 1.1], [0.62, 0]] }); v.noise({ f: [[0, 900], [0.26, 5200], [0.5, 1400]], q: 0.8, e: [[0, 0], [0.24, 0.22], [0.5, 0]] }); },
  wind(v) {
    const D = v.dur ?? 5, e = hold(1, D, Math.min(1, D / 3), Math.min(1.3, D / 3)), p = [], w = [];
    for (let t = 0; t <= D; t += 0.7) { p.push([t, rnd(280, 720)]); w.push([t, rnd(560, 980)]); }
    v.reverb(0.2);
    v.noise({ c: 'pink', f: p, q: 0.9, e: e.map(([t, x]) => [t, x * 0.75]) });
    v.noise({ c: 'pink', f: w, q: 16, e: e.map(([t, x]) => [t, x * 0.8]), to: v.am(0.33, 0.8, 0, D) });
  },
  flyby(v) {
    v.reverb(0.25);
    const e = [[0, 0], [0.62, 0.5], [0.78, 0.55], [1.7, 0]];
    if (v.pan.pan) { v.pan.pan.setValueAtTime(-0.8, v.t); v.pan.pan.linearRampToValueAtTime(0.8, v.t + 1.4 / v.rate); }
    for (const d of [-9, 9]) v.tone({ w: 'sawtooth', f: [[0, 300], [0.6, 285], [0.95, 165], [1.7, 150]], det: d, e, lp: [[0, 500], [0.7, 2600], [1.7, 300]] });
    v.noise({ c: 'pink', f: [[0, 500], [0.7, 2800], [1.7, 350]], q: 0.8, e: e.map(([t, x]) => [t, x * 1.6]) });
    v.tone({ f: [[0, 1240], [0.6, 1180], [0.95, 700], [1.7, 640]], e: e.map(([t, x]) => [t, x * 0.16]) });
  },
  honk(v) {
    // гуска не гелгоче, а питає: коротке «ґ» і голос, що здивовано лізе вгору
    v.reverb(0.18);
    const m = v.mouth([[[[0, 620], [0.12, 1150], [0.36, 900]], 3.5, 1.6], [[[0, 1500], [0.12, 1850], [0.36, 2100]], 4, 1], [3100, 5, 0.4]]);
    const a = v.am(47, 0.45, 0, 0.4, m, 'triangle');
    tick(v, 0, 800, 0.5, 0.02);
    v.tone({ w: 'sawtooth', f: [[0, 250], [0.07, 345], [0.18, 330], [0.38, 530]], e: [[0, 0], [0.02, 0.95], [0.25, 0.85], [0.38, 0]], to: a });
    v.tone({ w: 'square', f: [[0, 251], [0.07, 347], [0.18, 332], [0.38, 533]], e: [[0, 0], [0.02, 0.3], [0.25, 0.25], [0.38, 0]], to: a });
  },

  // --- штаб і санки ---
  plop(v) {
    v.reverb(0.12);
    v.noise({ f: [[0, 1800], [0.12, 700]], q: 0.8, e: hit(0.5, 0.13) });
    v.tone({ f: [[0, 190], [0.05, 260], [0.13, 760]], e: [[0, 0], [0.01, 0.85], [0.09, 0.7], [0.15, 0]] });
    v.tone({ f: [[0, 420], [0.07, 1050]], e: hit(0.35, 0.08, 0.006), at: 0.2 });
    v.tone({ f: [[0, 560], [0.05, 1350]], e: hit(0.22, 0.06, 0.006), at: 0.31 });
  },
  order(v) {
    v.reverb(0.3);
    [[79, 0], [83, 0.13], [86, 0.26], [91, 0.39]].forEach(([m, at], i) => {
      v.bell({ f: mtof(m), r: 2, i: 0.8, e: hit(0.38, i === 3 ? 1.3 : 0.4), at });
      v.tone({ w: 'triangle', f: mtof(m - 12), e: hit(0.2, 0.22, 0.004), at });
    });
    for (const at of [0.42, 0.56, 0.7]) jingle(v, at, 0.35);
  },
  servo(v) {
    const m = v.mouth([[900, 2, 1], [1900, 3, 0.7]]);
    v.tone({ w: 'square', f: [[0, 130], [0.09, 330], [0.36, 350], [0.46, 210]], e: hold(0.4, 0.46, 0.02, 0.06), to: m });
    v.tone({ w: 'sawtooth', f: [[0, 262], [0.09, 668], [0.36, 700], [0.46, 420]], e: hold(0.25, 0.46, 0.02, 0.06), to: m });
    tick(v, 0, 1700, 0.35); tick(v, 0.47, 1200, 0.6, 0.03); thump(v, 0.47, 160, 0.3, 0.07);
  },
  rustle(v) { for (const [at, g, l] of [[0, 0.7, 0.13], [0.12, 0.5, 0.1], [0.24, 0.8, 0.17], [0.4, 0.45, 0.13]]) cloth(v, at + rnd(0, 0.02), g, l, rnd(1100, 1900)); crackle(v, 7, 0.45, 1500, 3500, 0.13); },
  snap(v) { tick(v, 0, 2400, 0.8, 0.018); v.tone({ f: [[0, 2100], [0.02, 1500]], e: hit(0.35, 0.03, 0.001) }); tick(v, 0.045, 3600, 1, 0.022); v.tone({ f: 2750, e: hit(0.25, 0.06, 0.001), at: 0.045 }); },
  gate(v) {
    v.reverb(0.35);
    const D = v.dur ?? 2.4, e = hold(0.55, D, 0.15, 0.25), a = v.am(11, 0.5, 0, D, null, 'triangle');
    thump(v, 0, 70, 0.8, 0.3); tick(v, 0, 900, 0.6, 0.06);
    v.tone({ w: 'sawtooth', f: [[0, 48], [0.4, 62], [D, 66]], e, lp: 480, to: a });
    v.tone({ w: 'square', f: [[0, 95], [0.4, 124], [D, 131]], e: e.map(([t, x]) => [t, x * 0.35]), lp: 900, to: a });
    v.noise({ c: 'brown', ty: 'lowpass', f: 500, e, to: a });
    v.noise({ ty: 'highpass', f: 4200, e: [[0, 0], [0.05, 0.22], [0.6, 0]] });
    for (let t = 0.35; t < D - 0.3; t += 0.31) tick(v, t, rnd(700, 1100), 0.35, 0.04);
    thump(v, D - 0.08, 62, 1, 0.35); tick(v, D - 0.08, 800, 0.7, 0.07);
  },
  engineStart(v) {
    v.reverb(0.15);
    tick(v, 0, 1500, 0.5); thump(v, 0, 90, 0.6, 0.15);
    for (const d of [-7, 7]) v.tone({ w: 'sawtooth', det: d, f: [[0, 38], [0.5, 60], [1.2, 150], [1.7, 73]], e: [[0, 0], [0.4, 0.3], [1.2, 0.5], [1.9, 0]], lp: [[0, 180], [1.2, 1900], [1.8, 380]], q: 3 });
    v.tone({ f: [[0, 220], [1.2, 1320], [1.7, 660]], e: [[0, 0], [1.1, 0.16], [1.8, 0]], vib: [7, 9] });
    v.tone({ w: 'triangle', f: [[0, 110], [1.2, 660], [1.7, 330]], e: [[0, 0], [1.1, 0.2], [1.8, 0]] });
    chime(v, 86, 1.22, 0.16, 0.7); chime(v, 93, 1.3, 0.12, 0.7);
  },
  engine(v) { const D = v.dur ?? 4, e = engineBody(v, D, 0.5, 620); v.tone({ f: 587, vib: [4.5, 5], e: e.map(([t, x]) => [t, x * 0.07]) }); v.tone({ f: 880, vib: [3.7, 6], e: e.map(([t, x]) => [t, x * 0.04]) }); },
  farEngine(v) {
    const D = v.dur ?? 4, up = D * 0.45; v.reverb(0.45);
    const e = [[0, 0], [up, 0.75], [D, 0]];
    for (const d of [-8, 8]) v.tone({ w: 'sawtooth', det: d, f: [[0, 112], [up, 108], [D * 0.65, 88], [D, 80]], e, lp: [[0, 260], [up, 620], [D, 200]], to: v.am(6, 0.25, 0, D) });
    v.noise({ c: 'pink', f: [[0, 300], [up, 700], [D, 260]], q: 0.7, e: e.map(([t, x]) => [t, x * 0.5]) });
    v.tone({ f: [[0, 560], [up, 540], [D * 0.65, 440], [D, 400]], e: e.map(([t, x]) => [t, x * 0.08]) });
  },
  launch(v) {
    v.reverb(0.3);
    thump(v, 0.28, 55, 1.1, 0.6);
    for (const d of [-14, 0, 14]) v.tone({ w: 'sawtooth', det: d, f: [[0, 70], [0.28, 95], [0.9, 520], [1.9, 980]], e: [[0, 0], [0.28, 0.32], [0.7, 0.35], [1.9, 0]], lp: [[0, 300], [0.5, 3400], [1.9, 700]] });
    v.noise({ c: 'pink', f: [[0, 300], [0.4, 2600], [1.9, 5200]], q: 0.6, e: [[0, 0], [0.3, 1], [0.7, 0.7], [1.9, 0]] });
    v.noise({ ty: 'highpass', f: 5500, e: [[0, 0], [0.32, 0.25], [1.2, 0]] });
    [79, 82, 86, 91, 94].forEach((m, i) => chime(v, m, 0.42 + i * 0.07, 0.12, 0.8));
  },
  autopilot(v) { v.reverb(0.3); [[76, 0], [83, 0.14]].forEach(([m, at]) => { v.tone({ w: 'triangle', f: mtof(m), e: hit(0.45, 0.42, 0.008), at }); chime(v, m + 12, at, 0.14, 0.7); }); v.tone({ f: [[0, 330], [0.5, 494]], e: [[0, 0], [0.2, 0.16], [0.7, 0]], at: 0.1 }); },

  // --- телефон ---
  pocket(v) { cloth(v, 0, 0.8, 0.16, 900); cloth(v, 0.13, 0.7, 0.2, 1500); thump(v, 0.3, 120, 0.25, 0.08); tick(v, 0.3, 2000, 0.25); },
  key(v) { const f = rnd(0.93, 1.08); v.tone({ f: [[0, 1750 * f], [0.02, 1250 * f]], e: hit(0.38, 0.035, 0.001) }); tick(v, 0, 3400 * f, 0.4, 0.014); v.tone({ f: 420 * f, e: hit(0.2, 0.03, 0.001) }); },
  ding(v) { v.reverb(0.35); chime(v, 88, 0, 0.5, 1.5); v.tone({ f: mtof(88), e: hit(0.25, 1.1) }); chime(v, 100, 0.01, 0.13, 0.6); },
  route(v) { v.reverb(0.25); [67, 70, 74, 75, 79, 82, 86, 91].forEach((m, i) => v.tone({ w: 'triangle', f: [[0, mtof(m) * 0.96], [0.03, mtof(m)]], e: hit(0.32 + i * 0.015, 0.13, 0.004), at: i * 0.105 })); v.tone({ f: [[0, 392], [0.85, 1568]], e: [[0, 0], [0.4, 0.07], [0.9, 0]] }); chime(v, 91, 0.84, 0.3, 0.9); },

  // --- село ---
  dog(v) { v.reverb(0.55); const lp = v.filter('lowpass', 1500), keep = v.out; v.out = lp; woof(v, 0, 270, 1.05, 0.9); woof(v, 0.27, 285, 1.05, 1); woof(v, 0.82, 255, 1.05, 0.85, 0.22); v.out = keep; },
  tractor(v, s) {
    const D = v.dur ?? 5, e = hold(0.85, D, Math.min(0.5, D / 4), Math.min(0.9, D / 3));
    if (s.tractor) { v.sample(s.tractor, { loop: true, len: D, e }); return; }
    for (let t = 0; t < D; t += rnd(0.105, 0.125)) putt(v, t, 0.6 * Math.min(1, t / 0.4 + 0.1, (D - t) / 0.7));
  },
  lock(v) {
    v.reverb(0.28);
    const m = v.mouth([[2400, 2, 1.3], [3700, 3, 0.6]]);
    for (const at of [0, 0.19]) { v.tone({ w: 'square', f: 2350, e: hold(0.55, 0.1, 0.004, 0.012), at, to: m }); v.tone({ f: 2350, e: hold(0.35, 0.1, 0.004, 0.012), at }); }
    thump(v, 0.02, 150, 0.4, 0.07); tick(v, 0.02, 1300, 0.5, 0.025);
  },
  shh(v) { tick(v, 0, 5200, 0.7, 0.012); const e = [[0, 0], [0.05, 0.85], [0.3, 0.7], [0.62, 0.55], [0.95, 0]]; v.noise({ f: [[0, 6500], [0.12, 5600], [0.95, 5000]], q: 1.1, e, at: 0.02 }); v.noise({ f: 2900, q: 2, e: e.map(([t, x]) => [t, x * 0.45]), at: 0.05 }); },
  squeeze(v) {
    const D = v.dur ?? 1.2; let t = 0;
    while (t < D - 0.12) { const l = rnd(0.12, 0.28); squeak(v, t, l, rnd(150, 210) + 90 * t / D, rnd(230, 330) + 130 * t / D, 0.9, [780, 1500, 2300]); t += l * rnd(0.85, 1.15); }
    cloth(v, 0, 0.3, D, 700);
  },
  pop(v) { v.reverb(0.12); v.tone({ f: [[0, 310], [0.055, 1150], [0.09, 900]], e: [[0, 0], [0.004, 0.95], [0.05, 0.8], [0.1, 0]] }); tick(v, 0.05, 1500, 0.7, 0.03); v.tone({ f: [[0, 520], [0.12, 300]], e: hit(0.28, 0.14), at: 0.07 }); },
  rumble(v) {
    const D = v.dur ?? 1.8; v.reverb(0.3);
    v.noise({ c: 'brown', ty: 'lowpass', f: [[0, 700], [D, 260]], e: hold(1, D, 0.06, 0.5) });
    for (let t = 0.03; t < D - 0.25; t += rnd(0.1, 0.24)) { thump(v, t, rnd(75, 140), rnd(0.4, 0.8), 0.16); tick(v, t, rnd(500, 1300), rnd(0.3, 0.6), 0.05); }
    crackle(v, 16, D, 1200, 3200, 0.22);
  },
  soot(v) { v.reverb(0.12); thump(v, 0, 75, 0.9, 0.24); v.noise({ c: 'pink', ty: 'lowpass', f: [[0, 2600], [0.25, 900], [1, 260]], e: [[0, 0], [0.02, 0.95], [0.25, 0.45], [1, 0]] }); crackle(v, 16, 0.8, 2000, 5000, 0.12, 0.15); },
  cough(v) {
    for (const [at, f, g] of [[0, 150, 0.9], [0.3, 128, 1]]) {
      const m = v.mouth([[720, 3, 1.5], [1250, 4, 1], [2600, 4, 0.45]], at);
      v.noise({ ty: 'highpass', f: 900, e: hit(g * 0.8, 0.07, 0.004), at, to: m });
      v.noise({ c: 'pink', f: 1500, q: 0.6, e: hit(g * 0.7, 0.2, 0.012), at });
      v.tone({ w: 'sawtooth', f: [[0, f * 1.3], [0.17, f * 0.75]], e: [[0, 0], [0.025, g * 0.8], [0.19, 0]], at: at + 0.015, to: m });
    }
  },

  // --- кімната ---
  step(v) { const f = rnd(0.9, 1.1); thump(v, 0, 135 * f, 0.4, 0.09); v.noise({ c: 'pink', ty: 'lowpass', f: 750 * f, e: hit(0.45, 0.07, 0.008) }); cloth(v, 0.03, 0.12, 0.09, 1800); },
  creak(v) { v.reverb(0.15); squeak(v, 0, 0.75, 34, 88, 1.5); squeak(v, 0.6, 0.22, 95, 150, 0.6, [900, 1600, 2500]); },
  duck(v) {
    const kwa = (at, l, a, b, c, g) => {
      const m = v.mouth([[1250, 3, 1.4], [2500, 4, 1.1], [3900, 5, 0.4]], at);
      v.tone({ w: 'sawtooth', f: [[0, a], [l * 0.35, b], [l, c]], e: [[0, 0], [0.012, g], [l * 0.7, g * 0.8], [l, 0]], vib: [31, 26], at, to: m });
      v.noise({ f: 3200, q: 1, e: hit(g * 0.16, l, 0.02), at });
    };
    v.reverb(0.1); kwa(0, 0.21, 560, 830, 610, 1); kwa(0.25, 0.1, 690, 760, 980, 0.45);
  },
  meow(v) {
    const e = [[0, 0], [0.09, 0.6], [0.4, 0.75], [0.62, 0.45], [0.82, 0]];
    const m = v.mouth([[[[0, 420], [0.3, 1050], [0.8, 480]], 3, 1.5], [[[0, 2500], [0.3, 1900], [0.8, 1000]], 4, 1], [3600, 5, 0.3]]);
    v.reverb(0.1); v.tone({ w: 'sawtooth', f: [[0, 480], [0.25, 720], [0.5, 640], [0.82, 400]], e, vib: [6.5, 13], to: m });
    v.tone({ w: 'triangle', f: [[0, 480], [0.25, 720], [0.5, 640], [0.82, 400]], e: e.map(([t, x]) => [t, x * 0.25]), vib: [6.5, 13] });
  },
  purr(v) {
    const D = v.dur ?? 3.2, all = v.env(hold(1, D, 0.25, 0.4), 0);
    for (let t = 0, i = 0; t < D; t += 0.85, i++) {
      const l = Math.min(0.88, D - t), inn = i % 2, a = v.am(inn ? 27 : 23, 0.95, t, l, all, 'triangle');
      const e = [[0, 0], [l * 0.3, inn ? 0.7 : 1], [l * 0.75, inn ? 0.6 : 0.9], [l, 0.02]];
      v.noise({ c: 'pink', f: inn ? 520 : 330, q: 0.8, e, at: t, to: a });
      v.tone({ w: 'sawtooth', f: inn ? 81 : 69, e: e.map(([x, y]) => [x, y * 0.55]), lp: 480, at: t, to: a });
    }
  },
  crunch(v) { for (const [at, g] of [[0, 1], [0.24, 0.75], [0.45, 0.6]]) { tick(v, at, 1900, g, 0.035); tick(v, at + 0.012, 900, g * 0.7, 0.05); crackle(v, 14, 0.11, 1200, 5200, g * 0.75, at); } },
  putdown(v) { thump(v, 0, 105, 0.75, 0.16); v.noise({ c: 'pink', ty: 'lowpass', f: 1100, e: hit(0.5, 0.07) }); cloth(v, 0.05, 0.25, 0.14, 3200); jingle(v, 0.06, 0.18); },
  zip(v) { for (let i = 0; i < 26; i++) { const x = i / 26; tick(v, 0.34 * x ** 0.85, 1300 + 2700 * x, 0.42, 0.013); } v.noise({ f: [[0, 1100], [0.36, 4300]], q: 1.6, e: [[0, 0], [0.05, 0.35], [0.32, 0.45], [0.38, 0]] }); tick(v, 0.375, 2100, 0.55, 0.02); },
  thud(v) { v.reverb(0.12); thump(v, 0, 62, 1, 0.3); v.noise({ c: 'pink', ty: 'lowpass', f: 900, e: hit(0.75, 0.09) }); tick(v, 0.01, 420, 0.5, 0.06); },
  door(v) { v.reverb(0.3); tick(v, 0, 1500, 0.5, 0.025); tick(v, 0.07, 900, 0.6, 0.04); squeak(v, 0.16, 1.05, 42, 175, 1.3, [540, 1120, 1870]); squeak(v, 1.12, 0.35, 170, 75, 0.7, [540, 1120, 1870]); },
  footstep(v) { const f = rnd(0.9, 1.1); v.reverb(0.08); thump(v, 0, 88 * f, 0.7, 0.13); tick(v, 0, 750 * f, 0.4, 0.04); thump(v, 0.075, 115 * f, 0.3, 0.08); v.noise({ c: 'pink', f: 1100, q: 0.6, e: hit(0.18, 0.09, 0.02), at: 0.06 }); },
  bells(v) { v.reverb(0.25); [0, 0.13, 0.26, 0.42, 0.55].forEach((at, i) => jingle(v, at, [1, 0.6, 0.9, 0.7, 0.5][i])); },

  // --- розпаковка ---
  ribbon(v) { v.reverb(0.2); v.noise({ f: [[0, 1800], [0.45, 6200]], q: 1.2, e: [[0, 0], [0.12, 0.4], [0.4, 0.5], [0.52, 0]] }); [67, 71, 74, 79, 83, 86, 91].forEach((m, i) => v.pluck(m, 0.26, 0.05 + i * 0.055, { bright: 0.6, sustain: 0.992 })); tick(v, 0.5, 2300, 0.35, 0.03); },
  lid(v) { v.reverb(0.2); v.noise({ c: 'pink', f: [[0, 500], [0.24, 1500]], q: 1.4, e: [[0, 0], [0.2, 0.8], [0.27, 0]] }); v.tone({ f: [[0, 210], [0.05, 340]], e: hit(0.75, 0.12), at: 0.26 }); tick(v, 0.26, 1100, 0.5, 0.04); v.noise({ c: 'pink', f: [[0, 900], [0.4, 3200]], q: 0.7, e: [[0, 0], [0.12, 0.25], [0.5, 0]], at: 0.3 }); },
  glow(v) {
    const D = v.dur ?? 2.8; v.reverb(0.55);
    [67, 71, 74, 78, 81].forEach((m, i) => v.tone({ w: i % 2 ? 'sine' : 'triangle', f: mtof(m), det: rnd(-6, 6), e: [[0, 0], [D * 0.35 + i * 0.05, 0.13], [D * 0.6, 0.11], [D, 0]], vib: [rnd(3, 5), 3] }));
    for (let i = 0; i < D * 7; i++) chime(v, pick([79, 83, 86, 88, 90, 91, 95, 98]), 0.12 + rnd(0, D * 0.75), rnd(0.05, 0.13), 0.8);
    v.noise({ ty: 'bandpass', f: [[0, 3000], [D * 0.5, 8000], [D, 5000]], q: 1.5, e: [[0, 0], [D * 0.4, 0.06], [D, 0]] });
  },

  // --- подарунки ---
  snore(v) {
    const m = v.mouth([[430, 3, 1.5], [1050, 4, 0.8], [2100, 4, 0.3]]);
    const e = [[0, 0], [0.5, 0.75], [0.8, 0.9], [0.95, 0]];
    v.noise({ c: 'pink', f: [[0, 400], [0.9, 900]], q: 0.6, e, to: v.am(29, 0.95, 0, 0.95, m, 'square') });
    v.tone({ w: 'sawtooth', f: [[0, 58], [0.9, 78]], e: e.map(([t, x]) => [t, x * 0.6]), to: m });
    v.tone({ f: [[0, 1180], [0.25, 1320], [0.85, 640]], e: [[0, 0], [0.12, 0.3], [0.5, 0.26], [0.9, 0]], vib: [8, 22], at: 1.1 });
    v.noise({ f: [[0, 1400], [0.85, 800]], q: 3, e: [[0, 0], [0.15, 0.35], [0.9, 0]], at: 1.08 });
  },
  button(v) { v.reverb(0.15); thump(v, 0, 125, 0.8, 0.11); tick(v, 0, 1300, 0.7, 0.03); tick(v, 0.12, 2000, 0.45, 0.022); [[72, 0.15], [79, 0.24], [84, 0.33]].forEach(([m, at]) => v.tone({ w: 'square', f: mtof(m), e: hold(0.17, 0.11, 0.004, 0.04), lp: 2600, at })); },
  jar(v) {
    v.reverb(0.15);
    for (const at of [0, 0.2]) { v.noise({ f: [[0, 2300], [0.14, 3300]], q: 5, e: [[0, 0], [0.07, 0.7], [0.15, 0]], at }); squeak(v, at, 0.14, 300, 420, 0.25, [2100, 3400, 5200]); }
    v.tone({ f: [[0, 260], [0.05, 820]], e: hit(0.8, 0.09), at: 0.42 }); tick(v, 0.42, 1700, 0.5, 0.03);
    v.noise({ ty: 'highpass', f: 3500, e: [[0, 0], [0.02, 0.18], [0.45, 0]], at: 0.44 });
    for (const [f, g] of [[2093, 0.18], [5480, 0.09], [8100, 0.04]]) v.tone({ f, e: hit(g, 0.8), at: 0.5 });
  },
  charge(v) { v.reverb(0.2); [60, 64, 67, 72, 76, 79].forEach((m, i) => { v.tone({ w: 'square', f: [[0, mtof(m)], [0.09, mtof(m) * 1.03]], e: hold(0.17, 0.12, 0.005, 0.05), lp: 1800 + i * 350, at: i * 0.2 }); v.tone({ f: mtof(m), e: hit(0.25, 0.16), at: i * 0.2 }); }); v.tone({ w: 'sawtooth', f: [[0, 90], [1.2, 360]], e: [[0, 0], [1.1, 0.16], [1.3, 0]], lp: 700 }); [84, 88, 91, 96].forEach((m) => chime(v, m, 1.24, 0.17, 1.2)); },
  sunrise(v) {
    v.reverb(0.5);
    [43, 55, 59, 62, 67, 71].forEach((m, i) => { for (const d of [-6, 6]) v.tone({ w: 'sawtooth', det: d, f: mtof(m), e: [[0, 0], [1.4 + i * 0.05, 0.09], [2, 0.08], [3.2, 0]], lp: [[0, 220], [1.6, 2100], [3.2, 500]] }); });
    [67, 71, 74, 79, 83, 86, 91, 95].forEach((m, i) => v.pluck(m, 0.2, 0.35 + i * 0.13, { bright: 0.6, sustain: 0.994 }));
    chime(v, 91, 1.5, 0.16, 1.6); chime(v, 98, 1.6, 0.1, 1.5);
  },
  spin(v) { let t = 0, d = 0.035; while (t < 1.75) { tick(v, t, 2300, 0.6, 0.014); v.tone({ f: 1500, e: hit(0.22, 0.03, 0.001), at: t }); t += d; d *= 1.115; } v.tone({ w: 'triangle', f: [[0, 760], [1.5, 170]], e: [[0, 0], [0.05, 0.2], [1.6, 0]], vib: [17, 45] }); chime(v, 84, 1.86, 0.32, 0.8); },
  slurp(v) { v.noise({ c: 'pink', f: [[0, 480], [0.55, 1900]], q: 4.5, e: [[0, 0], [0.08, 1.3], [0.5, 1.5], [0.62, 0]], to: v.am(24, 0.75, 0, 0.62, null, 'triangle') }); v.noise({ f: [[0, 1500], [0.55, 4200]], q: 1.5, e: [[0, 0], [0.1, 0.25], [0.6, 0]] }); v.tone({ f: [[0, 340], [0.05, 720]], e: hit(0.4, 0.07, 0.004), at: 0.68 }); tick(v, 0.7, 1300, 0.4, 0.03); },
  click(v) { tick(v, 0, 1900, 0.75, 0.016); v.tone({ f: 1150, e: hit(0.3, 0.025, 0.001) }); tick(v, 0.07, 2700, 0.45, 0.014); },
  bark(v) { v.reverb(0.12); woof(v, 0, 640, 0.62, 0.95, 0.11); woof(v, 0.17, 740, 0.6, 1, 0.13); },
  sock(v) { v.noise({ c: 'pink', f: [[0, 700], [0.14, 3000]], q: 1.2, e: [[0, 0], [0.1, 0.8], [0.16, 0]] }); v.tone({ f: [[0, 260], [0.04, 520], [0.4, 330]], e: hit(0.7, 0.42, 0.005), vib: [21, 60], at: 0.14 }); },
  generatorStart(v) {
    v.reverb(0.1);
    // апчхи — і завівся
    v.noise({ c: 'pink', f: [[0, 700], [0.28, 1700]], q: 1.5, e: [[0, 0], [0.26, 0.5], [0.3, 0]] });
    v.noise({ f: [[0, 3600], [0.22, 1200]], q: 0.7, e: hit(0.85, 0.24, 0.005), at: 0.34 });
    for (const t of [0.36, 0.72, 0.98]) putt(v, t, 0.75, 70);
    let t = 1.2, d = 0.17;
    while (t < 2.75) { putt(v, t, 0.62 * Math.min(1, (2.9 - t) / 0.5), 78); t += d * rnd(0.94, 1.06); d = Math.max(0.062, d * 0.88); }
    [79, 83, 86].forEach((m, i) => chime(v, m, 1.7 + i * 0.09, 0.15, 0.8));
  },

  // --- фінал ---
  wink(v) { v.reverb(0.4); chime(v, 98, 0, 0.28, 0.8); chime(v, 103, 0.07, 0.32, 1.1); v.tone({ f: [[0, 1600], [0.12, 3140]], e: hit(0.1, 0.16, 0.02) }); },
  skywrite(v) {
    const D = v.dur ?? 3, p = [], scale = [67, 71, 74, 79, 76, 81, 79, 83, 86, 91]; v.reverb(0.45);
    scale.forEach((m, i) => p.push([D * i / 10, mtof(m)], [D * (i + 0.75) / 10, mtof(m)]));
    v.tone({ f: p, e: hold(0.2, D, 0.15, 0.4), vib: [6, 9] }); v.tone({ w: 'sawtooth', f: p, e: hold(0.07, D, 0.15, 0.4), lp: 2400, det: 8 });
    v.noise({ ty: 'highpass', f: 5200, e: hold(0.1, D, 0.2, 0.5), to: v.am(13, 0.7, 0, D) });
    for (let t = 0.1; t < D - 0.3; t += 0.17) chime(v, pick([91, 95, 98, 103]), t, rnd(0.03, 0.08), 0.5);
  },
  fireworkLaunch(v, s) {
    if (s.launch) { v.sample(s.launch, { g: 0.8 }); return; }
    v.tone({ f: [[0, 700], [1, 2300]], e: [[0, 0], [0.1, 0.25], [1.1, 0]], vib: [18, 40] }); v.noise({ f: [[0, 1500], [1, 4000]], e: [[0, 0], [0.1, 0.4], [1.1, 0]] });
  },
  firework(v, s) {
    const buf = s.boom && s.far ? (Math.random() < 0.6 ? s.boom : s.far) : null;
    if (buf) { v.sample(buf, { g: 0.95, speed: rnd(0.93, 1.07), len: buf.duration * 1.08 }); return; }
    v.reverb(0.4); thump(v, 0, 48, 1.1, 0.6); v.noise({ c: 'pink', ty: 'lowpass', f: [[0, 3500], [0.8, 300]], e: hit(1, 0.9) }); crackle(v, 40, 1.1, 2500, 7000, 0.35, 0.3);
  },
  hint(v) {
    // нахабне «на-на?» із пружинкою: хмарка висунулась і чекає
    v.reverb(0.08); v.tone({ f: [[0, 240], [0.09, 640]], e: hit(0.6, 0.12, 0.005) });
    for (const [at, a, b, l] of [[0.16, 392, 370, 0.13], [0.33, 494, 587, 0.24]]) {
      const m = v.mouth([[[[0, 500], [l * 0.5, 1250], [l, 800]], 3, 1.6], [2500, 5, 0.5]], at);
      v.tone({ w: 'sawtooth', f: [[0, a], [l, b]], e: [[0, 0], [0.02, 0.75], [l * 0.75, 0.65], [l, 0]], vib: [7, 9], at, to: m });
    }
  },
};

export const SFX_NAMES = Object.keys(R);

// вирівнювання гучності між ефектами: підібрано за вимірами без низу до 300 Гц (динамік телефона)
const LEVEL = {
  seal: 3.05, paper: 1.2, pen: 2.11, tap: 2.34, fold: 2.92, envelope: 1.68, whoosh: 1.5, rustle: 1.4,
  snap: 2.34, gate: 1.68, farEngine: 0.84, launch: 1.32, pocket: 1.78, key: 3.59, lock: 0.63, shh: 0.95,
  squeeze: 1.55, pop: 1.6, rumble: 1.72, soot: 1.76, cough: 2.43, step: 4.27, creak: 1.41, duck: 1.38,
  honk: 1.45, meow: 0.73, purr: 1.48, crunch: 3.27, putdown: 2.95, zip: 1.84, thud: 3.8, footstep: 3.59,
  bells: 1.48, lid: 1.97, button: 1.58, slurp: 2.4, click: 6, generatorStart: 1.43, hint: 1.17, firework: 1.6,
  plop: 1.19, servo: 1.23,
};

/** Зіграти рецепт у будь-якому контексті. samples — розкодовані записи або порожній об'єкт. */
export function renderSfx(rig, name, t, opts = {}, samples = {}) {
  if (!Object.hasOwn(R, name)) return null;
  const v = new V(rig, t, { ...opts, gain: (opts.gain ?? 1) * (LEVEL[name] ?? 1) });
  R[name](v, samples);
  return v;
}

// ---------- записи: вантажаться й декодуються лише після дотику ----------
function decode(ctx, b64) {
  const raw = atob(b64), bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  // форма з колбеками працює і в старому Safari
  return new Promise((ok, no) => { const p = ctx.decodeAudioData(bytes.buffer, ok, no); if (p?.catch) p.catch(no); });
}
export async function loadSamples(ctx) {
  const store = cached(ctx, 'samples', () => ({}));
  const { SAMPLES } = await import('./samples.js');
  for (const k of Object.keys(SAMPLES)) {
    try { if (!store[k]) store[k] = await decode(ctx, SAMPLES[k]); } catch { /* зіграє синтезований запасний */ }
  }
  return store;
}
whenUnlocked((rig) => { loadSamples(rig.ctx).catch(() => {}); });

// ---------- живе відтворення ----------
const active = new Set();
const SILENT = Object.freeze({ stop() {} });

export const sfx = {
  play(name, opts) {
    const rig = liveRig();
    if (!rig || isPaused()) return SILENT;
    try {
      const o = {};
      for (const [k, d] of [['gain', 1], ['pan', 0], ['rate', 1], ['dur', undefined]]) o[k] = Number.isFinite(opts?.[k]) ? opts[k] : d;
      o.rate = Math.min(4, Math.max(0.25, o.rate));
      if (o.dur !== undefined) o.dur = Math.min(120, Math.max(0.3, o.dur)) * o.rate;
      if (active.size >= 40) { const old = active.values().next().value; active.delete(old); old.stop(0.05); }
      const v = renderSfx(rig, name, rig.ctx.currentTime + 0.005, o, cached(rig.ctx, 'samples', () => ({})));
      if (!v) return SILENT;
      active.add(v); v.done = () => active.delete(v);
      return { stop(fade = 0.2) { try { v.stop(fade); } catch { /* уже стих */ } } };
    } catch { return SILENT; }
  },
  stopAll() { for (const v of [...active]) try { v.stop(0.12); } catch { /* уже стих */ } active.clear(); },
};
