// Звук: контекст, шини, лімітер, тиша. Нижче — спільний набір для синтезу (sfx.js і music.js).
// Усе, що синтезує, приймає ctx і вихідний вузол, тож так само працює в OfflineAudioContext.

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const mtof = (m) => 440 * 2 ** ((m - 69) / 12);
export const rnd = (a, b) => a + Math.random() * (b - a);

// ---------- буфери, спільні для одного контексту ----------
const caches = new WeakMap();
export function cached(ctx, key, make) {
  let c = caches.get(ctx);
  if (!c) caches.set(ctx, (c = new Map()));
  if (!c.has(key)) c.set(key, make());
  return c.get(key);
}

export function noiseBuffer(ctx, color = 'white') {
  return cached(ctx, 'noise-' + color, () => {
    const n = Math.floor(ctx.sampleRate * 2);
    const buf = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let brown = 0, p0 = 0, p1 = 0, p2 = 0;
    for (let i = 0; i < n; i++) {
      const w = Math.random() * 2 - 1;
      if (color === 'brown') { brown = (brown + 0.02 * w) / 1.02; d[i] = brown * 3.5; }
      else if (color === 'pink') {
        p0 = 0.99765 * p0 + w * 0.099046; p1 = 0.963 * p1 + w * 0.2965164; p2 = 0.57 * p2 + w * 1.0526913;
        d[i] = (p0 + p1 + p2 + w * 0.1848) * 0.22;
      } else d[i] = w;
    }
    // шов петлі без клацання
    const x = 600;
    for (let i = 0; i < x; i++) d[n - x + i] = d[n - x + i] * (1 - i / x) + d[0] * (i / x);
    return buf;
  });
}

// Щипок струни (Karplus–Strong): живе піцикато замість синтетичного «бум».
export function pluckBuffer(ctx, midi, { bright = 0.5, sustain = 0.994, sec = 1.4 } = {}) {
  return cached(ctx, `pluck-${midi}-${bright}-${sustain}`, () => {
    const sr = ctx.sampleRate, n = Math.floor(sr * sec);
    const buf = ctx.createBuffer(1, n, sr), out = buf.getChannelData(0);
    const period = sr / mtof(midi) - 0.5, len = Math.floor(period), frac = period - len;
    const line = new Float32Array(len + 1);
    let lp = 0, peak = 0;
    for (let i = 0; i <= len; i++) { lp += (Math.random() * 2 - 1 - lp) * bright; line[i] = lp; }
    const mean = line.reduce((a, b) => a + b, 0) / line.length;
    for (let i = 0; i <= len; i++) line[i] -= mean;
    let pos = 0, last = 0;
    for (let i = 0; i < n; i++) {
      const a = line[pos], b = line[(pos + 1) % (len + 1)];
      const cur = b * (1 - frac) + a * frac;
      out[i] = a;
      line[pos] = sustain * 0.5 * (cur + last);
      last = cur;
      pos = (pos + 1) % (len + 1);
      peak = Math.max(peak, Math.abs(a));
    }
    const fade = Math.floor(sr * 0.08);
    for (let i = 0; i < n; i++) out[i] *= (0.9 / (peak || 1)) * Math.min(1, i / 40) * Math.min(1, (n - i) / fade);
    return buf;
  });
}

function impulse(ctx, sec = 1.9) {
  const sr = ctx.sampleRate, n = Math.floor(sr * sec), buf = ctx.createBuffer(2, n, sr);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    let lp = 0;
    for (let i = 0; i < n; i++) {
      const x = i / n;
      lp += (Math.random() * 2 - 1 - lp) * (0.65 - 0.5 * x); // хвіст темнішає, як у кімнаті
      d[i] = lp * (1 - x) ** 3 * Math.min(1, i / (sr * 0.008));
    }
  }
  return buf;
}

// ---------- огинаючі ----------
// Точки [час, значення]: ріст лінійний, спад експоненційний, як у живих звуків.
export function curve(param, t0, pts, { mul = 1, exp = false } = {}) {
  const lo = 0.0004;
  let prev = null;
  for (const [t, raw] of pts) {
    const val = exp ? Math.max(0.01, raw * mul) : raw * mul;
    if (prev === null) param.setValueAtTime(exp ? val : Math.max(val, 0), t0 + t);
    else if (exp) param.exponentialRampToValueAtTime(val, t0 + t);
    else if (val < prev) param.exponentialRampToValueAtTime(Math.max(val, lo), t0 + t);
    else param.linearRampToValueAtTime(val, t0 + t);
    prev = val;
  }
}

