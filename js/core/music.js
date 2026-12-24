// «Щедрик» Миколи Леонтовича (суспільне надбання) у п'яти настроях.
// Ноти йдуть за хоровою партитурою: остинато, контрапункт, «в тебе товар», кульмінація, висхідний хід, кода.
import { liveRig, whenUnlocked, noiseBuffer, pluckBuffer, curve, cheapFilter, panner, mtof, rnd } from './audio.js';

const LOOKAHEAD = 0.25, TICK = 50;

/** Кроки персонажа йдуть під чверті: нота в моменти n * step від виклику set('sneak'), крім пауз. */
const SNEAK_REST_BARS = [3, 7, 15, 19, 23, 31];
export const TEMPO = {
  letter: { bpm: 104, step: 60 / 104 },
  flight: { bpm: 144, step: 60 / 144 },
  sneak: {
    bpm: 100, step: 0.6, beatsPerBar: 3, bars: 32,
    // номери кроків (від 0, у межах 96 до повтору), де піцикато мовчить: Санта завмер
    rests: SNEAK_REST_BARS.flatMap((b) => [b * 3 + 1, b * 3 + 2]),
  },
  box: { bpm: 96, step: 60 / 96 },
  finale: { bpm: 160, step: 60 / 160 },
};

// ---------- партитура (MIDI; 70 = сі♭ першої октави), кожен такт — [нота, долі] ----------
const q = (a, b, c, d) => [[a, 1], [b, 0.5], [c, 0.5], [d, 1]];
const run = (...n) => n.map((x) => [x, 0.5]);
const long = (a, b, c, d, e) => [[a, 1], [b, 0.5], [c, 0.5], [d, 0.5], [e, 0.5]];
const OST = q(70, 69, 70, 67), UP = q(74, 72, 74, 70);
const CH = { Gm: [55, 58, 62], Bb: [53, 58, 62], Eb: [55, 58, 63], Cm: [55, 60, 63], D: [54, 57, 62], C: [55, 60, 64], G: [55, 59, 62], Em: [55, 59, 64], Am: [57, 60, 64], F: [53, 57, 60] };
const ROOT = { Gm: 43, Bb: 46, Eb: 39, Cm: 36, D: 38, C: 36, G: 43, Em: 40, Am: 45, F: 41 };
const bar = (m, chord, more = {}) => ({ m, chord, bass: ROOT[chord], ...more });

