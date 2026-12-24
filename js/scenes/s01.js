// Headquarters. The letter flies in as a paper plane, lands in Santa's cocoa and becomes an order.
import { brush, P, mix, clamp, key, span, hump, camera, snow, wob, rnd, fade } from '../core/draw.js';
import { hq, HQ_LIGHT, SCREEN_R } from '../art/hq.js';
import { santa } from '../art/santa.js';
import { sleigh } from '../art/sleigh.js';
import { pole, WINDOW } from '../art/pole.js';
import { spline, headAt, splash, burst, whip, snowRush, mug, plane, planeBack, wetLetter, phones, puff } from '../art/guests.js';

const BEAT = 60 / 104, IN = 3, PLOP = 5.3, ORDER = 8.3, BACK = 11.1;
const FEET = { x: 330, y: 1815, s: 1.18 };

function outside(ctx, t, env) {
  const zoom = 0.62 * (3.5 / 0.62) ** key(t, [[0, 0], [1.2, 0.16, 'inOut'], [3, 1, 'in']]);
  const cam = { zoom, x: key(t, [[0, 120], [2.2, 4]]), y: key(t, [[0, -560], [1.6, -480], [2.8, -372]]) };
  const open = span(t, 1.7, 2.2, 'back');
  pole(ctx, t, {
    stage: env.stage, cam, open,
    inside(b) {
      // Small Santa dances behind the glass
      for (const x of [-96, 96]) { b.line('#1c2550', 9, x, -640, x, -470); b.glow(x, -462, 120, '#ffcf87', 0.6); }
      b.flat(P.box(-180, -196, 360, 60), '#4a3560');
      ctx.save(); ctx.translate(-40, -176); ctx.scale(0.34, 0.34); dancer(ctx, t, 1); ctx.restore();
    },
  });
  const c = { x: 540 + (WINDOW.x + 80 - cam.x) * zoom, y: 960 + (-270 - cam.y) * zoom };
  snow(ctx, t, { n: 50, depth: 0.25, wind: -30 });
  snowRush(ctx, t, { cx: mix(540, c.x, 0.6), cy: mix(800, c.y, 0.6), speed: mix(0.35, 0.8, span(t, 0.4, 2.6)) });
  const k = span(t, 0, 2.86, 'inOut'), p = spline(t, [[0, 330, 1690], [0.7, 420, 1230], [1.4, 730, 1080], [2.1, 470, 1010], [2.86, c.x, c.y]]);
  if (t < 2.9) brush(ctx).at(mix(p.x, c.x, k * k * k), mix(p.y, c.y, k * k * k), key(t, [[0, -0.5], [0.7, 0.12], [1.3, 0.42], [2.0, -0.4], [2.7, 0.05]]) + wob(t * 3, 2) * 0.06, () => planeBack(brush(ctx, { rim: '#8ff2ff', depth: 0.3 })), mix(1.25, 0.2, span(t, 0, 2.86, 'out')));
  // White breath of the storm hides the cut
  puff(ctx, 540, 800, 1500, span(t, 2.72, 3, 'in') * 0.95, '#dfeaff');
}

function dance(t) {
  const ph = t / BEAT, s = Math.sin(ph * Math.PI), h = Math.abs(s), c = Math.cos(ph * Math.PI);
  return {
    hipX: s * 13, hipY: -226 + (1 - h) * 15, lean: s * 0.07, head: -s * 0.07 + Math.sin(ph * Math.PI * 2) * 0.05, swing: s * 5, face: 'joy',
    footNear: { x: -40, y: -Math.max(0, s) * 26, a: -Math.max(0, s) * 0.22 }, footFar: { x: 44, y: -6 - Math.max(0, -s) * 26, a: -Math.max(0, -s) * 0.22 },
    near: { x: 92, y: -300 + c * 6 }, handNear: 'hold', angNear: -0.05,
    far: { x: 146 - h * 10, y: -360 - h * 76 }, handFar: 'point', angFar: -0.9 + s * 0.5,
  };
}
function dancer(ctx, t, on) { const q = { ...dance(t), light: HQ_LIGHT }; santa.draw(ctx, t, { ...q, holdNear: { under: (b) => mug(b, t) } }); phones(ctx, t, q, on, HQ_LIGHT); }