/** Рахувати рух фільтра раз на блок, а не на кожен семпл: на слабкому телефоні це помітна економія. */
export function cheapFilter(b) {
  for (const p of [b.frequency, b.Q, b.gain, b.detune]) try { p.automationRate = 'k-rate'; } catch { /* старий браузер */ }
}

export function panner(ctx, pan = 0) {
  if (ctx.createStereoPanner) {
    const p = ctx.createStereoPanner();
    p.pan.value = clamp(pan, -1, 1);
    return p;
  }
  return ctx.createGain(); // старий Safari: без панорами, зате зі звуком
}

// ---------- мікшер: music + sfx → тиша (hush) → лімітер ----------
export function createRig(ctx, destination = ctx.destination) {
  const g = (v) => { const n = ctx.createGain(); n.gain.value = v; return n; };
  const music = g(0.62), sfx = g(0.95), verb = g(1), hush = g(1), trim = g(0.85);
  const room = ctx.createConvolver();
  room.buffer = impulse(ctx);
  const wet = g(0.9);
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -9; comp.knee.value = 8; comp.ratio.value = 10;
  comp.attack.value = 0.003; comp.release.value = 0.16;
  // м'яка стеля: до 0.7 рівно, далі заокруглюється і ніколи не сягає 0.96
  const clip = ctx.createWaveShaper(), k = new Float32Array(2049);
  for (let i = 0; i < k.length; i++) {
    const x = (i / 1024 - 1), a = Math.abs(x);
    k[i] = Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.25 * Math.tanh((a - 0.7) / 0.25));
  }
  clip.curve = k;
  music.connect(hush); sfx.connect(hush);
  verb.connect(room); room.connect(wet); wet.connect(hush);
  hush.connect(comp); comp.connect(trim); trim.connect(clip); clip.connect(destination);
  return { ctx, music, sfx, verb, hush };
}

// ---------- живий звук ----------
let rig = null, dead = false, paused = false;
const waiting = [];
const quiet = (fn) => { try { const r = fn(); if (r && r.catch) r.catch(() => {}); return r; } catch { return undefined; } };

/** Мікшер живого контексту або null, поки звуку немає. */
export const liveRig = () => rig;
export const isPaused = () => paused;
/** Виконати, щойно контекст з'явиться (або одразу, якщо вже є). */
export function whenUnlocked(fn) { if (rig) quiet(() => fn(rig)); else if (!dead) waiting.push(fn); }

function wake() {
  if (rig && !paused && rig.ctx.state !== 'running') quiet(() => rig.ctx.resume());
}

export const audio = {
  unlock() {
    if (dead) return;
    quiet(() => { if (globalThis.navigator?.audioSession) navigator.audioSession.type = 'playback'; });
    if (!rig) {
      try {
        const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
        if (!AC) return;
        rig = createRig(new AC({ latencyHint: 'interactive' }));
      } catch { rig = null; dead = true; waiting.length = 0; return; }
      quiet(() => { // порожній звук у дотику остаточно відмикає iOS
        const s = rig.ctx.createBufferSource();
        s.buffer = rig.ctx.createBuffer(1, 1, 22050);
        s.connect(rig.ctx.destination); s.start(0);
      });
      // після дзвінка iOS інколи дозволяє звук лише з нового дотику
      quiet(() => { for (const e of ['pointerup', 'click']) document.addEventListener(e, wake, { passive: true }); });
      paused = false;
      wake();
      for (const fn of waiting.splice(0)) quiet(() => fn(rig));
      return;
    }
    paused = false;
    wake();
  },
  pause() { if (rig) { paused = true; quiet(() => rig.ctx.suspend()); } },
  resume() { if (rig) { paused = false; wake(); } },
  hush(sec = 1.5) {
    if (!rig) return;
    quiet(() => {
      const p = rig.hush.gain, t = rig.ctx.currentTime, hold = Math.max(0.2, +sec || 0);
      p.cancelScheduledValues(t);
      p.setValueAtTime(p.value, t);
      p.linearRampToValueAtTime(0, t + 0.18);
      p.setValueAtTime(0, t + hold);
      p.linearRampToValueAtTime(1, t + hold + 0.7);
    });
  },
  now() { return rig ? rig.ctx.currentTime : 0; },
  get ready() { return !!rig && rig.ctx.state === 'running'; },
};