const P = {
  solo: [bar(OST, 'Gm'), bar(OST, 'Gm'), bar(OST, 'Gm'), bar(OST, 'Gm')],
  alto: [bar(OST, 'Gm', { al: 67 }), bar(OST, 'Bb', { al: 65, bass: 41 }), bar(OST, 'Eb', { al: 63 }), bar(OST, 'Gm', { al: 62, bass: 38 })],
  tenor: [bar(OST, 'Eb', { al: 67, te: 63 }), bar(OST, 'Bb', { al: 65, te: 58 }), bar(OST, 'Cm', { al: 63, te: 60 }), bar(OST, 'Gm', { al: 62, te: 55 })],
  thick: [bar(OST, 'Cm', { al: 67, te: 60 }), bar(OST, 'Gm', { al: 67, te: 62 }), bar(OST, 'Eb', { al: 67, te: 63 }), bar(OST, 'Gm', { al: 67, te: 62 })],
  up: [bar(UP, 'Gm', { lo: OST, te: 62 }), bar(UP, 'C', { lo: OST, te: 64, bass: 43 }), bar(UP, 'Bb', { lo: OST, te: 65, bass: 43 }), bar(UP, 'Eb', { lo: OST, te: 63, bass: 43 })],
  climax: [
    bar(long(79, 79, 79, 77, 75), 'Eb', { lo: long(75, 75, 75, 74, 72) }), bar(long(74, 74, 74, 72, 70), 'Gm', { lo: long(70, 70, 70, 69, 67) }),
    bar(long(72, 72, 72, 74, 72), 'Cm', { lo: long(63, 63, 63, 65, 63) }), bar(q(67, 67, 67, 67), 'Gm', { lo: q(62, 62, 62, 62) }),
  ],
  rise: [
    bar(run(62, 64, 66, 67, 69, 70), 'D', { os: true, rise: 1 }), bar([[72, 0.5], [74, 0.5], [72, 1], [70, 1]], 'D', { os: true }),
    bar(run(62, 64, 66, 67, 69, 70), 'D', { os: true, rise: 1 }), bar([[72, 0.5], [74, 0.5], [72, 1], [70, 1]], 'D', { os: true }),
  ],
  fall: [bar(OST, 'Gm', { al: 62, bass: 41 }), bar(OST, 'Cm', { al: 60, bass: 39 }), bar(OST, 'Bb', { al: 65, bass: 38 }), bar(OST, 'Cm', { al: 63 })],
  // мажорна кода: той самий мотив, сі♭ стає сі
  major: [
    bar(q(74, 72, 74, 71), 'G', { lo: q(71, 69, 71, 67), maj: 1 }), bar(q(74, 72, 74, 71), 'Em', { lo: q(71, 69, 71, 67), maj: 1 }),
    bar(q(76, 74, 76, 72), 'C', { lo: q(72, 71, 72, 67), maj: 1 }), bar(run(74, 76, 78, 79, 81, 78), 'D', { lo: run(66, 69, 69, 74, 74, 74), maj: 1, rise: 1 }),
    bar(long(83, 83, 83, 81, 79), 'G', { lo: long(79, 79, 79, 78, 74), maj: 1 }), bar(long(79, 79, 79, 78, 76), 'C', { lo: long(76, 76, 76, 74, 72), maj: 1 }),
    bar(long(74, 74, 74, 76, 78), 'D', { lo: long(69, 69, 69, 72, 74), maj: 1 }), bar([[79, 3]], 'G', { lo: [[71, 3]], maj: 1, last: 1 }),
  ],
};
const FULL = ['solo', 'alto', 'tenor', 'thick', 'up', 'climax', 'rise', 'fall'];
const form = (names) => names.flatMap((n) => P[n].map((b, i) => ({ ...b, part: n, i })));

// ---------- інструменти: k — дека (ctx і шини), t — час, f — частота, v — гучність ----------
function osc(k, w, f, t, len, det = 0) {
  const o = k.ctx.createOscillator();
  if (typeof w === 'string') o.type = w; else o.setPeriodicWave(w);
  o.frequency.setValueAtTime(f, t); o.detune.value = det;
  o.start(t); o.stop(t + len + 0.03);
  return o;
}
function amp(k, t, e, to) { const g = k.ctx.createGain(); g.gain.value = 0; curve(g.gain, t, e); g.connect(to); k.used.push([t + e[e.length - 1][0] + 0.1, g]); return g; }
function filt(k, type, t, f, qq, to) { const b = k.ctx.createBiquadFilter(); b.type = type; b.Q.value = qq; cheapFilter(b); curve(b.frequency, t, Array.isArray(f) ? f : [[0, f]], { exp: true }); b.connect(to); return b; }
function hiss(k, t, len, type, f, qq, v, to) {
  const s = k.ctx.createBufferSource(); s.buffer = noiseBuffer(k.ctx); s.loop = true;
  s.connect(filt(k, type, t, f, qq, amp(k, t, [[0, v], [len, 0]], to)));
  s.start(t, rnd(0, 1.5)); s.stop(t + len + 0.02);
}