const lerpPose = (a, b, k) => { const o = { ...(k < 0.5 ? a : b) }; for (const n in b) { const u = a[n], v = b[n]; if (typeof u === 'number' && typeof v === 'number') o[n] = mix(u, v, k); else if (u && v && typeof u.x === 'number') o[n] = { x: mix(u.x, v.x, k), y: mix(u.y, v.y, k), a: mix(u.a ?? 0, v.a ?? 0, k) }; } return o; };

function pose(t) {
  if (t < PLOP) {
    const q = dance(t);
    // A sip between two beats
    const k = key(t, [[3.95, 0], [4.25, 1, 'inOut'], [4.7, 1], [4.98, 0, 'inOut']]);
    const e = span(t, 5.0, PLOP);
    const sip = lerpPose(q, { ...q, near: { x: 6, y: -402 }, angNear: -0.72, head: -0.16, lean: -0.05 }, k);
    return lerpPose(sip, { ...still(t), face: 'joy' }, e);
  }
  const s = still(t);
  if (t < 7) return s;
  // Two fingers go for the letter, lift it out, he studies it
  const reach = { x: key(t, [[7, 134], [7.35, 128, 'inOut'], [7.5, 126], [7.95, 146, 'back'], [8.4, 146]]), y: key(t, [[7, -250], [7.2, -420], [7.35, -398], [7.5, -396], [7.95, -462, 'back'], [8.4, -462]]) };
  const jolt = hump(t, ORDER, ORDER + 0.32);
  if (t < BACK) return { ...s, far: reach, handFar: 'pinch', angFar: key(t, [[7, 0.2], [7.35, 0.9], [7.95, 0.15]]), face: t < ORDER ? 'cool' : 'wow', look: t < ORDER ? { x: 1, y: key(t, [[7.4, 0.9], [7.9, 0.1]]) } : { x: 1, y: -0.2 }, head: key(t, [[7, 0], [7.4, 0.12], [7.9, 0.02]]), hipY: s.hipY - jolt * 26, squash: -jolt * 0.06 };
  // Wonder, smile, thumb up
  const thumb = key(t, [[12.35, 0], [12.55, -0.18, 'inOut'], [12.85, 1, 'back']]), bob = key(t, [[12.35, 0], [12.55, 1], [12.85, -0.4, 'out'], [13.1, 0]]);
  return { ...s, face: t < 11.95 ? 'wow' : t < 12.4 ? 'calm' : 'grin', look: { x: key(t, [[11.8, 1], [12.0, 0.9], [12.5, -0.1]]), y: key(t, [[11.8, -0.4], [12.5, 0]]) },
    hipY: s.hipY + bob * 16, squash: bob * 0.05, head: key(t, [[11.95, -0.06], [12.4, 0.04], [12.85, -0.1, 'back'], [13.3, -0.05]]), lean: key(t, [[12.35, 0], [12.85, -0.05, 'back']]),
    far: { x: mix(118, 150, clamp(thumb)), y: mix(-262, -424, thumb) }, handFar: t < 12.5 ? 'fist' : 'thumb', angFar: mix(0.5, -0.06, clamp(thumb)) };
}
function still(t) {
  const s = t - PLOP, hit = s >= 0 && s < 0.5 ? Math.sin(s * 26) * Math.exp(-s * 9) : 0;
  return { hipX: 0, hipY: -224 + hit * 16, lean: hit * -0.05, squash: hit * 0.08, footNear: { x: -40, y: 0, a: 0 }, footFar: { x: 44, y: -6, a: 0 }, near: { x: 92, y: -300 + hit * 14 }, handNear: 'hold', angNear: -0.05,
    far: { x: 134, y: -250 }, handFar: s < 0.6 ? 'open' : 'fist', angFar: 0.7, swing: hit * 8,
    face: s < 0.95 ? 'wow' : 'cool', head: key(t, [[PLOP, -0.08], [5.95, -0.04], [6.3, 0.17], [6.55, 0.17], [6.82, -0.02]]),
    look: { x: key(t, [[5.9, 0.2], [6.2, 0.7], [6.55, 0.7], [6.8, -0.45]]), y: key(t, [[5.9, 0], [6.2, 1.1], [6.55, 1.1], [6.8, 0.1]]) } };
}