const I = {
  celesta(k, t, m, v, len = 1.6) {
    const f = mtof(m);
    osc(k, 'sine', f, t, len).connect(amp(k, t, [[0, 0], [0.003, v], [0.25, v * 0.42], [len, 0]], k.keys));
    osc(k, 'sine', f * 4.01, t, 0.35).connect(amp(k, t, [[0, 0], [0.002, v * 0.3], [0.35, 0]], k.keys));
    osc(k, 'triangle', f * 2, t, 0.7).connect(amp(k, t, [[0, 0], [0.002, v * 0.16], [0.7, 0]], k.keys));
  },
  // зубчик музичної скриньки: неточний стрій, металевий призвук, клац гребінця
  tine(k, t, m, v) {
    const f = mtof(m) * (1 + (((m * 37) % 11) - 5) * 0.0006), len = 1.9;
    osc(k, 'sine', f, t, len).connect(amp(k, t, [[0, 0], [0.002, v], [0.3, v * 0.35], [len, 0]], k.keys));
    osc(k, 'sine', f * 2.997, t, 0.5).connect(amp(k, t, [[0, 0], [0.001, v * 0.26], [0.5, 0]], k.keys));
    osc(k, 'sine', f * 6.27, t, 0.13).connect(amp(k, t, [[0, 0], [0.001, v * 0.2], [0.13, 0]], k.keys));
    hiss(k, t, 0.012, 'bandpass', 4200, 1.5, v * 0.35, k.keys);
  },
  strings(k, t, m, len, v, bright = 1500) {
    const f = mtof(m), e = [[0, 0], [Math.min(0.4, len * 0.35), v], [len * 0.85, v * 0.85], [len + 0.35, 0]];
    const g = filt(k, 'lowpass', t, bright, 0.5, amp(k, t, e, k.pad));
    for (const d of [-8, 7]) osc(k, 'sawtooth', f, t, len + 0.35, d + rnd(-2, 2)).connect(g);
  },
  pizz(k, t, m, v, bright = 0.45, sustain = 0.99) {
    const s = k.ctx.createBufferSource(), g = k.ctx.createGain();
    s.buffer = pluckBuffer(k.ctx, m, { bright, sustain }); g.gain.value = v;
    s.connect(g); g.connect(k.keys); s.start(t); k.used.push([t + s.buffer.duration + 0.1, g]);
  },
  clarinet(k, t, m, len, v, from) {
    const f = mtof(m), o = osc(k, k.reed, f, t, len + 0.08);
    if (from) { o.frequency.setValueAtTime(mtof(from), t); o.frequency.exponentialRampToValueAtTime(f, t + 0.07); }
    const vib = osc(k, 'sine', 5.1, t, len + 0.08), vg = k.ctx.createGain();
    vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(len > 0.5 ? f * 0.007 : 0, t + len * 0.8);
    vib.connect(vg); vg.connect(o.frequency);
    o.connect(filt(k, 'lowpass', t, [[0, f * 2.5], [0.05, f * 6], [len, f * 3.5]], 0.6, amp(k, t, [[0, 0], [0.028, v], [len * 0.8, v * 0.8], [len + 0.06, 0]], k.lead)));
  },
  synBass(k, t, m, len, v) {
    const f = mtof(m), g = filt(k, 'lowpass', t, [[0, 1500], [0.13, 420], [len, 240]], 5, amp(k, t, [[0, 0], [0.006, v], [len * 0.75, v * 0.7], [len, 0]], k.bass));
    osc(k, 'sawtooth', f, t, len, -5).connect(g); osc(k, 'sawtooth', f * 2, t, len, 6).connect(g);
    osc(k, 'sine', f, t, len).connect(amp(k, t, [[0, 0], [0.006, v * 0.8], [len, 0]], k.bass));
  },
  arp(k, t, m, v, open = 2600) {
    osc(k, 'sawtooth', mtof(m), t, 0.19, rnd(-5, 5)).connect(filt(k, 'lowpass', t, [[0, open], [0.16, 420]], 4, amp(k, t, [[0, 0], [0.004, v], [0.19, 0]], k.keys)));
  },
  synLead(k, t, m, len, v) {
    const f = mtof(m), g = filt(k, 'lowpass', t, [[0, 1500], [0.06, 3600], [len, 1900]], 1.2, amp(k, t, [[0, 0], [0.015, v], [len * 0.8, v * 0.75], [len + 0.09, 0]], k.lead));
    for (const d of [-9, 9]) osc(k, 'sawtooth', f, t, len + 0.09, d).connect(g);
    osc(k, 'square', f / 2, t, len + 0.09).connect(amp(k, t, [[0, 0], [0.015, v * 0.35], [len + 0.09, 0]], g));
  },
  choir(k, t, m, len, v) {
    const g = amp(k, t, [[0, 0], [Math.min(0.3, len * 0.3), v], [len * 0.9, v * 0.9], [len + 0.3, 0]], k.choir);
    for (const d of [-11, 10]) osc(k, 'sawtooth', mtof(m), t, len + 0.3, d + rnd(-3, 3)).connect(g);
  },
  churchBell(k, t, m, v, len = 2.6) {
    const f = mtof(m);
    for (const [r, g, l] of [[0.5, 0.35, 1], [1, 0.6, 0.85], [1.19, 0.32, 0.6], [2, 0.5, 0.5], [2.74, 0.2, 0.3], [4.1, 0.13, 0.16]]) {
      osc(k, 'sine', f * r, t, len * l).connect(amp(k, t, [[0, 0], [0.003, v * g], [len * l, 0]], k.keys));
    }
  },
  kick(k, t, v) {
    const o = osc(k, 'sine', 150, t, 0.26);
    o.frequency.exponentialRampToValueAtTime(48, t + 0.09);
    o.connect(amp(k, t, [[0, v], [0.05, v * 0.85], [0.26, 0]], k.drums)); hiss(k, t, 0.012, 'bandpass', 2600, 0.8, v * 0.35, k.drums);
  },
  snare(k, t, v) {
    hiss(k, t, 0.2, 'bandpass', 2100, 0.5, v, k.snare); hiss(k, t, 0.07, 'highpass', 5000, 0.5, v * 0.5, k.snare);
    const o = osc(k, 'triangle', 235, t, 0.11); o.frequency.exponentialRampToValueAtTime(165, t + 0.1); o.connect(amp(k, t, [[0, v * 0.7], [0.11, 0]], k.snare));
  },
  hat(k, t, v, len = 0.045) { hiss(k, t, len, 'highpass', 7800, 0.7, v, k.drums); },
  tom(k, t, f, v) { const o = osc(k, 'sine', f * 1.6, t, 0.32); o.frequency.exponentialRampToValueAtTime(f, t + 0.12); o.connect(amp(k, t, [[0, v], [0.32, 0]], k.snare)); },
  crash(k, t, v) { hiss(k, t, 1.6, 'highpass', 4600, 0.5, v, k.snare); },
  sleigh(k, t, v) { hiss(k, t, 0.07, 'bandpass', 8200, 2.5, v, k.drums); osc(k, 'square', 6630, t, 0.04).connect(amp(k, t, [[0, v * 0.07], [0.04, 0]], k.drums)); },
  block(k, t, f, v) { osc(k, 'sine', f, t, 0.07).connect(amp(k, t, [[0, 0], [0.001, v], [0.07, 0]], k.drums)); hiss(k, t, 0.01, 'bandpass', f * 2, 2, v * 0.5, k.drums); },
  tock(k, t, v) { hiss(k, t, 0.014, 'bandpass', rnd(2500, 3000), 4, v, k.drums); },
};

// ---------- аранжування: складають список подій [доля, грати(k, t)] ----------
const melody = (add, b0, notes, fn) => { let b = b0; notes.forEach(([m, d], i) => { add(b, (k, t) => fn(k, t, m, d, i)); b += d; }); };

const ARR = {
  // таємниче: челеста, тихі струнні, арфа зблискує раз на кілька тактів
  letter: {
    bars: form(FULL), gain: 1.45, send: 0.42,
    build(add, bars, s) {
      bars.forEach((b, n) => {
        const o = n * 3, soft = b.part === 'solo' ? 0.75 : 1;
        melody(add, o, b.m, (k, t, m, d, i) => I.celesta(k, t + rnd(0, 0.008), m + 12, (i === 0 ? 0.3 : 0.22) * soft));
        if (b.lo) melody(add, o, b.lo, (k, t, m) => I.celesta(k, t + 0.006, m, 0.13));
        if (b.os) melody(add, o, OST, (k, t, m) => I.celesta(k, t, m, 0.13));
        if (b.al) add(o, (k, t) => I.strings(k, t, b.al, 3 * s, 0.07));
        if (b.te) add(o, (k, t) => I.strings(k, t, b.te, 3 * s, 0.06, 1200));
        if (n >= 2) add(o, (k, t) => I.strings(k, t, b.bass + 12, 3 * s, n < 4 ? 0.045 : 0.075, 700));
        if (n >= 8) CH[b.chord].forEach((m, i) => add(o + i, (k, t) => I.pizz(k, t, m, 0.12, 0.3, 0.995)));
        if (b.part === 'climax') add(o, (k, t) => CH[b.chord].forEach((m) => I.strings(k, t, m + 12, 3 * s, 0.028, 2400)));
        if (n % 4 === 3) [79, 82, 86, 91, 94].forEach((m, i) => add(o + 1.5 + i * 0.16, (k, t) => I.celesta(k, t, m + (b.part === 'rise' ? -1 : 0), 0.055)));
      });
    },
  },

  // синтвейв: рівна бочка, малий на кожну другу долю (два такти складаються в шість), арпеджіо й лід
  flight: {
    bars: form(['solo', 'alto', 'up', 'climax', 'tenor', 'thick', 'up', 'climax', 'rise', 'fall', 'climax', 'rise']), gain: 0.95, send: 0.22, delay: 0.75, mix: { keys: 2.1, lead: 2.1, pad: 1.7, bass: 0.42, drums: 0.62 },
    build(add, bars, s) {
      bars.forEach((b, n) => {
        const o = n * 3, calm = b.part === 'tenor', big = b.part === 'climax', c = CH[b.chord];
        for (let i = 0; i < 3; i++) {
          if (!calm || i === 0) add(o + i, (k, t) => I.kick(k, t, 0.62));
          if (!calm && (o + i) % 2 === 1) add(o + i, (k, t) => I.snare(k, t, 0.34));
          add(o + i + 0.5, (k, t) => I.hat(k, t, 0.15, 0.09));
          if (big) { add(o + i, (k, t) => I.hat(k, t, 0.07)); add(o + i + 0.25, (k, t) => I.hat(k, t, 0.05)); add(o + i + 0.75, (k, t) => I.hat(k, t, 0.05)); }
        }
        for (let i = 0; i < 6; i++) add(o + i / 2, (k, t) => I.synBass(k, t, (b.bass < 38 ? b.bass + 12 : b.bass) + (i === 5 ? 12 : 0), s * 0.46, i === 0 ? 0.3 : 0.24));
        const ar = [c[0], c[1], c[2], c[0] + 12, c[2], c[1]];
        for (let i = 0; i < 12; i++) add(o + i / 4, (k, t) => I.arp(k, t, ar[i % 6] + 12, i % 3 ? 0.075 : 0.11, 1300 + 1900 * (0.5 - 0.5 * Math.cos((n * 12 + i) / 48 * Math.PI))));
        c.forEach((m) => add(o, (k, t) => I.strings(k, t, m, 3 * s, big ? 0.045 : 0.035, big ? 2600 : 1500)));
        melody(add, o, b.m, (k, t, m, d) => (n < 4 || calm ? I.arp(k, t, m + 12, 0.24, 4200) : I.synLead(k, t, m, d * s * 0.92, 0.13)));
        if (b.lo && big) melody(add, o, b.lo, (k, t, m, d) => I.synLead(k, t, m, d * s * 0.9, 0.06));
        if (b.os) melody(add, o, OST, (k, t, m) => I.arp(k, t, m + 12, 0.17, 3800));
        if (n % 4 === 0 && !calm) add(o, (k, t) => I.crash(k, t, n % 8 === 4 || big ? 0.16 : 0.09));
        if (n % 4 === 3) [190, 190, 140, 105].forEach((f, i) => add(o + 2 + i / 4, (k, t) => I.tom(k, t, f, 0.36)));
      });
    },
  },

  // крадькома: контрабас на кожну чверть (крок), кларнет кривляється, у паузах тиша
  sneak: {
    bars: form(FULL), gain: 1.6, send: 0.16,
    build(add, bars, s) {
      bars.forEach((b, n) => {
        const o = n * 3, rest = SNEAK_REST_BARS.includes(n), c = CH[b.chord];
        const walk = [b.bass, c[1] - 12, c[2] - 12];
        walk.forEach((m, i) => {
          if (rest && i) return;
          add(o + i, (k, t) => { I.pizz(k, t, m < 38 ? m + 12 : m, i ? 0.5 : 0.62); I.pizz(k, t, m + 12, i ? 0.2 : 0.26, 0.6, 0.985); });
        });
        if (rest) { if (n % 8 === 7) add(o + 2, (k, t) => I.block(k, t, 760, 0.16)); return; }
        const solo = b.part === 'solo', long2 = b.part === 'alto' || b.part === 'tenor' || b.part === 'fall';
        melody(add, o, b.m, (k, t, m, d, i) => {
          if (long2 || solo) I.pizz(k, t, m - (solo ? 12 : 0), 0.3, 0.6, 0.982);
          else I.clarinet(k, t, m - (b.part === 'climax' ? 12 : 0), d * s * (d === 1 ? 0.5 : 0.42), 0.17, i === 0 ? m - 1 - (b.part === 'climax' ? 12 : 0) : 0);
        });
        if (b.al && long2) add(o, (k, t) => I.clarinet(k, t, b.al - 12, s * 1.6, 0.16, b.al - 14));
        if (b.te && b.part === 'tenor') { add(o + 2, (k, t) => I.clarinet(k, t, b.te + 12, s * 0.22, 0.12)); add(o + 2.5, (k, t) => I.clarinet(k, t, b.te + 11, s * 0.22, 0.11)); }
        if (b.os) melody(add, o, OST, (k, t, m) => I.pizz(k, t, m, 0.2, 0.6, 0.98));
        if (n > 3) { add(o + 1, (k, t) => I.block(k, t, 980, 0.07)); add(o + 2, (k, t) => I.block(k, t, 820, 0.07)); }
        for (const x of [0.5, 1.5, 2.5]) if (n > 7) add(o + x, (k, t) => I.hat(k, t, 0.025, 0.05));
      });
    },
  },

  // музична скринька: гребінець, пружина цокає, ритм ледь кульгає, відлуння
  box: {
    bars: form(FULL), gain: 1.25, send: 0.4, delay: 1.5,
    build(add, bars, s) {
      bars.forEach((b, n) => {
        const o = n * 3, c = CH[b.chord], lag = n % 4 === 3 ? 0.05 : 0;
        melody(add, o, b.m, (k, t, m, d, i) => I.tine(k, t + rnd(0, 0.016) + lag * i * 0.5, m + 12, i ? 0.24 : 0.3));
        if (b.lo) melody(add, o, b.lo, (k, t, m) => I.tine(k, t + rnd(0, 0.016), m, 0.12));
        if (n >= 4) [c[0], c[2], c[1], c[2], c[1], c[2]].forEach((m, i) => add(o + i / 2, (k, t) => I.tine(k, t + rnd(0, 0.02), m, i ? 0.07 : 0.14)));
        if (b.al) add(o, (k, t) => I.tine(k, t + 0.01, b.al, 0.16));
        if (b.os) melody(add, o, OST, (k, t, m) => I.tine(k, t + rnd(0, 0.016), m, 0.12));
        for (let i = 0; i < 6; i++) add(o + i / 2 + 0.25, (k, t) => I.tock(k, t, i % 2 ? 0.035 : 0.055));
        if (b.part === 'climax' || b.part === 'fall') add(o, (k, t) => I.strings(k, t, b.bass + 12, 3 * s, 0.03, 600));
      });
    },
  },

  // свято: перші 12 тактів (13,5 с) — уся дуга, мажор від 9-ї секунди (фінальна сцена 14 с), далі повна форма й знову мажор
  finale: {
    bars: form(['up']).slice(0, 2).concat(form(['climax']), form(['rise']).slice(0, 2), form(['major']).slice(4), form(['alto', 'thick', 'up', 'climax', 'rise', 'major'])), gain: 0.8, send: 0.34, mix: { keys: 1.5, lead: 1.4, bass: 0.6, drums: 0.8 },
    build(add, bars, s) {
      bars.forEach((b, n) => {
        const o = n * 3, c = CH[b.chord], quiet = b.part === 'alto', big = b.part === 'climax' || b.maj;
        melody(add, o, b.m, (k, t, m, d) => { I.celesta(k, t, m + 12, 0.2, 1.1); if (!quiet) I.synLead(k, t, m, d * s * 0.9, 0.075); });
        if (b.lo) melody(add, o, b.lo, (k, t, m) => I.celesta(k, t, m + 12, 0.12, 0.9));
        if (b.os) melody(add, o, OST, (k, t, m) => I.celesta(k, t, m + 12, 0.16, 0.8));
        c.forEach((m) => add(o, (k, t) => I.choir(k, t, m + (big ? 12 : 0), (b.last ? 3.4 : 3) * s, 0.12)));
        add(o, (k, t) => I.choir(k, t, b.bass + 12, 3 * s, 0.14));
        for (let i = 0; i < 3; i++) add(o + i, (k, t) => I.synBass(k, t, b.bass < 38 ? b.bass + 12 : b.bass, s * 0.8, 0.24));
        if (n % 2 === 0 || b.maj) add(o, (k, t) => I.churchBell(k, t, c[0] + (big ? 12 : 0), 0.2));
        if (b.maj) add(o + 1.5, (k, t) => I.churchBell(k, t, c[2], 0.13, 1.8));
        for (let i = 0; i < 6; i++) add(o + i / 2, (k, t) => I.sleigh(k, t, i % 2 ? 0.13 : 0.24));
        add(o, (k, t) => I.kick(k, t, 0.6));
        if (!quiet && !b.last) { add(o + 1, (k, t) => I.snare(k, t, 0.24)); add(o + 2, (k, t) => I.snare(k, t, 0.3)); }
        if (b.rise) for (let i = 0; i < 12; i++) add(o + i / 4, (k, t) => I.snare(k, t, 0.05 + i * 0.018));
        if (b.i === 0 || b.i === 4 || b.last) add(o, (k, t) => I.crash(k, t, 0.17));
        if (b.last) [79, 83, 86, 91, 95, 98].forEach((m, i) => add(o + 0.3 + i * 0.2, (k, t) => I.celesta(k, t, m, 0.15, 1.6)));
      });
    },
  },
};
export const MOODS = Object.keys(ARR);