function inside(ctx, t, env) {
  const cam = {
    x: key(t, [[3, 540], [4, 402, 'inOut'], [5.5, 402], [5.8, 372, 'out'], [7.05, 366], [7.5, 400], [8.28, 404], [8.72, 762, 'inOut'], [11.0, 770], [11.12, 770], [11.5, 385, 'inOut'], [13.62, 372], [14, 700, 'in']]),
    y: key(t, [[3, 330], [4, 1352, 'inOut'], [5.5, 1352], [5.8, 1310, 'out'], [7.05, 1290], [7.5, 1300], [8.28, 1300], [8.72, 1000, 'inOut'], [11.12, 986], [11.5, 1300, 'inOut'], [14, 1290]]),
    zoom: key(t, [[3, 1.75], [4, 1.46, 'inOut'], [5.5, 1.5], [5.8, 1.85, 'out'], [6.5, 1.95], [6.85, 2.3], [7.05, 2.32], [7.5, 1.6], [8.28, 1.58], [8.72, 1.62, 'inOut'], [11.0, 1.82, 'lin'], [11.5, 1.6, 'inOut'], [12.4, 1.66], [12.85, 1.85, 'back'], [14, 1.9]]),
    shake: 7 * clamp(1 - Math.abs(t - PLOP - 0.08) * 9) + 3 * hump(t, ORDER, ORDER + 0.4),
  };
  cam.x = clamp(cam.x, -58 + 540 / cam.zoom, 1138 - 540 / cam.zoom);
  const order = key(t, [[ORDER, 0], [ORDER + 0.5, 1, 'back']]), q = { ...pose(t), light: HQ_LIGHT };
  const wx = (x) => FEET.x + x * FEET.s, wy = (y) => FEET.y + y * FEET.s;
  camera(ctx, cam, t, () => {
    const b = brush(ctx, HQ_LIGHT);
    hq(ctx, t, { stage: env.stage, name: env.shown, order: clamp(order), place: SCREEN_R, count: span(t, 9, 14) * 0.3 });
    // Flash of the screen: one soft blink, then a pulse
    const fl = hump(t, ORDER, ORDER + 0.7) + 0.35 * hump(t, 9.4, 10.2);
    b.glow(SCREEN_R.x, SCREEN_R.y, 620, '#d9fbff', 0.6 * fl); burst(ctx, (t - ORDER - 0.12) / 0.6, SCREEN_R.x, SCREEN_R.y, { r: 420, n: 18, color: '#ffd257', w: 14 });
    ctx.save(); ctx.translate(610, 1640); ctx.scale(0.94, 0.94); b.ground(0, 6, 560, 60, 0.6); sleigh.draw(ctx, t, { power: 0.15, beamOn: false, light: HQ_LIGHT }); ctx.restore();
    ctx.save(); ctx.translate(FEET.x, FEET.y); ctx.scale(FEET.s, FEET.s); b.ground(4, 0, 170, 24, 0.6);
    const inMug = t >= PLOP && t < 7.52, held = t >= 7.52 && t < BACK, sway = Math.sin((t - 7.5) * 6) * 0.14;
    santa.draw(ctx, t, {
      ...q,
      holdNear: { under: (c) => mug(c, t, { full: t < PLOP ? 1 : 1, mail: inMug ? () => c.at(28, -72, 2.05 + 0.25 * Math.exp(-(t - PLOP) * 4) * Math.sin((t - PLOP) * 22), () => plane(c, { wet: 1 }), 0.78) : undefined }) },
      holdFar: held ? { over: (c) => c.at(40, 6, -(q.angFar + q.lean) + sway, () => wetLetter(c, t, { len: 1 }), 0.92) } : undefined,
    });
    // Cocoa on the nose and the moustache
    if (t > PLOP + 0.05) { const h = headAt(t, q), a = clamp((t - PLOP) * 8) * (1 - span(t, 11, 11.2)); b.alpha(a, () => b.at(h.x, h.y, h.a, () => { for (const [x, y, r] of [[36, 5, 6], [58, 40, 6.5], [-14, 40, 7], [12, 64, 8], [40, 84, 6], [-26, -2, 5]]) { b.flat(P.oval(x, y, r + 1.5, r * 1.25), '#4a2614'); b.flat(P.oval(x, y, r - 1, r), '#8a5230'); } const d = (t - 6.55) % 1.4; if (t > 6.55 && t < 8 && d < 0.5) b.flat(P.oval(34, 18 + d * d * 900, 5, 7), '#7a4526'); })); }
    phones(ctx, t, q, key(t, [[ORDER + 0.02, 1], [ORDER + 0.26, 0, 'in']]), HQ_LIGHT);
    ctx.restore();
    const m = { x: wx(130), y: wy(-340) };
    splash(ctx, t - PLOP, m.x, m.y, { n: 34, power: 640, spread: 1.0, size: 11, life: 0.95 }); burst(ctx, (t - PLOP) / 0.35, m.x, m.y - 14, { r: 130, n: 9, color: '#fff1d8' });
    // The plane circles the hall and dives
    if (t < PLOP) { const p = spline(t, [[2.8, 640, -40], [3.4, 720, 360], [3.9, 610, 800], [4.3, 330, 960], [4.62, 110, 1020], [4.86, 240, 900], [5.08, 430, 1010], [PLOP, m.x, m.y]]), back = Math.cos(p.a) < 0; for (let i = 1; i < 9; i++) { const o = spline(t - i * 0.035, [[2.8, 640, -40], [3.4, 720, 360], [3.9, 610, 800], [4.3, 330, 960], [4.62, 110, 1020], [4.86, 240, 900], [5.08, 430, 1010], [PLOP, m.x, m.y]]); b.flat(P.oval(o.x, o.y, 5.5 - i * 0.55), `rgba(255,255,255,${0.5 - i * 0.055})`); } b.at(p.x, p.y, p.a, () => plane(b), mix(1.5, 1, span(t, 3, 4.4)), mix(1.5, 1, span(t, 3, 4.4)) * (back ? -1 : 1)); }
    for (let i = 0; i < 18; i++) { const k = (t * 0.05 + rnd(i)) % 1; b.flat(P.oval(rnd(i * 3) * 1080 + wob(t, i) * 40, 700 + k * 1100, 2.5 + rnd(i * 5) * 3), fade('#ffe2ac', 0.35 * Math.sin(k * Math.PI))); }
  });
  puff(ctx, 540, 800, 1500, (1 - span(t, 3, 3.3, 'out')) * 0.95, '#dfeaff');
  whip(ctx, hump(t, 8.3, 8.72) * 0.9 + hump(t, 11.12, 11.48) * 0.8 + span(t, 13.75, 14, 'in'), { seed: 4 });
}

export default {
  id: 's01', dur: 14,
  cues: [
    { at: 0, sfx: 'wind', gain: 0.7 }, { at: 0.15, sfx: 'whoosh', gain: 0.55, pan: -0.3 }, { at: 1.9, sfx: 'whoosh', gain: 0.6, pan: 0.2 }, { at: 3.05, sfx: 'whoosh', gain: 0.6 },
    { at: 4.2, sfx: 'slurp', gain: 0.6, pan: -0.1 }, { at: 4.75, sfx: 'whoosh', gain: 0.5, pan: -0.5 }, { at: PLOP, sfx: 'plop', gain: 1 },
    { at: 7.52, sfx: 'paper', gain: 0.5 }, { at: ORDER, sfx: 'order', gain: 0.95, pan: 0.3 }, { at: 8.34, sfx: 'whoosh', gain: 0.4 }, { at: 12.8, sfx: 'pop', gain: 0.5 }, { at: 13.65, sfx: 'whoosh', gain: 0.7, pan: 0.4 },
  ],
  draw(ctx, t, env) { if (t < IN) outside(ctx, t, env); else inside(ctx, t, env); },
};