// ---------- дека: один настрій, що грає у своїх шинах ----------
export function createDeck(rig, mood, t0, fade = 0) {
  const a = ARR[mood], mix = a.mix ?? {}, ctx = rig.ctx, s = TEMPO[mood].step, total = a.bars.length * 3;
  const nodes = [];
  const g = (v, to) => { const n = ctx.createGain(); n.gain.value = v; if (to) n.connect(to); nodes.push(n); return n; };
  const main = g(0), send = g(a.send, rig.verb);
  main.connect(rig.music); main.connect(send);
  if (fade > 0) { main.gain.setValueAtTime(0, t0); main.gain.linearRampToValueAtTime(a.gain, t0 + fade); } else main.gain.setValueAtTime(a.gain, t0);
  const side = (p) => { const n = panner(ctx, p); n.connect(main); nodes.push(n); return n; };
  const k = { ctx, main, used: [], keys: g(mix.keys ?? 1, side(-0.12)), pad: g(mix.pad ?? 1, side(0.18)), lead: g(mix.lead ?? 1, side(0.1)), bass: g(mix.bass ?? 1, main), drums: g(mix.drums ?? 1, main), snare: g(1, main), choir: g(1) };
  if (mood === 'flight' || mood === 'finale') k.snare.connect(send); // широкий вісімдесятницький малий
  if (mood === 'finale') { // хор співає «а»: спільні форманти на всю шину
    for (const [f, qq, v] of [[720, 2.2, 1.5], [1180, 3, 1], [2700, 3.5, 0.45]]) {
      const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = qq;
      k.choir.connect(b); b.connect(g(v, main)); nodes.push(b);
    }
  }
  if (mood === 'sneak') { // дерев'яний тембр кларнета: переважно непарні гармоніки
    const h = [0, 1, 0.05, 0.62, 0.07, 0.34, 0.08, 0.2, 0.05, 0.1, 0.03, 0.05];
    k.reed = ctx.createPeriodicWave(new Float32Array(h.length), new Float32Array(h));
  }
  if (a.delay) {
    const d = ctx.createDelay(2), fb = g(0.36), lp = ctx.createBiquadFilter();
    d.delayTime.value = a.delay * s; lp.type = 'lowpass'; lp.frequency.value = 2400;
    k.keys.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(g(0.3, side(0.55))); nodes.push(d, lp);
  }
  const events = [];
  a.build((beat, play) => events.push([beat, play]), a.bars, s);
  events.sort((x, y) => x[0] - y[0]);
  let i = 0, loop = 0;
  return {
    mood, t0,
    /** Поставити в чергу всі ноти до часу until; ті, що безнадійно спізнились, пропускаємо. */
    schedule(until, now = 0) {
      // відзвучалі ноти від'єднуємо самі: інакше браузер рахує їх, аж доки прибере пам'ять
      const seen = ctx.currentTime;
      if (k.used.length > 60) k.used = k.used.filter(([end, n]) => end > seen || n.disconnect());
      for (;;) {
        const t = t0 + (loop * total + events[i][0]) * s;
        if (t >= until) return;
        if (t > now - 0.06) events[i][1](k, Math.max(t, now));
        if (++i === events.length) { i = 0; loop++; }
      }
    },
    fadeOut(sec) {
      const t = ctx.currentTime, p = main.gain;
      p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); p.linearRampToValueAtTime(0, t + Math.max(0.02, sec));
      this.gone = t + Math.max(0.02, sec) + 0.1;
    },
    dispose() { for (const n of nodes) try { n.disconnect(); } catch { /* уже від'єднано */ } },
  };
}

// ---------- живе відтворення ----------
let mood = null, deck = null, old = [], timer = null;

function pump() {
  const rig = liveRig();
  if (!rig) return;
  try {
    const now = rig.ctx.currentTime;
    deck?.schedule(now + LOOKAHEAD, now);
    old = old.filter((d) => {
      if (now < d.gone) { d.schedule(Math.min(now + LOOKAHEAD, d.gone), now); return true; }
      d.dispose(); return false;
    });
    if (!deck && !old.length) { clearInterval(timer); timer = null; }
  } catch { /* звук не має права зламати мультик */ }
}
function start(fade) {
  const rig = liveRig();
  if (!rig) return;
  try {
    if (deck) { deck.fadeOut(fade); old.push(deck); deck = null; }
    // крадеться одразу на повну гучність: перша нота — перший крок
    if (mood) deck = createDeck(rig, mood, rig.ctx.currentTime + 0.02, mood === 'sneak' || mood === 'finale' ? 0 : Math.min(fade, 1.5) * 0.6);
    if (!timer) timer = setInterval(pump, TICK);
    pump();
  } catch { deck = null; }
}
let waiting = false;

export const music = {
  set(name, { fade = 1.5 } = {}) {
    const next = Object.hasOwn(ARR, name ?? '') ? name : null;
    if (name != null && next === null) return; // невідомий настрій не збиває музику
    if (next === mood) return;
    mood = next;
    if (liveRig()) start(fade);
    else if (!waiting) { waiting = true; whenUnlocked(() => start(0.6)); }
  },
  stop(fade = 1.5) { music.set(null, { fade }); },
  get mood() { return mood; },
  /** Секунди від першої долі поточного настрою; стоять, поки звук на паузі. 0, якщо звуку немає. */
  get time() { const rig = liveRig(); return rig && deck ? Math.max(0, rig.ctx.currentTime - deck.t0) : 0; },
};
